import { getActivity } from './catalog';
import { isAnswerCorrect } from './quiz';
import type {
	Answer,
	ContentCatalog,
	Locale,
	PinnedQuestion,
	ProgressRecord,
	Question,
	Step,
	TutorialActivity,
	TutorialStepProgress,
	UserData,
	UserSettings
} from './types';

export const CURRENT_USER_DATA_VERSION = 2;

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
	})
};

function normalizeUserData(document: JsonRecord): UserData {
	if (!isLocale(document.locale)) {
		throw new Error(`Invalid locale: ${String(document.locale)}`);
	}
	if (document.progress !== undefined && !isRecord(document.progress)) {
		throw new Error('Invalid user data: progress must be an object');
	}
	if (document.reviewItems !== undefined && !Array.isArray(document.reviewItems)) {
		throw new Error('Invalid user data: reviewItems must be an array');
	}
	if (document.pinnedQuestions !== undefined && !Array.isArray(document.pinnedQuestions)) {
		throw new Error('Invalid user data: pinnedQuestions must be an array');
	}
	const settings: UserSettings =
		isRecord(document.settings) && typeof document.settings.hideStaff === 'boolean'
			? { hideStaff: document.settings.hideStaff }
			: { hideStaff: false };

	return clone({
		version: CURRENT_USER_DATA_VERSION,
		locale: document.locale,
		settings,
		progress: isRecord(document.progress) ? document.progress : {},
		reviewItems: Array.isArray(document.reviewItems) ? document.reviewItems : [],
		pinnedQuestions: Array.isArray(document.pinnedQuestions) ? document.pinnedQuestions : []
	}) as UserData;
}

export function createDefaultUserData(locale: Locale = 'en'): UserData {
	return {
		version: CURRENT_USER_DATA_VERSION,
		locale,
		settings: { hideStaff: false },
		progress: {},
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
	return { ...clone(data), locale };
}

export function setHideStaff(data: UserData, hideStaff: boolean): UserData {
	return { ...clone(data), settings: { ...clone(data.settings), hideStaff } };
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

export function recordExploreVisit(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	at: string = new Date().toISOString()
): UserData {
	const activity = getActivity(catalog, activityId);
	if (!activity) {
		throw new Error(`Unknown activity: ${activityId}`);
	}
	if (activity.kind !== 'explore') {
		throw new Error(`Activity ${activityId} is not an explore activity`);
	}

	const existing = data.progress[activityId];
	const record: ProgressRecord = {
		activityId,
		status: existing?.status ?? 'in-progress',
		attempts: existing?.attempts ?? 0,
		successes: existing?.successes ?? 0,
		lastPracticedAt: at,
		recentSessions: existing ? existing.recentSessions.map((session) => ({ ...session })) : [],
		...(existing?.tutorialStepId !== undefined ? { tutorialStepId: existing.tutorialStepId } : {}),
		visited: true
	};

	return {
		...clone(data),
		progress: {
			...clone(data.progress),
			[activityId]: record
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
	const steps = data.progress[activity.id]?.tutorialSteps ?? {};
	return activity.steps.every((step) => isTutorialStepComplete(steps[step.id]));
}

export function isStepUnlocked(
	activity: TutorialActivity,
	data: UserData,
	stepId: string
): boolean {
	const index = activity.steps.findIndex((step) => step.id === stepId);
	if (index === -1) return false;
	const steps = data.progress[activity.id]?.tutorialSteps ?? {};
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
		recentSessions: existing ? existing.recentSessions.map((session) => ({ ...session })) : [],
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
