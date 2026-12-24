import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	createDefaultUserData,
	evaluateV2MiniQuiz,
	getTopicProgress,
	getV2MiniQuizQuestions,
	getV2TutorialProgress,
	getV2TutorialResumeStep,
	getV2TutorialTopic,
	isV2AnswerCorrect,
	isV2ManipulationGateMet,
	isV2MiniQuizRevealed,
	isV2TutorialComplete,
	isV2TutorialStepComplete,
	isV2TutorialStepUnlocked,
	selectMiniQuizQuestions,
	setTopicStatus,
	skipV2TutorialStep,
	completeV2TutorialStep,
	validateCatalogV2,
	visitV2TutorialStep,
	type UserData,
	type V2Topic
} from './index';

const topic = getV2TutorialTopic(contentCatalogV2, 'activity-note-names') as V2Topic;
if (!topic) throw new Error('expected the pilot v2 tutorial topic');

const activity = topic.activity;
const [firstStep, secondStep] = activity.tutorial.steps;
if (!firstStep || !secondStep) throw new Error('expected two pilot tutorial steps');

const miniQuiz = firstStep.miniQuiz;
if (!miniQuiz) throw new Error('expected a mini-quiz on the first pilot step');

const T0 = '2026-12-21T10:00:00.000Z';
const T1 = '2026-12-21T10:01:00.000Z';
const T2 = '2026-12-21T10:02:00.000Z';

function correctAnswers(): Record<string, string> {
	const questions = getV2MiniQuizQuestions(activity, firstStep);
	return Object.fromEntries(
		questions.map((question) => [question.id, String(question.expectedAnswer.value)])
	);
}

function wrongAnswers(): Record<string, string> {
	const questions = getV2MiniQuizQuestions(activity, firstStep);
	return Object.fromEntries(questions.map((question) => [question.id, '__wrong__']));
}

function withFirstStepVisited(): UserData {
	return visitV2TutorialStep(
		contentCatalogV2,
		createDefaultUserData('en'),
		topic.id,
		firstStep.id,
		T0
	);
}

describe('v2 pilot tutorial content', () => {
	it('is a valid v2 catalog whose mini-quiz draws a strict subset of the Question pool', () => {
		expect(validateCatalogV2(contentCatalogV2)).toEqual([]);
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

describe('v2 tutorial manipulation gating', () => {
	it('unlocks the first step only and keeps the next step locked until the first is done', () => {
		const data = createDefaultUserData('en');
		expect(isV2TutorialStepUnlocked(topic, data, firstStep.id)).toBe(true);
		expect(isV2TutorialStepUnlocked(topic, data, secondStep.id)).toBe(false);

		const visited = withFirstStepVisited();
		expect(isV2TutorialStepUnlocked(topic, visited, secondStep.id)).toBe(false);
		expect(() =>
			completeV2TutorialStep(contentCatalogV2, visited, topic.id, secondStep.id, {
				playedNotes: ['C4', 'D4'],
				at: T1
			})
		).toThrow(/locked/i);
	});

	it('requires the required note and enough distinct notes before completing the step', () => {
		expect(isV2ManipulationGateMet(firstStep, [])).toBe(false);
		expect(isV2ManipulationGateMet(firstStep, ['D4'])).toBe(false);
		expect(isV2ManipulationGateMet(firstStep, ['C4'])).toBe(false);
		expect(isV2ManipulationGateMet(firstStep, ['C4', 'C4'])).toBe(false);
		expect(isV2ManipulationGateMet(firstStep, ['C4', 'D4'])).toBe(true);

		const visited = withFirstStepVisited();
		const answers = correctAnswers();
		expect(() =>
			completeV2TutorialStep(contentCatalogV2, visited, topic.id, firstStep.id, {
				playedNotes: ['C4'],
				answers,
				at: T1
			})
		).toThrow(/manipulation/i);

		const completed = completeV2TutorialStep(contentCatalogV2, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers,
			at: T1
		});
		expect(
			isV2TutorialStepComplete(getV2TutorialProgress(completed, topic.id)?.steps[firstStep.id])
		).toBe(true);
		expect(isV2TutorialStepUnlocked(topic, completed, secondStep.id)).toBe(true);
		expect(getV2TutorialResumeStep(topic, completed)).toEqual(secondStep);
	});
});

describe('v2 answer evaluation reuse', () => {
	it('treats note-set mini-quiz answers as unordered through evaluateV2Answer', () => {
		const question = {
			...activity.pool.questions[0],
			id: 'note-set-check',
			expectedAnswer: { type: 'note-set', value: ['C4', 'E4', 'G4'] }
		};
		expect(isV2AnswerCorrect(question, ['G4', 'C4', 'E4'])).toBe(true);
		expect(isV2AnswerCorrect(question, ['C4', 'E4', 'A4'])).toBe(false);
	});
});

describe('v2 tutorial mini-quiz checkpoint', () => {
	it('stays locked until manipulation, reveals in place and allows retry with immediate evaluation', () => {
		const visited = withFirstStepVisited();
		expect(isV2MiniQuizRevealed(firstStep, [])).toBe(false);
		expect(isV2MiniQuizRevealed(firstStep, ['C4'])).toBe(false);
		expect(isV2MiniQuizRevealed(firstStep, ['C4', 'D4'])).toBe(true);

		const wrong = evaluateV2MiniQuiz(activity, firstStep, wrongAnswers());
		expect(wrong.passed).toBe(false);
		expect(Object.values(wrong.results).every((result) => result === false)).toBe(true);

		const questions = getV2MiniQuizQuestions(activity, firstStep);
		const firstQuestion = questions[0];
		const expected = String(firstQuestion.expectedAnswer.value);
		expect(isV2AnswerCorrect(firstQuestion, expected)).toBe(true);
		expect(isV2AnswerCorrect(firstQuestion, '__wrong__')).toBe(false);

		const right = evaluateV2MiniQuiz(activity, firstStep, correctAnswers());
		expect(right.passed).toBe(true);
		expect(Object.values(right.results).every((result) => result === true)).toBe(true);

		expect(() =>
			completeV2TutorialStep(contentCatalogV2, visited, topic.id, firstStep.id, {
				playedNotes: ['C4', 'D4'],
				answers: wrongAnswers(),
				at: T1
			})
		).toThrow(/mini-quiz/i);
	});

	it('keeps the mini-quiz locked with correctness when returning to a completed step', () => {
		const visited = withFirstStepVisited();
		const completed = completeV2TutorialStep(contentCatalogV2, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		const state = getV2TutorialProgress(completed, topic.id)?.steps[firstStep.id];
		expect(isV2TutorialStepComplete(state)).toBe(true);
		expect(isV2MiniQuizRevealed(firstStep, [], state)).toBe(true);
	});

	it('does not touch quiz stats, spaced repetition or review items', () => {
		const base = withFirstStepVisited();
		const quizStats = base.topicProgress[topic.id]?.quiz;
		expect(quizStats).toBeDefined();
		const completed = completeV2TutorialStep(contentCatalogV2, base, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		expect(getTopicProgress(completed, topic.id)?.quiz).toEqual(quizStats);
		expect(completed.questionSrs).toEqual(base.questionSrs);
		expect(completed.reviewItems).toEqual(base.reviewItems);
	});
});

describe('v2 tutorial skipping and completion history', () => {
	it('skips a gated step immediately, unlocking the next step', () => {
		const visited = withFirstStepVisited();
		const skipped = skipV2TutorialStep(contentCatalogV2, visited, topic.id, firstStep.id, T1);
		const state = getV2TutorialProgress(skipped, topic.id)?.steps[firstStep.id];
		expect(state).toMatchObject({ reached: true, skipped: true, passed: false });
		expect(isV2TutorialStepUnlocked(topic, skipped, secondStep.id)).toBe(true);
		expect(getV2TutorialResumeStep(topic, skipped)).toEqual(secondStep);
	});

	it('completes the tutorial after the last content step without an extra empty step', () => {
		let data = withFirstStepVisited();
		data = completeV2TutorialStep(contentCatalogV2, data, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		expect(isV2TutorialComplete(topic, data)).toBe(false);
		expect(getV2TutorialResumeStep(topic, data)).toEqual(secondStep);

		data = completeV2TutorialStep(contentCatalogV2, data, topic.id, secondStep.id, {
			playedNotes: ['E4'],
			at: T2
		});
		expect(isV2TutorialComplete(topic, data)).toBe(true);
		expect(getV2TutorialResumeStep(topic, data)).toBeUndefined();
		const progress = getV2TutorialProgress(data, topic.id);
		expect(progress).toMatchObject({
			status: 'done',
			completedAtLeastOnce: true,
			completedAt: T2,
			currentStepId: secondStep.id
		});
	});

	it('completes when the last step is skipped and keeps completion history after a status reset', () => {
		let data = withFirstStepVisited();
		data = skipV2TutorialStep(contentCatalogV2, data, topic.id, firstStep.id, T1);
		data = skipV2TutorialStep(contentCatalogV2, data, topic.id, secondStep.id, T2);
		expect(isV2TutorialComplete(topic, data)).toBe(true);
		expect(getV2TutorialProgress(data, topic.id)).toMatchObject({
			status: 'done',
			completedAtLeastOnce: true,
			completedAt: T2
		});

		const reset = setTopicStatus(data, topic.id, 'in-progress');
		expect(getV2TutorialProgress(reset, topic.id)?.status).toBe('in-progress');
		expect(getV2TutorialProgress(reset, topic.id)?.completedAtLeastOnce).toBe(true);
		expect(getV2TutorialProgress(reset, topic.id)?.completedAt).toBe(T2);
	});

	it('resumes from the first unfinished step after reload', () => {
		const visited = withFirstStepVisited();
		expect(getV2TutorialResumeStep(topic, visited)).toEqual(firstStep);
		const completed = completeV2TutorialStep(contentCatalogV2, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answers: correctAnswers(),
			at: T1
		});
		expect(getV2TutorialResumeStep(topic, completed)).toEqual(secondStep);
	});
});
