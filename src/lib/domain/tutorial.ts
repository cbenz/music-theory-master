import {
	getTopic,
	type ManipulationGate,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type Step,
	type Topic
} from './catalog';
import { spelledNoteFromId } from './intervals';
import { evaluateAnswer } from './quiz';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import type { TutorialProgressState, TutorialStepProgress, UserData } from './types';

export type ManipulationObservation = {
	playedNotes?: readonly string[];
	interactions?: readonly string[];
	/** Extra pitch classes explicitly observed, as semitone numbers or note ids. */
	pitchClasses?: readonly (string | number)[];
	/** Explicit result emitted by a paired block that compares two notes. */
	octaveMatch?: boolean;
	/** Signed movement in semitones from the block's reference note. */
	semitoneDistance?: number;
};

export type ManipulationObservationInput = ManipulationObservation | readonly string[] | undefined;

function normalizeObservation(
	input: ManipulationObservationInput = {},
	interactions: readonly string[] = []
): ManipulationObservation {
	if (Array.isArray(input)) {
		return { playedNotes: input, interactions };
	}
	if (input && typeof input === 'object') {
		const observation = input as ManipulationObservation;
		return {
			...observation,
			...(interactions.length > 0 && observation.interactions === undefined ? { interactions } : {})
		};
	}
	return { interactions };
}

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
	| { met: false; kind: 'more-pitch-classes' }
	| { met: false; kind: 'octave-match' }
	| { met: false; kind: 'more-distinct-notes'; count: number }
	| { met: false; kind: 'more-octaves' }
	| { met: false; kind: 'more-interactions' }
	| { met: false; kind: 'more-semitone-distance' };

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

function parsedNotes(observation: ManipulationObservation) {
	return (observation.playedNotes ?? [])
		.map((noteId) => spelledNoteFromId(noteId))
		.filter((note): note is NonNullable<typeof note> => note !== undefined);
}

function observedPitchClasses(observation: ManipulationObservation): Set<number> {
	const pitchClasses = new Set<number>();
	for (const note of parsedNotes(observation)) pitchClasses.add(note.pitchClass);
	for (const value of observation.pitchClasses ?? []) {
		if (typeof value === 'number' && Number.isInteger(value)) {
			pitchClasses.add(((value % 12) + 12) % 12);
		} else if (typeof value === 'string') {
			const note = spelledNoteFromId(value);
			if (note) pitchClasses.add(note.pitchClass);
		}
	}
	return pitchClasses;
}

function hasOctaveMatch(
	gate: NonNullable<ManipulationGate['octaveMatch']>,
	observation: ManipulationObservation
): boolean {
	if (gate === false) return true;
	if (observation.octaveMatch === true) return true;
	const notes = parsedNotes(observation);
	if (gate === true) {
		return notes.some((first, index) =>
			notes
				.slice(index + 1)
				.some(
					(second) =>
						first.pitchClass === second.pitchClass && Math.abs(first.midi - second.midi) === 12
				)
		);
	}
	const semitones = gate.semitones ?? 12;
	const reference = gate.referenceNoteId ? spelledNoteFromId(gate.referenceNoteId) : undefined;
	if (reference) {
		return notes.some(
			(note) => note.pitchClass === reference.pitchClass && note.midi - reference.midi === semitones
		);
	}
	return notes.some((first, index) =>
		notes
			.slice(index + 1)
			.some(
				(second) =>
					first.pitchClass === second.pitchClass && Math.abs(first.midi - second.midi) === semitones
			)
	);
}

/** Evaluates every declarative manipulation gate predicate on one normalized observation. */
export function evaluateManipulationGate(
	gate: ManipulationGate,
	observation: ManipulationObservation = {}
): boolean {
	return getManipulationGateRequirementForGate(gate, observation).met;
}

function getManipulationGateRequirementForGate(
	gate: ManipulationGate,
	rawObservation: ManipulationObservation
): ManipulationGateRequirement {
	const observation = normalizeObservation(rawObservation);
	const playedNotes = observation.playedNotes ?? [];
	const interactions = observation.interactions ?? [];
	const distinct = new Set(playedNotes);
	const requiredNotes = gate.requiredNotes ?? [];
	const missing = requiredNotes.find((noteId) => !distinct.has(noteId));
	if (missing) return { met: false, kind: 'missing-note', noteId: missing };
	if (gate.pitchClassCount !== undefined) {
		if (observedPitchClasses(observation).size < gate.pitchClassCount) {
			return { met: false, kind: 'more-pitch-classes' };
		}
	}
	if (gate.octaveMatch !== undefined && !hasOctaveMatch(gate.octaveMatch, observation)) {
		return { met: false, kind: 'octave-match' };
	}
	if (gate.minDistinctNotes !== undefined && distinct.size < gate.minDistinctNotes) {
		return { met: false, kind: 'more-distinct-notes', count: gate.minDistinctNotes };
	}
	// Octave labels, not a spanning interval: adjacent notes across an octave
	// boundary (B4 and C5) count as two octaves because their octave numbers differ.
	if (gate.minOctaves !== undefined) {
		const octaves = parsedNotes(observation).map((note) => note.octave);
		if (octaves.length === 0 || Math.max(...octaves) - Math.min(...octaves) + 1 < gate.minOctaves) {
			return { met: false, kind: 'more-octaves' };
		}
	}
	if (gate.minInteractions !== undefined) {
		const distinctInteractions = new Set(interactions);
		if (distinctInteractions.size < gate.minInteractions) {
			return { met: false, kind: 'more-interactions' };
		}
	}
	if (gate.minSemitoneDistance !== undefined) {
		const notes = parsedNotes(observation);
		const distance =
			observation.semitoneDistance !== undefined
				? Math.abs(observation.semitoneDistance)
				: notes.length > 0
					? Math.max(...notes.map((note) => note.midi)) -
						Math.min(...notes.map((note) => note.midi))
					: 0;
		if (distance < gate.minSemitoneDistance) {
			return { met: false, kind: 'more-semitone-distance' };
		}
	}
	return { met: true };
}

export function getManipulationGateRequirement(
	step: Step,
	observationOrNotes: ManipulationObservationInput = {},
	interactions: readonly string[] = []
): ManipulationGateRequirement {
	const gate = step.checkpoint?.action;
	if (!gate) return { met: true };
	return getManipulationGateRequirementForGate(
		gate,
		normalizeObservation(observationOrNotes, interactions)
	);
}

export function isManipulationGateMet(
	step: Step,
	observationOrNotes: ManipulationObservationInput = {},
	interactions: readonly string[] = []
): boolean {
	return getManipulationGateRequirement(step, observationOrNotes, interactions).met;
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

function nextTutorialState(
	topic: Topic,
	existing: TutorialProgressState | undefined,
	steps: Record<string, TutorialStepProgress>,
	currentStepId: string,
	at: string
): TutorialProgressState {
	const allReached = topic.activity.tutorial.steps.every((step) =>
		isTutorialStepReached(steps[step.id])
	);
	const status = existing?.status === 'done' || allReached ? 'done' : 'in-progress';
	return {
		...existing,
		status,
		currentStepId,
		steps,
		completedAtLeastOnce: existing?.completedAtLeastOnce === true || allReached,
		...(allReached
			? { completedAt: existing?.completedAt ?? at }
			: existing?.completedAt
				? { completedAt: existing.completedAt }
				: {}),
		lastPracticedAt: at
	};
}

function advanceTutorial(
	topic: Topic,
	existing: TutorialProgressState | undefined,
	steps: Record<string, TutorialStepProgress>,
	stepId: string,
	at: string
): TutorialProgressState {
	const tutorialSteps = topic.activity.tutorial.steps;
	const index = tutorialSteps.findIndex((step) => step.id === stepId);
	const nextStep = tutorialSteps[index + 1] ?? tutorialSteps[index];
	return nextTutorialState(topic, existing, steps, nextStep?.id ?? stepId, at);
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
	getStep(topic.activity, stepId);
	const timestamp = defaultTimestamp(at);
	const existing = getTutorialProgress(data, topic.id) ?? emptyTutorialState();
	const steps = cloneSteps(existing);
	steps[stepId] = { ...steps[stepId], reached: true };
	const tutorial = nextTutorialState(topic, existing, steps, stepId, timestamp);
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
		!isManipulationGateMet(step, {
			playedNotes: options.playedNotes,
			interactions: options.interactions,
			pitchClasses: options.pitchClasses,
			octaveMatch: options.octaveMatch,
			semitoneDistance: options.semitoneDistance
		})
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
