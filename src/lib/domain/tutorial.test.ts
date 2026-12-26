import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	evaluateStepCheckpoint,
	getTopicProgress,
	getStepCheckpointQuestion,
	getTutorialProgress,
	getTutorialResumeStep,
	getTutorialTopic,
	isAnswerCorrect,
	isManipulationGateMet,
	isStepCheckpointRevealed,
	isTutorialComplete,
	isTutorialStepComplete,
	isTutorialStepUnlocked,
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

const checkpointQuestionOrUndefined = getStepCheckpointQuestion(firstStep);
if (!checkpointQuestionOrUndefined) {
	throw new Error('expected an authored checkpoint question on the first pilot step');
}
const checkpointQuestion = checkpointQuestionOrUndefined;

const T0 = '2026-12-21T10:00:00.000Z';
const T1 = '2026-12-21T10:01:00.000Z';
const T2 = '2026-12-21T10:02:00.000Z';

function correctAnswer(): unknown {
	return checkpointQuestion.expectedAnswer.value;
}

function wrongAnswer(): unknown {
	return '__wrong__';
}

function withFirstStepVisited(): UserData {
	return visitTutorialStep(contentCatalog, createDefaultUserData('en'), topic.id, firstStep.id, T0);
}

describe('pilot tutorial content', () => {
	it('is a valid catalog whose Step checkpoint Question is authored and not drawn from the pool', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		expect(topic.id).toBe('note-names');
		expect(activity.tutorial.steps.length).toBe(2);

		expect(checkpointQuestion).toBeDefined();
		expect(activity.pool.questions.some((question) => question.id === checkpointQuestion.id)).toBe(
			false
		);
		expect(checkpointQuestion.topicId).toBe(topic.id);
	});

	it('declares a manipulable first step gated on playing C and two distinct notes', () => {
		expect(firstStep.blocks.some((block) => block.kind === 'note-playground')).toBe(true);
		expect(firstStep.checkpoint?.action).toEqual({
			requiredNotes: ['C4'],
			minDistinctNotes: 2
		});
		expect(firstStep.representations).toEqual(['keyboard', 'piano-roll']);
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
		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
				playedNotes: ['C4'],
				answer: correctAnswer(),
				at: T1
			})
		).toThrow(/manipulation/i);

		const completed = completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answer: correctAnswer(),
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
	it('treats note-set answers as unordered through evaluateAnswer', () => {
		const question = {
			...checkpointQuestion,
			id: 'note-set-check',
			expectedAnswer: { type: 'note-set', value: ['C4', 'E4', 'G4'] }
		};
		expect(isAnswerCorrect(question, ['G4', 'C4', 'E4'])).toBe(true);
		expect(isAnswerCorrect(question, ['C4', 'E4', 'A4'])).toBe(false);
	});
});

describe('tutorial checkpoint question', () => {
	it('stays locked until manipulation, reveals in place and evaluates the single authored Question', () => {
		const visited = withFirstStepVisited();
		expect(isStepCheckpointRevealed(firstStep, [])).toBe(false);
		expect(isStepCheckpointRevealed(firstStep, ['C4'])).toBe(false);
		expect(isStepCheckpointRevealed(firstStep, ['C4', 'D4'])).toBe(true);

		const wrong = evaluateStepCheckpoint(firstStep, wrongAnswer());
		expect(wrong).toEqual({ passed: false, result: false });

		const right = evaluateStepCheckpoint(firstStep, correctAnswer());
		expect(right).toEqual({ passed: true, result: true });

		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
				playedNotes: ['C4', 'D4'],
				answer: wrongAnswer(),
				at: T1
			})
		).toThrow(/checkpoint/i);
	});

	it('keeps the checkpoint locked with its selected answer when returning to a completed step', () => {
		const visited = withFirstStepVisited();
		const completed = completeTutorialStep(contentCatalog, visited, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answer: correctAnswer(),
			at: T1
		});
		const state = getTutorialProgress(completed, topic.id)?.steps[firstStep.id];
		expect(state?.passed).toBe(true);
		expect(isStepCheckpointRevealed(firstStep, [], state)).toBe(true);
	});

	it('does not touch quiz stats, spaced repetition or review items', () => {
		const base = withFirstStepVisited();
		const quizStats = base.topicProgress[topic.id]?.quiz;
		expect(quizStats).toBeDefined();
		const completed = completeTutorialStep(contentCatalog, base, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answer: correctAnswer(),
			at: T1
		});
		expect(getTopicProgress(completed, topic.id)?.quiz).toEqual(quizStats);
		expect(completed.questionSrs).toEqual(base.questionSrs);
		expect(completed.reviewItems).toEqual(base.reviewItems);
		expect(completed.questionSrs).toEqual({});
	});
});

describe('tutorial skipping, revisit and completion history', () => {
	it('skips a gated step immediately, unlocking the next step and keeping it skipped on revisit', () => {
		const visited = withFirstStepVisited();
		const skipped = skipTutorialStep(contentCatalog, visited, topic.id, firstStep.id, T1);
		const state = getTutorialProgress(skipped, topic.id)?.steps[firstStep.id];
		expect(state).toMatchObject({ reached: true, skipped: true, passed: false });
		expect(isTutorialStepUnlocked(topic, skipped, secondStep.id)).toBe(true);
		expect(getTutorialResumeStep(topic, skipped)).toEqual(secondStep);

		const revisited = visitTutorialStep(contentCatalog, skipped, topic.id, firstStep.id, T2);
		expect(getTutorialProgress(revisited, topic.id)?.steps[firstStep.id]).toMatchObject({
			reached: true,
			skipped: true,
			passed: false
		});
	});

	it('completes the tutorial after the last content step without an extra empty step', () => {
		let data = withFirstStepVisited();
		data = completeTutorialStep(contentCatalog, data, topic.id, firstStep.id, {
			playedNotes: ['C4', 'D4'],
			answer: correctAnswer(),
			at: T1
		});
		expect(isTutorialComplete(topic, data)).toBe(false);
		expect(getTutorialResumeStep(topic, data)).toEqual(secondStep);

		data = visitTutorialStep(contentCatalog, data, topic.id, secondStep.id, T2);
		expect(isTutorialComplete(topic, data)).toBe(true);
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
			answer: correctAnswer(),
			at: T1
		});
		expect(getTutorialResumeStep(topic, completed)).toEqual(secondStep);
	});
});
