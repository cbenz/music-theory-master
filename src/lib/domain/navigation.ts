import { deriveTopicCompletion } from './completion';
import { isVirtualRepresentationTopic } from './catalog';
import type { ContentCatalog, Section, Topic } from './catalog';
import { getRepresentationCollections } from './representation-collections';
import type { UserData } from './types';

export const REPRESENTATIONS_SECTION_ID = 'representations';

/** The virtual Representations Section that holds derived representation Topics. */
export function getRepresentationsSection(catalog: ContentCatalog): Section | undefined {
	if (getRepresentationCollections(catalog).length === 0) return undefined;
	return {
		id: REPRESENTATIONS_SECTION_ID,
		title: 'Representations',
		titleKey: 'section_representations'
	};
}

export function isRepresentationsSection(sectionId: string): boolean {
	return sectionId === REPRESENTATIONS_SECTION_ID;
}

/**
 * Topics in the order the Section tree displays them: Sections in array order,
 * child Sections before a Section's own Topics, each Topic list in array order.
 */
export function getTopicsInDisplayOrder(catalog: ContentCatalog): Topic[] {
	const ordered: Topic[] = [];
	const visitedSections = new Set<string>();
	const visitSection = (sectionId: string) => {
		if (visitedSections.has(sectionId)) return;
		visitedSections.add(sectionId);
		for (const child of catalog.sections) {
			if (child.parentId === sectionId) visitSection(child.id);
		}
		for (const topic of catalog.topics) {
			if (topic.parentId === sectionId) ordered.push(topic);
		}
	};
	for (const section of catalog.sections) {
		if (!section.parentId) visitSection(section.id);
	}
	return ordered;
}

/** First Topic in catalogue display order whose Tutorial is not completed. */
export function getNextTutorialTopic(catalog: ContentCatalog, data: UserData): Topic | undefined {
	return getTopicsInDisplayOrder(catalog).find(
		(topic) =>
			!isVirtualRepresentationTopic(catalog, topic) &&
			!deriveTopicCompletion(data, topic.id).tutorialDone
	);
}

function quizNeverAttempted(data: UserData, topicId: string): boolean {
	const quiz = data.topicProgress[topicId]?.quiz;
	if (!quiz) return true;
	return quiz.attempts === 0 && !quiz.completedAtLeastOnce && quiz.recentSessions.length === 0;
}

export type NewQuizTarget = { kind: 'topic'; topic: Topic } | { kind: 'review' };

/**
 * First Topic whose Tutorial is completed and whose Quiz has never been
 * attempted, falling back to Review when no Topic qualifies.
 */
export function getNewQuizTarget(catalog: ContentCatalog, data: UserData): NewQuizTarget {
	const topic = getTopicsInDisplayOrder(catalog).find((candidate) => {
		if (isVirtualRepresentationTopic(catalog, candidate)) return false;
		return (
			deriveTopicCompletion(data, candidate.id).tutorialDone &&
			quizNeverAttempted(data, candidate.id)
		);
	});
	return topic ? { kind: 'topic', topic } : { kind: 'review' };
}
