import { contentCatalogV2 } from './content-v2';
import { defaultNoteNaming } from './note-naming';
import { clone, emptyTopicProgress } from './shared';
import { evaluateV2Answer } from './v2-quiz';
import { findV2Explore, type V2Question } from './v2';
import type {
	Answer,
	Locale,
	NoteNaming,
	PinnedQuestion,
	ProgressStatus,
	QuestionSrsState,
	TopicProgressState,
	UserData
} from './types';

export {
	CURRENT_USER_DATA_VERSION,
	createDefaultUserData,
	migrateUserData
} from './user-data-schema';

export function setUserDataLocale(data: UserData, locale: Locale): UserData {
	const next = clone(data);
	// Follow the locale default while the learner has not explicitly chosen a
	// different note naming convention.
	if (next.settings.noteNaming === defaultNoteNaming(data.locale)) {
		next.settings.noteNaming = defaultNoteNaming(locale);
	}
	next.locale = locale;
	return next;
}

export function setHideStaff(data: UserData, hideStaff: boolean): UserData {
	return { ...clone(data), settings: { ...clone(data.settings), hideStaff } };
}

export function setNoteNaming(data: UserData, noteNaming: NoteNaming): UserData {
	return { ...clone(data), settings: { ...clone(data.settings), noteNaming } };
}

export function setKeyboardNoteNames(data: UserData, keyboardNoteNames: boolean): UserData {
	return { ...clone(data), settings: { ...clone(data.settings), keyboardNoteNames } };
}

export function getTopicProgress(data: UserData, topicId: string): TopicProgressState | undefined {
	return data.topicProgress[topicId];
}

export function setTopicStatus(data: UserData, topicId: string, status: ProgressStatus): UserData {
	const next = clone(data);
	const existing = next.topicProgress[topicId] ?? emptyTopicProgress(topicId);
	if (status === 'done' && existing.tutorial.completedAtLeastOnce !== true) {
		throw new Error(
			`Topic ${topicId} cannot be marked done until its Tutorial has been completed at least once`
		);
	}
	existing.status = status;
	existing.tutorial.status = status;
	next.topicProgress[topicId] = existing;
	return next;
}

export function getQuestionSrs(data: UserData, questionId: string): QuestionSrsState | undefined {
	return data.questionSrs[questionId];
}

export function listPinnedQuestions(data: UserData): PinnedQuestion[] {
	return data.pinnedQuestions.map((item) => clone(item));
}

export function getPinnedQuestion(data: UserData, pinnedId: string): PinnedQuestion | undefined {
	const found = data.pinnedQuestions.find((item) => item.id === pinnedId);
	return found ? clone(found) : undefined;
}

export function isQuestionPinned(data: UserData, questionId: string): boolean {
	return data.pinnedQuestions.some((item) => item.id === questionId);
}

export function pinQuestion(
	data: UserData,
	question: V2Question,
	at: string = new Date().toISOString()
): UserData {
	const snapshot: PinnedQuestion = {
		id: question.id,
		question: clone(question),
		pinnedAt: at
	};
	const pinnedQuestions = data.pinnedQuestions.map((item) => clone(item));
	const existingIndex = pinnedQuestions.findIndex((item) => item.id === snapshot.id);
	if (existingIndex === -1) {
		pinnedQuestions.push(snapshot);
	} else {
		pinnedQuestions[existingIndex] = snapshot;
	}
	return { ...clone(data), pinnedQuestions };
}

export function unpinQuestion(data: UserData, pinnedId: string): UserData {
	if (!data.pinnedQuestions.some((item) => item.id === pinnedId)) {
		throw new Error(`Unknown pinned question: ${pinnedId}`);
	}
	return {
		...clone(data),
		pinnedQuestions: data.pinnedQuestions
			.filter((item) => item.id !== pinnedId)
			.map((item) => clone(item))
	};
}

export type PinnedReplayResult = {
	correct: boolean;
	expectedAnswer: Answer;
	data: UserData;
};

export function replayPinnedQuestion(
	data: UserData,
	pinnedId: string,
	answer: unknown
): PinnedReplayResult {
	const pinned = data.pinnedQuestions.find((item) => item.id === pinnedId);
	if (!pinned) {
		throw new Error(`Unknown pinned question: ${pinnedId}`);
	}
	// Replaying a pinned question is unscored: the same document is returned untouched.
	return {
		correct: evaluateV2Answer(pinned.question, answer).status === 'correct',
		expectedAnswer: clone(pinned.question.expectedAnswer),
		data
	};
}

export function recordV2ExploreVisit(data: UserData, exploreId: string): UserData {
	if (!exploreId || exploreId.trim().length === 0) {
		throw new Error('Explore id is required');
	}
	if (!findV2Explore(contentCatalogV2, exploreId)) {
		throw new Error(`Unknown Explore activity: ${exploreId}`);
	}
	return {
		...clone(data),
		exploreVisits: {
			...clone(data.exploreVisits),
			[exploreId]: { visited: true }
		}
	};
}

export type V2MiniQuizAnswerMap = Record<string, Record<string, Record<string, unknown>>>;

export function getV2MiniQuizAnswers(
	data: UserData,
	scopeId: string,
	stepId: string
): Record<string, unknown> {
	return data.miniQuizAnswers[scopeId]?.[stepId] ?? {};
}

export function setV2MiniQuizAnswer(
	data: UserData,
	scopeId: string,
	stepId: string,
	questionId: string,
	answer: unknown
): UserData {
	const next = clone(data);
	const scope = next.miniQuizAnswers[scopeId] ?? {};
	const step = scope[stepId] ?? {};
	step[questionId] = clone(answer);
	scope[stepId] = step;
	next.miniQuizAnswers[scopeId] = scope;
	return next;
}
