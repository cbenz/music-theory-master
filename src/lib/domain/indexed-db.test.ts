import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createIndexedDbAdapter } from '#lib/persistence/indexed-db.ts';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalogV2,
	createDefaultUserData,
	getV2Topic,
	loadUserData,
	recordV2ExploreVisit,
	recordV2QuizResult,
	saveUserData,
	setKeyboardNoteNames,
	setNoteNaming,
	setTopicStatus,
	type V2Question
} from './index';

function shippedQuestion(): V2Question {
	const topic = getV2Topic(contentCatalogV2, 'frequency');
	const found = topic?.activity.pool.questions[0];
	if (!found) throw new Error('expected question');
	return found;
}

describe('IndexedDB persistence adapter', () => {
	it('round-trips the versioned document through IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const data = recordV2ExploreVisit(createDefaultUserData('en'), 'explore-frequency');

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

	it('round-trips v2 settings, Topic progress and per-Question SRS through IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const question = shippedQuestion();
		let data = createDefaultUserData('fr');
		data = setNoteNaming(data, 'letters');
		data = setKeyboardNoteNames(data, false);
		data = recordV2QuizResult(contentCatalogV2, data, 'frequency', {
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

	it('migrates a legacy v3 document stored in IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const legacy = {
			version: 3,
			locale: 'fr',
			settings: { hideStaff: true },
			progress: {
				'explore-frequency': { activityId: 'explore-frequency', visited: true }
			},
			reviewItems: [],
			pinnedQuestions: []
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
});
