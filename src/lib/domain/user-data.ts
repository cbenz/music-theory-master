import { contentCatalog, getActivity } from './catalog';
import { contentCatalogV2 } from './content-v2';
import { findV2Explore } from './v2';
import { defaultNoteNaming } from './note-naming';
import { isAnswerCorrect } from './quiz';
import type {
	Answer,
	ContentCatalog,
	ExploreVisit,
	Locale,
	NoteNaming,
	PinnedQuestion,
	ProgressRecord,
	ProgressStatus,
	Question,
	QuestionSrsState,
	QuizStatsState,
	Step,
	TopicProgressState,
	TutorialActivity,
	TutorialProgressState,
	TutorialStepProgress,
	UserData,
	UserSettings
} from './types';

export const CURRENT_USER_DATA_VERSION = 4;

type JsonRecord = Record<string, unknown>;

type Migration = (document: JsonRecord) => JsonRecord;

function isRecord(value: unknown): value is JsonRecord {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clone<T>(value: T): T {
	// UserData is a JSON document; JSON round-tripping also accepts reactive proxies.
	return JSON.parse(JSON.stringify(value)) as T;
}

function isLocale(value: unknown): value is Locale {
	return value === 'fr' || value === 'en';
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
	// Version 3 -> 4: add the v2 model (per-Topic progress, shared per-Question SRS,
	// Explore visits and note-naming settings) while keeping legacy progress intact.
	3: (document) => migrateLegacyDataToV2(document)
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

function migrateLegacyDataToV2(document: JsonRecord): JsonRecord {
	const locale = document.locale === 'fr' ? 'fr' : 'en';
	const rawSettings = isRecord(document.settings) ? document.settings : {};
	const noteNaming: NoteNaming =
		rawSettings.noteNaming === 'letters' || rawSettings.noteNaming === 'solfege'
			? rawSettings.noteNaming
			: locale === 'fr'
				? 'solfege'
				: 'letters';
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
	const topicRecords = new Map<
		string,
		{ tutorial?: TutorialProgressState; quiz?: QuizStatsState }
	>();

	for (const [activityId, rawRecord] of Object.entries(legacyProgress)) {
		if (!isRecord(rawRecord)) continue;
		const activity = getActivity(contentCatalog, activityId);
		const kind = activity?.kind ?? inferLegacyKind(rawRecord);
		if (kind === 'explore') {
			if (rawRecord.visited === true || activity?.kind === 'explore') {
				explorers[activityId] = { visited: true };
			}
			continue;
		}
		const topicId =
			activity?.topicId ?? (typeof rawRecord.topicId === 'string' ? rawRecord.topicId : undefined);
		if (!topicId) continue;
		const entry = topicRecords.get(topicId) ?? {};
		if (kind === 'tutorial') {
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
			tutorial.lastPracticedAt = latestTimestamp(
				tutorial.lastPracticedAt,
				rawRecord.lastPracticedAt
			);
			entry.tutorial = tutorial;
		} else {
			const status = isProgressStatus(rawRecord.status) ? rawRecord.status : 'not-started';
			const quiz = entry.quiz ?? emptyQuizState();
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
			entry.quiz = quiz;
		}
		topicRecords.set(topicId, entry);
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
		questionSrs,
		exploreVisits: explorers
	};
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
	if (
		value.layer !== 'physical' &&
		value.layer !== 'psychoacoustic' &&
		value.layer !== 'cultural'
	) {
		invalid(`${path}.layer`, 'must be a valid layer');
	}
	if (!isRecord(value.statement)) invalid(`${path}.statement`, 'must be an object');
	if (!isRecord(value.expectedAnswer) || typeof value.expectedAnswer.type !== 'string') {
		invalid(`${path}.expectedAnswer`, 'must have a string type');
	}
	if (
		!isRecord(value.representations) ||
		typeof value.representations.default !== 'string' ||
		!Array.isArray(value.representations.allowed) ||
		!value.representations.allowed.every((item) => typeof item === 'string')
	) {
		invalid(`${path}.representations`, 'must have a default and allowed representations');
	}
}

function validateProgressRecord(activityId: string, value: unknown, path: string): void {
	if (!isRecord(value)) invalid(path, 'must be an object');
	if (typeof value.activityId !== 'string' || value.activityId !== activityId) {
		invalid(`${path}.activityId`, 'must match its progress key');
	}
	if (value.visited !== undefined && typeof value.visited !== 'boolean') {
		invalid(`${path}.visited`, 'must be a boolean');
	}
	// An Explore visit only stores `{ activityId, visited: true }`.
	const visitOnly = value.visited === true && value.status === undefined;
	if (visitOnly) {
		if (
			value.attempts !== undefined ||
			value.successes !== undefined ||
			value.lastPracticedAt !== undefined ||
			value.recentSessions !== undefined ||
			value.tutorialSteps !== undefined
		) {
			invalid(path, 'explore visits must not store scored progress fields');
		}
		return;
	}
	if (value.status !== 'not-started' && value.status !== 'in-progress' && value.status !== 'done') {
		invalid(`${path}.status`, 'must be a valid progress status');
	}
	if (
		typeof value.attempts !== 'number' ||
		!Number.isFinite(value.attempts) ||
		value.attempts < 0
	) {
		invalid(`${path}.attempts`, 'must be a non-negative number');
	}
	if (
		typeof value.successes !== 'number' ||
		!Number.isFinite(value.successes) ||
		value.successes < 0
	) {
		invalid(`${path}.successes`, 'must be a non-negative number');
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
	if (value.tutorialStepId !== undefined && typeof value.tutorialStepId !== 'string') {
		invalid(`${path}.tutorialStepId`, 'must be a string');
	}
	if (value.tutorialSteps !== undefined) {
		if (!isRecord(value.tutorialSteps)) invalid(`${path}.tutorialSteps`, 'must be an object');
		for (const [stepId, state] of Object.entries(value.tutorialSteps)) {
			if (!isRecord(state)) invalid(`${path}.tutorialSteps.${stepId}`, 'must be an object');
			if (typeof state.reached !== 'boolean') {
				invalid(`${path}.tutorialSteps.${stepId}.reached`, 'must be a boolean');
			}
			for (const key of ['passed', 'skipped'] as const) {
				if (state[key] !== undefined && typeof state[key] !== 'boolean') {
					invalid(`${path}.tutorialSteps.${stepId}.${key}`, 'must be a boolean');
				}
			}
		}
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
	if (document.progress !== undefined && !isRecord(document.progress)) {
		invalid('progress', 'must be an object');
	}
	if (isRecord(document.progress)) {
		for (const [activityId, record] of Object.entries(document.progress)) {
			validateProgressRecord(activityId, record, `progress.${activityId}`);
		}
	}
	if (document.topicProgress !== undefined) validateTopicProgress(document.topicProgress);
	if (document.questionSrs !== undefined) validateQuestionSrs(document.questionSrs);
	if (document.exploreVisits !== undefined) validateExploreVisits(document.exploreVisits);
	if (document.reviewItems !== undefined) validateReviewItems(document.reviewItems);
	if (document.pinnedQuestions !== undefined) validatePinnedQuestions(document.pinnedQuestions);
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
		progress: isRecord(document.progress) ? document.progress : {},
		topicProgress: isRecord(document.topicProgress) ? document.topicProgress : {},
		questionSrs: isRecord(document.questionSrs) ? document.questionSrs : {},
		exploreVisits: isRecord(document.exploreVisits) ? document.exploreVisits : {},
		reviewItems: Array.isArray(document.reviewItems) ? document.reviewItems : [],
		pinnedQuestions: Array.isArray(document.pinnedQuestions) ? document.pinnedQuestions : []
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
		progress: {},
		topicProgress: {},
		questionSrs: {},
		exploreVisits: {},
		reviewItems: [],
		pinnedQuestions: []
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

export function getProgress(data: UserData, activityId: string): ProgressRecord | undefined {
	return data.progress[activityId];
}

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
	const existing = next.topicProgress[topicId] ?? {
		topicId,
		tutorial: emptyTutorialState(),
		quiz: emptyQuizState()
	};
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
	question: Question,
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
		correct: isAnswerCorrect(pinned.question, answer),
		expectedAnswer: clone(pinned.question.expectedAnswer),
		data
	};
}

export function recordV2ExploreVisit(data: UserData, exploreId: string): UserData {
	if (!exploreId || exploreId.trim().length === 0) {
		throw new Error('Explore id is required');
	}
	return {
		...clone(data),
		exploreVisits: {
			...clone(data.exploreVisits),
			[exploreId]: { visited: true }
		}
	};
}

export function recordExploreVisit(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	at: string = new Date().toISOString()
): UserData {
	const activity = getActivity(catalog, activityId);
	const v2Explore = activity ? undefined : findV2Explore(contentCatalogV2, activityId);
	if (!activity && !v2Explore) {
		throw new Error(`Unknown activity: ${activityId}`);
	}
	if (activity && activity.kind !== 'explore') {
		throw new Error(`Activity ${activityId} is not an explore activity`);
	}

	// Explore activities record only visit semantics: no attempts, successes,
	// sessions or practice timestamp. `at` is accepted for API compatibility.
	void at;
	const record: ProgressRecord = {
		activityId,
		visited: true
	};

	return {
		...clone(data),
		progress: {
			...clone(data.progress),
			[activityId]: record
		},
		exploreVisits: {
			...clone(data.exploreVisits),
			[activityId]: { visited: true }
		}
	};
}

function getTutorialActivity(catalog: ContentCatalog, activityId: string): TutorialActivity {
	const activity = getActivity(catalog, activityId);
	if (!activity) {
		throw new Error(`Unknown activity: ${activityId}`);
	}
	if (activity.kind !== 'tutorial') {
		throw new Error(`Activity ${activityId} is not a tutorial activity`);
	}
	return activity;
}

export function isTutorialStepComplete(state: TutorialStepProgress | undefined): boolean {
	return state?.passed === true || state?.skipped === true;
}

export function isTutorialComplete(activity: TutorialActivity, data: UserData): boolean {
	const record = data.progress[activity.id];
	// A legacy v2 done tutorial may only carry its last step; status done means
	// every step was completed when it was recorded.
	if (record?.status === 'done') return true;
	const steps = record?.tutorialSteps ?? {};
	return activity.steps.every((step) => isTutorialStepComplete(steps[step.id]));
}

export function isStepUnlocked(
	activity: TutorialActivity,
	data: UserData,
	stepId: string
): boolean {
	const index = activity.steps.findIndex((step) => step.id === stepId);
	if (index === -1) return false;
	const record = data.progress[activity.id];
	if (record?.status === 'done') return true;
	const steps = record?.tutorialSteps ?? {};
	return activity.steps
		.slice(0, index)
		.every((step) => !step.miniQuiz || isTutorialStepComplete(steps[step.id]));
}

export function getTutorialCurrentStep(
	activity: TutorialActivity,
	data: UserData
): Step | undefined {
	const storedStepId = data.progress[activity.id]?.tutorialStepId;
	if (storedStepId) {
		const storedStep = activity.steps.find((step) => step.id === storedStepId);
		if (storedStep) return storedStep;
	}
	return activity.steps[0];
}

export function getAdjacentTutorialStep(
	activity: TutorialActivity,
	stepId: string,
	direction: 'previous' | 'next'
): Step | undefined {
	const index = activity.steps.findIndex((step) => step.id === stepId);
	if (index === -1) return undefined;
	return activity.steps[index + (direction === 'next' ? 1 : -1)];
}

function cloneTutorialSteps(
	existing: ProgressRecord | undefined
): Record<string, TutorialStepProgress> {
	const steps: Record<string, TutorialStepProgress> = {};
	for (const [id, state] of Object.entries(existing?.tutorialSteps ?? {})) {
		steps[id] = { ...state };
	}
	return steps;
}

function buildTutorialRecord(
	activity: TutorialActivity,
	existing: ProgressRecord | undefined,
	steps: Record<string, TutorialStepProgress>,
	stepId: string,
	at: string
): ProgressRecord {
	const allStepsComplete = activity.steps.every((step) => isTutorialStepComplete(steps[step.id]));
	const status = existing?.status === 'done' || allStepsComplete ? 'done' : 'in-progress';

	return {
		activityId: activity.id,
		status,
		attempts: existing?.attempts ?? 0,
		successes: existing?.successes ?? 0,
		lastPracticedAt: at,
		recentSessions: (existing?.recentSessions ?? []).map((session) => ({ ...session })),
		tutorialStepId: stepId,
		tutorialSteps: steps,
		...(existing?.visited !== undefined ? { visited: existing.visited } : {})
	};
}

function withTutorialRecord(data: UserData, record: ProgressRecord): UserData {
	return {
		...clone(data),
		progress: {
			...clone(data.progress),
			[record.activityId]: record
		}
	};
}

function getTutorialStep(activity: TutorialActivity, stepId: string): Step {
	const step = activity.steps.find((candidate) => candidate.id === stepId);
	if (!step) {
		throw new Error(`Unknown tutorial step: ${stepId}`);
	}
	return step;
}

export function recordTutorialStep(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	stepId: string,
	at: string = new Date().toISOString()
): UserData {
	const activity = getTutorialActivity(catalog, activityId);
	const step = getTutorialStep(activity, stepId);
	if (!isStepUnlocked(activity, data, stepId)) {
		throw new Error(`Tutorial step ${stepId} is locked until its mini-quiz is passed or skipped`);
	}

	const existing = data.progress[activityId];
	const steps = cloneTutorialSteps(existing);
	steps[stepId] = {
		...steps[stepId],
		reached: true,
		...(step.miniQuiz ? {} : { passed: true })
	};

	const record = buildTutorialRecord(activity, existing, steps, stepId, at);
	return withTutorialRecord(data, record);
}

export type MiniQuizEvaluation = {
	passed: boolean;
	results: Record<string, boolean>;
};

export function evaluateMiniQuiz(step: Step, answers: Record<string, string>): MiniQuizEvaluation {
	const miniQuiz = step.miniQuiz;
	if (!miniQuiz) {
		throw new Error(`Tutorial step ${step.id} has no mini-quiz`);
	}

	const results: Record<string, boolean> = {};
	let passed = true;
	for (const question of miniQuiz.questions) {
		const correct =
			question.expectedAnswer.type === 'choice' &&
			answers[question.id] === String(question.expectedAnswer.value);
		results[question.id] = correct;
		if (!correct) passed = false;
	}
	return { passed, results };
}

export type MiniQuizSubmission = MiniQuizEvaluation & {
	data: UserData;
};

export function submitMiniQuizAnswers(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	stepId: string,
	answers: Record<string, string>,
	at: string = new Date().toISOString()
): MiniQuizSubmission {
	const activity = getTutorialActivity(catalog, activityId);
	const step = getTutorialStep(activity, stepId);
	if (!step.miniQuiz) {
		throw new Error(`Tutorial step ${stepId} has no mini-quiz`);
	}

	const evaluation = evaluateMiniQuiz(step, answers);
	if (!evaluation.passed) {
		return { ...evaluation, data };
	}

	const existing = data.progress[activityId];
	if (existing?.tutorialSteps?.[stepId]?.reached !== true) {
		throw new Error(`Tutorial step ${stepId} has not been reached`);
	}

	const steps = cloneTutorialSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true, passed: true, skipped: false };
	const record = buildTutorialRecord(activity, existing, steps, stepId, at);
	return { ...evaluation, data: withTutorialRecord(data, record) };
}

export function skipMiniQuiz(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	stepId: string,
	at: string = new Date().toISOString()
): UserData {
	const activity = getTutorialActivity(catalog, activityId);
	const step = getTutorialStep(activity, stepId);
	if (!step.miniQuiz) {
		throw new Error(`Tutorial step ${stepId} has no mini-quiz`);
	}

	const existing = data.progress[activityId];
	if (existing?.tutorialSteps?.[stepId]?.reached !== true) {
		throw new Error(`Tutorial step ${stepId} has not been reached`);
	}

	const steps = cloneTutorialSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true, skipped: true, passed: false };
	const record = buildTutorialRecord(activity, existing, steps, stepId, at);
	return withTutorialRecord(data, record);
}
