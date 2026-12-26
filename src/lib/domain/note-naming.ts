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

const NOTE_NAME_PATTERN = /^([A-G])(#*|b*)(-?\d+)?$/;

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

/**
 * Formats a note name or note id for display. The internal ids always stay in
 * international letters; this is purely a presentation helper. Chord symbols,
 * chord grids and scale degrees never go through it.
 */
export function formatNoteName(note: string, naming: NoteNaming = 'letters'): string {
	const match = NOTE_NAME_PATTERN.exec(note);
	if (!match) return note;
	const letter = match[1];
	const accidental = (match[2] ?? '').replaceAll('#', '♯').replaceAll('b', '♭');
	const octave = match[3] ?? '';
	const base = naming === 'solfege' ? SOLFEGE_DISPLAY[letter] : letter;
	const accidentalPart = accidental ? ` ${accidental}` : '';
	return `${base}${accidentalPart}${octave}`;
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
