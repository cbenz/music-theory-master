import { normalizeRepresentation } from './representations';
import {
	completeV2TutorialStepWithPrerequisites,
	getV2TutorialProgress,
	isV2TutorialStepComplete,
	skipV2TutorialStepWithPrerequisites,
	visitV2TutorialStep
} from './tutorial-v2';
import {
	applyV2QuestionResults,
	orderV2QuestionsBySrs,
	toV2QuizResultInput,
	type V2QuizQuestionState,
	type V2QuizSession
} from './v2-quiz';
import type { CanonicalRepresentation, UserData } from './types';
import type { RepresentationLessonMode, V2ContentCatalog, V2Question, V2Step, V2Topic } from './v2';
import { getV2Topic } from './v2';

export type V2RepresentationCollectionLesson = {
	topicId: string;
	stepId: string;
	step: V2Step;
	mode: RepresentationLessonMode;
};

export type V2RepresentationCollection = {
	id: string;
	topicId: string;
	quizId: string;
	activityId: string;
	representation: CanonicalRepresentation;
	title: string;
	lessons: V2RepresentationCollectionLesson[];
	topicIds: string[];
};

export type V2RepresentationCollectionProgress = {
	status: 'not-started' | 'in-progress' | 'done';
	completedSteps: number;
	totalSteps: number;
	done: boolean;
	currentStepId?: string;
};

type CollectionDefinition = {
	representation: CanonicalRepresentation;
	id: string;
	quizId: string;
	title: string;
};

const COLLECTION_DEFINITIONS: readonly CollectionDefinition[] = [
	{
		representation: 'staff',
		id: 'virtual-sheet-music',
		quizId: 'quiz-virtual-sheet-music',
		title: 'Sheet music'
	},
	{
		representation: 'keyboard',
		id: 'virtual-keyboard',
		quizId: 'quiz-virtual-keyboard',
		title: 'Piano keyboard'
	},
	{
		representation: 'grid',
		id: 'virtual-note-grid',
		quizId: 'quiz-virtual-note-grid',
		title: 'Note grid'
	}
];

function isVirtualTopic(catalog: V2ContentCatalog, topic: V2Topic): boolean {
	if (topic.id.startsWith('virtual-')) return true;
	let parentId = topic.parentId;
	const seen = new Set<string>();
	while (parentId && !seen.has(parentId)) {
		seen.add(parentId);
		if (parentId === 'representations') return true;
		parentId = catalog.sections.find((section) => section.id === parentId)?.parentId;
	}
	return false;
}

function alternateLessons(
	entries: V2RepresentationCollectionLesson[]
): V2RepresentationCollectionLesson[] {
	const reads: V2RepresentationCollectionLesson[] = [];
	const others: V2RepresentationCollectionLesson[] = [];
	for (const entry of entries) {
		if (entry.mode === 'read') reads.push(entry);
		else others.push(entry);
	}
	const ordered: V2RepresentationCollectionLesson[] = [];
	let readIndex = 0;
	let otherIndex = 0;
	while (readIndex < reads.length || otherIndex < others.length) {
		if (readIndex < reads.length) ordered.push(reads[readIndex++]);
		if (otherIndex < others.length) ordered.push(others[otherIndex++]);
	}
	return ordered;
}

function lessonsForRepresentation(
	catalog: V2ContentCatalog,
	representation: CanonicalRepresentation
): V2RepresentationCollectionLesson[] {
	const seen = new Set<string>();
	const gathered: V2RepresentationCollectionLesson[] = [];
	for (const topic of catalog.topics) {
		if (isVirtualTopic(catalog, topic)) continue;
		for (const step of topic.activity.tutorial.steps) {
			for (const lesson of step.representationLessons ?? []) {
				if (normalizeRepresentation(lesson.representation) !== representation) continue;
				const key = `${topic.id}:${step.id}:${representation}`;
				if (seen.has(key)) continue;
				seen.add(key);
				gathered.push({
					topicId: topic.id,
					stepId: step.id,
					step,
					mode: lesson.mode ?? 'read'
				});
			}
		}
	}
	return alternateLessons(gathered);
}

function questionsForRepresentation(
	catalog: V2ContentCatalog,
	representation: CanonicalRepresentation,
	data: UserData,
	now: string
): V2Question[] {
	const seen = new Set<string>();
	const questions: V2Question[] = [];
	for (const topic of catalog.topics) {
		if (isVirtualTopic(catalog, topic)) continue;
		for (const question of topic.activity.pool.questions) {
			if (seen.has(question.id)) continue;
			const tagged = question.representations.some(
				(item) => normalizeRepresentation(item) === representation
			);
			if (!tagged) continue;
			seen.add(question.id);
			questions.push(question);
		}
	}
	return orderV2QuestionsBySrs(questions, data, now);
}

export function getV2RepresentationCollections(
	catalog: V2ContentCatalog
): V2RepresentationCollection[] {
	const collections: V2RepresentationCollection[] = [];
	for (const definition of COLLECTION_DEFINITIONS) {
		const lessons = lessonsForRepresentation(catalog, definition.representation);
		if (lessons.length === 0) continue;
		const topicIds: string[] = [];
		for (const lesson of lessons) {
			if (!topicIds.includes(lesson.topicId)) topicIds.push(lesson.topicId);
		}
		for (const topic of catalog.topics) {
			if (isVirtualTopic(catalog, topic)) continue;
			const tagged = topic.activity.pool.questions.some((question) =>
				question.representations.some(
					(item) => normalizeRepresentation(item) === definition.representation
				)
			);
			if (tagged && !topicIds.includes(topic.id)) topicIds.push(topic.id);
		}
		collections.push({
			id: definition.id,
			topicId: definition.id,
			quizId: definition.quizId,
			activityId: `activity-${definition.id}`,
			representation: definition.representation,
			title: definition.title,
			lessons,
			topicIds
		});
	}
	return collections;
}

export function getV2RepresentationCollection(
	catalog: V2ContentCatalog,
	collectionId: string
): V2RepresentationCollection | undefined {
	return getV2RepresentationCollections(catalog).find(
		(collection) => collection.id === collectionId || collection.topicId === collectionId
	);
}

export function getV2RepresentationCollectionByQuizId(
	catalog: V2ContentCatalog,
	quizId: string
): V2RepresentationCollection | undefined {
	return getV2RepresentationCollections(catalog).find((collection) => collection.quizId === quizId);
}

function isLessonComplete(data: UserData, lesson: V2RepresentationCollectionLesson): boolean {
	const step = getV2TutorialProgress(data, lesson.topicId)?.steps[lesson.stepId];
	return isV2TutorialStepComplete(step);
}

export function getV2RepresentationCollectionProgress(
	catalog: V2ContentCatalog,
	data: UserData,
	collectionId: string
): V2RepresentationCollectionProgress {
	const collection = getV2RepresentationCollection(catalog, collectionId);
	if (!collection) {
		return { status: 'not-started', completedSteps: 0, totalSteps: 0, done: false };
	}
	const completedSteps = collection.lessons.filter((lesson) =>
		isLessonComplete(data, lesson)
	).length;
	const totalSteps = collection.lessons.length;
	const done = totalSteps > 0 && completedSteps === totalSteps;
	const anyReached = collection.lessons.some(
		(lesson) => getV2TutorialProgress(data, lesson.topicId)?.steps[lesson.stepId]?.reached === true
	);
	const resume = collection.lessons.find((lesson) => !isLessonComplete(data, lesson));
	const status = done ? 'done' : completedSteps > 0 || anyReached ? 'in-progress' : 'not-started';
	return {
		status,
		completedSteps,
		totalSteps,
		done,
		...(resume ? { currentStepId: resume.stepId } : {})
	};
}

export function getV2RepresentationCollectionResumeStep(
	catalog: V2ContentCatalog,
	data: UserData,
	collectionId: string
): V2RepresentationCollectionLesson | undefined {
	const collection = getV2RepresentationCollection(catalog, collectionId);
	if (!collection) return undefined;
	return collection.lessons.find((lesson) => !isLessonComplete(data, lesson));
}

function requireCollectionLesson(
	catalog: V2ContentCatalog,
	collectionId: string,
	stepId: string
): {
	collection: V2RepresentationCollection;
	lesson: V2RepresentationCollectionLesson;
	index: number;
} {
	const collection = getV2RepresentationCollection(catalog, collectionId);
	if (!collection) throw new Error(`Unknown representation collection: ${collectionId}`);
	const index = collection.lessons.findIndex((lesson) => lesson.stepId === stepId);
	if (index === -1) {
		throw new Error(`Unknown representation collection step: ${stepId}`);
	}
	return { collection, lesson: collection.lessons[index], index };
}

export function visitV2RepresentationCollectionStep(
	catalog: V2ContentCatalog,
	data: UserData,
	collectionId: string,
	stepId: string,
	at?: string
): UserData {
	const { lesson } = requireCollectionLesson(catalog, collectionId, stepId);
	return visitV2TutorialStep(catalog, data, lesson.topicId, lesson.stepId, at);
}

export function completeV2RepresentationCollectionStep(
	catalog: V2ContentCatalog,
	data: UserData,
	collectionId: string,
	stepId: string,
	options: { playedNotes?: readonly string[]; answers?: Record<string, string>; at?: string } = {}
): UserData {
	const { collection, lesson, index } = requireCollectionLesson(catalog, collectionId, stepId);
	const prerequisites = collection.lessons.slice(0, index).map((item) => item.stepId);
	return completeV2TutorialStepWithPrerequisites(
		catalog,
		data,
		lesson.topicId,
		lesson.stepId,
		prerequisites,
		options
	);
}

export function skipV2RepresentationCollectionStep(
	catalog: V2ContentCatalog,
	data: UserData,
	collectionId: string,
	stepId: string,
	at?: string
): UserData {
	const { collection, lesson, index } = requireCollectionLesson(catalog, collectionId, stepId);
	const prerequisites = collection.lessons.slice(0, index).map((item) => item.stepId);
	return skipV2TutorialStepWithPrerequisites(
		catalog,
		data,
		lesson.topicId,
		lesson.stepId,
		prerequisites,
		at
	);
}

export function getV2RepresentationCollectionQuizQuestions(
	catalog: V2ContentCatalog,
	collectionId: string,
	data: UserData,
	now: string = new Date().toISOString()
): V2Question[] {
	const collection = getV2RepresentationCollection(catalog, collectionId);
	if (!collection) return [];
	return questionsForRepresentation(catalog, collection.representation, data, now);
}

function emptyQuestionState(questionId: string): V2QuizQuestionState {
	return {
		questionId,
		answer: undefined,
		evaluation: { status: 'unanswered', correct: null, parts: [] },
		hintUsed: false,
		attempts: 0,
		incorrectAttempts: 0
	};
}

export function createV2RepresentationCollectionQuizSession(
	catalog: V2ContentCatalog,
	collectionId: string,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
): V2QuizSession {
	const collection = getV2RepresentationCollection(catalog, collectionId);
	if (!collection) throw new Error(`Unknown representation collection: ${collectionId}`);
	const now = options.now ?? new Date().toISOString();
	const ordered = getV2RepresentationCollectionQuizQuestions(catalog, collectionId, data, now);
	const questions =
		options.count === undefined ? ordered : ordered.slice(0, Math.max(0, options.count));
	const states: Record<string, V2QuizQuestionState> = {};
	for (const question of questions) {
		states[question.id] = emptyQuestionState(question.id);
	}
	return {
		scope: 'collection',
		topicId: collection.topicId,
		activityId: collection.activityId,
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed: options.seed ?? 0,
		questions,
		currentIndex: 0,
		states,
		completed: questions.length === 0
	};
}

/** Records a collection quiz in the shared per-Question SRS only, with no per-Topic score or completion. */
export function recordV2RepresentationCollectionQuizSession(
	catalog: V2ContentCatalog,
	data: UserData,
	session: V2QuizSession,
	now?: string
): UserData {
	void catalog;
	if (session.scope !== 'collection') {
		throw new Error('Cannot record a non-collection session as a collection quiz');
	}
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	const at = now ?? new Date().toISOString();
	const result = toV2QuizResultInput(session);
	return applyV2QuestionResults(data, result.questionResults, at);
}

export function getV2RepresentationCollectionForTopic(
	catalog: V2ContentCatalog,
	collectionId: string
): V2RepresentationCollection | undefined {
	return getV2RepresentationCollection(catalog, collectionId);
}

export function getV2RepresentationCollectionSourceTopic(
	catalog: V2ContentCatalog,
	lesson: V2RepresentationCollectionLesson
): V2Topic | undefined {
	return getV2Topic(catalog, lesson.topicId);
}
