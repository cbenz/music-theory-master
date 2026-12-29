import {
	getAnswerControlDefinition,
	isAnswerControlCompatible,
	isAnswerControlId,
	isBuilderAnswerControl,
	isDictationAnswerControl,
	isSelectorAnswerControl,
	type AnswerControlId
} from './answer-controls';
import { getBuilderCardinality, type BuilderAnswerControlId } from './builders';
import { isChordType, parseChordRoot } from './chords';
import { writtenRhythmDictationExpectedEvents } from './dictation';
import { intervalNatureFromId, parseSpelledNoteName, spelledNoteFromId } from './intervals';
import { isNoteName } from './notes';
import { getAuditoryComparison, isNotePitchRelation } from './note-pitch';
import { getAllowedAnswerControls } from './object-properties';
import { getQuestionClassification } from './questions';
import { validateSelectorAnswerShape, parseNoteSelection } from './selector-answers';
import type { Question } from './catalog';
import type { GeneratorKind } from './object-generators';
import type { ValidationIssue } from './types';

function issue(code: string, message: string, path?: string): ValidationIssue {
	return { code, message, ...(path ? { path } : {}) };
}

const CHOICE_ANSWER_TYPES = new Set([
	'choice',
	'note-relation',
	'auditory-comparison',
	'pitch-comparison'
]);

function validateChoiceSelectorShape(question: Question, path: string): ValidationIssue[] {
	const expected = question.expectedAnswer;
	if (!expected || typeof expected.type !== 'string' || !CHOICE_ANSWER_TYPES.has(expected.type)) {
		return [
			issue(
				'invalid-choice-answer',
				`Question expected answer shape does not match choice-selector`,
				`${path}.expectedAnswer`
			)
		];
	}
	const issues: ValidationIssue[] = [];
	if (expected.type === 'note-relation') {
		if (!isNotePitchRelation(expected.value)) {
			issues.push(
				issue(
					'invalid-choice-answer',
					'note-relation expected answer must be higher or lower',
					`${path}.expectedAnswer`
				)
			);
		}
	} else if (expected.type === 'auditory-comparison') {
		if (!getAuditoryComparison(question)) {
			issues.push(
				issue(
					'invalid-choice-answer',
					'auditory-comparison expected answer needs two pitched notes',
					`${path}.expectedAnswer`
				)
			);
		}
	} else if (expected.value === undefined || expected.value === null || expected.value === '') {
		issues.push(
			issue(
				'invalid-choice-answer',
				'choice-selector expected answer needs a value',
				`${path}.expectedAnswer`
			)
		);
	}
	const parameters = question.parameters;
	if (parameters?.kind === 'visual-comparison' && parameters.surface !== 'keyboard') {
		const options = parameters.options;
		if (!Array.isArray(options) || options.length < 2) {
			issues.push(
				issue(
					'invalid-choice-answer',
					'visual comparison with note buttons needs at least two options',
					`${path}.parameters.options`
				)
			);
		}
	}
	return issues;
}

function validateNumberInputShape(question: Question, path: string): ValidationIssue[] {
	const expected = question.expectedAnswer;
	if (
		!expected ||
		expected.type !== 'number' ||
		typeof expected.value !== 'number' ||
		!Number.isFinite(expected.value)
	) {
		return [
			issue(
				'invalid-number-answer',
				'Question expected answer shape does not match number-input',
				`${path}.expectedAnswer`
			)
		];
	}
	return [];
}

function isPitchedNoteTarget(value: unknown): boolean {
	if (typeof value === 'string') return spelledNoteFromId(value.trim()) !== undefined;
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
	const record = value as Record<string, unknown>;
	if (typeof record.id === 'string' && spelledNoteFromId(record.id.trim())) return true;
	if (typeof record.name === 'string') {
		const parsed = parseSpelledNoteName(record.name.trim());
		const letter = parsed?.letter ?? (isNoteName(record.name) ? record.name : undefined);
		if (!letter) return false;
		return typeof record.octave === 'number' && Number.isInteger(record.octave);
	}
	return false;
}

function validateIntervalExpected(value: unknown): boolean {
	if (typeof value === 'string') return intervalNatureFromId(value) !== undefined;
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
	const record = value as Record<string, unknown>;
	if (typeof record.natureId === 'string')
		return intervalNatureFromId(record.natureId) !== undefined;
	if (Array.isArray(record.noteIds)) {
		return record.noteIds.length === 2 && record.noteIds.every(isPitchedNoteTarget);
	}
	if (record.root !== undefined && record.second !== undefined) {
		return isPitchedNoteTarget(record.root) && isPitchedNoteTarget(record.second);
	}
	return false;
}

function validateChordExpected(value: unknown): boolean {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
	const record = value as Record<string, unknown>;
	if (Array.isArray(record.noteIds)) {
		return record.noteIds.length > 0 && record.noteIds.every(isPitchedNoteTarget);
	}
	if (typeof record.root === 'string' && isChordType(record.quality)) {
		return parseChordRoot(record.root) !== undefined;
	}
	if (record.root && typeof record.root === 'object' && isChordType(record.quality)) {
		const root = record.root as Record<string, unknown>;
		if (typeof root.name !== 'string') return false;
		return parseNoteSelection(root) !== undefined;
	}
	return false;
}

function validateNoteDictationAnswerShape(question: Question, path: string): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	const generated = question.generated?.object;
	if (generated && generated.kind !== 'note-dictation') {
		return [
			issue(
				'incompatible-answer-control',
				`Answer control note-dictation does not apply to ${generated.kind} objects`,
				`${path}.answerControl`
			)
		];
	}
	const expected = question.expectedAnswer;
	if (
		!expected ||
		expected.type !== 'note-dictation' ||
		!Array.isArray(expected.value) ||
		expected.value.length < 2 ||
		!expected.value.every(
			(item) => typeof item === 'string' && spelledNoteFromId(item.trim()) !== undefined
		)
	) {
		issues.push(
			issue(
				'invalid-dictation-answer',
				'Question expected answer shape does not match note-dictation',
				`${path}.expectedAnswer`
			)
		);
	}
	return issues;
}

function validateWrittenRhythmDictationAnswerShape(
	question: Question,
	path: string
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	const generated = question.generated?.object;
	if (generated && generated.kind !== 'written-rhythm-dictation') {
		return [
			issue(
				'incompatible-answer-control',
				`Answer control written-rhythm-dictation does not apply to ${generated.kind} objects`,
				`${path}.answerControl`
			)
		];
	}
	const expected = question.expectedAnswer;
	const events =
		expected?.type === 'written-rhythm-dictation'
			? writtenRhythmDictationExpectedEvents(question)
			: [];
	const shapeValid =
		expected?.type === 'written-rhythm-dictation' &&
		Array.isArray(expected.value) &&
		expected.value.length >= 2 &&
		events.length === expected.value.length &&
		events.every(
			(event, index) =>
				Number.isInteger(event.start) &&
				event.start >= 0 &&
				(event.duration === 1 || event.duration === 2) &&
				(index === 0
					? event.start === 0
					: event.start >= events[index - 1].start + events[index - 1].duration)
		);
	if (!shapeValid) {
		issues.push(
			issue(
				'invalid-dictation-answer',
				'Question expected answer shape does not match written-rhythm-dictation',
				`${path}.expectedAnswer`
			)
		);
	}
	return issues;
}

function validateTappedRhythmDictationAnswerShape(
	question: Question,
	path: string
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	const generated = question.generated?.object;
	if (
		generated &&
		generated.kind !== 'tapped-rhythm-dictation' &&
		generated.kind !== 'written-rhythm-dictation'
	) {
		return [
			issue(
				'incompatible-answer-control',
				`Answer control tapped-rhythm-dictation does not apply to ${generated.kind} objects`,
				`${path}.answerControl`
			)
		];
	}
	const expected = question.expectedAnswer;
	const value = expected?.type === 'tapped-rhythm-dictation' ? expected.value : undefined;
	const shapeValid =
		expected?.type === 'tapped-rhythm-dictation' &&
		Array.isArray(value) &&
		value.length >= 2 &&
		value.every(
			(item, index) =>
				typeof item === 'number' &&
				Number.isFinite(item) &&
				item >= 0 &&
				(index === 0 ? item === 0 : item > (value[index - 1] as number))
		);
	if (!shapeValid) {
		issues.push(
			issue(
				'invalid-dictation-answer',
				'Question expected answer shape does not match tapped-rhythm-dictation',
				`${path}.expectedAnswer`
			)
		);
	}
	return issues;
}

function validateLongRhythmDictationAnswerShape(
	question: Question,
	path: string
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	const generated = question.generated?.object;
	if (generated && generated.kind !== 'long-rhythm-dictation') {
		return [
			issue(
				'incompatible-answer-control',
				`Answer control long-rhythm-dictation does not apply to ${generated.kind} objects`,
				`${path}.answerControl`
			)
		];
	}
	const expected = question.expectedAnswer;
	const value = expected?.type === 'long-rhythm-dictation' ? expected.value : undefined;
	const shapeValid =
		expected?.type === 'long-rhythm-dictation' &&
		Array.isArray(value) &&
		value.length >= 12 &&
		value.every(
			(item, index) =>
				typeof item === 'number' &&
				Number.isFinite(item) &&
				item >= 0 &&
				(index === 0 ? item === 0 : item > (value[index - 1] as number))
		);
	if (!shapeValid) {
		issues.push(
			issue(
				'invalid-dictation-answer',
				'Question expected answer shape does not match long-rhythm-dictation',
				`${path}.expectedAnswer`
			)
		);
	}
	return issues;
}

function validateBuilderAnswerShape(
	control: BuilderAnswerControlId,
	question: Question,
	path: string
): ValidationIssue[] {
	const expected = question.expectedAnswer;
	const generated = question.generated?.object;
	const definition = getAnswerControlDefinition(control);
	if (generated && definition.generatorKind && generated.kind !== definition.generatorKind) {
		return [
			issue(
				'incompatible-answer-control',
				`Answer control ${control} does not apply to ${generated.kind} objects`,
				`${path}.answerControl`
			)
		];
	}
	if (!expected || typeof expected.type !== 'string') {
		return [
			issue(
				'invalid-builder-answer',
				`Builder ${control} needs an expected answer`,
				`${path}.expectedAnswer`
			)
		];
	}
	let valid = false;
	if (control === 'note-builder') {
		if (expected.type === 'note' || expected.type === 'note-relation') valid = true;
		else if (expected.type === 'choice' && typeof expected.value === 'string') {
			valid = parseNoteSelection(expected.value) !== undefined;
		} else if (expected.type === 'note-set') {
			valid = Array.isArray(expected.value) && expected.value.every(isPitchedNoteTarget);
		}
	} else if (control === 'interval-builder') {
		if (expected.type === 'choice' || expected.type === 'interval') {
			valid = validateIntervalExpected(expected.value);
		} else if (expected.type === 'note-set') {
			valid = Array.isArray(expected.value) && expected.value.length === 2;
			if (valid) {
				valid = (expected.value as unknown[]).every(isPitchedNoteTarget);
			}
		}
	} else {
		if (expected.type === 'chord') valid = validateChordExpected(expected.value);
		else if (expected.type === 'note-set') {
			const cardinality = getBuilderCardinality('chord-builder', {
				chordCardinality:
					typeof question.parameters?.chordCardinality === 'number'
						? question.parameters.chordCardinality
						: undefined
			});
			valid =
				Array.isArray(expected.value) &&
				expected.value.length === cardinality &&
				expected.value.every(isPitchedNoteTarget);
		}
	}
	if (!valid) {
		return [
			issue(
				'invalid-builder-answer',
				`Question expected answer shape does not match ${control}`,
				`${path}.expectedAnswer`
			)
		];
	}
	return [];
}

export function validateQuestionAnswerShape(
	question: Pick<
		Question,
		| 'answerControl'
		| 'expectedAnswer'
		| 'parameters'
		| 'generated'
		| 'representations'
		| 'typeLabel'
		| 'format'
		| 'perception'
		| 'production'
	>,
	path: string
): ValidationIssue[] {
	const control = question.answerControl;
	if (!isAnswerControlId(control)) return [];
	const issues: ValidationIssue[] = [];
	const representations = Array.isArray(question.representations) ? question.representations : [];
	if (
		representations.length > 0 &&
		!representations.some((representation) => isAnswerControlCompatible(control, representation))
	) {
		issues.push(
			issue(
				'incompatible-answer-control-representation',
				`Answer control ${control} has no compatible representation in the Question`,
				`${path}.answerControl`
			)
		);
	}
	if (isSelectorAnswerControl(control)) {
		issues.push(...validateSelectorAnswerShape(question, path));
		if (control === 'note-selector' && question.expectedAnswer.type === 'choice') {
			// Note selectors only accept note-shaped expected answers; a choice answer
			// must use the explicit choice-selector control.
			issues.push(
				issue(
					'invalid-selector-answer',
					'Question expected answer shape does not match note-selector',
					`${path}.expectedAnswer`
				)
			);
		}
	} else if (isBuilderAnswerControl(control)) {
		issues.push(
			...validateBuilderAnswerShape(control as BuilderAnswerControlId, question as Question, path)
		);
	} else if (isDictationAnswerControl(control)) {
		issues.push(
			...(control === 'long-rhythm-dictation'
				? validateLongRhythmDictationAnswerShape(question as Question, path)
				: control === 'tapped-rhythm-dictation'
					? validateTappedRhythmDictationAnswerShape(question as Question, path)
					: control === 'written-rhythm-dictation'
						? validateWrittenRhythmDictationAnswerShape(question as Question, path)
						: validateNoteDictationAnswerShape(question as Question, path))
		);
	} else if (control === 'choice-selector') {
		issues.push(...validateChoiceSelectorShape(question as Question, path));
	} else if (control === 'number-input') {
		issues.push(...validateNumberInputShape(question as Question, path));
	}

	const classification = getQuestionClassification(question as Question);
	if (classification.object) {
		const allowed = getAllowedAnswerControls(classification.object);
		if (!allowed.includes(control)) {
			issues.push(
				issue(
					'incompatible-answer-control',
					`Question Answer control ${control} does not apply to ${classification.object} objects`,
					`${path}.answerControl`
				)
			);
		}
	}
	return issues;
}

/**
 * Response contracts that were introduced with the v3 Answer control model
 * must always declare an Answer control; legacy migrated draft Questions
 * without one remain readable until they are re-authored.
 */
export function requiresExplicitAnswerControl(
	question: Pick<Question, 'answerControl' | 'expectedAnswer' | 'parameters'>
): boolean {
	const kind = question.parameters?.kind;
	if (
		kind === 'auditory-comparison' ||
		kind === 'visual-comparison' ||
		kind === 'note-construction'
	) {
		return true;
	}
	return (
		question.expectedAnswer?.type === 'note-relation' ||
		question.expectedAnswer?.type === 'auditory-comparison'
	);
}

export function validateQuestionAnswerContract(
	question: Pick<
		Question,
		| 'answerControl'
		| 'expectedAnswer'
		| 'parameters'
		| 'generated'
		| 'representations'
		| 'typeLabel'
		| 'format'
		| 'perception'
		| 'production'
	>,
	path: string
): ValidationIssue[] {
	if (question.answerControl === undefined) {
		if (requiresExplicitAnswerControl(question)) {
			return [
				issue(
					'missing-answer-control',
					'Question must declare its Answer control response contract',
					`${path}.answerControl`
				)
			];
		}
		return [];
	}
	if (!isAnswerControlId(question.answerControl)) {
		return [
			issue(
				'invalid-answer-control',
				`Question uses unknown Answer control ${JSON.stringify(question.answerControl) ?? 'unknown'}`,
				`${path}.answerControl`
			)
		];
	}
	return validateQuestionAnswerShape(question, path);
}

export function answerControlSupportsFormat(
	control: AnswerControlId,
	kind: GeneratorKind,
	format: 'identify' | 'discriminate' | 'construct' | 'fix'
): boolean {
	if (format === 'discriminate') return control === 'choice-selector';
	switch (kind) {
		case 'note':
			return control === 'note-selector' || control === 'note-builder';
		case 'interval':
			return control === 'interval-selector' || control === 'interval-builder';
		case 'chord':
			return control === 'chord-selector' || control === 'chord-builder';
		case 'duration':
			return control === 'choice-selector';
		case 'frequency':
			return control === 'number-input';
		case 'note-dictation':
			return format === 'construct' && control === 'note-dictation';
		case 'written-rhythm-dictation':
			return (
				format === 'construct' &&
				(control === 'written-rhythm-dictation' || control === 'tapped-rhythm-dictation')
			);
		case 'tapped-rhythm-dictation':
			return format === 'construct' && control === 'tapped-rhythm-dictation';
		case 'long-rhythm-dictation':
			return format === 'construct' && control === 'long-rhythm-dictation';
	}
}
