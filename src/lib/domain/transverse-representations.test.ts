import { describe, expect, it } from 'vitest';
import {
	REPRESENTATIONS,
	contentCatalog,
	contentCatalogV2,
	getEffectiveRepresentations,
	getRepresentationDefinition,
	getV2QuestionRepresentations,
	getV2StepRepresentations,
	getV2Topic,
	normalizeRepresentation,
	resolveRepresentations,
	validateCatalogV2,
	type MixedActivity,
	type V2ContentCatalog,
	type V2Question,
	type V2Step,
	type V2Topic
} from './index';

describe('Note grid representation id', () => {
	it('uses the canonical grid id in shipped v1 and v2 content', () => {
		expect(REPRESENTATIONS).toContain('grid');
		expect(REPRESENTATIONS).not.toContain('piano-roll');
		expect(getRepresentationDefinition('grid').messageKey).toBe('representation_grid');

		const v1UsesLegacy = contentCatalog.activities.some(
			(activity) =>
				activity.representations.default === 'piano-roll' ||
				activity.representations.allowed.includes('piano-roll')
		);
		expect(v1UsesLegacy).toBe(false);
		expect(
			contentCatalog.activities.some(
				(activity) =>
					activity.representations.default === 'grid' ||
					activity.representations.allowed.includes('grid')
			)
		).toBe(true);

		const v2UsesLegacy = contentCatalogV2.topics.some((topic) =>
			[...topic.activity.tutorial.steps, ...topic.activity.pool.questions].some((item) =>
				item.representations.includes('piano-roll')
			)
		);
		expect(v2UsesLegacy).toBe(false);
	});
});

describe('effective synchronized representation lists', () => {
	it('normalizes legacy ids, removes duplicates and keeps content order', () => {
		expect(getEffectiveRepresentations(['piano-roll', 'keyboard', 'grid', 'piano-roll'])).toEqual([
			'grid',
			'keyboard'
		]);
		expect(resolveRepresentations(['staff', 'keyboard', 'grid'])).toEqual([
			'staff',
			'keyboard',
			'grid'
		]);
	});

	it('hides optional staff only when another surface exists and notation is not required', () => {
		const representations = ['staff', 'keyboard', 'grid'] as const;
		expect(getEffectiveRepresentations(representations, { hideStaff: true })).toEqual([
			'keyboard',
			'grid'
		]);
		expect(
			getEffectiveRepresentations(representations, { hideStaff: true, requiresNotation: true })
		).toEqual(['staff', 'keyboard', 'grid']);
		expect(getEffectiveRepresentations(['staff', 'keyboard'] as const)).toEqual([
			'staff',
			'keyboard'
		]);
	});

	it('accepts a RepresentationSpec or a Representation list', () => {
		expect(
			getEffectiveRepresentations(
				{ default: 'keyboard', allowed: ['piano-roll', 'keyboard', 'staff'] },
				{ hideStaff: true }
			)
		).toEqual(['grid', 'keyboard']);
		expect(normalizeRepresentation('grid')).toBe('grid');
	});

	it('resolves step and question declarations with hideStaff applied', () => {
		const topic = getV2Topic(contentCatalogV2, 'note-names');
		if (!topic) throw new Error('expected note-names topic');
		const [step] = topic.activity.tutorial.steps;
		const [question] = topic.activity.pool.questions;
		if (!step || !question) throw new Error('expected step and question');

		expect(getV2StepRepresentations(step)).toEqual(['keyboard', 'grid']);
		expect(getV2QuestionRepresentations(question)).toEqual(question.representations);
		expect(
			getV2StepRepresentations(
				{ ...step, representations: ['staff', 'keyboard', 'grid'] },
				{ hideStaff: true }
			)
		).toEqual(['keyboard', 'grid']);
		expect(
			getV2QuestionRepresentations(
				{ ...question, representations: ['staff', 'keyboard', 'grid'] },
				{ hideStaff: true }
			)
		).toEqual(['keyboard', 'grid']);
	});
});

describe('multi-representation validation', () => {
	function question(overrides: Partial<V2Question> = {}): V2Question {
		return {
			id: 'q1',
			topicId: 'note-names',
			layer: 'cultural',
			perception: 'read',
			production: 'name',
			format: 'identify',
			statement: { text: 'Name this note' },
			expectedAnswer: { type: 'choice', value: 'C' },
			representations: ['keyboard', 'grid'],
			...overrides
		};
	}

	function topic(step: V2Step, q: V2Question = question()): V2Topic {
		const activity: MixedActivity = {
			id: 'activity-test',
			topicId: 'note-names',
			layer: 'cultural',
			requiresNotation: false,
			tutorial: { steps: [step] },
			pool: { questions: [q] }
		};
		return { id: 'note-names', parentId: 'notes', title: 'Note names', activity };
	}

	function catalog(topicItem: V2Topic): V2ContentCatalog {
		return { sections: [{ id: 'notes', title: 'Notes' }], topics: [topicItem] };
	}

	it('accepts synchronized keyboard and note grid on a Step and a Question', () => {
		const valid = catalog(
			topic(
				{
					id: 'step-1',
					blocks: [{ kind: 'text', content: 'Play' }],
					representations: ['keyboard', 'grid']
				},
				question()
			)
		);
		expect(validateCatalogV2(valid)).toEqual([]);
	});

	it('still rejects non-notation content that offers only staff', () => {
		const invalid = catalog(
			topic(
				{ id: 'step-1', blocks: [], representations: ['staff'] },
				question({ representations: ['staff'] })
			)
		);
		const codes = validateCatalogV2(invalid).map((issue) => issue.code);
		expect(codes.filter((code) => code === 'missing-non-staff-representation').length).toBe(2);
	});
});
