import { describe, expect, it } from 'vitest';
import {
	auditoryComparisonRelation,
	completeTutorialStep,
	contentCatalog,
	createDefaultUserData,
	createTopicCustomQuizSession,
	evaluateAnswer,
	getAuditoryComparison,
	getNoteConstruction,
	getVisualNoteComparison,
	getTopic,
	isManipulationGateMet,
	isTutorialStepComplete,
	getTutorialProgress,
	listQuestionTypes,
	noteRelationSatisfied,
	questionTypeKey,
	spelledNoteFromId,
	visitTutorialStep
} from './index';

const topic = getTopic(contentCatalog, 'note-pitch');
if (!topic) throw new Error('expected Note pitch topic');
const [step, stepTwo, stepThree, stepFour, stepFive] = topic.activity.tutorial.steps;
if (!step) throw new Error('expected Note pitch Step 1');
if (!stepTwo) throw new Error('expected Note pitch Step 2');
if (!stepThree) throw new Error('expected Note pitch Step 3');
if (!stepFour) throw new Error('expected Note pitch Step 4');
if (!stepFive) throw new Error('expected Note pitch Step 5');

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

describe('Note pitch Step 3 keyboard interactive block', () => {
	it('authors a multi-octave keyboard interactive block checkpoint for five distinct notes over two octaves', () => {
		expect(stepThree.id).toBe('note-pitch-keyboard-block');
		expect(stepThree.blocks).toContainEqual(
			expect.objectContaining({
				kind: 'keyboard-block',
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

describe('Note pitch Step 4 piano-roll interactive block', () => {
	it('authors a no-timeline multi-octave piano-roll interactive block gate for five notes over two octaves', () => {
		expect(stepFour.id).toBe('note-pitch-piano-roll-block');
		expect(stepFour.blocks).toContainEqual(
			expect.objectContaining({
				kind: 'piano-roll-block',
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

describe('Note pitch Step 5 movable staff note', () => {
	it('authors a clef-less staff stepper gate requiring a fifth in either direction', () => {
		expect(topic.activity.tutorial.steps).toHaveLength(5);
		expect(stepFive.id).toBe('note-pitch-movable-staff-note');
		expect(stepFive.blocks).toContainEqual(expect.objectContaining({ kind: 'movable-staff-note' }));
		expect(stepFive.checkpoint?.action).toEqual({ minSemitoneDistance: 7 });
	});

	it('unlocks only when the note moves at least seven semitones up or down', () => {
		expect(isManipulationGateMet(stepFive, {})).toBe(false);
		expect(isManipulationGateMet(stepFive, { semitoneDistance: 0 })).toBe(false);
		expect(isManipulationGateMet(stepFive, { semitoneDistance: 6 })).toBe(false);
		expect(isManipulationGateMet(stepFive, { semitoneDistance: -6 })).toBe(false);
		expect(isManipulationGateMet(stepFive, { semitoneDistance: 7 })).toBe(true);
		expect(isManipulationGateMet(stepFive, { semitoneDistance: -7 })).toBe(true);
	});

	it('completes Step 5 only after Steps 1 to 4 and the fifth gate', () => {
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
		const stepFourVisited = visitTutorialStep(contentCatalog, stepThreeDone, topic.id, stepFour.id);
		const stepFourDone = completeTutorialStep(
			contentCatalog,
			stepFourVisited,
			topic.id,
			stepFour.id,
			{ playedNotes: ['C4', 'D4', 'E4', 'F4', 'C5'] }
		);
		const visited = visitTutorialStep(contentCatalog, stepFourDone, topic.id, stepFive.id);

		expect(() =>
			completeTutorialStep(contentCatalog, visited, topic.id, stepFive.id, {
				semitoneDistance: 5
			})
		).toThrow(/manipulation/i);

		const completedUp = completeTutorialStep(contentCatalog, visited, topic.id, stepFive.id, {
			semitoneDistance: 7
		});
		expect(
			isTutorialStepComplete(getTutorialProgress(completedUp, topic.id)?.steps[stepFive.id])
		).toBe(true);

		const completedDown = completeTutorialStep(contentCatalog, visited, topic.id, stepFive.id, {
			semitoneDistance: -7
		});
		expect(
			isTutorialStepComplete(getTutorialProgress(completedDown, topic.id)?.steps[stepFive.id])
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
			expect(question.answerControl).toBe('choice-selector');
			expect(question.layer).toBe('psychoacoustic');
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

describe('Note pitch visual multiple choice questions', () => {
	const questions = topic.activity.pool.questions;
	const visual = questions.filter((question) => question.parameters?.kind === 'visual-comparison');

	it('authors visual comparison questions on note buttons and the piano keyboard', () => {
		expect(visual.length).toBeGreaterThanOrEqual(3);
		const surfaces = new Set(visual.map((question) => getVisualNoteComparison(question)?.surface));
		expect(surfaces).toEqual(new Set(['buttons', 'keyboard']));
		for (const question of visual) {
			expect(question.perception).toBe('read');
			expect(question.answerControl).toBe('choice-selector');
			expect(question.layer).toBe('psychoacoustic');
			expect(question.production).toBe('designate');
			expect(question.format).toBe('discriminate');
			const comparison = getVisualNoteComparison(question);
			expect(comparison).toBeDefined();
			const reference = spelledNoteFromId(String(question.parameters?.referenceNoteId));
			expect(comparison?.reference.id).toBe(reference?.id);
			expect(comparison?.relation).toBe(question.expectedAnswer.value);
			if (comparison?.surface === 'buttons') {
				expect(comparison.options.length).toBeGreaterThanOrEqual(2);
				for (const option of comparison.options) {
					expect(spelledNoteFromId(option.id)).toBeDefined();
				}
			}
		}
	});

	it('evaluates choices by the higher or lower pitch relation', () => {
		for (const question of visual) {
			const comparison = getVisualNoteComparison(question)!;
			expect(comparison).toBeDefined();
			const midi = comparison.reference.midi;
			const satisfying = comparison.relation === 'lower' ? midi - 2 : midi + 2;
			const opposite = comparison.relation === 'lower' ? midi + 2 : midi - 2;
			const noteAtMidi = (target: number) => {
				for (let octave = 0; octave <= 7; octave += 1) {
					for (const name of ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']) {
						const spelled = spelledNoteFromId(`${name}${octave}`);
						if (spelled?.midi === target) return spelled.id;
					}
				}
				throw new Error(`no note for midi ${target}`);
			};
			expect(evaluateAnswer(question, noteAtMidi(satisfying)).status).toBe('correct');
			expect(evaluateAnswer(question, noteAtMidi(midi)).status).toBe('incorrect');
			expect(evaluateAnswer(question, noteAtMidi(opposite)).status).toBe('incorrect');
			expect(evaluateAnswer(question, undefined).status).toBe('unanswered');
		}
	});
});

describe('Note pitch construction questions', () => {
	const questions = topic.activity.pool.questions;
	const construction = questions.filter(
		(question) => question.parameters?.kind === 'note-construction'
	);

	it('authors piano-roll construction questions using NoteBuilder', () => {
		expect(construction.length).toBeGreaterThanOrEqual(3);
		for (const question of construction) {
			expect(question.perception).toBe('read');
			expect(question.production).toBe('play');
			expect(question.format).toBe('construct');
			expect(question.answerControl).toBe('note-builder');
			expect(question.representations).toContain('piano-roll');
			const target = getNoteConstruction(question);
			expect(target).toBeDefined();
			const reference = spelledNoteFromId(String(question.parameters?.referenceNoteId));
			expect(target?.reference.id).toBe(reference?.id);
			expect(target?.relation).toBe(question.expectedAnswer.value);
		}
	});

	it('accepts a correctly related pitched note and rejects equal or opposite pitches', () => {
		for (const question of construction) {
			const target = getNoteConstruction(question)!;
			const relation = target.relation;
			const reference = target.reference;
			const higher = 'C#5';
			const lower = 'C3';
			expect(noteRelationSatisfied(reference, spelledNoteFromId(reference.id)!, relation)).toBe(
				false
			);
			expect(
				noteRelationSatisfied(
					reference,
					spelledNoteFromId(relation === 'higher' ? higher : lower)!,
					relation
				)
			).toBe(true);
			const correct = relation === 'higher' ? higher : lower;
			const wrong = relation === 'higher' ? lower : higher;
			expect(evaluateAnswer(question, correct).status).toBe('correct');
			expect(evaluateAnswer(question, [correct]).status).toBe('correct');
			expect(evaluateAnswer(question, reference.id).status).toBe('incorrect');
			expect(evaluateAnswer(question, wrong).status).toBe('incorrect');
			expect(evaluateAnswer(question, 'not-a-note').status).toBe('unanswered');
			expect(evaluateAnswer(question, []).status).toBe('unanswered');
			expect(evaluateAnswer(question, undefined).status).toBe('unanswered');
		}
	});
});

describe('Note pitch mixed Quiz types', () => {
	it('mixes auditory, visual multiple choice and construction question types', () => {
		const questions = topic.activity.pool.questions;
		const keys = listQuestionTypes(questions).map((type) => type.key);
		expect(new Set(keys)).toEqual(
			new Set([
				'note:hear:designate:discriminate',
				'note:read:designate:discriminate',
				'note:read:play:construct'
			])
		);
		for (const key of keys) {
			const session = createTopicCustomQuizSession(topic, createDefaultUserData('en'), {
				seed: 11,
				length: 3,
				difficulty: 'all',
				questionTypes: [key]
			});
			expect(session.scope).toBe('custom');
			expect(session.questions).toHaveLength(3);
			expect(session.questions.every((question) => questionTypeKey(question) === key)).toBe(true);
		}
	});
});
