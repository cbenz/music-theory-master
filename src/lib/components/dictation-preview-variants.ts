import {
	generateQuestions,
	rhythmValueBeats,
	type Question,
	type QuestionTemplate,
	type RhythmValueSpec
} from '#lib/domain/index.ts';

const DIFFICULTY = 'easy' as const;

export type DictationPreviewGroup =
	'note' | 'written-rhythm' | 'tapped-live' | 'tapped-memory' | 'long-live' | 'long-memory';

export const DICTATION_PREVIEW_GROUPS: readonly DictationPreviewGroup[] = [
	'note',
	'written-rhythm',
	'tapped-live',
	'tapped-memory',
	'long-live',
	'long-memory'
];

export interface DictationPreviewVariant {
	id: string;
	group: DictationPreviewGroup;
	question: Question;
}

function dictationTemplate(
	kind:
		| 'note-dictation'
		| 'written-rhythm-dictation'
		| 'tapped-rhythm-dictation'
		| 'long-rhythm-dictation',
	suffix: string,
	overrides: Partial<QuestionTemplate> = {}
): QuestionTemplate {
	const isTapped = kind === 'tapped-rhythm-dictation' || kind === 'long-rhythm-dictation';
	return {
		id: `bench-dictation-${kind}-${suffix}`,
		topicId: 'custom',
		generator: { kind },
		format: 'construct',
		perception: 'hear',
		production: 'play',
		difficulty: DIFFICULTY,
		representations: [
			kind === 'note-dictation' || kind === 'written-rhythm-dictation' ? 'piano-roll' : 'audio'
		],
		answerControls: [kind],
		promptRepresentation: 'audio',
		...(isTapped ? { answerMode: 'tapped' as const, timing: 'live' as const } : {}),
		...overrides
	};
}

function hasCrossing(values: readonly RhythmValueSpec[], capacity: number): boolean {
	let cursor = 0;
	for (const value of values) {
		const beats = rhythmValueBeats(value);
		const end = cursor + beats;
		if (Math.floor(cursor / capacity) !== Math.floor((end - 1e-6) / capacity)) return true;
		cursor = end;
	}
	return false;
}

function questionWithCrossing(template: QuestionTemplate): Question {
	for (let seed = 1; seed <= 160; seed += 1) {
		const [question] = generateQuestions(template, { seed, count: 1 });
		const object = question?.generated?.object;
		if (!question || !object) continue;
		if (object.kind === 'long-rhythm-dictation') {
			if (
				object.segments.some((segment) => hasCrossing(segment.values, object.measureCapacityBeats))
			) {
				return question;
			}
		}
		if (object.kind === 'tapped-rhythm-dictation') {
			if (hasCrossing(object.values, 4)) return question;
		}
	}
	return generateQuestions(template, { seed: 1, count: 1 })[0];
}

function questionFrom(template: QuestionTemplate, seed = 3): Question {
	return generateQuestions(template, { seed, count: 1 })[0];
}

const tappedVisual = (promptRepresentation: 'staff' | 'piano-roll', promptAudio: boolean) =>
	dictationTemplate('tapped-rhythm-dictation', `${promptRepresentation}-${promptAudio}`, {
		representations: [promptRepresentation],
		promptRepresentation,
		promptAudio
	});

const tappedMemory = (promptRepresentation: 'audio' | 'staff' | 'piano-roll') =>
	dictationTemplate('tapped-rhythm-dictation', `${promptRepresentation}-memory`, {
		representations: [promptRepresentation],
		promptRepresentation,
		...(promptRepresentation === 'audio' ? {} : { promptAudio: true }),
		timing: 'memory'
	});

const longVisual = (promptRepresentation: 'staff' | 'piano-roll', promptAudio: boolean) =>
	dictationTemplate('long-rhythm-dictation', `${promptRepresentation}-${promptAudio}`, {
		difficulty: 'medium',
		representations: [promptRepresentation],
		promptRepresentation,
		promptAudio
	});

const longTieTemplate = dictationTemplate('long-rhythm-dictation', 'medium-staff-tie', {
	difficulty: 'medium',
	representations: ['staff'],
	promptRepresentation: 'staff',
	promptAudio: false
});

export const dictationPreviewVariants: readonly DictationPreviewVariant[] = [
	{
		id: 'note-audio',
		group: 'note',
		question: questionFrom(dictationTemplate('note-dictation', 'audio'))
	},
	{
		id: 'written-audio',
		group: 'written-rhythm',
		question: questionFrom(dictationTemplate('written-rhythm-dictation', 'audio'))
	},
	{
		id: 'tapped-audio-live',
		group: 'tapped-live',
		question: questionFrom(dictationTemplate('tapped-rhythm-dictation', 'audio-live'))
	},
	{
		id: 'tapped-staff-silent-live',
		group: 'tapped-live',
		question: questionFrom(tappedVisual('staff', false))
	},
	{
		id: 'tapped-staff-audio-live',
		group: 'tapped-live',
		question: questionFrom(tappedVisual('staff', true))
	},
	{
		id: 'tapped-piano-roll-silent-live',
		group: 'tapped-live',
		question: questionFrom(tappedVisual('piano-roll', false))
	},
	{
		id: 'tapped-piano-roll-audio-live',
		group: 'tapped-live',
		question: questionFrom(tappedVisual('piano-roll', true))
	},
	{
		id: 'tapped-staff-tie',
		group: 'tapped-live',
		question: questionWithCrossing(
			dictationTemplate('tapped-rhythm-dictation', 'hard-staff-tie', {
				difficulty: 'hard',
				generator: { kind: 'tapped-rhythm-dictation' },
				representations: ['staff'],
				promptRepresentation: 'staff',
				promptAudio: false
			})
		)
	},
	{
		id: 'tapped-audio-memory',
		group: 'tapped-memory',
		question: questionFrom(tappedMemory('audio'))
	},
	{
		id: 'tapped-staff-memory',
		group: 'tapped-memory',
		question: questionFrom(tappedMemory('staff'))
	},
	{
		id: 'tapped-piano-roll-memory',
		group: 'tapped-memory',
		question: questionFrom(tappedMemory('piano-roll'))
	},
	{
		id: 'long-audio-live',
		group: 'long-live',
		question: questionFrom(
			dictationTemplate('long-rhythm-dictation', 'audio-live', { difficulty: 'medium' })
		)
	},
	{
		id: 'long-staff-silent-live',
		group: 'long-live',
		question: questionFrom(longVisual('staff', false))
	},
	{
		id: 'long-staff-audio-live',
		group: 'long-live',
		question: questionFrom(longVisual('staff', true))
	},
	{
		id: 'long-piano-roll-silent-live',
		group: 'long-live',
		question: questionFrom(longVisual('piano-roll', false))
	},
	{
		id: 'long-piano-roll-audio-live',
		group: 'long-live',
		question: questionFrom(longVisual('piano-roll', true))
	},
	{
		id: 'long-staff-tie',
		group: 'long-live',
		question: questionWithCrossing(longTieTemplate)
	},
	{
		id: 'long-audio-memory',
		group: 'long-memory',
		question: questionFrom(
			dictationTemplate('long-rhythm-dictation', 'audio-memory', {
				difficulty: 'medium',
				timing: 'memory'
			})
		)
	},
	{
		id: 'long-staff-memory',
		group: 'long-memory',
		question: questionFrom(
			dictationTemplate('long-rhythm-dictation', 'staff-memory', {
				difficulty: 'medium',
				representations: ['staff'],
				promptRepresentation: 'staff',
				promptAudio: true,
				timing: 'memory'
			})
		)
	},
	{
		id: 'long-piano-roll-memory',
		group: 'long-memory',
		question: questionFrom(
			dictationTemplate('long-rhythm-dictation', 'piano-roll-memory', {
				difficulty: 'medium',
				representations: ['piano-roll'],
				promptRepresentation: 'piano-roll',
				promptAudio: true,
				timing: 'memory'
			})
		)
	}
];

export function variantsForGroup(group: DictationPreviewGroup): DictationPreviewVariant[] {
	return dictationPreviewVariants.filter((variant) => variant.group === group);
}
