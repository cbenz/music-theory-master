import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow';

export type StaffAdapterNote = {
	id: string;
	name: string;
	octave: number;
};

export type StaffRenderOptions = {
	notes: StaffAdapterNote[];
	clef?: 'treble' | 'bass' | 'alto';
	selectedId?: string | null;
	selectedIds?: string[];
	interactive?: boolean;
	onNoteClick?: (noteId: string) => void;
	width?: number;
	height?: number;
};

export type StaffRenderHandle = {
	destroy: () => void;
};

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

	if (options.notes.length === 0) {
		return { destroy: () => {} };
	}

	const width = options.width ?? Math.max(320, options.notes.length * 76 + 110);
	const height = options.height ?? 180;
	const renderer = new Renderer(container, Renderer.Backends.SVG);
	renderer.resize(width, height);
	const context = renderer.getContext();

	const stave = new Stave(10, 32, width - 20);
	stave.addClef(options.clef ?? 'treble');
	stave.setContext(context).draw();

	const selectedIds = options.selectedIds ?? (options.selectedId ? [options.selectedId] : []);
	const staveNotes = options.notes.map((note) => {
		const staveNote = new StaveNote({
			keys: [toVexFlowKey(note)],
			duration: 'q'
		});
		const accidental = /^[A-G](#+|b+)$/.exec(note.name)?.[1];
		if (accidental) {
			staveNote.addModifier(new Accidental(accidental), 0);
		}
		if (selectedIds.includes(note.id)) {
			staveNote.setStyle({ fillStyle: '#2563eb', strokeStyle: '#2563eb' });
		}
		return staveNote;
	});

	const voice = new Voice({
		numBeats: Math.max(staveNotes.length, 4),
		beatValue: 4
	});
	voice.setMode(Voice.Mode.SOFT);
	voice.addTickables(staveNotes);
	new Formatter().joinVoices([voice]).format([voice], Math.max(120, width - 150));
	voice.draw(context, stave);

	staveNotes.forEach((staveNote, index) => {
		const note = options.notes[index];
		const element = staveNote.getSVGElement();
		if (!note || !element) return;
		element.setAttribute('data-note-id', note.id);
		element.setAttribute('data-staff-note', note.id);
		if (options.interactive) {
			element.setAttribute('role', 'button');
			element.setAttribute('tabindex', '0');
			element.setAttribute('aria-label', note.id);
			element.classList.add('cursor-pointer');
			element.addEventListener('click', () => options.onNoteClick?.(note.id));
			element.addEventListener('keydown', (event) => {
				if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault();
					options.onNoteClick?.(note.id);
				}
			});
		}
	});

	return {
		destroy: () => {
			container.innerHTML = '';
		}
	};
}
