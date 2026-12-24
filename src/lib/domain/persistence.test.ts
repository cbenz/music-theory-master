import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	loadUserData,
	migrateUserData,
	recordExploreVisit,
	saveUserData,
	setHideStaff,
	setUserDataLocale
} from './index';

describe('user data persistence', () => {
	it('round-trips a visit and locale through the persistence port', async () => {
		const adapter = createInMemoryAdapter();
		const data = recordExploreVisit(
			contentCatalog,
			setUserDataLocale(createDefaultUserData('en'), 'fr'),
			'explore-frequency',
			'2026-12-21T10:00:00.000Z'
		);

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(loaded.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(loaded.locale).toBe('fr');
		expect(loaded.progress['explore-frequency'].visited).toBe(true);
	});

	it('persists the hideStaff setting across a reload', async () => {
		const adapter = createInMemoryAdapter();
		await saveUserData(adapter, setHideStaff(createDefaultUserData('fr'), true));
		const loaded = await loadUserData(adapter);
		expect(loaded.settings.hideStaff).toBe(true);
		expect(loaded.locale).toBe('fr');
	});

	it('starts from a fresh default document when storage is empty', async () => {
		const adapter = createInMemoryAdapter();
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual(createDefaultUserData('en'));
	});

	it('migrates an unversioned legacy document to the current version', async () => {
		const adapter = createInMemoryAdapter({
			locale: 'fr',
			progress: {}
		});
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual({
			version: CURRENT_USER_DATA_VERSION,
			locale: 'fr',
			settings: { hideStaff: false, noteNaming: 'solfege', keyboardNoteNames: true },
			progress: {},
			topicProgress: {},
			questionSrs: {},
			exploreVisits: {},
			reviewItems: [],
			pinnedQuestions: []
		});
	});

	it('rejects documents from a future schema version', () => {
		expect(() => migrateUserData({ version: CURRENT_USER_DATA_VERSION + 1 })).toThrow(
			/unsupported user data version/i
		);
	});

	it('rejects malformed documents', () => {
		expect(() => migrateUserData(null)).toThrow(/invalid user data/i);
		expect(() => migrateUserData({ version: CURRENT_USER_DATA_VERSION, locale: 'de' })).toThrow(
			/invalid locale/i
		);
	});

	it('does not share mutable references with the stored document', async () => {
		const adapter = createInMemoryAdapter();
		const data = createDefaultUserData();
		await saveUserData(adapter, data);
		data.progress['explore-frequency'] = {
			activityId: 'explore-frequency',
			status: 'in-progress',
			attempts: 1,
			successes: 1,
			recentSessions: [],
			visited: true
		};
		const loaded = await loadUserData(adapter);
		expect(loaded.progress).toEqual({});
	});
});
