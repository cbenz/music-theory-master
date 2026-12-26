import { normalizeRepresentation } from './representations';
import {
	type CompleteStepOptions,
	completeTutorialStepWithPrerequisites,
	getTutorialProgress,
	isTutorialStepComplete,
	skipTutorialStepWithPrerequisites,
	visitTutorialStep
} from './tutorial';
import {
	applyQuestionResults,
	countAvailableQuestions,
	createEmptyQuizStates,
	drawQuizQuestions,
	orderQuestionsBySrs,
	toQuizResultInput,
	type QuizDifficultyOption,
	type QuizSession
} from './quiz';
import { clone } from './shared';
import type { CanonicalRepresentation, UserData } from './types';
import type { RepresentationLessonMode, ContentCatalog, Question, Step, Topic } from './catalog';
import { getTopic, isVirtualRepresentationTopic } from './catalog';

export type RepresentationCollectionLesson = {
	topicId: string;
	stepId: string;
	step: Step;
	mode: RepresentationLessonMode;
};

export type RepresentationCollection = {
	id: string;
	topicId: string;
	quizId: string;
	activityId: string;
	representation: CanonicalRepresentation;
	title?: string;
	titleKey: string;
	lessons: RepresentationCollectionLesson[];
	topicIds: string[];
};

export type RepresentationCollectionProgress = {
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
	titleKey: string;
};

const COLLECTION_DEFINITIONS: readonly CollectionDefinition[] = [
	{
		representation: 'staff',
		id: 'virtual-sheet-music',
		quizId: 'quiz-virtual-sheet-music',
		titleKey: 'collection_sheet_music'
	},
	{
		representation: 'keyboard',
		id: 'virtual-keyboard',
		quizId: 'quiz-virtual-keyboard',
		titleKey: 'collection_piano_keyboard'
	},
	{
		representation: 'piano-roll',
		id: 'virtual-piano-roll',
		quizId: 'quiz-virtual-piano-roll',
		titleKey: 'collection_piano_roll'
	}
];

function alternateLessons(
	entries: RepresentationCollectionLesson[]
): RepresentationCollectionLesson[] {
	const reads: RepresentationCollectionLesson[] = [];
	const others: RepresentationCollectionLesson[] = [];
	for (const entry of entries) {
		if (entry.mode === 'read') reads.push(entry);
		else others.push(entry);
	}
	const ordered: RepresentationCollectionLesson[] = [];
	let readIndex = 0;
	let otherIndex = 0;
	while (readIndex < reads.length || otherIndex < others.length) {
		if (readIndex < reads.length) ordered.push(reads[readIndex++]);
		if (otherIndex < others.length) ordered.push(others[otherIndex++]);
	}
	return ordered;
}

function lessonsForRepresentation(
	catalog: ContentCatalog,
	representation: CanonicalRepresentation
): RepresentationCollectionLesson[] {
	const seen = new Set<string>();
	const gathered: RepresentationCollectionLesson[] = [];
	for (const topic of catalog.topics) {
		if (isVirtualRepresentationTopic(catalog, topic)) continue;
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
	catalog: ContentCatalog,
	representation: CanonicalRepresentation,
	data: UserData,
	now: string
): Question[] {
	const seen = new Set<string>();
	const questions: Question[] = [];
	for (const topic of catalog.topics) {
		if (isVirtualRepresentationTopic(catalog, topic)) continue;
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
	return orderQuestionsBySrs(questions, data, now);
}

export function getRepresentationCollections(catalog: ContentCatalog): RepresentationCollection[] {
	const collections: RepresentationCollection[] = [];
	for (const definition of COLLECTION_DEFINITIONS) {
		const lessons = lessonsForRepresentation(catalog, definition.representation);
		if (lessons.length === 0) continue;
		const topicIds: string[] = [];
		for (const lesson of lessons) {
			if (!topicIds.includes(lesson.topicId)) topicIds.push(lesson.topicId);
		}
		for (const topic of catalog.topics) {
			if (isVirtualRepresentationTopic(catalog, topic)) continue;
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
			titleKey: definition.titleKey,
			lessons,
			topicIds
		});
	}
	return collections;
}

export function getRepresentationCollection(
	catalog: ContentCatalog,
	collectionId: string
): RepresentationCollection | undefined {
	return getRepresentationCollections(catalog).find(
		(collection) => collection.id === collectionId || collection.topicId === collectionId
	);
}

export function getRepresentationCollectionByQuizId(
	catalog: ContentCatalog,
	quizId: string
): RepresentationCollection | undefined {
	return getRepresentationCollections(catalog).find((collection) => collection.quizId === quizId);
}

function isLessonComplete(data: UserData, lesson: RepresentationCollectionLesson): boolean {
	const step = getTutorialProgress(data, lesson.topicId)?.steps[lesson.stepId];
	return isTutorialStepComplete(step);
}

export function getRepresentationCollectionProgress(
	catalog: ContentCatalog,
	data: UserData,
	collectionId: string
): RepresentationCollectionProgress {
	const collection = getRepresentationCollection(catalog, collectionId);
	if (!collection) {
		return { status: 'not-started', completedSteps: 0, totalSteps: 0, done: false };
	}
	const completedSteps = collection.lessons.filter((lesson) =>
		isLessonComplete(data, lesson)
	).length;
	const totalSteps = collection.lessons.length;
	const done = totalSteps > 0 && completedSteps === totalSteps;
	const anyReached = collection.lessons.some(
		(lesson) => getTutorialProgress(data, lesson.topicId)?.steps[lesson.stepId]?.reached === true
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

export function getRepresentationCollectionResumeStep(
	catalog: ContentCatalog,
	data: UserData,
	collectionId: string
): RepresentationCollectionLesson | undefined {
	const collection = getRepresentationCollection(catalog, collectionId);
	if (!collection) return undefined;
	return collection.lessons.find((lesson) => !isLessonComplete(data, lesson));
}

function requireCollectionLesson(
	catalog: ContentCatalog,
	collectionId: string,
	stepId: string
): {
	collection: RepresentationCollection;
	lesson: RepresentationCollectionLesson;
	index: number;
} {
	const collection = getRepresentationCollection(catalog, collectionId);
	if (!collection) throw new Error(`Unknown representation collection: ${collectionId}`);
	const index = collection.lessons.findIndex((lesson) => lesson.stepId === stepId);
	if (index === -1) {
		throw new Error(`Unknown representation collection step: ${stepId}`);
	}
	return { collection, lesson: collection.lessons[index], index };
}

export function visitRepresentationCollectionStep(
	catalog: ContentCatalog,
	data: UserData,
	collectionId: string,
	stepId: string,
	at?: string
): UserData {
	const { lesson } = requireCollectionLesson(catalog, collectionId, stepId);
	return visitTutorialStep(catalog, data, lesson.topicId, lesson.stepId, at);
}

export function completeRepresentationCollectionStep(
	catalog: ContentCatalog,
	data: UserData,
	collectionId: string,
	stepId: string,
	options: CompleteStepOptions = {}
): UserData {
	const { collection, lesson, index } = requireCollectionLesson(catalog, collectionId, stepId);
	// Collection lessons can come from different source Topics, so each prerequisite
	// must be checked against the Topic that owns that step.
	const prerequisites = collection.lessons.slice(0, index).map((item) => ({
		topicId: item.topicId,
		stepId: item.stepId
	}));
	return completeTutorialStepWithPrerequisites(
		catalog,
		data,
		lesson.topicId,
		lesson.stepId,
		prerequisites,
		options
	);
}

export function skipRepresentationCollectionStep(
	catalog: ContentCatalog,
	data: UserData,
	collectionId: string,
	stepId: string,
	at?: string
): UserData {
	const { collection, lesson, index } = requireCollectionLesson(catalog, collectionId, stepId);
	const prerequisites = collection.lessons.slice(0, index).map((item) => ({
		topicId: item.topicId,
		stepId: item.stepId
	}));
	return skipTutorialStepWithPrerequisites(
		catalog,
		data,
		lesson.topicId,
		lesson.stepId,
		prerequisites,
		at
	);
}

export function getRepresentationCollectionQuizQuestions(
	catalog: ContentCatalog,
	collectionId: string,
	data: UserData,
	now: string = new Date().toISOString()
): Question[] {
	const collection = getRepresentationCollection(catalog, collectionId);
	if (!collection) return [];
	return questionsForRepresentation(catalog, collection.representation, data, now);
}

export function createRepresentationCollectionQuizSession(
	catalog: ContentCatalog,
	collectionId: string,
	data: UserData,
	options: {
		seed?: number;
		count?: number;
		difficulty?: QuizDifficultyOption;
		now?: string;
	} = {}
): QuizSession {
	const collection = getRepresentationCollection(catalog, collectionId);
	if (!collection) throw new Error(`Unknown representation collection: ${collectionId}`);
	const now = options.now ?? new Date().toISOString();
	const difficulty = options.difficulty ?? 'all';
	const ordered = getRepresentationCollectionQuizQuestions(catalog, collectionId, data, now);
	const questions = drawQuizQuestions(ordered, {
		count: options.count ?? countAvailableQuestions(ordered, difficulty),
		difficulty,
		ordered: true
	});
	const states = createEmptyQuizStates(questions);
	return {
		scope: 'collection',
		topicId: collection.topicId,
		activityId: collection.activityId,
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed: options.seed ?? 0,
		questions,
		currentIndex: 0,
		states,
		completed: questions.length === 0,
		settings: { length: questions.length, difficulty }
	};
}

/** Records a collection quiz in the shared per-Question SRS only, with no per-Topic score or completion. */
export function recordRepresentationCollectionQuizSession(
	data: UserData,
	session: QuizSession,
	now?: string
): UserData {
	if (session.scope !== 'collection') {
		throw new Error('Cannot record a non-collection session as a collection quiz');
	}
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	const at = now ?? new Date().toISOString();
	const result = toQuizResultInput(session);
	return applyQuestionResults(clone(data), result.questionResults, at);
}

export function getRepresentationCollectionForTopic(
	catalog: ContentCatalog,
	collectionId: string
): RepresentationCollection | undefined {
	return getRepresentationCollection(catalog, collectionId);
}

export function getRepresentationCollectionSourceTopic(
	catalog: ContentCatalog,
	lesson: RepresentationCollectionLesson
): Topic | undefined {
	return getTopic(catalog, lesson.topicId);
}
