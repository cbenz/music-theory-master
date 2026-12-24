import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createIndexedDbAdapter } from '#lib/persistence/indexed-db.ts';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	generateQuizQuestions,
	getActivity,
	loadUserData,
	recordExploreVisit,
	recordQuizSession,
	saveUserData,
	setKeyboardNoteNames,
	setNoteNaming,
	setTopicStatus,
	type Question
} from './index';

describe('IndexedDB persistence adapter', () => {
	it('round-trips the versioned document through IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const data = recordExploreVisit(
			contentCatalog,
			createDefaultUserData('en'),
			'explore-frequency',
			'2026-12-21T10:00:00.000Z'
		);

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
		const activity = getActivity(contentCatalog, 'quiz-sound-acoustics-compare-1');
		if (!activity || activity.kind !== 'quiz') throw new Error('expected compare quiz');
		const question: Question | undefined = generateQuizQuestions(activity, { seed: 42 })[0];
		if (!question) throw new Error('expected question');
		let data = createDefaultUserData('fr');
		data = setNoteNaming(data, 'letters');
		data = setKeyboardNoteNames(data, false);
		data = recordQuizSession(contentCatalog, data, activity.id, {
			score: 0,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: [question]
		});
		data = setTopicStatus(data, 'sound-acoustics', 'in-progress');

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(loaded.settings.noteNaming).toBe('letters');
		expect(loaded.settings.keyboardNoteNames).toBe(false);
		expect(loaded.topicProgress['sound-acoustics']?.status).toBe('in-progress');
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
