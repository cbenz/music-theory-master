import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	evaluateManipulationGate,
	getChildTopics,
	getManipulationGateRequirement,
	isManipulationGateMet,
	validateCatalog,
	type ContentBlock,
	type ManipulationGate,
	type MixedActivity,
	type Step,
	type Topic
} from './index';

function stepWithGate(block: ContentBlock, action: ManipulationGate): Step {
	return {
		id: 'gate-step',
		blocks: [block],
		representations: ['keyboard', 'piano-roll'],
		checkpoint: { action }
	};
}

function catalogForStep(step: Step) {
	const activity: MixedActivity = {
		id: 'activity-gate-test',
		topicId: 'gate-test',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps: [step] },
		pool: { questions: [] }
	};
	const topic: Topic = {
		id: 'gate-test',
		parentId: 'notes',
		title: 'Gate test',
		activity
	};
	return { sections: [{ id: 'notes', title: 'Notes' }], topics: [topic] };
}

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

describe('declarative manipulation gate evaluation', () => {
	it('counts distinct pitch classes independently of octave', () => {
		const gate: ManipulationGate = { pitchClassCount: 3 };
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'D4'] })).toBe(false);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'D4', 'G4'] })).toBe(true);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'C5', 'D4'] })).toBe(false);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'C#4', 'D4'] })).toBe(true);
	});

	it('requires an octave match above the reference pitch class', () => {
		expect(
			evaluateManipulationGate({ octaveMatch: true }, { playedNotes: ['C4'], octaveMatch: false })
		).toBe(false);
		expect(
			evaluateManipulationGate({ octaveMatch: true }, { playedNotes: ['C4'], octaveMatch: true })
		).toBe(true);
		expect(
			evaluateManipulationGate(
				{ octaveMatch: { referenceNoteId: 'C4' } },
				{ playedNotes: ['C4', 'C5'] }
			)
		).toBe(true);
		expect(
			evaluateManipulationGate(
				{ octaveMatch: { referenceNoteId: 'C4' } },
				{ playedNotes: ['C4', 'D5'] }
			)
		).toBe(false);
		expect(
			evaluateManipulationGate(
				{ octaveMatch: { referenceNoteId: 'C4' } },
				{ playedNotes: ['C4', 'C3'] }
			)
		).toBe(false);
	});

	it('requires distinct notes spanning the requested number of octaves', () => {
		const gate: ManipulationGate = { minDistinctNotes: 5, minOctaves: 2 };
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'D4', 'E4', 'F4', 'G4'] })).toBe(
			false
		);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'D4', 'E4', 'F4', 'G5'] })).toBe(
			true
		);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'D4', 'E4', 'F4'] })).toBe(false);
		// Two octave labels count as two octaves even across the B4/C5 boundary.
		expect(evaluateManipulationGate({ minOctaves: 2 }, { playedNotes: ['B4', 'C5'] })).toBe(true);
		expect(evaluateManipulationGate({ minOctaves: 2 }, { playedNotes: ['C4', 'B4'] })).toBe(false);
	});

	it('requires movement of at least the requested semitone distance in either direction', () => {
		const gate: ManipulationGate = { minSemitoneDistance: 7 };
		expect(evaluateManipulationGate(gate, { semitoneDistance: 5 })).toBe(false);
		expect(evaluateManipulationGate(gate, { semitoneDistance: -7 })).toBe(true);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'G4'] })).toBe(true);
		expect(evaluateManipulationGate(gate, { playedNotes: ['C4', 'F4'] })).toBe(false);
	});

	it('reports the unmet requirement through the Step helper', () => {
		const step = stepWithGate({ kind: 'text', content: 'x' }, { pitchClassCount: 12 });
		const requirement = getManipulationGateRequirement(step, chromaticC4ToB4.slice(0, 11));
		expect(requirement).toEqual({ met: false, kind: 'more-pitch-classes' });
		expect(isManipulationGateMet(step, chromaticC4ToB4)).toBe(true);

		const distinctStep = stepWithGate(
			{ kind: 'keyboard-block' },
			{ minDistinctNotes: 5, minOctaves: 2 }
		);
		expect(getManipulationGateRequirement(distinctStep, ['C4'])).toEqual({
			met: false,
			kind: 'more-distinct-notes',
			count: 5
		});
	});
});

describe('manipulation gate catalog validation', () => {
	it('accepts predicates that apply to the Step block kinds', () => {
		const pitchSlider = stepWithGate({ kind: 'pitch-class-slider' }, { pitchClassCount: 12 });
		expect(validateCatalog(catalogForStep(pitchSlider))).toEqual([]);
		const interactive = stepWithGate(
			{ kind: 'note-playground' },
			{ minDistinctNotes: 5, minOctaves: 2 }
		);
		expect(validateCatalog(catalogForStep(interactive))).toEqual([]);
		const octaveMatch = stepWithGate(
			{ kind: 'octave-match-sliders' },
			{ octaveMatch: { referenceNoteId: 'C4', semitones: 12 } }
		);
		expect(validateCatalog(catalogForStep(octaveMatch))).toEqual([]);
		const keyboardBlock = stepWithGate(
			{ kind: 'keyboard-block', octaves: 2 },
			{ minDistinctNotes: 5, minOctaves: 2 }
		);
		expect(validateCatalog(catalogForStep(keyboardBlock))).toEqual([]);
		const pianoRollBlock = stepWithGate(
			{ kind: 'piano-roll-block', octaves: 2 },
			{ minDistinctNotes: 5, minOctaves: 2 }
		);
		expect(validateCatalog(catalogForStep(pianoRollBlock))).toEqual([]);
		const movableStaffNote = stepWithGate(
			{ kind: 'movable-staff-note', initialNoteId: 'C4' },
			{ minSemitoneDistance: 7 }
		);
		expect(validateCatalog(catalogForStep(movableStaffNote))).toEqual([]);
	});

	it('rejects predicates that do not apply to the Step block kinds', () => {
		const invalidPitchSlider = stepWithGate(
			{ kind: 'pitch-class-slider' },
			{ minSemitoneDistance: 7 }
		);
		expect(
			validateCatalog(catalogForStep(invalidPitchSlider)).map((issue) => issue.code)
		).toContain('invalid-manipulation-gate');

		const invalidSlider = stepWithGate({ kind: 'frequency-note-slider' }, { octaveMatch: true });
		expect(validateCatalog(catalogForStep(invalidSlider)).map((issue) => issue.code)).toContain(
			'invalid-manipulation-gate'
		);

		const invalidOctaveMatch = stepWithGate(
			{ kind: 'octave-match-sliders' },
			{ pitchClassCount: 12 }
		);
		expect(
			validateCatalog(catalogForStep(invalidOctaveMatch)).map((issue) => issue.code)
		).toContain('invalid-manipulation-gate');

		const invalidKeyboardBlockGate = stepWithGate(
			{ kind: 'keyboard-block', octaves: 2 },
			{ minSemitoneDistance: 7 }
		);
		expect(
			validateCatalog(catalogForStep(invalidKeyboardBlockGate)).map((issue) => issue.code)
		).toContain('invalid-manipulation-gate');

		const invalidPianoRollBlockGate = stepWithGate(
			{ kind: 'piano-roll-block', octaves: 2 },
			{ minSemitoneDistance: 7 }
		);
		expect(
			validateCatalog(catalogForStep(invalidPianoRollBlockGate)).map((issue) => issue.code)
		).toContain('invalid-manipulation-gate');

		const invalidStaffGate = stepWithGate({ kind: 'movable-staff-note' }, { pitchClassCount: 12 });
		expect(validateCatalog(catalogForStep(invalidStaffGate)).map((issue) => issue.code)).toContain(
			'invalid-manipulation-gate'
		);
	});

	it('rejects malformed new predicate values', () => {
		const invalid = [
			{ kind: 'pitch-class-slider', gate: { pitchClassCount: 0 } },
			{ kind: 'pitch-class-slider', gate: { pitchClassCount: 13 } },
			{ kind: 'note-playground', gate: { minOctaves: 0 } },
			{ kind: 'note-playground', gate: { minSemitoneDistance: 0 } },
			{ kind: 'pitch-class-slider', gate: { octaveMatch: 'yes' as never } }
		];
		for (const { kind, gate } of invalid) {
			const codes = validateCatalog(
				catalogForStep(stepWithGate({ kind } as ContentBlock, gate))
			).map((issue) => issue.code);
			expect(codes, JSON.stringify(gate)).toContain('invalid-manipulation-gate');
		}
	});
});

describe('Note pitch topic content', () => {
	it('is first in the Notes Section with a valid pitch-class slider Step 1', () => {
		const notesTopics = getChildTopics(contentCatalog, 'notes');
		expect(notesTopics[0]?.id).toBe('note-pitch');
		const topic = notesTopics[0];
		expect(topic?.titleKey).toBe('topic_note_pitch');
		expect(topic?.activity.tutorial.steps[0]?.blocks).toContainEqual(
			expect.objectContaining({ kind: 'pitch-class-slider' })
		);
		expect(topic?.activity.tutorial.steps[0]?.checkpoint?.action).toEqual({
			pitchClassCount: 12
		});
		expect(validateCatalog(contentCatalog)).toEqual([]);
	});
});
