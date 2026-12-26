import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	getSectionDescendantTopics,
	getTopic,
	validateCatalog,
	type ContentCatalog,
	type Question,
	type Topic
} from './index';

const SOUND_TOPIC_IDS = [
	'frequency',
	'sound-properties',
	'volume',
	'waveform',
	'hearing-range',
	'simultaneous-frequencies',
	'frequency-perception',
	'harmonics',
	'strings',
	'interference-beating',
	'adsr-envelope',
	'sound-colour'
];

function soundTopics() {
	return getSectionDescendantTopics(contentCatalog, 'sound-acoustics');
}

function soundExplores() {
	return contentCatalog.sections.find((section) => section.id === 'sound-acoustics')?.explore ?? [];
}

function baseQuestion(overrides: Partial<Question> = {}): Question {
	return {
		id: 'q1',
		topicId: 'sound-properties',
		layer: 'physical',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Which property makes a sound louder?' },
		expectedAnswer: { type: 'choice', value: 'amplitude' },
		representations: ['waveform'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'amplitude', text: 'Amplitude' },
				{ id: 'frequency', text: 'Frequency' }
			]
		},
		...overrides
	};
}

describe('Sound & acoustics content', () => {
	it('includes every sound Topic in the tree with a Tutorial, a Question pool and Section Explore entries', () => {
		expect(soundExplores().length).toBeGreaterThan(0);
		const topics = soundTopics();
		expect(topics.map((topic) => topic.id)).toEqual(expect.arrayContaining(SOUND_TOPIC_IDS));
		for (const topicId of SOUND_TOPIC_IDS) {
			const topic = getTopic(contentCatalog, topicId);
			if (!topic) throw new Error(`missing sound topic ${topicId}`);
			expect(topic.parentId, `${topicId} parent`).toBe('sound-acoustics');
			expect(topic.activity.tutorial.steps.length, `${topicId} tutorial steps`).toBeGreaterThan(0);
			expect(topic.activity.pool.questions.length, `${topicId} pool`).toBeGreaterThan(0);
			expect(topic.activity.layer).toBeDefined();
			expect(topic.activity.requiresNotation).toBe(false);
		}
	});

	it('keeps the shipped catalogue valid', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
	});

	it('ships an interactive properties Topic with speaker/air and waveform manipulation', () => {
		const topic = getTopic(contentCatalog, 'sound-properties');
		if (!topic) throw new Error('missing sound-properties');
		const blocks = topic.activity.tutorial.steps.flatMap((step) => step.blocks);
		expect(blocks.some((block) => block.kind === 'sound-properties')).toBe(true);
		expect(soundExplores().some((explore) => explore.toolId === 'sound-properties')).toBe(true);
		expect(
			topic.activity.pool.questions.every((question) => question.topicId === 'sound-properties')
		).toBe(true);
	});

	it('ships a hearing-range Topic that separates infrasound, audible and ultrasound regions', () => {
		const topic = getTopic(contentCatalog, 'hearing-range');
		if (!topic) throw new Error('missing hearing-range');
		const blocks = topic.activity.tutorial.steps.flatMap((step) => step.blocks);
		expect(blocks.some((block) => block.kind === 'hearing-range')).toBe(true);
		expect(soundExplores().some((explore) => explore.toolId === 'hearing-range')).toBe(true);
		const texts = topic.activity.pool.questions.map((question) => JSON.stringify(question));
		expect(texts.join(' ')).toMatch(/20\s*Hz/);
		expect(texts.join(' ')).toMatch(/20\s*kHz|20\s*000\s*Hz/i);
	});

	it('ships string experiments with open/stopped fractions and octave content', () => {
		const topic = getTopic(contentCatalog, 'strings');
		if (!topic) throw new Error('missing strings');
		const blocks = topic.activity.tutorial.steps.flatMap((step) => step.blocks);
		expect(blocks.some((block) => block.kind === 'string-experiment')).toBe(true);
		expect(soundExplores().some((explore) => explore.toolId === 'string-experiment')).toBe(true);
	});

	it('ships interference/beating content and a wide multi-oscillator sound lab Explore', () => {
		const section = contentCatalog.sections.find((item) => item.id === 'sound-acoustics');
		const lab = section?.explore?.find((explore) => explore.id === 'explore-sound-lab');
		expect(lab).toMatchObject({ toolId: 'sound-lab' });
		expect(lab?.representations.allowed).toEqual(
			expect.arrayContaining(['waveform', 'spectrum', 'audio'])
		);

		const topic = getTopic(contentCatalog, 'interference-beating');
		const blocks = topic?.activity.tutorial.steps.flatMap((step) => step.blocks) ?? [];
		const labs = blocks.filter((block) => block.kind === 'sound-lab');
		expect(labs.length).toBeGreaterThan(0);
		expect(
			labs.some(
				(block) =>
					block.kind === 'sound-lab' &&
					(block.mode === 'interference' || block.preset === 'interference')
			)
		).toBe(true);
	});

	it('ships an ADSR envelope Topic with Tutorial, Quiz pool and Explore', () => {
		const topic = getTopic(contentCatalog, 'adsr-envelope');
		if (!topic) throw new Error('missing adsr-envelope');
		expect(topic.parentId).toBe('sound-acoustics');
		expect(topic.activity.tutorial.steps.length).toBeGreaterThanOrEqual(2);
		const blocks = topic.activity.tutorial.steps.flatMap((step) => step.blocks);
		expect(blocks.some((block) => block.kind === 'envelope')).toBe(true);
		expect(topic.activity.pool.questions).toHaveLength(4);
		expect(soundExplores().some((explore) => explore.toolId === 'envelope')).toBe(true);
		const texts = topic.activity.pool.questions.map((question) => JSON.stringify(question));
		expect(texts.join(' ')).toMatch(/sustain/i);
		expect(texts.join(' ')).toMatch(/decay/i);
	});

	it('reuses the envelope block in waveform and timbre/spectrogram content', () => {
		const waveform = getTopic(contentCatalog, 'waveform');
		const waveformBlocks = waveform?.activity.tutorial.steps.flatMap((step) => step.blocks) ?? [];
		expect(waveformBlocks.some((block) => block.kind === 'envelope')).toBe(true);

		const soundColour = getTopic(contentCatalog, 'sound-colour');
		const colourBlocks = soundColour?.activity.tutorial.steps.flatMap((step) => step.blocks) ?? [];
		expect(colourBlocks.some((block) => block.kind === 'envelope')).toBe(true);
	});

	it('includes waveform/spectrum/spectrogram options in the sound lab content', () => {
		const allSoundBlocks = soundTopics().flatMap((topic) =>
			topic.activity.tutorial.steps.flatMap((step) => step.blocks)
		);
		const labBlocks = allSoundBlocks.filter((block) => block.kind === 'sound-lab');
		expect(labBlocks.length).toBeGreaterThan(0);
		expect(
			labBlocks.some(
				(block) =>
					block.kind === 'sound-lab' &&
					Array.isArray(block.views) &&
					block.views.includes('spectrogram')
			)
		).toBe(true);
	});
});

describe('sound block validation', () => {
	function catalogWithBlock(block: unknown): ContentCatalog {
		const topic: Topic = {
			id: 'sound-properties',
			parentId: 'sound-acoustics',
			title: 'Properties of sound',
			activity: {
				id: 'activity-sound-properties',
				topicId: 'sound-properties',
				layer: 'physical',
				requiresNotation: false,
				tutorial: {
					steps: [
						{
							id: 'step-1',
							blocks: [block as never],
							representations: ['waveform', 'audio']
						}
					]
				},
				pool: { questions: [baseQuestion()] }
			}
		};
		return {
			sections: [{ id: 'sound-acoustics', title: 'Sound & acoustics' }],
			topics: [topic]
		};
	}

	it('accepts valid sound-properties, hearing-range, string and sound-lab blocks', () => {
		expect(
			validateCatalog(
				catalogWithBlock({ kind: 'sound-properties', frequency: 440, amplitude: 0.5 })
			)
		).toEqual([]);
		expect(validateCatalog(catalogWithBlock({ kind: 'hearing-range', frequency: 1000 }))).toEqual(
			[]
		);
		expect(
			validateCatalog(
				catalogWithBlock({ kind: 'string-experiment', fundamental: 220, stoppedFraction: 0.5 })
			)
		).toEqual([]);
		expect(
			validateCatalog(
				catalogWithBlock({
					kind: 'sound-lab',
					preset: 'interference',
					views: ['waveform', 'spectrum', 'spectrogram'],
					oscillators: [
						{ id: 'a', frequency: 440, amplitude: 0.5, waveform: 'sine', phase: 0 },
						{ id: 'b', frequency: 444, amplitude: 0.5, waveform: 'sine', phase: 0 }
					]
				})
			)
		).toEqual([]);
		expect(
			validateCatalog(
				catalogWithBlock({
					kind: 'envelope',
					attack: 0.08,
					decay: 0,
					sustain: 0.6,
					release: 0.4,
					preset: 'piano',
					frequency: 330
				})
			)
		).toEqual([]);
	});

	it('rejects invalid acoustic parameters', () => {
		const codes = (block: unknown) => validateCatalog(catalogWithBlock(block)).map((i) => i.code);
		expect(codes({ kind: 'sound-properties', frequency: 0, amplitude: 2 })).toContain(
			'invalid-sound-properties'
		);
		expect(codes({ kind: 'hearing-range', frequency: 999999 })).toContain('invalid-hearing-range');
		expect(codes({ kind: 'string-experiment', fundamental: 220, stoppedFraction: 0 })).toContain(
			'invalid-string-experiment'
		);
		expect(
			codes({
				kind: 'sound-lab',
				oscillators: Array.from({ length: 9 }, (_, index) => ({
					id: `o${index}`,
					frequency: 440,
					amplitude: 0.5,
					waveform: 'sine',
					phase: 0
				}))
			})
		).toContain('invalid-sound-lab');
		expect(codes({ kind: 'sound-lab', views: [] })).toContain('invalid-sound-lab');
		expect(
			codes({
				kind: 'sound-lab',
				oscillators: [{ id: 'a', frequency: 0, amplitude: 3, waveform: 'sine', phase: 0 }]
			})
		).toContain('invalid-sound-lab');
		expect(codes({ kind: 'envelope', attack: -0.1 })).toContain('invalid-envelope');
		expect(codes({ kind: 'envelope', decay: 0, sustain: 2 })).toContain('invalid-envelope');
		expect(codes({ kind: 'envelope', preset: 'unknown' })).toContain('invalid-envelope');
		expect(codes({ kind: 'envelope', frequency: 0 })).toContain('invalid-envelope');
		expect(codes({ kind: 'envelope', release: Number.NaN })).toContain('invalid-envelope');
	});
});
