import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	createDefaultUserData,
	migrateUserData,
	recordExploreVisit,
	setHideStaff,
	setKeyboardNoteNames,
	setNoteNaming,
	setTopicStatus
} from './index';

describe('user data defaults and setters', () => {
	it('creates defaults with locale-based note naming and empty collections', () => {
		const fr = createDefaultUserData('fr');
		expect(fr.settings).toEqual({
			hideStaff: false,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(fr.topicProgress).toEqual({});
		expect(fr.sectionQuizProgress).toEqual({});
		expect(fr.questionSrs).toEqual({});
		expect(fr.exploreVisits).toEqual({});
	});

	it('updates settings immutably', () => {
		const base = createDefaultUserData('fr');
		const letters = setNoteNaming(base, 'letters');
		expect(letters.settings.noteNaming).toBe('letters');
		expect(base.settings.noteNaming).toBe('solfege');
		const hiddenStaff = setHideStaff(letters, true);
		expect(hiddenStaff.settings.hideStaff).toBe(true);
		expect(letters.settings.hideStaff).toBe(false);
		const noKeyboardNames = setKeyboardNoteNames(hiddenStaff, false);
		expect(noKeyboardNames.settings.keyboardNoteNames).toBe(false);
	});

	it('records Explore visits only and rejects unknown Explore ids', () => {
		const data = recordExploreVisit(createDefaultUserData(), 'explore-frequency');
		expect(data.exploreVisits).toEqual({ 'explore-frequency': { visited: true } });
		expect(data.topicProgress).toEqual({});
		expect(() => recordExploreVisit(data, 'missing-explore')).toThrow(/unknown explore/i);
	});

	it('keeps completion history when a manual status changes', () => {
		const base = createDefaultUserData('en');
		expect(() => setTopicStatus(base, 'frequency', 'done')).toThrow(/tutorial/i);
		const withTutorial: ReturnType<typeof createDefaultUserData> = {
			...base,
			topicProgress: {
				frequency: {
					topicId: 'frequency',
					tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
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
		const done = setTopicStatus(withTutorial, 'frequency', 'done');
		const reopened = setTopicStatus(done, 'frequency', 'in-progress');
		expect(reopened.topicProgress.frequency?.tutorial.completedAtLeastOnce).toBe(true);
		expect(reopened.topicProgress.frequency?.status).toBe('in-progress');
	});

	it('rejects invalid current-version documents', () => {
		expect(() =>
			migrateUserData({
				version: CURRENT_USER_DATA_VERSION,
				locale: 'en',
				settings: { hideStaff: 'yes' }
			})
		).toThrow(/invalid user data/i);
	});
});
