import {
	generateQuestions,
	randomSeed,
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
	regenerate: (previous: Question, options?: { beats?: number }) => Question;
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

function questionWithCrossing(template: QuestionTemplate, startSeed = 1): Question {
	for (let offset = 0; offset < 160; offset += 1) {
		const [question] = generateQuestions(template, { seed: startSeed + offset, count: 1 });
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
	return generateQuestions(template, { seed: startSeed, count: 1 })[0];
}

function questionFrom(template: QuestionTemplate, seed = 3): Question {
	return generateQuestions(template, { seed, count: 1 })[0];
}

function withNoteDictationBeats(
	template: QuestionTemplate,
	beats: number | undefined
): QuestionTemplate {
	if (beats === undefined || template.generator.kind !== 'note-dictation') return template;
	return {
		...template,
		generator: {
			kind: 'note-dictation',
			constraints: { ...(template.generator.constraints ?? {}), beats }
		}
	};
}

function makeVariant(
	id: string,
	group: DictationPreviewGroup,
	template: QuestionTemplate,
	options: { crossing?: boolean; seed?: number } = {}
): DictationPreviewVariant {
	const crossing = options.crossing === true;
	const generate = (seed: number, beats?: number): Question => {
		const activeTemplate = withNoteDictationBeats(template, beats);
		return crossing
			? questionWithCrossing(activeTemplate, seed)
			: questionFrom(activeTemplate, seed);
	};
	const question = generate(options.seed ?? (crossing ? 1 : 3));
	return {
		id,
		group,
		question,
		regenerate(previous: Question, regenerateOptions = {}): Question {
			let next = generate(randomSeed(), regenerateOptions.beats);
			for (let attempt = 0; attempt < 32 && next.id === previous.id; attempt += 1) {
				next = generate(randomSeed(), regenerateOptions.beats);
			}
			return next;
		}
	};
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
	makeVariant('note-audio', 'note', dictationTemplate('note-dictation', 'audio')),
	makeVariant(
		'written-audio',
		'written-rhythm',
		dictationTemplate('written-rhythm-dictation', 'audio')
	),
	makeVariant(
		'tapped-audio-live',
		'tapped-live',
		dictationTemplate('tapped-rhythm-dictation', 'audio-live')
	),
	makeVariant('tapped-staff-silent-live', 'tapped-live', tappedVisual('staff', false)),
	makeVariant('tapped-staff-audio-live', 'tapped-live', tappedVisual('staff', true)),
	makeVariant('tapped-piano-roll-silent-live', 'tapped-live', tappedVisual('piano-roll', false)),
	makeVariant('tapped-piano-roll-audio-live', 'tapped-live', tappedVisual('piano-roll', true)),
	makeVariant(
		'tapped-staff-tie',
		'tapped-live',
		dictationTemplate('tapped-rhythm-dictation', 'hard-staff-tie', {
			difficulty: 'hard',
			generator: { kind: 'tapped-rhythm-dictation' },
			representations: ['staff'],
			promptRepresentation: 'staff',
			promptAudio: false
		}),
		{ crossing: true }
	),
	makeVariant('tapped-audio-memory', 'tapped-memory', tappedMemory('audio')),
	makeVariant('tapped-staff-memory', 'tapped-memory', tappedMemory('staff')),
	makeVariant('tapped-piano-roll-memory', 'tapped-memory', tappedMemory('piano-roll')),
	makeVariant(
		'long-audio-live',
		'long-live',
		dictationTemplate('long-rhythm-dictation', 'audio-live', { difficulty: 'medium' })
	),
	makeVariant('long-staff-silent-live', 'long-live', longVisual('staff', false)),
	makeVariant('long-staff-audio-live', 'long-live', longVisual('staff', true)),
	makeVariant('long-piano-roll-silent-live', 'long-live', longVisual('piano-roll', false)),
	makeVariant('long-piano-roll-audio-live', 'long-live', longVisual('piano-roll', true)),
	makeVariant('long-staff-tie', 'long-live', longTieTemplate, { crossing: true }),
	makeVariant(
		'long-audio-memory',
		'long-memory',
		dictationTemplate('long-rhythm-dictation', 'audio-memory', {
			difficulty: 'medium',
			timing: 'memory'
		})
	),
	makeVariant(
		'long-staff-memory',
		'long-memory',
		dictationTemplate('long-rhythm-dictation', 'staff-memory', {
			difficulty: 'medium',
			representations: ['staff'],
			promptRepresentation: 'staff',
			promptAudio: true,
			timing: 'memory'
		})
	),
	makeVariant(
		'long-piano-roll-memory',
		'long-memory',
		dictationTemplate('long-rhythm-dictation', 'piano-roll-memory', {
			difficulty: 'medium',
			representations: ['piano-roll'],
			promptRepresentation: 'piano-roll',
			promptAudio: true,
			timing: 'memory'
		})
	)
];

export function variantsForGroup(group: DictationPreviewGroup): DictationPreviewVariant[] {
	return dictationPreviewVariants.filter((variant) => variant.group === group);
}
