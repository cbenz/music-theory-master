import { isAwardTier } from './awards';
import { defaultNoteNaming } from './note-naming';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import {
	isLayer,
	isPerception,
	isProduction,
	isQuestionFormat,
	isQuestionDifficulty,
	type Question
} from './catalog';
import { isGeneratorKind, validateGenerator } from './object-generators';
import { isRepresentation, normalizeRepresentation } from './representations';
import type {
	Answer,
	ExploreVisit,
	Favorites,
	Locale,
	NoteNaming,
	ProgressStatus,
	QuestionSrsState,
	QuizStatsState,
	TopicProgressState,
	TutorialProgressState,
	UserData,
	UserSettings
} from './types';
import type { CustomQuizConfig, CustomQuizStats, StarredCustomQuiz } from './custom-quiz';

export const CURRENT_USER_DATA_VERSION = 10;

type JsonRecord = Record<string, unknown>;

type LegacyTarget =
	{ kind: 'explore' } | { kind: 'section-quiz' } | { kind: 'activity'; topicId: string };

const LEGACY_ACTIVITY_TARGETS: Record<string, LegacyTarget> = {
	'explore-frequency': { kind: 'explore' },
	'explore-note-names': { kind: 'explore' },
	'explore-note-representations': { kind: 'explore' },
	'explore-interference': { kind: 'explore' },
	'explore-timbre': { kind: 'explore' },
	'explore-chords': { kind: 'explore' },
	'explore-interval-identification': { kind: 'explore' },
	'explore-interval-construction': { kind: 'explore' },
	'tutorial-vibration-to-pitch': { kind: 'activity', topicId: 'frequency' },
	'quiz-sound-acoustics-compare-1': { kind: 'activity', topicId: 'frequency' },
	'tutorial-sound-colour': { kind: 'activity', topicId: 'sound-colour' },
	'quiz-sound-acoustics-identify-1': { kind: 'activity', topicId: 'sound-colour' },
	'tutorial-note-names': { kind: 'activity', topicId: 'note-names' },
	'quiz-note-names-identify-1': { kind: 'activity', topicId: 'note-names' },
	'quiz-note-names-construct-1': { kind: 'activity', topicId: 'note-names' },
	'tutorial-staff-reading': { kind: 'activity', topicId: 'staff-reading' },
	'quiz-note-names-identify-2': { kind: 'activity', topicId: 'staff-reading' },
	'tutorial-intervals': { kind: 'activity', topicId: 'intervals' },
	'tutorial-intervals-ratios': { kind: 'activity', topicId: 'intervals-ratios' },
	'tutorial-intervals-consonance': { kind: 'activity', topicId: 'intervals-consonance' },
	'quiz-intervals-ratio-1': { kind: 'activity', topicId: 'intervals-ratios' },
	'quiz-intervals-consonance-1': { kind: 'activity', topicId: 'intervals-consonance' },
	'quiz-intervals-identify-1': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-identify-2': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-identify-3': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-construct-1': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-construct-2': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-construct-3': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-compare-1': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-compare-2': { kind: 'activity', topicId: 'intervals' },
	'quiz-intervals-compare-3': { kind: 'activity', topicId: 'intervals' },
	'tutorial-chords': { kind: 'activity', topicId: 'chords' },
	'tutorial-chords-ratios': { kind: 'activity', topicId: 'chords-ratios' },
	'tutorial-chords-consonance': { kind: 'activity', topicId: 'chords-consonance' },
	'quiz-chords-ratio-1': { kind: 'activity', topicId: 'chords-ratios' },
	'quiz-chords-consonance-1': { kind: 'activity', topicId: 'chords-consonance' },
	'quiz-chords-identify-1': { kind: 'activity', topicId: 'chords' },
	'quiz-chords-identify-2': { kind: 'activity', topicId: 'chords' },
	'quiz-chords-construct-1': { kind: 'activity', topicId: 'chords' },
	'quiz-chords-construct-2': { kind: 'activity', topicId: 'chords' },
	'quiz-chords-fix-1': { kind: 'activity', topicId: 'chords' },
	'quiz-chords-fix-2': { kind: 'activity', topicId: 'chords' },
	'quiz-sound-acoustics-recap': { kind: 'section-quiz' },
	'quiz-notes-notation-recap': { kind: 'section-quiz' },
	'quiz-intervals-recap': { kind: 'section-quiz' },
	'quiz-chords-recap': { kind: 'section-quiz' }
};

const LEGACY_SECTION_QUIZ_IDS = new Set([
	'quiz-sound-acoustics-recap',
	'quiz-notes-notation-recap',
	'quiz-intervals-recap',
	'quiz-chords-recap'
]);

const LEGACY_TOPIC_IDS: Record<string, string> = {
	'sound-acoustics': 'frequency',
	'notes-notation': 'note-names',
	'note-names': 'note-names',
	frequency: 'frequency',
	intervals: 'intervals',
	chords: 'chords',
	'scales-keys': 'major-scale',
	'harmony-progressions': 'chords-in-a-key'
};

type Migration = (document: JsonRecord) => JsonRecord;

function isRecord(value: unknown): value is JsonRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLocale(value: unknown): value is Locale {
	return value === 'fr' || value === 'en';
}

function normalizeLegacyTopicId(value: unknown): string | undefined {
	if (typeof value !== 'string' || value.length === 0) return undefined;
	return LEGACY_TOPIC_IDS[value] ?? value;
}

const MIGRATIONS: Record<number, Migration> = {
	// Version 0 is the unversioned draft shape: fill missing collections and settings.
	0: (document) => ({
		version: 1,
		locale: typeof document.locale === 'string' ? document.locale : 'en',
		settings: isRecord(document.settings)
			? { hideStaff: document.settings.hideStaff === true }
			: { hideStaff: false },
		progress: isRecord(document.progress) ? document.progress : {},
		reviewItems: Array.isArray(document.reviewItems) ? document.reviewItems : [],
		pinnedQuestions: Array.isArray(document.pinnedQuestions) ? document.pinnedQuestions : []
	}),
	// Version 1 -> 2: progress records gain per-step tutorial state; existing records stay valid.
	1: (document) => ({
		...document,
		version: 2
	}),
	// Version 2 -> 3: tutorial progress records without per-step state derive it from tutorialStepId.
	2: (document) => ({
		...document,
		version: 3,
		progress: migrateLegacyTutorialSteps(document.progress)
	}),
	// Version 3 -> 4: add per-Topic progress, shared per-Question SRS,
	// Section quiz progress, Explore visits and note-naming settings).
	3: (document) => migrateLegacyDataToV4(document),
	// Version 4 -> 5: convert review/pinned snapshots to Questions, move any
	// remaining Section quiz progress out of `progress`, and drop legacy fields.
	4: (document) => finalizeV5(document),
	// Version 5 -> 6: persist tutorial mini-quiz answers in the user data document.
	5: (document) => ({
		...document,
		version: 6,
		miniQuizAnswers: isRecord(document.miniQuizAnswers) ? document.miniQuizAnswers : {}
	}),
	// Version 6 -> 7: add Favorites (starred Topics).
	6: (document) => ({
		...document,
		version: 7,
		favorites: normalizeFavorites(document.favorites)
	}),
	// Version 7 -> 8: persist the active Quiz session for reload.
	7: (document) => ({
		...document,
		version: 8,
		activeQuizSession: document.activeQuizSession ?? null
	}),
	// Version 8 -> 9: store per-Topic Award streaks and earned tiers.
	8: (document) => ({
		...document,
		version: 9,
		topicAwards: isRecord(document.topicAwards) ? document.topicAwards : {}
	}),
	// Version 9 -> 10: store starred Custom quizzes beside starred Topics.
	9: (document) => ({
		...document,
		version: 10,
		favorites: normalizeFavorites(document.favorites)
	})
};

function migrateLegacyTutorialSteps(progress: unknown): unknown {
	if (!isRecord(progress)) return progress;
	const migrated: JsonRecord = {};
	for (const [activityId, value] of Object.entries(progress)) {
		if (!isRecord(value)) {
			migrated[activityId] = value;
			continue;
		}
		const record: JsonRecord = { ...value };
		if (typeof record.activityId !== 'string') {
			record.activityId = activityId;
		}
		if (record.tutorialSteps === undefined && typeof record.tutorialStepId === 'string') {
			record.tutorialSteps = {
				[record.tutorialStepId]:
					record.status === 'done' ? { reached: true, passed: true } : { reached: true }
			};
		}
		migrated[activityId] = record;
	}
	return migrated;
}

function mergeStatus(left: ProgressStatus, right: ProgressStatus): ProgressStatus {
	if (left === 'done' || right === 'done') return 'done';
	if (left === 'in-progress' || right === 'in-progress') return 'in-progress';
	return 'not-started';
}

function isProgressStatus(value: unknown): value is ProgressStatus {
	return value === 'not-started' || value === 'in-progress' || value === 'done';
}

function timestampOf(value: unknown): number {
	return typeof value === 'string' ? Date.parse(value) : Number.NaN;
}

function latestTimestamp(left: string | undefined, right: unknown): string | undefined {
	if (typeof right !== 'string') return left;
	if (!left) return right;
	const leftTime = Date.parse(left);
	const rightTime = Date.parse(right);
	return Number.isNaN(leftTime) || (!Number.isNaN(rightTime) && rightTime >= leftTime)
		? right
		: left;
}

function inferLegacyKind(record: JsonRecord): 'tutorial' | 'quiz' | 'explore' {
	if (record.visited === true && record.status === undefined) return 'explore';
	if (record.tutorialSteps !== undefined || typeof record.tutorialStepId === 'string') {
		return 'tutorial';
	}
	if (record.attempts !== undefined || record.successes !== undefined) return 'quiz';
	return 'explore';
}

function resolveLegacyTarget(activityId: string, rawRecord: JsonRecord): LegacyTarget {
	const known = LEGACY_ACTIVITY_TARGETS[activityId];
	if (known) return known;
	const inferred = inferLegacyKind(rawRecord);
	if (inferred === 'explore') return { kind: 'explore' };
	if (LEGACY_SECTION_QUIZ_IDS.has(activityId)) return { kind: 'section-quiz' };
	const topicId = normalizeLegacyTopicId(rawRecord.topicId) ?? normalizeLegacyTopicId(activityId);
	return { kind: 'activity', topicId: topicId ?? 'frequency' };
}

function readTutorialRecord(
	rawRecord: JsonRecord,
	entry: { tutorial?: TutorialProgressState }
): TutorialProgressState {
	const status = isProgressStatus(rawRecord.status) ? rawRecord.status : 'not-started';
	const tutorial = entry.tutorial ?? emptyTutorialState();
	tutorial.status = mergeStatus(tutorial.status, status);
	const rawSteps = isRecord(rawRecord.tutorialSteps) ? rawRecord.tutorialSteps : undefined;
	let steps = rawSteps;
	if (!steps && typeof rawRecord.tutorialStepId === 'string') {
		steps = {
			[rawRecord.tutorialStepId]:
				status === 'done' ? { reached: true, passed: true } : { reached: true }
		};
	}
	if (steps) {
		for (const [stepId, state] of Object.entries(steps)) {
			if (!isRecord(state)) continue;
			tutorial.steps[stepId] = {
				...tutorial.steps[stepId],
				reached: state.reached === true,
				...(typeof state.passed === 'boolean' ? { passed: state.passed } : {}),
				...(typeof state.skipped === 'boolean' ? { skipped: state.skipped } : {})
			};
		}
	}
	if (typeof rawRecord.tutorialStepId === 'string') {
		const currentTime = timestampOf(rawRecord.lastPracticedAt);
		const previousTime = timestampOf(tutorial.lastPracticedAt);
		if (!tutorial.currentStepId || Number.isNaN(previousTime) || currentTime >= previousTime) {
			tutorial.currentStepId = rawRecord.tutorialStepId;
		}
	}
	if (status === 'done') {
		tutorial.completedAtLeastOnce = true;
		tutorial.completedAt =
			latestTimestamp(tutorial.completedAt, rawRecord.lastPracticedAt) ?? tutorial.completedAt;
	}
	tutorial.lastPracticedAt = latestTimestamp(tutorial.lastPracticedAt, rawRecord.lastPracticedAt);
	return tutorial;
}

function readQuizRecord(rawRecord: JsonRecord, existing?: QuizStatsState): QuizStatsState {
	const status = isProgressStatus(rawRecord.status) ? rawRecord.status : 'not-started';
	const quiz = existing
		? { ...existing, recentSessions: [...existing.recentSessions] }
		: emptyQuizState();
	quiz.status = mergeStatus(quiz.status, status);
	quiz.attempts +=
		typeof rawRecord.attempts === 'number' && Number.isFinite(rawRecord.attempts)
			? rawRecord.attempts
			: 0;
	quiz.successes +=
		typeof rawRecord.successes === 'number' && Number.isFinite(rawRecord.successes)
			? rawRecord.successes
			: 0;
	if (Array.isArray(rawRecord.recentSessions)) {
		for (const session of rawRecord.recentSessions) {
			if (
				isRecord(session) &&
				typeof session.at === 'string' &&
				typeof session.score === 'number' &&
				typeof session.total === 'number'
			) {
				quiz.recentSessions.push({
					at: session.at,
					score: session.score,
					total: session.total
				});
			}
		}
	}
	if (status === 'done') quiz.completedAtLeastOnce = true;
	quiz.lastPracticedAt = latestTimestamp(quiz.lastPracticedAt, rawRecord.lastPracticedAt);
	return quiz;
}

function migrateLegacyDataToV4(document: JsonRecord): JsonRecord {
	const locale = document.locale === 'fr' ? 'fr' : 'en';
	const rawSettings = isRecord(document.settings) ? document.settings : {};
	const noteNaming: NoteNaming =
		rawSettings.noteNaming === 'letters' || rawSettings.noteNaming === 'solfege'
			? rawSettings.noteNaming
			: defaultNoteNaming(locale);
	const keyboardNoteNames =
		typeof rawSettings.keyboardNoteNames === 'boolean' ? rawSettings.keyboardNoteNames : true;
	const settings = {
		hideStaff: rawSettings.hideStaff === true,
		noteNaming,
		keyboardNoteNames
	};

	const legacyProgress = isRecord(document.progress) ? document.progress : {};
	const explorers: Record<string, ExploreVisit> = {};
	const topicProgress: Record<string, TopicProgressState> = {};
	const sectionQuizProgress: Record<string, QuizStatsState> = {};
	const topicRecords = new Map<
		string,
		{ tutorial?: TutorialProgressState; quiz?: QuizStatsState }
	>();

	for (const [activityId, rawRecord] of Object.entries(legacyProgress)) {
		if (!isRecord(rawRecord)) continue;
		const target = resolveLegacyTarget(activityId, rawRecord);
		if (target.kind === 'explore') {
			if (rawRecord.visited === true || target.kind === 'explore') {
				explorers[activityId] = { visited: true };
			}
			continue;
		}
		if (target.kind === 'section-quiz') {
			sectionQuizProgress[activityId] = readQuizRecord(rawRecord, sectionQuizProgress[activityId]);
			continue;
		}
		const kind =
			rawRecord.tutorialSteps !== undefined ||
			typeof rawRecord.tutorialStepId === 'string' ||
			rawRecord.attempts === undefined
				? inferLegacyKind(rawRecord)
				: inferLegacyKind(rawRecord);
		const entry = topicRecords.get(target.topicId) ?? {};
		if (kind === 'explore') {
			explorers[activityId] = { visited: true };
		} else if (kind === 'tutorial') {
			entry.tutorial = readTutorialRecord(rawRecord, entry);
		} else {
			entry.quiz = readQuizRecord(rawRecord, entry.quiz);
		}
		topicRecords.set(target.topicId, entry);
	}

	for (const [topicId, entry] of topicRecords) {
		const tutorial = entry.tutorial ?? emptyTutorialState();
		const quiz = entry.quiz ?? emptyQuizState();
		quiz.recentSessions.sort((left, right) => Date.parse(left.at) - Date.parse(right.at));
		quiz.recentSessions = quiz.recentSessions.slice(-10);
		if (quiz.recentSessions.length > 0) {
			quiz.bestScore = Math.max(
				...quiz.recentSessions.map((session) =>
					session.total > 0 ? Math.round((session.score / session.total) * 100) : 0
				)
			);
		}
		topicProgress[topicId] = { topicId, tutorial, quiz };
	}

	for (const [quizId, quiz] of Object.entries(sectionQuizProgress)) {
		quiz.recentSessions.sort((left, right) => Date.parse(left.at) - Date.parse(right.at));
		quiz.recentSessions = quiz.recentSessions.slice(-10);
		if (quiz.recentSessions.length > 0) {
			quiz.bestScore = Math.max(
				...quiz.recentSessions.map((session) =>
					session.total > 0 ? Math.round((session.score / session.total) * 100) : 0
				)
			);
		}
		sectionQuizProgress[quizId] = quiz;
	}

	const questionSrs: Record<string, QuestionSrsState> = {};
	if (Array.isArray(document.reviewItems)) {
		for (const item of document.reviewItems) {
			if (!isRecord(item) || !isRecord(item.question)) continue;
			const questionId = item.question.id;
			if (typeof questionId !== 'string' || questionId.length === 0) continue;
			if (
				!Number.isInteger(item.intervalIndex) ||
				(item.intervalIndex as number) < 0 ||
				typeof item.dueAt !== 'string'
			) {
				continue;
			}
			questionSrs[questionId] = {
				questionId,
				intervalIndex: item.intervalIndex as number,
				dueAt: item.dueAt,
				...(item.lastResult === 'pass' || item.lastResult === 'fail'
					? { lastResult: item.lastResult }
					: {})
			};
		}
	}

	return {
		...document,
		version: 4,
		settings,
		topicProgress,
		sectionQuizProgress,
		questionSrs,
		exploreVisits: explorers
	};
}

function finalizeV5(document: JsonRecord): JsonRecord {
	const locale = document.locale === 'fr' ? 'fr' : 'en';
	const rawSettings = isRecord(document.settings) ? document.settings : {};
	const noteNaming: NoteNaming =
		rawSettings.noteNaming === 'letters' || rawSettings.noteNaming === 'solfege'
			? rawSettings.noteNaming
			: defaultNoteNaming(locale);
	const keyboardNoteNames =
		typeof rawSettings.keyboardNoteNames === 'boolean' ? rawSettings.keyboardNoteNames : true;
	const settings: UserSettings = {
		hideStaff: rawSettings.hideStaff === true,
		noteNaming,
		keyboardNoteNames
	};

	const legacyProgress = isRecord(document.progress) ? document.progress : {};
	const sectionQuizProgress: Record<string, unknown> = isRecord(document.sectionQuizProgress)
		? { ...document.sectionQuizProgress }
		: {};
	for (const [activityId, rawRecord] of Object.entries(legacyProgress)) {
		if (!isRecord(rawRecord)) continue;
		if (!LEGACY_SECTION_QUIZ_IDS.has(activityId)) continue;
		if (activityId in sectionQuizProgress) continue;
		sectionQuizProgress[activityId] = readQuizRecord(rawRecord, undefined);
	}
	for (const [quizId, rawQuiz] of Object.entries(sectionQuizProgress)) {
		if (!isRecord(rawQuiz)) continue;
		const quiz = rawQuiz as unknown as QuizStatsState;
		if (Array.isArray(quiz.recentSessions)) {
			quiz.recentSessions = [...quiz.recentSessions]
				.sort((left, right) => Date.parse(left.at) - Date.parse(right.at))
				.slice(-10);
			if (quiz.recentSessions.length > 0 && quiz.bestScore === undefined) {
				quiz.bestScore = Math.max(
					...quiz.recentSessions.map((session) =>
						session.total > 0 ? Math.round((session.score / session.total) * 100) : 0
					)
				);
			}
		}
		sectionQuizProgress[quizId] = quiz;
	}

	const reviewItems = Array.isArray(document.reviewItems)
		? document.reviewItems.map((item) => normalizeReviewItem(item))
		: [];
	const pinnedQuestions = Array.isArray(document.pinnedQuestions)
		? document.pinnedQuestions.map((item) => normalizePinnedQuestion(item))
		: [];

	return {
		version: 5,
		locale,
		settings,
		topicProgress: isRecord(document.topicProgress) ? document.topicProgress : {},
		sectionQuizProgress,
		questionSrs: isRecord(document.questionSrs) ? document.questionSrs : {},
		exploreVisits: isRecord(document.exploreVisits) ? document.exploreVisits : {},
		reviewItems,
		pinnedQuestions
	};
}

function normalizeRepresentationArray(value: unknown): Question['representations'] {
	const candidates: unknown[] = [];
	if (Array.isArray(value)) {
		for (const item of value) candidates.push(item);
	} else if (isRecord(value)) {
		if (Array.isArray(value.allowed)) {
			for (const item of value.allowed) candidates.push(item);
		}
		if (typeof value.default === 'string') candidates.push(value.default);
	}
	const result: Question['representations'] = [];
	for (const candidate of candidates) {
		if (!isRepresentation(candidate)) continue;
		const normalized = normalizeRepresentation(candidate);
		if (!result.includes(normalized)) result.push(normalized);
	}
	return result.length > 0 ? result : ['audio'];
}

function legacyAnswer(value: unknown): Answer {
	if (isRecord(value) && typeof value.type === 'string') {
		return { type: value.type, value: clone(value.value) };
	}
	return { type: 'choice', value: clone(value) };
}

function normalizeQuestionSnapshot(value: unknown): Question {
	if (!isRecord(value)) throw new Error('Invalid question snapshot');
	const id = typeof value.id === 'string' ? value.id : '';
	const rawTopicId = typeof value.topicId === 'string' ? value.topicId : '';
	const topicId = normalizeLegacyTopicId(rawTopicId) ?? rawTopicId;
	if (!id || !topicId) throw new Error('Invalid question snapshot identity');
	const layer = isLayer(value.layer) ? value.layer : 'cultural';
	const statement = isRecord(value.statement)
		? clone(value.statement)
		: { text: typeof value.statement === 'string' ? value.statement : '' };
	const expectedAnswer = legacyAnswer(value.expectedAnswer);
	const representations = normalizeRepresentationArray(value.representations);
	const perception =
		value.perception === 'hear' || value.perception === 'read'
			? value.perception
			: representations.every((representation) => representation === 'audio')
				? 'hear'
				: 'read';
	const production =
		value.production === 'designate' ||
		value.production === 'play' ||
		value.production === 'sing' ||
		value.production === 'write' ||
		value.production === 'name'
			? value.production
			: 'name';
	const format =
		value.format === 'discriminate' ||
		value.format === 'construct' ||
		value.format === 'fix' ||
		value.format === 'identify'
			? value.format
			: 'identify';
	return {
		id,
		topicId,
		layer,
		...(typeof value.tradition === 'string' ? { tradition: value.tradition } : {}),
		perception,
		production,
		format,
		statement: { ...statement },
		expectedAnswer,
		representations,
		...(value.answerControl === 'note-selector' || value.answerControl === 'chord-selector'
			? { answerControl: value.answerControl }
			: {}),
		...(value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard'
			? { difficulty: value.difficulty }
			: {}),
		...(isRecord(value.typeLabel)
			? { typeLabel: clone(value.typeLabel) as Question['typeLabel'] }
			: {}),
		...(isRecord(value.generated)
			? { generated: clone(value.generated) as Question['generated'] }
			: {}),
		...(isRecord(value.hint) ? { hint: clone(value.hint) } : {}),
		...(isRecord(value.parameters) ? { parameters: clone(value.parameters) } : {})
	};
}

function normalizeReviewItem(value: unknown): unknown {
	if (!isRecord(value) || !isRecord(value.question)) return value;
	return {
		...value,
		question: normalizeQuestionSnapshot(value.question)
	};
}

function normalizePinnedQuestion(value: unknown): unknown {
	if (!isRecord(value) || !isRecord(value.question)) return value;
	return {
		...value,
		question: normalizeQuestionSnapshot(value.question)
	};
}

function normalizeActiveQuizSession(value: unknown): unknown {
	if (value === null || value === undefined) return null;
	if (!isRecord(value)) return null;
	const rawQuestions = Array.isArray(value.questions) ? value.questions : [];
	const questions = rawQuestions.map((question) => normalizeQuestionSnapshot(question));
	const rawStates = isRecord(value.states) ? value.states : {};
	const states: Record<string, unknown> = {};
	for (const [questionId, state] of Object.entries(rawStates)) {
		if (!isRecord(state)) continue;
		states[questionId] = clone(state);
	}
	return {
		scope: value.scope,
		topicId: typeof value.topicId === 'string' ? value.topicId : '',
		...(typeof value.sectionId === 'string' ? { sectionId: value.sectionId } : {}),
		activityId: typeof value.activityId === 'string' ? value.activityId : '',
		...(Array.isArray(value.topicIds)
			? { topicIds: value.topicIds.filter((id): id is string => typeof id === 'string') }
			: {}),
		seed: typeof value.seed === 'number' && Number.isFinite(value.seed) ? value.seed : 0,
		questions,
		currentIndex:
			typeof value.currentIndex === 'number' && Number.isInteger(value.currentIndex)
				? value.currentIndex
				: 0,
		states,
		completed: value.completed === true,
		...(isRecord(value.settings)
			? {
					settings: {
						length:
							typeof value.settings.length === 'number' && Number.isFinite(value.settings.length)
								? value.settings.length
								: questions.length,
						difficulty:
							typeof value.settings.difficulty === 'string' ? value.settings.difficulty : 'all'
					}
				}
			: {}),
		...(typeof value.customQuizId === 'string' ? { customQuizId: value.customQuizId } : {}),
		...(isRecord(value.customConfig)
			? { customConfig: normalizeCustomQuizConfig(value.customConfig) }
			: {})
	};
}

function validateActiveQuizSession(value: unknown): void {
	if (value === null || value === undefined) return;
	const path = 'activeQuizSession';
	if (!isRecord(value)) invalid(path, 'must be an object or null');
	if (
		value.scope !== 'topic' &&
		value.scope !== 'mixed' &&
		value.scope !== 'section' &&
		value.scope !== 'collection' &&
		value.scope !== 'custom'
	) {
		invalid(`${path}.scope`, 'must be a valid quiz scope');
	}
	if (typeof value.topicId !== 'string') invalid(`${path}.topicId`, 'must be a string');
	if (typeof value.activityId !== 'string') invalid(`${path}.activityId`, 'must be a string');
	if (typeof value.seed !== 'number' || !Number.isFinite(value.seed)) {
		invalid(`${path}.seed`, 'must be a number');
	}
	if (!Array.isArray(value.questions)) invalid(`${path}.questions`, 'must be an array');
	value.questions.forEach((question, index) =>
		validateQuestionSnapshot(question, `${path}.questions[${index}]`)
	);
	if (
		typeof value.currentIndex !== 'number' ||
		!Number.isInteger(value.currentIndex) ||
		value.currentIndex < 0 ||
		(value.questions.length > 0 && value.currentIndex > value.questions.length)
	) {
		invalid(`${path}.currentIndex`, 'must be a valid question index');
	}
	if (!isRecord(value.states)) invalid(`${path}.states`, 'must be an object');
	if (typeof value.completed !== 'boolean') invalid(`${path}.completed`, 'must be a boolean');
	if (value.customQuizId !== undefined && typeof value.customQuizId !== 'string') {
		invalid(`${path}.customQuizId`, 'must be a string');
	}
	if (value.customConfig !== undefined) {
		validateCustomQuizConfigShape(value.customConfig, `${path}.customConfig`);
	}
}

function normalizeCustomQuizConfig(value: unknown): CustomQuizConfig {
	const record = isRecord(value) ? value : {};
	const title = typeof record.title === 'string' ? record.title.trim() : '';
	const classification = isRecord(record.classification) ? record.classification : {};
	const normalizeAxis = (axis: unknown): string[] | undefined =>
		Array.isArray(axis) && axis.length > 0
			? [...new Set(axis.filter((entry): entry is string => typeof entry === 'string'))].sort()
			: undefined;
	const perception = normalizeAxis(classification.perception);
	const production = normalizeAxis(classification.production);
	const format = normalizeAxis(classification.format);
	return {
		...(title ? { title } : {}),
		generators: Array.isArray(record.generators)
			? (clone(record.generators) as CustomQuizConfig['generators'])
			: [],
		...(perception || production || format
			? {
					classification: {
						...(perception
							? {
									perception: perception as unknown as NonNullable<
										CustomQuizConfig['classification']
									>['perception']
								}
							: {}),
						...(production
							? {
									production: production as unknown as NonNullable<
										CustomQuizConfig['classification']
									>['production']
								}
							: {}),
						...(format
							? {
									format: format as unknown as NonNullable<
										CustomQuizConfig['classification']
									>['format']
								}
							: {})
					}
				}
			: {}),
		representations: Array.isArray(record.representations)
			? ([...new Set(record.representations)].sort() as CustomQuizConfig['representations'])
			: [],
		length: typeof record.length === 'number' ? record.length : 0,
		difficulty:
			typeof record.difficulty === 'string'
				? (record.difficulty as CustomQuizConfig['difficulty'])
				: 'all'
	};
}

function normalizeCustomQuizStats(value: unknown): CustomQuizStats {
	if (!isRecord(value)) return { attempts: 0 };
	const attempts =
		typeof value.attempts === 'number' && Number.isFinite(value.attempts) && value.attempts >= 0
			? value.attempts
			: 0;
	return {
		attempts,
		...(typeof value.bestScore === 'number' && Number.isFinite(value.bestScore)
			? { bestScore: value.bestScore }
			: {}),
		...(typeof value.lastSessionAt === 'string' ? { lastSessionAt: value.lastSessionAt } : {})
	};
}

function normalizeStarredCustomQuiz(value: unknown): StarredCustomQuiz | undefined {
	if (!isRecord(value) || typeof value.id !== 'string' || value.id.trim().length === 0) {
		return undefined;
	}
	return {
		id: value.id,
		config: normalizeCustomQuizConfig(value.config),
		stats: normalizeCustomQuizStats(value.stats)
	};
}

function normalizeFavorites(value: unknown): Favorites {
	if (!isRecord(value)) return { topicIds: [], customQuizzes: [] };
	const topicIds: string[] = [];
	const rawTopicIds = Array.isArray(value.topicIds) ? value.topicIds : [];
	for (const topicId of rawTopicIds) {
		if (typeof topicId !== 'string' || topicId.trim().length === 0) continue;
		if (!topicIds.includes(topicId)) topicIds.push(topicId);
	}
	const customQuizzes: StarredCustomQuiz[] = [];
	const rawCustomQuizzes = Array.isArray(value.customQuizzes) ? value.customQuizzes : [];
	for (const rawQuiz of rawCustomQuizzes) {
		const quiz = normalizeStarredCustomQuiz(rawQuiz);
		if (!quiz || customQuizzes.some((entry) => entry.id === quiz.id)) continue;
		customQuizzes.push(quiz);
	}
	return { topicIds, customQuizzes };
}

function validateCustomQuizConfigShape(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (value.title !== undefined && typeof value.title !== 'string') {
		invalid(`${path}.title`, 'must be a string');
	}
	if (!Array.isArray(value.generators) || value.generators.length === 0) {
		invalid(`${path}.generators`, 'must be a non-empty array');
	}
	value.generators.forEach((generator, index) => {
		if (!isRecord(generator) || !isGeneratorKind(generator.kind)) {
			invalid(`${path}.generators[${index}].kind`, 'must be a valid generator kind');
		}
		if (generator.constraints !== undefined && !isRecord(generator.constraints)) {
			invalid(`${path}.generators[${index}].constraints`, 'must be an object');
		}
		if (validateGenerator(generator as never).length > 0) {
			invalid(`${path}.generators[${index}]`, 'must be a valid generator');
		}
	});
	if (value.classification !== undefined) {
		if (!isRecord(value.classification)) invalid(`${path}.classification`, 'must be an object');
		for (const [axis, validator] of [
			['perception', isPerception],
			['production', isProduction],
			['format', isQuestionFormat]
		] as const) {
			const entries = value.classification[axis];
			if (entries === undefined) continue;
			if (!Array.isArray(entries) || !entries.every((entry) => validator(entry))) {
				invalid(`${path}.classification.${axis}`, `must be an array of valid ${axis} values`);
			}
		}
	}
	if (
		!Array.isArray(value.representations) ||
		value.representations.length === 0 ||
		!value.representations.every((entry) => typeof entry === 'string' && isRepresentation(entry))
	) {
		invalid(`${path}.representations`, 'must be a non-empty array of representations');
	}
	if (!Number.isInteger(value.length) || (value.length as number) <= 0) {
		invalid(`${path}.length`, 'must be a positive integer');
	}
	if (
		value.difficulty !== 'all' &&
		(value.difficulty === undefined || !isQuestionDifficulty(value.difficulty))
	) {
		invalid(`${path}.difficulty`, 'must be a valid difficulty');
	}
}

function validateFavorites(value: unknown): void {
	if (!isRecord(value)) invalid('favorites', 'must be an object');
	if (!Array.isArray(value.topicIds)) invalid('favorites.topicIds', 'must be an array');
	const seen = new Set<string>();
	value.topicIds.forEach((topicId, index) => {
		const path = `favorites.topicIds[${index}]`;
		if (typeof topicId !== 'string' || topicId.trim().length === 0) {
			invalid(path, 'must be a non-empty string');
		}
		if (seen.has(topicId)) invalid(path, 'must not repeat a Topic id');
		seen.add(topicId);
	});
	if (!Array.isArray(value.customQuizzes)) {
		invalid('favorites.customQuizzes', 'must be an array');
	}
	const seenQuizzes = new Set<string>();
	value.customQuizzes.forEach((quiz, index) => {
		const path = `favorites.customQuizzes[${index}]`;
		if (!isRecord(quiz)) invalid(path, 'must be an object');
		if (typeof quiz.id !== 'string' || quiz.id.trim().length === 0) {
			invalid(`${path}.id`, 'must be a non-empty string');
		}
		if (seenQuizzes.has(quiz.id)) invalid(`${path}.id`, 'must not repeat a Custom quiz id');
		seenQuizzes.add(quiz.id);
		validateCustomQuizConfigShape(quiz.config, `${path}.config`);
		if (!isRecord(quiz.stats)) invalid(`${path}.stats`, 'must be an object');
		if (
			typeof quiz.stats.attempts !== 'number' ||
			!Number.isInteger(quiz.stats.attempts) ||
			quiz.stats.attempts < 0
		) {
			invalid(`${path}.stats.attempts`, 'must be a non-negative integer');
		}
		if (
			quiz.stats.bestScore !== undefined &&
			(typeof quiz.stats.bestScore !== 'number' ||
				!Number.isFinite(quiz.stats.bestScore) ||
				quiz.stats.bestScore < 0 ||
				quiz.stats.bestScore > 10)
		) {
			invalid(`${path}.stats.bestScore`, 'must be a number between 0 and 10');
		}
		if (
			quiz.stats.lastSessionAt !== undefined &&
			(typeof quiz.stats.lastSessionAt !== 'string' ||
				Number.isNaN(Date.parse(quiz.stats.lastSessionAt)))
		) {
			invalid(`${path}.stats.lastSessionAt`, 'must be a valid date string');
		}
	});
}

function invalid(path: string, message: string): never {
	throw new Error(`Invalid user data: ${message} (${path})`);
}

function validateQuestionSnapshot(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (typeof value.id !== 'string' || value.id.length === 0) {
		invalid(`${path}.id`, 'must be a non-empty string');
	}
	if (typeof value.topicId !== 'string' || value.topicId.length === 0) {
		invalid(`${path}.topicId`, 'must be a non-empty string');
	}
	if (!isLayer(value.layer)) invalid(`${path}.layer`, 'must be a valid layer');
	if (!isRecord(value.statement)) invalid(`${path}.statement`, 'must be an object');
	if (!isRecord(value.expectedAnswer) || typeof value.expectedAnswer.type !== 'string') {
		invalid(`${path}.expectedAnswer`, 'must have a string type');
	}
	if (value.perception !== 'read' && value.perception !== 'hear') {
		invalid(`${path}.perception`, 'must be read or hear');
	}
	if (
		value.production !== 'name' &&
		value.production !== 'designate' &&
		value.production !== 'play' &&
		value.production !== 'sing' &&
		value.production !== 'write'
	) {
		invalid(`${path}.production`, 'must be a valid production');
	}
	if (
		value.format !== 'identify' &&
		value.format !== 'discriminate' &&
		value.format !== 'construct' &&
		value.format !== 'fix'
	) {
		invalid(`${path}.format`, 'must be a valid question format');
	}
	if (
		!Array.isArray(value.representations) ||
		value.representations.length === 0 ||
		!value.representations.every((item) => typeof item === 'string' && isRepresentation(item))
	) {
		invalid(`${path}.representations`, 'must be a non-empty array of representations');
	}
}

function validateReviewItems(value: unknown): void {
	if (!Array.isArray(value)) invalid('reviewItems', 'must be an array');
	value.forEach((item, index) => {
		const path = `reviewItems[${index}]`;
		if (!isRecord(item)) invalid(path, 'must be an object');
		if (typeof item.id !== 'string' || item.id.length === 0) {
			invalid(`${path}.id`, 'must be a non-empty string');
		}
		validateQuestionSnapshot(item.question, `${path}.question`);
		if (!Number.isInteger(item.intervalIndex) || (item.intervalIndex as number) < 0) {
			invalid(`${path}.intervalIndex`, 'must be a non-negative integer');
		}
		if (typeof item.dueAt !== 'string' || Number.isNaN(Date.parse(item.dueAt))) {
			invalid(`${path}.dueAt`, 'must be a valid date string');
		}
		if (item.lastResult !== undefined && item.lastResult !== 'pass' && item.lastResult !== 'fail') {
			invalid(`${path}.lastResult`, 'must be pass or fail');
		}
	});
}

function validatePinnedQuestions(value: unknown): void {
	if (!Array.isArray(value)) invalid('pinnedQuestions', 'must be an array');
	value.forEach((item, index) => {
		const path = `pinnedQuestions[${index}]`;
		if (!isRecord(item)) invalid(path, 'must be an object');
		if (typeof item.id !== 'string' || item.id.length === 0) {
			invalid(`${path}.id`, 'must be a non-empty string');
		}
		validateQuestionSnapshot(item.question, `${path}.question`);
		if (typeof item.pinnedAt !== 'string') {
			invalid(`${path}.pinnedAt`, 'must be a string');
		}
	});
}

function validateTutorialProgressState(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (!isProgressStatus(value.status)) invalid(`${path}.status`, 'must be a valid progress status');
	if (value.currentStepId !== undefined && typeof value.currentStepId !== 'string') {
		invalid(`${path}.currentStepId`, 'must be a string');
	}
	if (!isRecord(value.steps)) invalid(`${path}.steps`, 'must be an object');
	for (const [stepId, state] of Object.entries(value.steps)) {
		if (!isRecord(state)) invalid(`${path}.steps.${stepId}`, 'must be an object');
		if (typeof state.reached !== 'boolean') {
			invalid(`${path}.steps.${stepId}.reached`, 'must be a boolean');
		}
		for (const key of ['passed', 'skipped'] as const) {
			if (state[key] !== undefined && typeof state[key] !== 'boolean') {
				invalid(`${path}.steps.${stepId}.${key}`, 'must be a boolean');
			}
		}
	}
	if (typeof value.completedAtLeastOnce !== 'boolean') {
		invalid(`${path}.completedAtLeastOnce`, 'must be a boolean');
	}
	if (value.completedAt !== undefined && typeof value.completedAt !== 'string') {
		invalid(`${path}.completedAt`, 'must be a string');
	}
	if (value.lastPracticedAt !== undefined && typeof value.lastPracticedAt !== 'string') {
		invalid(`${path}.lastPracticedAt`, 'must be a string');
	}
}

function validateQuizStatsState(value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (!isProgressStatus(value.status)) invalid(`${path}.status`, 'must be a valid progress status');
	for (const key of ['attempts', 'successes'] as const) {
		if (typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < 0) {
			invalid(`${path}.${key}`, 'must be a non-negative number');
		}
	}
	if (value.lastPracticedAt !== undefined && typeof value.lastPracticedAt !== 'string') {
		invalid(`${path}.lastPracticedAt`, 'must be a string');
	}
	if (
		!Array.isArray(value.recentSessions) ||
		!value.recentSessions.every(
			(session) =>
				isRecord(session) &&
				typeof session.at === 'string' &&
				typeof session.score === 'number' &&
				typeof session.total === 'number'
		)
	) {
		invalid(`${path}.recentSessions`, 'must be an array of sessions');
	}
	if (
		value.bestScore !== undefined &&
		(typeof value.bestScore !== 'number' ||
			!Number.isFinite(value.bestScore) ||
			value.bestScore < 0 ||
			value.bestScore > 100)
	) {
		invalid(`${path}.bestScore`, 'must be a number between 0 and 100');
	}
	if (typeof value.completedAtLeastOnce !== 'boolean') {
		invalid(`${path}.completedAtLeastOnce`, 'must be a boolean');
	}
}

function validateTopicProgress(value: unknown): void {
	if (!isRecord(value)) invalid('topicProgress', 'must be an object');
	for (const [topicId, record] of Object.entries(value)) {
		const path = `topicProgress.${topicId}`;
		if (!isRecord(record)) invalid(path, 'must be an object');
		if (typeof record.topicId !== 'string' || record.topicId !== topicId) {
			invalid(`${path}.topicId`, 'must match its progress key');
		}
		if (record.status !== undefined && !isProgressStatus(record.status)) {
			invalid(`${path}.status`, 'must be a valid progress status');
		}
		validateTutorialProgressState(record.tutorial, `${path}.tutorial`);
		validateQuizStatsState(record.quiz, `${path}.quiz`);
	}
}

function validateTopicAwards(value: unknown): void {
	if (!isRecord(value)) invalid('topicAwards', 'must be an object');
	for (const [topicId, record] of Object.entries(value)) {
		const path = `topicAwards.${topicId}`;
		if (!isRecord(record)) invalid(path, 'must be an object');
		if (
			typeof record.streak !== 'number' ||
			!Number.isInteger(record.streak) ||
			record.streak < 0
		) {
			invalid(`${path}.streak`, 'must be a non-negative integer');
		}
		if (record.tier !== undefined && !isAwardTier(record.tier)) {
			invalid(`${path}.tier`, 'must be a valid Award tier');
		}
	}
}

function validateSectionQuizProgress(value: unknown): void {
	if (!isRecord(value)) invalid('sectionQuizProgress', 'must be an object');
	for (const [quizId, record] of Object.entries(value)) {
		void quizId;
		validateQuizStatsState(record, `sectionQuizProgress.${quizId}`);
	}
}

function validateQuestionSrs(value: unknown): void {
	if (!isRecord(value)) invalid('questionSrs', 'must be an object');
	for (const [questionId, record] of Object.entries(value)) {
		const path = `questionSrs.${questionId}`;
		if (!isRecord(record)) invalid(path, 'must be an object');
		if (typeof record.questionId !== 'string' || record.questionId !== questionId) {
			invalid(`${path}.questionId`, 'must match its question key');
		}
		if (!Number.isInteger(record.intervalIndex) || (record.intervalIndex as number) < 0) {
			invalid(`${path}.intervalIndex`, 'must be a non-negative integer');
		}
		if (typeof record.dueAt !== 'string' || Number.isNaN(Date.parse(record.dueAt))) {
			invalid(`${path}.dueAt`, 'must be a valid date string');
		}
		if (
			record.lastResult !== undefined &&
			record.lastResult !== 'pass' &&
			record.lastResult !== 'fail'
		) {
			invalid(`${path}.lastResult`, 'must be pass or fail');
		}
		if (
			record.lastReviewedAt !== undefined &&
			(typeof record.lastReviewedAt !== 'string' || Number.isNaN(Date.parse(record.lastReviewedAt)))
		) {
			invalid(`${path}.lastReviewedAt`, 'must be a valid date string');
		}
	}
}

function validateExploreVisits(value: unknown): void {
	if (!isRecord(value)) invalid('exploreVisits', 'must be an object');
	for (const [exploreId, visit] of Object.entries(value)) {
		if (!isRecord(visit) || visit.visited !== true) {
			invalid(`exploreVisits.${exploreId}`, 'must be a visited record');
		}
	}
}

function validateMiniQuizAnswers(value: unknown): void {
	if (!isRecord(value)) invalid('miniQuizAnswers', 'must be an object');
	for (const [scopeId, steps] of Object.entries(value)) {
		if (!isRecord(steps)) invalid(`miniQuizAnswers.${scopeId}`, 'must be an object');
		for (const [stepId, answers] of Object.entries(steps)) {
			if (!isRecord(answers)) {
				invalid(`miniQuizAnswers.${scopeId}.${stepId}`, 'must be an object');
			}
		}
	}
}

function normalizeUserData(document: JsonRecord): UserData {
	if (!isLocale(document.locale)) {
		throw new Error(`Invalid locale: ${String(document.locale)}`);
	}
	if (document.settings !== undefined) {
		if (!isRecord(document.settings)) {
			invalid('settings', 'must be an object');
		}
		if (
			document.settings.hideStaff !== undefined &&
			typeof document.settings.hideStaff !== 'boolean'
		) {
			invalid('settings.hideStaff', 'must be a boolean');
		}
		if (
			document.settings.noteNaming !== undefined &&
			document.settings.noteNaming !== 'letters' &&
			document.settings.noteNaming !== 'solfege'
		) {
			invalid('settings.noteNaming', 'must be letters or solfege');
		}
		if (
			document.settings.keyboardNoteNames !== undefined &&
			typeof document.settings.keyboardNoteNames !== 'boolean'
		) {
			invalid('settings.keyboardNoteNames', 'must be a boolean');
		}
	}
	if (document.topicProgress !== undefined) validateTopicProgress(document.topicProgress);
	if (document.sectionQuizProgress !== undefined) {
		validateSectionQuizProgress(document.sectionQuizProgress);
	}
	if (document.topicAwards !== undefined) validateTopicAwards(document.topicAwards);
	if (document.questionSrs !== undefined) validateQuestionSrs(document.questionSrs);
	if (document.exploreVisits !== undefined) validateExploreVisits(document.exploreVisits);
	if (document.reviewItems !== undefined) validateReviewItems(document.reviewItems);
	if (document.pinnedQuestions !== undefined) validatePinnedQuestions(document.pinnedQuestions);
	if (document.miniQuizAnswers !== undefined) validateMiniQuizAnswers(document.miniQuizAnswers);
	if (document.favorites !== undefined) validateFavorites(document.favorites);
	validateActiveQuizSession(document.activeQuizSession);
	const rawSettings = isRecord(document.settings) ? document.settings : {};
	const settings: UserSettings = {
		hideStaff: rawSettings.hideStaff === true,
		noteNaming:
			rawSettings.noteNaming === 'letters' || rawSettings.noteNaming === 'solfege'
				? rawSettings.noteNaming
				: document.locale === 'fr'
					? 'solfege'
					: 'letters',
		keyboardNoteNames:
			typeof rawSettings.keyboardNoteNames === 'boolean' ? rawSettings.keyboardNoteNames : true
	};

	return clone({
		version: CURRENT_USER_DATA_VERSION,
		locale: document.locale,
		settings,
		topicProgress: isRecord(document.topicProgress) ? document.topicProgress : {},
		sectionQuizProgress: isRecord(document.sectionQuizProgress) ? document.sectionQuizProgress : {},
		topicAwards: isRecord(document.topicAwards) ? document.topicAwards : {},
		questionSrs: isRecord(document.questionSrs) ? document.questionSrs : {},
		exploreVisits: isRecord(document.exploreVisits) ? document.exploreVisits : {},
		reviewItems: Array.isArray(document.reviewItems) ? document.reviewItems : [],
		pinnedQuestions: Array.isArray(document.pinnedQuestions) ? document.pinnedQuestions : [],
		miniQuizAnswers: isRecord(document.miniQuizAnswers) ? document.miniQuizAnswers : {},
		favorites: normalizeFavorites(document.favorites),
		activeQuizSession: normalizeActiveQuizSession(document.activeQuizSession)
	}) as UserData;
}

export function createDefaultUserData(locale: Locale = 'en'): UserData {
	return {
		version: CURRENT_USER_DATA_VERSION,
		locale,
		settings: {
			hideStaff: false,
			noteNaming: locale === 'fr' ? 'solfege' : 'letters',
			keyboardNoteNames: true
		},
		topicProgress: {},
		sectionQuizProgress: {},
		topicAwards: {},
		questionSrs: {},
		exploreVisits: {},
		reviewItems: [],
		pinnedQuestions: [],
		miniQuizAnswers: {},
		favorites: { topicIds: [], customQuizzes: [] },
		activeQuizSession: null
	};
}

export function migrateUserData(raw: unknown): UserData {
	if (!isRecord(raw)) {
		throw new Error('Invalid user data: expected an object');
	}

	let version: number;
	if (raw.version === undefined) {
		version = 0;
	} else if (typeof raw.version === 'number' && Number.isInteger(raw.version) && raw.version >= 0) {
		version = raw.version;
	} else {
		throw new Error('Invalid user data version');
	}

	if (version > CURRENT_USER_DATA_VERSION) {
		throw new Error(`Unsupported user data version: ${version}`);
	}

	let document: JsonRecord = { ...raw };
	while (version < CURRENT_USER_DATA_VERSION) {
		const migrate = MIGRATIONS[version];
		if (!migrate) {
			throw new Error(`Unsupported user data version: ${version}`);
		}
		document = migrate(document);
		version += 1;
	}

	if (document.version !== CURRENT_USER_DATA_VERSION) {
		document = { ...document, version: CURRENT_USER_DATA_VERSION };
	}

	return normalizeUserData(document);
}
