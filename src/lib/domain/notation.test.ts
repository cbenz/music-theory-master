import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	createDefaultUserData,
	getActivity,
	getTopicActivities,
	isNotationNudgeVisible,
	isNoteReadingComplete,
	recordQuizSession,
	recordTutorialStep,
	skipMiniQuiz,
	type TutorialActivity,
	type UserData
} from './index';

function getTutorial(id: string): TutorialActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'tutorial') throw new Error(`expected tutorial ${id}`);
	return activity;
}

function getNoteReadingQuizIds(): string[] {
	return getTopicActivities(contentCatalog, 'note-names')
		.filter((activity) => activity.kind === 'quiz')
		.map((activity) => activity.id);
}

function completeNoteReadingTutorial(data = createDefaultUserData()): UserData {
	const tutorial = getTutorial('tutorial-note-names');
	let next = data;
	for (const step of tutorial.steps) {
		next = recordTutorialStep(contentCatalog, next, tutorial.id, step.id);
		if (step.miniQuiz) {
			next = skipMiniQuiz(contentCatalog, next, tutorial.id, step.id);
		}
	}
	return next;
}

function completeNoteReadingQuizzes(data: UserData): UserData {
	return getNoteReadingQuizIds().reduce(
		(next, quizId) => recordQuizSession(contentCatalog, next, quizId, { score: 1, total: 1 }),
		data
	);
}

describe('note-reading completion', () => {
	it('lists the note-reading tutorial and its identify and construct quizzes under note-names', () => {
		expect(getNoteReadingQuizIds().sort()).toEqual([
			'quiz-note-names-construct-1',
			'quiz-note-names-identify-1',
			'quiz-note-names-identify-2'
		]);
	});

	it('is complete only once the tutorial and every note-reading quiz are done', () => {
		const empty = createDefaultUserData();
		expect(isNoteReadingComplete(contentCatalog, empty)).toBe(false);

		const tutorialOnly = completeNoteReadingTutorial();
		expect(isNoteReadingComplete(contentCatalog, tutorialOnly)).toBe(false);

		const quizzesOnly = completeNoteReadingQuizzes(empty);
		expect(isNoteReadingComplete(contentCatalog, quizzesOnly)).toBe(false);

		const allQuizIds = getNoteReadingQuizIds();
		let partial = tutorialOnly;
		for (const quizId of allQuizIds.slice(0, -1)) {
			partial = recordQuizSession(contentCatalog, partial, quizId, { score: 1, total: 1 });
		}
		expect(isNoteReadingComplete(contentCatalog, partial)).toBe(false);

		const complete = completeNoteReadingQuizzes(tutorialOnly);
		expect(isNoteReadingComplete(contentCatalog, complete)).toBe(true);
	});

	it('is not complete when only the tutorial and identification quizzes are done but construct remains', () => {
		const tutorial = completeNoteReadingTutorial();
		let partial = recordQuizSession(contentCatalog, tutorial, 'quiz-note-names-identify-1', {
			score: 1,
			total: 1
		});
		partial = recordQuizSession(contentCatalog, partial, 'quiz-note-names-identify-2', {
			score: 1,
			total: 1
		});
		expect(isNoteReadingComplete(contentCatalog, partial)).toBe(false);
	});
});

describe('notation nudge visibility', () => {
	it('shows on staff before note-reading completion and never on another representation', () => {
		const empty = createDefaultUserData();
		expect(isNotationNudgeVisible(contentCatalog, empty, 'staff')).toBe(true);
		expect(isNotationNudgeVisible(contentCatalog, empty, 'keyboard')).toBe(false);
		expect(isNotationNudgeVisible(contentCatalog, empty, 'audio')).toBe(false);
	});

	it('stays visible until the tutorial and all its quizzes are complete', () => {
		const tutorial = completeNoteReadingTutorial();
		expect(isNotationNudgeVisible(contentCatalog, tutorial, 'staff')).toBe(true);

		const partial = recordQuizSession(contentCatalog, tutorial, 'quiz-note-names-identify-1', {
			score: 1,
			total: 1
		});
		expect(isNotationNudgeVisible(contentCatalog, partial, 'staff')).toBe(true);

		const complete = completeNoteReadingQuizzes(tutorial);
		expect(isNotationNudgeVisible(contentCatalog, complete, 'staff')).toBe(false);
	});
});
