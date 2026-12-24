import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	createDefaultUserData,
	getV2Topic,
	isNotationNudgeVisible,
	isNoteReadingComplete,
	recordV2QuizResult,
	skipV2TutorialStep,
	type UserData
} from './index';

function completeNoteReadingTutorial(data = createDefaultUserData('en')): UserData {
	const topic = getV2Topic(contentCatalogV2, 'note-names');
	if (!topic) throw new Error('expected note-names topic');
	let next = data;
	for (const step of topic.activity.tutorial.steps) {
		next = skipV2TutorialStep(contentCatalogV2, next, topic.id, step.id);
	}
	return next;
}

function completeNoteReadingQuiz(data: UserData): UserData {
	const topic = getV2Topic(contentCatalogV2, 'note-names');
	const question = topic?.activity.pool.questions[0];
	if (!topic || !question) throw new Error('expected note-names question');
	return recordV2QuizResult(contentCatalogV2, data, topic.id, {
		questionResults: [{ question, correct: true, hintUsed: false }]
	});
}

describe('note-reading completion', () => {
	it('is complete only once the note-names Tutorial and Quiz are both done', () => {
		const empty = createDefaultUserData('en');
		expect(isNoteReadingComplete(empty)).toBe(false);

		const tutorialOnly = completeNoteReadingTutorial();
		expect(isNoteReadingComplete(tutorialOnly)).toBe(false);

		const quizOnly = completeNoteReadingQuiz(empty);
		expect(isNoteReadingComplete(quizOnly)).toBe(false);

		const complete = completeNoteReadingQuiz(tutorialOnly);
		expect(isNoteReadingComplete(complete)).toBe(true);
	});
});

describe('notation nudge visibility', () => {
	it('shows on staff before note-reading completion and never on another representation', () => {
		const empty = createDefaultUserData('en');
		expect(isNotationNudgeVisible(empty, 'staff')).toBe(true);
		expect(isNotationNudgeVisible(empty, 'keyboard')).toBe(false);
		expect(isNotationNudgeVisible(empty, 'audio')).toBe(false);
	});

	it('disappears once the note-reading Tutorial and Quiz are complete', () => {
		const complete = completeNoteReadingQuiz(completeNoteReadingTutorial());
		expect(isNotationNudgeVisible(complete, 'staff')).toBe(false);
	});

	it('never self-links on the note-reading lessons or their explorer', () => {
		const empty = createDefaultUserData('en');
		for (const activityId of [
			'note-names',
			'activity-note-names',
			'staff-reading',
			'explore-note-names'
		]) {
			expect(isNotationNudgeVisible(empty, 'staff', activityId)).toBe(false);
		}
		expect(isNotationNudgeVisible(empty, 'staff', 'chords')).toBe(true);
		expect(isNotationNudgeVisible(empty, 'staff', 'intervals')).toBe(true);
	});
});
