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
const [step] = topic.activity.tutorial.steps;
if (!step) throw new Error('expected Note pitch Step 1');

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
