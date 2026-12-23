// Throwaway mock quiz content for the answer-types prototype. No persistence.

export const NOTE_NAMES = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const;

export type NoteName = (typeof NOTE_NAMES)[number];

export type NoteAccidental = '' | '♯' | '♭';

export function splitNoteAnswer(value: string | null | undefined): {
	note: NoteName | null;
	accidental: NoteAccidental;
} {
	if (!value) return { note: null, accidental: '' };
	const accidental: NoteAccidental = value.endsWith('♯') ? '♯' : value.endsWith('♭') ? '♭' : '';
	const base = accidental ? value.slice(0, -1) : value;
	const note = NOTE_NAMES.includes(base as NoteName) ? (base as NoteName) : null;
	return { note, accidental };
}

export function composeNoteAnswer(note: NoteName, accidental: NoteAccidental): string {
	return `${note}${accidental}`;
}

export type QuestionKind = 'note' | 'choice' | 'chord' | 'construct' | 'number';

export interface ChoiceOption {
	id: string;
	label: string;
}

export type QuestionVisual =
	| {
			kind: 'note';
			note: NoteName;
			position: 'line1' | 'space1';
			accidental?: '♯' | '♭';
	  }
	| { kind: 'interval'; root: NoteName; second: NoteName }
	| { kind: 'chord'; notes: readonly NoteName[] }
	| { kind: 'none' };

export interface QuestionDef {
	id: string;
	typeLabel: string;
	kind: QuestionKind;
	prompt: string;
	shortPrompt: string;
	helper?: string;
	explanation: string;
	visual: QuestionVisual;
	options?: readonly ChoiceOption[];
	correctOptionId?: string;
	note?: {
		correct: string;
		allowAccidentals: boolean;
		allowNatural?: boolean;
		accidentalDisplay?: 'full' | 'symbols';
	};
	chord?: {
		correctRoot: string;
		correctQuality: string;
		allowAccidentals: boolean;
		allowNatural?: boolean;
		accidentalDisplay?: 'full' | 'symbols';
		qualities: readonly ChoiceOption[];
	};
	construct?: {
		target: readonly NoteName[];
	};
	number?: {
		min: number;
		max: number;
		step: number;
		correct: number;
		unit: string;
	};
}

function intervalOption(label: string, id: string): ChoiceOption {
	return { id, label };
}

export const QUESTIONS: readonly QuestionDef[] = [
	{
		id: 'q-note',
		typeLabel: 'Nommer une note',
		kind: 'note',
		prompt: 'Quelle est cette note ?',
		shortPrompt: 'Nommer une note',
		helper: 'Choisissez la note.',
		explanation: 'En clé de sol, la note placée sur la première ligne est Mi.',
		visual: { kind: 'note', note: 'Mi', position: 'line1' },
		note: { correct: 'Mi', allowAccidentals: false }
	},
	{
		id: 'q-note-alt',
		typeLabel: 'Nommer une note altérée',
		kind: 'note',
		prompt: 'Quelle est cette note ?',
		shortPrompt: 'Nommer une note altérée',
		helper: 'Choisissez le nom puis l’altération.',
		explanation: 'En clé de sol, la note sur la première espace avec un dièse est Fa♯.',
		visual: { kind: 'note', note: 'Fa', position: 'space1', accidental: '♯' },
		note: {
			correct: 'Fa♯',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'full'
		}
	},
	{
		id: 'q-interval',
		typeLabel: 'Identifier un intervalle',
		kind: 'choice',
		prompt: 'Quel est cet intervalle ?',
		shortPrompt: 'Identifier un intervalle',
		explanation: 'De Do à Sol, on compte cinq degrés : c’est une quinte.',
		visual: { kind: 'interval', root: 'Do', second: 'Sol' },
		options: [
			intervalOption('Seconde', 'int-2'),
			intervalOption('Tierce', 'int-3'),
			intervalOption('Quarte', 'int-4'),
			intervalOption('Quinte', 'int-5'),
			intervalOption('Sixte', 'int-6'),
			intervalOption('Octave', 'int-8')
		],
		correctOptionId: 'int-5'
	},
	{
		id: 'q-chord',
		typeLabel: 'Identifier un accord',
		kind: 'chord',
		prompt: 'Quel est cet accord ?',
		shortPrompt: 'Identifier un accord',
		explanation: 'Do–Mi–Sol forme un accord parfait majeur : tierce majeure puis tierce mineure.',
		visual: { kind: 'chord', notes: ['Do', 'Mi', 'Sol'] },
		chord: {
			correctRoot: 'Do',
			correctQuality: 'majeur',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'symbols',
			qualities: [
				{ id: 'majeur', label: 'Majeur' },
				{ id: 'mineur', label: 'Mineur' },
				{ id: 'diminue', label: 'Diminué' },
				{ id: 'augmente', label: 'Augmenté' }
			]
		}
	},
	{
		id: 'q-construct',
		typeLabel: 'Construire un accord',
		kind: 'construct',
		prompt: 'Construisez l’accord de Do majeur.',
		shortPrompt: 'Construire un accord',
		helper: 'Sélectionnez trois notes.',
		explanation: 'L’accord de Do majeur contient Do, Mi et Sol.',
		visual: { kind: 'none' },
		construct: { target: ['Do', 'Mi', 'Sol'] }
	},
	{
		id: 'q-semitones',
		typeLabel: 'Ajuster un intervalle',
		kind: 'number',
		prompt: 'Combien de demi-tons compte une quinte juste ?',
		shortPrompt: 'Nombre de demi-tons',
		helper: 'Saisissez un nombre entre 0 et 12.',
		explanation: 'Une quinte juste compte 7 demi-tons, de Do à Sol.',
		visual: { kind: 'none' },
		number: {
			min: 0,
			max: 12,
			step: 1,
			correct: 7,
			unit: 'demi-tons'
		}
	}
];

export function getQuestion(id: string): QuestionDef | undefined {
	return QUESTIONS.find((question) => question.id === id);
}

export function findOptionLabel(question: QuestionDef, optionId: string): string {
	const match = question.options?.find((option) => option.id === optionId);
	return match?.label ?? optionId;
}

export function findQualityLabel(question: QuestionDef, qualityId: string): string {
	const match = question.chord?.qualities.find((option) => option.id === qualityId);
	return match?.label ?? qualityId;
}
