import {
	getTopic,
	type ManipulationGate,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type Step,
	type Topic
} from './catalog';
import { evaluateAnswer } from './quiz';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import type { TutorialProgressState, TutorialStepProgress, UserData } from './types';

export type ManipulationObservation = {
	playedNotes?: readonly string[];
	interactions?: readonly string[];
};

export type StepCheckpointEvaluation = {
	passed: boolean;
	result?: boolean;
};

export type CompleteStepOptions = ManipulationObservation & {
	/** Answer to the Step's optional authored checkpoint Question. */
	answer?: unknown;
	at?: string;
};

function defaultTimestamp(at?: string): string {
	return at ?? new Date().toISOString();
}

export function getTutorialTopic(
	catalog: ContentCatalog,
	topicOrActivityId: string
): Topic | undefined {
	return (
		catalog.topics.find((topic) => topic.activity.id === topicOrActivityId) ??
		getTopic(catalog, topicOrActivityId)
	);
}

function requireTopic(catalog: ContentCatalog, topicOrActivityId: string): Topic {
	const topic = getTutorialTopic(catalog, topicOrActivityId);
	if (!topic) {
		throw new Error(`Unknown tutorial: ${topicOrActivityId}`);
	}
	return topic;
}

function getStep(activity: MixedActivity, stepId: string): Step {
	const step = activity.tutorial.steps.find((candidate) => candidate.id === stepId);
	if (!step) {
		throw new Error(`Unknown tutorial step: ${stepId}`);
	}
	return step;
}

export function getTutorialProgress(
	data: UserData,
	topicId: string
): TutorialProgressState | undefined {
	return data.topicProgress[topicId]?.tutorial;
}

export function isTutorialStepComplete(state: TutorialStepProgress | undefined): boolean {
	return state?.passed === true || state?.skipped === true;
}

export function isTutorialComplete(topic: Topic, data: UserData): boolean {
	const progress = getTutorialProgress(data, topic.id);
	if (progress?.status === 'done') return true;
	const steps = progress?.steps ?? {};
	return topic.activity.tutorial.steps.every((step) => isTutorialStepReached(steps[step.id]));
}

export function isTutorialStepUnlocked(topic: Topic, data: UserData, stepId: string): boolean {
	const steps = topic.activity.tutorial.steps;
	const index = steps.findIndex((step) => step.id === stepId);
	if (index === -1) return false;
	const progress = getTutorialProgress(data, topic.id);
	const stepStates = progress?.steps ?? {};
	return steps.slice(0, index).every((step) => isTutorialStepComplete(stepStates[step.id]));
}

export function getTutorialResumeStep(topic: Topic, data: UserData): Step | undefined {
	const progress = getTutorialProgress(data, topic.id);
	const steps = progress?.steps ?? {};
	return topic.activity.tutorial.steps.find((step) => !isTutorialStepComplete(steps[step.id]));
}

export type ManipulationGateRequirement =
	| { met: true }
	| { met: false; kind: 'missing-note'; noteId: string }
	| { met: false; kind: 'more-distinct-notes' }
	| { met: false; kind: 'more-interactions' };

/** Describes what a Step manipulation gate still requires. */
export function getStepCheckpointQuestion(step: Step): Question | undefined {
	return step.checkpoint?.question;
}

export function getStepCheckpointAction(step: Step): ManipulationGate | undefined {
	return step.checkpoint?.action;
}

export function isStepGated(step: Step): boolean {
	return step.checkpoint?.action !== undefined || step.checkpoint?.question !== undefined;
}

export function getManipulationGateRequirement(
	step: Step,
	playedNotes: readonly string[] = [],
	interactions: readonly string[] = []
): ManipulationGateRequirement {
	const gate = step.checkpoint?.action;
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

export function isManipulationGateMet(
	step: Step,
	playedNotes: readonly string[] = [],
	interactions: readonly string[] = []
): boolean {
	return getManipulationGateRequirement(step, playedNotes, interactions).met;
}

export function isStepCheckpointRevealed(
	step: Step,
	playedNotes: readonly string[] = [],
	state?: TutorialStepProgress,
	interactions: readonly string[] = []
): boolean {
	const question = step.checkpoint?.question;
	if (!question) return false;
	if (isTutorialStepComplete(state)) return true;
	if (!step.checkpoint?.action) return true;
	return isManipulationGateMet(step, playedNotes, interactions);
}

export function isAnswerCorrect(question: Question, answer: unknown): boolean {
	return evaluateAnswer(question, answer).status === 'correct';
}

export function evaluateStepCheckpoint(step: Step, answer: unknown): StepCheckpointEvaluation {
	const question = step.checkpoint?.question;
	if (!question) return { passed: true };
	const correct = isAnswerCorrect(question, answer);
	return { passed: correct, result: correct };
}

export function isTutorialStepReached(state: TutorialStepProgress | undefined): boolean {
	return state?.reached === true || isTutorialStepComplete(state);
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
	topic: Topic,
	existing: TutorialProgressState | undefined,
	steps: Record<string, TutorialStepProgress>,
	stepId: string,
	at: string
): TutorialProgressState {
	const tutorialSteps = topic.activity.tutorial.steps;
	const allComplete = tutorialSteps.every((step) => isTutorialStepReached(steps[step.id]));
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

export function visitTutorialStep(
	catalog: ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	at?: string
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	const step = getStep(topic.activity, stepId);
	void step;
	const timestamp = defaultTimestamp(at);
	const existing = getTutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true };
	const allReached = topic.activity.tutorial.steps.every((candidate) =>
		isTutorialStepReached(steps[candidate.id])
	);
	const tutorial: TutorialProgressState = {
		...existing,
		status: existing.status === 'done' || allReached ? 'done' : 'in-progress',
		currentStepId: stepId,
		steps,
		completedAtLeastOnce: existing.completedAtLeastOnce === true || allReached,
		...(allReached
			? { completedAt: existing.completedAt ?? timestamp }
			: existing.completedAt
				? { completedAt: existing.completedAt }
				: {}),
		lastPracticedAt: timestamp
	};
	return withTutorialProgress(data, topic.id, tutorial);
}

function sourcePrerequisiteStepIds(topic: Topic, stepId: string): string[] {
	const steps = topic.activity.tutorial.steps;
	const index = steps.findIndex((step) => step.id === stepId);
	return index <= 0 ? [] : steps.slice(0, index).map((step) => step.id);
}

export type StepPrerequisite = {
	topicId: string;
	stepId: string;
};

function arePrerequisitesComplete(
	data: UserData,
	topicId: string,
	prerequisites: readonly (string | StepPrerequisite)[]
): boolean {
	return prerequisites.every((prerequisite) => {
		const ownerTopicId = typeof prerequisite === 'string' ? topicId : prerequisite.topicId;
		const stepId = typeof prerequisite === 'string' ? prerequisite : prerequisite.stepId;
		const steps = getTutorialProgress(data, ownerTopicId)?.steps ?? {};
		return isTutorialStepComplete(steps[stepId]);
	});
}

function completeStepUnchecked(
	activity: MixedActivity,
	topic: Topic,
	data: UserData,
	stepId: string,
	prerequisiteStepIds: readonly (string | StepPrerequisite)[],
	options: CompleteStepOptions
): UserData {
	const step = getStep(activity, stepId);
	if (!arePrerequisitesComplete(data, topic.id, prerequisiteStepIds)) {
		throw new Error(`Tutorial step ${stepId} is locked until the previous step is complete`);
	}
	if (
		step.checkpoint?.action &&
		!isManipulationGateMet(step, options.playedNotes, options.interactions)
	) {
		throw new Error(`Tutorial step ${stepId} is locked until its manipulation is complete`);
	}
	if (step.checkpoint?.question) {
		const evaluation = evaluateStepCheckpoint(step, options.answer);
		if (!evaluation.passed) {
			throw new Error(
				`Tutorial step ${stepId} is locked until its checkpoint question is answered correctly`
			);
		}
	}
	const timestamp = defaultTimestamp(options.at);
	const existing = getTutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true, passed: true, skipped: false };
	const tutorial = advanceTutorial(topic, existing, steps, stepId, timestamp);
	return withTutorialProgress(data, topic.id, tutorial);
}

function skipStepUnchecked(
	topic: Topic,
	data: UserData,
	stepId: string,
	prerequisiteStepIds: readonly (string | StepPrerequisite)[],
	at?: string
): UserData {
	getStep(topic.activity, stepId);
	if (!arePrerequisitesComplete(data, topic.id, prerequisiteStepIds)) {
		throw new Error(`Tutorial step ${stepId} is locked until the previous step is complete`);
	}
	const timestamp = defaultTimestamp(at);
	const existing = getTutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true, passed: false, skipped: true };
	const tutorial = advanceTutorial(topic, existing, steps, stepId, timestamp);
	return withTutorialProgress(data, topic.id, tutorial);
}

export function completeTutorialStep(
	catalog: ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	options: CompleteStepOptions = {}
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
export function completeTutorialStepWithPrerequisites(
	catalog: ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	prerequisiteStepIds: readonly (string | StepPrerequisite)[],
	options: CompleteStepOptions = {}
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return completeStepUnchecked(topic.activity, topic, data, stepId, prerequisiteStepIds, options);
}

export function skipTutorialStep(
	catalog: ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	at?: string
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return skipStepUnchecked(topic, data, stepId, sourcePrerequisiteStepIds(topic, stepId), at);
}

/** Skip a step whose unlock order comes from another sequence (e.g. a virtual collection). */
export function skipTutorialStepWithPrerequisites(
	catalog: ContentCatalog,
	data: UserData,
	topicOrActivityId: string,
	stepId: string,
	prerequisiteStepIds: readonly (string | StepPrerequisite)[],
	at?: string
): UserData {
	const topic = requireTopic(catalog, topicOrActivityId);
	return skipStepUnchecked(topic, data, stepId, prerequisiteStepIds, at);
}
