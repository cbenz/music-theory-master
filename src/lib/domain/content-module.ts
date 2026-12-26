import {
	isLayer,
	isQuestionDifficulty,
	validateCatalog,
	type ContentCatalog,
	type MixedActivity,
	type Question,
	type QuestionDifficulty,
	type Section,
	type Step,
	type Topic
} from './catalog';
import {
	generateQuestions,
	validateQuestionTemplate,
	type QuestionTemplate
} from './question-generation';
import type { ValidationIssue } from './types';

export type DraftQuestionPool = {
	kind: 'draft';
	questions: Question[];
};

export type TemplateQuestionPool = {
	kind: 'templates';
	templates: QuestionTemplate[];
};

export type TopicQuizConfiguration = {
	/** Number of Questions drawn into the fixed Topic Quiz. */
	length: number;
	difficulty: QuestionDifficulty;
} & (DraftQuestionPool | TemplateQuestionPool);

export type TopicContentActivity = Omit<MixedActivity, 'topicId' | 'tutorial' | 'pool'>;

export type TopicContentModule = {
	id: string;
	parentId: string;
	title?: string;
	titleKey?: string;
	quizKind?: 'standard' | 'rhythm-tapping';
	/** Marks mechanically migrated content kept until its Topic is authored. */
	draft?: boolean;
	activity: TopicContentActivity;
	steps: Step[];
	quiz: TopicQuizConfiguration;
};

export type ResolveTopicContentOptions = {
	seed?: number;
};

function issue(code: string, message: string, path?: string): ValidationIssue {
	return { code, message, ...(path ? { path } : {}) };
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function questionsForTemplates(
	module: TopicContentModule,
	templates: QuestionTemplate[],
	seed: number
): Question[] {
	return templates.flatMap((template, index) =>
		generateQuestions(template, {
			seed: seed + index * 7919,
			count: 1,
			topicId: module.id
		})
	);
}

export function resolveTopicContent(
	module: TopicContentModule,
	options: ResolveTopicContentOptions = {}
): Topic {
	const { activity, steps, quiz } = module;
	const questions =
		quiz.kind === 'templates'
			? questionsForTemplates(module, quiz.templates, options.seed ?? 0)
			: quiz.questions;
	return {
		id: module.id,
		parentId: module.parentId,
		title: module.title ?? module.titleKey ?? module.id,
		...(module.titleKey !== undefined ? { titleKey: module.titleKey } : {}),
		...(module.quizKind !== undefined ? { quizKind: module.quizKind } : {}),
		activity: {
			...activity,
			topicId: module.id,
			tutorial: { steps },
			pool: { questions },
			quizConfig: { length: quiz.length, difficulty: quiz.difficulty }
		}
	};
}

export function buildCatalogFromModules(
	sections: Section[],
	modules: TopicContentModule[],
	options: ResolveTopicContentOptions = {}
): ContentCatalog {
	return {
		sections,
		topics: modules.map((module) => resolveTopicContent(module, options))
	};
}

function validateModuleShape(input: unknown, issues: ValidationIssue[]): void {
	if (!isObject(input)) {
		issues.push(issue('invalid-content-module', 'Topic content module must be an object'));
		return;
	}
	if (!isNonEmptyString(input.id)) {
		issues.push(issue('invalid-module-id', 'Topic content module must have an id', 'id'));
	}
	if (!isNonEmptyString(input.parentId)) {
		issues.push(
			issue('invalid-parent-id', 'Topic content module must have a parent Section', 'parentId')
		);
	}
	if (!isNonEmptyString(input.title) && !isNonEmptyString(input.titleKey)) {
		issues.push(
			issue('invalid-module-title', 'Topic content module must have a title or title key', 'title')
		);
	}
	if (
		input.quizKind !== undefined &&
		input.quizKind !== 'standard' &&
		input.quizKind !== 'rhythm-tapping'
	) {
		issues.push(issue('invalid-quiz-kind', 'Unknown quiz kind', 'quizKind'));
	}
	if (input.draft !== undefined && typeof input.draft !== 'boolean') {
		issues.push(issue('invalid-draft-flag', 'Draft flag must be a boolean', 'draft'));
	}
	if (!isObject(input.activity)) {
		issues.push(
			issue('invalid-activity', 'Topic content module must declare its activity', 'activity')
		);
	} else {
		if (!isNonEmptyString(input.activity.id)) {
			issues.push(issue('invalid-activity-id', 'Topic activity must have an id', 'activity.id'));
		}
		if (!isLayer(input.activity.layer)) {
			issues.push(
				issue(
					'invalid-layer',
					`Activity has an invalid layer ${String(input.activity.layer)}`,
					'activity.layer'
				)
			);
		}
		if (typeof input.activity.requiresNotation !== 'boolean') {
			issues.push(
				issue(
					'invalid-requires-notation',
					'Topic activity must declare whether it requires notation',
					'activity.requiresNotation'
				)
			);
		}
	}
	if (!Array.isArray(input.steps)) {
		issues.push(issue('invalid-steps', 'Topic content module must declare steps', 'steps'));
	}
}

function validateQuizConfiguration(
	input: Record<string, unknown>,
	issues: ValidationIssue[]
): void {
	const quiz = input.quiz;
	if (!isObject(quiz)) {
		issues.push(issue('invalid-quiz', 'Topic content module must declare a quiz', 'quiz'));
		return;
	}
	if (!Number.isInteger(quiz.length) || (quiz.length as number) <= 0) {
		issues.push(
			issue('invalid-quiz-length', 'Quiz length must be a positive integer', 'quiz.length')
		);
	}
	if (!isQuestionDifficulty(quiz.difficulty)) {
		issues.push(
			issue(
				'invalid-quiz-difficulty',
				`Unknown quiz difficulty ${String(quiz.difficulty)}`,
				'quiz.difficulty'
			)
		);
	}
	const kind = quiz.kind;
	if (kind !== 'draft' && kind !== 'templates') {
		issues.push(
			issue('invalid-question-source', `Unknown Question source ${String(kind)}`, 'quiz.kind')
		);
		return;
	}
	if (kind === 'draft') {
		if (input.draft !== true) {
			issues.push(
				issue(
					'draft-source-requires-draft-module',
					'A draft Question pool requires a draft Topic module',
					'quiz.kind'
				)
			);
		}
		if (!Array.isArray(quiz.questions)) {
			issues.push(
				issue('invalid-question-pool', 'Draft Question pool must be an array', 'quiz.questions')
			);
		} else if (quiz.questions.length === 0) {
			issues.push(
				issue('empty-question-pool', 'Question pool must contain Questions', 'quiz.questions')
			);
		}
		return;
	}
	if (!Array.isArray(quiz.templates)) {
		issues.push(
			issue(
				'invalid-question-templates',
				'Template Question source must be an array',
				'quiz.templates'
			)
		);
		return;
	}
	if (quiz.templates.length === 0) {
		issues.push(
			issue('empty-question-pool', 'Question templates must not be empty', 'quiz.templates')
		);
		return;
	}
	const seenTemplateIds = new Set<string>();
	quiz.templates.forEach((template, index) => {
		const templateIssues = validateQuestionTemplate(template as QuestionTemplate);
		for (const templateIssue of templateIssues) {
			issues.push(
				issue(
					templateIssue.code,
					templateIssue.message,
					`quiz.templates[${index}].${templateIssue.path ?? ''}`.replace(/\.$/, '')
				)
			);
		}
		if (isObject(template)) {
			const id = template.id;
			if (isNonEmptyString(id)) {
				if (seenTemplateIds.has(id)) {
					issues.push(
						issue(
							'duplicate-template-id',
							`Duplicate Question template id ${id}`,
							`quiz.templates[${index}].id`
						)
					);
				}
				seenTemplateIds.add(id);
			}
			if (isNonEmptyString(template.topicId) && template.topicId !== input.id) {
				issues.push(
					issue(
						'template-topic-mismatch',
						`Question template ${String(template.id)} belongs to topic ${String(template.topicId)}, not ${String(input.id)}`,
						`quiz.templates[${index}].topicId`
					)
				);
			}
		}
	});
}

export function validateTopicContentModule(input: unknown): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	validateModuleShape(input, issues);
	if (!isObject(input)) return issues;
	validateQuizConfiguration(input, issues);

	// Run catalog schema validation when the basic shape can be resolved.
	if (
		isNonEmptyString(input.id) &&
		isNonEmptyString(input.parentId) &&
		isObject(input.activity) &&
		Array.isArray(input.steps) &&
		isObject(input.quiz) &&
		(input.quiz.kind === 'draft' || input.quiz.kind === 'templates') &&
		!issues.some(
			(entry) =>
				entry.code === 'invalid-quiz-kind' ||
				entry.code === 'invalid-question-source' ||
				entry.code === 'invalid-question-templates' ||
				entry.code === 'invalid-question-pool' ||
				entry.code === 'empty-question-pool'
		)
	) {
		let topic: Topic | undefined;
		try {
			topic = resolveTopicContent(input as unknown as TopicContentModule, { seed: 0 });
		} catch (error) {
			issues.push(
				issue(
					'question-generation-failed',
					error instanceof Error ? error.message : 'Question generation failed',
					'quiz'
				)
			);
		}
		if (topic) {
			const catalog: ContentCatalog = {
				sections: [{ id: input.parentId, title: input.parentId }],
				topics: [topic]
			};
			for (const catalogIssue of validateCatalog(catalog)) {
				issues.push(catalogIssue);
			}
			const length = input.quiz.length;
			const poolSize = topic.activity.pool.questions.length;
			if (
				typeof length === 'number' &&
				Number.isInteger(length) &&
				length > 0 &&
				length > poolSize
			) {
				issues.push(
					issue(
						'insufficient-question-pool',
						`Quiz length ${length} exceeds the Question pool size ${poolSize}`,
						'quiz.length'
					)
				);
			}
		}
	}
	return issues;
}

export function validateContentModules(modules: unknown): ValidationIssue[] {
	if (!Array.isArray(modules)) {
		return [issue('invalid-content-modules', 'Content modules must be an array', 'topics')];
	}
	const issues: ValidationIssue[] = [];
	const seenIds = new Set<string>();
	modules.forEach((module, index) => {
		if (isObject(module) && isNonEmptyString(module.id)) {
			if (seenIds.has(module.id)) {
				issues.push(
					issue(
						'duplicate-module-id',
						`Duplicate Topic module id ${module.id}`,
						`topics[${index}].id`
					)
				);
			}
			seenIds.add(module.id);
		}
		for (const moduleIssue of validateTopicContentModule(module)) {
			issues.push({
				...moduleIssue,
				...(moduleIssue.path
					? { path: `topics[${index}].${moduleIssue.path}` }
					: { path: `topics[${index}]` })
			});
		}
	});
	return issues;
}
