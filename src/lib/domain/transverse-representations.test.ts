import { describe, expect, it } from 'vitest';
import {
	REPRESENTATIONS,
	contentCatalog,
	getEffectiveRepresentations,
	getRepresentationDefinition,
	getQuestionRepresentations,
	getStepRepresentations,
	getTopic,
	normalizeRepresentation,
	resolveRepresentations,
	validateCatalog,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type Step,
	type Topic
} from './index';

describe('Piano roll representation id', () => {
	it('uses the canonical grid id in shipped content', () => {
		expect(REPRESENTATIONS).toContain('grid');
		expect(REPRESENTATIONS).not.toContain('piano-roll');
		expect(getRepresentationDefinition('grid').messageKey).toBe('representation_grid');

		const usesLegacy = contentCatalog.topics.some((topic) =>
			[...topic.activity.tutorial.steps, ...topic.activity.pool.questions].some((item) =>
				item.representations.includes('piano-roll')
			)
		);
		expect(usesLegacy).toBe(false);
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
		const topic = getTopic(contentCatalog, 'note-names');
		if (!topic) throw new Error('expected note-names topic');
		const [step] = topic.activity.tutorial.steps;
		const [question] = topic.activity.pool.questions;
		if (!step || !question) throw new Error('expected step and question');

		expect(getStepRepresentations(step)).toEqual(['keyboard', 'grid']);
		expect(getQuestionRepresentations(question)).toEqual(question.representations);
		expect(
			getStepRepresentations(
				{ ...step, representations: ['staff', 'keyboard', 'grid'] },
				{ hideStaff: true }
			)
		).toEqual(['keyboard', 'grid']);
		expect(
			getQuestionRepresentations(
				{ ...question, representations: ['staff', 'keyboard', 'grid'] },
				{ hideStaff: true }
			)
		).toEqual(['keyboard', 'grid']);
	});
});

describe('multi-representation validation', () => {
	function question(overrides: Partial<Question> = {}): Question {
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

	function topic(step: Step, q: Question = question()): Topic {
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

	function catalog(topicItem: Topic): ContentCatalog {
		return { sections: [{ id: 'notes', title: 'Notes' }], topics: [topicItem] };
	}

	it('accepts synchronized keyboard and piano roll on a Step and a Question', () => {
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
		expect(validateCatalog(valid)).toEqual([]);
	});

	it('still rejects non-notation content that offers only staff', () => {
		const invalid = catalog(
			topic(
				{ id: 'step-1', blocks: [], representations: ['staff'] },
				question({ representations: ['staff'] })
			)
		);
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes.filter((code) => code === 'missing-non-staff-representation').length).toBe(2);
	});
});
