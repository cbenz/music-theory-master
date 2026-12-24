import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	exportUserData,
	generateQuizQuestions,
	getActivity,
	importUserData,
	migrateUserData,
	pinQuestion,
	recordExploreVisit,
	recordQuizSession,
	recordTutorialStep,
	UserDataImportError,
	type Question,
	type QuizActivity,
	type UserData
} from './index';

function getCompareQuestion(seed = 42, index = 0): Question {
	const activity = getActivity(contentCatalog, 'quiz-sound-acoustics-compare-1');
	if (!activity || activity.kind !== 'quiz') throw new Error('expected compare quiz');
	const quiz: QuizActivity = activity;
	const question = generateQuizQuestions(quiz, { seed })[index];
	if (!question) throw new Error('expected question');
	return question;
}

function buildRichUserData(): UserData {
	let data = createDefaultUserData('fr');
	data = {
		...data,
		settings: { ...data.settings, hideStaff: true }
	};
	data = recordExploreVisit(contentCatalog, data, 'explore-frequency', '2026-12-21T10:00:00.000Z');
	data = recordTutorialStep(
		contentCatalog,
		data,
		'tutorial-vibration-to-pitch',
		'vibration',
		'2026-12-21T10:01:00.000Z'
	);
	const question = getCompareQuestion();
	data = recordQuizSession(contentCatalog, data, 'quiz-sound-acoustics-compare-1', {
		score: 0,
		total: 1,
		at: '2026-12-21T10:02:00.000Z',
		missedQuestions: [question]
	});
	data = pinQuestion(data, getCompareQuestion(42, 1), '2026-12-21T10:03:00.000Z');
	return data;
}

describe('local data export', () => {
	it('exports every collection as valid JSON carrying the schema version', () => {
		const data = buildRichUserData();
		const exported = exportUserData(data);
		const parsed = JSON.parse(exported) as Record<string, unknown>;

		expect(parsed.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(parsed.locale).toBe('fr');
		expect(parsed.settings).toEqual({
			hideStaff: true,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(Object.keys(parsed.progress as Record<string, unknown>)).toEqual(
			expect.arrayContaining([
				'explore-frequency',
				'tutorial-vibration-to-pitch',
				'quiz-sound-acoustics-compare-1'
			])
		);
		expect(parsed.reviewItems).toHaveLength(1);
		expect(parsed.pinnedQuestions).toHaveLength(1);
	});

	it('round-trips an exported document back through import faithfully', () => {
		const data = buildRichUserData();
		const imported = importUserData(exportUserData(data));

		expect(imported).toEqual(data);
	});
});

describe('local data import', () => {
	it('rejects malformed JSON with a clear error', () => {
		expect(() => importUserData('{ not json')).toThrow(UserDataImportError);
		try {
			importUserData('{ not json');
		} catch (error) {
			expect((error as UserDataImportError).code).toBe('invalid-json');
			expect((error as Error).message).toMatch(/valid json/i);
		}
	});

	it('rejects unknown documents without a schema version', () => {
		expect(() => importUserData('{"hello":"world"}')).toThrow(/schema version/i);
		expect(() => importUserData('[]')).toThrow(/expected an object/i);
		expect(() => importUserData('"text"')).toThrow(/expected an object/i);
	});

	it('rejects future schema versions as unsupported', () => {
		const exported = JSON.stringify({
			...createDefaultUserData(),
			version: CURRENT_USER_DATA_VERSION + 1
		});
		try {
			importUserData(exported);
			throw new Error('expected import to fail');
		} catch (error) {
			expect(error).toBeInstanceOf(UserDataImportError);
			expect((error as UserDataImportError).code).toBe('unsupported-version');
			expect((error as Error).message).toMatch(/unsupported user data version/i);
		}
	});

	it('rejects invalid collections and leaves existing data untouched', () => {
		const existing = buildRichUserData();
		const before = JSON.stringify(existing);
		const malformed = [
			{ ...createDefaultUserData(), locale: 'de' },
			{ ...createDefaultUserData(), settings: { hideStaff: 'yes' } },
			{ ...createDefaultUserData(), progress: [] },
			{ ...createDefaultUserData(), reviewItems: [{ id: 'broken' }] },
			{ ...createDefaultUserData(), pinnedQuestions: [{ id: 'broken', pinnedAt: 12 }] }
		];

		for (const candidate of malformed) {
			expect(() => importUserData(JSON.stringify(candidate))).toThrow(UserDataImportError);
		}
		expect(JSON.stringify(existing)).toBe(before);
	});
});

describe('user data schema migration', () => {
	it('migrates a version 2 document to the current version with per-step tutorial state', () => {
		const question = getCompareQuestion();
		const legacy = {
			version: 2,
			locale: 'fr',
			settings: { hideStaff: true },
			progress: {
				'tutorial-vibration-to-pitch': {
					activityId: 'tutorial-vibration-to-pitch',
					status: 'in-progress',
					attempts: 1,
					successes: 1,
					lastPracticedAt: '2026-12-20T10:00:00.000Z',
					recentSessions: [],
					tutorialStepId: 'vibration'
				},
				'quiz-sound-acoustics-compare-1': {
					activityId: 'quiz-sound-acoustics-compare-1',
					status: 'done',
					attempts: 1,
					successes: 0,
					lastPracticedAt: '2026-12-20T10:05:00.000Z',
					recentSessions: [{ at: '2026-12-20T10:05:00.000Z', score: 0, total: 1 }]
				}
			},
			reviewItems: [
				{
					id: `review-${question.id}`,
					question,
					intervalIndex: 0,
					dueAt: '2026-12-21T10:05:00.000Z',
					lastResult: 'fail'
				}
			],
			pinnedQuestions: [
				{
					id: question.id,
					question,
					pinnedAt: '2026-12-20T10:06:00.000Z'
				}
			]
		};

		const migrated = migrateUserData(legacy);

		expect(migrated.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(migrated.version).toBeGreaterThan(2);
		expect(migrated.settings).toEqual({
			hideStaff: true,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(migrated.progress['tutorial-vibration-to-pitch']).toMatchObject({
			status: 'in-progress',
			tutorialStepId: 'vibration',
			tutorialSteps: { vibration: { reached: true } }
		});
		expect(migrated.progress['quiz-sound-acoustics-compare-1']).toMatchObject({
			status: 'done',
			attempts: 1,
			recentSessions: [{ at: '2026-12-20T10:05:00.000Z', score: 0, total: 1 }]
		});
		expect(migrated.reviewItems).toEqual(legacy.reviewItems);
		expect(migrated.pinnedQuestions).toEqual(legacy.pinnedQuestions);
		expect(migrated.locale).toBe('fr');
	});

	it('migrates a version 1 document all the way to the current version', () => {
		const migrated = migrateUserData({
			version: 1,
			locale: 'en',
			settings: { hideStaff: false },
			progress: {},
			reviewItems: [],
			pinnedQuestions: []
		});

		expect(migrated.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(migrated).toEqual(createDefaultUserData('en'));
	});

	it('imports a previous-version export through the migration path', () => {
		const legacyExport = JSON.stringify({
			version: 2,
			locale: 'en',
			settings: { hideStaff: true },
			progress: {},
			reviewItems: [],
			pinnedQuestions: []
		});

		const imported = importUserData(legacyExport);
		expect(imported.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(imported.settings.hideStaff).toBe(true);
	});
});
