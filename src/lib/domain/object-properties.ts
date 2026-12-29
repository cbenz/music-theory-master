import type { AnswerControlId } from './answer-controls';
import type { QuestionFormat } from './catalog';
import type { DiscriminatePredicate, GeneratorKind } from './object-generators';

export type ObjectComparableAxis = 'pitch' | 'size' | 'length';

export type ObjectComparable = {
	axis: ObjectComparableAxis;
	defaultPredicate: DiscriminatePredicate;
	predicates: readonly DiscriminatePredicate[];
};

export type ObjectProperties = {
	kind: GeneratorKind;
	comparable: ObjectComparable | null;
	invertible: boolean;
	nameable: boolean;
	selectable: boolean;
	buildable: boolean;
	fixable: boolean;
};

const ANSWER_CONTROL_IDS_BY_KIND: Partial<
	Record<GeneratorKind, { selector: AnswerControlId; builder: AnswerControlId }>
> = {
	note: { selector: 'note-selector', builder: 'note-builder' },
	interval: { selector: 'interval-selector', builder: 'interval-builder' },
	chord: { selector: 'chord-selector', builder: 'chord-builder' }
};

const ALL_QUESTION_FORMATS: readonly QuestionFormat[] = [
	'identify',
	'discriminate',
	'construct',
	'fix'
];

/**
 * Single source of truth for what each Generator kind can be asked about.
 * Allowed predicates, Question formats and Answer controls derive from these
 * capabilities instead of per-kind tables elsewhere in the domain.
 */
export const OBJECT_PROPERTIES: Record<GeneratorKind, ObjectProperties> = {
	note: {
		kind: 'note',
		comparable: {
			axis: 'pitch',
			defaultPredicate: 'highest',
			predicates: ['highest', 'lowest']
		},
		invertible: false,
		nameable: true,
		selectable: true,
		buildable: true,
		fixable: true
	},
	interval: {
		kind: 'interval',
		comparable: {
			axis: 'size',
			defaultPredicate: 'largest',
			predicates: ['largest', 'smallest']
		},
		invertible: true,
		nameable: true,
		selectable: true,
		buildable: true,
		fixable: true
	},
	chord: {
		kind: 'chord',
		comparable: null,
		invertible: true,
		nameable: true,
		selectable: true,
		buildable: true,
		fixable: true
	},
	duration: {
		kind: 'duration',
		comparable: {
			axis: 'length',
			defaultPredicate: 'longest',
			predicates: ['longest', 'shortest']
		},
		invertible: false,
		nameable: true,
		selectable: false,
		buildable: false,
		fixable: true
	},
	frequency: {
		kind: 'frequency',
		comparable: {
			axis: 'pitch',
			defaultPredicate: 'highest',
			predicates: ['highest', 'lowest']
		},
		invertible: false,
		nameable: true,
		selectable: false,
		buildable: false,
		fixable: true
	},
	'note-dictation': {
		kind: 'note-dictation',
		comparable: null,
		invertible: false,
		nameable: false,
		selectable: false,
		buildable: true,
		fixable: false
	},
	'written-rhythm-dictation': {
		kind: 'written-rhythm-dictation',
		comparable: null,
		invertible: false,
		nameable: false,
		selectable: false,
		buildable: true,
		fixable: false
	},
	'tapped-rhythm-dictation': {
		kind: 'tapped-rhythm-dictation',
		comparable: null,
		invertible: false,
		nameable: false,
		selectable: false,
		buildable: true,
		fixable: false
	},
	'long-rhythm-dictation': {
		kind: 'long-rhythm-dictation',
		comparable: null,
		invertible: false,
		nameable: false,
		selectable: false,
		buildable: true,
		fixable: false
	}
};

export function getObjectProperties(kind: GeneratorKind): ObjectProperties {
	return OBJECT_PROPERTIES[kind];
}

export function getAllowedDiscriminatePredicates(
	kind: GeneratorKind
): readonly DiscriminatePredicate[] {
	return OBJECT_PROPERTIES[kind].comparable?.predicates ?? [];
}

export function getDefaultDiscriminatePredicate(
	kind: GeneratorKind
): DiscriminatePredicate | undefined {
	return OBJECT_PROPERTIES[kind].comparable?.defaultPredicate;
}

export function getAllowedQuestionFormats(kind: GeneratorKind): QuestionFormat[] {
	const properties = OBJECT_PROPERTIES[kind];
	return ALL_QUESTION_FORMATS.filter((format) => {
		switch (format) {
			case 'identify':
				return properties.nameable;
			case 'discriminate':
				return properties.comparable !== null;
			case 'construct':
				return properties.buildable;
			case 'fix':
				return properties.fixable;
		}
	});
}

export function getSelectorAnswerControls(kind: GeneratorKind): AnswerControlId[] {
	if (!OBJECT_PROPERTIES[kind].selectable) return [];
	const selector = ANSWER_CONTROL_IDS_BY_KIND[kind]?.selector;
	return selector ? [selector] : [];
}

export function getBuilderAnswerControls(kind: GeneratorKind): AnswerControlId[] {
	if (!OBJECT_PROPERTIES[kind].buildable) return [];
	const builder = ANSWER_CONTROL_IDS_BY_KIND[kind]?.builder;
	return builder ? [builder] : [];
}

const PROMPT_ANSWER_CONTROLS_BY_KIND: Partial<Record<GeneratorKind, AnswerControlId[]>> = {
	note: ['choice-selector'],
	interval: ['choice-selector'],
	duration: ['choice-selector'],
	frequency: ['choice-selector', 'number-input']
};

export function getPromptAnswerControls(kind: GeneratorKind): AnswerControlId[] {
	return [...(PROMPT_ANSWER_CONTROLS_BY_KIND[kind] ?? [])];
}

const DICTATION_ANSWER_CONTROLS_BY_KIND: Partial<Record<GeneratorKind, AnswerControlId[]>> = {
	'note-dictation': ['note-dictation'],
	'written-rhythm-dictation': ['written-rhythm-dictation'],
	'tapped-rhythm-dictation': ['tapped-rhythm-dictation'],
	'long-rhythm-dictation': ['long-rhythm-dictation']
};

export function getDictationAnswerControls(kind: GeneratorKind): AnswerControlId[] {
	return [...(DICTATION_ANSWER_CONTROLS_BY_KIND[kind] ?? [])];
}

export function getAllowedAnswerControls(kind: GeneratorKind): AnswerControlId[] {
	return [
		...getSelectorAnswerControls(kind),
		...getBuilderAnswerControls(kind),
		...getPromptAnswerControls(kind),
		...getDictationAnswerControls(kind)
	];
}
