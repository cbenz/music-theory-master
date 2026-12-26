import { summarizeTappingSession, type RhythmTappingRun } from './rhythm-tapping';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import { getTopic, type ContentCatalog } from './catalog';
import type { TopicProgressState, UserData } from './types';

export type RhythmTappingSessionInput = {
	runs: RhythmTappingRun[];
	at?: string;
};

/**
 * Records a completed tapping quiz session on its Topic: attempts/successes
 * count the target taps, bestScore keeps the best run percentage, and a
 * session summary (average score out of 100) feeds recent sessions. Shared
 * per-Question SRS is untouched because tapping attempts are not Questions.
 * Topic Awards are intentionally not updated either: a tapping run is not a
 * sequence of first-attempt Answers like the fixed Question-based Topic Quiz.
 */
export function recordRhythmTappingSession(
	catalog: ContentCatalog,
	data: UserData,
	topicId: string,
	result: RhythmTappingSessionInput
): UserData {
	if (!getTopic(catalog, topicId)) {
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
