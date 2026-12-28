import { describe, expect, it } from 'vitest';
import {
	amplitudeForNuance,
	beatsToSeconds,
	clampAmplitude,
	clampNoteLengthSeconds,
	contentCatalog,
	formatFrequencyHz,
	generateFrequencyToNoteQuestions,
	generateNoteLengthQuestions,
	generateNoteNamesWorldQuestions,
	generateNoteToFrequencyQuestions,
	generateVolumeNuanceQuestions,
	getChildTopics,
	isLongNoteDuration,
	nearestNoteForFrequency,
	nearestNuanceForAmplitude,
	noteFrequencyHz,
	validateCatalog,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type Step,
	type Topic
} from './index';

describe('frequency and note name helpers', () => {
	it('identifies A4 as 440 Hz and snaps near frequencies to their nearest note', () => {
		const a4 = nearestNoteForFrequency(440);
		expect(a4?.note.id).toBe('A4');
		expect(a4?.note.frequencyHz).toBe(440);
		expect(a4?.cents).toBe(0);
		expect(formatFrequencyHz(a4!.note.frequencyHz)).toBe('440');

		expect(nearestNoteForFrequency(220)?.note.id).toBe('A3');
		expect(nearestNoteForFrequency(880)?.note.id).toBe('A5');

		const off = nearestNoteForFrequency(450);
		expect(off?.note.id).toBe('A4');
		expect(off?.cents).toBeGreaterThan(0);
		expect(off?.note.frequencyHz).toBe(440);
		expect(nearestNoteForFrequency(Number.NaN)).toBeUndefined();
		expect(nearestNoteForFrequency(0)).toBeUndefined();
	});

	it('returns exact note frequencies and rejects invalid note ids', () => {
		expect(noteFrequencyHz('A4')).toBe(440);
		expect(noteFrequencyHz('A3')).toBe(220);
		expect(noteFrequencyHz('A5')).toBe(880);
		expect(noteFrequencyHz('H9')).toBeUndefined();
	});
});

describe('note length helpers', () => {
	it('converts beats to seconds at a tempo and classifies short and long durations', () => {
		expect(beatsToSeconds(1, 60)).toBe(1);
		expect(beatsToSeconds(2, 60)).toBe(2);
		expect(beatsToSeconds(4, 120)).toBe(2);
		expect(() => beatsToSeconds(1, 0)).toThrow();
		expect(() => beatsToSeconds(1, -60)).toThrow();

		expect(isLongNoteDuration(0.25)).toBe(false);
		expect(isLongNoteDuration(0.9)).toBe(false);
		expect(isLongNoteDuration(1)).toBe(true);
		expect(isLongNoteDuration(2.5)).toBe(true);
		expect(clampNoteLengthSeconds(-1)).toBeGreaterThan(0);
		expect(clampNoteLengthSeconds(999)).toBeLessThanOrEqual(10);
	});
});

describe('volume and nuance helpers', () => {
	it('maps nuances to amplitudes and back', () => {
		expect(amplitudeForNuance('pp')).toBeGreaterThan(0);
		expect(amplitudeForNuance('ff')).toBe(1);
		expect(amplitudeForNuance('pp')!).toBeLessThan(amplitudeForNuance('ff')!);
		expect(amplitudeForNuance('unknown')).toBeUndefined();
		expect(nearestNuanceForAmplitude(1)).toBe('ff');
		expect(nearestNuanceForAmplitude(0)).toBe('pp');
		expect(clampAmplitude(-2)).toBe(0);
		expect(clampAmplitude(5)).toBe(1);
	});
});

describe('notes question generators', () => {
	const generators = [
		['frequency-to-note', generateFrequencyToNoteQuestions],
		['note-to-frequency', generateNoteToFrequencyQuestions],
		['note-length', generateNoteLengthQuestions],
		['volume-nuances', generateVolumeNuanceQuestions],
		['note-names-world', generateNoteNamesWorldQuestions]
	] as const;

	it('generates deterministic, valid, unique questions for every topic', () => {
		for (const [topicId, generator] of generators) {
			const first = generator({ topicId, seed: 7, count: 4 });
			const second = generator({ topicId, seed: 7, count: 4 });
			expect(first).toHaveLength(4);
			expect(JSON.stringify(first)).toBe(JSON.stringify(second));
			expect(new Set(first.map((question) => question.id)).size).toBe(4);
			for (const question of first) {
				expect(question.topicId).toBe(topicId);
				expect(question.representations.length).toBeGreaterThan(0);
				expect(question.statement.text ?? question.statement.messageKey).toBeTruthy();
				expect(question.expectedAnswer.type).toBeTruthy();
				if (question.expectedAnswer.type === 'choice') {
					const options = (question.parameters?.options ?? []) as Array<{ id: string }>;
					expect(options.some((option) => option.id === question.expectedAnswer.value)).toBe(true);
				}
			}
		}
	});

	it('makes A4 = 440 Hz a first-class question in the frequency and note-to-frequency pools', () => {
		const frequency = generateFrequencyToNoteQuestions({ topicId: 'frequency-to-note', seed: 1 });
		expect(
			frequency.some(
				(question) =>
					question.expectedAnswer.value === 'A4' &&
					(question.parameters?.frequencyHz === 440 ||
						(question.parameters?.messageParams as { frequency?: number } | undefined)
							?.frequency === 440)
			)
		).toBe(true);

		const noteToFrequency = generateNoteToFrequencyQuestions({
			topicId: 'note-to-frequency',
			seed: 1
		});
		expect(
			noteToFrequency.some(
				(question) =>
					question.expectedAnswer.value === '440' || question.expectedAnswer.value === 440
			)
		).toBe(true);
	});

	it('asks the note length quiz in seconds and the volume quiz about nuances', () => {
		const length = generateNoteLengthQuestions({ topicId: 'note-length', seed: 3, count: 4 });
		const secondsQuestions = length.filter((question) => question.expectedAnswer.type === 'number');
		expect(secondsQuestions.length).toBeGreaterThan(0);
		for (const question of secondsQuestions) {
			expect(Number(question.expectedAnswer.value)).toBeGreaterThan(0);
			expect(question.parameters?.unit).toBe('s');
		}

		const volume = generateVolumeNuanceQuestions({
			topicId: 'volume-nuances',
			seed: 2,
			count: 4
		});
		expect(
			volume.some((question) => question.statement.messageKey?.startsWith('notes_volume_'))
		).toBe(true);
	});

	it('localises around-the-world equivalence prompts and options through message keys', () => {
		const world = generateNoteNamesWorldQuestions({
			topicId: 'note-names-world',
			seed: 1,
			count: 4
		});
		expect(world.length).toBeGreaterThan(0);
		for (const question of world) {
			expect(question.statement.messageKey).toBeTruthy();
			const options = (question.parameters?.options ?? []) as Array<{
				id: string;
				messageKey?: string;
			}>;
			expect(options.length).toBeGreaterThan(0);
			for (const option of options) {
				expect(option.messageKey).toBeTruthy();
			}
		}
	});
});

function blocksCatalog(block: Step['blocks'][number]): ContentCatalog {
	const question: Question = {
		id: 'q1',
		topicId: 'note-length',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Question' },
		expectedAnswer: { type: 'choice', value: 'a' },
		representations: ['keyboard'],
		parameters: { kind: 'choice', options: [{ id: 'a', text: 'A' }] }
	};
	const activity: MixedActivity = {
		id: 'activity-test',
		topicId: 'note-length',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'step-1',
					blocks: [block],
					representations: ['keyboard', 'piano-roll']
				}
			]
		},
		pool: { questions: [question] }
	};
	const topic: Topic = {
		id: 'note-length',
		parentId: 'notes',
		title: 'Note length',
		activity
	};
	return { sections: [{ id: 'notes', title: 'Notes' }], topics: [topic] };
}

describe('notes block validation', () => {
	it('accepts valid interactive blocks for the Notes Section', () => {
		const blocks: Step['blocks'][number][] = [
			{
				kind: 'frequency-note-slider',
				minFrequency: 110,
				maxFrequency: 880,
				initialFrequency: 440
			},
			{ kind: 'note-frequency-buttons', notes: ['A3', 'A4'], initialNoteId: 'A4', showHz: true },
			{ kind: 'note-length-slider', minSeconds: 0.1, maxSeconds: 4, initialSeconds: 1 },
			{ kind: 'volume-nuances', initialAmplitude: 0.5, noteId: 'A4' },
			{ kind: 'octave-match-sliders', referenceNoteId: 'C4' },
			{ kind: 'keyboard-playground', startOctave: 4, octaves: 2, showNoteNames: false },
			{ kind: 'piano-roll-playground', startOctave: 4, octaves: 2, showNoteNames: false },
			{ kind: 'movable-staff-note', initialNoteId: 'C4' },
			{
				kind: 'octave-match-sliders',
				notes: ['D4', 'E4'],
				selectableNotes: ['D5', 'E5'],
				referenceNoteId: 'D4',
				initialNoteId: 'D5'
			}
		];
		for (const block of blocks) {
			expect(validateCatalog(blocksCatalog(block))).toEqual([]);
		}
	});

	it('rejects malformed Notes Section blocks', () => {
		expect(
			validateCatalog(
				blocksCatalog({
					kind: 'frequency-note-slider',
					minFrequency: 880,
					maxFrequency: 110
				})
			).map((issue) => issue.code)
		).toContain('invalid-frequency-note-slider');
		expect(
			validateCatalog(
				blocksCatalog({ kind: 'note-frequency-buttons', notes: ['H9'], initialNoteId: 'A4' })
			).map((issue) => issue.code)
		).toContain('invalid-note-frequency-buttons');
		expect(
			validateCatalog(
				blocksCatalog({ kind: 'note-length-slider', minSeconds: 0, maxSeconds: 4 })
			).map((issue) => issue.code)
		).toContain('invalid-note-length-slider');
		expect(
			validateCatalog(
				blocksCatalog({ kind: 'volume-nuances', initialAmplitude: 1.5, noteId: 'A4' })
			).map((issue) => issue.code)
		).toContain('invalid-volume-nuances');
		for (const block of [
			{ kind: 'keyboard-playground', octaves: 0 },
			{ kind: 'keyboard-playground', startOctave: -1 },
			{ kind: 'keyboard-playground', showNoteNames: 'no' }
		] as Step['blocks'][number][]) {
			expect(
				validateCatalog(blocksCatalog(block)).map((issue) => issue.code),
				JSON.stringify(block)
			).toContain('invalid-keyboard-playground');
		}
		for (const block of [
			{ kind: 'piano-roll-playground', octaves: 0 },
			{ kind: 'piano-roll-playground', startOctave: -1 },
			{ kind: 'piano-roll-playground', showNoteNames: 'no' }
		] as Step['blocks'][number][]) {
			expect(
				validateCatalog(blocksCatalog(block)).map((issue) => issue.code),
				JSON.stringify(block)
			).toContain('invalid-piano-roll-playground');
		}
		for (const block of [
			{ kind: 'movable-staff-note', initialNoteId: 'H9' },
			{ kind: 'movable-staff-note', initialNoteId: '' }
		] as Step['blocks'][number][]) {
			expect(
				validateCatalog(blocksCatalog(block)).map((issue) => issue.code),
				JSON.stringify(block)
			).toContain('invalid-movable-staff-note');
		}
		for (const block of [
			{ kind: 'octave-match-sliders', notes: ['C4'] },
			{ kind: 'octave-match-sliders', referenceNoteId: 'H9' },
			{ kind: 'octave-match-sliders', notes: ['C4', 'D4'], referenceNoteId: 'E4' },
			{ kind: 'octave-match-sliders', selectableNotes: ['C5', 'D5'], initialNoteId: 'E5' },
			{ kind: 'octave-match-sliders', selectableNotes: ['H9'] }
		] as Step['blocks'][number][]) {
			expect(
				validateCatalog(blocksCatalog(block)).map((issue) => issue.code),
				JSON.stringify(block)
			).toContain('invalid-octave-match-sliders');
		}
	});
});

describe('shipped Notes Section content', () => {
	it('contains the ordered Notes topics with mixed Activities and valid pools', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		const ids = getChildTopics(contentCatalog, 'notes').map((topic) => topic.id);
		expect(ids).toEqual([
			'note-pitch',
			'frequency-to-note',
			'note-to-frequency',
			'note-representations',
			'note-length',
			'volume-nuances',
			'note-names',
			'note-names-world',
			'staff-reading'
		]);
		for (const id of [
			'note-pitch',
			'frequency-to-note',
			'note-to-frequency',
			'note-representations',
			'note-length',
			'volume-nuances',
			'note-names',
			'note-names-world'
		]) {
			const topic = contentCatalog.topics.find((candidate) => candidate.id === id);
			expect(topic).toBeDefined();
			expect(topic!.activity.tutorial.steps.length).toBeGreaterThan(0);
			expect(topic!.activity.pool.questions.length).toBeGreaterThan(0);
		}
	});

	it('authors checkpoint questions for Steps without drawing them from the Question pool', () => {
		for (const topicId of [
			'frequency-to-note',
			'note-to-frequency',
			'note-representations',
			'note-length',
			'volume-nuances',
			'note-names-world'
		]) {
			const topic = contentCatalog.topics.find((candidate) => candidate.id === topicId);
			if (!topic) throw new Error(`missing topic ${topicId}`);
			const poolIds = new Set(topic.activity.pool.questions.map((question) => question.id));
			for (const step of topic.activity.tutorial.steps) {
				const question = step.checkpoint?.question;
				if (!question) continue;
				expect(poolIds.has(question.id), `${topicId} ${step.id} drawn from pool`).toBe(false);
				expect(question.expectedAnswer.type).toBe('choice');
				expect(question.parameters?.options).toBeInstanceOf(Array);
			}
		}
	});

	it('includes a manipulative frequency-to-note step with snapping and Hz, and an A4 440 Hz question', () => {
		const topic = contentCatalog.topics.find((candidate) => candidate.id === 'frequency-to-note');
		if (!topic) throw new Error('missing frequency-to-note topic');
		const sliderStep = topic.activity.tutorial.steps.find((step) =>
			step.blocks.some((block) => block.kind === 'frequency-note-slider')
		);
		expect(sliderStep).toBeDefined();
		expect(
			topic.activity.pool.questions.some((question) => question.expectedAnswer.value === 'A4')
		).toBe(true);
		expect(
			topic.activity.pool.questions.some(
				(question) =>
					(question.parameters?.frequencyHz === 440 ||
						(question.parameters?.messageParams as { frequency?: number } | undefined)
							?.frequency === 440) &&
					question.expectedAnswer.value === 'A4'
			)
		).toBe(true);
	});

	it('tags the representation introduction with keyboard and grid lessons and an Explore entry', () => {
		const topic = contentCatalog.topics.find(
			(candidate) => candidate.id === 'note-representations'
		);
		if (!topic) throw new Error('missing note-representations topic');
		const lessons = topic.activity.tutorial.steps.flatMap(
			(step) => step.representationLessons ?? []
		);
		expect(lessons.map((lesson) => lesson.representation)).toEqual(
			expect.arrayContaining(['keyboard', 'piano-roll'])
		);
		const notesSection = contentCatalog.sections.find((section) => section.id === 'notes');
		expect(
			notesSection?.explore?.some((explore) => explore.id === 'explore-note-representations')
		).toBe(true);
	});
});
