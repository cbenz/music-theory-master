import { deriveActivityStatus, getTopicScopeActivities } from './progress';
import type { Activity, ContentCatalog, Representation, UserData } from './types';

export const NOTE_READING_TOPIC_ID = 'note-names';
export const NOTE_READING_TUTORIAL_ID = 'tutorial-note-names';

export function getNoteReadingActivities(catalog: ContentCatalog): Activity[] {
	const activities = getTopicScopeActivities(catalog, NOTE_READING_TOPIC_ID);
	return activities.filter(
		(activity) =>
			activity.id === NOTE_READING_TUTORIAL_ID ||
			(activity.kind === 'quiz' && activity.recap !== true)
	);
}

/**
 * True once the note-reading tutorial and every note-reading quiz under the
 * notes topic have been completed at least once.
 */
export function isNoteReadingComplete(catalog: ContentCatalog, data: UserData): boolean {
	const activities = getNoteReadingActivities(catalog);
	return (
		activities.length > 0 &&
		activities.every((activity) => deriveActivityStatus(activity, data) === 'done')
	);
}

/**
 * True for the note-reading tutorial and any quiz in the note-reading topic,
 * including its recap quiz. The notation nudge must never self-link there.
 */
export function isNoteReadingActivity(catalog: ContentCatalog, activityId: string): boolean {
	return getTopicScopeActivities(catalog, NOTE_READING_TOPIC_ID).some(
		(activity) => activity.id === activityId
	);
}

/**
 * The notation nudge appears whenever staff is the effective representation
 * and the learner has not yet completed the note-reading tutorial and quizzes.
 * It is hidden on the note-reading tutorial and its own quizzes so it never
 * links to the page the learner is already on.
 */
export function isNotationNudgeVisible(
	catalog: ContentCatalog,
	data: UserData,
	representation: Representation,
	activityId?: string
): boolean {
	if (representation !== 'staff' || isNoteReadingComplete(catalog, data)) return false;
	if (activityId && isNoteReadingActivity(catalog, activityId)) return false;
	return true;
}
