import { describe, expect, it } from 'vitest';
import {
	buildCatalogFromModules,
	resolveTopicContent,
	validateContentModules,
	validateTopicContentModule,
	type QuestionTemplate,
	type TopicContentModule
} from './index';
import type { Question } from './index';

function draftQuestion(overrides: Partial<Question> = {}): Question {
	return {
		id: 'draft-q1',
		topicId: 'sample-topic',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note' },
		expectedAnswer: { type: 'choice', value: 'C' },
		representations: ['keyboard'],
		...overrides
	};
}

function draftModule(overrides: Partial<TopicContentModule> = {}): TopicContentModule {
	return {
		id: 'sample-topic',
		parentId: 'sample-section',
		title: 'Sample topic',
		draft: true,
		activity: {
			id: 'activity-sample-topic',
			layer: 'cultural',
			requiresNotation: false
		},
		steps: [
			{
				id: 'sample-step',
				blocks: [{ kind: 'text', content: 'Listen to the note.' }],
				representations: ['keyboard']
			}
		],
		quiz: {
			length: 1,
			difficulty: 'easy',
			kind: 'draft',
			questions: [draftQuestion()]
		},
		...overrides
	};
}

const generatedTemplate: QuestionTemplate = {
	id: 'sample-note-template',
	topicId: 'sample-topic',
	generator: {
		kind: 'note',
		constraints: { letters: ['C', 'D'], accidentals: [0], octaves: [4] }
	},
	format: 'identify',
	perception: 'read',
	production: 'name',
	difficulty: 'easy',
	representations: ['keyboard'],
	answerControls: ['note-selector']
};

function templateModule(): TopicContentModule {
	return {
		...draftModule(),
		draft: undefined,
		quiz: {
			length: 1,
			difficulty: 'easy',
			kind: 'templates',
			templates: [generatedTemplate]
		}
	};
}

describe('Topic content modules', () => {
	it('resolves a draft module to a catalog Topic preserving steps and questions', () => {
		const topic = resolveTopicContent(draftModule());
		expect(topic.id).toBe('sample-topic');
		expect(topic.activity.id).toBe('activity-sample-topic');
		expect(topic.activity.tutorial.steps.map((step) => step.id)).toEqual(['sample-step']);
		expect(topic.activity.pool.questions.map((question) => question.id)).toEqual(['draft-q1']);
		expect(topic.activity.keyboardNoteNames).toBeUndefined();
	});

	it('resolves a template module by generating deterministic Questions from its Generators', () => {
		const first = resolveTopicContent(templateModule(), { seed: 7 });
		const second = resolveTopicContent(templateModule(), { seed: 7 });
		expect(first.activity.pool.questions).toEqual(second.activity.pool.questions);
		expect(first.activity.pool.questions).toHaveLength(1);
		const question = first.activity.pool.questions[0];
		if (!question) throw new Error('expected a generated question');
		expect(question.topicId).toBe('sample-topic');
		expect(question.generated?.templateId).toBe('sample-note-template');
		expect(question.typeLabel).toEqual({
			object: 'note',
			perception: 'read',
			production: 'name',
			format: 'identify'
		});
	});

	it('builds a catalog from sections and Topic modules in display order', () => {
		const catalog = buildCatalogFromModules(
			[{ id: 'sample-section', title: 'Sample section' }],
			[draftModule()]
		);
		expect(catalog.sections.map((section) => section.id)).toEqual(['sample-section']);
		expect(catalog.topics.map((topic) => topic.id)).toEqual(['sample-topic']);
	});
});

describe('Topic content module validation', () => {
	it('accepts valid draft and template modules', () => {
		expect(validateTopicContentModule(draftModule())).toEqual([]);
		expect(validateTopicContentModule(templateModule())).toEqual([]);
		expect(
			validateContentModules([
				draftModule(),
				draftModule({
					id: 'second-topic',
					activity: {
						id: 'activity-second-topic',
						layer: 'cultural',
						requiresNotation: false
					},
					quiz: {
						length: 1,
						difficulty: 'easy',
						kind: 'draft',
						questions: [draftQuestion({ id: 'second-q1', topicId: 'second-topic' })]
					}
				})
			])
		).toEqual([]);
	});

	it('rejects malformed module structures and quiz configuration', () => {
		const codesFor = (candidate: unknown) =>
			validateTopicContentModule(candidate).map((issue) => issue.code);

		expect(codesFor(null)).toContain('invalid-content-module');
		expect(codesFor({ ...draftModule(), id: '' })).toContain('invalid-module-id');
		expect(codesFor({ ...draftModule(), parentId: '' })).toContain('invalid-parent-id');
		expect(codesFor({ ...draftModule(), title: '' })).toContain('invalid-module-title');
		expect(codesFor({ ...draftModule(), quiz: { ...draftModule().quiz, length: 0 } })).toContain(
			'invalid-quiz-length'
		);
		expect(
			codesFor({ ...draftModule(), quiz: { ...draftModule().quiz, difficulty: 'expert' } })
		).toContain('invalid-quiz-difficulty');
		expect(
			codesFor({ ...draftModule(), quiz: { ...draftModule().quiz, kind: 'unknown' } })
		).toContain('invalid-question-source');
		expect(
			codesFor({
				...draftModule(),
				quiz: { length: 1, difficulty: 'easy', kind: 'draft', questions: [] }
			})
		).toContain('empty-question-pool');
		expect(codesFor({ ...draftModule(), quiz: { ...draftModule().quiz, length: 2 } })).toContain(
			'insufficient-question-pool'
		);
	});

	it('rejects draft Questions outside draft modules and malformed templates', () => {
		const nonDraftCodes = validateTopicContentModule({ ...draftModule(), draft: false }).map(
			(issue) => issue.code
		);
		expect(nonDraftCodes).toContain('draft-source-requires-draft-module');

		const invalidTemplate = validateTopicContentModule({
			...templateModule(),
			quiz: {
				length: 1,
				difficulty: 'easy',
				kind: 'templates',
				templates: [
					{ ...generatedTemplate, format: 'compare' as never },
					{ ...generatedTemplate, id: 'duplicate-id' },
					{ ...generatedTemplate }
				]
			}
		}).map((issue) => issue.code);
		expect(invalidTemplate).toContain('invalid-question-format');
		expect(invalidTemplate).toContain('duplicate-template-id');
	});

	it('rejects malformed steps and Questions through catalog schema validation', () => {
		const codesFor = (candidate: TopicContentModule) =>
			validateTopicContentModule(candidate).map((issue) => issue.code);

		expect(
			codesFor({
				...draftModule(),
				steps: [
					{ id: 's1', blocks: [], representations: ['keyboard'] },
					{ id: 's1', blocks: [], representations: ['keyboard'] }
				]
			})
		).toContain('duplicate-step-id');
		expect(
			codesFor({
				...draftModule(),
				steps: []
			})
		).toContain('tutorial-without-steps');
		expect(
			codesFor({
				...draftModule(),
				quiz: {
					length: 1,
					difficulty: 'easy',
					kind: 'draft',
					questions: [draftQuestion({ perception: 'smell' as never })]
				}
			})
		).toContain('invalid-perception');
	});

	it('rejects duplicate Topic module ids', () => {
		const codes = validateContentModules([draftModule(), draftModule({ title: 'Duplicate' })]).map(
			(issue) => issue.code
		);
		expect(codes).toContain('duplicate-module-id');
	});
});
