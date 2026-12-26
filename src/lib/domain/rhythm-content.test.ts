import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	getChildTopics,
	getSection,
	getTopic,
	recordExploreVisit,
	validateCatalog,
	type ContentCatalog,
	type Step,
	type Topic
} from './index';

const RHYTHM_TOPIC_IDS = [
	'note-duration',
	'tempo-metronome',
	'measures',
	'rhythmic-values',
	'rhythmic-notation',
	'dotted-triplets',
	'tapping-accuracy'
];

function rhythmTopic(id: string): Topic {
	const topic = getTopic(contentCatalog, id);
	if (!topic) throw new Error(`missing rhythm topic ${id}`);
	return topic;
}

describe('Rhythm & meter content', () => {
	it('exposes all rhythm Topics under the Rhythm & meter Section with mixed Activities and Explore entries', () => {
		const section = getSection(contentCatalog, 'rhythm-meter');
		expect(section).toBeDefined();
		const topics = getChildTopics(contentCatalog, 'rhythm-meter');
		expect(topics.map((topic) => topic.id)).toEqual(RHYTHM_TOPIC_IDS);
		for (const topic of topics) {
			expect(topic.activity.pool.questions.length).toBeGreaterThan(0);
			expect(topic.activity.tutorial.steps.length).toBeGreaterThanOrEqual(2);
			expect(topic.activity.requiresNotation).toBe(false);
			expect(
				(topic.explore ?? topic.activity.tutorial.steps.flatMap((step) => step.blocks)).length
			).toBeGreaterThan(0);
		}
		expect(section?.quiz?.id).toBe('quiz-rhythm-meter-recap');
		expect(section?.explore?.length).toBeGreaterThan(0);
	});

	it('introduces notation symbols after duration-based values, with dotted and triplet values', () => {
		const order = RHYTHM_TOPIC_IDS;
		expect(order.indexOf('rhythmic-notation')).toBeGreaterThan(order.indexOf('rhythmic-values'));
		expect(order.indexOf('dotted-triplets')).toBeGreaterThan(order.indexOf('rhythmic-notation'));

		const valueBlocks = rhythmTopic('rhythmic-values').activity.tutorial.steps.flatMap(
			(step) => step.blocks
		);
		const patternBlock = valueBlocks.find((block) => block.kind === 'rhythm-pattern');
		expect(patternBlock).toBeDefined();
		if (patternBlock?.kind === 'rhythm-pattern') {
			expect(patternBlock.notation ?? false).toBe(false);
		}

		const tappingBlocks = rhythmTopic('tapping-accuracy').activity.tutorial.steps.flatMap(
			(step) => step.blocks
		);
		expect(tappingBlocks.some((block) => block.kind === 'rhythm-tapping')).toBe(true);

		const dottedBlocks = rhythmTopic('dotted-triplets').activity.tutorial.steps.flatMap(
			(step) => step.blocks
		);
		const specs = dottedBlocks
			.filter((block) => block.kind === 'rhythm-pattern')
			.flatMap((block) => (block.kind === 'rhythm-pattern' ? block.values : []));
		expect(specs.some((spec) => spec.dots === 1)).toBe(true);
		expect(specs.some((spec) => spec.triplet === true)).toBe(true);
	});

	it('has a valid catalogue including the rhythm Section quiz and Explore tools', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		const exploreIds = new Set([
			...contentCatalog.sections.flatMap((section) => (section.explore ?? []).map((e) => e.id)),
			...contentCatalog.topics.flatMap((topic) => (topic.explore ?? []).map((e) => e.id))
		]);
		for (const id of [
			'explore-rhythm-duration',
			'explore-rhythm-tempo',
			'explore-rhythm-measure',
			'explore-rhythm-values',
			'explore-rhythm-lab',
			'explore-rhythm-tracks'
		]) {
			expect(exploreIds.has(id)).toBe(true);
		}
		const visited = recordExploreVisit(createDefaultUserData('en'), 'explore-rhythm-lab');
		expect(visited.exploreVisits['explore-rhythm-lab']).toEqual({ visited: true });
		const tracksVisited = recordExploreVisit(createDefaultUserData('en'), 'explore-rhythm-tracks');
		expect(tracksVisited.exploreVisits['explore-rhythm-tracks']).toEqual({ visited: true });
	});
});

describe('rhythm block validation in the catalogue', () => {
	function catalogWithStep(step: Step): ContentCatalog {
		return {
			sections: [{ id: 'rhythm-meter', title: 'Rhythm & meter' }],
			topics: [
				{
					id: 'note-duration',
					parentId: 'rhythm-meter',
					title: 'Note durations',
					activity: {
						id: 'activity-note-duration',
						topicId: 'note-duration',
						layer: 'physical',
						requiresNotation: false,
						tutorial: { steps: [step] },
						pool: { questions: [] }
					}
				}
			]
		};
	}

	it('accepts valid rhythm blocks and rejects invalid tempo, pattern and measure data', () => {
		const valid = catalogWithStep({
			id: 'valid',
			blocks: [
				{ kind: 'rhythm-duration', values: [{ value: 'quarter' }], tempo: 60 },
				{ kind: 'rhythm-metronome', tempo: 60, minTempo: 40, maxTempo: 200, beats: 4 },
				{
					kind: 'rhythm-pattern',
					values: [{ value: 'quarter' }, { value: 'quarter' }],
					tempo: 80,
					palette: [{ value: 'eighth' }]
				},
				{
					kind: 'rhythm-measure',
					timeSignature: { beats: 4, beatUnit: 4 },
					values: [{ value: 'half' }, { value: 'half' }],
					allowedValues: [{ value: 'quarter' }]
				},
				{
					kind: 'rhythm-tapping',
					tempo: 96,
					tolerance: 'normal',
					attempts: 3,
					metronome: true,
					targetBeats: [0, 1, 1.5, 2.5, 3]
				}
			],
			representations: ['grid']
		});
		expect(validateCatalog(valid)).toEqual([]);

		const invalidPattern = catalogWithStep({
			id: 'bad-pattern',
			blocks: [{ kind: 'rhythm-pattern', values: [], tempo: 80 }],
			representations: ['grid']
		});
		expect(validateCatalog(invalidPattern).map((issue) => issue.code)).toContain(
			'empty-rhythm-pattern'
		);

		const invalidMeasure = catalogWithStep({
			id: 'bad-measure',
			blocks: [
				{
					kind: 'rhythm-measure',
					timeSignature: { beats: 4, beatUnit: 5 as never },
					values: [{ value: 'quarter' }]
				}
			],
			representations: ['grid']
		});
		expect(validateCatalog(invalidMeasure).map((issue) => issue.code)).toContain(
			'invalid-time-signature'
		);

		const invalidTempo = catalogWithStep({
			id: 'bad-tempo',
			blocks: [{ kind: 'rhythm-metronome', tempo: 1000, minTempo: 40, maxTempo: 200 }],
			representations: ['grid']
		});
		expect(validateCatalog(invalidTempo).map((issue) => issue.code)).toContain('invalid-tempo');

		const invalidTapping = catalogWithStep({
			id: 'bad-tapping',
			blocks: [{ kind: 'rhythm-tapping', tempo: 120, tolerance: 'normal', attempts: 9 }],
			representations: ['grid']
		});
		expect(validateCatalog(invalidTapping).map((issue) => issue.code)).toContain(
			'invalid-rhythm-tapping'
		);

		const invalidGate = catalogWithStep({
			id: 'bad-gate',
			blocks: [{ kind: 'rhythm-pattern', values: [{ value: 'quarter' }] }],
			representations: ['grid'],
			manipulationGate: { minInteractions: 0 }
		});
		expect(validateCatalog(invalidGate).map((issue) => issue.code)).toContain(
			'invalid-manipulation-gate'
		);
	});
});
