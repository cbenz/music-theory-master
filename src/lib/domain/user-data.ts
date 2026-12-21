import { getActivity } from './catalog';
import type {
	ContentCatalog,
	Locale,
	ProgressRecord,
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

export function recordTutorialStep(
	catalog: ContentCatalog,
	data: UserData,
	activityId: string,
	stepId: string,
	at: string = new Date().toISOString()
): UserData {
	const activity = getTutorialActivity(catalog, activityId);
	if (!activity.steps.some((step) => step.id === stepId)) {
		throw new Error(`Unknown tutorial step: ${stepId}`);
	}

	const existing = data.progress[activityId];
	const steps: Record<string, TutorialStepProgress> = {};
	for (const [id, state] of Object.entries(existing?.tutorialSteps ?? {})) {
		steps[id] = { ...state };
	}
	steps[stepId] = { ...steps[stepId], reached: true };

	const allStepsReached = activity.steps.every((step) => steps[step.id]?.reached === true);
	const status = existing?.status === 'done' || allStepsReached ? 'done' : 'in-progress';

	const record: ProgressRecord = {
		activityId,
		status,
		attempts: existing?.attempts ?? 0,
		successes: existing?.successes ?? 0,
		lastPracticedAt: at,
		recentSessions: existing ? existing.recentSessions.map((session) => ({ ...session })) : [],
		tutorialStepId: stepId,
		tutorialSteps: steps,
		...(existing?.visited !== undefined ? { visited: existing.visited } : {})
	};

	return {
		...clone(data),
		progress: {
			...clone(data.progress),
			[activityId]: record
		}
	};
}
