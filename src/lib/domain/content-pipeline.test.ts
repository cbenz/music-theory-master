import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	buildCatalogFromModules,
	contentCatalog,
	getTopicContentModule,
	resolveTopicContent,
	topicContentModules,
	validateCatalog,
	validateContentModules,
	normalizeRepresentation,
	validateTopicContentModule,
	type ContentCatalog,
	type Question,
	type QuestionTemplate
} from './index';

const referenceCatalog = JSON.parse(
	readFileSync(new URL('../../../docs/reference/content-data.json', import.meta.url), 'utf8')
) as ContentCatalog;

const generatedTemplate: QuestionTemplate = {
	id: 'snapshot-note-identify',
	topicId: 'snapshot-topic',
	generator: {
		kind: 'note',
		constraints: { letters: ['C', 'E', 'G'], accidentals: [0], octaves: [4] }
	},
	format: 'identify',
	perception: 'read',
	production: 'name',
	difficulty: 'easy',
	representations: ['keyboard', 'staff'],
	answerControls: ['note-selector']
};

describe('shipped Topic content modules', () => {
	it('loads the runtime catalog from valid Topic modules', () => {
		expect(validateContentModules(topicContentModules)).toEqual([]);
		expect(validateCatalog(contentCatalog)).toEqual([]);
		expect(topicContentModules.map((module) => module.id)).toEqual(
			contentCatalog.topics.map((topic) => topic.id)
		);
		for (const module of topicContentModules) {
			expect(validateTopicContentModule(module), module.id).toEqual([]);
		}
	});

	it('mechanically preserves the reference JSON content in draft modules', () => {
		expect(topicContentModules.length).toBeGreaterThanOrEqual(referenceCatalog.topics.length);
		const draftIds = topicContentModules
			.filter((module) => module.draft)
			.map((module) => module.id);
		expect(draftIds).toEqual(topicContentModules.map((module) => module.id));
		const normalizeLegacyNaming = (value: string): string =>
			value
				.replaceAll('notes_representations_grid_', 'notes_representations_piano_roll_')
				.replaceAll('note-representations-grid-', 'note-representations-piano-roll-');
		const withoutLocalizedLiterals = (value: unknown): unknown => {
			if (typeof value === 'string') return normalizeLegacyNaming(value);
			if (Array.isArray(value)) return value.map(withoutLocalizedLiterals);
			if (!value || typeof value !== 'object') return value;
			const record = value as Record<string, unknown>;
			const result: Record<string, unknown> = {};
			for (const [key, entry] of Object.entries(record)) {
				if (
					(typeof record.messageKey === 'string' && (key === 'text' || key === 'content')) ||
					(typeof record.titleKey === 'string' && key === 'title')
				) {
					continue;
				}
				if (key === 'representations' && Array.isArray(entry)) {
					const values = entry as unknown[];
					result[key] = values.map((value: unknown) =>
						typeof value === 'string' ? normalizeRepresentation(value as never) : value
					);
				} else if (key === 'representation' && typeof entry === 'string') {
					result[key] = normalizeRepresentation(entry as never);
				} else {
					result[key] = withoutLocalizedLiterals(entry);
				}
			}
			return result;
		};
		for (const referenceTopic of referenceCatalog.topics) {
			const module = getTopicContentModule(referenceTopic.id);
			expect(module, referenceTopic.id).toBeDefined();
			expect(module?.draft).toBe(true);
			const resolved = resolveTopicContent(module!);
			const moduleReference =
				referenceTopic.id === 'note-names'
					? (() => {
							const withNoteNameOptions = (question: Question) => ({
								...question,
								parameters: { ...(question.parameters ?? {}), noteNameOptions: true }
							});
							return {
								...referenceTopic,
								activity: {
									...referenceTopic.activity,
									keyboardNoteNames: false,
									pool: {
										questions: referenceTopic.activity.pool.questions.map(withNoteNameOptions)
									},
									tutorial: {
										steps: referenceTopic.activity.tutorial.steps.map((step) =>
											step.checkpoint?.question
												? {
														...step,
														checkpoint: {
															...step.checkpoint,
															question: withNoteNameOptions(step.checkpoint.question)
														}
													}
												: step
										)
									}
								}
							};
						})()
					: referenceTopic;
			const cleanReference = withoutLocalizedLiterals(moduleReference) as typeof referenceTopic;
			const poolById = new Map(
				cleanReference.activity.pool.questions.map((question) => [question.id, question])
			);
			const expectedSteps = cleanReference.activity.tutorial.steps.map((step) => {
				const legacy = step as typeof step & {
					manipulationGate?: unknown;
					miniQuiz?: { questionIds: string[] };
				};
				const { manipulationGate, miniQuiz, ...rest } = legacy;
				const firstQuestionId = miniQuiz?.questionIds[0];
				const sourceQuestion = firstQuestionId ? poolById.get(firstQuestionId) : undefined;
				const checkpointQuestion = sourceQuestion
					? { ...sourceQuestion, id: `${step.id}-checkpoint` }
					: undefined;
				const checkpoint =
					manipulationGate || checkpointQuestion
						? {
								...(manipulationGate ? { action: manipulationGate } : {}),
								...(checkpointQuestion ? { question: checkpointQuestion } : {})
							}
						: undefined;
				return {
					...rest,
					...(checkpoint ? { checkpoint } : {})
				};
			});
			expect(withoutLocalizedLiterals(resolved.activity.tutorial.steps), referenceTopic.id).toEqual(
				expectedSteps
			);
			expect(withoutLocalizedLiterals(resolved.activity.pool), referenceTopic.id).toEqual(
				cleanReference.activity.pool
			);
			expect(resolved.activity.layer).toBe(referenceTopic.activity.layer);
			expect(resolved.activity.requiresNotation).toBe(referenceTopic.activity.requiresNotation);
		}
	});

	it('builds the same catalog from the module collection and Section modules', () => {
		const rebuilt = buildCatalogFromModules(contentCatalog.sections, topicContentModules);
		expect(validateCatalog(rebuilt)).toEqual([]);
		expect(rebuilt.topics.map((topic) => topic.id)).toEqual(
			contentCatalog.topics.map((topic) => topic.id)
		);
	});
});

describe('Topic content snapshots', () => {
	for (const module of topicContentModules) {
		it(`locks the generated Questions of ${module.id}`, () => {
			const topic = resolveTopicContent(module);
			expect(topic.activity.pool.questions).toMatchSnapshot();
		});
	}

	it('locks Questions generated from a template module', () => {
		const module = {
			id: 'snapshot-topic',
			parentId: 'snapshot-section',
			title: 'Snapshot topic',
			activity: {
				id: 'activity-snapshot-topic',
				layer: 'cultural' as const,
				requiresNotation: false
			},
			steps: [
				{
					id: 'snapshot-step',
					blocks: [{ kind: 'text' as const, content: 'Name the note.' }],
					representations: ['keyboard' as const]
				}
			],
			quiz: {
				length: 1,
				difficulty: 'easy' as const,
				kind: 'templates' as const,
				templates: [generatedTemplate]
			}
		};
		expect(validateTopicContentModule(module)).toEqual([]);
		expect(resolveTopicContent(module, { seed: 3 }).activity.pool.questions).toMatchSnapshot();
	});
});
