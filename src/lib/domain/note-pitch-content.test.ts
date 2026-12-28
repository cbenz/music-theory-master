import { describe, expect, it } from 'vitest';
import {
	auditoryComparisonRelation,
	completeTutorialStep,
	contentCatalog,
	createDefaultUserData,
	evaluateAnswer,
	getAuditoryComparison,
	getTopic,
	isManipulationGateMet,
	isTutorialStepComplete,
	getTutorialProgress,
	listQuestionTypes,
	spelledNoteFromId,
	visitTutorialStep
} from './index';

const topic = getTopic(contentCatalog, 'note-pitch');
if (!topic) throw new Error('expected Note pitch topic');
const [step, stepTwo, stepThree, stepFour] = topic.activity.tutorial.steps;
if (!step) throw new Error('expected Note pitch Step 1');
if (!stepTwo) throw new Error('expected Note pitch Step 2');
if (!stepThree) throw new Error('expected Note pitch Step 3');
if (!stepFour) throw new Error('expected Note pitch Step 4');

const chromaticC4ToB4 = [
	'C4',
	'C#4',
	'D4',
	'D#4',
	'E4',
	'F4',
	'F#4',
	'G4',
	'G#4',
	'A4',
	'A#4',
	'B4'
];

describe('Note pitch Step 1 checkpoint', () => {
	it('unlocks only after visiting all 12 pitch classes from C4 to B4', () => {
		expect(isManipulationGateMet(step, [])).toBe(false);
		expect(isManipulationGateMet(step, chromaticC4ToB4.slice(0, 11))).toBe(false);
		expect(isManipulationGateMet(step, [...chromaticC4ToB4.slice(0, 11), 'C5'])).toBe(false);
		expect(isManipulationGateMet(step, [...chromaticC4ToB4.slice(1), 'C5'])).toBe(true);
		expect(isManipulationGateMet(step, chromaticC4ToB4)).toBe(true);
	});

	it('completes Step 1 only with the full observation set', () => {
		const visited = visitTutorialStep(
			contentCatalog,
			createDefaultUserData('en'),
			topic.id,
			step.id
		);
		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, step.id, {
				playedNotes: chromaticC4ToB4.slice(0, 11)
			})
		).toThrow(/manipulation/i);

		const completed = completeTutorialStep(contentCatalog, visited, topic.id, step.id, {
			playedNotes: chromaticC4ToB4
		});
		expect(isTutorialStepComplete(getTutorialProgress(completed, topic.id)?.steps[step.id])).toBe(
			true
		);
	});
});
describe('Note pitch Step 2 octave-match checkpoint', () => {
	it('offers a readonly playable slider and a selectable second slider', () => {
		expect(stepTwo.id).toBe('note-pitch-octave-match');
		expect(stepTwo.blocks).toContainEqual(
			expect.objectContaining({ kind: 'octave-match-sliders' })
		);
	});

	it('unlocks only when the selected note is the same pitch class an octave above the reference', () => {
		expect(isManipulationGateMet(stepTwo, ['C4'])).toBe(false);
		expect(isManipulationGateMet(stepTwo, ['C4', 'C4'])).toBe(false);
		expect(isManipulationGateMet(stepTwo, ['C4', 'D5'])).toBe(false);
		expect(isManipulationGateMet(stepTwo, ['C4', 'C3'])).toBe(false);
		expect(isManipulationGateMet(stepTwo, ['C4', 'C5'])).toBe(true);
		expect(isManipulationGateMet(stepTwo, ['C4', 'C#5'])).toBe(false);
	});

	it('completes Step 2 only with the octave match after Step 1 is complete', () => {
		const initial = visitTutorialStep(
			contentCatalog,
			createDefaultUserData('en'),
			topic.id,
			step.id
		);
		const stepOneDone = completeTutorialStep(contentCatalog, initial, topic.id, step.id, {
			playedNotes: chromaticC4ToB4
		});
		const visited = visitTutorialStep(contentCatalog, stepOneDone, topic.id, stepTwo.id);

		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, stepTwo.id, {
				playedNotes: ['C4', 'D5']
			})
		).toThrow(/manipulation/i);

		const completed = completeTutorialStep(contentCatalog, visited, topic.id, stepTwo.id, {
			playedNotes: ['C4', 'C5']
		});
		expect(
			isTutorialStepComplete(getTutorialProgress(completed, topic.id)?.steps[stepTwo.id])
		).toBe(true);
	});
});

describe('Note pitch Step 3 keyboard playground', () => {
	it('authors a multi-octave keyboard playground checkpoint for five distinct notes over two octaves', () => {
		expect(stepThree.id).toBe('note-pitch-keyboard-playground');
		expect(stepThree.blocks).toContainEqual(
			expect.objectContaining({
				kind: 'keyboard-playground',
				octaves: 2,
				showNoteNames: false
			})
		);
		expect(stepThree.checkpoint?.action).toEqual({
			minDistinctNotes: 5,
			minOctaves: 2
		});
	});

	it('unlocks only with five distinct notes spanning at least two octaves', () => {
		expect(isManipulationGateMet(stepThree, [])).toBe(false);
		expect(isManipulationGateMet(stepThree, ['C4', 'D4', 'E4', 'F4'])).toBe(false);
		expect(isManipulationGateMet(stepThree, ['C4', 'D4', 'E4', 'F4', 'G4'])).toBe(false);
		expect(isManipulationGateMet(stepThree, ['C4', 'C4', 'D4', 'E4', 'F4'])).toBe(false);
		expect(isManipulationGateMet(stepThree, ['C4', 'D4', 'E4', 'F4', 'C5'])).toBe(true);
		expect(isManipulationGateMet(stepThree, ['C4', 'C#4', 'D4', 'E4', 'G5'])).toBe(true);
	});

	it('completes Step 3 only after Steps 1 and 2 and the keyboard gate', () => {
		const initial = visitTutorialStep(
			contentCatalog,
			createDefaultUserData('en'),
			topic.id,
			step.id
		);
		const stepOneDone = completeTutorialStep(contentCatalog, initial, topic.id, step.id, {
			playedNotes: chromaticC4ToB4
		});
		const stepTwoVisited = visitTutorialStep(contentCatalog, stepOneDone, topic.id, stepTwo.id);
		const stepTwoDone = completeTutorialStep(contentCatalog, stepTwoVisited, topic.id, stepTwo.id, {
			playedNotes: ['C4', 'C5']
		});
		const visited = visitTutorialStep(contentCatalog, stepTwoDone, topic.id, stepThree.id);

		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, stepThree.id, {
				playedNotes: ['C4', 'D4', 'E4', 'F4', 'G4']
			})
		).toThrow(/manipulation/i);

		const completed = completeTutorialStep(contentCatalog, visited, topic.id, stepThree.id, {
			playedNotes: ['C4', 'D4', 'E4', 'F4', 'C5']
		});
		expect(
			isTutorialStepComplete(getTutorialProgress(completed, topic.id)?.steps[stepThree.id])
		).toBe(true);
	});
});

describe('Note pitch Step 4 piano-roll playground', () => {
	it('authors a no-timeline multi-octave piano-roll playground gate for five notes over two octaves', () => {
		expect(stepFour.id).toBe('note-pitch-piano-roll-playground');
		expect(stepFour.blocks).toContainEqual(
			expect.objectContaining({
				kind: 'piano-roll-playground',
				octaves: 2,
				showNoteNames: false
			})
		);
		expect(stepFour.checkpoint?.action).toEqual({
			minDistinctNotes: 5,
			minOctaves: 2
		});
	});

	it('unlocks only with five distinct notes spanning at least two octaves', () => {
		expect(isManipulationGateMet(stepFour, [])).toBe(false);
		expect(isManipulationGateMet(stepFour, ['C4', 'D4', 'E4', 'F4'])).toBe(false);
		expect(isManipulationGateMet(stepFour, ['C4', 'D4', 'E4', 'F4', 'G4'])).toBe(false);
		expect(isManipulationGateMet(stepFour, ['C4', 'C4', 'D4', 'E4', 'F4'])).toBe(false);
		expect(isManipulationGateMet(stepFour, ['C4', 'D4', 'E4', 'F4', 'C5'])).toBe(true);
		expect(isManipulationGateMet(stepFour, ['C4', 'C#4', 'D4', 'E4', 'G5'])).toBe(true);
	});

	it('completes Step 4 only after Steps 1 to 3 and the piano-roll gate', () => {
		const initial = visitTutorialStep(
			contentCatalog,
			createDefaultUserData('en'),
			topic.id,
			step.id
		);
		const stepOneDone = completeTutorialStep(contentCatalog, initial, topic.id, step.id, {
			playedNotes: chromaticC4ToB4
		});
		const stepTwoVisited = visitTutorialStep(contentCatalog, stepOneDone, topic.id, stepTwo.id);
		const stepTwoDone = completeTutorialStep(contentCatalog, stepTwoVisited, topic.id, stepTwo.id, {
			playedNotes: ['C4', 'C5']
		});
		const stepThreeVisited = visitTutorialStep(contentCatalog, stepTwoDone, topic.id, stepThree.id);
		const stepThreeDone = completeTutorialStep(
			contentCatalog,
			stepThreeVisited,
			topic.id,
			stepThree.id,
			{ playedNotes: ['C4', 'D4', 'E4', 'F4', 'C5'] }
		);
		const visited = visitTutorialStep(contentCatalog, stepThreeDone, topic.id, stepFour.id);

		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, stepFour.id, {
				playedNotes: ['C4', 'D4', 'E4', 'F4', 'G4']
			})
		).toThrow(/manipulation/i);

		const completed = completeTutorialStep(contentCatalog, visited, topic.id, stepFour.id, {
			playedNotes: ['C4', 'D4', 'E4', 'F4', 'C5']
		});
		expect(
			isTutorialStepComplete(getTutorialProgress(completed, topic.id)?.steps[stepFour.id])
		).toBe(true);
	});
});

describe('Note pitch auditory comparison questions', () => {
	const questions = topic.activity.pool.questions;
	const auditory = questions.filter(
		(question) => question.parameters?.kind === 'auditory-comparison'
	);

	it('authors auditory comparison questions in the mixed pool with matching expected relations', () => {
		expect(auditory.length).toBeGreaterThanOrEqual(3);
		expect(questions.length).toBeGreaterThan(auditory.length);
		const expectedRelations = new Set(auditory.map((question) => question.expectedAnswer.value));
		expect(expectedRelations).toEqual(new Set(['first', 'second', 'equal']));
		const types = listQuestionTypes(questions);
		expect(types.length).toBeGreaterThanOrEqual(2);

		for (const question of auditory) {
			expect(question.representations).toEqual(['audio']);
			expect(question.perception).toBe('hear');
			expect(question.production).toBe('designate');
			expect(question.format).toBe('discriminate');
			const comparison = getAuditoryComparison(question);
			expect(comparison).toBeDefined();
			const first = spelledNoteFromId(String(question.parameters?.firstNoteId));
			const second = spelledNoteFromId(String(question.parameters?.secondNoteId));
			expect(first).toBeDefined();
			expect(second).toBeDefined();
			expect(comparison?.first.id).toBe(first?.id);
			expect(comparison?.second.id).toBe(second?.id);
			expect(comparison?.relation).toBe(question.expectedAnswer.value);
			expect(auditoryComparisonRelation(first!, second!)).toBe(question.expectedAnswer.value);
		}
	});

	it('evaluates each of the three answers against the authored questions', () => {
		for (const question of auditory) {
			const expected = String(question.expectedAnswer.value);
			for (const answer of ['first', 'second', 'equal']) {
				expect(evaluateAnswer(question, answer).status).toBe(
					answer === expected ? 'correct' : 'incorrect'
				);
			}
		}
	});
});
