import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	createInMemoryAdapter,
	getActivity,
	getAdjacentTutorialStep,
	getProgress,
	getTutorialCurrentStep,
	isStepUnlocked,
	isTutorialComplete,
	loadUserData,
	recordTutorialStep,
	saveUserData,
	skipMiniQuiz,
	submitMiniQuizAnswers,
	validateCatalog,
	type ContentCatalog,
	type MiniQuiz,
	type ProgressRecord,
	type Question,
	type TutorialActivity
} from './index';

const tutorialId = 'tutorial-vibration-to-pitch';
const tutorialActivity = getActivity(contentCatalog, tutorialId);
if (!tutorialActivity || tutorialActivity.kind !== 'tutorial') throw new Error('expected tutorial');
const tutorial: TutorialActivity = tutorialActivity;

const gatedStepCandidate = tutorial.steps.find((step) => step.miniQuiz !== undefined);
if (!gatedStepCandidate || !gatedStepCandidate.miniQuiz) throw new Error('expected a gated step');
const gatedStep = gatedStepCandidate;
const miniQuiz: MiniQuiz = gatedStep.miniQuiz as MiniQuiz;
const gatedIndex = tutorial.steps.findIndex((step) => step.id === gatedStep.id);
const nextStep = tutorial.steps[gatedIndex + 1];
if (!nextStep) throw new Error('expected a step after the mini-quiz');

function optionsOf(question: Question): { id: string; text: string }[] {
	const payload = question.statement.payload as { options?: { id: string; text: string }[] };
	return payload?.options ?? [];
}

function correctAnswers(): Record<string, string> {
	return Object.fromEntries(
		miniQuiz.questions.map((question) => [question.id, String(question.expectedAnswer.value)])
	);
}

function wrongAnswers(): Record<string, string> {
	return Object.fromEntries(miniQuiz.questions.map((question) => [question.id, '__wrong__']));
}

function reachedGatedStep() {
	return recordTutorialStep(
		contentCatalog,
		createDefaultUserData(),
		tutorialId,
		gatedStep.id,
		'2026-12-21T10:00:00.000Z'
	);
}

describe('mini-quiz catalog content', () => {
	it('places a real skippable mini-quiz between two tutorial steps', () => {
		expect(gatedIndex).toBeGreaterThanOrEqual(0);
		expect(nextStep).toBeDefined();
		expect(miniQuiz.allowSkip).toBe(true);
		expect(miniQuiz.questions.length).toBeGreaterThan(0);

		for (const question of miniQuiz.questions) {
			expect(question.statement.text).toBeTruthy();
			expect(question.expectedAnswer.type).toBe('choice');
			const options = optionsOf(question);
			expect(options.length).toBeGreaterThanOrEqual(2);
			expect(options.map((option) => option.id)).toContain(String(question.expectedAnswer.value));
		}
	});

	it('rejects mini-quizzes that do not allow skipping or have no questions', () => {
		const activity = (id: string, allowSkip: boolean, questions: Question[]): TutorialActivity => ({
			kind: 'tutorial',
			id,
			topicId: 't',
			layer: 'physical',
			level: 1,
			representations: { default: 'audio', allowed: ['audio'] },
			requiresNotation: false,
			steps: [
				{
					id: 'step',
					blocks: [],
					miniQuiz: { questions, allowSkip: allowSkip as true }
				}
			]
		});
		const catalog: ContentCatalog = {
			topics: [{ id: 't', title: 'Topic', layers: [] }],
			activities: [
				activity('no-skip', false, miniQuiz.questions),
				activity('no-questions', true, [])
			]
		};
		const codes = validateCatalog(catalog).map((issue) => issue.code);
		expect(codes).toContain('mini-quiz-must-allow-skip');
		expect(codes).toContain('empty-mini-quiz');
	});
});

describe('mini-quiz gating and progression', () => {
	it('blocks the next step while the mini-quiz is unanswered, passed or skipped', () => {
		const empty = createDefaultUserData();
		expect(isStepUnlocked(tutorial, empty, gatedStep.id)).toBe(true);
		expect(isStepUnlocked(tutorial, empty, nextStep.id)).toBe(false);

		const started = reachedGatedStep();
		expect(isStepUnlocked(tutorial, started, nextStep.id)).toBe(false);
		expect(() =>
			recordTutorialStep(
				contentCatalog,
				started,
				tutorialId,
				nextStep.id,
				'2026-12-21T10:01:00.000Z'
			)
		).toThrow(/locked/i);
	});

	it('keeps the step locked on a wrong answer and unlocks it when all answers are right', () => {
		const started = reachedGatedStep();

		const failed = submitMiniQuizAnswers(
			contentCatalog,
			started,
			tutorialId,
			gatedStep.id,
			wrongAnswers(),
			'2026-12-21T10:01:00.000Z'
		);
		expect(failed.passed).toBe(false);
		expect(Object.values(failed.results).every((result) => result === false)).toBe(true);
		expect(failed.data).toEqual(started);
		expect(isStepUnlocked(tutorial, failed.data, nextStep.id)).toBe(false);

		const passed = submitMiniQuizAnswers(
			contentCatalog,
			started,
			tutorialId,
			gatedStep.id,
			correctAnswers(),
			'2026-12-21T10:02:00.000Z'
		);
		expect(passed.passed).toBe(true);
		expect(Object.values(passed.results).every((result) => result === true)).toBe(true);
		expect(getProgress(passed.data, tutorialId)?.tutorialSteps?.[gatedStep.id]).toMatchObject({
			reached: true,
			passed: true
		});
		expect(isStepUnlocked(tutorial, passed.data, nextStep.id)).toBe(true);

		const advanced = recordTutorialStep(
			contentCatalog,
			passed.data,
			tutorialId,
			nextStep.id,
			'2026-12-21T10:03:00.000Z'
		);
		expect(getAdjacentTutorialStep(tutorial, gatedStep.id, 'next')).toEqual(nextStep);
		expect(getTutorialCurrentStep(tutorial, advanced)).toEqual(nextStep);
		expect(getProgress(advanced, tutorialId)?.tutorialSteps?.[nextStep.id]).toMatchObject({
			reached: true
		});
	});

	it('unlocks the next step when skipped and keeps earlier steps navigable', () => {
		const started = reachedGatedStep();
		const skipped = skipMiniQuiz(
			contentCatalog,
			started,
			tutorialId,
			gatedStep.id,
			'2026-12-21T10:01:00.000Z'
		);
		expect(getProgress(skipped, tutorialId)?.tutorialSteps?.[gatedStep.id]).toMatchObject({
			reached: true,
			skipped: true
		});
		expect(isStepUnlocked(tutorial, skipped, gatedStep.id)).toBe(true);
		expect(isStepUnlocked(tutorial, skipped, nextStep.id)).toBe(true);

		const advanced = recordTutorialStep(
			contentCatalog,
			skipped,
			tutorialId,
			nextStep.id,
			'2026-12-21T10:02:00.000Z'
		);
		expect(getTutorialCurrentStep(tutorial, advanced)).toEqual(nextStep);
		expect(isStepUnlocked(tutorial, advanced, gatedStep.id)).toBe(true);
	});

	it('persists pass and skip state across reload', async () => {
		const started = reachedGatedStep();
		const passed = submitMiniQuizAnswers(
			contentCatalog,
			started,
			tutorialId,
			gatedStep.id,
			correctAnswers(),
			'2026-12-21T10:02:00.000Z'
		).data;
		const passedAdapter = createInMemoryAdapter();
		await saveUserData(passedAdapter, passed);
		const passedReloaded = await loadUserData(passedAdapter);
		expect(passedReloaded).toEqual(passed);
		expect(isStepUnlocked(tutorial, passedReloaded, nextStep.id)).toBe(true);

		const skipped = skipMiniQuiz(
			contentCatalog,
			started,
			tutorialId,
			gatedStep.id,
			'2026-12-21T10:03:00.000Z'
		);
		const skippedAdapter = createInMemoryAdapter();
		await saveUserData(skippedAdapter, skipped);
		const skippedReloaded = await loadUserData(skippedAdapter);
		expect(skippedReloaded).toEqual(skipped);
		expect(getProgress(skippedReloaded, tutorialId)?.tutorialSteps?.[gatedStep.id]).toMatchObject({
			skipped: true
		});
		expect(isStepUnlocked(tutorial, skippedReloaded, nextStep.id)).toBe(true);
	});
});

describe('tutorial completion', () => {
	function completeThrough(useSkip: boolean) {
		let data = reachedGatedStep();
		data = useSkip
			? skipMiniQuiz(contentCatalog, data, tutorialId, gatedStep.id, '2026-12-21T10:01:00.000Z')
			: submitMiniQuizAnswers(
					contentCatalog,
					data,
					tutorialId,
					gatedStep.id,
					correctAnswers(),
					'2026-12-21T10:01:00.000Z'
				).data;
		for (const step of tutorial.steps.slice(gatedIndex + 1)) {
			data = recordTutorialStep(
				contentCatalog,
				data,
				tutorialId,
				step.id,
				'2026-12-21T10:02:00.000Z'
			);
		}
		return data;
	}

	it('is in-progress until every step is passed or skipped', () => {
		const started = reachedGatedStep();
		expect(isTutorialComplete(tutorial, started)).toBe(false);
		expect(getProgress(started, tutorialId)?.status).toBe('in-progress');

		const passedQuiz = submitMiniQuizAnswers(
			contentCatalog,
			started,
			tutorialId,
			gatedStep.id,
			correctAnswers(),
			'2026-12-21T10:01:00.000Z'
		).data;
		expect(isTutorialComplete(tutorial, passedQuiz)).toBe(false);
		expect(getProgress(passedQuiz, tutorialId)?.status).toBe('in-progress');
	});

	it('is done once every step is passed, whether passed or skipped', () => {
		for (const useSkip of [false, true]) {
			const finished = completeThrough(useSkip);
			expect(isTutorialComplete(tutorial, finished)).toBe(true);
			expect(getProgress(finished, tutorialId)?.status).toBe('done');
			expect(getTutorialCurrentStep(tutorial, finished)).toEqual(
				tutorial.steps[tutorial.steps.length - 1]
			);
		}
	});
});

describe('mini-quiz isolation from quiz stats and review', () => {
	it('never increments attempts or successes and never creates or changes review items', () => {
		const quizRecord: ProgressRecord = {
			activityId: 'quiz-frequency-identify-1',
			status: 'in-progress',
			attempts: 4,
			successes: 2,
			lastPracticedAt: '2026-12-20T10:00:00.000Z',
			recentSessions: [{ at: '2026-12-20T10:00:00.000Z', score: 2, total: 4 }]
		};
		const reviewItem = {
			id: 'review-1',
			question: miniQuiz.questions[0],
			intervalIndex: 0,
			dueAt: '2026-12-22T10:00:00.000Z',
			lastResult: 'fail' as const
		};
		const started = reachedGatedStep();
		const base = {
			...started,
			progress: { ...started.progress, [quizRecord.activityId]: quizRecord },
			reviewItems: [reviewItem]
		};

		const failed = submitMiniQuizAnswers(
			contentCatalog,
			base,
			tutorialId,
			gatedStep.id,
			wrongAnswers(),
			'2026-12-21T10:01:00.000Z'
		).data;
		const passed = submitMiniQuizAnswers(
			contentCatalog,
			base,
			tutorialId,
			gatedStep.id,
			correctAnswers(),
			'2026-12-21T10:02:00.000Z'
		).data;
		const skipped = skipMiniQuiz(
			contentCatalog,
			base,
			tutorialId,
			gatedStep.id,
			'2026-12-21T10:03:00.000Z'
		);

		for (const data of [failed, passed, skipped]) {
			expect(data.progress[quizRecord.activityId]).toEqual(quizRecord);
			expect(data.reviewItems).toEqual([reviewItem]);
			expect(getProgress(data, tutorialId)).toMatchObject({
				attempts: 0,
				successes: 0,
				recentSessions: []
			});
		}
	});
});
