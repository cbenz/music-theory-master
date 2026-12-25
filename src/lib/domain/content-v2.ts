import rawCatalog from './content-v2-data.json';
import {
	HARMONY_SECTION_EXPLORERS,
	HARMONY_SECTION_QUIZ,
	HARMONY_TOPICS,
	SCALES_SECTION_EXPLORERS,
	SCALES_SECTION_QUIZ,
	SCALES_TOPICS
} from './scales-harmony-content';
import type { V2ContentCatalog, V2Question, V2Topic } from './v2';

const BASE_CATALOG = rawCatalog as unknown as V2ContentCatalog;

const SECTIONS = BASE_CATALOG.sections.map((section) => {
	if (section.id === 'scales-keys') {
		return {
			...section,
			explore: [...(section.explore ?? []), ...SCALES_SECTION_EXPLORERS],
			quiz: SCALES_SECTION_QUIZ
		};
	}
	if (section.id === 'harmony-progressions') {
		return {
			...section,
			explore: [...(section.explore ?? []), ...HARMONY_SECTION_EXPLORERS],
			quiz: HARMONY_SECTION_QUIZ
		};
	}
	return section;
});

function normalizeQuestion(question: V2Question, topicId?: string): V2Question {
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

function normalizeTopic(topic: V2Topic): V2Topic {
	if (topic.id === 'note-names') {
		// Keep the direct note-identification questions first in practice, and
		// hide keyboard note names in the note-naming Activity so quizzes do not
		// spoil the answer while the learner can still toggle names elsewhere.
		const questions = [...topic.activity.pool.questions];
		const noteQuestions = questions.filter((question) => question.id.startsWith('v2-note-'));
		const otherQuestions = questions.filter((question) => !question.id.startsWith('v2-note-'));
		return {
			...topic,
			activity: {
				...topic.activity,
				keyboardNoteNames: false,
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
			pool: {
				questions: topic.activity.pool.questions.map((question) =>
					normalizeQuestion(question, topic.id)
				)
			}
		}
	};
}

const NORMALIZED_SECTIONS = SECTIONS.map((section) =>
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

export const contentCatalogV2: V2ContentCatalog = {
	sections: NORMALIZED_SECTIONS,
	topics: [...BASE_CATALOG.topics, ...SCALES_TOPICS, ...HARMONY_TOPICS].map(normalizeTopic)
};
