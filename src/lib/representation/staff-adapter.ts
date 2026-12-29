import { Accidental, Formatter, Metrics, Renderer, Stave, StaveNote, Voice } from 'vexflow';
import { applyPointerCursor } from './pointer-cursor.ts';

export type StaffNoteDuration = 'whole' | 'half' | 'quarter';

export type StaffAdapterNote = {
	/** Stable Note event identity, preserved across pitch changes and reorders. */
	id: string;
	name: string;
	octave: number;
	accidental?: number;
	duration?: StaffNoteDuration;
};

const VEXFLOW_DURATIONS: Record<StaffNoteDuration, string> = {
	whole: 'w',
	half: 'h',
	quarter: 'q'
};

function durationCode(note: StaffAdapterNote): string {
	return VEXFLOW_DURATIONS[note.duration ?? 'quarter'];
}

export type StaffClef = 'treble' | 'bass' | 'alto' | 'none';
export type StaffMode = 'pitched' | 'rhythm';

export type StaffNoteMove = {
	fromIndex: number;
	toIndex: number;
	note: StaffAdapterNote;
};

export type StaffRenderOptions = {
	notes: StaffAdapterNote[];
	noteKeys?: readonly string[];
	clef?: StaffClef;
	mode?: StaffMode;
	selectedId?: string | null;
	selectedIds?: string[];
	/** Vertical pixel offset applied to rendered noteheads (movable staff note). */
	noteOffsetPx?: number;
	interactive?: boolean;
	editable?: boolean;
	disabled?: boolean;
	onNoteClick?: (noteId: string, options?: { additive?: boolean }) => void;
	onNoteMove?: (move: StaffNoteMove) => void;
	onNoteKeyDown?: (keyEvent: KeyboardEvent) => void;
	onNoteFocus?: (noteId: string) => void;
	tabIndex?: number;
	width?: number;
	height?: number;
	chord?: boolean;
};

export type StaffRenderHandle = {
	destroy: () => void;
};

// The first line of a one-line VexFlow stave sits at the top-line position, F5.
const RHYTHM_LINE_KEY = 'f/5';
const DRAG_THRESHOLD = 3;
const DIATONIC_LETTERS = 'CDEFGAB';
const LETTER_INDEX: Record<string, number> = {
	C: 0,
	D: 1,
	E: 2,
	F: 3,
	G: 4,
	A: 5,
	B: 6
};

function toVexFlowKey(note: StaffAdapterNote): string {
	return `${note.name.toLowerCase()}/${note.octave}`;
}

function noteAccidental(note: StaffAdapterNote): number {
	if (note.accidental !== undefined) return note.accidental;
	const match = /([#b]+)$/.exec(note.name);
	if (!match?.[1]) return 0;
	return match[1].startsWith('#') ? match[1].length : -match[1].length;
}

function accidentalSuffix(accidental: number): string {
	if (accidental === 0) return '';
	return accidental > 0 ? '#'.repeat(accidental) : 'b'.repeat(-accidental);
}

function movedNote(note: StaffAdapterNote, steps: number): StaffAdapterNote {
	if (steps === 0) return note;
	const letter = note.name[0] ?? 'C';
	const letterIndex = LETTER_INDEX[letter] ?? 0;
	const accidental = noteAccidental(note);
	const diatonic = Math.max(0, Math.min(9 * 7 + 6, note.octave * 7 + letterIndex + steps));
	const octave = Math.floor(diatonic / 7);
	const nextLetter = DIATONIC_LETTERS[diatonic % 7] ?? 'C';
	const nextName = `${nextLetter}${accidentalSuffix(accidental)}`;
	const next: StaffAdapterNote = {
		...note,
		name: nextName,
		octave
	};
	if (note.accidental !== undefined) next.accidental = accidental;
	return next;
}

/**
 * Representation adapter for staff notation. VexFlow types and calls stay
 * inside this module so UI components only speak note ids and callbacks.
 */
export function renderStaff(
	container: HTMLDivElement,
	options: StaffRenderOptions
): StaffRenderHandle {
	container.innerHTML = '';
	container.style.userSelect = 'none';
	container.style.setProperty('-webkit-user-select', 'none');

	if (options.notes.length === 0) {
		return { destroy: () => {} };
	}

	const mode = options.mode ?? 'pitched';
	const clef = mode === 'rhythm' ? 'none' : (options.clef ?? 'treble');
	const noteClef = clef === 'none' ? 'treble' : clef;
	const height = options.height ?? 180;

	function accidentalSymbol(note: StaffAdapterNote): string | undefined {
		if (note.accidental !== undefined) {
			if (note.accidental > 0) return '#'.repeat(note.accidental);
			if (note.accidental < 0) return 'b'.repeat(-note.accidental);
			return undefined;
		}
		const match = /([#b]+)$/.exec(note.name);
		return match?.[1];
	}

	function noteKey(note: StaffAdapterNote): string {
		return mode === 'rhythm' ? RHYTHM_LINE_KEY : toVexFlowKey(note);
	}

	const selectedIds = options.selectedIds ?? (options.selectedId ? [options.selectedId] : []);
	const noteKeys = options.notes.map((note, index) => options.noteKeys?.[index] ?? note.id);
	const renderAsChord = options.chord && mode !== 'rhythm';
	const editable = Boolean(options.editable && options.onNoteMove && !renderAsChord);
	let suppressClick = false;
	let suppressClickTimer: ReturnType<typeof setTimeout> | null = null;
	let cleanupActiveDrag: (() => void) | null = null;
	const noteElements = new Map<number, SVGElement>();
	const scheduleSuppressClickReset = () => {
		if (suppressClickTimer !== null) clearTimeout(suppressClickTimer);
		suppressClickTimer = setTimeout(() => {
			suppressClick = false;
			suppressClickTimer = null;
		}, 0);
	};
	const makeNoteInteractive = (element: SVGElement, note: StaffAdapterNote, key: string) => {
		if (!options.interactive) return;
		element.setAttribute('role', 'button');
		element.setAttribute('tabindex', '-1');
		element.setAttribute('aria-label', note.id);
		element.addEventListener('click', (event) => {
			if (suppressClick) {
				suppressClick = false;
				return;
			}
			if (event.shiftKey) options.onNoteClick?.(key, { additive: true });
			else options.onNoteClick?.(key);
		});
		element.addEventListener('focus', () => options.onNoteFocus?.(key));
		element.addEventListener('keydown', (event) => options.onNoteKeyDown?.(event));
	};
	const staveNotes = renderAsChord
		? [
				(() => {
					const staveNote = new StaveNote({
						keys: options.notes.map((note) => noteKey(note)),
						duration: durationCode(options.notes[0] ?? { id: '', name: 'C', octave: 4 }),
						clef: noteClef
					});
					options.notes.forEach((note, index) => {
						const accidental = accidentalSymbol(note);
						if (accidental) {
							staveNote.addModifier(new Accidental(accidental), index);
						}
						if (selectedIds.includes(noteKeys[index] ?? note.id)) {
							staveNote.setKeyStyle(index, { fillStyle: '#2563eb', strokeStyle: '#2563eb' });
						}
					});
					return staveNote;
				})()
			]
		: options.notes.map((note, index) => {
				const staveNote = new StaveNote({
					keys: [noteKey(note)],
					duration: durationCode(note),
					clef: noteClef
				});
				const accidental = mode === 'rhythm' ? undefined : accidentalSymbol(note);
				if (accidental) {
					staveNote.addModifier(new Accidental(accidental), 0);
				}
				if (selectedIds.includes(noteKeys[index] ?? note.id)) {
					staveNote.setStyle({ fillStyle: '#2563eb', strokeStyle: '#2563eb' });
				}
				return staveNote;
			});

	const voice = new Voice({
		numBeats: Math.max(renderAsChord ? 4 : staveNotes.length, 4),
		beatValue: 4
	});
	voice.setMode(Voice.Mode.SOFT);
	voice.addTickables(staveNotes);

	const formatter = new Formatter();
	formatter.joinVoices([voice]);
	const minTotalWidth = formatter.preCalculateMinTotalWidth([voice]);
	const tickableCount = renderAsChord ? 1 : staveNotes.length;
	const measureStave = new Stave(10, 32, 1000, mode === 'rhythm' ? { numLines: 1 } : undefined);
	if (clef !== 'none') measureStave.addClef(clef);
	const firstNoteX = measureStave.getNoteStartX() + Number(Metrics.get('Stave.padding', 0));
	const noteSpacing = 56;
	const naturalFormatWidth = Math.max(minTotalWidth, tickableCount * noteSpacing);
	const noteWidth = Math.max(24, minTotalWidth / Math.max(1, tickableCount));
	const defaultWidth = Math.ceil(
		firstNoteX +
			Math.max(0, tickableCount - 1) * (naturalFormatWidth / Math.max(1, tickableCount)) +
			noteWidth +
			28
	);
	const width = options.width ?? defaultWidth;
	const formatWidth =
		options.width === undefined
			? naturalFormatWidth
			: Math.max(minTotalWidth, width - firstNoteX - 28);

	const renderer = new Renderer(container, Renderer.Backends.SVG);
	renderer.resize(width, height);
	const context = renderer.getContext();
	const stave = new Stave(10, 32, width - 20, mode === 'rhythm' ? { numLines: 1 } : undefined);
	if (clef !== 'none') stave.addClef(clef);
	stave.setContext(context).draw();

	formatter.format([voice], formatWidth);
	voice.draw(context, stave);

	if (renderAsChord) {
		const chordStaveNote = staveNotes[0];
		const chordElement = chordStaveNote?.getSVGElement();
		if (chordElement) {
			const noteIds = noteKeys.join(' ');
			chordElement.setAttribute('data-note-id', noteIds);
			chordElement.setAttribute('data-staff-chord', noteIds);
			const chordCenterX =
				(chordStaveNote.getNoteHeadBeginX() + chordStaveNote.getNoteHeadEndX()) / 2;
			chordElement.setAttribute('data-note-x', chordCenterX.toFixed(2));
			// VexFlow's chord-level hit rect covers every note and would swallow
			// clicks meant for an individual notehead.
			for (const rect of chordElement.querySelectorAll<SVGElement>(':scope > rect')) {
				rect.setAttribute('pointer-events', 'none');
			}
			const inkBoxes = chordStaveNote.getHeadInk();
			const noteHeads = Array.from(chordElement.querySelectorAll<SVGElement>('.vf-notehead'));
			options.notes.forEach((note, index) => {
				const element = noteHeads[index];
				if (!element) return;
				noteElements.set(index, element);
				element.classList.add('staff-note', 'staff-notehead');
				const text = element.querySelector<SVGElement>('text');
				const ink = inkBoxes[index];
				const x = ink && ink.getW() > 0 ? ink.getX() : Number(text?.getAttribute('x') ?? 0) - 10;
				const y = ink && ink.getH() > 0 ? ink.getY() : Number(text?.getAttribute('y') ?? 0) - 20;
				const width = ink && ink.getW() > 0 ? ink.getW() : 20;
				const height = ink && ink.getH() > 0 ? ink.getH() : 24;
				const hit = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
				hit.setAttribute('x', String(x));
				hit.setAttribute('y', String(y));
				hit.setAttribute('width', String(width));
				hit.setAttribute('height', String(height));
				hit.setAttribute('opacity', '0');
				hit.setAttribute('pointer-events', 'auto');
				hit.setAttribute('class', 'staff-note-hit');
				const key = noteKeys[index] ?? note.id;
				hit.setAttribute('data-note-id', note.id);
				hit.setAttribute('data-staff-note', key);
				applyPointerCursor(hit, {
					disabled: options.disabled,
					selectable: options.interactive
				});
				makeNoteInteractive(hit, note, key);
				element.appendChild(hit);
			});
		}
	} else {
		staveNotes.forEach((staveNote, index) => {
			const note = options.notes[index];
			const element = staveNote.getSVGElement();
			if (!note || !element) return;
			noteElements.set(index, element);
			const key = noteKeys[index] ?? note.id;
			element.setAttribute('data-note-id', note.id);
			element.setAttribute('data-staff-note', key);
			const centerX = (staveNote.getNoteHeadBeginX() + staveNote.getNoteHeadEndX()) / 2;
			element.setAttribute('data-note-x', centerX.toFixed(2));
			if (options.noteOffsetPx !== undefined) {
				element.setAttribute('transform', `translate(0 ${options.noteOffsetPx})`);
			}
			element.classList.add('staff-note');
			element.querySelector('.vf-notehead')?.classList.add('staff-notehead');
			applyPointerCursor(element, {
				disabled: options.disabled,
				draggable: editable,
				selectable: options.interactive
			});
			makeNoteInteractive(element, note, key);
			if (editable) {
				element.classList.add('staff-note-draggable');
				element.style.touchAction = 'none';
				element.addEventListener('pointerdown', (pointer) => {
					if (pointer.pointerType === 'mouse' && pointer.button !== 0) return;
					if (!note || !options.onNoteMove) return;
					pointer.preventDefault();
					cleanupActiveDrag?.();
					const startIndex = index;
					const startX = pointer.clientX;
					const startY = pointer.clientY;
					const baseTransform = element.getAttribute('transform');
					const diatonicStepPx = stave.getSpacingBetweenLines() / 2;
					const centers = options.notes.map((_, noteIndex) => {
						const candidate = noteElements.get(noteIndex);
						if (!candidate) return noteIndex * 76;
						const rect = candidate.getBoundingClientRect();
						return rect.left + rect.width / 2;
					});
					let moved = false;
					let lastX = startX;
					let lastY = startY;

					const restoreElement = () => {
						if (baseTransform === null) element.removeAttribute('transform');
						else element.setAttribute('transform', baseTransform);
						applyPointerCursor(element, {
							disabled: options.disabled,
							draggable: editable,
							selectable: options.interactive
						});
					};
					const handleMove = (moveEvent: PointerEvent) => {
						lastX = moveEvent.clientX;
						lastY = moveEvent.clientY;
						const dx = lastX - startX;
						const dy = lastY - startY;
						if (!moved && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
						moved = true;
						applyPointerCursor(element, {
							disabled: options.disabled,
							draggable: editable,
							grabbing: true,
							selectable: options.interactive
						});
						const transform = `translate(${dx} ${dy})${baseTransform === null ? '' : ` ${baseTransform}`}`;
						element.setAttribute('transform', transform);
					};
					const finishDrag = (commit: boolean) => {
						cleanupActiveDrag?.();
						restoreElement();
						if (!commit || !moved) return;
						suppressClick = true;
						scheduleSuppressClickReset();
						const steps = mode === 'rhythm' ? 0 : Math.round(-(lastY - startY) / diatonicStepPx);
						let toIndex = 0;
						for (let candidate = 0; candidate < centers.length; candidate += 1) {
							if (candidate === startIndex) continue;
							if ((centers[candidate] ?? 0) < lastX) toIndex += 1;
						}
						toIndex = Math.max(0, Math.min(options.notes.length - 1, toIndex));
						if (toIndex === startIndex && steps === 0) return;
						options.onNoteMove?.({
							fromIndex: startIndex,
							toIndex,
							note: movedNote(note, steps)
						});
					};
					const handleUp = () => finishDrag(true);
					const handleCancel = () => finishDrag(false);
					const cleanup = () => {
						window.removeEventListener('pointermove', handleMove);
						window.removeEventListener('pointerup', handleUp);
						window.removeEventListener('pointercancel', handleCancel);
						if (cleanupActiveDrag === cleanup) cleanupActiveDrag = null;
					};
					cleanupActiveDrag = cleanup;
					window.addEventListener('pointermove', handleMove);
					window.addEventListener('pointerup', handleUp);
					window.addEventListener('pointercancel', handleCancel);
				});
			}
		});
	}

	return {
		destroy: () => {
			cleanupActiveDrag?.();
			if (suppressClickTimer !== null) {
				clearTimeout(suppressClickTimer);
				suppressClickTimer = null;
			}
			container.innerHTML = '';
		}
	};
}
