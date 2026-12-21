import { getChildTopics, getTopic, getTopicActivities } from './catalog';
import type {
	Activity,
	ActivityStatus,
	ContentCatalog,
	ProgressStatus,
	TopicProgress,
	UserData
} from './types';

function collectTopicActivities(
	catalog: ContentCatalog,
	topicId: string,
	seen: Set<string>,
	collected: Activity[]
): void {
	if (seen.has(topicId)) return;
	seen.add(topicId);
	collected.push(...getTopicActivities(catalog, topicId));
	for (const child of getChildTopics(catalog, topicId)) {
		collectTopicActivities(catalog, child.id, seen, collected);
	}
}

/**
 * Returns every Activity attached to a Topic or one of its descendant Topics,
 * in depth-first order (topic first, then children).
 */
export function getTopicScopeActivities(catalog: ContentCatalog, topicId: string): Activity[] {
	const collected: Activity[] = [];
	collectTopicActivities(catalog, topicId, new Set(), collected);
	return collected;
}

/**
 * Derived fog-of-war status for an Activity.
 *
 * Tutorials and Quizzes follow their stored Progress status. Explore activities
 * are unscored and can only be visited or not started, never done.
 */
export function deriveActivityStatus(activity: Activity, data: UserData): ActivityStatus {
	const record = data.progress[activity.id];
	if (activity.kind === 'explore') {
		return record?.visited === true ? 'visited' : 'not-started';
	}
	return record?.status ?? 'not-started';
}

/**
 * Derived Progress for a Topic over its whole subtree.
 *
 * Only Tutorials and Quizzes create completion obligations; Explore activities
 * are never counted and never block completion. A Topic with no Tutorials or
 * Quizzes in its scope has no scoring obligations and is therefore done,
 * whether its Explore activities have been visited or not.
 */
export function deriveTopicProgress(
	catalog: ContentCatalog,
	data: UserData,
	topicId: string
): TopicProgress {
	if (!getTopic(catalog, topicId)) {
		return { status: 'not-started', completed: 0, total: 0 };
	}
	const scored = getTopicScopeActivities(catalog, topicId).filter(
		(activity) => activity.kind !== 'explore'
	);
	if (scored.length === 0) {
		return { status: 'done', completed: 0, total: 0 };
	}
	const completed = scored.filter(
		(activity) => deriveActivityStatus(activity, data) === 'done'
	).length;
	if (completed === scored.length) {
		return { status: 'done', completed, total: scored.length };
	}
	const started = scored.some((activity) => deriveActivityStatus(activity, data) !== 'not-started');
	return { status: started ? 'in-progress' : 'not-started', completed, total: scored.length };
}

export function deriveTopicStatus(
	catalog: ContentCatalog,
	data: UserData,
	topicId: string
): ProgressStatus {
	return deriveTopicProgress(catalog, data, topicId).status;
}

export function isTopicDone(catalog: ContentCatalog, data: UserData, topicId: string): boolean {
	return deriveTopicStatus(catalog, data, topicId) === 'done';
}
