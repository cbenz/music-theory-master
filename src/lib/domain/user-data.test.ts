import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	getProgress,
	recordExploreVisit,
	setUserDataLocale,
	type UserData
} from './index';

describe('user data', () => {
	it('creates an empty versioned document with sensible defaults', () => {
		const data = createDefaultUserData('fr');
		expect(data).toEqual({
			version: CURRENT_USER_DATA_VERSION,
			locale: 'fr',
			settings: { hideStaff: false },
			progress: {},
			reviewItems: [],
			pinnedQuestions: []
		});
		expect(createDefaultUserData().locale).toBe('en');
	});

	it('records an Explore visit without mutating the previous document', () => {
		const before = createDefaultUserData();
		const after = recordExploreVisit(
			contentCatalog,
			before,
			'explore-frequency',
			'2026-12-21T10:00:00.000Z'
		);

		expect(after).not.toBe(before);
		expect(before.progress).toEqual({});
		expect(getProgress(after, 'explore-frequency')).toMatchObject({
			activityId: 'explore-frequency',
			status: 'in-progress',
			attempts: 0,
			successes: 0,
			visited: true,
			lastPracticedAt: '2026-12-21T10:00:00.000Z',
			recentSessions: []
		});
	});

	it('keeps existing progress when an Explore activity is visited again', () => {
		const first: UserData = {
			...createDefaultUserData(),
			progress: {
				'explore-frequency': {
					activityId: 'explore-frequency',
					status: 'in-progress',
					attempts: 5,
					successes: 3,
					lastPracticedAt: '2026-12-20T10:00:00.000Z',
					recentSessions: [{ at: '2026-12-20T10:00:00.000Z', score: 3, total: 5 }],
					visited: true
				}
			}
		};
		const second = recordExploreVisit(
			contentCatalog,
			first,
			'explore-frequency',
			'2026-12-21T10:00:00.000Z'
		);
		expect(getProgress(second, 'explore-frequency')).toMatchObject({
			attempts: 5,
			successes: 3,
			lastPracticedAt: '2026-12-21T10:00:00.000Z',
			visited: true,
			recentSessions: [{ at: '2026-12-20T10:00:00.000Z', score: 3, total: 5 }]
		});
	});

	it('rejects unknown activities and non-Explore activities', () => {
		const data = createDefaultUserData();
		expect(() => recordExploreVisit(contentCatalog, data, 'nope')).toThrow(/unknown activity/i);

		const withTutorial = {
			...contentCatalog,
			activities: [
				...contentCatalog.activities,
				{
					kind: 'tutorial' as const,
					id: 'tutorial-frequency',
					topicId: 'frequency',
					layer: 'physical' as const,
					level: 1,
					steps: []
				}
			]
		};
		expect(() => recordExploreVisit(withTutorial, data, 'tutorial-frequency')).toThrow(
			/not an explore activity/i
		);
	});

	it('changes the locale immutably', () => {
		const data = createDefaultUserData('en');
		const changed = setUserDataLocale(data, 'fr');
		expect(changed.locale).toBe('fr');
		expect(data.locale).toBe('en');
		expect(changed).not.toBe(data);
	});
});
