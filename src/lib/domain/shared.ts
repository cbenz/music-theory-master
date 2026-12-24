import type { QuizStatsState, TutorialProgressState } from './types';

/** JSON-safe deep copy for domain documents. */
export function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

export function emptyTutorialState(): TutorialProgressState {
	return { status: 'not-started', steps: {}, completedAtLeastOnce: false };
}

export function emptyQuizState(): QuizStatsState {
	return {
		status: 'not-started',
		attempts: 0,
		successes: 0,
		recentSessions: [],
		completedAtLeastOnce: false
	};
}

export function emptyTopicProgress(topicId: string) {
	return {
		topicId,
		tutorial: emptyTutorialState(),
		quiz: emptyQuizState()
	};
}
