import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	DEFAULT_TOPIC_FILTER,
	exportUserData,
	filterTopicsByFavoriteAndStatus,
	getFavoriteTopicIds,
	importUserData,
	isFavoriteTopic,
	listFavoriteTopics,
	loadUserData,
	migrateUserData,
	saveUserData,
	setTopicStatus,
	starFavoriteTopic,
	toggleFavoriteTopic,
	unstarFavoriteTopic,
	type Topic
} from './index';

describe('topic favorites', () => {
	it('stars and unstars Topics immutably without duplicates', () => {
		const initial = createDefaultUserData('en');
		const starred = starFavoriteTopic(initial, 'note-names');

		expect(isFavoriteTopic(initial, 'note-names')).toBe(false);
		expect(isFavoriteTopic(starred, 'note-names')).toBe(true);
		expect(getFavoriteTopicIds(starred)).toEqual(['note-names']);

		const starTwice = starFavoriteTopic(starred, 'note-names');
		expect(getFavoriteTopicIds(starTwice)).toEqual(['note-names']);

		const toggledOff = toggleFavoriteTopic(starred, 'note-names');
		expect(isFavoriteTopic(toggledOff, 'note-names')).toBe(false);
		expect(getFavoriteTopicIds(toggledOff)).toEqual([]);

		const toggledOn = toggleFavoriteTopic(toggledOff, 'frequency');
		expect(getFavoriteTopicIds(toggledOn)).toEqual(['frequency']);

		const unstarred = unstarFavoriteTopic(toggledOn, 'frequency');
		expect(getFavoriteTopicIds(unstarred)).toEqual([]);
		expect(getFavoriteTopicIds(toggledOn)).toEqual(['frequency']);
	});

	it('rejects an empty Topic id', () => {
		expect(() => starFavoriteTopic(createDefaultUserData(), '')).toThrow(/topic id/i);
	});

	it('lists starred Topics in favorite order and ignores unknown ids', () => {
		let data = starFavoriteTopic(createDefaultUserData(), 'frequency');
		data = starFavoriteTopic(data, 'note-names');
		data = {
			...data,
			favorites: { ...data.favorites, topicIds: [...data.favorites.topicIds, 'missing-topic'] }
		};

		expect(listFavoriteTopics(contentCatalog, data).map((topic) => topic.id)).toEqual([
			'frequency',
			'note-names'
		]);
	});

	it('filters Topics by favorites and status together', () => {
		let data = starFavoriteTopic(createDefaultUserData('en'), 'note-names');
		data = starFavoriteTopic(data, 'frequency');
		data = setTopicStatus(data, 'frequency', 'in-progress');

		const topics: Topic[] = contentCatalog.topics;
		expect(filterTopicsByFavoriteAndStatus(data, topics, DEFAULT_TOPIC_FILTER).length).toBe(
			topics.length
		);

		const favoritesOnly = filterTopicsByFavoriteAndStatus(data, topics, {
			favoritesOnly: true,
			status: 'all'
		});
		expect(favoritesOnly.map((topic) => topic.id)).toEqual(['note-names', 'frequency']);

		const inProgress = filterTopicsByFavoriteAndStatus(data, topics, {
			favoritesOnly: false,
			status: 'in-progress'
		});
		expect(inProgress.map((topic) => topic.id)).toEqual(['frequency']);

		const favoriteAndInProgress = filterTopicsByFavoriteAndStatus(data, topics, {
			favoritesOnly: true,
			status: 'in-progress'
		});
		expect(favoriteAndInProgress.map((topic) => topic.id)).toEqual(['frequency']);

		const unstarredDone = filterTopicsByFavoriteAndStatus(data, topics, {
			favoritesOnly: true,
			status: 'done'
		});
		expect(unstarredDone).toEqual([]);
	});

	it('persists favorites across reload through the persistence port', async () => {
		const adapter = createInMemoryAdapter();
		const data = starFavoriteTopic(createDefaultUserData('en'), 'note-names');
		await saveUserData(adapter, data);

		const loaded = await loadUserData(adapter);
		expect(getFavoriteTopicIds(loaded)).toEqual(['note-names']);
	});

	it('includes favorites in export and import', () => {
		const data = starFavoriteTopic(createDefaultUserData('fr'), 'frequency');
		const imported = importUserData(exportUserData(data));
		expect(imported.favorites).toEqual({ topicIds: ['frequency'], customQuizzes: [] });
	});

	it('defaults favorites when a current-version document omits them', () => {
		const migrated = migrateUserData({
			version: CURRENT_USER_DATA_VERSION,
			locale: 'en',
			settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
			topicProgress: {},
			sectionQuizProgress: {},
			questionSrs: {},
			exploreVisits: {},
			reviewItems: [],
			miniQuizAnswers: {}
		});
		expect(migrated.favorites).toEqual({ topicIds: [], customQuizzes: [] });
	});
});
