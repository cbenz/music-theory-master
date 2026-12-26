import {
	getSection,
	getSectionDescendantTopics,
	getTopic,
	type ContentCatalog,
	type Topic
} from './catalog';
import type { ProgressStatus, UserData } from './types';

export type TopicCompletion = {
	status: ProgressStatus;
	tutorialDone: boolean;
	quizDone: boolean;
	done: boolean;
	canMarkDone: boolean;
	bestScore?: number;
	bestScoreOn10?: number;
};

export type SectionCompletion = {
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
export function deriveTopicCompletion(data: UserData, topicId: string): TopicCompletion {
	const progress = data.topicProgress[topicId];
	const tutorialDone = tutorialCompleted(data, topicId);
	const quizDone = quizCompleted(data, topicId);
	const done = tutorialDone && quizDone;
	const manualStatus = progress?.status;
	const status: ProgressStatus =
		manualStatus ??
		(done ? 'done' : topicHasStarted(data, topicId) ? 'in-progress' : 'not-started');
	const bestScore = progress?.quiz.bestScore;
	const bestScoreOn10 = bestScore !== undefined ? Math.round(bestScore) / 10 : undefined;
	return {
		status,
		tutorialDone,
		quizDone,
		done,
		canMarkDone: tutorialDone,
		...(bestScore !== undefined ? { bestScore, bestScoreOn10 } : {})
	};
}

export function deriveTopicStatus(data: UserData, topicId: string): ProgressStatus {
	return deriveTopicCompletion(data, topicId).status;
}

export function isTopicDone(data: UserData, topicId: string): boolean {
	return deriveTopicCompletion(data, topicId).done;
}

export function canMarkTopicDone(data: UserData, topicId: string): boolean {
	return tutorialCompleted(data, topicId);
}

function sectionQuizDone(catalog: ContentCatalog, data: UserData, sectionId: string): boolean {
	const quiz = getSection(catalog, sectionId)?.quiz;
	if (!quiz) return true;
	return data.sectionQuizProgress[quiz.id]?.status === 'done';
}

/**
 * A Section is done once every descendant Topic is done and, when it declares
 * a Section quiz, that quiz has been recorded as done. Explore visits never
 * block completion.
 */
export function deriveSectionCompletion(
	catalog: ContentCatalog,
	data: UserData,
	sectionId: string
): SectionCompletion {
	const section = getSection(catalog, sectionId);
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
	const topics = getSectionDescendantTopics(catalog, sectionId);
	const doneTopics = topics.filter((topic) => isTopicDone(data, topic.id)).length;
	const allTopicsDone = topics.length > 0 && doneTopics === topics.length;
	const quizDone = sectionQuizDone(catalog, data, sectionId);
	const done = allTopicsDone && quizDone;
	const anyStarted =
		topics.some((topic) => deriveTopicStatus(data, topic.id) !== 'not-started') ||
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

export function deriveSectionStatus(
	catalog: ContentCatalog,
	data: UserData,
	sectionId: string
): ProgressStatus {
	return deriveSectionCompletion(catalog, data, sectionId).status;
}

export function isSectionDone(catalog: ContentCatalog, data: UserData, sectionId: string): boolean {
	return deriveSectionCompletion(catalog, data, sectionId).done;
}

/** All Topics in a Section subtree, depth-first in catalogue order. */
export function getSectionTutorialTopics(
	catalog: ContentCatalog,
	sectionId: string
): ContentCatalog['topics'] {
	const section = getSection(catalog, sectionId);
	if (!section) return [];
	const result: ContentCatalog['topics'] = [];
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
export function getNextSectionTutorial(
	catalog: ContentCatalog,
	data: UserData,
	sectionId: string
): ContentCatalog['topics'][number] | undefined {
	return getSectionTutorialTopics(catalog, sectionId).find(
		(topic) => !tutorialCompleted(data, topic.id)
	);
}

/**
 * Next Section tutorial after finishing a Topic tutorial: climbs to the root
 * Section and returns the first unfinished Tutorial in that branch.
 */
export function getNextSectionTutorialAfterTopic(
	catalog: ContentCatalog,
	data: UserData,
	topicId: string
): Topic | undefined {
	const topic = getTopic(catalog, topicId);
	if (!topic) return undefined;
	let sectionId = topic.parentId;
	const visited = new Set<string>();
	while (sectionId && !visited.has(sectionId)) {
		visited.add(sectionId);
		const section = getSection(catalog, sectionId);
		if (!section) return undefined;
		if (!section.parentId) {
			const next = getNextSectionTutorial(catalog, data, section.id);
			return next && next.id !== topic.id ? next : undefined;
		}
		sectionId = section.parentId;
	}
	return undefined;
}
