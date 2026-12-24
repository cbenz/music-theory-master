import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	exportUserData,
	generateQuizQuestions,
	getActivity,
	getQuestionSrs,
	importUserData,
	loadUserData,
	migrateUserData,
	passReviewItem,
	recordQuestionSrsResult,
	recordQuizSession,
	saveUserData,
	setKeyboardNoteNames,
	setNoteNaming,
	setTopicStatus,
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

function legacyV3Fixture(): Record<string, unknown> {
	const question = getCompareQuestion();
	return {
		version: 3,
		locale: 'fr',
		settings: { hideStaff: true },
		progress: {
			'explore-frequency': {
				activityId: 'explore-frequency',
				visited: true
			},
			'tutorial-vibration-to-pitch': {
				activityId: 'tutorial-vibration-to-pitch',
				status: 'done',
				attempts: 0,
				successes: 0,
				lastPracticedAt: '2026-12-20T10:00:00.000Z',
				recentSessions: [],
				tutorialStepId: 'pitch',
				tutorialSteps: {
					vibration: { reached: true, passed: true },
					frequency: { reached: true, passed: true },
					pitch: { reached: true, passed: true }
				}
			},
			'tutorial-sound-colour': {
				activityId: 'tutorial-sound-colour',
				status: 'in-progress',
				attempts: 0,
				successes: 0,
				lastPracticedAt: '2026-12-21T10:00:00.000Z',
				recentSessions: [],
				tutorialStepId: 'sound-colour-harmonics',
				tutorialSteps: {
					'sound-colour-amplitude-timbre': { reached: true, passed: true },
					'sound-colour-harmonics': { reached: true }
				}
			},
			'quiz-sound-acoustics-compare-1': {
				activityId: 'quiz-sound-acoustics-compare-1',
				status: 'done',
				attempts: 8,
				successes: 7,
				lastPracticedAt: '2026-12-21T10:05:00.000Z',
				recentSessions: [
					{ at: '2026-12-20T10:05:00.000Z', score: 3, total: 4 },
					{ at: '2026-12-21T10:05:00.000Z', score: 4, total: 4 }
				]
			}
		},
		reviewItems: [
			{
				id: `review-${question.id}`,
				question,
				intervalIndex: 1,
				dueAt: '2026-12-24T10:05:00.000Z',
				lastResult: 'pass'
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
}

describe('v2 user data schema', () => {
	it('creates defaults with locale-based note naming, keyboard names on and empty v2 collections', () => {
		const fr = createDefaultUserData('fr');
		expect(fr.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(fr.settings).toEqual({
			hideStaff: false,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(fr.topicProgress).toEqual({});
		expect(fr.questionSrs).toEqual({});
		expect(fr.exploreVisits).toEqual({});
		expect(createDefaultUserData('en').settings.noteNaming).toBe('letters');
	});

	it('updates note naming and keyboard note names immutably', () => {
		const data = createDefaultUserData('fr');
		const naming = setNoteNaming(data, 'letters');
		expect(naming.settings.noteNaming).toBe('letters');
		expect(naming.settings.keyboardNoteNames).toBe(true);
		expect(data.settings.noteNaming).toBe('solfege');

		const hidden = setKeyboardNoteNames(naming, false);
		expect(hidden.settings.keyboardNoteNames).toBe(false);
		expect(naming.settings.keyboardNoteNames).toBe(true);
		expect(hidden).not.toBe(naming);
	});
});

describe('legacy user data migration to v2', () => {
	it('preserves progress, review items, pinned questions, locale and settings', () => {
		const legacy = legacyV3Fixture();
		const migrated = migrateUserData(legacy);

		expect(migrated.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(migrated.locale).toBe('fr');
		expect(migrated.settings).toEqual({
			hideStaff: true,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(migrated.progress).toEqual(legacy.progress);
		expect(migrated.reviewItems).toEqual(legacy.reviewItems);
		expect(migrated.pinnedQuestions).toEqual(legacy.pinnedQuestions);
	});

	it('maps legacy tutorial, quiz and explore records to per-Topic progress', () => {
		const migrated = migrateUserData(legacyV3Fixture());

		expect(migrated.exploreVisits).toEqual({ 'explore-frequency': { visited: true } });
		const topic = migrated.topicProgress['sound-acoustics'];
		expect(topic).toBeDefined();
		expect(topic?.topicId).toBe('sound-acoustics');
		expect(topic?.tutorial).toMatchObject({
			status: 'done',
			currentStepId: 'sound-colour-harmonics',
			completedAtLeastOnce: true,
			steps: {
				vibration: { reached: true, passed: true },
				frequency: { reached: true, passed: true },
				pitch: { reached: true, passed: true }
			}
		});
		expect(topic?.tutorial.steps['sound-colour-harmonics']).toEqual({ reached: true });
		expect(topic?.quiz).toMatchObject({
			status: 'done',
			attempts: 8,
			successes: 7,
			lastPracticedAt: '2026-12-21T10:05:00.000Z',
			bestScore: 100,
			completedAtLeastOnce: true
		});
		expect(topic?.quiz.recentSessions).toHaveLength(2);
	});

	it('seeds one shared spaced-repetition record per Question from legacy Review items', () => {
		const legacy = legacyV3Fixture();
		const migrated = migrateUserData(legacy);
		const reviewItem = (
			legacy.reviewItems as Array<{
				question: Question;
				intervalIndex: number;
				dueAt: string;
				lastResult: 'pass' | 'fail';
			}>
		)[0];

		expect(migrated.questionSrs[reviewItem.question.id]).toEqual({
			questionId: reviewItem.question.id,
			intervalIndex: reviewItem.intervalIndex,
			dueAt: reviewItem.dueAt,
			lastResult: reviewItem.lastResult
		});
	});
});

describe('tutorial completion history', () => {
	it('keeps completed-at-least-once when the current status returns to in progress or to do again', () => {
		const migrated = migrateUserData(legacyV3Fixture());
		const inProgress = setTopicStatus(migrated, 'sound-acoustics', 'in-progress');
		expect(inProgress.topicProgress['sound-acoustics']?.status).toBe('in-progress');
		expect(inProgress.topicProgress['sound-acoustics']?.tutorial.status).toBe('in-progress');
		expect(inProgress.topicProgress['sound-acoustics']?.tutorial.completedAtLeastOnce).toBe(true);

		const notStarted = setTopicStatus(inProgress, 'sound-acoustics', 'not-started');
		expect(notStarted.topicProgress['sound-acoustics']?.tutorial.status).toBe('not-started');
		expect(notStarted.topicProgress['sound-acoustics']?.tutorial.completedAtLeastOnce).toBe(true);
		expect(notStarted.topicProgress['sound-acoustics']?.tutorial.completedAt).toBeDefined();
	});
});

describe('shared per-Question spaced repetition', () => {
	it('shares one record between quiz misses, review passes and direct entry points', () => {
		const question = getCompareQuestion();
		const now = '2026-12-21T10:00:00.000Z';
		const missed = recordQuizSession(
			contentCatalog,
			createDefaultUserData(),
			'quiz-sound-acoustics-compare-1',
			{
				score: 0,
				total: 1,
				at: now,
				missedQuestions: [question]
			}
		);
		expect(getQuestionSrs(missed, question.id)).toEqual({
			questionId: question.id,
			intervalIndex: 0,
			dueAt: '2026-12-22T10:00:00.000Z',
			lastResult: 'fail'
		});

		const passed = passReviewItem(missed, `review-${question.id}`, '2026-12-22T10:00:00.000Z');
		expect(getQuestionSrs(passed, question.id)).toMatchObject({
			questionId: question.id,
			intervalIndex: 1,
			dueAt: '2026-12-25T10:00:00.000Z',
			lastResult: 'pass'
		});

		const direct = recordQuestionSrsResult(passed, question.id, 'fail', '2026-12-25T10:00:00.000Z');
		expect(direct.questionSrs[question.id]).toEqual({
			questionId: question.id,
			intervalIndex: 0,
			dueAt: '2026-12-26T10:00:00.000Z',
			lastResult: 'fail'
		});
		expect(getQuestionSrs(passed, question.id)).toEqual({
			questionId: question.id,
			intervalIndex: 1,
			dueAt: '2026-12-25T10:00:00.000Z',
			lastResult: 'pass'
		});
	});
});

describe('v2 export, import and persistence', () => {
	function richData(): UserData {
		let data = createDefaultUserData('en');
		data = setNoteNaming(data, 'letters');
		data = setKeyboardNoteNames(data, false);
		const question = getCompareQuestion();
		data = recordQuizSession(contentCatalog, data, 'quiz-sound-acoustics-compare-1', {
			score: 0,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: [question]
		});
		return setTopicStatus(data, 'sound-acoustics', 'in-progress');
	}

	it('round-trips new settings, Topic progress, explore visits and SRS through export/import', () => {
		const data = richData();
		const imported = importUserData(exportUserData(data));
		expect(imported).toEqual(data);
		expect(imported.settings).toEqual({
			hideStaff: false,
			noteNaming: 'letters',
			keyboardNoteNames: false
		});
		expect(imported.topicProgress['sound-acoustics']).toBeDefined();
		expect(imported.questionSrs).toEqual(data.questionSrs);
	});

	it('round-trips the v2 document through the persistence port', async () => {
		const adapter = createInMemoryAdapter();
		const data = richData();
		await saveUserData(adapter, data);
		expect(await loadUserData(adapter)).toEqual(data);
	});

	it('rejects invalid new fields with clear import errors', () => {
		const base = richData();
		const candidates = [
			{ ...base, settings: { ...base.settings, noteNaming: 'hat' } },
			{ ...base, settings: { ...base.settings, keyboardNoteNames: 'yes' } },
			{
				...base,
				questionSrs: {
					q1: { questionId: 'q2', intervalIndex: 0, dueAt: '2026-12-22T10:00:00.000Z' }
				}
			},
			{
				...base,
				questionSrs: {
					q1: { questionId: 'q1', intervalIndex: -1, dueAt: 'not-a-date' }
				}
			},
			{
				...base,
				topicProgress: {
					'note-names': { ...base.topicProgress['sound-acoustics'], topicId: 'other' }
				}
			},
			{ ...base, exploreVisits: { 'explore-frequency': { visited: false } } }
		];
		for (const candidate of candidates) {
			try {
				importUserData(JSON.stringify(candidate));
				throw new Error('expected import to fail');
			} catch (error) {
				expect(error).toBeInstanceOf(UserDataImportError);
				expect((error as UserDataImportError).code).toBe('invalid-data');
			}
		}
	});
});
