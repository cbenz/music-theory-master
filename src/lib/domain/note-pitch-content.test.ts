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
