import { describe, expect, it } from 'vitest';
import {
	completeTutorialStep,
	contentCatalog,
	createDefaultUserData,
	getTopic,
	isManipulationGateMet,
	isTutorialStepComplete,
	getTutorialProgress,
	visitTutorialStep
} from './index';

const topic = getTopic(contentCatalog, 'note-pitch');
if (!topic) throw new Error('expected Note pitch topic');
const [step, stepTwo] = topic.activity.tutorial.steps;
if (!step) throw new Error('expected Note pitch Step 1');
if (!stepTwo) throw new Error('expected Note pitch Step 2');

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
