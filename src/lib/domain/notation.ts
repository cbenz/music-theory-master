import { deriveTopicCompletion } from './completion';
import type { Representation, UserData } from './types';

export const NOTE_READING_TOPIC_ID = 'note-names';
export const STAFF_READING_TOPIC_ID = 'staff-reading';
export const NOTE_READING_ACTIVITY_ID = 'activity-note-names';
export const NOTATION_LESSON_TOPIC_IDS = [NOTE_READING_TOPIC_ID, STAFF_READING_TOPIC_ID] as const;
export const EXPLORE_NOTE_NAMES_ID = 'explore-note-names';

/**
 * True once the note-reading Topic Tutorial and Quiz have both been completed
 * at least once.
 */
export function isNoteReadingComplete(data: UserData): boolean {
	const completion = deriveTopicCompletion(data, NOTE_READING_TOPIC_ID);
	return completion.tutorialDone && completion.quizDone;
}

/**
 * True for the note-reading lessons and their Explore activities. The notation
 * nudge must never self-link there.
 */
export function isNoteReadingActivity(activityId: string): boolean {
	return (
		activityId === NOTE_READING_TOPIC_ID ||
		activityId === NOTE_READING_ACTIVITY_ID ||
		activityId === EXPLORE_NOTE_NAMES_ID ||
		NOTATION_LESSON_TOPIC_IDS.some(
			(topicId) => activityId === topicId || activityId === `activity-${topicId}`
		)
	);
}

/**
 * The notation nudge appears whenever staff is the effective representation
 * and the learner has not yet completed the note-reading lesson. It is hidden
 * on the note-reading lessons themselves so it never links to the current page.
 */
export function isNotationNudgeVisible(
	data: UserData,
	representation: Representation,
	activityId?: string
): boolean {
	if (representation !== 'staff' || isNoteReadingComplete(data)) return false;
	if (activityId && isNoteReadingActivity(activityId)) return false;
	return true;
}
