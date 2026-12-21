import { getActivity } from './catalog';
import { DEFAULT_QUIZ_QUESTION_COUNT } from './question-generators';
import { upsertMissedQuestionReview } from './review';
import type { ContentCatalog, ProgressRecord, Question, QuizActivity, UserData } from './types';

export const MAX_RECENT_SESSIONS = 10;

export type QuizAnswerRecord = {
	questionId: string;
	answer: unknown;
	correct: boolean;
};

export type QuizSession = {
	activityId: string;
	seed: number;
	questions: Question[];
	answers: QuizAnswerRecord[];
	currentIndex: number;
	completed: boolean;
};

export type QuizSessionScore = {
	score: number;
	total: number;
};

export type QuizSessionResultInput = {
	score: number;
	total: number;
	at?: string;
	missedQuestions?: Question[];
};

function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function valuesEqual(left: unknown, right: unknown): boolean {
	if (Object.is(left, right)) return true;
	if (typeof left !== 'object' || typeof right !== 'object' || left === null || right === null) {
		return false;
	}
	try {
		return JSON.stringify(left) === JSON.stringify(right);
	} catch {
		return false;
	}
}

export function generateQuizQuestions(
	activity: QuizActivity,
	options: { seed: number; count?: number }
): Question[] {
	return activity.generator({
		topicId: activity.topicId,
		skill: activity.skill,
		level: activity.level,
		seed: options.seed,
		count: options.count ?? DEFAULT_QUIZ_QUESTION_COUNT
	});
}

export function createQuizSession(
	activity: QuizActivity,
	options: { seed?: number; count?: number } = {}
): QuizSession {
	const seed = options.seed ?? 0;
	const questions = generateQuizQuestions(activity, {
		seed,
		count: options.count ?? DEFAULT_QUIZ_QUESTION_COUNT
	});
	return {
		activityId: activity.id,
		seed,
		questions,
		answers: [],
		currentIndex: 0,
		completed: questions.length === 0
	};
}

export function getCurrentQuizQuestion(session: QuizSession): Question | undefined {
	if (session.completed) return undefined;
	return session.questions[session.currentIndex];
}

export function isAnswerCorrect(question: Question, answer: unknown): boolean {
	return valuesEqual(question.expectedAnswer.value, answer);
}

export function answerCurrentQuestion(session: QuizSession, answer: unknown): QuizSession {
	if (session.completed) {
		throw new Error('Quiz session is already completed');
	}
	const question = session.questions[session.currentIndex];
	if (!question) {
		throw new Error('Quiz session has no current question');
	}
	const nextAnswers = [
		...session.answers.map((record) => ({ ...record })),
		{
			questionId: question.id,
			answer,
			correct: isAnswerCorrect(question, answer)
		}
	];
	const nextIndex = session.currentIndex + 1;
	return {
		...session,
		questions: session.questions.map((item) => clone(item)),
		answers: nextAnswers,
		currentIndex: nextIndex,
		completed: nextIndex >= session.questions.length
	};
}

export function getQuizSessionScore(session: QuizSession): QuizSessionScore {
	return {
		score: session.answers.filter((answer) => answer.correct).length,
		total: session.questions.length
	};
}

export function getMissedQuizQuestions(session: QuizSession): Question[] {
	const missedIds = new Set(
		session.answers.filter((answer) => !answer.correct).map((answer) => answer.questionId)
	);
	return session.questions
		.filter((question) => missedIds.has(question.id))
		.map((question) => clone(question));
}

function validateQuizResult(result: QuizSessionResultInput): void {
	const valid =
		Number.isInteger(result.total) &&
		result.total >= 1 &&
		Number.isInteger(result.score) &&
		result.score >= 0 &&
		result.score <= result.total;
	if (!valid) {
		throw new Error(`Invalid quiz result: ${result.score}/${result.total}`);
	}
}

export function recordQuizSession(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	result: QuizSessionResultInput
): UserData {
	const activity = getActivity(catalog, activityId);
	if (!activity) {
		throw new Error(`Unknown activity: ${activityId}`);
	}
	if (activity.kind !== 'quiz') {
		throw new Error(`Activity ${activityId} is not a quiz activity`);
	}
	validateQuizResult(result);

	const at = result.at ?? new Date().toISOString();
	const existing = data.progress[activityId];
	const recentSessions = [...(existing?.recentSessions ?? []).map((session) => ({ ...session }))];
	recentSessions.push({ at, score: result.score, total: result.total });

	const record: ProgressRecord = {
		activityId,
		status: 'done',
		attempts: (existing?.attempts ?? 0) + result.total,
		successes: (existing?.successes ?? 0) + result.score,
		lastPracticedAt: at,
		recentSessions: recentSessions.slice(-MAX_RECENT_SESSIONS),
		...(existing?.tutorialStepId !== undefined ? { tutorialStepId: existing.tutorialStepId } : {}),
		...(existing?.tutorialSteps !== undefined
			? { tutorialSteps: clone(existing.tutorialSteps) }
			: {}),
		...(existing?.visited !== undefined ? { visited: existing.visited } : {})
	};

	let next: UserData = {
		...clone(data),
		progress: {
			...clone(data.progress),
			[activityId]: record
		}
	};

	for (const question of result.missedQuestions ?? []) {
		next = upsertMissedQuestionReview(next, question, at);
	}

	return next;
}
