import { isAnswerControlId, isBuilderAnswerControl, type AnswerControlId } from './answer-controls';
import { getChordType, isChordType, parseChordRoot } from './chords';
import {
	createSpelledNote,
	intervalNatureFromId,
	intervalSemitones,
	parseSpelledNoteName,
	spelledNoteFromId,
	type SpelledNote
} from './intervals';
import { isNoteName, type NoteName } from './notes';
import type { MusicalObject } from './object-generators';
import type { Answer, ValidationIssue } from './types';

export type BuilderAnswerControlId = Extract<
	AnswerControlId,
	'note-builder' | 'interval-builder' | 'chord-builder'
>;

export type BuilderCardinalityOptions = {
	/** Chord note count; defaults to 3 for a triad. Ignored by Note and Interval builders. */
	chordCardinality?: number;
};

export type BuilderAnswerEvaluation = {
	status: 'unanswered' | 'correct' | 'incorrect';
	correct: boolean | null;
	parts: Array<{ id: string; correct: boolean }>;
};

export type BuilderAnswerQuestion = {
	answerControl?: AnswerControlId;
	expectedAnswer: Answer;
	generated?: { object?: MusicalObject; presented?: MusicalObject };
};

export const BUILDER_DEFAULT_CARDINALITY: Record<BuilderAnswerControlId, number> = {
	'note-builder': 1,
	'interval-builder': 2,
	'chord-builder': 3
};

function unanswered(): BuilderAnswerEvaluation {
	return { status: 'unanswered', correct: null, parts: [] };
}

function finish(parts: Array<{ id: string; correct: boolean }>): BuilderAnswerEvaluation {
	const correct = parts.every((part) => part.correct);
	return { status: correct ? 'correct' : 'incorrect', correct, parts };
}

function invalidAnswer(message: string, code = 'invalid-builder-answer'): ValidationIssue {
	return { code, message, path: 'answer' };
}

export function getBuilderCardinality(
	control: BuilderAnswerControlId,
	options: BuilderCardinalityOptions = {}
): number {
	if (control !== 'chord-builder') return BUILDER_DEFAULT_CARDINALITY[control];
	const requested = options.chordCardinality;
	if (typeof requested === 'number' && Number.isInteger(requested) && requested > 0)
		return requested;
	return BUILDER_DEFAULT_CARDINALITY['chord-builder'];
}

/**
 * Applies one note click to a Builder selection while keeping cardinality
 * inside the Builder. The passive PianoKeyboard and PianoRoll never enforce it.
 */
export function selectBuilderNote(
	control: BuilderAnswerControlId,
	selectedIds: readonly string[],
	noteId: string,
	options: BuilderCardinalityOptions = {}
): string[] {
	if (!spelledNoteFromId(noteId)) return [...selectedIds];
	if (selectedIds.includes(noteId)) {
		return selectedIds.filter((candidate) => candidate !== noteId);
	}
	if (control === 'note-builder') return [noteId];
	const cardinality = getBuilderCardinality(control, options);
	if (selectedIds.length >= cardinality) return [...selectedIds];
	return [...selectedIds, noteId];
}

function rawBuilderIds(answer: unknown): string[] | undefined {
	if (typeof answer === 'string') return [answer];
	if (Array.isArray(answer) && answer.every((item) => typeof item === 'string')) {
		return [...answer];
	}
	return undefined;
}

export function validateBuilderAnswer(
	control: BuilderAnswerControlId,
	answer: unknown,
	options: BuilderCardinalityOptions = {}
): ValidationIssue[] {
	if (answer === undefined || answer === null || answer === '') {
		return [invalidAnswer('Builder answer is required', 'empty-builder-answer')];
	}
	const ids = rawBuilderIds(answer);
	if (!ids) {
		return [invalidAnswer('Builder answer must be a note id or a list of note ids')];
	}
	if (ids.length === 0) {
		return [invalidAnswer('Builder answer is required', 'empty-builder-answer')];
	}
	const issues: ValidationIssue[] = [];
	for (const id of ids) {
		if (!spelledNoteFromId(id)) {
			issues.push(
				invalidAnswer(
					`Builder answer note ${id} must be a pitched note id with octave`,
					'invalid-builder-note'
				)
			);
		}
	}
	if (new Set(ids).size !== ids.length) {
		issues.push(
			invalidAnswer(
				'Builder answer contains the same note more than once',
				'duplicate-builder-note'
			)
		);
	}
	if (issues.length > 0) return issues;
	const cardinality = getBuilderCardinality(control, options);
	if (ids.length !== cardinality) {
		issues.push(
			invalidAnswer(
				`Builder ${control} expects ${cardinality} notes, received ${ids.length}`,
				'invalid-builder-cardinality'
			)
		);
	}
	return issues;
}

function sortedMidis(ids: readonly string[]): number[] | undefined {
	const midis: number[] = [];
	for (const id of ids) {
		const spelled = spelledNoteFromId(id);
		if (!spelled) return undefined;
		midis.push(spelled.midi);
	}
	return midis.sort((left, right) => left - right);
}

function sameMidiSequence(selectedIds: readonly string[], expectedIds: readonly string[]): boolean {
	const selected = sortedMidis(selectedIds);
	const expected = sortedMidis(expectedIds);
	if (!selected || !expected || selected.length !== expected.length) return false;
	return selected.every((midi, index) => midi === expected[index]);
}

export function evaluateBuilderSelection(
	control: BuilderAnswerControlId,
	selectedIds: readonly string[],
	expectedIds: readonly string[],
	options: BuilderCardinalityOptions = {}
): BuilderAnswerEvaluation {
	if (validateBuilderAnswer(control, selectedIds, options).length > 0) return unanswered();
	const correct = sameMidiSequence(selectedIds, expectedIds);
	return finish([{ id: control === 'note-builder' ? 'note' : 'notes', correct }]);
}

type ExpectedNoteTarget = { midi?: number; pitchClass: number };

function pitchClassFor(letter: NoteName, accidental: number): number {
	const spelled = createSpelledNote(letter, accidental, 4);
	return spelled.pitchClass;
}

function expectedNoteTarget(value: unknown): ExpectedNoteTarget | undefined {
	if (typeof value === 'string') {
		const trimmed = value.trim();
		const pitched = spelledNoteFromId(trimmed);
		if (pitched) return { midi: pitched.midi, pitchClass: pitched.pitchClass };
		const parsed = parseSpelledNoteName(trimmed);
		if (parsed) return { pitchClass: pitchClassFor(parsed.letter, parsed.accidental) };
		if (isNoteName(trimmed)) return { pitchClass: pitchClassFor(trimmed, 0) };
		return undefined;
	}
	if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
	const record = value as Record<string, unknown>;
	if (typeof record.id === 'string') {
		const pitched = spelledNoteFromId(record.id.trim());
		if (pitched) return { midi: pitched.midi, pitchClass: pitched.pitchClass };
	}
	if (typeof record.name === 'string') {
		const parsed = parseSpelledNoteName(record.name.trim());
		const letter = parsed?.letter ?? (isNoteName(record.name) ? record.name : undefined);
		if (!letter) return undefined;
		const accidental =
			typeof record.accidental === 'number' && Number.isInteger(record.accidental)
				? record.accidental
				: (parsed?.accidental ?? 0);
		if (typeof record.octave === 'number' && Number.isInteger(record.octave)) {
			const spelled = createSpelledNote(letter, accidental, record.octave);
			return { midi: spelled.midi, pitchClass: spelled.pitchClass };
		}
		return { pitchClass: pitchClassFor(letter, accidental) };
	}
	return undefined;
}

function evaluateNoteTarget(
	selected: SpelledNote,
	expected: ExpectedNoteTarget
): BuilderAnswerEvaluation {
	if (expected.midi !== undefined) {
		const correct = selected.midi === expected.midi;
		return finish([{ id: 'note', correct }]);
	}
	const correct = selected.pitchClass === expected.pitchClass;
	return finish([{ id: 'note', correct }]);
}

function expectedNoteSetTargets(value: unknown): ExpectedNoteTarget[] | undefined {
	if (!Array.isArray(value)) return undefined;
	const targets: ExpectedNoteTarget[] = [];
	for (const item of value) {
		const target = expectedNoteTarget(item);
		if (!target) return undefined;
		targets.push(target);
	}
	return targets;
}

function evaluateNoteSetTargets(
	selected: readonly SpelledNote[],
	targets: readonly ExpectedNoteTarget[]
): BuilderAnswerEvaluation {
	if (selected.length !== targets.length) return finish([{ id: 'notes', correct: false }]);
	if (targets.every((target) => target.midi !== undefined)) {
		const selectedMidis = selected.map((note) => note.midi).sort((left, right) => left - right);
		const expectedMidis = targets
			.map((target) => target.midi as number)
			.sort((left, right) => left - right);
		const correct = selectedMidis.every((midi, index) => midi === expectedMidis[index]);
		return finish([{ id: 'notes', correct }]);
	}
	const selectedPitchClasses = selected
		.map((note) => note.pitchClass)
		.sort((left, right) => left - right);
	const expectedPitchClasses = targets
		.map((target) => target.pitchClass)
		.sort((left, right) => left - right);
	const correct = selectedPitchClasses.every(
		(pitchClass, index) => pitchClass === expectedPitchClasses[index]
	);
	return finish([{ id: 'notes', correct }]);
}

function evaluateIntervalNature(
	selected: readonly SpelledNote[],
	natureId: string
): BuilderAnswerEvaluation | undefined {
	const nature = intervalNatureFromId(natureId);
	if (!nature) return undefined;
	const expectedSemitones = Math.abs(intervalSemitones(nature));
	const semitones = Math.abs(selected[0].midi - selected[1].midi);
	return finish([{ id: 'interval', correct: semitones === expectedSemitones }]);
}

function expectedIntervalTargets(value: unknown): ExpectedNoteTarget[] | undefined {
	if (typeof value === 'string') return undefined;
	if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
	const record = value as Record<string, unknown>;
	if (Array.isArray(record.noteIds)) return expectedNoteSetTargets(record.noteIds);
	if (record.root !== undefined && record.second !== undefined) {
		const root = expectedNoteTarget(record.root);
		const second = expectedNoteTarget(record.second);
		return root && second ? [root, second] : undefined;
	}
	return undefined;
}

type ExpectedChordTarget = { midis?: number[]; pitchClasses: number[] };

function expectedChordTarget(value: unknown): ExpectedChordTarget | undefined {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
	const record = value as Record<string, unknown>;
	if (Array.isArray(record.noteIds)) {
		const targets = expectedNoteSetTargets(record.noteIds);
		if (!targets) return undefined;
		if (targets.every((target) => target.midi !== undefined)) {
			return {
				midis: targets.map((target) => target.midi as number).sort((left, right) => left - right),
				pitchClasses: targets.map((target) => target.pitchClass)
			};
		}
		return { pitchClasses: targets.map((target) => target.pitchClass) };
	}
	const rootText = typeof record.root === 'string' ? record.root : undefined;
	const quality = record.quality;
	if (!rootText || !isChordType(quality)) return undefined;
	const root = parseChordRoot(rootText);
	if (!root) return undefined;
	const rootPitchClass = pitchClassFor(root.letter, root.accidental);
	const pitchClasses = getChordType(quality).intervals.map(
		(interval) => (((rootPitchClass + interval) % 12) + 12) % 12
	);
	return {
		pitchClasses: pitchClasses.sort((left, right) => left - right)
	};
}

function evaluateChordTarget(
	selected: readonly SpelledNote[],
	target: ExpectedChordTarget
): BuilderAnswerEvaluation {
	const expectedCount = target.midis?.length ?? target.pitchClasses.length;
	if (selected.length < expectedCount) return unanswered();
	if (selected.length > expectedCount) return finish([{ id: 'notes', correct: false }]);
	if (target.midis) {
		const selectedMidis = selected.map((note) => note.midi).sort((left, right) => left - right);
		const correct = selectedMidis.every((midi, index) => midi === target.midis?.[index]);
		return finish([{ id: 'notes', correct }]);
	}
	const selectedPitchClasses = selected
		.map((note) => note.pitchClass)
		.sort((left, right) => left - right);
	const expected = [...target.pitchClasses].sort((left, right) => left - right);
	const correct = selectedPitchClasses.every((pitchClass, index) => pitchClass === expected[index]);
	return finish([{ id: 'notes', correct }]);
}

function evaluateGeneratedInterval(
	selected: readonly SpelledNote[],
	object: Extract<MusicalObject, { kind: 'interval' }>
): BuilderAnswerEvaluation {
	if (selected.length !== 2) return finish([{ id: 'interval', correct: false }]);
	const expected = [object.root.midi, object.second.midi].sort((left, right) => left - right);
	const actual = selected.map((note) => note.midi).sort((left, right) => left - right);
	const correct = actual.every((midi, index) => midi === expected[index]);
	return finish([{ id: 'interval', correct }]);
}

function evaluateGeneratedChord(
	selected: readonly SpelledNote[],
	object: Extract<MusicalObject, { kind: 'chord' }>
): BuilderAnswerEvaluation {
	const expectedNotes = object.chord.inversionNotes.map((note) => note.id);
	const expectedMidis = sortedMidis(expectedNotes) ?? [];
	if (selected.length < expectedMidis.length) return unanswered();
	if (selected.length > expectedMidis.length) return finish([{ id: 'notes', correct: false }]);
	const actual = selected.map((note) => note.midi).sort((left, right) => left - right);
	const correct = actual.every((midi, index) => midi === expectedMidis[index]);
	return finish([{ id: 'notes', correct }]);
}

/**
 * Evaluates a Builder answer (a pitched note id or list of pitched note ids)
 * against a Question. Generated questions compare the complete pitched object
 * (including octave); authored fallbacks derive from the expected answer shape.
 */
export function evaluateBuilderQuestionAnswer(
	question: BuilderAnswerQuestion,
	answer: unknown
): BuilderAnswerEvaluation | undefined {
	const control = question.answerControl;
	if (!control || !isBuilderAnswerControl(control) || !isAnswerControlId(control)) return undefined;
	if (answer === undefined || answer === null || answer === '') return unanswered();
	const rawIds = rawBuilderIds(answer);
	if (!rawIds || rawIds.length === 0) return unanswered();
	const selected: SpelledNote[] = [];
	for (const id of rawIds) {
		const spelled = spelledNoteFromId(id);
		if (!spelled) return unanswered();
		selected.push(spelled);
	}
	if (new Set(rawIds).size !== rawIds.length) return unanswered();

	const generated = question.generated?.object;
	if (control === 'note-builder') {
		if (selected.length !== 1) return finish([{ id: 'note', correct: false }]);
		if (generated?.kind === 'note') {
			return finish([{ id: 'note', correct: selected[0].midi === generated.note.midi }]);
		}
		if (question.expectedAnswer.type === 'note' || question.expectedAnswer.type === 'choice') {
			const target = expectedNoteTarget(question.expectedAnswer.value);
			if (!target) return undefined;
			return evaluateNoteTarget(selected[0], target);
		}
		if (question.expectedAnswer.type === 'note-set') {
			const targets = expectedNoteSetTargets(question.expectedAnswer.value);
			if (!targets) return undefined;
			return evaluateNoteSetTargets(selected, targets);
		}
		return undefined;
	}

	if (control === 'interval-builder') {
		if (selected.length !== 2) {
			return selected.length < 2 ? unanswered() : finish([{ id: 'interval', correct: false }]);
		}
		if (generated?.kind === 'interval') return evaluateGeneratedInterval(selected, generated);
		if (question.expectedAnswer.type === 'choice') {
			const natureId = String(question.expectedAnswer.value);
			return evaluateIntervalNature(selected, natureId) ?? undefined;
		}
		if (question.expectedAnswer.type === 'interval') {
			if (typeof question.expectedAnswer.value === 'string') {
				return evaluateIntervalNature(selected, question.expectedAnswer.value) ?? undefined;
			}
			if (
				question.expectedAnswer.value &&
				typeof question.expectedAnswer.value === 'object' &&
				!Array.isArray(question.expectedAnswer.value)
			) {
				const record = question.expectedAnswer.value as Record<string, unknown>;
				if (typeof record.natureId === 'string') {
					return evaluateIntervalNature(selected, record.natureId) ?? undefined;
				}
			}
			const targets = expectedIntervalTargets(question.expectedAnswer.value);
			if (!targets) return undefined;
			return evaluateNoteSetTargets(selected, targets);
		}
		if (question.expectedAnswer.type === 'note-set') {
			const targets = expectedNoteSetTargets(question.expectedAnswer.value);
			if (!targets) return undefined;
			return evaluateNoteSetTargets(selected, targets);
		}
		return undefined;
	}

	if (generated?.kind === 'chord') return evaluateGeneratedChord(selected, generated);
	if (question.expectedAnswer.type === 'chord') {
		const target = expectedChordTarget(question.expectedAnswer.value);
		if (!target) return undefined;
		return evaluateChordTarget(selected, target);
	}
	if (question.expectedAnswer.type === 'note-set') {
		const targets = expectedNoteSetTargets(question.expectedAnswer.value);
		if (!targets) return undefined;
		if (targets.every((target) => target.midi !== undefined)) {
			const expectedMidis = targets
				.map((target) => target.midi as number)
				.sort((left, right) => left - right);
			if (selected.length < expectedMidis.length) return unanswered();
			if (selected.length > expectedMidis.length) {
				return finish([{ id: 'notes', correct: false }]);
			}
			const actual = selected.map((note) => note.midi).sort((left, right) => left - right);
			const correct = actual.every((midi, index) => midi === expectedMidis[index]);
			return finish([{ id: 'notes', correct }]);
		}
		return evaluateNoteSetTargets(selected, targets);
	}
	return undefined;
}
