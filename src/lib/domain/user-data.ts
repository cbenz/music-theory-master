import { contentCatalog } from './content';
import { defaultNoteNaming } from './note-naming';
import { clone, emptyTopicProgress } from './shared';
import { findExplore } from './catalog';
import type {
	Locale,
	MetronomeSoundId,
	NoteNaming,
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

export function setMetronomeSound(data: UserData, metronomeSound: MetronomeSoundId): UserData {
	return { ...clone(data), settings: { ...clone(data.settings), metronomeSound } };
}

export function setMetronomeVolume(data: UserData, metronomeVolume: number): UserData {
	const clamped = Math.min(100, Math.max(0, Math.round(metronomeVolume)));
	return { ...clone(data), settings: { ...clone(data.settings), metronomeVolume: clamped } };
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

export function recordExploreVisit(data: UserData, exploreId: string): UserData {
	if (!exploreId || exploreId.trim().length === 0) {
		throw new Error('Explore id is required');
	}
	if (!findExplore(contentCatalog, exploreId)) {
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

export type MiniQuizAnswerMap = Record<string, Record<string, Record<string, unknown>>>;

export function getMiniQuizAnswers(
	data: UserData,
	scopeId: string,
	stepId: string
): Record<string, unknown> {
	return data.miniQuizAnswers[scopeId]?.[stepId] ?? {};
}

export function setMiniQuizAnswer(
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
