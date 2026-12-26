import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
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
			setUserDataLocale(createDefaultUserData('en'), 'fr'),
			'explore-frequency'
		);

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(loaded.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(loaded.locale).toBe('fr');
		expect(loaded.exploreVisits['explore-frequency']?.visited).toBe(true);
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
			topicProgress: {},
			sectionQuizProgress: {},
			topicAwards: {},
			questionSrs: {},
			exploreVisits: {},
			reviewItems: [],
			pinnedQuestions: [],
			miniQuizAnswers: {},
			favorites: { topicIds: [], customQuizzes: [] },
			activeQuizSession: null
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
		data.exploreVisits['explore-frequency'] = { visited: true };
		const loaded = await loadUserData(adapter);
		expect(loaded.exploreVisits).toEqual({});
	});
});
