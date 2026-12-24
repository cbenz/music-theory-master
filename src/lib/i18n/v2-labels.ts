import {
	spelledNoteFromId,
	type ChoiceOption,
	type NoteNaming,
	type NoteName,
	type V2Question,
	type V2Topic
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

export function v2PromptNotes(question: V2Question): string[] {
	const notes = v2QuestionParameters(question).promptNotes;
	return Array.isArray(notes)
		? notes.filter((note): note is string => typeof note === 'string')
		: [];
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

export function topicDisplayTitle(topic: V2Topic): string {
	return topic.title;
}
