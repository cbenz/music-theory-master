import { contentSections, getTopicContentModule, topicContentModules } from '../content/index.ts';
import { buildCatalogFromModules } from './content-module';
import type { ContentCatalog, Question, Topic } from './catalog';

export { getTopicContentModule, topicContentModules };

const BASE_CATALOG = buildCatalogFromModules(contentSections, topicContentModules);

function normalizeQuestion(question: Question, topicId?: string): Question {
	const parameters = { ...(question.parameters ?? {}) };
	const payload = question.statement.payload as
		{ options?: unknown; choices?: unknown } | undefined;
	const payloadOptions = Array.isArray(payload?.options)
		? payload.options
		: Array.isArray(payload?.choices)
			? payload.choices
			: undefined;
	if (!Array.isArray(parameters.options) && payloadOptions) {
		parameters.kind = typeof parameters.kind === 'string' ? parameters.kind : 'choice';
		parameters.options = payloadOptions as Array<{ id: string; text: string }>;
	}
	if (topicId === 'note-names' && parameters.noteNameOptions === undefined) {
		parameters.noteNameOptions = true;
	}
	if (Object.keys(parameters).length === 0) return question;
	return { ...question, parameters };
}

function normalizeSteps(steps: Topic['activity']['tutorial']['steps'], topicId: string) {
	return steps.map((step) =>
		step.checkpoint?.question
			? {
					...step,
					checkpoint: {
						...step.checkpoint,
						question: normalizeQuestion(step.checkpoint.question, topicId)
					}
				}
			: step
	);
}

function normalizeTopic(topic: Topic): Topic {
	if (topic.id === 'note-names') {
		// Keep the direct note-identification questions first in practice, and
		// hide keyboard note names in the note-naming Activity so quizzes do not
		// spoil the answer while the learner can still toggle names elsewhere.
		const questions = [...topic.activity.pool.questions];
		const noteQuestions = questions.filter((question) => question.id.startsWith('note-'));
		const otherQuestions = questions.filter((question) => !question.id.startsWith('note-'));
		return {
			...topic,
			activity: {
				...topic.activity,
				keyboardNoteNames: false,
				tutorial: {
					steps: normalizeSteps(topic.activity.tutorial.steps, topic.id)
				},
				pool: {
					questions: [...noteQuestions, ...otherQuestions].map((question) =>
						normalizeQuestion(question, topic.id)
					)
				}
			}
		};
	}
	return {
		...topic,
		activity: {
			...topic.activity,
			tutorial: {
				steps: normalizeSteps(topic.activity.tutorial.steps, topic.id)
			},
			pool: {
				questions: topic.activity.pool.questions.map((question) =>
					normalizeQuestion(question, topic.id)
				)
			}
		}
	};
}

const NORMALIZED_SECTIONS = BASE_CATALOG.sections.map((section) =>
	section.quiz?.questions
		? {
				...section,
				quiz: {
					...section.quiz,
					questions: section.quiz.questions.map((question) => normalizeQuestion(question))
				}
			}
		: section
);

export const contentCatalog: ContentCatalog = {
	sections: NORMALIZED_SECTIONS,
	topics: BASE_CATALOG.topics.map(normalizeTopic)
};
