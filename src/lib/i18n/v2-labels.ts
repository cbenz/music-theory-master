import {
	spelledNoteFromId,
	type ChoiceOption,
	type NoteNaming,
	type NoteName,
	type V2Question
} from '#lib/domain/index.ts';

const LETTER_NAMES: Record<NoteName, string> = {
	C: 'C',
	D: 'D',
	E: 'E',
	F: 'F',
	G: 'G',
	A: 'A',
	B: 'B'
};

const SOLFEGE_NAMES: Record<NoteName, string> = {
	C: 'Do',
	D: 'Ré',
	E: 'Mi',
	F: 'Fa',
	G: 'Sol',
	A: 'La',
	B: 'Si'
};

const NOTE_NAMES: readonly NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export function noteNameLabel(name: NoteName, naming: NoteNaming): string {
	return naming === 'solfege' ? SOLFEGE_NAMES[name] : LETTER_NAMES[name];
}

export function noteNamesForNaming(naming: NoteNaming): Array<{ name: NoteName; label: string }> {
	return NOTE_NAMES.map((name) => ({ name, label: noteNameLabel(name, naming) }));
}

export function accidentalSymbol(accidental: number): string {
	if (accidental > 0) return '♯'.repeat(accidental);
	if (accidental < 0) return '♭'.repeat(-accidental);
	return '';
}

export type V2QuestionParameters = {
	kind?: string;
	allowAccidentals?: boolean;
	allowNatural?: boolean;
	accidentalDisplay?: 'full' | 'symbols';
	promptNotes?: string[];
	options?: ChoiceOption[];
	qualities?: string[];
	min?: number;
	max?: number;
	step?: number | string;
	unit?: string;
};

export function v2QuestionParameters(question: V2Question): V2QuestionParameters {
	const raw = question.parameters;
	return raw && typeof raw === 'object' ? raw : {};
}

export function v2QuestionKind(question: V2Question): string {
	const params = v2QuestionParameters(question);
	if (typeof params.kind === 'string') return params.kind;
	switch (question.expectedAnswer.type) {
		case 'note':
			return 'note';
		case 'chord':
			return 'chord';
		case 'number':
			return 'number';
		case 'note-set':
			return 'note-set';
		case 'interval':
			return 'choice';
		default:
			return 'choice';
	}
}

function noteIdOf(value: unknown): string | undefined {
	if (typeof value === 'string' && value.length > 0) return value;
	if (typeof value === 'object' && value !== null) {
		const record = value as Record<string, unknown>;
		if (typeof record.id === 'string' && record.id.length > 0) return record.id;
	}
	return undefined;
}

function noteIdsIn(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value.map((item) => noteIdOf(item)).filter((item): item is string => item !== undefined);
}

function payloadRecord(question: V2Question): Record<string, unknown> {
	const payload = question.statement.payload;
	return typeof payload === 'object' && payload !== null && !Array.isArray(payload)
		? (payload as Record<string, unknown>)
		: {};
}

export function v2PromptNotes(question: V2Question): string[] {
	const params = v2QuestionParameters(question);
	const explicit = Array.isArray(params.promptNotes)
		? params.promptNotes.filter((note): note is string => typeof note === 'string')
		: [];
	if (explicit.length > 0) return explicit;
	const payload = payloadRecord(question);
	const payloadKind = typeof payload.kind === 'string' ? payload.kind : '';
	switch (payloadKind) {
		case 'identify-note':
			return noteIdsIn([payload.note]);
		case 'construct-note':
			return noteIdsIn([payload.target]);
		case 'identify-interval': {
			const notes = noteIdsIn(payload.notes);
			if (notes.length > 0) return notes;
			return [noteIdOf(payload.root), noteIdOf(payload.second)].filter(
				(note): note is string => note !== undefined
			);
		}
		case 'construct-interval':
			return noteIdsIn([payload.root]);
		case 'compare-interval': {
			const first = payload.first as Record<string, unknown> | undefined;
			const second = payload.second as Record<string, unknown> | undefined;
			return [
				noteIdOf(first?.root),
				noteIdOf(first?.second),
				noteIdOf(second?.root),
				noteIdOf(second?.second)
			].filter((note): note is string => note !== undefined);
		}
		case 'identify-chord': {
			const chord = payload.chord as Record<string, unknown> | undefined;
			const notes = noteIdsIn(chord?.inversionNotes);
			if (notes.length > 0) return notes;
			return noteIdsIn(chord?.notes);
		}
		case 'construct-chord': {
			const target = payload.target as Record<string, unknown> | undefined;
			const root = typeof target?.root === 'string' ? target.root : undefined;
			const octave = typeof target?.rootOctave === 'number' ? target.rootOctave : 4;
			return root ? [`${root}${octave}`] : [];
		}
		case 'fix-chord': {
			const presented = noteIdsIn(payload.presentedNotes);
			if (presented.length > 0) return presented;
			const target = payload.target as Record<string, unknown> | undefined;
			const notes = noteIdsIn(target?.inversionNotes);
			if (notes.length > 0) return notes;
			return noteIdsIn(target?.notes);
		}
		default:
			return [];
	}
}

export type V2PromptAudio =
	| { kind: 'single'; frequencyHz: number }
	| { kind: 'compare'; firstFrequencyHz: number; secondFrequencyHz: number };

export function v2PromptAudio(question: V2Question): V2PromptAudio | null {
	if (!question.representations.some((representation) => representation === 'audio')) return null;
	const params = v2QuestionParameters(question) as Record<string, unknown>;
	const payload = payloadRecord(question);
	const first = payload.firstFrequencyHz ?? params.firstFrequencyHz;
	const second = payload.secondFrequencyHz ?? params.secondFrequencyHz;
	if (typeof first === 'number' && typeof second === 'number') {
		return { kind: 'compare', firstFrequencyHz: first, secondFrequencyHz: second };
	}
	const frequency = payload.frequencyHz ?? params.frequencyHz;
	if (typeof frequency === 'number') return { kind: 'single', frequencyHz: frequency };
	const firstSingle = typeof first === 'number' ? first : undefined;
	if (firstSingle !== undefined) return { kind: 'single', frequencyHz: firstSingle };
	return null;
}

export function v2ChoiceOptions(question: V2Question): ChoiceOption[] {
	const options = v2QuestionParameters(question).options;
	return Array.isArray(options) ? options : [];
}

export function v2Qualities(question: V2Question): string[] {
	const qualities = v2QuestionParameters(question).qualities;
	return Array.isArray(qualities)
		? qualities.filter((quality): quality is string => typeof quality === 'string')
		: [];
}

export function promptNoteLabel(value: string, naming: NoteNaming): string {
	const spelled = spelledNoteFromId(value);
	if (spelled) {
		return `${noteNameLabel(spelled.letter, naming)}${accidentalSymbol(spelled.accidental)}`;
	}
	return value;
}

export function messageTextFrom(
	messages: Record<string, unknown>,
	key: string | undefined
): string | undefined {
	if (!key) return undefined;
	const value = messages[key];
	if (typeof value === 'function') return String((value as () => string)());
	if (typeof value === 'string') return value;
	return undefined;
}
