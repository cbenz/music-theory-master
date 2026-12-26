import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	evaluateMiniQuiz,
	getTopicProgress,
	getMiniQuizQuestions,
	getTutorialProgress,
	getTutorialResumeStep,
	getTutorialTopic,
	isAnswerCorrect,
	isManipulationGateMet,
	isMiniQuizRevealed,
	isTutorialComplete,
	isTutorialStepComplete,
	isTutorialStepUnlocked,
	selectMiniQuizQuestions,
	setTopicStatus,
	skipTutorialStep,
	completeTutorialStep,
	validateCatalog,
	visitTutorialStep,
	type UserData,
	type Topic
} from './index';

const topic = getTutorialTopic(contentCatalog, 'activity-note-names') as Topic;
if (!topic) throw new Error('expected the pilot tutorial topic');

const activity = topic.activity;
const [firstStep, secondStep] = activity.tutorial.steps;
if (!firstStep || !secondStep) throw new Error('expected two pilot tutorial steps');

const miniQuiz = firstStep.miniQuiz;
if (!miniQuiz) throw new Error('expected a mini-quiz on the first pilot step');

const T0 = '2026-12-21T10:00:00.000Z';
const T1 = '2026-12-21T10:01:00.000Z';
const T2 = '2026-12-21T10:02:00.000Z';

function correctAnswers(): Record<string, string> {
	const questions = getMiniQuizQuestions(activity, firstStep);
	return Object.fromEntries(
		questions.map((question) => [question.id, String(question.expectedAnswer.value)])
	);
}

function wrongAnswers(): Record<string, string> {
	const questions = getMiniQuizQuestions(activity, firstStep);
	return Object.fromEntries(questions.map((question) => [question.id, '__wrong__']));
}

function withFirstStepVisited(): UserData {
	return visitTutorialStep(contentCatalog, createDefaultUserData('en'), topic.id, firstStep.id, T0);
}

describe('pilot tutorial content', () => {
	it('is a valid catalog whose mini-quiz draws a strict subset of the Question pool', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		expect(topic.id).toBe('note-names');
		expect(activity.tutorial.steps.length).toBe(2);

		const selected = selectMiniQuizQuestions(activity.pool, miniQuiz).map(
			(question) => question.id
		);
		expect(selected).toEqual(miniQuiz.questionIds);
		expect(selected.length).toBeGreaterThan(0);
		expect(selected.length).toBeLessThan(activity.pool.questions.length);
		for (const questionId of selected) {
			expect(activity.pool.questions.some((question) => question.id === questionId)).toBe(true);
		}
	});

	it('declares a manipulable first step gated on playing C and two distinct notes', () => {
		expect(firstStep.blocks.some((block) => block.kind === 'note-playground')).toBe(true);
		expect(firstStep.manipulationGate).toEqual({
			requiredNotes: ['C4'],
			minDistinctNotes: 2
		});
		expect(firstStep.representations).toEqual(['keyboard', 'grid']);
	});
});

describe('tutorial manipulation gating', () => {
	it('unlocks the first step only and keeps the next step locked until the first is done', () => {
		const data = createDefaultUserData('en');
		expect(isTutorialStepUnlocked(topic, data, firstStep.id)).toBe(true);
		expect(isTutorialStepUnlocked(topic, data, secondStep.id)).toBe(false);

		const visited = withFirstStepVisited();
		expect(isTutorialStepUnlocked(topic, visited, secondStep.id)).toBe(false);
		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, secondStep.id, {
				playedNotes: ['C4', 'D4'],
				at: T1
			})
		).toThrow(/locked/i);
	});

	it('requires the required note and enough distinct notes before completing the step', () => {
		expect(isManipulationGateMet(firstStep, [])).toBe(false);
		expect(isManipulationGateMet(firstStep, ['D4'])).toBe(false);
		expect(isManipulationGateMet(firstStep, ['C4'])).toBe(false);
		expect(isManipulationGateMet(firstStep, ['C4', 'C4'])).toBe(false);
		expect(isManipulationGateMet(firstStep, ['C4', 'D4'])).toBe(true);

		const visited = withFirstStepVisited();
		const answers = correctAnswers();
		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
				playedNotes: ['C4'],
				answers,
				at: T1
			})
		).toThrow(/manipulation/i);

		const completed = completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers,
			at: T1
		});
		expect(
			isTutorialStepComplete(getTutorialProgress(completed, topic.id)?.steps[firstStep.id])
		).toBe(true);
		expect(isTutorialStepUnlocked(topic, completed, secondStep.id)).toBe(true);
		expect(getTutorialResumeStep(topic, completed)).toEqual(secondStep);
	});
});

describe('answer evaluation reuse', () => {
	it('treats note-set mini-quiz answers as unordered through evaluateAnswer', () => {
		const question = {
			...activity.pool.questions[0],
			id: 'note-set-check',
			expectedAnswer: { type: 'note-set', value: ['C4', 'E4', 'G4'] }
		};
		expect(isAnswerCorrect(question, ['G4', 'C4', 'E4'])).toBe(true);
		expect(isAnswerCorrect(question, ['C4', 'E4', 'A4'])).toBe(false);
	});
});

describe('tutorial mini-quiz checkpoint', () => {
	it('stays locked until manipulation, reveals in place and allows retry with immediate evaluation', () => {
		const visited = withFirstStepVisited();
		expect(isMiniQuizRevealed(firstStep, [])).toBe(false);
		expect(isMiniQuizRevealed(firstStep, ['C4'])).toBe(false);
		expect(isMiniQuizRevealed(firstStep, ['C4', 'D4'])).toBe(true);

		const wrong = evaluateMiniQuiz(activity, firstStep, wrongAnswers());
		expect(wrong.passed).toBe(false);
		expect(Object.values(wrong.results).every((result) => result === false)).toBe(true);

		const questions = getMiniQuizQuestions(activity, firstStep);
		const firstQuestion = questions[0];
		const expected = String(firstQuestion.expectedAnswer.value);
		expect(isAnswerCorrect(firstQuestion, expected)).toBe(true);
		expect(isAnswerCorrect(firstQuestion, '__wrong__')).toBe(false);

		const right = evaluateMiniQuiz(activity, firstStep, correctAnswers());
		expect(right.passed).toBe(true);
		expect(Object.values(right.results).every((result) => result === true)).toBe(true);

		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
				playedNotes: ['C4', 'D4'],
				answers: wrongAnswers(),
				at: T1
			})
		).toThrow(/mini-quiz/i);
	});

	it('keeps the mini-quiz locked with correctness when returning to a completed step', () => {
		const visited = withFirstStepVisited();
		const completed = completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		const state = getTutorialProgress(completed, topic.id)?.steps[firstStep.id];
		expect(isTutorialStepComplete(state)).toBe(true);
		expect(isMiniQuizRevealed(firstStep, [], state)).toBe(true);
	});

	it('does not touch quiz stats, spaced repetition or review items', () => {
		const base = withFirstStepVisited();
		const quizStats = base.topicProgress[topic.id]?.quiz;
		expect(quizStats).toBeDefined();
		const completed = completeTutorialStep(contentCatalog, base, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		expect(getTopicProgress(completed, topic.id)?.quiz).toEqual(quizStats);
		expect(completed.questionSrs).toEqual(base.questionSrs);
		expect(completed.reviewItems).toEqual(base.reviewItems);
	});
});

describe('tutorial skipping and completion history', () => {
	it('skips a gated step immediately, unlocking the next step', () => {
		const visited = withFirstStepVisited();
		const skipped = skipTutorialStep(contentCatalog, visited, topic.id, firstStep.id, T1);
		const state = getTutorialProgress(skipped, topic.id)?.steps[firstStep.id];
		expect(state).toMatchObject({ reached: true, skipped: true, passed: false });
		expect(isTutorialStepUnlocked(topic, skipped, secondStep.id)).toBe(true);
		expect(getTutorialResumeStep(topic, skipped)).toEqual(secondStep);
	});

	it('completes the tutorial after the last content step without an extra empty step', () => {
		let data = withFirstStepVisited();
		data = completeTutorialStep(contentCatalog, data, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		expect(isTutorialComplete(topic, data)).toBe(false);
		expect(getTutorialResumeStep(topic, data)).toEqual(secondStep);

		data = completeTutorialStep(contentCatalog, data, topic.id, secondStep.id, {
			playedNotes: ['E4'],
			at: T2
		});
		expect(isTutorialComplete(topic, data)).toBe(true);
		expect(getTutorialResumeStep(topic, data)).toBeUndefined();
		const progress = getTutorialProgress(data, topic.id);
		expect(progress).toMatchObject({
			status: 'done',
			completedAtLeastOnce: true,
			completedAt: T2,
			currentStepId: secondStep.id
		});
	});

	it('completes when the last step is skipped and keeps completion history after a status reset', () => {
		let data = withFirstStepVisited();
		data = skipTutorialStep(contentCatalog, data, topic.id, firstStep.id, T1);
		data = skipTutorialStep(contentCatalog, data, topic.id, secondStep.id, T2);
		expect(isTutorialComplete(topic, data)).toBe(true);
		expect(getTutorialProgress(data, topic.id)).toMatchObject({
			status: 'done',
			completedAtLeastOnce: true,
			completedAt: T2
		});

		const reset = setTopicStatus(data, topic.id, 'in-progress');
		expect(getTutorialProgress(reset, topic.id)?.status).toBe('in-progress');
		expect(getTutorialProgress(reset, topic.id)?.completedAtLeastOnce).toBe(true);
		expect(getTutorialProgress(reset, topic.id)?.completedAt).toBe(T2);
	});

	it('resumes from the first unfinished step after reload', () => {
		const visited = withFirstStepVisited();
		expect(getTutorialResumeStep(topic, visited)).toEqual(firstStep);
		const completed = completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		expect(getTutorialResumeStep(topic, completed)).toEqual(secondStep);
	});
});
