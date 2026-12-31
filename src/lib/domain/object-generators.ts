import { CHORD_ROOTS, CHORD_TYPE_IDS, buildChord, isChordType, parseChordRoot } from './chords';
import {
	INTERVAL_NATURES,
	constructInterval,
	createSpelledNote,
	intervalNatureFromId,
	intervalNatureId,
	intervalSemitones,
	spelledNoteFromId,
	type IntervalNature,
	type IntervalQuality,
	type SimpleIntervalNumber,
	type SpelledNote
} from './intervals';
import { NOTE_NAMES, isNoteName, type NoteName } from './notes';
import {
	RHYTHM_NOTE_VALUES,
	RHYTHM_TEMPO_MAX,
	RHYTHM_TEMPO_MIN,
	rhythmValueBeats,
	rhythmValueId,
	rhythmValueSeconds,
	validateRhythmValue,
	type RhythmNoteValue,
	type RhythmValueSpec,
	type TimeSignature
} from './rhythm';
import type { Chord } from './chords';
import type { ValidationIssue } from './types';
import {
	validateLongRhythmDictationConstraints,
	validateWrittenRhythmDictationConstraints
} from './dictation';

export const GENERATOR_KINDS = [
	'note',
	'interval',
	'chord',
	'duration',
	'frequency',
	'note-dictation',
	'written-rhythm-dictation',
	'tapped-rhythm-dictation',
	'long-rhythm-dictation'
] as const;
export type GeneratorKind = (typeof GENERATOR_KINDS)[number];

export function isDictationKind(kind: GeneratorKind): boolean {
	return (
		kind === 'note-dictation' ||
		kind === 'written-rhythm-dictation' ||
		kind === 'tapped-rhythm-dictation' ||
		kind === 'long-rhythm-dictation'
	);
}

export function isRhythmDictationKind(kind: GeneratorKind): boolean {
	return (
		kind === 'written-rhythm-dictation' ||
		kind === 'tapped-rhythm-dictation' ||
		kind === 'long-rhythm-dictation'
	);
}

export const DURATION_MODIFIERS = ['plain', 'dotted', 'triplet'] as const;
export type DurationModifier = (typeof DURATION_MODIFIERS)[number];

export type NoteGeneratorConstraints = {
	letters?: NoteName[];
	accidentals?: number[];
	octaves?: number[];
};

export type IntervalGeneratorConstraints = {
	roots?: string[];
	natures?: string[];
	qualities?: IntervalQuality[];
	numbers?: SimpleIntervalNumber[];
};

export type ChordGeneratorConstraints = {
	roots?: string[];
	types?: string[];
	inversions?: number[];
	octaves?: number[];
};

export type DurationGeneratorConstraints = {
	values?: RhythmNoteValue[];
	modifiers?: DurationModifier[];
	tempos?: number[];
};

export type FrequencyGeneratorConstraints = {
	minHz?: number;
	maxHz?: number;
	stepHz?: number;
	noteIds?: string[];
};

export type NoteDictationGeneratorConstraints = {
	beats?: number;
	minNotes?: number;
	maxNotes?: number;
	octaves?: number;
	startOctave?: number;
	maxJumpDegrees?: number;
};

export type WrittenRhythmDictationGeneratorConstraints = {
	beats?: number;
	values?: RhythmNoteValue[];
};

export type TappedRhythmDictationGeneratorConstraints = WrittenRhythmDictationGeneratorConstraints;

export type LongRhythmDictationGeneratorConstraints = {
	timeSignature?: TimeSignature;
	values?: RhythmNoteValue[];
};

export type GeneratorSpec =
	| { kind: 'note'; constraints?: NoteGeneratorConstraints }
	| { kind: 'interval'; constraints?: IntervalGeneratorConstraints }
	| { kind: 'chord'; constraints?: ChordGeneratorConstraints }
	| { kind: 'duration'; constraints?: DurationGeneratorConstraints }
	| { kind: 'frequency'; constraints?: FrequencyGeneratorConstraints }
	| { kind: 'note-dictation'; constraints?: NoteDictationGeneratorConstraints }
	| { kind: 'written-rhythm-dictation'; constraints?: WrittenRhythmDictationGeneratorConstraints }
	| { kind: 'tapped-rhythm-dictation'; constraints?: TappedRhythmDictationGeneratorConstraints }
	| { kind: 'long-rhythm-dictation'; constraints?: LongRhythmDictationGeneratorConstraints };

export type NoteMusicalObject = {
	kind: 'note';
	id: string;
	note: SpelledNote;
};

export type IntervalMusicalObject = {
	kind: 'interval';
	id: string;
	root: SpelledNote;
	second: SpelledNote;
	nature: IntervalNature;
	natureId: string;
};

export type ChordMusicalObject = {
	kind: 'chord';
	id: string;
	chord: Chord;
};

export type DurationMusicalObject = {
	kind: 'duration';
	id: string;
	value: RhythmValueSpec;
	tempoBpm: number;
	beats: number;
	seconds: number;
};

export type FrequencyMusicalObject = {
	kind: 'frequency';
	id: string;
	frequencyHz: number;
};

export type NoteDictationMusicalObject = {
	kind: 'note-dictation';
	id: string;
	notes: SpelledNote[];
	beats: number;
};

export type WrittenRhythmDictationMusicalObject = {
	kind: 'written-rhythm-dictation';
	id: string;
	values: RhythmValueSpec[];
	beats: number;
};

export type TappedRhythmDictationMusicalObject = {
	kind: 'tapped-rhythm-dictation';
	id: string;
	values: RhythmValueSpec[];
	beats: number;
};

export type LongRhythmDictationSegment = {
	index: number;
	startMeasure: number;
	measureCount: number;
	startBeat: number;
	beats: number;
	values: RhythmValueSpec[];
};

export type LongRhythmDictationMusicalObject = {
	kind: 'long-rhythm-dictation';
	id: string;
	values: RhythmValueSpec[];
	beats: number;
	measures: number;
	timeSignature: TimeSignature;
	measureCapacityBeats: number;
	segmentMeasures: number;
	segments: LongRhythmDictationSegment[];
};

export type MusicalObject =
	| NoteMusicalObject
	| IntervalMusicalObject
	| ChordMusicalObject
	| DurationMusicalObject
	| FrequencyMusicalObject
	| NoteDictationMusicalObject
	| WrittenRhythmDictationMusicalObject
	| TappedRhythmDictationMusicalObject
	| LongRhythmDictationMusicalObject;

export type GeneratedQuestionMetadata = {
	templateId: string;
	object: MusicalObject;
	presented?: MusicalObject;
	candidates?: MusicalObject[];
	predicate?: DiscriminatePredicate;
};

export type DiscriminatePredicate =
	'highest' | 'lowest' | 'largest' | 'smallest' | 'longest' | 'shortest';

export const DISCRIMINATE_PREDICATES: readonly DiscriminatePredicate[] = [
	'highest',
	'lowest',
	'largest',
	'smallest',
	'longest',
	'shortest'
];

const MAX_FREQUENCY_CANDIDATES = 1000;
const INTERVAL_QUALITIES: readonly IntervalQuality[] = [
	'perfect',
	'major',
	'minor',
	'augmented',
	'diminished'
];

function issue(code: string, message: string, path?: string): ValidationIssue {
	return { code, message, ...(path ? { path } : {}) };
}

export function isGeneratorKind(value: unknown): value is GeneratorKind {
	return typeof value === 'string' && (GENERATOR_KINDS as readonly string[]).includes(value);
}

export function isDiscriminatePredicate(value: unknown): value is DiscriminatePredicate {
	return (
		typeof value === 'string' && (DISCRIMINATE_PREDICATES as readonly string[]).includes(value)
	);
}

function isNonEmptyArray<T>(value: unknown): value is T[] {
	return Array.isArray(value) && value.length > 0;
}

function validateNoteConstraints(
	constraints: NoteGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	if (constraints.letters !== undefined) {
		if (!isNonEmptyArray(constraints.letters)) {
			issues.push(
				issue('empty-constraint-list', 'Note letters cannot be empty', `${path}.letters`)
			);
		} else {
			for (const letter of constraints.letters) {
				if (!isNoteName(letter)) {
					issues.push(
						issue('invalid-note-letter', `Unknown note letter ${String(letter)}`, `${path}.letters`)
					);
				}
			}
		}
	}
	if (constraints.accidentals !== undefined) {
		if (!isNonEmptyArray(constraints.accidentals)) {
			issues.push(
				issue('empty-constraint-list', 'Note accidentals cannot be empty', `${path}.accidentals`)
			);
		} else {
			for (const accidental of constraints.accidentals) {
				if (
					typeof accidental !== 'number' ||
					!Number.isInteger(accidental) ||
					accidental < -2 ||
					accidental > 2
				) {
					issues.push(
						issue(
							'invalid-accidental',
							`Invalid accidental ${String(accidental)}; expected an integer between -2 and 2`,
							`${path}.accidentals`
						)
					);
				}
			}
		}
	}
	if (constraints.octaves !== undefined) {
		if (!isNonEmptyArray(constraints.octaves)) {
			issues.push(
				issue('empty-constraint-list', 'Note octaves cannot be empty', `${path}.octaves`)
			);
		} else {
			for (const octave of constraints.octaves) {
				if (typeof octave !== 'number' || !Number.isInteger(octave) || octave < 0 || octave > 9) {
					issues.push(
						issue(
							'invalid-octave',
							`Invalid octave ${String(octave)}; expected an integer between 0 and 9`,
							`${path}.octaves`
						)
					);
				}
			}
		}
	}
}

function validateIntervalConstraints(
	constraints: IntervalGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	if (constraints.roots !== undefined) {
		if (!isNonEmptyArray(constraints.roots)) {
			issues.push(
				issue('empty-constraint-list', 'Interval roots cannot be empty', `${path}.roots`)
			);
		} else {
			for (const root of constraints.roots) {
				if (typeof root !== 'string' || spelledNoteFromId(root) === undefined) {
					issues.push(
						issue('invalid-interval-root', `Unknown interval root ${String(root)}`, `${path}.roots`)
					);
				}
			}
		}
	}
	if (constraints.natures !== undefined) {
		if (!isNonEmptyArray(constraints.natures)) {
			issues.push(
				issue('empty-constraint-list', 'Interval natures cannot be empty', `${path}.natures`)
			);
		} else {
			for (const nature of constraints.natures) {
				if (typeof nature !== 'string' || intervalNatureFromId(nature) === undefined) {
					issues.push(
						issue(
							'invalid-interval-nature',
							`Unknown interval nature ${String(nature)}`,
							`${path}.natures`
						)
					);
				}
			}
		}
	}
	if (constraints.qualities !== undefined) {
		if (!isNonEmptyArray(constraints.qualities)) {
			issues.push(
				issue('empty-constraint-list', 'Interval qualities cannot be empty', `${path}.qualities`)
			);
		} else {
			for (const quality of constraints.qualities) {
				if (!INTERVAL_QUALITIES.includes(quality)) {
					issues.push(
						issue(
							'invalid-interval-quality',
							`Unknown interval quality ${String(quality)}`,
							`${path}.qualities`
						)
					);
				}
			}
		}
	}
	if (constraints.numbers !== undefined) {
		if (!isNonEmptyArray(constraints.numbers)) {
			issues.push(
				issue('empty-constraint-list', 'Interval numbers cannot be empty', `${path}.numbers`)
			);
		} else {
			for (const number of constraints.numbers) {
				if (!Number.isInteger(number) || number < 1 || number > 8) {
					issues.push(
						issue(
							'invalid-interval-number',
							`Invalid interval number ${String(number)}; expected 1 to 8`,
							`${path}.numbers`
						)
					);
				}
			}
		}
	}
}

function validateChordConstraints(
	constraints: ChordGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	if (constraints.roots !== undefined) {
		if (!isNonEmptyArray(constraints.roots)) {
			issues.push(issue('empty-constraint-list', 'Chord roots cannot be empty', `${path}.roots`));
		} else {
			for (const root of constraints.roots) {
				if (typeof root !== 'string' || parseChordRoot(root) === undefined) {
					issues.push(
						issue('invalid-chord-root', `Unknown chord root ${String(root)}`, `${path}.roots`)
					);
				}
			}
		}
	}
	if (constraints.types !== undefined) {
		if (!isNonEmptyArray(constraints.types)) {
			issues.push(issue('empty-constraint-list', 'Chord types cannot be empty', `${path}.types`));
		} else {
			for (const type of constraints.types) {
				if (!isChordType(type)) {
					issues.push(
						issue('invalid-chord-type', `Unknown chord type ${String(type)}`, `${path}.types`)
					);
				}
			}
		}
	}
	if (constraints.inversions !== undefined) {
		if (!isNonEmptyArray(constraints.inversions)) {
			issues.push(
				issue('empty-constraint-list', 'Chord inversions cannot be empty', `${path}.inversions`)
			);
		} else {
			for (const inversion of constraints.inversions) {
				if (
					typeof inversion !== 'number' ||
					!Number.isInteger(inversion) ||
					inversion < 0 ||
					inversion > 3
				) {
					issues.push(
						issue(
							'invalid-chord-inversion',
							`Invalid chord inversion ${String(inversion)}`,
							`${path}.inversions`
						)
					);
				}
			}
		}
	}
	if (constraints.octaves !== undefined) {
		if (!isNonEmptyArray(constraints.octaves)) {
			issues.push(
				issue('empty-constraint-list', 'Chord octaves cannot be empty', `${path}.octaves`)
			);
		} else {
			for (const octave of constraints.octaves) {
				if (typeof octave !== 'number' || !Number.isInteger(octave) || octave < 0 || octave > 8) {
					issues.push(
						issue(
							'invalid-octave',
							`Invalid octave ${String(octave)}; expected an integer between 0 and 8`,
							`${path}.octaves`
						)
					);
				}
			}
		}
	}
}

function validateDurationConstraints(
	constraints: DurationGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	if (constraints.values !== undefined) {
		if (!isNonEmptyArray(constraints.values)) {
			issues.push(
				issue('empty-constraint-list', 'Duration values cannot be empty', `${path}.values`)
			);
		} else {
			for (const value of constraints.values) {
				if (!(RHYTHM_NOTE_VALUES as readonly string[]).includes(value)) {
					issues.push(
						issue('invalid-rhythm-value', `Unknown rhythm value ${String(value)}`, `${path}.values`)
					);
				}
			}
		}
	}
	if (constraints.modifiers !== undefined) {
		if (!isNonEmptyArray(constraints.modifiers)) {
			issues.push(
				issue('empty-constraint-list', 'Duration modifiers cannot be empty', `${path}.modifiers`)
			);
		} else {
			for (const modifier of constraints.modifiers) {
				if (!(DURATION_MODIFIERS as readonly string[]).includes(modifier)) {
					issues.push(
						issue(
							'invalid-duration-modifier',
							`Unknown duration modifier ${String(modifier)}`,
							`${path}.modifiers`
						)
					);
				}
			}
		}
	}
	if (constraints.tempos !== undefined) {
		if (!isNonEmptyArray(constraints.tempos)) {
			issues.push(
				issue('empty-constraint-list', 'Duration tempos cannot be empty', `${path}.tempos`)
			);
		} else {
			for (const tempo of constraints.tempos) {
				if (
					typeof tempo !== 'number' ||
					!Number.isFinite(tempo) ||
					tempo < RHYTHM_TEMPO_MIN ||
					tempo > RHYTHM_TEMPO_MAX
				) {
					issues.push(
						issue(
							'invalid-tempo',
							`Tempo must be between ${RHYTHM_TEMPO_MIN} and ${RHYTHM_TEMPO_MAX} BPM`,
							`${path}.tempos`
						)
					);
				}
			}
		}
	}
}

function validateFrequencyConstraints(
	constraints: FrequencyGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	if (constraints.noteIds !== undefined) {
		if (!isNonEmptyArray(constraints.noteIds)) {
			issues.push(
				issue('empty-constraint-list', 'Frequency note ids cannot be empty', `${path}.noteIds`)
			);
		} else {
			for (const noteId of constraints.noteIds) {
				if (typeof noteId !== 'string' || spelledNoteFromId(noteId) === undefined) {
					issues.push(
						issue('invalid-frequency-note', `Unknown note id ${String(noteId)}`, `${path}.noteIds`)
					);
				}
			}
		}
	}
	const minHz = constraints.minHz;
	const maxHz = constraints.maxHz;
	if (minHz !== undefined && (typeof minHz !== 'number' || !Number.isFinite(minHz) || minHz <= 0)) {
		issues.push(
			issue(
				'invalid-frequency-range',
				'Minimum frequency must be a positive number',
				`${path}.minHz`
			)
		);
	}
	if (maxHz !== undefined && (typeof maxHz !== 'number' || !Number.isFinite(maxHz) || maxHz <= 0)) {
		issues.push(
			issue(
				'invalid-frequency-range',
				'Maximum frequency must be a positive number',
				`${path}.maxHz`
			)
		);
	}
	if (
		typeof minHz === 'number' &&
		typeof maxHz === 'number' &&
		Number.isFinite(minHz) &&
		Number.isFinite(maxHz) &&
		minHz > maxHz
	) {
		issues.push(
			issue(
				'invalid-frequency-range',
				'Minimum frequency must not exceed maximum frequency',
				`${path}.minHz`
			)
		);
	}
	if (
		constraints.stepHz !== undefined &&
		(typeof constraints.stepHz !== 'number' ||
			!Number.isFinite(constraints.stepHz) ||
			constraints.stepHz <= 0)
	) {
		issues.push(
			issue('invalid-frequency-step', 'Frequency step must be positive', `${path}.stepHz`)
		);
	}
}

function noteObjects(constraints: NoteGeneratorConstraints = {}): NoteMusicalObject[] {
	const letters = constraints.letters ?? [...NOTE_NAMES];
	const accidentals = constraints.accidentals ?? [0];
	const octaves = constraints.octaves ?? [4];
	const objects: NoteMusicalObject[] = [];
	for (const octave of octaves) {
		for (const letter of letters) {
			for (const accidental of accidentals) {
				const note = createSpelledNote(letter, accidental, octave);
				objects.push({ kind: 'note', id: note.id, note });
			}
		}
	}
	return objects;
}

function intervalObjects(constraints: IntervalGeneratorConstraints = {}): IntervalMusicalObject[] {
	const roots = constraints.roots ?? ['C4'];
	const natures: IntervalNature[] = constraints.natures
		? constraints.natures
				.map((id) => intervalNatureFromId(id))
				.filter((nature): nature is IntervalNature => nature !== undefined)
		: [...INTERVAL_NATURES];
	const seen = new Set<string>();
	const objects: IntervalMusicalObject[] = [];
	for (const rootId of roots) {
		const root = spelledNoteFromId(rootId);
		if (!root) continue;
		for (const nature of natures) {
			if (constraints.qualities && !constraints.qualities.includes(nature.quality)) continue;
			if (constraints.numbers && !constraints.numbers.includes(nature.number)) continue;
			const natureId = intervalNatureId(nature);
			const key = `${root.id}|${natureId}`;
			if (seen.has(key)) continue;
			seen.add(key);
			const second = constructInterval(root, nature);
			objects.push({
				kind: 'interval',
				id: `${root.id}-${natureId}-${second.id}`,
				root,
				second,
				nature,
				natureId
			});
		}
	}
	return objects;
}

function chordObjects(constraints: ChordGeneratorConstraints = {}): ChordMusicalObject[] {
	const roots = constraints.roots ?? [...CHORD_ROOTS];
	const types = constraints.types ?? [...CHORD_TYPE_IDS];
	const inversions = constraints.inversions ?? [0];
	const octaves = constraints.octaves ?? [4];
	const seen = new Set<string>();
	const objects: ChordMusicalObject[] = [];
	for (const octave of octaves) {
		for (const root of roots) {
			for (const type of types) {
				if (!isChordType(type) || parseChordRoot(root) === undefined) continue;
				for (const inversion of inversions) {
					if (!Number.isInteger(inversion) || inversion < 0) continue;
					const key = `${root}|${type}|${inversion}|${octave}`;
					if (seen.has(key)) continue;
					try {
						const chord = buildChord(root, type, inversion, octave);
						seen.add(key);
						objects.push({
							kind: 'chord',
							id: `${chord.root}|${chord.type}|${chord.inversion}|${octave}`,
							chord
						});
					} catch {
						// Inversion not valid for this chord type: skipped.
					}
				}
			}
		}
	}
	return objects;
}

function durationSpec(value: RhythmNoteValue, modifier: DurationModifier): RhythmValueSpec {
	return {
		value,
		...(modifier === 'dotted' ? { dots: 1 as const } : {}),
		...(modifier === 'triplet' ? { triplet: true } : {})
	};
}

function durationObjects(constraints: DurationGeneratorConstraints = {}): DurationMusicalObject[] {
	const values = constraints.values ?? [...RHYTHM_NOTE_VALUES];
	const modifiers = constraints.modifiers ?? ['plain'];
	const tempos = constraints.tempos ?? [60];
	const objects: DurationMusicalObject[] = [];
	for (const tempoBpm of tempos) {
		for (const value of values) {
			for (const modifier of modifiers) {
				const spec = durationSpec(value, modifier);
				if (validateRhythmValue(spec).length > 0) continue;
				const beats = rhythmValueBeats(spec);
				const seconds = rhythmValueSeconds(spec, tempoBpm);
				objects.push({
					kind: 'duration',
					id: `${rhythmValueId(spec)}@${tempoBpm}bpm`,
					value: spec,
					tempoBpm,
					beats,
					seconds
				});
			}
		}
	}
	return objects;
}

function frequencyObjects(
	constraints: FrequencyGeneratorConstraints = {}
): FrequencyMusicalObject[] {
	const frequencies: number[] = [];
	if (constraints.noteIds !== undefined) {
		for (const noteId of constraints.noteIds) {
			const note = spelledNoteFromId(noteId);
			if (note) frequencies.push(note.frequencyHz);
		}
	} else {
		const minHz = constraints.minHz ?? 220;
		const maxHz = constraints.maxHz ?? 880;
		const stepHz = constraints.stepHz ?? 110;
		if (
			!Number.isFinite(minHz) ||
			!Number.isFinite(maxHz) ||
			!Number.isFinite(stepHz) ||
			minHz <= 0 ||
			maxHz < minHz ||
			stepHz <= 0
		) {
			return [];
		}
		const count = Math.floor((maxHz - minHz) / stepHz) + 1;
		if (count > MAX_FREQUENCY_CANDIDATES) return [];
		for (let index = 0; index < count; index += 1) {
			frequencies.push(Number((minHz + index * stepHz).toPrecision(12)));
		}
	}
	const minHz = constraints.minHz;
	const maxHz = constraints.maxHz;
	const seen = new Set<string>();
	const objects: FrequencyMusicalObject[] = [];
	for (const frequencyHz of frequencies) {
		if (minHz !== undefined && frequencyHz < minHz) continue;
		if (maxHz !== undefined && frequencyHz > maxHz) continue;
		const id = `${frequencyHz}Hz`;
		if (seen.has(id)) continue;
		seen.add(id);
		objects.push({ kind: 'frequency', id, frequencyHz });
	}
	return objects;
}

function validateNoteDictationConstraints(
	constraints: NoteDictationGeneratorConstraints,
	path: string,
	issues: ValidationIssue[]
): void {
	if (
		constraints.beats !== undefined &&
		(typeof constraints.beats !== 'number' ||
			(constraints.beats !== 2 &&
				constraints.beats !== 4 &&
				constraints.beats !== 8 &&
				constraints.beats !== 16))
	) {
		issues.push(
			issue(
				'invalid-dictation-beats',
				'Note dictation beats must be 2, 4, 8 or 16',
				`${path}.beats`
			)
		);
	}
	for (const field of ['minNotes', 'maxNotes'] as const) {
		const value = constraints[field];
		if (
			value !== undefined &&
			(typeof value !== 'number' || !Number.isInteger(value) || value < 2 || value > 64)
		) {
			issues.push(
				issue(
					'invalid-dictation-count',
					`${field} must be an integer between 2 and 64`,
					`${path}.${field}`
				)
			);
		}
	}
	if (
		typeof constraints.minNotes === 'number' &&
		typeof constraints.maxNotes === 'number' &&
		Number.isInteger(constraints.minNotes) &&
		Number.isInteger(constraints.maxNotes) &&
		constraints.minNotes > constraints.maxNotes
	) {
		issues.push(
			issue(
				'invalid-dictation-range',
				'Minimum note count must not exceed maximum note count',
				`${path}.minNotes`
			)
		);
	}
	if (
		constraints.octaves !== undefined &&
		(typeof constraints.octaves !== 'number' ||
			!Number.isInteger(constraints.octaves) ||
			constraints.octaves < 1 ||
			constraints.octaves > 2)
	) {
		issues.push(
			issue(
				'invalid-dictation-octaves',
				'Note dictation octave span must be 1 or 2',
				`${path}.octaves`
			)
		);
	}
	const startOctave = constraints.startOctave;
	if (
		startOctave !== undefined &&
		(typeof startOctave !== 'number' ||
			!Number.isInteger(startOctave) ||
			startOctave < 0 ||
			startOctave > 8)
	) {
		issues.push(
			issue(
				'invalid-dictation-register',
				'Start octave must be an integer between 0 and 8',
				`${path}.startOctave`
			)
		);
	} else if (
		typeof startOctave === 'number' &&
		typeof constraints.octaves === 'number' &&
		Number.isInteger(constraints.octaves) &&
		startOctave + constraints.octaves - 1 > 8
	) {
		issues.push(
			issue(
				'invalid-dictation-register',
				'Note dictation register must not extend above octave 8',
				`${path}.startOctave`
			)
		);
	}
	if (
		constraints.maxJumpDegrees !== undefined &&
		(typeof constraints.maxJumpDegrees !== 'number' ||
			!Number.isInteger(constraints.maxJumpDegrees) ||
			constraints.maxJumpDegrees < 0 ||
			constraints.maxJumpDegrees > 12)
	) {
		issues.push(
			issue(
				'invalid-dictation-jump',
				'Maximum jump must be an integer between 0 and 12 scale degrees',
				`${path}.maxJumpDegrees`
			)
		);
	}
}

export function validateGenerator(generator: GeneratorSpec): ValidationIssue[] {
	const issues: ValidationIssue[] = [];
	if (!generator || typeof generator !== 'object' || !isGeneratorKind(generator.kind)) {
		return [
			issue('invalid-generator-kind', `Unknown generator kind ${String(generator?.kind)}`, 'kind')
		];
	}
	const constraints = (generator as { constraints?: unknown }).constraints;
	if (constraints !== undefined && (typeof constraints !== 'object' || constraints === null)) {
		return [
			issue(
				'invalid-generator-constraints',
				'Generator constraints must be an object',
				'constraints'
			)
		];
	}
	switch (generator.kind) {
		case 'note':
			validateNoteConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'interval':
			validateIntervalConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'chord':
			validateChordConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'duration':
			validateDurationConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'frequency':
			validateFrequencyConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'note-dictation':
			validateNoteDictationConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'written-rhythm-dictation':
			validateWrittenRhythmDictationConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'tapped-rhythm-dictation':
			validateWrittenRhythmDictationConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
		case 'long-rhythm-dictation':
			validateLongRhythmDictationConstraints(generator.constraints ?? {}, 'constraints', issues);
			break;
	}
	if (issues.length > 0) return issues;
	if (
		generator.kind === 'note-dictation' ||
		generator.kind === 'written-rhythm-dictation' ||
		generator.kind === 'tapped-rhythm-dictation' ||
		generator.kind === 'long-rhythm-dictation'
	)
		return issues;
	if (enumerateGeneratorObjects(generator).length === 0) {
		issues.push(
			issue(
				'empty-generator-subset',
				'The generator constraints produce no musical object',
				'constraints'
			)
		);
	}
	return issues;
}

export function enumerateGeneratorObjects(generator: GeneratorSpec): MusicalObject[] {
	if (!generator || typeof generator !== 'object' || !isGeneratorKind(generator.kind)) return [];
	switch (generator.kind) {
		case 'note':
			return noteObjects(generator.constraints);
		case 'interval':
			return intervalObjects(generator.constraints);
		case 'chord':
			return chordObjects(generator.constraints);
		case 'duration':
			return durationObjects(generator.constraints);
		case 'frequency':
			return frequencyObjects(generator.constraints);
		case 'note-dictation':
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation':
		case 'long-rhythm-dictation':
			// Dictation objects are seeded random walks or sequences, not enumerable subsets.
			return [];
	}
}

export function musicalObjectKey(object: MusicalObject): string {
	switch (object.kind) {
		case 'note':
			return object.note.id;
		case 'interval':
			return `${object.root.id}|${object.natureId}|${object.second.id}`;
		case 'chord':
			return `${object.chord.root}|${object.chord.type}|${object.chord.inversion}|${object.chord.rootOctave}`;
		case 'duration':
			return object.id;
		case 'frequency':
			return `${object.frequencyHz}Hz`;
		case 'note-dictation':
			return object.notes.map((note) => note.id).join(' ');
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation':
			return object.values.map((value) => rhythmValueId(value)).join(' ');
		case 'long-rhythm-dictation':
			return `${object.timeSignature.beats}/${object.timeSignature.beatUnit}: ${object.segments
				.map((segment) => segment.values.map((value) => rhythmValueId(value)).join(' '))
				.join(' | ')}`;
	}
}

export function musicalObjectDisplay(object: MusicalObject): string {
	switch (object.kind) {
		case 'note':
			return object.note.id;
		case 'interval':
			return `${object.root.id} – ${object.second.id}`;
		case 'chord':
			return `${object.chord.symbol} (${object.chord.inversionNotes.map((note) => note.id).join(' ')})`;
		case 'duration':
			return object.id;
		case 'frequency':
			return `${object.frequencyHz} Hz`;
		case 'note-dictation':
			return object.notes.map((note) => note.id).join(' ');
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation':
			return object.values.map((value) => rhythmValueId(value)).join(' ');
		case 'long-rhythm-dictation':
			return `${object.timeSignature.beats}/${object.timeSignature.beatUnit} · ${object.segments
				.map((segment) => segment.values.map((value) => rhythmValueId(value)).join(' '))
				.join(' | ')}`;
	}
}

export function intervalObjectSemitones(object: IntervalMusicalObject): number {
	return intervalSemitones(object.nature);
}
