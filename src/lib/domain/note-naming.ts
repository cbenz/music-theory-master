import type { Locale, NoteNaming } from './types';

const SOLFEGE_DISPLAY: Record<string, string> = {
	C: 'Do',
	D: 'Ré',
	E: 'Mi',
	F: 'Fa',
	G: 'Sol',
	A: 'La',
	B: 'Si'
};

const NOTE_NAME_PATTERN = /^([A-G])([#♯]*|[b♭]*)(-?\d+)?$/;

export function defaultNoteNaming(locale: Locale): NoteNaming {
	return locale === 'fr' ? 'solfege' : 'letters';
}

/** Resolves the effective naming setting, falling back to the locale default. */
export function resolveNoteNaming(
	data: { settings?: { noteNaming?: NoteNaming } } | null | undefined,
	locale: Locale
): NoteNaming {
	return data?.settings?.noteNaming ?? defaultNoteNaming(locale);
}

export type NoteNameParts = {
	base: string;
	accidental: string;
	octave: string;
};

/**
 * Splits a note name or id into its display parts. The internal ids always stay
 * in international letters; this is purely a presentation helper.
 */
export function noteNameParts(note: string, naming: NoteNaming = 'letters'): NoteNameParts {
	const match = NOTE_NAME_PATTERN.exec(note);
	if (!match) return { base: note, accidental: '', octave: '' };
	const letter = match[1];
	const accidental = (match[2] ?? '')
		.replaceAll('♯', '#')
		.replaceAll('♭', 'b')
		.replaceAll('#', '♯')
		.replaceAll('b', '♭');
	const octave = match[3] ?? '';
	return {
		base: naming === 'solfege' ? SOLFEGE_DISPLAY[letter] : letter,
		accidental,
		octave
	};
}

/**
 * Formats a note name or note id as the canonical display string, without
 * visual spacing. The UI inserts visual gaps between parts with NoteName.
 */
export function formatNoteName(note: string, naming: NoteNaming = 'letters'): string {
	const parts = noteNameParts(note, naming);
	return `${parts.base}${parts.accidental}${parts.octave}`;
}

export type KeyboardNoteNameOptions = {
	/** Per-instance toggle, view only and never persisted. Wins over everything. */
	localToggle?: boolean | null;
	/** Activity-defined default override, when the activity sets one. */
	activityOverride?: boolean | null;
	/** Learner's global setting. */
	globalDefault: boolean;
};

export function resolveKeyboardNoteNames(options: KeyboardNoteNameOptions): boolean {
	if (typeof options.localToggle === 'boolean') return options.localToggle;
	if (typeof options.activityOverride === 'boolean') return options.activityOverride;
	return options.globalDefault;
}
