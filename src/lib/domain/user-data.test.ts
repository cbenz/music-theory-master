import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	getActivity,
	getAdjacentTutorialStep,
	getProgress,
	getTutorialCurrentStep,
	loadUserData,
	recordExploreVisit,
	recordTutorialStep,
	saveUserData,
	skipMiniQuiz,
	setHideStaff,
	setUserDataLocale,
	type UserData
} from './index';

describe('user data', () => {
	it('creates an empty versioned document with sensible defaults', () => {
		const data = createDefaultUserData('fr');
		expect(data).toEqual({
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
		expect(createDefaultUserData().locale).toBe('en');
	});

	it('records an Explore visit with visit semantics only and without mutating the previous document', () => {
		const before = createDefaultUserData();
		const after = recordExploreVisit(
			contentCatalog,
			before,
			'explore-frequency',
			'2026-12-21T10:00:00.000Z'
		);

		expect(after).not.toBe(before);
		expect(before.progress).toEqual({});
		expect(getProgress(after, 'explore-frequency')).toEqual({
			activityId: 'explore-frequency',
			visited: true
		});
		const record = getProgress(after, 'explore-frequency');
		expect(record?.attempts).toBeUndefined();
		expect(record?.successes).toBeUndefined();
		expect(record?.recentSessions).toBeUndefined();
		expect(record?.lastPracticedAt).toBeUndefined();
	});

	it('normalizes a legacy Explore record to visit-only fields when visited again', () => {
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
		expect(getProgress(second, 'explore-frequency')).toEqual({
			activityId: 'explore-frequency',
			visited: true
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
					steps: [],
					representations: { default: 'audio' as const, allowed: ['audio' as const] },
					requiresNotation: false
				}
			]
		};
		expect(() => recordExploreVisit(withTutorial, data, 'tutorial-frequency')).toThrow(
			/not an explore activity/i
		);
	});

	it('changes hideStaff immutably', () => {
		const data = createDefaultUserData('en');
		const hidden = setHideStaff(data, true);
		expect(hidden.settings.hideStaff).toBe(true);
		expect(data.settings.hideStaff).toBe(false);
		expect(hidden).not.toBe(data);
		expect(setHideStaff(hidden, false).settings.hideStaff).toBe(false);
	});

	it('changes the locale immutably', () => {
		const data = createDefaultUserData('en');
		const changed = setUserDataLocale(data, 'fr');
		expect(changed.locale).toBe('fr');
		expect(data.locale).toBe('en');
		expect(changed).not.toBe(data);
	});
});

describe('tutorial step progress', () => {
	const tutorialId = 'tutorial-vibration-to-pitch';
	const tutorial = getActivity(contentCatalog, tutorialId);
	if (!tutorial || tutorial.kind !== 'tutorial') throw new Error('expected tutorial');
	const [firstStep, secondStep, lastStep] = [
		tutorial.steps[0],
		tutorial.steps[1],
		tutorial.steps[tutorial.steps.length - 1]
	];

	it('resumes on the first step and navigates between adjacent steps', () => {
		const data = createDefaultUserData();
		expect(getTutorialCurrentStep(tutorial, data)).toEqual(firstStep);
		expect(getAdjacentTutorialStep(tutorial, firstStep.id, 'next')?.id).toBe(secondStep.id);
		expect(getAdjacentTutorialStep(tutorial, firstStep.id, 'previous')).toBeUndefined();
		expect(getAdjacentTutorialStep(tutorial, lastStep.id, 'next')).toBeUndefined();
		expect(getAdjacentTutorialStep(tutorial, lastStep.id, 'previous')).toBeDefined();
	});

	it('moves a tutorial from not-started to in-progress to done as steps are passed or skipped', () => {
		const before = createDefaultUserData();
		expect(getProgress(before, tutorialId)).toBeUndefined();

		const started = recordTutorialStep(
			contentCatalog,
			before,
			tutorialId,
			firstStep.id,
			'2026-12-21T10:00:00.000Z'
		);
		expect(getProgress(started, tutorialId)).toMatchObject({
			activityId: tutorialId,
			status: 'in-progress',
			tutorialStepId: firstStep.id,
			lastPracticedAt: '2026-12-21T10:00:00.000Z',
			tutorialSteps: {
				[firstStep.id]: { reached: true }
			}
		});

		const skipped = skipMiniQuiz(
			contentCatalog,
			started,
			tutorialId,
			firstStep.id,
			'2026-12-21T10:03:00.000Z'
		);
		expect(getProgress(skipped, tutorialId)?.status).toBe('in-progress');

		const middle = recordTutorialStep(
			contentCatalog,
			skipped,
			tutorialId,
			lastStep.id,
			'2026-12-21T10:05:00.000Z'
		);
		expect(getProgress(middle, tutorialId)).toMatchObject({
			status: 'in-progress',
			tutorialStepId: lastStep.id
		});
		expect(getTutorialCurrentStep(tutorial, middle)).toEqual(lastStep);

		const finished = recordTutorialStep(
			contentCatalog,
			middle,
			tutorialId,
			secondStep.id,
			'2026-12-21T10:10:00.000Z'
		);
		expect(getProgress(finished, tutorialId)).toMatchObject({
			status: 'done',
			tutorialStepId: secondStep.id,
			tutorialSteps: {
				[firstStep.id]: { reached: true, skipped: true },
				[secondStep.id]: { reached: true, passed: true },
				[lastStep.id]: { reached: true, passed: true }
			}
		});
		expect(before.progress).toEqual({});
	});

	it('restores the current step from persisted progress on reload', async () => {
		const adapter = createInMemoryAdapter();
		const started = recordTutorialStep(
			contentCatalog,
			createDefaultUserData(),
			tutorialId,
			firstStep.id,
			'2026-12-21T10:00:00.000Z'
		);
		const skipped = skipMiniQuiz(
			contentCatalog,
			started,
			tutorialId,
			firstStep.id,
			'2026-12-21T10:01:00.000Z'
		);
		const data = recordTutorialStep(
			contentCatalog,
			skipped,
			tutorialId,
			secondStep.id,
			'2026-12-21T10:02:00.000Z'
		);
		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);
		expect(getTutorialCurrentStep(tutorial, loaded)).toEqual(secondStep);
		expect(getProgress(loaded, tutorialId)?.status).toBe('in-progress');
	});

	it('rejects unknown activities, non-tutorials and unknown steps', () => {
		const data = createDefaultUserData();
		expect(() => recordTutorialStep(contentCatalog, data, 'nope', firstStep.id)).toThrow(
			/unknown activity/i
		);
		expect(() =>
			recordTutorialStep(contentCatalog, data, 'explore-frequency', firstStep.id)
		).toThrow(/not a tutorial activity/i);
		expect(() => recordTutorialStep(contentCatalog, data, tutorialId, 'missing-step')).toThrow(
			/unknown tutorial step/i
		);
	});
});
