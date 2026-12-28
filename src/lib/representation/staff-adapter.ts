import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow';

export type StaffNoteDuration = 'whole' | 'half' | 'quarter';

export type StaffAdapterNote = {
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

export type StaffRenderOptions = {
	notes: StaffAdapterNote[];
	clef?: StaffClef;
	mode?: StaffMode;
	selectedId?: string | null;
	selectedIds?: string[];
	/** Vertical pixel offset applied to rendered noteheads (movable staff note). */
	noteOffsetPx?: number;
	interactive?: boolean;
	onNoteClick?: (noteId: string, options?: { additive?: boolean }) => void;
	width?: number;
	height?: number;
	chord?: boolean;
};

export type StaffRenderHandle = {
	destroy: () => void;
};

// The first line of a one-line VexFlow stave sits at the top-line position, F5.
const RHYTHM_LINE_KEY = 'f/5';

function toVexFlowKey(note: StaffAdapterNote): string {
	return `${note.name.toLowerCase()}/${note.octave}`;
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
	const width = options.width ?? Math.max(320, options.notes.length * 76 + 110);
	const height = options.height ?? 180;
	const renderer = new Renderer(container, Renderer.Backends.SVG);
	renderer.resize(width, height);
	const context = renderer.getContext();

	const stave = new Stave(10, 32, width - 20, mode === 'rhythm' ? { numLines: 1 } : undefined);
	if (clef !== 'none') stave.addClef(clef);
	stave.setContext(context).draw();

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
	const renderAsChord = options.chord && mode !== 'rhythm';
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
					});
					return staveNote;
				})()
			]
		: options.notes.map((note) => {
				const staveNote = new StaveNote({
					keys: [noteKey(note)],
					duration: durationCode(note),
					clef: noteClef
				});
				const accidental = mode === 'rhythm' ? undefined : accidentalSymbol(note);
				if (accidental) {
					staveNote.addModifier(new Accidental(accidental), 0);
				}
				if (selectedIds.includes(note.id)) {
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
	new Formatter().joinVoices([voice]).format([voice], Math.max(120, width - 150));
	voice.draw(context, stave);

	if (renderAsChord) {
		const chordElement = staveNotes[0]?.getSVGElement();
		if (chordElement) {
			const noteIds = options.notes.map((note) => note.id).join(' ');
			chordElement.setAttribute('data-note-id', noteIds);
			chordElement.setAttribute('data-staff-chord', noteIds);
		}
	} else {
		staveNotes.forEach((staveNote, index) => {
			const note = options.notes[index];
			const element = staveNote.getSVGElement();
			if (!note || !element) return;
			element.setAttribute('data-note-id', note.id);
			element.setAttribute('data-staff-note', note.id);
			if (options.noteOffsetPx !== undefined) {
				element.setAttribute('transform', `translate(0 ${options.noteOffsetPx})`);
			}
			element.classList.add('staff-note');
			element.querySelector('.vf-notehead')?.classList.add('staff-notehead');
			if (options.interactive) {
				element.setAttribute('role', 'button');
				element.setAttribute('tabindex', '0');
				element.setAttribute('aria-label', note.id);
				element.classList.add('cursor-default');
				element.addEventListener('click', (event) => {
					if (event.shiftKey) options.onNoteClick?.(note.id, { additive: true });
					else options.onNoteClick?.(note.id);
				});
				element.addEventListener('keydown', (event) => {
					if (event.key === 'Enter' || event.key === ' ') {
						event.preventDefault();
						if (event.shiftKey) options.onNoteClick?.(note.id, { additive: true });
						else options.onNoteClick?.(note.id);
					}
				});
			}
		});
	}

	return {
		destroy: () => {
			container.innerHTML = '';
		}
	};
}
