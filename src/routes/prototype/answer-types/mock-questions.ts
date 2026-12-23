// Throwaway mock quiz content for the answer-types prototype. No persistence.

export const NOTE_NAMES = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const;

export type NoteName = (typeof NOTE_NAMES)[number];

export interface ChoiceOption {
	id: string;
	label: string;
}

export interface ChoiceGroup {
	label?: string;
	options: readonly ChoiceOption[];
}

export type QuestionVisual =
	| { kind: 'note'; note: NoteName }
	| { kind: 'interval'; root: NoteName; second: NoteName }
	| { kind: 'chord'; notes: readonly NoteName[] }
	| { kind: 'none' };

export type QuestionKind = 'choice' | 'construct' | 'slider';

export interface QuestionDef {
	id: string;
	typeLabel: string;
	kind: QuestionKind;
	prompt: string;
	shortPrompt: string;
	helper?: string;
	explanation: string;
	visual: QuestionVisual;
	optionGroups?: readonly ChoiceGroup[];
	correctOptionId?: string;
	construct?: {
		target: readonly NoteName[];
	};
	slider?: {
		min: number;
		max: number;
		step: number;
		correct: number;
		unit: string;
		minLabel: string;
		maxLabel: string;
	};
}

function noteOption(label: NoteName): ChoiceOption {
	return { id: `note-${label}`, label };
}

function intervalOption(label: string, id: string): ChoiceOption {
	return { id, label };
}

export const QUESTIONS: readonly QuestionDef[] = [
	{
		id: 'q-note',
		typeLabel: 'Nommer une note',
		kind: 'choice',
		prompt: 'Quelle est cette note ?',
		shortPrompt: 'Nommer une note',
		explanation: 'En clé de sol, la note placée sur la première ligne est Mi.',
		visual: { kind: 'note', note: 'Mi' },
		optionGroups: [
			{ label: 'De Do à Fa', options: (['Do', 'Ré', 'Mi', 'Fa'] as const).map(noteOption) },
			{ label: 'De Sol à Si', options: (['Sol', 'La', 'Si'] as const).map(noteOption) }
		],
		correctOptionId: 'note-Mi'
	},
	{
		id: 'q-interval',
		typeLabel: 'Identifier un intervalle',
		kind: 'choice',
		prompt: 'Quel est cet intervalle ?',
		shortPrompt: 'Identifier un intervalle',
		explanation: 'De Do à Sol, on compte cinq degrés : c’est une quinte.',
		visual: { kind: 'interval', root: 'Do', second: 'Sol' },
		optionGroups: [
			{
				label: 'Intervalles courts',
				options: [
					intervalOption('Seconde', 'int-2'),
					intervalOption('Tierce', 'int-3'),
					intervalOption('Quarte', 'int-4')
				]
			},
			{
				label: 'Intervalles larges',
				options: [
					intervalOption('Quinte', 'int-5'),
					intervalOption('Sixte', 'int-6'),
					intervalOption('Octave', 'int-8')
				]
			}
		],
		correctOptionId: 'int-5'
	},
	{
		id: 'q-chord',
		typeLabel: 'Identifier un accord',
		kind: 'choice',
		prompt: 'Quel est cet accord ?',
		shortPrompt: 'Identifier un accord',
		explanation: 'Do–Mi–Sol forme un accord parfait majeur : tierce majeure puis tierce mineure.',
		visual: { kind: 'chord', notes: ['Do', 'Mi', 'Sol'] },
		optionGroups: [
			{
				label: 'Fondamentale Do',
				options: [
					{ id: 'chord-do-maj', label: 'Do majeur' },
					{ id: 'chord-do-min', label: 'Do mineur' }
				]
			},
			{
				label: 'Autres fondamentales',
				options: [
					{ id: 'chord-fa-maj', label: 'Fa majeur' },
					{ id: 'chord-la-min', label: 'La mineur' }
				]
			}
		],
		correctOptionId: 'chord-do-maj'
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
		id: 'q-slider',
		typeLabel: 'Ajuster un intervalle',
		kind: 'slider',
		prompt: 'Combien de demi-tons compte une quinte juste ?',
		shortPrompt: 'Ajuster en demi-tons',
		explanation: 'Une quinte juste compte 7 demi-tons, de Do à Sol.',
		visual: { kind: 'none' },
		slider: {
			min: 0,
			max: 12,
			step: 1,
			correct: 7,
			unit: 'demi-tons',
			minLabel: '0',
			maxLabel: '12'
		}
	}
];

export function getQuestion(id: string): QuestionDef | undefined {
	return QUESTIONS.find((question) => question.id === id);
}

export function findOptionLabel(question: QuestionDef, optionId: string): string {
	for (const group of question.optionGroups ?? []) {
		const match = group.options.find((option) => option.id === optionId);
		if (match) return match.label;
	}
	return optionId;
}
