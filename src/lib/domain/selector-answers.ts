import { isChordType, type ChordType } from './chords';
import {
	intervalNatureFromId,
	isIntervalQualityCompatible,
	type IntervalQuality,
	type SimpleIntervalNumber
} from './intervals';
import { isNoteName, type NoteName } from './notes';
import type { ValidationIssue } from './types';

export type SelectorAnswerControlId = 'note-selector' | 'interval-selector' | 'chord-selector';

export const NOTE_SELECTOR_COMPONENTS = ['letter', 'accidental'] as const;
export const INTERVAL_SELECTOR_COMPONENTS = ['number', 'quality'] as const;
export const CHORD_SELECTOR_COMPONENTS = ['root', 'quality'] as const;

export type NoteSelectorComponent = (typeof NOTE_SELECTOR_COMPONENTS)[number];
export type IntervalSelectorComponent = (typeof INTERVAL_SELECTOR_COMPONENTS)[number];
export type ChordSelectorComponent = (typeof CHORD_SELECTOR_COMPONENTS)[number];
export type SelectorComponent =
	NoteSelectorComponent | IntervalSelectorComponent | ChordSelectorComponent;

export type ParsedNoteSelection = { name?: NoteName; accidental?: number };
export type ParsedIntervalSelection = {
	number?: SimpleIntervalNumber;
	quality?: IntervalQuality;
};
export type ParsedChordSelection = {
	root?: ParsedNoteSelection;
	quality?: ChordType;
};

export const INTERVAL_QUALITIES: readonly IntervalQuality[] = [
	'perfect',
	'major',
	'minor',
	'augmented',
	'diminished'
];

export function normalizeAccidentalValue(value: unknown): number | null {
	if (typeof value === 'number') {
		return Number.isInteger(value) && value >= -2 && value <= 2 ? value : null;
	}
	if (value === undefined || value === null || value === '') return 0;
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	if (trimmed === 'natural' || trimmed === '♮') return 0;
	if (trimmed === 'flat' || trimmed === 'b' || trimmed === '♭') return -1;
	if (trimmed === 'sharp' || trimmed === '#' || trimmed === '♯') return 1;
	const match = /^(#+|b+)$/.exec(trimmed);
	if (!match) return null;
	const amount = trimmed.length;
	return trimmed.startsWith('#') ? amount : -amount;
}

export function parseNoteSelection(value: unknown): ParsedNoteSelection | undefined {
	if (typeof value === 'string') {
		const trimmed = value.trim();
		const match = /^([A-G])(#*|b*|♯*|♭*)?$/.exec(trimmed);
		if (!match) return undefined;
		const name = match[1];
		if (!isNoteName(name)) return undefined;
		const suffix = match[2] ?? '';
		const accidental = suffix === '' ? 0 : normalizeAccidentalValue(suffix);
		if (accidental === null) return undefined;
		return { name, accidental };
	}
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
	const record = value as Record<string, unknown>;
	const parsed: ParsedNoteSelection = {};
	if (record.name !== undefined && record.name !== null) {
		if (typeof record.name !== 'string' || !isNoteName(record.name)) return undefined;
		parsed.name = record.name;
	}
	if (record.accidental !== undefined && record.accidental !== null) {
		const accidental = normalizeAccidentalValue(record.accidental);
		if (accidental === null) return undefined;
		parsed.accidental = accidental;
	}
	if (parsed.name === undefined && parsed.accidental === undefined) return undefined;
	return parsed;
}

export function parseIntervalSelection(value: unknown): ParsedIntervalSelection | undefined {
	if (typeof value === 'string') {
		const nature = intervalNatureFromId(value.trim());
		return nature ? { number: nature.number, quality: nature.quality } : undefined;
	}
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
	const record = value as Record<string, unknown>;
	const parsed: ParsedIntervalSelection = {};
	if (record.number !== undefined && record.number !== null) {
		if (
			typeof record.number !== 'number' ||
			!Number.isInteger(record.number) ||
			record.number < 1 ||
			record.number > 8
		) {
			return undefined;
		}
		parsed.number = record.number as SimpleIntervalNumber;
	}
	if (record.quality !== undefined && record.quality !== null) {
		if (
			typeof record.quality !== 'string' ||
			!INTERVAL_QUALITIES.includes(record.quality as IntervalQuality)
		) {
			return undefined;
		}
		parsed.quality = record.quality as IntervalQuality;
	}
	if (parsed.number === undefined && parsed.quality === undefined) return undefined;
	return parsed;
}

export function isValidIntervalSelection(selection: ParsedIntervalSelection): boolean {
	if (selection.number !== undefined && selection.quality !== undefined) {
		return isIntervalQualityCompatible(selection.number, selection.quality);
	}
	return selection.number !== undefined || selection.quality !== undefined;
}

export function parseChordSelection(value: unknown): ParsedChordSelection | undefined {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
	const record = value as Record<string, unknown>;
	const parsed: ParsedChordSelection = {};
	if (record.root !== undefined && record.root !== null) {
		const root = parseNoteSelection(record.root);
		if (!root) return undefined;
		parsed.root = root;
	}
	if (record.quality !== undefined && record.quality !== null) {
		if (typeof record.quality !== 'string' || !isChordType(record.quality)) return undefined;
		parsed.quality = record.quality;
	}
	if (parsed.root === undefined && parsed.quality === undefined) return undefined;
	return parsed;
}

export function parseExpectedChordSelection(
	value: unknown
): { root?: { name: NoteName; accidental: number }; quality?: ChordType } | undefined {
	const parsed = parseChordSelection(value);
	if (!parsed) return undefined;
	const result: { root?: { name: NoteName; accidental: number }; quality?: ChordType } = {};
	if (parsed.root) {
		if (!parsed.root.name) return undefined;
		result.root = {
			name: parsed.root.name,
			accidental: parsed.root.accidental ?? 0
		};
	}
	if (parsed.quality) result.quality = parsed.quality;
	return result;
}

export function getSelectorComponentIds(control: SelectorAnswerControlId): readonly string[] {
	switch (control) {
		case 'note-selector':
			return NOTE_SELECTOR_COMPONENTS;
		case 'interval-selector':
			return INTERVAL_SELECTOR_COMPONENTS;
		case 'chord-selector':
			return CHORD_SELECTOR_COMPONENTS;
	}
}

export function isSelectorComponent(
	control: SelectorAnswerControlId,
	value: unknown
): value is SelectorComponent {
	return typeof value === 'string' && getSelectorComponentIds(control).includes(value);
}

export function isSelectorAnswerControlId(value: unknown): value is SelectorAnswerControlId {
	return value === 'note-selector' || value === 'interval-selector' || value === 'chord-selector';
}

export function getRequestedSelectorComponents(
	control: SelectorAnswerControlId,
	parameters: Record<string, unknown> | undefined
): string[] | undefined {
	const components = parameters?.components;
	if (!Array.isArray(components) || components.length === 0) return undefined;
	const allowed = getSelectorComponentIds(control);
	const filtered = components.filter(
		(component): component is string => typeof component === 'string' && allowed.includes(component)
	);
	return filtered.length > 0 && filtered.length === components.length ? filtered : undefined;
}

function issue(code: string, message: string, path?: string): ValidationIssue {
	return { code, message, ...(path ? { path } : {}) };
}

export function validateSelectorComponents(
	control: SelectorAnswerControlId,
	parameters: Record<string, unknown> | undefined,
	path: string
): ValidationIssue[] {
	if (!parameters || parameters.components === undefined) return [];
	const components = parameters.components;
	const allowed = getSelectorComponentIds(control);
	if (
		!Array.isArray(components) ||
		components.length === 0 ||
		components.some((component) => typeof component !== 'string' || !allowed.includes(component))
	) {
		return [
			issue(
				'invalid-selector-components',
				`Selector ${control} expects components among ${allowed.join(', ')}`,
				`${path}.components`
			)
		];
	}
	const unique = new Set(components);
	if (unique.size !== components.length) {
		return [
			issue(
				'invalid-selector-components',
				`Selector ${control} lists a component more than once`,
				`${path}.components`
			)
		];
	}
	return [];
}

export function validateSelectorAnswerShape(
	question: {
		answerControl?: unknown;
		expectedAnswer?: { type?: unknown; value?: unknown };
		parameters?: Record<string, unknown>;
	},
	path: string
): ValidationIssue[] {
	if (!isSelectorAnswerControlId(question.answerControl)) return [];
	const control = question.answerControl;
	const issues = validateSelectorComponents(control, question.parameters, path);
	const expected = question.expectedAnswer;
	if (!expected || typeof expected.type !== 'string') {
		return [
			...issues,
			issue(
				'invalid-selector-answer',
				`Selector ${control} needs an expected answer`,
				`${path}.expectedAnswer`
			)
		];
	}

	const available: string[] = [];
	let valid = false;
	if (control === 'note-selector') {
		if (expected.type !== 'note') {
			valid = false;
		} else {
			const parsed = parseNoteSelection(expected.value);
			if (parsed) {
				valid = true;
				if (parsed.name !== undefined) available.push('letter');
				if (parsed.accidental !== undefined) available.push('accidental');
			}
		}
	} else if (control === 'interval-selector') {
		if (expected.type === 'interval' || expected.type === 'choice') {
			const parsed = parseIntervalSelection(expected.value);
			if (parsed && isValidIntervalSelection(parsed)) {
				valid = true;
				if (parsed.number !== undefined) available.push('number');
				if (parsed.quality !== undefined) available.push('quality');
			}
		}
	} else if (control === 'chord-selector') {
		if (expected.type === 'chord') {
			const parsed = parseExpectedChordSelection(expected.value);
			if (parsed) {
				valid = true;
				if (parsed.root !== undefined) available.push('root');
				if (parsed.quality !== undefined) available.push('quality');
			}
		}
	}

	if (!valid) {
		return [
			...issues,
			issue(
				'invalid-selector-answer',
				`Question expected answer shape does not match ${control}`,
				`${path}.expectedAnswer`
			)
		];
	}
	const requested = getRequestedSelectorComponents(control, question.parameters);
	if (requested) {
		const missing = requested.filter((component) => !available.includes(component));
		if (missing.length > 0) {
			issues.push(
				issue(
					'invalid-selector-components',
					`Selector ${control} requests missing component(s): ${missing.join(', ')}`,
					`${path}.parameters.components`
				)
			);
		}
	}
	return issues;
}
