import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createIndexedDbAdapter } from '#lib/persistence/indexed-db.ts';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	getTopic,
	loadUserData,
	recordExploreVisit,
	recordQuizResult,
	saveUserData,
	setKeyboardNoteNames,
	setNoteNaming,
	setTopicStatus,
	type Question
} from './index';

function shippedQuestion(): Question {
	const topic = getTopic(contentCatalog, 'frequency');
	const found = topic?.activity.pool.questions[0];
	if (!found) throw new Error('expected question');
	return found;
}

describe('IndexedDB persistence adapter', () => {
	it('round-trips the versioned document through IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const data = recordExploreVisit(createDefaultUserData('en'), 'explore-frequency');

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(loaded.version).toBe(CURRENT_USER_DATA_VERSION);
	});

	it('loads defaults when IndexedDB has no document yet', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual(createDefaultUserData('en'));
	});

	it('round-trips settings, Topic progress and per-Question SRS through IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const question = shippedQuestion();
		let data = createDefaultUserData('fr');
		data = setNoteNaming(data, 'letters');
		data = setKeyboardNoteNames(data, false);
		data = recordQuizResult(contentCatalog, data, 'frequency', {
			at: '2026-12-21T10:00:00.000Z',
			questionResults: [{ question, correct: false }]
		});
		data = setTopicStatus(data, 'frequency', 'in-progress');

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(loaded.settings.noteNaming).toBe('letters');
		expect(loaded.settings.keyboardNoteNames).toBe(false);
		expect(loaded.topicProgress['frequency']?.status).toBe('in-progress');
		expect(loaded.questionSrs[question.id]).toEqual(data.questionSrs[question.id]);
	});

	it('ignores data stored under the previous development storage key', async () => {
		await new Promise<void>((resolve, reject) => {
			const request = indexedDB.open('music-theory-master', 1);
			request.onupgradeneeded = () => {
				const database = request.result;
				if (!database.objectStoreNames.contains('documents')) {
					database.createObjectStore('documents');
				}
			};
			request.onerror = () => reject(request.error ?? new Error('open failed'));
			request.onsuccess = () => {
				const database = request.result;
				const transaction = database.transaction('documents', 'readwrite');
				transaction.objectStore('documents').put(
					{
						version: CURRENT_USER_DATA_VERSION,
						locale: 'fr',
						settings: { hideStaff: true, noteNaming: 'solfege', keyboardNoteNames: false },
						topicProgress: {},
						sectionQuizProgress: {},
						questionSrs: {},
						exploreVisits: { 'explore-frequency': { visited: true } },
						reviewItems: [],
						miniQuizAnswers: {}
					},
					'user-data'
				);
				transaction.oncomplete = () => {
					database.close();
					resolve();
				};
				transaction.onerror = () => reject(transaction.error ?? new Error('write failed'));
			};
		});

		const adapter = createIndexedDbAdapter();
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(createDefaultUserData('en'));
	});

	it('migrates a legacy v3 document stored in IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const legacy = {
			version: 3,
			locale: 'fr',
			settings: { hideStaff: true },
			progress: {
				'explore-frequency': { activityId: 'explore-frequency', visited: true }
			},
			reviewItems: []
		};
		await adapter.save(legacy as never);
		const loaded = await loadUserData(adapter);

		expect(loaded.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(loaded.locale).toBe('fr');
		expect(loaded.settings).toEqual({
			hideStaff: true,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(loaded.exploreVisits).toEqual({ 'explore-frequency': { visited: true } });
	});

	it('drops pinned questions loaded from a version 9 IndexedDB document', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		await adapter.save({
			version: 9,
			locale: 'en',
			settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
			topicProgress: {},
			sectionQuizProgress: {},
			topicAwards: {},
			questionSrs: {},
			exploreVisits: {},
			reviewItems: [],
			pinnedQuestions: [{ id: 'legacy-pin', pinnedAt: '2026-12-20T10:06:00.000Z' }],
			miniQuizAnswers: {},
			favorites: { topicIds: [] },
			activeQuizSession: null
		} as never);

		const loaded = await loadUserData(adapter);

		expect(loaded.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(loaded).not.toHaveProperty('pinnedQuestions');
	});
});
