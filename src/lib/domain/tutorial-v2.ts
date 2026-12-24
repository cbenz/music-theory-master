import {
	getV2Topic,
	selectMiniQuizQuestions,
	type MixedActivity,
	type V2ContentCatalog,
	type V2Question,
	type V2Step,
	type V2Topic
} from './v2';
import { evaluateV2Answer } from './v2-quiz';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import type { TutorialProgressState, TutorialStepProgress, UserData } from './types';

export type V2ManipulationObservation = {
	playedNotes?: readonly string[];
	interactions?: readonly string[];
};

export type V2MiniQuizEvaluation = {
	passed: boolean;
	results: Record<string, boolean>;
};

export type V2CompleteStepOptions = V2ManipulationObservation & {
	answers?: Record<string, unknown>;
	at?: string;
};

function defaultTimestamp(at?: string): string {
	return at ?? new Date().toISOString();
}

export function getV2TutorialTopic(
	catalog: V2ContentCatalog,
	topicOrActivityId: string
): V2Topic | undefined {
	return (
		catalog.topics.find((topic) => topic.activity.id === topicOrActivityId) ??
		getV2Topic(catalog, topicOrActivityId)
	);
}

function requireTopic(catalog: V2ContentCatalog, topicOrActivityId: string): V2Topic {
	const topic = getV2TutorialTopic(catalog, topicOrActivityId);
	if (!topic) {
		throw new Error(`Unknown v2 tutorial: ${topicOrActivityId}`);
	}
	return topic;
}

function getStep(activity: MixedActivity, stepId: string): V2Step {
	const step = activity.tutorial.steps.find((candidate) => candidate.id === stepId);
	if (!step) {
		throw new Error(`Unknown tutorial step: ${stepId}`);
	}
	return step;
}

export function getV2TutorialProgress(
	data: UserData,
	topicId: string
): TutorialProgressState | undefined {
	return data.topicProgress[topicId]?.tutorial;
}

export function isV2TutorialStepComplete(state: TutorialStepProgress | undefined): boolean {
	return state?.passed === true || state?.skipped === true;
}

export function isV2TutorialComplete(topic: V2Topic, data: UserData): boolean {
	const progress = getV2TutorialProgress(data, topic.id);
	if (progress?.status === 'done') return true;
	const steps = progress?.steps ?? {};
	return topic.activity.tutorial.steps.every((step) => isV2TutorialStepComplete(steps[step.id]));
}

export function isV2TutorialStepUnlocked(topic: V2Topic, data: UserData, stepId: string): boolean {
	const steps = topic.activity.tutorial.steps;
	const index = steps.findIndex((step) => step.id === stepId);
	if (index === -1) return false;
	const progress = getV2TutorialProgress(data, topic.id);
	const stepStates = progress?.steps ?? {};
	return steps.slice(0, index).every((step) => isV2TutorialStepComplete(stepStates[step.id]));
}

export function getV2TutorialResumeStep(topic: V2Topic, data: UserData): V2Step | undefined {
	const progress = getV2TutorialProgress(data, topic.id);
	const steps = progress?.steps ?? {};
	return topic.activity.tutorial.steps.find((step) => !isV2TutorialStepComplete(steps[step.id]));
}

export type V2ManipulationGateRequirement =
	| { met: true }
	| { met: false; kind: 'missing-note'; noteId: string }
	| { met: false; kind: 'more-distinct-notes' }
	| { met: false; kind: 'more-interactions' };

/** Describes what a Step manipulation gate still requires. */
export function getV2ManipulationGateRequirement(
	step: V2Step,
	playedNotes: readonly string[] = [],
	interactions: readonly string[] = []
): V2ManipulationGateRequirement {
	const gate = step.manipulationGate;
	if (!gate) return { met: true };
	const distinct = new Set(playedNotes);
	const requiredNotes = gate.requiredNotes ?? [];
	const missing = requiredNotes.find((noteId) => !distinct.has(noteId));
	if (missing) return { met: false, kind: 'missing-note', noteId: missing };
	if (gate.minDistinctNotes !== undefined && distinct.size < gate.minDistinctNotes) {
		return { met: false, kind: 'more-distinct-notes' };
	}
	if (gate.minInteractions !== undefined) {
		const distinctInteractions = new Set(interactions);
		if (distinctInteractions.size < gate.minInteractions) {
			return { met: false, kind: 'more-interactions' };
		}
	}
	return { met: true };
}

export function isV2ManipulationGateMet(
	step: V2Step,
	playedNotes: readonly string[] = [],
	interactions: readonly string[] = []
): boolean {
	return getV2ManipulationGateRequirement(step, playedNotes, interactions).met;
}

export function isV2MiniQuizRevealed(
	step: V2Step,
	playedNotes: readonly string[] = [],
	state?: TutorialStepProgress,
	interactions: readonly string[] = []
): boolean {
	if (!step.miniQuiz) return false;
	if (isV2TutorialStepComplete(state)) return true;
	if (!step.manipulationGate) return true;
	return isV2ManipulationGateMet(step, playedNotes, interactions);
}

export function isV2AnswerCorrect(question: V2Question, answer: unknown): boolean {
	return evaluateV2Answer(question, answer).status === 'correct';
}

export function getV2MiniQuizQuestions(activity: MixedActivity, step: V2Step): V2Question[] {
	if (!step.miniQuiz) {
		throw new Error(`Tutorial step ${step.id} has no mini-quiz`);
	}
	return selectMiniQuizQuestions(activity.pool, step.miniQuiz);
}

export function evaluateV2MiniQuiz(
	activity: MixedActivity,
	step: V2Step,
	answers: Record<string, unknown>
): V2MiniQuizEvaluation {
	const questions = getV2MiniQuizQuestions(activity, step);
	const results: Record<string, boolean> = {};
	let passed = true;
	for (const question of questions) {
		const correct = isV2AnswerCorrect(question, answers[question.id]);
		results[question.id] = correct;
		if (!correct) passed = false;
	}
	return { passed, results };
}

function withTutorialProgress(
	data: UserData,
	topicId: string,
	tutorial: TutorialProgressState
): UserData {
	const next = clone(data);
	const existing = next.topicProgress[topicId];
	next.topicProgress[topicId] = {
		topicId,
		...(existing?.status !== undefined ? { status: existing.status } : {}),
		tutorial,
		quiz: existing?.quiz ?? emptyQuizState()
	};
	return next;
}

function advanceTutorial(
	topic: V2Topic,
	existing: TutorialProgressState | undefined,
	steps: Record<string, TutorialStepProgress>,
	stepId: string,
	at: string
): TutorialProgressState {
	const tutorialSteps = topic.activity.tutorial.steps;
	const allComplete = tutorialSteps.every((step) => isV2TutorialStepComplete(steps[step.id]));
	const status = existing?.status === 'done' || allComplete ? 'done' : 'in-progress';
	const index = tutorialSteps.findIndex((step) => step.id === stepId);
	const nextStep = tutorialSteps[index + 1] ?? tutorialSteps[index];
	return {
		...existing,
		status,
		currentStepId: nextStep?.id ?? stepId,
		steps,
		completedAtLeastOnce: existing?.completedAtLeastOnce === true || allComplete,
		...(allComplete
			? { completedAt: at }
			: existing?.completedAt
				? { completedAt: existing.completedAt }
				: {}),
		lastPracticedAt: at
	};
}

function cloneSteps(
	existing: TutorialProgressState | undefined
): Record<string, TutorialStepProgress> {
	const steps: Record<string, TutorialStepProgress> = {};
	for (const [stepId, state] of Object.entries(existing?.steps ?? {})) {
		steps[stepId] = { ...state };
	}
	return steps;
}

export function visitV2TutorialStep(
	catalog: V2ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	at?: string
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	const step = getStep(topic.activity, stepId);
	void step;
	const timestamp = defaultTimestamp(at);
	const existing = getV2TutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true };
	const tutorial: TutorialProgressState = {
		...existing,
		status: existing.status === 'done' ? 'done' : 'in-progress',
		currentStepId: stepId,
		steps,
		lastPracticedAt: timestamp
	};
	return withTutorialProgress(data, topic.id, tutorial);
}

function sourcePrerequisiteStepIds(topic: V2Topic, stepId: string): string[] {
	const steps = topic.activity.tutorial.steps;
	const index = steps.findIndex((step) => step.id === stepId);
	return index <= 0 ? [] : steps.slice(0, index).map((step) => step.id);
}

export type V2StepPrerequisite = {
	topicId: string;
	stepId: string;
};

function arePrerequisitesComplete(
	data: UserData,
	topicId: string,
	prerequisites: readonly (string | V2StepPrerequisite)[]
): boolean {
	return prerequisites.every((prerequisite) => {
		const ownerTopicId = typeof prerequisite === 'string' ? topicId : prerequisite.topicId;
		const stepId = typeof prerequisite === 'string' ? prerequisite : prerequisite.stepId;
		const steps = getV2TutorialProgress(data, ownerTopicId)?.steps ?? {};
		return isV2TutorialStepComplete(steps[stepId]);
	});
}

function completeStepUnchecked(
	activity: MixedActivity,
	topic: V2Topic,
	data: UserData,
	stepId: string,
	prerequisiteStepIds: readonly (string | V2StepPrerequisite)[],
	options: V2CompleteStepOptions
): UserData {
	const step = getStep(activity, stepId);
	if (!arePrerequisitesComplete(data, topic.id, prerequisiteStepIds)) {
		throw new Error(`Tutorial step ${stepId} is locked until the previous step is complete`);
	}
	if (!isV2ManipulationGateMet(step, options.playedNotes, options.interactions)) {
		throw new Error(`Tutorial step ${stepId} is locked until its manipulation is complete`);
	}
	if (step.miniQuiz) {
		const evaluation = evaluateV2MiniQuiz(activity, step, options.answers ?? {});
		if (!evaluation.passed) {
			throw new Error(`Tutorial step ${stepId} is locked until its mini-quiz is passed`);
		}
	}
	const timestamp = defaultTimestamp(options.at);
	const existing = getV2TutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true, passed: true, skipped: false };
	const tutorial = advanceTutorial(topic, existing, steps, stepId, timestamp);
	return withTutorialProgress(data, topic.id, tutorial);
}

function skipStepUnchecked(
	topic: V2Topic,
	data: UserData,
	stepId: string,
	prerequisiteStepIds: readonly (string | V2StepPrerequisite)[],
	at?: string
): UserData {
	getStep(topic.activity, stepId);
	if (!arePrerequisitesComplete(data, topic.id, prerequisiteStepIds)) {
		throw new Error(`Tutorial step ${stepId} is locked until the previous step is complete`);
	}
	const timestamp = defaultTimestamp(at);
	const existing = getV2TutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true, passed: false, skipped: true };
	const tutorial = advanceTutorial(topic, existing, steps, stepId, timestamp);
	return withTutorialProgress(data, topic.id, tutorial);
}

export function completeV2TutorialStep(
	catalog: V2ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	options: V2CompleteStepOptions = {}
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return completeStepUnchecked(
		topic.activity,
		topic,
		data,
		stepId,
		sourcePrerequisiteStepIds(topic, stepId),
		options
	);
}

/** Complete a step whose unlock order comes from another sequence (e.g. a virtual collection). */
export function completeV2TutorialStepWithPrerequisites(
	catalog: V2ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	prerequisiteStepIds: readonly (string | V2StepPrerequisite)[],
	options: V2CompleteStepOptions = {}
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return completeStepUnchecked(topic.activity, topic, data, stepId, prerequisiteStepIds, options);
}

export function skipV2TutorialStep(
	catalog: V2ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	at?: string
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return skipStepUnchecked(topic, data, stepId, sourcePrerequisiteStepIds(topic, stepId), at);
}

/** Skip a step whose unlock order comes from another sequence (e.g. a virtual collection). */
export function skipV2TutorialStepWithPrerequisites(
	catalog: V2ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	prerequisiteStepIds: readonly (string | V2StepPrerequisite)[],
	at?: string
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return skipStepUnchecked(topic, data, stepId, prerequisiteStepIds, at);
}
