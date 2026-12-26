import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	exportUserData,
	getQuestionSrs,
	getMiniQuizAnswers,
	getTopic,
	importUserData,
	loadUserData,
	migrateUserData,
	passReviewItem,
	recordQuestionSrsResult,
	recordQuizResult,
	saveUserData,
	setKeyboardNoteNames,
	setNoteNaming,
	setMiniQuizAnswer,
	setTopicStatus,
	UserDataImportError,
	type UserData,
	type Question
} from './index';

function shippedQuestion(): Question {
	const topic = getTopic(contentCatalog, 'frequency');
	const found = topic?.activity.pool.questions.find(
		(question) => question.expectedAnswer.type === 'choice'
	);
	if (!found) throw new Error('expected frequency question');
	return found;
}

function legacyV3Fixture(): Record<string, unknown> {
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
				id: 'review-legacy-question',
				question: {
					id: 'legacy-question',
					topicId: 'sound-acoustics',
					layer: 'psychoacoustic',
					statement: { text: 'Which sounds higher?' },
					expectedAnswer: { type: 'choice', value: 'higher' },
					representations: { default: 'audio', allowed: ['audio'] }
				},
				intervalIndex: 1,
				dueAt: '2026-12-24T10:05:00.000Z',
				lastResult: 'pass'
			}
		],
		pinnedQuestions: [
			{
				id: 'legacy-question',
				question: {
					id: 'legacy-question',
					topicId: 'sound-acoustics',
					layer: 'psychoacoustic',
					statement: { text: 'Which sounds higher?' },
					expectedAnswer: { type: 'choice', value: 'higher' },
					representations: { default: 'audio', allowed: ['audio'] }
				},
				pinnedAt: '2026-12-20T10:06:00.000Z'
			}
		]
	};
}

describe('user data schema', () => {
	it('creates defaults with locale-based note naming, keyboard names on and empty collections', () => {
		const fr = createDefaultUserData('fr');
		expect(fr.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(fr.settings).toEqual({
			hideStaff: false,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(fr.topicProgress).toEqual({});
		expect(fr.sectionQuizProgress).toEqual({});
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

describe('legacy user data migration', () => {
	it('preserves progress, review items, locale and settings while dropping pinned questions', () => {
		const legacy = legacyV3Fixture();
		const migrated = migrateUserData(legacy);

		expect(migrated.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(migrated.locale).toBe('fr');
		expect(migrated.settings).toEqual({
			hideStaff: true,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect('progress' in migrated).toBe(false);
		expect(migrated.reviewItems).toHaveLength(1);
		expect('pinnedQuestions' in migrated).toBe(false);
		expect(migrated.reviewItems[0]).toMatchObject({
			id: 'review-legacy-question',
			intervalIndex: 1,
			dueAt: '2026-12-24T10:05:00.000Z',
			lastResult: 'pass',
			question: {
				id: 'legacy-question',
				topicId: 'frequency',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				expectedAnswer: { type: 'choice', value: 'higher' },
				representations: ['audio']
			}
		});
	});

	it('maps legacy tutorial, quiz and explore records to per-Topic progress', () => {
		const migrated = migrateUserData(legacyV3Fixture());

		expect(migrated.exploreVisits).toEqual({ 'explore-frequency': { visited: true } });
		expect(migrated.topicProgress['frequency']?.tutorial).toMatchObject({
			status: 'done',
			currentStepId: 'pitch',
			completedAtLeastOnce: true,
			steps: {
				vibration: { reached: true, passed: true },
				frequency: { reached: true, passed: true },
				pitch: { reached: true, passed: true }
			}
		});
		expect(migrated.topicProgress['frequency']?.quiz).toMatchObject({
			status: 'done',
			attempts: 8,
			successes: 7,
			lastPracticedAt: '2026-12-21T10:05:00.000Z',
			bestScore: 100,
			completedAtLeastOnce: true
		});
		expect(migrated.topicProgress['frequency']?.quiz.recentSessions).toHaveLength(2);
		expect(migrated.topicProgress['sound-colour']?.tutorial).toMatchObject({
			status: 'in-progress',
			currentStepId: 'sound-colour-harmonics',
			completedAtLeastOnce: false
		});
	});

	it('moves legacy Section quiz progress out of progress into sectionQuizProgress', () => {
		const migrated = migrateUserData({
			version: 4,
			locale: 'en',
			settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
			progress: {
				'quiz-intervals-recap': {
					activityId: 'quiz-intervals-recap',
					status: 'done',
					attempts: 4,
					successes: 3,
					lastPracticedAt: '2026-12-21T10:00:00.000Z',
					recentSessions: [{ at: '2026-12-21T10:00:00.000Z', score: 300, total: 400 }]
				}
			},
			topicProgress: {},
			questionSrs: {},
			exploreVisits: {},
			reviewItems: []
		});
		expect(migrated.sectionQuizProgress['quiz-intervals-recap']).toMatchObject({
			status: 'done',
			attempts: 4,
			successes: 3,
			bestScore: 75,
			completedAtLeastOnce: true
		});
		expect('progress' in migrated).toBe(false);
	});

	it('drops pinned questions and keeps the rest of a version 9 document', () => {
		const migrated = migrateUserData({
			version: 9,
			locale: 'en',
			settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
			topicProgress: {},
			sectionQuizProgress: {},
			topicAwards: {},
			questionSrs: {},
			exploreVisits: {},
			reviewItems: [],
			pinnedQuestions: [
				{
					id: 'pinned-1',
					question: {
						id: 'pinned-1',
						topicId: 'frequency',
						layer: 'psychoacoustic',
						statement: { text: 'Pinned prompt' },
						expectedAnswer: { type: 'choice', value: 'higher' },
						representations: ['audio']
					},
					pinnedAt: '2026-12-20T10:06:00.000Z'
				}
			],
			miniQuizAnswers: {},
			favorites: { topicIds: ['frequency'] },
			activeQuizSession: null
		});

		expect(migrated.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(migrated).not.toHaveProperty('pinnedQuestions');
		expect(migrated.favorites).toEqual({ topicIds: ['frequency'], customQuizzes: [] });
	});

	it('seeds one shared spaced-repetition record per Question from legacy Review items', () => {
		const migrated = migrateUserData(legacyV3Fixture());
		expect(migrated.questionSrs['legacy-question']).toEqual({
			questionId: 'legacy-question',
			intervalIndex: 1,
			dueAt: '2026-12-24T10:05:00.000Z',
			lastResult: 'pass'
		});
	});
});

describe('tutorial completion history', () => {
	it('keeps completed-at-least-once when the current status returns to in progress or to do again', () => {
		const migrated = migrateUserData(legacyV3Fixture());
		const inProgress = setTopicStatus(migrated, 'frequency', 'in-progress');
		expect(inProgress.topicProgress['frequency']?.status).toBe('in-progress');
		expect(inProgress.topicProgress['frequency']?.tutorial.status).toBe('in-progress');
		expect(inProgress.topicProgress['frequency']?.tutorial.completedAtLeastOnce).toBe(true);

		const notStarted = setTopicStatus(inProgress, 'frequency', 'not-started');
		expect(notStarted.topicProgress['frequency']?.tutorial.status).toBe('not-started');
		expect(notStarted.topicProgress['frequency']?.tutorial.completedAtLeastOnce).toBe(true);
		expect(notStarted.topicProgress['frequency']?.tutorial.completedAt).toBeDefined();
	});
});

describe('shared per-Question spaced repetition', () => {
	it('shares one record between quiz misses, review passes and direct entry points', () => {
		const question = shippedQuestion();
		const now = '2026-12-21T10:00:00.000Z';
		const missed = recordQuizResult(contentCatalog, createDefaultUserData('en'), 'frequency', {
			at: now,
			questionResults: [{ question, correct: false }]
		});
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

describe('export, import and persistence', () => {
	function richData(): UserData {
		const question = shippedQuestion();
		let data = createDefaultUserData('en');
		data = setNoteNaming(data, 'letters');
		data = setKeyboardNoteNames(data, false);
		data = recordQuizResult(contentCatalog, data, 'frequency', {
			at: '2026-12-21T10:00:00.000Z',
			questionResults: [{ question, correct: false }]
		});
		return setTopicStatus(
			{
				...data,
				topicProgress: {
					...data.topicProgress,
					frequency: {
						...data.topicProgress.frequency,
						tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true }
					}
				}
			},
			'frequency',
			'in-progress'
		);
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
		expect(imported.topicProgress['frequency']).toBeDefined();
		expect(imported.questionSrs).toEqual(data.questionSrs);
	});

	it('persists tutorial mini-quiz answers in the user data document', () => {
		const data = setMiniQuizAnswer(
			createDefaultUserData('en'),
			'note-names',
			'note-names-explore',
			'note-names-mini-q1',
			{ id: 'D' }
		);
		expect(getMiniQuizAnswers(data, 'note-names', 'note-names-explore')).toEqual({
			'note-names-mini-q1': { id: 'D' }
		});
		const imported = importUserData(exportUserData(data));
		expect(imported.miniQuizAnswers).toEqual(data.miniQuizAnswers);
	});

	it('round-trips the user data document through the persistence port', async () => {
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
					'note-names': { ...base.topicProgress['frequency'], topicId: 'other' }
				}
			},
			{ ...base, exploreVisits: { 'explore-frequency': { visited: false } } },
			{ ...base, miniQuizAnswers: { 'note-names': [] } },
			{ ...base, topicAwards: { 'note-names': { streak: -1 } } },
			{ ...base, topicAwards: { 'note-names': { streak: 10, tier: 'diamond' } } }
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
