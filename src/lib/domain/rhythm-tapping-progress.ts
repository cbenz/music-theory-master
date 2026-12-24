import { summarizeTappingSession, type RhythmTappingRun } from './rhythm-tapping';
import { getV2Topic, type V2ContentCatalog } from './v2';
import type { QuizStatsState, TopicProgressState, TutorialProgressState, UserData } from './types';

export type RhythmTappingSessionInput = {
	runs: RhythmTappingRun[];
	at?: string;
};

function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function emptyTutorialState(): TutorialProgressState {
	return { status: 'not-started', steps: {}, completedAtLeastOnce: false };
}

function emptyQuizState(): QuizStatsState {
	return {
		status: 'not-started',
		attempts: 0,
		successes: 0,
		recentSessions: [],
		completedAtLeastOnce: false
	};
}

/**
 * Records a completed tapping quiz session on its Topic: attempts/successes
 * count the target taps, bestScore keeps the best run percentage, and a
 * session summary (average score out of 100) feeds recent sessions. Shared
 * per-Question SRS is untouched because tapping attempts are not Questions.
 */
export function recordRhythmTappingSession(
	catalog: V2ContentCatalog,
	data: UserData,
	topicId: string,
	result: RhythmTappingSessionInput
): UserData {
	if (!getV2Topic(catalog, topicId)) {
		throw new Error(`Unknown topic: ${topicId}`);
	}
	if (!Array.isArray(result.runs) || result.runs.length === 0) {
		throw new Error('Cannot record a tapping session without runs');
	}
	const summary = summarizeTappingSession(result.runs);
	const at = result.at ?? new Date().toISOString();
	const next = clone(data);
	const existing = next.topicProgress[topicId];
	const tutorial = existing?.tutorial ? clone(existing.tutorial) : emptyTutorialState();
	const quiz = existing?.quiz ? clone(existing.quiz) : emptyQuizState();

	quiz.status = 'done';
	quiz.attempts += summary.attempts;
	quiz.successes += summary.successes;
	quiz.lastPracticedAt = at;
	quiz.recentSessions = [
		...quiz.recentSessions,
		{ at, score: summary.averageScore, total: 100 }
	].slice(-10);
	if (summary.bestScore !== null) {
		quiz.bestScore = Math.max(quiz.bestScore ?? 0, summary.bestScore);
	}
	quiz.completedAtLeastOnce = true;

	const nextRecord: TopicProgressState = {
		...(existing ?? { topicId }),
		topicId,
		...(existing?.status !== undefined ? { status: existing.status } : {}),
		tutorial,
		quiz
	};
	next.topicProgress = { ...next.topicProgress, [topicId]: nextRecord };
	return next;
}
