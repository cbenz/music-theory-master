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

describe('reset-only storage schema', () => {
	it('rejects documents from older schema versions instead of migrating them', () => {
		expect(() =>
			migrateUserData({
				version: 9,
				locale: 'en',
				settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
				topicProgress: {},
				sectionQuizProgress: {},
				topicAwards: {},
				questionSrs: {},
				exploreVisits: {},
				reviewItems: [],
				miniQuizAnswers: {},
				favorites: { topicIds: [] },
				activeQuizSession: null
			})
		).toThrow(/unsupported user data version/i);
		expect(() => migrateUserData({ locale: 'en' })).toThrow(/unsupported user data version/i);
	});
});

describe('tutorial completion history', () => {
	it('keeps completed-at-least-once when the current status returns to in progress or to do again', () => {
		const base = createDefaultUserData('en');
		const completed: UserData = {
			...base,
			topicProgress: {
				frequency: {
					topicId: 'frequency',
					tutorial: {
						status: 'done',
						steps: {},
						completedAtLeastOnce: true,
						completedAt: '2026-12-20T10:00:00.000Z'
					},
					quiz: {
						status: 'not-started',
						attempts: 0,
						successes: 0,
						recentSessions: [],
						completedAtLeastOnce: false
					}
				}
			}
		};
		const inProgress = setTopicStatus(completed, 'frequency', 'in-progress');
		expect(inProgress.topicProgress['frequency']?.status).toBe('in-progress');
		expect(inProgress.topicProgress['frequency']?.tutorial.status).toBe('in-progress');
		expect(inProgress.topicProgress['frequency']?.tutorial.completedAtLeastOnce).toBe(true);

		const notStarted = setTopicStatus(inProgress, 'frequency', 'not-started');
		expect(notStarted.topicProgress['frequency']?.status).toBe('not-started');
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
