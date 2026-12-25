import {
	getV2Section,
	getV2SectionDescendantTopics,
	getV2Topic,
	type V2ContentCatalog,
	type V2Topic
} from './v2';
import type { ProgressStatus, UserData } from './types';

export type V2TopicCompletion = {
	status: ProgressStatus;
	tutorialDone: boolean;
	quizDone: boolean;
	done: boolean;
	canMarkDone: boolean;
	bestScore?: number;
};

export type V2SectionCompletion = {
	status: ProgressStatus;
	allTopicsDone: boolean;
	sectionQuizDone: boolean;
	done: boolean;
	doneTopics: number;
	totalTopics: number;
};

function tutorialCompleted(data: UserData, topicId: string): boolean {
	const tutorial = data.topicProgress[topicId]?.tutorial;
	return tutorial?.completedAtLeastOnce === true || tutorial?.status === 'done';
}

function quizCompleted(data: UserData, topicId: string): boolean {
	const quiz = data.topicProgress[topicId]?.quiz;
	return quiz?.completedAtLeastOnce === true || quiz?.status === 'done';
}

function topicHasStarted(data: UserData, topicId: string): boolean {
	const progress = data.topicProgress[topicId];
	if (!progress) return false;
	if (progress.tutorial.status !== 'not-started') return true;
	if (progress.tutorial.lastPracticedAt !== undefined) return true;
	if (Object.keys(progress.tutorial.steps).length > 0) return true;
	if (progress.quiz.status !== 'not-started') return true;
	if (progress.quiz.attempts > 0) return true;
	if (progress.quiz.recentSessions.length > 0) return true;
	return false;
}

/**
 * Derives a Topic's current status from its progress while keeping completion
 * history separate. A manual status override wins for the current status; the
 * `completedAtLeastOnce` flags remain the source of truth for done/canMarkDone.
 */
export function deriveV2TopicCompletion(data: UserData, topicId: string): V2TopicCompletion {
	const progress = data.topicProgress[topicId];
	const tutorialDone = tutorialCompleted(data, topicId);
	const quizDone = quizCompleted(data, topicId);
	const done = tutorialDone && quizDone;
	const manualStatus = progress?.status;
	const status: ProgressStatus =
		manualStatus ??
		(done ? 'done' : topicHasStarted(data, topicId) ? 'in-progress' : 'not-started');
	const bestScore = progress?.quiz.bestScore;
	return {
		status,
		tutorialDone,
		quizDone,
		done,
		canMarkDone: tutorialDone,
		...(bestScore !== undefined ? { bestScore } : {})
	};
}

export function deriveV2TopicStatus(data: UserData, topicId: string): ProgressStatus {
	return deriveV2TopicCompletion(data, topicId).status;
}

export function isV2TopicDone(data: UserData, topicId: string): boolean {
	return deriveV2TopicCompletion(data, topicId).done;
}

export function canMarkV2TopicDone(data: UserData, topicId: string): boolean {
	return tutorialCompleted(data, topicId);
}

function sectionQuizDone(catalog: V2ContentCatalog, data: UserData, sectionId: string): boolean {
	const quiz = getV2Section(catalog, sectionId)?.quiz;
	if (!quiz) return true;
	return data.sectionQuizProgress[quiz.id]?.status === 'done';
}

/**
 * A Section is done once every descendant Topic is done and, when it declares
 * a Section quiz, that quiz has been recorded as done. Explore visits never
 * block completion.
 */
export function deriveV2SectionCompletion(
	catalog: V2ContentCatalog,
	data: UserData,
	sectionId: string
): V2SectionCompletion {
	const section = getV2Section(catalog, sectionId);
	if (!section) {
		return {
			status: 'not-started',
			allTopicsDone: false,
			sectionQuizDone: false,
			done: false,
			doneTopics: 0,
			totalTopics: 0
		};
	}
	const topics = getV2SectionDescendantTopics(catalog, sectionId);
	const doneTopics = topics.filter((topic) => isV2TopicDone(data, topic.id)).length;
	const allTopicsDone = topics.length > 0 && doneTopics === topics.length;
	const quizDone = sectionQuizDone(catalog, data, sectionId);
	const done = allTopicsDone && quizDone;
	const anyStarted =
		topics.some((topic) => deriveV2TopicStatus(data, topic.id) !== 'not-started') ||
		(section.quiz !== undefined && data.sectionQuizProgress[section.quiz.id] !== undefined);
	const status: ProgressStatus = done
		? 'done'
		: anyStarted || doneTopics > 0
			? 'in-progress'
			: 'not-started';
	return {
		status,
		allTopicsDone,
		sectionQuizDone: quizDone,
		done,
		doneTopics,
		totalTopics: topics.length
	};
}

export function deriveV2SectionStatus(
	catalog: V2ContentCatalog,
	data: UserData,
	sectionId: string
): ProgressStatus {
	return deriveV2SectionCompletion(catalog, data, sectionId).status;
}

export function isV2SectionDone(
	catalog: V2ContentCatalog,
	data: UserData,
	sectionId: string
): boolean {
	return deriveV2SectionCompletion(catalog, data, sectionId).done;
}

/** All Topics in a Section subtree, depth-first in catalogue order. */
export function getV2SectionTutorialTopics(
	catalog: V2ContentCatalog,
	sectionId: string
): V2ContentCatalog['topics'] {
	const section = getV2Section(catalog, sectionId);
	if (!section) return [];
	const result: V2ContentCatalog['topics'] = [];
	const visitSection = (id: string, seen: Set<string>) => {
		if (seen.has(id)) return;
		seen.add(id);
		for (const topic of catalog.topics) {
			if (topic.parentId === id) result.push(topic);
		}
		for (const child of catalog.sections) {
			if (child.parentId === id) visitSection(child.id, seen);
		}
	};
	visitSection(section.id, new Set());
	return result;
}

/**
 * First Topic in a Section subtree whose Tutorial is not done yet, so
 * `Tutoriel de section` can run the branch while skipping done Tutorials.
 */
export function getNextV2SectionTutorial(
	catalog: V2ContentCatalog,
	data: UserData,
	sectionId: string
): V2ContentCatalog['topics'][number] | undefined {
	return getV2SectionTutorialTopics(catalog, sectionId).find(
		(topic) => !tutorialCompleted(data, topic.id)
	);
}

/**
 * Next Section tutorial after finishing a Topic tutorial: climbs to the root
 * Section and returns the first unfinished Tutorial in that branch.
 */
export function getNextV2SectionTutorialAfterTopic(
	catalog: V2ContentCatalog,
	data: UserData,
	topicId: string
): V2Topic | undefined {
	const topic = getV2Topic(catalog, topicId);
	if (!topic) return undefined;
	let sectionId = topic.parentId;
	const visited = new Set<string>();
	while (sectionId && !visited.has(sectionId)) {
		visited.add(sectionId);
		const section = getV2Section(catalog, sectionId);
		if (!section) return undefined;
		if (!section.parentId) {
			const next = getNextV2SectionTutorial(catalog, data, section.id);
			return next && next.id !== topic.id ? next : undefined;
		}
		sectionId = section.parentId;
	}
	return undefined;
}
