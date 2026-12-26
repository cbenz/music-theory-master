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
	it('uses the canonical piano-roll id in shipped content', () => {
		expect(REPRESENTATIONS).toContain('piano-roll');
		expect(REPRESENTATIONS).not.toContain('grid');
		expect(getRepresentationDefinition('piano-roll').messageKey).toBe('representation_piano_roll');

		const usesLegacy = contentCatalog.topics.some((topic) =>
			[...topic.activity.tutorial.steps, ...topic.activity.pool.questions].some((item) =>
				item.representations.includes('grid')
			)
		);
		expect(usesLegacy).toBe(false);
	});
});

describe('effective synchronized representation lists', () => {
	it('normalizes legacy ids, removes duplicates and keeps content order', () => {
		expect(getEffectiveRepresentations(['grid', 'keyboard', 'piano-roll', 'piano-roll'])).toEqual([
			'piano-roll',
			'keyboard'
		]);
		expect(resolveRepresentations(['staff', 'keyboard', 'grid'])).toEqual([
			'staff',
			'keyboard',
			'piano-roll'
		]);
	});

	it('hides optional staff only when another surface exists and notation is not required', () => {
		const representations = ['staff', 'keyboard', 'piano-roll'] as const;
		expect(getEffectiveRepresentations(representations, { hideStaff: true })).toEqual([
			'keyboard',
			'piano-roll'
		]);
		expect(
			getEffectiveRepresentations(representations, { hideStaff: true, requiresNotation: true })
		).toEqual(['staff', 'keyboard', 'piano-roll']);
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
		).toEqual(['piano-roll', 'keyboard']);
		expect(normalizeRepresentation('grid')).toBe('piano-roll');
	});

	it('resolves step and question declarations with hideStaff applied', () => {
		const topic = getTopic(contentCatalog, 'note-names');
		if (!topic) throw new Error('expected note-names topic');
		const [step] = topic.activity.tutorial.steps;
		const [question] = topic.activity.pool.questions;
		if (!step || !question) throw new Error('expected step and question');

		expect(getStepRepresentations(step)).toEqual(['keyboard', 'piano-roll']);
		expect(getQuestionRepresentations(question)).toEqual(question.representations);
		expect(
			getStepRepresentations(
				{ ...step, representations: ['staff', 'keyboard', 'piano-roll'] },
				{ hideStaff: true }
			)
		).toEqual(['keyboard', 'piano-roll']);
		expect(
			getQuestionRepresentations(
				{ ...question, representations: ['staff', 'keyboard', 'piano-roll'] },
				{ hideStaff: true }
			)
		).toEqual(['keyboard', 'piano-roll']);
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
			representations: ['keyboard', 'piano-roll'],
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
					representations: ['keyboard', 'piano-roll']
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
