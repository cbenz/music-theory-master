<script lang="ts">
	import { onDestroy } from 'svelte';
	import { resolve } from '$app/paths';
	import { RefreshCw } from '@lucide/svelte';
	import AnswerButton from './AnswerButton.svelte';
	import BenchNoteIdPicker from './BenchNoteIdPicker.svelte';
	import BenchPianoRollExample from './BenchPianoRollExample.svelte';
	import {
		canonicalBeatEvent,
		createRollEvent,
		deleteRollEvent,
		eventsForTimeScale,
		toggledId,
		updateRollEvent
	} from './bench-piano-roll-events.ts';
	import BenchSection from './BenchSection.svelte';
	import DictationPreview from './DictationPreview.svelte';
	import {
		DICTATION_PREVIEW_GROUPS,
		type DictationPreviewGroup
	} from './dictation-preview-variants.ts';
	import ChordSelector from './ChordSelector.svelte';
	import IntervalSelector from './IntervalSelector.svelte';
	import NoteName from './NoteName.svelte';
	import NoteSelector from './NoteSelector.svelte';
	import NoteBuilder from './NoteBuilder.svelte';
	import IntervalBuilder from './IntervalBuilder.svelte';
	import ChordBuilder from './ChordBuilder.svelte';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import { createAuditionPlayer } from '#lib/audio/audition-player.svelte.ts';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { rhythmStaffNotes } from './rhythm/dictation-rhythm.ts';
	import {
		selectedAfterSelect,
		selectionAfterBox,
		type SelectionOptions
	} from './representations/selection.ts';
	import type {
		PianoRollEvent,
		PianoRollMode,
		RepresentationNote,
		TimeScale
	} from './representations/piano-layout.ts';
	import type {
		StaffAdapterNote,
		StaffClef,
		StaffMode,
		StaffNoteMove
	} from '#lib/representation/staff-adapter.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import * as Tabs from '#lib/components/ui/tabs/index.ts';
	import {
		ANSWER_CONTROL_IDS,
		CANONICAL_REPRESENTATIONS,
		GENERATOR_KINDS,
		OBJECT_PROPERTIES,
		createSeededRandom,
		createSpelledNote,
		enumerateGeneratorObjects,
		getAllowedAnswerControls,
		getAllowedDiscriminatePredicates,
		getAllowedQuestionFormats,
		getAnswerControlDefinition,
		getCompatibleRepresentations,
		isAnswerControlCompatible,
		NOTE_NAMES,
		notesInOctave,
		randomSeed,
		topicContentModules,
		type AnswerControlId,
		type CanonicalRepresentation,
		type GeneratorKind,
		type NoteNaming,
		type ParsedChordSelection,
		type ParsedIntervalSelection,
		type ParsedNoteSelection
	} from '#lib/domain/index.ts';
	import {
		discriminatePredicateLabel,
		messageTextWith,
		musicalObjectKindLabel,
		questionFormatLabel,
		representationLabel,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const sectionIds = [
		'bench-note-name',
		'bench-keyboard',
		'bench-piano-roll',
		'bench-staff',
		'bench-note-selector',
		'bench-interval-selector',
		'bench-chord-selector',
		'bench-note-builder',
		'bench-interval-builder',
		'bench-chord-builder',
		'bench-answer-buttons',
		'bench-dictation-preview-note',
		'bench-dictation-preview-written-rhythm',
		'bench-dictation-preview-tapped-live',
		'bench-dictation-preview-tapped-memory',
		'bench-dictation-preview-long-live',
		'bench-dictation-preview-long-memory',
		'bench-content-preview'
	] as const;
	type SectionId = (typeof sectionIds)[number];

	const BENCH_TAB_IDS = [
		'representations',
		'selectors',
		'builders',
		'design-system',
		'generators',
		'answer-controls',
		'dictations',
		'topics'
	] as const;
	type BenchTabId = (typeof BENCH_TAB_IDS)[number];

	let activeTab = $state<BenchTabId>('representations');

	let expanded = $state<Record<SectionId, boolean>>({
		'bench-note-name': true,
		'bench-keyboard': true,
		'bench-piano-roll': true,
		'bench-staff': true,
		'bench-note-selector': true,
		'bench-interval-selector': true,
		'bench-chord-selector': true,
		'bench-note-builder': true,
		'bench-interval-builder': true,
		'bench-chord-builder': true,
		'bench-answer-buttons': true,
		'bench-dictation-preview-note': true,
		'bench-dictation-preview-written-rhythm': true,
		'bench-dictation-preview-tapped-live': true,
		'bench-dictation-preview-tapped-memory': true,
		'bench-dictation-preview-long-live': true,
		'bench-dictation-preview-long-memory': true,
		'bench-content-preview': true
	});

	function toggleSection(id: SectionId) {
		expanded[id] = !expanded[id];
	}

	function dictationPreviewGroupTitle(group: DictationPreviewGroup): string {
		switch (group) {
			case 'note':
				return m.question_object_note_dictation();
			case 'written-rhythm':
				return m.question_object_written_rhythm_dictation();
			case 'tapped-live':
				return `${m.question_object_tapped_rhythm_dictation()} — ${m.dictation_timing_live()}`;
			case 'tapped-memory':
				return `${m.question_object_tapped_rhythm_dictation()} — ${m.dictation_timing_memory()}`;
			case 'long-live':
				return `${m.question_object_long_rhythm_dictation()} — ${m.dictation_timing_live()}`;
			case 'long-memory':
				return `${m.question_object_long_rhythm_dictation()} — ${m.dictation_timing_memory()}`;
		}
	}

	function setAllSections(value: boolean) {
		for (const id of sectionIds) expanded[id] = value;
	}

	const notes = notesInOctave(4);
	const chromaticNotes = [
		createSpelledNote('C', 0, 4),
		createSpelledNote('C', 1, 4),
		createSpelledNote('D', 0, 4),
		createSpelledNote('D', 1, 4),
		createSpelledNote('E', 0, 4),
		createSpelledNote('F', 0, 4),
		createSpelledNote('F', 1, 4),
		createSpelledNote('G', 0, 4),
		createSpelledNote('G', 1, 4),
		createSpelledNote('A', 0, 4),
		createSpelledNote('A', 1, 4),
		createSpelledNote('B', 0, 4)
	];
	const staffNotes = notes.map((note) => ({
		id: note.id,
		name: note.name,
		octave: note.octave
	}));
	const staffLiveInitialNotes = notes.map((note, index) => ({
		id: `n${index}`,
		name: note.name,
		octave: note.octave
	}));
	const bassStaffNotes = notesInOctave(3).map((note) => ({
		id: note.id,
		name: note.name,
		octave: note.octave
	}));
	const c7StaffNotes = [
		createSpelledNote('C', 0, 4),
		createSpelledNote('E', 0, 4),
		createSpelledNote('G', 0, 4),
		createSpelledNote('B', -1, 4)
	].map((note) => ({
		id: note.id,
		name: note.letter,
		octave: note.octave,
		...(note.accidental !== 0 ? { accidental: note.accidental } : {})
	}));
	const multiMeasureStaffNotes = rhythmStaffNotes([
		{ value: 'quarter' },
		{ value: 'quarter' },
		{ value: 'quarter' },
		{ value: 'half' },
		{ value: 'quarter' },
		{ value: 'quarter' },
		{ value: 'quarter' }
	]);
	const noop = () => {};
	const BENCH_PROPS = {
		disabled: 'disabled',
		selectable: 'selectable',
		editable: 'editable',
		playable: 'playable',
		showNoteNames: 'showNoteNames',
		showSelectionOrder: 'showSelectionOrder',
		noteNaming: 'noteNaming',
		highlightedIds: 'highlightedIds',
		highlightedEventIds: 'highlightedEventIds',
		selectedEventIds: 'selectedEventIds',
		disabledIds: 'disabledIds',
		allowResize: 'allowResize',
		allowMove: 'allowMove',
		duration: 'duration',
		snapStep: 'snapStep',
		measureCapacityBeats: 'measureCapacityBeats',
		defaultDuration: 'defaultDuration',
		displayedNoteIds: 'displayedNoteIds',
		timeScale: 'timeScale',
		beatsPerBar: 'beatsPerBar',
		clef: 'clef',
		mode: 'mode',
		chord: 'chord',
		showTimeline: 'showTimeline',
		allowBoxSelect: 'allowBoxSelect',
		showLetter: 'showLetter',
		showAccidental: 'showAccidental',
		allowNatural: 'allowNatural',
		accidentalDisplay: 'accidentalDisplay'
	} as const;
	const NOTE_ACCIDENTAL_DISPLAY_OPTIONS = ['symbols', 'full'] as const;

	const BENCH_ACTIONS = {
		use: 'use',
		reset: 'reset'
	} as const;

	function noteFrom<T extends { id: string }>(list: readonly T[], id: string): T {
		const found = list.find((note) => note.id === id);
		if (!found) throw new Error(`Missing bench note ${id}`);
		return found;
	}

	const initialRollEvents: PianoRollEvent[] = [
		{ id: 'C4', note: noteFrom(notes, 'C4'), start: 0, duration: 1 },
		{ id: 'E4', note: noteFrom(notes, 'E4'), start: 1, duration: 2 },
		{ id: 'G4', note: noteFrom(notes, 'G4'), start: 2, duration: 1 }
	];
	const initialLiveRollEvents: PianoRollEvent[] = [
		{ id: 'C4', note: noteFrom(chromaticNotes, 'C4'), start: 0, duration: 1 },
		{ id: 'C#4', note: noteFrom(chromaticNotes, 'C#4'), start: 1, duration: 1 },
		{ id: 'E4', note: noteFrom(chromaticNotes, 'E4'), start: 2, duration: 2 },
		{ id: 'G4', note: noteFrom(chromaticNotes, 'G4'), start: 4, duration: 1 }
	];
	const initialSecondsRollEvents: PianoRollEvent[] = [
		{ id: 'C4', note: noteFrom(notes, 'C4'), start: 0, duration: 0.5 },
		{ id: 'E4', note: noteFrom(notes, 'E4'), start: 0.75, duration: 1.25 },
		{ id: 'G4', note: noteFrom(notes, 'G4'), start: 2.25, duration: 0.5 }
	];
	const initialLiveSecondsEvents: PianoRollEvent[] = [
		{ id: 'C4', note: noteFrom(chromaticNotes, 'C4'), start: 0, duration: 0.5 },
		{ id: 'C#4', note: noteFrom(chromaticNotes, 'C#4'), start: 0.75, duration: 0.5 },
		{ id: 'E4', note: noteFrom(chromaticNotes, 'E4'), start: 1.5, duration: 1 },
		{ id: 'G4', note: noteFrom(chromaticNotes, 'G4'), start: 2.75, duration: 0.5 }
	];

	const generatedNotePool = [
		...enumerateGeneratorObjects({
			kind: 'note',
			constraints: { letters: [...NOTE_NAMES], accidentals: [0], octaves: [4] }
		}),
		...enumerateGeneratorObjects({
			kind: 'note',
			constraints: { letters: ['C', 'D', 'F', 'G', 'A'], accidentals: [1], octaves: [4] }
		})
	].flatMap((object) => (object.kind === 'note' ? [object.note.id] : []));

	function generateNoteIds(seed: number, count?: number): string[] {
		const random = createSeededRandom(seed);
		const shuffled = [...generatedNotePool];
		for (let index = shuffled.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(random() * (index + 1));
			const current = shuffled[index];
			const other = shuffled[swapIndex];
			if (current === undefined || other === undefined) continue;
			shuffled[index] = other;
			shuffled[swapIndex] = current;
		}
		const total = count ?? 2 + Math.floor(random() * 3);
		return shuffled.slice(0, Math.min(total, shuffled.length));
	}

	let keyboardSelected = $state<string[]>(['C4']);
	let keyboardDisabled = $state(false);
	let keyboardSelectable = $state(true);
	let keyboardEditable = $state(false);
	let keyboardPlayable = $state(false);
	let keyboardShowNoteNames = $state(false);
	let keyboardSelectionOrder = $state(false);
	let keyboardNaming = $state<NoteNaming>('letters');
	let keyboardHighlighted = $state<string[]>([]);
	let keyboardDisabledKeys = $state<string[]>([]);

	const keyboardHighlightedIds = $derived(keyboardHighlighted);
	const keyboardDisabledIds = $derived(keyboardDisabledKeys);
	const auditionPlayer = createAuditionPlayer();
	onDestroy(() => auditionPlayer.destroy());

	type KeyboardExampleId = 'selectedIds' | 'highlightedIds' | 'disabledIds' | 'passive';

	type KeyboardExampleProps = {
		selectedIds?: string[];
		highlightedIds?: string[];
		disabledIds?: string[];
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		playable?: boolean;
	};

	type KeyboardExample = {
		id: KeyboardExampleId;
		generated: boolean;
		props: KeyboardExampleProps;
	};

	let exampleSelectedIds = $state<string[]>(generateNoteIds(11, 2));
	let exampleHighlightedIds = $state<string[]>(generateNoteIds(23, 2));
	let exampleDisabledIds = $state<string[]>(generateNoteIds(37, 3));

	const keyboardExamples = $derived<KeyboardExample[]>([
		{
			id: 'selectedIds',
			generated: true,
			props: { selectedIds: exampleSelectedIds }
		},
		{
			id: 'highlightedIds',
			generated: true,
			props: { highlightedIds: exampleHighlightedIds }
		},
		{
			id: 'disabledIds',
			generated: true,
			props: { disabledIds: exampleDisabledIds }
		},
		{
			id: 'passive',
			generated: false,
			props: { selectable: false }
		}
	]);

	function formatPropIds(ids: readonly string[]): string {
		return `[${ids.map((id) => `'${id}'`).join(', ')}]`;
	}

	function keyboardPropsTitle(props: KeyboardExampleProps): string {
		const parts: string[] = [];
		if (props.disabled) parts.push('disabled');
		if (props.selectable === false) parts.push('selectable={false}');
		if (props.editable) parts.push('editable');
		if (props.playable) parts.push('playable');
		if (props.selectedIds?.length) parts.push(`selectedIds={${formatPropIds(props.selectedIds)}}`);
		if (props.highlightedIds?.length) {
			parts.push(`highlightedIds={${formatPropIds(props.highlightedIds)}}`);
		}
		if (props.disabledIds?.length) parts.push(`disabledIds={${formatPropIds(props.disabledIds)}}`);
		return parts.join(' ');
	}

	const keyboardLiveTitle = $derived.by(() => {
		const base = keyboardPropsTitle({
			disabled: keyboardDisabled,
			selectable: keyboardSelectable,
			editable: keyboardEditable,
			playable: keyboardPlayable,
			selectedIds: keyboardSelected,
			highlightedIds: keyboardHighlighted,
			disabledIds: keyboardDisabledKeys
		});
		const extras: string[] = [];
		if (keyboardShowNoteNames) extras.push('showNoteNames');
		if (keyboardSelectionOrder) extras.push('showSelectionOrder');
		if (keyboardNaming !== 'letters') extras.push(`noteNaming="${keyboardNaming}"`);
		return [base, ...extras].filter(Boolean).join(' ') || 'default';
	});

	function selectKeyboardSelected(id: string, additive = false) {
		keyboardSelected = selectedAfterSelect(keyboardSelected, id, additive);
	}

	function toggleKeyboardHighlighted(id: string) {
		keyboardHighlighted = toggledId(keyboardHighlighted, id);
	}

	function toggleKeyboardDisabled(id: string) {
		keyboardDisabledKeys = toggledId(keyboardDisabledKeys, id);
	}

	function selectExampleId(exampleId: KeyboardExampleId, noteId: string, additive = false) {
		if (exampleId === 'selectedIds') {
			exampleSelectedIds = selectedAfterSelect(exampleSelectedIds, noteId, additive);
		}
		if (exampleId === 'highlightedIds') {
			exampleHighlightedIds = toggledId(exampleHighlightedIds, noteId);
		}
		if (exampleId === 'disabledIds') exampleDisabledIds = toggledId(exampleDisabledIds, noteId);
	}

	function regenerateExample(exampleId: KeyboardExampleId) {
		const seed = randomSeed();
		if (exampleId === 'selectedIds') exampleSelectedIds = generateNoteIds(seed);
		if (exampleId === 'highlightedIds') exampleHighlightedIds = generateNoteIds(seed);
		if (exampleId === 'disabledIds') exampleDisabledIds = generateNoteIds(seed);
	}

	function useExample(example: KeyboardExample) {
		keyboardSelected = [...(example.props.selectedIds ?? [])];
		keyboardHighlighted = [...(example.props.highlightedIds ?? [])];
		keyboardDisabledKeys = [...(example.props.disabledIds ?? [])];
		keyboardSelectable = example.props.selectable ?? true;
		keyboardEditable = example.props.editable ?? false;
		keyboardPlayable = example.props.playable ?? false;
		keyboardDisabled = example.props.disabled ?? false;
	}

	function resetKeyboard() {
		keyboardSelected = [];
		keyboardHighlighted = [];
		keyboardDisabledKeys = [];
		keyboardSelectable = true;
		keyboardEditable = false;
		keyboardPlayable = false;
		keyboardDisabled = false;
		keyboardShowNoteNames = false;
		keyboardSelectionOrder = false;
		keyboardNaming = 'letters';
		auditionPlayer.releaseAll();
	}

	const dMajorRollNotes = [...chromaticNotes, createSpelledNote('C', 1, 5)];
	const dMajorDisplayedNoteIds = ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5'];
	const dMajorRollEvents: PianoRollEvent[] = [
		{ id: 'd-major-hidden-c4', note: noteFrom(dMajorRollNotes, 'C4'), start: 0, duration: 1 },
		{ id: 'd-major-hidden-gsharp4', note: noteFrom(dMajorRollNotes, 'G#4'), start: 1, duration: 1 },
		{ id: 'd-major-d4', note: noteFrom(dMajorRollNotes, 'D4'), start: 0, duration: 1 },
		{ id: 'd-major-e4', note: noteFrom(dMajorRollNotes, 'E4'), start: 1, duration: 1 },
		{ id: 'd-major-fsharp4', note: noteFrom(dMajorRollNotes, 'F#4'), start: 2, duration: 1 },
		{ id: 'd-major-g4', note: noteFrom(dMajorRollNotes, 'G4'), start: 3, duration: 1 },
		{ id: 'd-major-a4', note: noteFrom(dMajorRollNotes, 'A4'), start: 4, duration: 1 },
		{ id: 'd-major-b4', note: noteFrom(dMajorRollNotes, 'B4'), start: 5, duration: 1 },
		{ id: 'd-major-csharp5', note: noteFrom(dMajorRollNotes, 'C#5'), start: 6, duration: 1 }
	];
	const dictationEvents: PianoRollEvent[] = [
		{
			id: 'dictation-given-c4',
			note: noteFrom(notes, 'C4'),
			start: 0,
			duration: 1,
			readonly: true
		},
		{
			id: 'dictation-given-d4',
			note: noteFrom(notes, 'D4'),
			start: 1,
			duration: 1,
			readonly: true
		},
		{
			id: 'dictation-given-f4',
			note: noteFrom(notes, 'F4'),
			start: 3,
			duration: 1,
			readonly: true
		}
	];
	const selectionEvents: PianoRollEvent[] = [
		{ id: 'selection-c4-a', note: noteFrom(notes, 'C4'), start: 0, duration: 1 },
		{ id: 'selection-c4-b', note: noteFrom(notes, 'C4'), start: 1, duration: 1 },
		{ id: 'selection-e4', note: noteFrom(notes, 'E4'), start: 2, duration: 1 }
	];
	const readonlySelectableEvents: PianoRollEvent[] = initialRollEvents.map((event) => ({
		...event,
		id: `readonly-${event.id}`,
		readonly: true
	}));
	const chromaticNoteIds = chromaticNotes.map((note) => note.id);

	let rollSelected = $state<string[]>(['E4']);
	let rollSelectable = $state(true);
	let rollEditable = $state(false);
	let rollDisabled = $state(false);
	let rollAllowResize = $state(true);
	let rollAllowMove = $state(true);
	let rollAllowBoxSelect = $state(false);
	let rollShowTimeline = $state(true);
	let rollDuration = $state<number | null>(null);
	let rollSnapStep = $state<number | null>(null);
	let rollDefaultDuration = $state<number | null>(1);
	let rollShowNoteNames = $state(true);
	let rollHighlight = $state(false);
	let rollNaming = $state<NoteNaming>('letters');
	let rollTimeScale = $state<TimeScale>('beats');
	let rollBeatsPerBar = $state(4);
	let rollMode = $state<PianoRollMode>('pitched');
	let rollDisplayedNoteIds = $state<string[] | null>(null);

	let rollEvents = $state<PianoRollEvent[]>([...initialLiveRollEvents]);
	let rollSecondsEvents = $state<PianoRollEvent[]>([...initialLiveSecondsEvents]);
	let rollSecondsDuration = $state<number | null>(null);

	const rollDisplayedEvents = $derived(
		rollTimeScale === 'seconds'
			? rollSecondsEvents
			: eventsForTimeScale(rollEvents, rollTimeScale, rollBeatsPerBar)
	);
	const rollDisplayedDuration = $derived.by(() => {
		if (rollTimeScale === 'seconds') return rollSecondsDuration ?? undefined;
		if (rollDuration === null) return undefined;
		return rollTimeScale === 'bars' ? rollDuration / Math.max(1, rollBeatsPerBar) : rollDuration;
	});
	const rollDurationInputValue = $derived.by(() => {
		if (rollTimeScale === 'seconds') return rollSecondsDuration ?? '';
		if (rollDuration === null) return '';
		return rollTimeScale === 'bars' ? rollDuration / Math.max(1, rollBeatsPerBar) : rollDuration;
	});

	const rollHighlightedIds = $derived(rollHighlight ? ['C4', 'G4'] : []);

	type RollPropsSummary = {
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		allowResize?: boolean;
		allowMove?: boolean;
		allowBoxSelect?: boolean;
		showTimeline?: boolean;
		duration?: number | null;
		snapStep?: number | null;
		defaultDuration?: number | null;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		timeScale?: TimeScale;
		beatsPerBar?: number;
		mode?: PianoRollMode;
		selectedEventIds?: readonly string[];
		highlightedEventIds?: readonly string[];
		displayedNoteIds?: readonly string[] | null;
	};

	function rollPropsTitle(props: RollPropsSummary): string {
		const parts: string[] = [];
		if (props.disabled) parts.push('disabled');
		if (props.selectable === false) parts.push('selectable={false}');
		if (props.editable) parts.push('editable');
		if (props.allowResize === false) parts.push('allowResize={false}');
		if (props.allowMove === false) parts.push('allowMove={false}');
		if (props.allowBoxSelect) parts.push('allowBoxSelect');
		if (props.showTimeline === false) parts.push('showTimeline={false}');
		if (props.duration !== undefined && props.duration !== null) {
			parts.push(`duration={${props.duration}}`);
		}
		if (props.snapStep !== undefined && props.snapStep !== null) {
			parts.push(`snapStep={${props.snapStep}}`);
		}
		if (
			props.defaultDuration !== undefined &&
			props.defaultDuration !== null &&
			props.defaultDuration !== 1
		) {
			parts.push(`defaultDuration={${props.defaultDuration}}`);
		}
		if (props.showNoteNames) parts.push('showNoteNames');
		if (props.noteNaming && props.noteNaming !== 'letters') {
			parts.push(`noteNaming="${props.noteNaming}"`);
		}
		if (props.timeScale && props.timeScale !== 'beats') {
			parts.push(`timeScale="${props.timeScale}"`);
		}
		if (props.beatsPerBar !== undefined && props.beatsPerBar !== 4) {
			parts.push(`beatsPerBar={${props.beatsPerBar}}`);
		}
		if (props.mode && props.mode !== 'pitched') parts.push(`mode="${props.mode}"`);
		if (props.selectedEventIds?.length) {
			parts.push(`selectedEventIds={${formatPropIds(props.selectedEventIds)}}`);
		}
		if (props.highlightedEventIds?.length) {
			parts.push(`highlightedEventIds={${formatPropIds(props.highlightedEventIds)}}`);
		}
		if (props.displayedNoteIds) {
			parts.push(`displayedNoteIds={${formatPropIds(props.displayedNoteIds)}}`);
		}
		return parts.join(' ') || 'default';
	}

	const rollLiveTitle = $derived(
		rollPropsTitle({
			disabled: rollDisabled,
			selectable: rollSelectable,
			editable: rollEditable,
			allowResize: rollAllowResize,
			allowMove: rollAllowMove,
			allowBoxSelect: rollAllowBoxSelect,
			showTimeline: rollShowTimeline,
			duration: rollDisplayedDuration,
			snapStep: rollSnapStep,
			defaultDuration: rollDefaultDuration,
			showNoteNames: rollShowNoteNames,
			noteNaming: rollNaming,
			timeScale: rollTimeScale,
			beatsPerBar: rollTimeScale === 'bars' ? rollBeatsPerBar : undefined,
			mode: rollMode,
			selectedEventIds: rollSelected,
			highlightedEventIds: rollHighlightedIds,
			displayedNoteIds: rollDisplayedNoteIds
		})
	);

	type RollExampleDefinition = {
		id: string;
		notes: readonly RepresentationNote[];
		initialEvents: readonly PianoRollEvent[];
		initialSelectedEventIds?: readonly string[];
		initialHighlightedEventIds?: readonly string[];
		editable?: boolean;
		selectable?: boolean;
		disabled?: boolean;
		allowResize?: boolean;
		allowMove?: boolean;
		duration?: number;
		snapStep?: number;
		defaultDuration?: number;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		timeScale?: TimeScale;
		beatsPerBar?: number;
		mode?: PianoRollMode;
		displayedNoteIds?: readonly string[];
	};

	const rollExamples: RollExampleDefinition[] = [
		{
			id: 'viewer',
			notes,
			initialEvents: initialRollEvents,
			editable: false,
			selectable: false,
			showNoteNames: true,
			duration: 4
		},
		{
			id: 'editor',
			notes,
			initialEvents: initialRollEvents,
			editable: true,
			selectable: true,
			showNoteNames: true,
			duration: 4,
			snapStep: 0.25
		},
		{
			id: 'dictation',
			notes,
			initialEvents: dictationEvents,
			editable: true,
			selectable: true,
			allowResize: false,
			showNoteNames: true,
			duration: 4,
			snapStep: 0.25,
			defaultDuration: 1
		},
		{
			id: 'selection',
			notes,
			initialEvents: selectionEvents,
			initialSelectedEventIds: ['selection-c4-b'],
			selectable: true,
			showNoteNames: true,
			duration: 3
		},
		{
			id: 'highlight',
			notes,
			initialEvents: initialRollEvents,
			initialHighlightedEventIds: ['C4', 'G4'],
			selectable: true,
			showNoteNames: true,
			duration: 3
		},
		{
			id: 'readonly-selectable',
			notes,
			initialEvents: readonlySelectableEvents,
			initialSelectedEventIds: ['readonly-E4'],
			editable: true,
			selectable: true,
			showNoteNames: true,
			duration: 3
		},
		{
			id: 'disabled',
			notes,
			initialEvents: initialRollEvents,
			editable: true,
			selectable: true,
			disabled: true,
			showNoteNames: true,
			duration: 3
		},
		{
			id: 'rhythm',
			notes,
			initialEvents: [
				{ id: 'rhythm-c4', note: noteFrom(notes, 'C4'), start: 0, duration: 1 },
				{ id: 'rhythm-g4', note: noteFrom(notes, 'G4'), start: 1.5, duration: 0.5 }
			],
			editable: true,
			selectable: true,
			mode: 'rhythm',
			duration: 4,
			snapStep: 0.25
		},
		{
			id: 'd-major',
			notes: dMajorRollNotes,
			initialEvents: dMajorRollEvents,
			editable: true,
			selectable: true,
			showNoteNames: true,
			displayedNoteIds: dMajorDisplayedNoteIds,
			duration: 7
		},
		{
			id: 'seconds',
			notes,
			initialEvents: initialSecondsRollEvents,
			editable: true,
			selectable: true,
			showNoteNames: true,
			timeScale: 'seconds',
			duration: 3,
			snapStep: 0.25
		}
	];

	function rollExamplePropsCode(example: RollExampleDefinition): string {
		return rollPropsTitle({
			disabled: example.disabled,
			selectable: example.selectable,
			editable: example.editable,
			allowResize: example.allowResize,
			allowMove: example.allowMove,
			duration: example.duration,
			snapStep: example.snapStep,
			defaultDuration: example.defaultDuration,
			showNoteNames: example.showNoteNames,
			noteNaming: example.noteNaming,
			timeScale: example.timeScale,
			mode: example.mode,
			selectedEventIds: example.initialSelectedEventIds,
			highlightedEventIds: example.initialHighlightedEventIds,
			displayedNoteIds: example.displayedNoteIds
		});
	}

	function selectRollEvent(id: string, options?: SelectionOptions) {
		rollSelected = selectedAfterSelect(rollSelected, id, options?.additive ?? false);
	}

	function selectRollEvents(ids: readonly string[], options?: SelectionOptions) {
		rollSelected = selectionAfterBox(rollSelected, ids, options?.additive ?? false);
	}

	function toggleRollDisplayedNote(id: string) {
		const current = rollDisplayedNoteIds ?? chromaticNoteIds;
		rollDisplayedNoteIds = current.includes(id)
			? current.filter((candidate) => candidate !== id)
			: [...current, id];
	}

	function numberInputValue(event: Event): number | null {
		const value = (event.currentTarget as HTMLInputElement).value;
		if (value.trim() === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function storeRollEvent(event: PianoRollEvent) {
		if (rollTimeScale === 'seconds') {
			rollSecondsEvents = createRollEvent(rollSecondsEvents, event);
			return;
		}
		const canonical = canonicalBeatEvent(event, rollTimeScale, rollBeatsPerBar);
		rollEvents = createRollEvent(rollEvents, canonical);
	}

	function modifyRollEvent(event: PianoRollEvent) {
		if (rollTimeScale === 'seconds') {
			rollSecondsEvents = updateRollEvent(rollSecondsEvents, event);
			return;
		}
		const canonical = canonicalBeatEvent(event, rollTimeScale, rollBeatsPerBar);
		rollEvents = updateRollEvent(rollEvents, canonical);
	}

	function removeRollEvent(event: PianoRollEvent) {
		if (rollTimeScale === 'seconds') {
			rollSecondsEvents = deleteRollEvent(rollSecondsEvents, event);
			return;
		}
		const canonical = canonicalBeatEvent(event, rollTimeScale, rollBeatsPerBar);
		rollEvents = deleteRollEvent(rollEvents, canonical);
	}

	function setRollDurationFromInput(event: Event) {
		const value = numberInputValue(event);
		if (rollTimeScale === 'seconds') {
			rollSecondsDuration = value;
			return;
		}
		rollDuration =
			value === null
				? null
				: rollTimeScale === 'bars'
					? value * Math.max(1, rollBeatsPerBar)
					: value;
	}

	function resetRoll() {
		rollEvents = [...initialLiveRollEvents];
		rollSecondsEvents = [...initialLiveSecondsEvents];
		rollSecondsDuration = null;
		rollBeatsPerBar = 4;
		rollSelected = [];
		rollSelectable = true;
		rollEditable = false;
		rollDisabled = false;
		rollAllowResize = true;
		rollAllowMove = true;
		rollAllowBoxSelect = false;
		rollShowTimeline = true;
		rollDuration = null;
		rollSnapStep = null;
		rollDefaultDuration = 1;
		rollShowNoteNames = true;
		rollHighlight = false;
		rollNaming = 'letters';
		rollTimeScale = 'beats';
		rollMode = 'pitched';
		rollDisplayedNoteIds = null;
	}

	let staffLiveNotes = $state<StaffAdapterNote[]>(
		staffLiveInitialNotes.map((note) => ({ ...note }))
	);
	let staffSelected = $state<string[]>(['n0']);
	let staffSelectable = $state(true);
	let staffEditable = $state(false);
	let staffAllowBoxSelect = $state(false);
	let staffDisabled = $state(false);
	let staffChord = $state(false);
	let staffClef = $state<StaffClef>('treble');
	let staffMode = $state<StaffMode>('pitched');

	const staffLiveTitle = $derived.by(() => {
		const parts: string[] = [];
		if (staffDisabled) parts.push('disabled');
		if (!staffSelectable) parts.push('selectable={false}');
		if (staffEditable) parts.push('editable');
		if (staffAllowBoxSelect) parts.push('allowBoxSelect');
		if (staffChord) parts.push('chord');
		if (staffSelected.length) parts.push(`selectedIds={${formatPropIds(staffSelected)}}`);
		if (staffClef !== 'treble') parts.push(`clef="${staffClef}"`);
		if (staffMode !== 'pitched') parts.push(`mode="${staffMode}"`);
		return parts.join(' ') || 'default';
	});

	function selectStaffSelected(id: string, additive = false) {
		staffSelected = selectedAfterSelect(staffSelected, id, additive);
	}

	function selectStaffIds(ids: readonly string[], options?: SelectionOptions) {
		staffSelected = selectionAfterBox(staffSelected, ids, options?.additive ?? false);
	}

	function updateStaffNote(next: StaffAdapterNote, previousId?: string) {
		const index = staffLiveNotes.findIndex((note) => note.id === (previousId ?? next.id));
		if (index === -1) return;
		staffLiveNotes = staffLiveNotes.map((note, noteIndex) =>
			noteIndex === index ? { ...note, ...next } : note
		);
	}

	function moveStaffNote(move: StaffNoteMove) {
		const next = staffLiveNotes.map((note) => ({ ...note }));
		const [moved] = next.splice(move.fromIndex, 1);
		if (!moved) return;
		next.splice(move.toIndex, 0, { ...moved, ...move.note });
		staffLiveNotes = next;
	}

	function resetStaff() {
		staffLiveNotes = staffLiveInitialNotes.map((note) => ({ ...note }));
		staffSelected = [];
		staffSelectable = true;
		staffEditable = false;
		staffAllowBoxSelect = false;
		staffDisabled = false;
		staffChord = false;
		staffClef = 'treble';
		staffMode = 'pitched';
	}

	let noteNamePlayable = $state(false);
	let noteNameNaming = $state<NoteNaming>('letters');

	const GENERATOR_BOOLEAN_PROPERTIES = [
		'invertible',
		'nameable',
		'selectable',
		'buildable',
		'fixable'
	] as const;

	function answerControlLabel(control: AnswerControlId): string {
		const definition = getAnswerControlDefinition(control);
		return messageTextWith(definition.messageKey) ?? control;
	}

	function generatorAxisLabel(kind: GeneratorKind): string {
		const axis = OBJECT_PROPERTIES[kind].comparable?.axis;
		if (!axis) return '';
		return messageTextWith(`bench_axis_${axis}`) ?? axis;
	}

	function generatorPredicates(kind: GeneratorKind): string {
		const axis = generatorAxisLabel(kind);
		const predicates = getAllowedDiscriminatePredicates(kind).map((predicate) =>
			discriminatePredicateLabel(predicate)
		);
		if (predicates.length === 0) return '';
		return axis ? `${axis}: ${predicates.join(', ')}` : predicates.join(', ');
	}

	function generatorFormats(kind: GeneratorKind): string {
		return getAllowedQuestionFormats(kind)
			.map((format) => questionFormatLabel(format))
			.join(', ');
	}

	function generatorAnswerControls(kind: GeneratorKind): string {
		const controls = getAllowedAnswerControls(kind);
		if (controls.length > 0)
			return controls.map((control) => answerControlLabel(control)).join(', ');
		const properties = OBJECT_PROPERTIES[kind];
		return properties.selectable || properties.buildable ? m.bench_matrix_todo() : '';
	}

	type CallbackTrace = { callback: string; payload: unknown; count: number };

	function nextTrace(
		current: CallbackTrace | undefined,
		callback: string,
		payload: unknown
	): CallbackTrace {
		return { callback, payload, count: (current?.count ?? 0) + 1 };
	}

	function representationListLabels(representations: readonly CanonicalRepresentation[]): string {
		return representations.map((representation) => representationLabel(representation)).join(', ');
	}

	const noteSelectorRepresentations = $derived(getCompatibleRepresentations('note-selector'));
	const noteSelectorIncompatibleRepresentations = $derived(
		CANONICAL_REPRESENTATIONS.filter(
			(representation) => !noteSelectorRepresentations.includes(representation)
		)
	);

	let noteSelectorSelection = $state<ParsedNoteSelection | null>(null);
	let noteSelectorTrace = $state<CallbackTrace | undefined>(undefined);
	let noteSelectorShowLetter = $state(true);
	let noteSelectorShowAccidental = $state(false);
	let noteSelectorAllowNatural = $state(true);
	let noteSelectorAccidentalDisplay = $state<'symbols' | 'full'>('symbols');
	let noteSelectorNaming = $state<NoteNaming>('letters');
	let noteSelectorDisabled = $state(false);
	let noteSelectorExampleSelection = $state<ParsedNoteSelection | null>({
		name: 'C',
		accidental: 1
	});

	const noteSelectorLiveProps = $derived.by(() => {
		const parts: string[] = [];
		if (!noteSelectorShowLetter) parts.push(`${BENCH_PROPS.showLetter}={false}`);
		if (noteSelectorShowAccidental) parts.push(BENCH_PROPS.showAccidental);
		if (!noteSelectorAllowNatural) parts.push(`${BENCH_PROPS.allowNatural}={false}`);
		if (noteSelectorAccidentalDisplay !== 'symbols') {
			parts.push(`${BENCH_PROPS.accidentalDisplay}="${noteSelectorAccidentalDisplay}"`);
		}
		if (noteSelectorNaming !== 'letters') {
			parts.push(`${BENCH_PROPS.noteNaming}="${noteSelectorNaming}"`);
		}
		if (noteSelectorDisabled) parts.push(BENCH_PROPS.disabled);
		return parts.join(' ') || 'default';
	});

	function handleNoteSelectorSelect(answer: ParsedNoteSelection) {
		noteSelectorSelection = answer;
		noteSelectorTrace = nextTrace(noteSelectorTrace, 'onSelect', answer);
	}

	const intervalSelectorRepresentations = $derived(
		getCompatibleRepresentations('interval-selector')
	);
	let intervalSelectorRepresentation = $state<CanonicalRepresentation | null>(null);
	const activeIntervalRepresentation = $derived(
		intervalSelectorRepresentation !== null &&
			intervalSelectorRepresentations.includes(intervalSelectorRepresentation)
			? intervalSelectorRepresentation
			: (intervalSelectorRepresentations[0] ?? null)
	);
	let intervalSelectorSelection = $state<ParsedIntervalSelection | null>(null);
	let intervalSelectorTrace = $state<CallbackTrace | undefined>(undefined);

	function handleIntervalSelectorSelect(answer: ParsedIntervalSelection) {
		intervalSelectorSelection = answer;
		intervalSelectorTrace = nextTrace(intervalSelectorTrace, 'onSelect', answer);
	}

	const chordSelectorRepresentations = $derived(getCompatibleRepresentations('chord-selector'));
	let chordSelectorRepresentation = $state<CanonicalRepresentation | null>(null);
	const activeChordRepresentation = $derived(
		chordSelectorRepresentation !== null &&
			chordSelectorRepresentations.includes(chordSelectorRepresentation)
			? chordSelectorRepresentation
			: (chordSelectorRepresentations[0] ?? null)
	);
	let chordSelectorSelection = $state<ParsedChordSelection | null>(null);
	let chordSelectorTrace = $state<CallbackTrace | undefined>(undefined);
	let chordSelectorExampleSelection = $state<ParsedChordSelection | null>({
		root: { name: 'C', accidental: 0 },
		quality: 'major'
	});

	function handleChordSelectorSelect(answer: ParsedChordSelection) {
		chordSelectorSelection = answer;
		chordSelectorTrace = nextTrace(chordSelectorTrace, 'onSelect', answer);
	}

	type BuilderKind = 'note' | 'interval' | 'chord';

	const BUILDER_KINDS: readonly BuilderKind[] = ['note', 'interval', 'chord'];
	const BUILDER_CARD_REPRESENTATIONS = ['keyboard', 'piano-roll'] as const;
	const BUILDER_EXPECTED_IDS: Record<BuilderKind, readonly string[]> = {
		note: ['E4'],
		interval: ['C4', 'E4'],
		chord: ['C4', 'E4', 'G4']
	};

	type BuilderCardRepresentation = (typeof BUILDER_CARD_REPRESENTATIONS)[number];

	function builderExampleKey(kind: BuilderKind, representation: BuilderCardRepresentation): string {
		return `${kind}-${representation}`;
	}

	function builderExampleTestIdPrefix(
		kind: BuilderKind,
		representation: BuilderCardRepresentation
	): string {
		return representation === 'keyboard' ? `bench-${kind}-builder` : `bench-${kind}-builder-roll`;
	}

	function builderExampleContainerTestId(
		kind: BuilderKind,
		representation: BuilderCardRepresentation
	): string {
		return `bench-${kind}-builder-${representation}`;
	}

	let builderSelected = $state<Record<string, string[]>>({});
	let builderTraces = $state<Record<string, CallbackTrace | undefined>>({});

	function handleBuilderSelect(key: string, ids: string[]) {
		builderSelected = { ...builderSelected, [key]: ids };
		builderTraces = {
			...builderTraces,
			[key]: nextTrace(builderTraces[key], 'onSelect', ids)
		};
	}

	function handleBuilderValidate(key: string, ids: string[], correct: boolean) {
		builderTraces = {
			...builderTraces,
			[key]: nextTrace(builderTraces[key], 'onValidate', { selectedIds: ids, correct })
		};
	}
</script>

{#snippet callbackTrace(prefix: string, trace: CallbackTrace | undefined)}
	<div
		class="flex min-w-0 flex-col gap-1 rounded-md border border-dashed bg-muted/30 p-2"
		data-testid={`${prefix}-trace`}
	>
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
			<span>{m.bench_trace_last_call()}</span>
			<span class="inline-flex items-center gap-1">
				{m.bench_trace_calls()}
				<span class="font-mono font-medium text-foreground" data-testid={`${prefix}-call-count`}>
					{trace?.count ?? 0}
				</span>
			</span>
		</div>
		<code
			class="block max-w-full overflow-x-auto font-mono text-xs break-all whitespace-pre-wrap"
			data-testid={`${prefix}-last-call`}
		>
			{trace ? `${trace.callback}(${JSON.stringify(trace.payload)})` : m.bench_trace_no_call()}
		</code>
	</div>
{/snippet}

{#snippet builderCard(kind: BuilderKind)}
	<div class="flex min-w-0 flex-col gap-3" data-testid={`bench-${kind}-builder-props`}>
		<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<figure
				class="flex min-w-0 flex-col gap-2"
				data-testid={`bench-${kind}-builder-prop-example-disabled`}
			>
				<figcaption class="font-mono text-xs text-muted-foreground">
					<code>{BENCH_PROPS.disabled}</code>
				</figcaption>
				{#if kind === 'note'}
					<NoteBuilder
						{notes}
						representation="keyboard"
						disabled
						showValidate={false}
						testIdPrefix={`bench-${kind}-builder-props-disabled`}
						onSelect={noop}
					/>
				{:else if kind === 'interval'}
					<IntervalBuilder
						{notes}
						representation="keyboard"
						disabled
						showValidate={false}
						testIdPrefix={`bench-${kind}-builder-props-disabled`}
						onSelect={noop}
					/>
				{:else}
					<ChordBuilder
						{notes}
						representation="keyboard"
						disabled
						showValidate={false}
						testIdPrefix={`bench-${kind}-builder-props-disabled`}
						onSelect={noop}
					/>
				{/if}
			</figure>
			<figure
				class="flex min-w-0 flex-col gap-2"
				data-testid={`bench-${kind}-builder-prop-example-order`}
			>
				<figcaption class="font-mono text-xs text-muted-foreground">
					<code>{`${BENCH_PROPS.showSelectionOrder} ${BENCH_PROPS.noteNaming}="solfege"`}</code>
				</figcaption>
				{#if kind === 'note'}
					<NoteBuilder
						{notes}
						representation="keyboard"
						showSelectionOrder
						noteNaming="solfege"
						showValidate={false}
						testIdPrefix={`bench-${kind}-builder-props-order`}
						onSelect={noop}
					/>
				{:else if kind === 'interval'}
					<IntervalBuilder
						{notes}
						representation="keyboard"
						showSelectionOrder
						noteNaming="solfege"
						showValidate={false}
						testIdPrefix={`bench-${kind}-builder-props-order`}
						onSelect={noop}
					/>
				{:else}
					<ChordBuilder
						{notes}
						representation="keyboard"
						showSelectionOrder
						noteNaming="solfege"
						showValidate={false}
						testIdPrefix={`bench-${kind}-builder-props-order`}
						onSelect={noop}
					/>
				{/if}
			</figure>
		</div>
	</div>
	<div class="flex min-w-0 flex-col gap-3" data-testid={`bench-${kind}-builder-examples`}>
		<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			{#each BUILDER_CARD_REPRESENTATIONS as representation (representation)}
				<figure
					class="flex min-w-0 flex-col gap-2"
					data-testid={`bench-${kind}-builder-example-${representation}`}
				>
					<figcaption class="font-mono text-xs text-muted-foreground">
						{`representation="${representation}"`}
					</figcaption>
					{#if kind === 'note'}
						<NoteBuilder
							{notes}
							{representation}
							containerTestId={builderExampleContainerTestId(kind, representation)}
							expectedIds={BUILDER_EXPECTED_IDS[kind]}
							selectedIds={builderSelected[builderExampleKey(kind, representation)] ?? []}
							testIdPrefix={builderExampleTestIdPrefix(kind, representation)}
							onSelect={(ids: string[]) =>
								handleBuilderSelect(builderExampleKey(kind, representation), ids)}
							onValidate={(ids: string[], correct: boolean) =>
								handleBuilderValidate(builderExampleKey(kind, representation), ids, correct)}
						/>
					{:else if kind === 'interval'}
						<IntervalBuilder
							{notes}
							{representation}
							containerTestId={builderExampleContainerTestId(kind, representation)}
							expectedIds={BUILDER_EXPECTED_IDS[kind]}
							selectedIds={builderSelected[builderExampleKey(kind, representation)] ?? []}
							testIdPrefix={builderExampleTestIdPrefix(kind, representation)}
							onSelect={(ids: string[]) =>
								handleBuilderSelect(builderExampleKey(kind, representation), ids)}
							onValidate={(ids: string[], correct: boolean) =>
								handleBuilderValidate(builderExampleKey(kind, representation), ids, correct)}
						/>
					{:else}
						<ChordBuilder
							{notes}
							{representation}
							containerTestId={builderExampleContainerTestId(kind, representation)}
							expectedIds={BUILDER_EXPECTED_IDS[kind]}
							selectedIds={builderSelected[builderExampleKey(kind, representation)] ?? []}
							testIdPrefix={builderExampleTestIdPrefix(kind, representation)}
							onSelect={(ids: string[]) =>
								handleBuilderSelect(builderExampleKey(kind, representation), ids)}
							onValidate={(ids: string[], correct: boolean) =>
								handleBuilderValidate(builderExampleKey(kind, representation), ids, correct)}
						/>
					{/if}
					{@render callbackTrace(
						builderExampleContainerTestId(kind, representation),
						builderTraces[builderExampleKey(kind, representation)]
					)}
				</figure>
			{/each}
		</div>
	</div>
{/snippet}

<div class="flex flex-col gap-6" data-testid="visual-bench">
	<header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
		<div class="flex flex-col gap-2">
			<h1 class="text-2xl font-semibold tracking-tight">{m.bench_title()}</h1>
			<p class="text-sm text-muted-foreground">{m.bench_description()}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={() => setAllSections(true)}
				data-testid="bench-open-all"
			>
				{m.tree_open_all()}
			</Button>
			<Button
				variant="outline"
				size="sm"
				onclick={() => setAllSections(false)}
				data-testid="bench-close-all"
			>
				{m.tree_close_all()}
			</Button>
		</div>
	</header>

	<Tabs.Root
		value={activeTab}
		onValueChange={(value: string) => {
			if ((BENCH_TAB_IDS as readonly string[]).includes(value)) activeTab = value as BenchTabId;
		}}
		class="gap-4"
	>
		<Tabs.List
			aria-label={m.bench_title()}
			class="flex h-auto w-full flex-wrap justify-start gap-1"
			data-testid="bench-tabs"
		>
			<Tabs.Trigger
				value="representations"
				class="flex-none"
				data-testid="bench-tab-representations"
			>
				{m.bench_tab_representations()}
			</Tabs.Trigger>
			<Tabs.Trigger value="selectors" class="flex-none" data-testid="bench-tab-selectors">
				{m.bench_tab_selectors()}
			</Tabs.Trigger>
			<Tabs.Trigger value="builders" class="flex-none" data-testid="bench-tab-builders">
				{m.bench_tab_builders()}
			</Tabs.Trigger>
			<Tabs.Trigger value="design-system" class="flex-none" data-testid="bench-tab-design-system">
				{m.bench_tab_design_system()}
			</Tabs.Trigger>
			<Tabs.Trigger value="generators" class="flex-none" data-testid="bench-tab-generators">
				{m.bench_tab_generators()}
			</Tabs.Trigger>
			<Tabs.Trigger
				value="answer-controls"
				class="flex-none"
				data-testid="bench-tab-answer-controls"
			>
				{m.bench_tab_answer_controls()}
			</Tabs.Trigger>
			<Tabs.Trigger value="dictations" class="flex-none" data-testid="bench-tab-dictations">
				{m.bench_tab_dictations()}
			</Tabs.Trigger>
			<Tabs.Trigger value="topics" class="flex-none" data-testid="bench-tab-topics">
				{m.bench_tab_topics()}
			</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content
			value="representations"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-representations"
		>
			{#if activeTab === 'representations'}
				<BenchSection
					id="bench-note-name"
					title={m.bench_note_name_title()}
					expanded={expanded['bench-note-name']}
					onToggle={() => toggleSection('bench-note-name')}
				>
					<div class="flex flex-col gap-2" data-testid="bench-note-name-live">
						<h3 class="text-sm font-medium text-muted-foreground">
							{m.bench_variant_interactive()}
						</h3>
						<div class="flex flex-wrap items-center gap-2 text-sm">
							{#each ['C', 'C#4', 'Db4', 'F#3', 'A4'] as note (note)}
								<span class={noteNamePlayable ? 'contents' : 'rounded-md border bg-card px-2 py-1'}>
									<NoteName {note} naming={noteNameNaming} playable={noteNamePlayable} />
								</span>
							{/each}
						</div>
					</div>
					<div class="flex flex-col gap-2" data-testid="bench-note-name-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div class="flex flex-wrap items-center gap-2">
							<code class="font-mono text-xs text-muted-foreground">{BENCH_PROPS.noteNaming}</code>
							<Tabs.Root
								value={noteNameNaming}
								onValueChange={(value: string) => {
									if (value === 'letters' || value === 'solfege') noteNameNaming = value;
								}}
							>
								<Tabs.List aria-label={BENCH_PROPS.noteNaming}>
									<Tabs.Trigger value="letters" data-testid="bench-note-name-naming-letters">
										{m.bench_letters()}
									</Tabs.Trigger>
									<Tabs.Trigger value="solfege" data-testid="bench-note-name-naming-solfege">
										{m.bench_solfege()}
									</Tabs.Trigger>
								</Tabs.List>
							</Tabs.Root>
							<label
								for="bench-note-name-playable-switch"
								class="flex items-center gap-1.5 text-xs font-medium"
							>
								<Switch
									id="bench-note-name-playable-switch"
									bind:checked={noteNamePlayable}
									data-testid="bench-note-name-playable-switch"
								/>
								<span>{BENCH_PROPS.playable}</span>
							</label>
						</div>
					</div>
					<div class="flex flex-col gap-3" data-testid="bench-note-name-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="flex flex-col gap-2" data-testid="bench-note-name-letters">
							<span class="text-xs text-muted-foreground">{m.bench_letters()}</span>
							<div class="flex flex-wrap items-center gap-2 text-sm">
								{#each ['C', 'C#4', 'Db4', 'F#3', 'A4'] as note (note)}
									<span
										class={noteNamePlayable ? 'contents' : 'rounded-md border bg-card px-2 py-1'}
									>
										<NoteName {note} naming="letters" playable={noteNamePlayable} />
									</span>
								{/each}
							</div>
						</div>
						<div class="flex flex-col gap-2" data-testid="bench-note-name-solfege">
							<span class="text-xs text-muted-foreground">{m.bench_solfege()}</span>
							<div class="flex flex-wrap items-center gap-2 text-sm">
								{#each ['C', 'C#4', 'Db4', 'F#3', 'A4'] as note (note)}
									<span
										class={noteNamePlayable ? 'contents' : 'rounded-md border bg-card px-2 py-1'}
									>
										<NoteName {note} naming="solfege" playable={noteNamePlayable} />
									</span>
								{/each}
							</div>
						</div>
					</div>
				</BenchSection>

				<BenchSection
					id="bench-keyboard"
					title={m.bench_keyboard_title()}
					expanded={expanded['bench-keyboard']}
					onToggle={() => toggleSection('bench-keyboard')}
				>
					<div class="flex flex-col gap-2">
						<h3 class="text-sm font-medium text-muted-foreground">
							{m.bench_variant_interactive()}
						</h3>
						<PianoKeyboard
							{notes}
							selectedIds={keyboardSelected}
							highlightedIds={keyboardHighlightedIds}
							disabledIds={keyboardDisabledIds}
							disabled={keyboardDisabled}
							selectable={keyboardSelectable}
							editable={keyboardEditable}
							playable={keyboardPlayable}
							pressedIds={auditionPlayer.pressedIds}
							showNoteNames={keyboardShowNoteNames}
							noteNaming={keyboardNaming}
							showSelectionOrder={keyboardSelectionOrder}
							testIdPrefix="bench-key"
							containerTestId="bench-keyboard-live"
							onNotePressStart={(note: RepresentationNote) => auditionPlayer.press(note)}
							onNotePressEnd={(note: RepresentationNote) => auditionPlayer.release(note.id)}
							onNoteSelect={(note: RepresentationNote, options?: SelectionOptions) =>
								selectKeyboardSelected(note.id, options?.additive ?? false)}
						/>
					</div>

					<div class="flex flex-col gap-3" data-testid="bench-keyboard-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div
							class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/30 p-3"
							data-testid="bench-keyboard-toolbar"
						>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.bench_state_toolbar()}
								</span>
								<div class="flex flex-wrap items-center gap-2">
									<code
										class="font-mono text-xs break-all text-muted-foreground"
										data-testid="bench-keyboard-live-props"
									>
										{keyboardLiveTitle}
									</code>
									<Button
										variant="outline"
										size="sm"
										class="h-7 px-2 text-xs"
										onclick={resetKeyboard}
										data-testid="bench-keyboard-reset"
									>
										{BENCH_ACTIONS.reset}
									</Button>
								</div>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={keyboardDisabled} data-testid="bench-key-disabled-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.disabled}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={keyboardSelectable}
										data-testid="bench-key-selectable-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.selectable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={keyboardEditable} data-testid="bench-key-editable-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.editable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={keyboardPlayable} data-testid="bench-key-playable-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.playable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={keyboardShowNoteNames}
										data-testid="bench-key-names-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.showNoteNames}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={keyboardSelectionOrder}
										data-testid="bench-key-order-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.showSelectionOrder}
									</code>
								</label>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<div class="flex flex-wrap items-center gap-2">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.noteNaming}
									</code>
									<Tabs.Root
										value={keyboardNaming}
										onValueChange={(value: string) => {
											if (value === 'letters' || value === 'solfege') keyboardNaming = value;
										}}
									>
										<Tabs.List aria-label={BENCH_PROPS.noteNaming}>
											<Tabs.Trigger value="letters" data-testid="bench-key-naming-letters">
												{m.bench_letters()}
											</Tabs.Trigger>
											<Tabs.Trigger value="solfege" data-testid="bench-key-naming-solfege">
												{m.bench_solfege()}
											</Tabs.Trigger>
										</Tabs.List>
									</Tabs.Root>
								</div>
							</div>
							<BenchNoteIdPicker
								label={BENCH_PROPS.highlightedIds}
								notes={chromaticNotes}
								selectedIds={keyboardHighlighted}
								noteNaming={keyboardNaming}
								selectedClass="border-amber-500 bg-amber-500/10 text-foreground ring-1 ring-amber-500/40"
								testIdPrefix="bench-key-highlight"
								containerTestId="bench-key-highlighted-picker"
								canClear={keyboardHighlighted.length > 0}
								onToggle={(note: RepresentationNote) => toggleKeyboardHighlighted(note.id)}
								onClear={() => (keyboardHighlighted = [])}
							/>
							<BenchNoteIdPicker
								label={BENCH_PROPS.disabledIds}
								notes={chromaticNotes}
								selectedIds={keyboardDisabledKeys}
								noteNaming={keyboardNaming}
								selectedClass="border-foreground/40 bg-muted text-muted-foreground"
								testIdPrefix="bench-key-disable"
								containerTestId="bench-key-disabled-picker"
								canClear={keyboardDisabledKeys.length > 0}
								onToggle={(note: RepresentationNote) => toggleKeyboardDisabled(note.id)}
								onClear={() => (keyboardDisabledKeys = [])}
							/>
						</div>
					</div>
					<div class="flex flex-col gap-3" data-testid="bench-keyboard-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							{#each keyboardExamples as example (example.id)}
								<figure
									class="grid min-w-0 grid-cols-[1fr_auto] items-start gap-x-2 gap-y-2"
									data-testid={`bench-keyboard-example-${example.id}`}
								>
									<figcaption
										class="font-mono text-xs leading-snug text-balance break-words text-muted-foreground"
										data-testid={`bench-key-example-title-${example.id}`}
									>
										{keyboardPropsTitle(example.props)}
									</figcaption>
									<div class="flex items-center gap-1">
										{#if example.generated}
											<Button
												variant="ghost"
												size="icon-sm"
												onclick={() => regenerateExample(example.id)}
												aria-label={m.bench_regenerate()}
												title={m.bench_regenerate()}
												data-testid={`bench-key-example-regenerate-${example.id}`}
											>
												<RefreshCw class="h-3.5 w-3.5" aria-hidden="true" />
											</Button>
										{/if}
										<Button
											variant="outline"
											size="sm"
											class="h-8 px-2 text-xs"
											onclick={() => useExample(example)}
											data-testid={`bench-key-example-use-${example.id}`}
										>
											{BENCH_ACTIONS.use}
										</Button>
									</div>
									<div class="col-span-2">
										<PianoKeyboard
											{notes}
											compact
											testIdPrefix={`bench-key-${example.id}`}
											containerTestId={`bench-keyboard-example-${example.id}-piano`}
											{...example.props}
											onNoteSelect={(note: RepresentationNote, options?: SelectionOptions) =>
												selectExampleId(example.id, note.id, options?.additive ?? false)}
										/>
									</div>
								</figure>
							{/each}
						</div>
					</div>
				</BenchSection>

				<BenchSection
					id="bench-piano-roll"
					title={m.bench_piano_roll_title()}
					expanded={expanded['bench-piano-roll']}
					onToggle={() => toggleSection('bench-piano-roll')}
				>
					<div class="flex flex-col gap-3" data-testid="bench-piano-roll-interactive">
						<h3 class="text-sm font-medium text-muted-foreground">
							{m.bench_variant_interactive()}
						</h3>
						<div class="flex flex-col gap-2">
							<PianoRoll
								notes={chromaticNotes}
								events={rollDisplayedEvents}
								selectedEventIds={rollSelected}
								highlightedEventIds={rollHighlightedIds}
								disabled={rollDisabled}
								selectable={rollSelectable}
								editable={rollEditable}
								allowResize={rollAllowResize}
								allowMove={rollAllowMove}
								allowBoxSelect={rollAllowBoxSelect}
								showTimeline={rollShowTimeline}
								duration={rollDisplayedDuration}
								snapStep={rollSnapStep ?? undefined}
								defaultDuration={rollDefaultDuration ?? undefined}
								showNoteNames={rollShowNoteNames}
								noteNaming={rollNaming}
								timeScale={rollTimeScale}
								beatsPerBar={rollBeatsPerBar}
								mode={rollMode}
								displayedNoteIds={rollDisplayedNoteIds ?? undefined}
								testIdPrefix="bench-roll-cell"
								containerTestId="bench-roll-live"
								onEventSelect={(event: PianoRollEvent, options?: SelectionOptions) =>
									selectRollEvent(event.id, options)}
								onEventCreate={(event: PianoRollEvent) => storeRollEvent(event)}
								onEventUpdate={(event: PianoRollEvent) => modifyRollEvent(event)}
								onEventDelete={(event: PianoRollEvent) => removeRollEvent(event)}
								onEventSelectionChange={(ids: readonly string[], options?: SelectionOptions) =>
									selectRollEvents(ids, options)}
							/>
						</div>
					</div>
					<div class="flex flex-col gap-3" data-testid="bench-piano-roll-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div
							class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/30 p-3"
							data-testid="bench-piano-roll-toolbar"
						>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.bench_state_toolbar()}
								</span>
								<div class="flex flex-wrap items-center gap-2">
									<code
										class="font-mono text-xs break-all text-muted-foreground"
										data-testid="bench-roll-live-props"
									>
										{rollLiveTitle}
									</code>
									<Button
										variant="outline"
										size="sm"
										class="h-7 px-2 text-xs"
										onclick={resetRoll}
										data-testid="bench-roll-reset"
									>
										{BENCH_ACTIONS.reset}
									</Button>
								</div>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={rollShowNoteNames} data-testid="bench-roll-names-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.showNoteNames}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={rollSelectable}
										data-testid="bench-roll-selectable-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.selectable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={rollEditable} data-testid="bench-roll-editable-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.editable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={rollDisabled} data-testid="bench-roll-disabled-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.disabled}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={rollAllowResize}
										data-testid="bench-roll-allow-resize-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.allowResize}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={rollAllowMove} data-testid="bench-roll-allow-move-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.allowMove}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={rollAllowBoxSelect}
										data-testid="bench-roll-box-select-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.allowBoxSelect}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={rollShowTimeline}
										data-testid="bench-roll-timeline-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.showTimeline}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={rollHighlight} data-testid="bench-roll-highlight-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.highlightedEventIds}
									</code>
								</label>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<label class="flex items-center gap-2 text-sm">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.duration}
									</code>
									<Input
										type="number"
										min="0"
										step="0.25"
										class="h-8 w-20"
										value={rollDurationInputValue}
										aria-label={BENCH_PROPS.duration}
										oninput={setRollDurationFromInput}
										data-testid="bench-roll-duration-input"
									/>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.beatsPerBar}
									</code>
									<Input
										type="number"
										min="1"
										step="1"
										class="h-8 w-20"
										value={rollBeatsPerBar}
										aria-label={BENCH_PROPS.beatsPerBar}
										oninput={(event: Event) => {
											const value = numberInputValue(event);
											if (value !== null && Number.isInteger(value) && value >= 1) {
												rollBeatsPerBar = value;
											}
										}}
										data-testid="bench-roll-beats-per-bar-input"
									/>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.snapStep}
									</code>
									<Input
										type="number"
										min="0"
										step="0.05"
										class="h-8 w-20"
										value={rollSnapStep ?? ''}
										aria-label={BENCH_PROPS.snapStep}
										oninput={(event: Event) => (rollSnapStep = numberInputValue(event))}
										data-testid="bench-roll-snap-step-input"
									/>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.defaultDuration}
									</code>
									<Input
										type="number"
										min="0"
										step="0.25"
										class="h-8 w-20"
										value={rollDefaultDuration ?? ''}
										aria-label={BENCH_PROPS.defaultDuration}
										oninput={(event: Event) => (rollDefaultDuration = numberInputValue(event))}
										data-testid="bench-roll-default-duration-input"
									/>
								</label>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<div class="flex flex-wrap items-center gap-2">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.noteNaming}
									</code>
									<Tabs.Root
										value={rollNaming}
										onValueChange={(value: string) => {
											if (value === 'letters' || value === 'solfege') rollNaming = value;
										}}
									>
										<Tabs.List aria-label={BENCH_PROPS.noteNaming}>
											<Tabs.Trigger value="letters" data-testid="bench-roll-naming-letters">
												{m.bench_letters()}
											</Tabs.Trigger>
											<Tabs.Trigger value="solfege" data-testid="bench-roll-naming-solfege">
												{m.bench_solfege()}
											</Tabs.Trigger>
										</Tabs.List>
									</Tabs.Root>
								</div>
								<div class="flex flex-wrap items-center gap-2">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.timeScale}
									</code>
									<Tabs.Root
										value={rollTimeScale}
										onValueChange={(value: string) => {
											if (value === 'seconds' || value === 'beats' || value === 'bars') {
												rollTimeScale = value;
											}
										}}
									>
										<Tabs.List aria-label={BENCH_PROPS.timeScale}>
											<Tabs.Trigger value="seconds" data-testid="bench-roll-scale-seconds">
												{m.bench_scale_seconds()}
											</Tabs.Trigger>
											<Tabs.Trigger value="beats" data-testid="bench-roll-scale-beats">
												{m.bench_scale_beats()}
											</Tabs.Trigger>
											<Tabs.Trigger value="bars" data-testid="bench-roll-scale-bars">
												{m.bench_scale_bars()}
											</Tabs.Trigger>
										</Tabs.List>
									</Tabs.Root>
								</div>
								<div class="flex flex-wrap items-center gap-2">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.mode}
									</code>
									<Tabs.Root
										value={rollMode}
										onValueChange={(value: string) => {
											if (value === 'pitched' || value === 'rhythm') rollMode = value;
										}}
									>
										<Tabs.List aria-label={BENCH_PROPS.mode}>
											<Tabs.Trigger value="pitched" data-testid="bench-roll-mode-pitched">
												{m.bench_mode_pitched()}
											</Tabs.Trigger>
											<Tabs.Trigger value="rhythm" data-testid="bench-roll-mode-rhythm">
												{m.bench_mode_rhythm()}
											</Tabs.Trigger>
										</Tabs.List>
									</Tabs.Root>
								</div>
							</div>
							<BenchNoteIdPicker
								label={BENCH_PROPS.displayedNoteIds}
								notes={chromaticNotes}
								selectedIds={rollDisplayedNoteIds}
								selectAllWhenNull
								noteNaming={rollNaming}
								selectedClass="border-foreground/40 bg-muted"
								testIdPrefix="bench-roll-displayed"
								containerTestId="bench-roll-displayed-picker"
								canClear={rollDisplayedNoteIds !== null}
								onToggle={(note: RepresentationNote) => toggleRollDisplayedNote(note.id)}
								onClear={() => (rollDisplayedNoteIds = null)}
							/>
						</div>
					</div>
					<div class="flex flex-col gap-3" data-testid="bench-piano-roll-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							{#each rollExamples as example (example.id)}
								<BenchPianoRollExample
									id={example.id}
									label={messageTextWith(`bench_roll_example_${example.id.replaceAll('-', '_')}`) ??
										example.id}
									propsCode={rollExamplePropsCode(example)}
									notes={example.notes}
									initialEvents={example.initialEvents}
									initialSelectedEventIds={example.initialSelectedEventIds}
									initialHighlightedEventIds={example.initialHighlightedEventIds}
									editable={example.editable}
									selectable={example.selectable}
									disabled={example.disabled}
									allowResize={example.allowResize}
									allowMove={example.allowMove}
									duration={example.duration}
									snapStep={example.snapStep}
									defaultDuration={example.defaultDuration}
									showNoteNames={example.showNoteNames}
									noteNaming={example.noteNaming}
									timeScale={example.timeScale}
									mode={example.mode}
									displayedNoteIds={example.displayedNoteIds}
								/>
							{/each}
						</div>
					</div>
				</BenchSection>

				<BenchSection
					id="bench-staff"
					title={m.bench_staff_title()}
					expanded={expanded['bench-staff']}
					onToggle={() => toggleSection('bench-staff')}
				>
					<div class="flex flex-col gap-2">
						<h3 class="text-sm font-medium text-muted-foreground">
							{m.bench_variant_interactive()}
						</h3>
						<StaffNotation
							notes={staffLiveNotes}
							selectedIds={staffSelected}
							disabled={staffDisabled}
							selectable={staffSelectable}
							editable={staffEditable}
							allowBoxSelect={staffAllowBoxSelect}
							chord={staffChord}
							clef={staffClef}
							mode={staffMode}
							containerTestId="bench-staff-live"
							onNoteSelect={(noteId: string, options?: SelectionOptions) =>
								selectStaffSelected(noteId, options?.additive ?? false)}
							onNoteMove={moveStaffNote}
							onNoteUpdate={updateStaffNote}
							onSelectionChange={selectStaffIds}
						/>
					</div>

					<div class="flex flex-col gap-3" data-testid="bench-staff-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div
							class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/30 p-3"
							data-testid="bench-staff-toolbar"
						>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.bench_state_toolbar()}
								</span>
								<div class="flex flex-wrap items-center gap-2">
									<code
										class="font-mono text-xs break-all text-muted-foreground"
										data-testid="bench-staff-live-props"
									>
										{staffLiveTitle}
									</code>
									<Button
										variant="outline"
										size="sm"
										class="h-7 px-2 text-xs"
										onclick={resetStaff}
										data-testid="bench-staff-reset"
									>
										{BENCH_ACTIONS.reset}
									</Button>
								</div>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={staffSelectable}
										data-testid="bench-staff-selectable-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.selectable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={staffEditable} data-testid="bench-staff-editable-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.editable}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={staffAllowBoxSelect}
										data-testid="bench-staff-box-select-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.allowBoxSelect}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={staffDisabled} data-testid="bench-staff-disabled-switch" />
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.disabled}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch bind:checked={staffChord} data-testid="bench-staff-chord-switch" />
									<code class="font-mono text-xs text-muted-foreground">{BENCH_PROPS.chord}</code>
								</label>
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<code class="font-mono text-xs text-muted-foreground">{BENCH_PROPS.clef}</code>
								<Tabs.Root
									value={staffClef}
									onValueChange={(value: string) => {
										if (
											value === 'treble' ||
											value === 'bass' ||
											value === 'alto' ||
											value === 'none'
										) {
											staffClef = value;
										}
									}}
								>
									<Tabs.List aria-label={BENCH_PROPS.clef}>
										<Tabs.Trigger value="treble" data-testid="bench-staff-clef-treble">
											{m.bench_clef_treble()}
										</Tabs.Trigger>
										<Tabs.Trigger value="bass" data-testid="bench-staff-clef-bass">
											{m.bench_clef_bass()}
										</Tabs.Trigger>
										<Tabs.Trigger value="alto" data-testid="bench-staff-clef-alto">
											{m.bench_clef_alto()}
										</Tabs.Trigger>
										<Tabs.Trigger value="none" data-testid="bench-staff-clef-none">
											{m.bench_clef_none()}
										</Tabs.Trigger>
									</Tabs.List>
								</Tabs.Root>
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<code class="font-mono text-xs text-muted-foreground">{BENCH_PROPS.mode}</code>
								<Tabs.Root
									value={staffMode}
									onValueChange={(value: string) => {
										if (value === 'pitched' || value === 'rhythm') {
											staffMode = value;
										}
									}}
								>
									<Tabs.List aria-label={BENCH_PROPS.mode}>
										<Tabs.Trigger value="pitched" data-testid="bench-staff-mode-pitched">
											{m.bench_mode_pitched()}
										</Tabs.Trigger>
										<Tabs.Trigger value="rhythm" data-testid="bench-staff-mode-rhythm">
											{m.bench_mode_rhythm()}
										</Tabs.Trigger>
									</Tabs.List>
								</Tabs.Root>
							</div>
						</div>
					</div>
					<div class="flex flex-col gap-3" data-testid="bench-staff-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<figure class="flex min-w-0 flex-col gap-2">
								<figcaption class="font-mono text-xs text-muted-foreground">
									{`${BENCH_PROPS.clef}="bass"`}
								</figcaption>
								<StaffNotation
									notes={bassStaffNotes}
									clef="bass"
									containerTestId="bench-staff-example-bass"
								/>
							</figure>
							<figure class="flex min-w-0 flex-col gap-2">
								<figcaption class="font-mono text-xs text-muted-foreground">
									{`${BENCH_PROPS.mode}="rhythm"`}
								</figcaption>
								<StaffNotation
									notes={staffNotes}
									mode="rhythm"
									containerTestId="bench-staff-example-rhythm"
								/>
							</figure>
							<figure class="flex min-w-0 flex-col gap-2">
								<figcaption class="font-mono text-xs text-muted-foreground">
									{`${BENCH_PROPS.chord} (C7)`}
								</figcaption>
								<StaffNotation
									notes={c7StaffNotes}
									chord
									containerTestId="bench-staff-example-chord"
								/>
							</figure>
							<figure class="flex min-w-0 flex-col gap-2">
								<figcaption class="flex flex-col gap-0.5">
									<span class="font-mono text-xs text-muted-foreground">
										{`${BENCH_PROPS.measureCapacityBeats}={4}`}
									</span>
									<span class="text-xs text-muted-foreground">
										{m.bench_staff_example_multi_measure_rhythm()}
									</span>
								</figcaption>
								<StaffNotation
									notes={multiMeasureStaffNotes}
									mode="rhythm"
									clef="none"
									measureCapacityBeats={4}
									segmentBoundaries={[8]}
									selectable={false}
									containerTestId="bench-staff-example-multi-measure-rhythm"
								/>
							</figure>
						</div>
					</div>
				</BenchSection>
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="selectors"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-selectors"
		>
			{#if activeTab === 'selectors'}
				<BenchSection
					id="bench-note-selector"
					title={m.answer_control_note_selector()}
					expanded={expanded['bench-note-selector']}
					onToggle={() => toggleSection('bench-note-selector')}
				>
					<div class="flex min-w-0 flex-col gap-3" data-testid="bench-note-selector-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div
							class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/30 p-3"
							data-testid="bench-note-selector-toolbar"
						>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.bench_state_toolbar()}
								</span>
								<code
									class="font-mono text-xs break-all text-muted-foreground"
									data-testid="bench-note-selector-live-props"
								>
									{noteSelectorLiveProps}
								</code>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={noteSelectorShowLetter}
										data-testid="bench-note-selector-show-letter-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.showLetter}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={noteSelectorShowAccidental}
										data-testid="bench-note-selector-show-accidental-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.showAccidental}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={noteSelectorAllowNatural}
										data-testid="bench-note-selector-allow-natural-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.allowNatural}
									</code>
								</label>
								<label class="flex items-center gap-2 text-sm">
									<Switch
										bind:checked={noteSelectorDisabled}
										data-testid="bench-note-selector-disabled-switch"
									/>
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.disabled}
									</code>
								</label>
							</div>
							<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
								<div class="flex flex-wrap items-center gap-2">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.accidentalDisplay}
									</code>
									<Tabs.Root
										value={noteSelectorAccidentalDisplay}
										onValueChange={(value: string) => {
											if (value === 'symbols' || value === 'full') {
												noteSelectorAccidentalDisplay = value;
											}
										}}
									>
										<Tabs.List aria-label={BENCH_PROPS.accidentalDisplay}>
											{#each NOTE_ACCIDENTAL_DISPLAY_OPTIONS as option (option)}
												<Tabs.Trigger
													value={option}
													data-testid={`bench-note-selector-accidental-display-${option}`}
												>
													{option}
												</Tabs.Trigger>
											{/each}
										</Tabs.List>
									</Tabs.Root>
								</div>
								<div class="flex flex-wrap items-center gap-2">
									<code class="font-mono text-xs text-muted-foreground">
										{BENCH_PROPS.noteNaming}
									</code>
									<Tabs.Root
										value={noteSelectorNaming}
										onValueChange={(value: string) => {
											if (value === 'letters' || value === 'solfege') {
												noteSelectorNaming = value;
											}
										}}
									>
										<Tabs.List aria-label={BENCH_PROPS.noteNaming}>
											<Tabs.Trigger
												value="letters"
												data-testid="bench-note-selector-naming-letters"
											>
												{m.bench_letters()}
											</Tabs.Trigger>
											<Tabs.Trigger
												value="solfege"
												data-testid="bench-note-selector-naming-solfege"
											>
												{m.bench_solfege()}
											</Tabs.Trigger>
										</Tabs.List>
									</Tabs.Root>
								</div>
							</div>
						</div>
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<figure
								class="flex min-w-0 flex-col gap-2"
								data-testid="bench-note-selector-example-accidentals"
							>
								<figcaption class="text-xs text-muted-foreground">
									{m.bench_note_selector_accidentals()}
								</figcaption>
								<NoteSelector
									allowAccidentals
									selected={noteSelectorExampleSelection}
									onSelect={(answer: ParsedNoteSelection) =>
										(noteSelectorExampleSelection = answer)}
								/>
							</figure>
							<figure
								class="flex min-w-0 flex-col gap-2"
								data-testid="bench-note-selector-example-disabled"
							>
								<figcaption class="text-xs text-muted-foreground">
									{m.bench_disabled()}
								</figcaption>
								<NoteSelector allowAccidentals disabled onSelect={noop} testIdPrefix="disabled" />
							</figure>
						</div>
					</div>
					<div class="flex min-w-0 flex-col gap-3" data-testid="bench-note-selector-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="flex flex-col gap-1 text-xs text-muted-foreground">
							<p data-testid="bench-note-selector-compatibility">
								{m.bench_selector_compatible_hint({
									representations: representationListLabels(noteSelectorRepresentations)
								})}
							</p>
							<p data-testid="bench-note-selector-incompatibility">
								{m.bench_selector_incompatible_hint({
									representations: representationListLabels(noteSelectorIncompatibleRepresentations)
								})}
							</p>
						</div>
						<div class="flex min-w-0 flex-col gap-2" data-testid="bench-note-selector-example">
							<NoteSelector
								selected={noteSelectorSelection}
								showLetter={noteSelectorShowLetter}
								showAccidental={noteSelectorShowAccidental}
								allowNatural={noteSelectorAllowNatural}
								accidentalDisplay={noteSelectorAccidentalDisplay}
								noteNaming={noteSelectorNaming}
								disabled={noteSelectorDisabled}
								testIdPrefix="bench-note-example"
								onSelect={handleNoteSelectorSelect}
							/>
							{@render callbackTrace('bench-note-selector', noteSelectorTrace)}
						</div>
					</div>
				</BenchSection>

				<BenchSection
					id="bench-interval-selector"
					title={m.answer_control_interval_selector()}
					expanded={expanded['bench-interval-selector']}
					onToggle={() => toggleSection('bench-interval-selector')}
				>
					<div class="flex min-w-0 flex-col gap-3" data-testid="bench-interval-selector-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<figure
								class="flex min-w-0 flex-col gap-2"
								data-testid="bench-interval-selector-example-whole"
							>
								<figcaption class="text-xs text-muted-foreground">
									{m.bench_selector_whole_answer()}
								</figcaption>
								<IntervalSelector selected={{ number: 5, quality: 'perfect' }} onSelect={noop} />
							</figure>
							<figure
								class="flex min-w-0 flex-col gap-2"
								data-testid="bench-interval-selector-example-disabled"
							>
								<figcaption class="text-xs text-muted-foreground">
									{m.bench_disabled()}
								</figcaption>
								<IntervalSelector disabled onSelect={noop} testIdPrefix="bench-interval-disabled" />
							</figure>
						</div>
					</div>
					<div class="flex min-w-0 flex-col gap-3" data-testid="bench-interval-selector-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="flex flex-col gap-1">
							<span class="text-xs text-muted-foreground">
								{m.bench_selector_representation()}
							</span>
							<Tabs.Root
								value={activeIntervalRepresentation ?? ''}
								onValueChange={(value: string) => {
									if ((intervalSelectorRepresentations as readonly string[]).includes(value)) {
										intervalSelectorRepresentation = value as CanonicalRepresentation;
									}
								}}
							>
								<Tabs.List
									aria-label={m.bench_selector_representation()}
									class="flex h-auto w-full flex-wrap justify-start gap-1"
								>
									{#each intervalSelectorRepresentations as representation (representation)}
										<Tabs.Trigger
											value={representation}
											class="flex-none"
											data-testid={`bench-interval-selector-representation-${representation}`}
										>
											{representationLabel(representation)}
										</Tabs.Trigger>
									{/each}
								</Tabs.List>
							</Tabs.Root>
						</div>
						<div
							class="flex min-w-0 flex-col gap-2"
							data-testid="bench-interval-selector-example"
							data-representation={activeIntervalRepresentation ?? ''}
						>
							<IntervalSelector
								representation={activeIntervalRepresentation}
								selected={intervalSelectorSelection}
								testIdPrefix="bench-interval-example"
								onSelect={handleIntervalSelectorSelect}
							/>
							{@render callbackTrace('bench-interval-selector', intervalSelectorTrace)}
						</div>
					</div>
				</BenchSection>

				<BenchSection
					id="bench-chord-selector"
					title={m.answer_control_chord_selector()}
					expanded={expanded['bench-chord-selector']}
					onToggle={() => toggleSection('bench-chord-selector')}
				>
					<div class="flex min-w-0 flex-col gap-3" data-testid="bench-chord-selector-props">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_props_title()}</h3>
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<figure
								class="flex min-w-0 flex-col gap-2"
								data-testid="bench-chord-selector-example-accidentals"
							>
								<figcaption class="text-xs text-muted-foreground">
									{m.bench_note_selector_accidentals()}
								</figcaption>
								<ChordSelector
									representation="keyboard"
									selected={chordSelectorExampleSelection}
									allowAccidentals
									testIdPrefix="bench-chord"
									onSelect={(answer: ParsedChordSelection) =>
										(chordSelectorExampleSelection = answer)}
								/>
							</figure>
							<figure
								class="flex min-w-0 flex-col gap-2"
								data-testid="bench-chord-selector-example-disabled"
							>
								<figcaption class="text-xs text-muted-foreground">
									{m.bench_disabled()}
								</figcaption>
								<ChordSelector
									representation="staff"
									selected={{ quality: 'major' }}
									disabled
									testIdPrefix="bench-chord-staff"
									onSelect={noop}
								/>
							</figure>
						</div>
					</div>
					<div class="flex min-w-0 flex-col gap-3" data-testid="bench-chord-selector-examples">
						<h3 class="text-sm font-medium text-muted-foreground">{m.bench_examples_title()}</h3>
						<div class="flex flex-col gap-1">
							<span class="text-xs text-muted-foreground">
								{m.bench_selector_representation()}
							</span>
							<Tabs.Root
								value={activeChordRepresentation ?? ''}
								onValueChange={(value: string) => {
									if ((chordSelectorRepresentations as readonly string[]).includes(value)) {
										chordSelectorRepresentation = value as CanonicalRepresentation;
									}
								}}
							>
								<Tabs.List
									aria-label={m.bench_selector_representation()}
									class="flex h-auto w-full flex-wrap justify-start gap-1"
								>
									{#each chordSelectorRepresentations as representation (representation)}
										<Tabs.Trigger
											value={representation}
											class="flex-none"
											data-testid={`bench-chord-selector-representation-${representation}`}
										>
											{representationLabel(representation)}
										</Tabs.Trigger>
									{/each}
								</Tabs.List>
							</Tabs.Root>
						</div>
						<div
							class="flex min-w-0 flex-col gap-2"
							data-testid="bench-chord-selector-example"
							data-representation={activeChordRepresentation ?? ''}
						>
							<ChordSelector
								representation={activeChordRepresentation}
								selected={chordSelectorSelection}
								testIdPrefix="bench-chord-example"
								onSelect={handleChordSelectorSelect}
							/>
							{@render callbackTrace('bench-chord-selector', chordSelectorTrace)}
						</div>
					</div>
				</BenchSection>
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="builders"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-builders"
		>
			{#if activeTab === 'builders'}
				{#each BUILDER_KINDS as kind (kind)}
					<BenchSection
						id={`bench-${kind}-builder`}
						title={kind === 'note'
							? m.answer_control_note_builder()
							: kind === 'interval'
								? m.answer_control_interval_builder()
								: m.answer_control_chord_builder()}
						expanded={expanded[`bench-${kind}-builder`]}
						onToggle={() => toggleSection(`bench-${kind}-builder`)}
					>
						{@render builderCard(kind)}
					</BenchSection>
				{/each}
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="design-system"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-design-system"
		>
			{#if activeTab === 'design-system'}
				<BenchSection
					id="bench-answer-buttons"
					title={m.bench_answer_buttons_title()}
					expanded={expanded['bench-answer-buttons']}
					onToggle={() => toggleSection('bench-answer-buttons')}
				>
					<div class="flex flex-wrap gap-2">
						<AnswerButton tone="default">{m.bench_answer_button_default()}</AnswerButton>
						<AnswerButton tone="selected">{m.bench_answer_button_selected()}</AnswerButton>
						<AnswerButton tone="correct" data-testid="bench-answer-button-correct">
							{m.bench_answer_button_correct()}
						</AnswerButton>
						<AnswerButton tone="incorrect" data-testid="bench-answer-button-incorrect">
							{m.bench_answer_button_incorrect()}
						</AnswerButton>
						<AnswerButton disabled>{m.bench_answer_button_disabled()}</AnswerButton>
					</div>
				</BenchSection>
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="generators"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-generators"
		>
			{#if activeTab === 'generators'}
				<BenchSection
					id="bench-generator-matrix-section"
					title={m.bench_generator_matrix_title()}
					expanded={true}
					onToggle={() => {}}
				>
					<p class="text-sm text-muted-foreground">{m.bench_generator_matrix_description()}</p>
					<div class="max-w-full overflow-x-auto" data-testid="bench-generator-matrix-wrap">
						<table
							class="w-full min-w-max border-collapse text-left text-sm"
							data-testid="bench-generator-matrix"
						>
							<thead>
								<tr class="border-b">
									<th class="px-2 py-1.5 font-medium">{m.bench_matrix_generator()}</th>
									<th class="px-2 py-1.5 font-medium">{m.bench_property_predicates()}</th>
									{#each GENERATOR_BOOLEAN_PROPERTIES as property (property)}
										<th class="px-2 py-1.5 font-medium">
											{messageTextWith(`bench_property_${property}`) ?? property}
										</th>
									{/each}
									<th class="px-2 py-1.5 font-medium">{m.bench_property_formats()}</th>
									<th class="px-2 py-1.5 font-medium">{m.bench_property_answer_controls()}</th>
								</tr>
							</thead>
							<tbody>
								{#each GENERATOR_KINDS as kind (kind)}
									<tr
										class="border-b last:border-b-0"
										data-testid={`bench-generator-matrix-row-${kind}`}
									>
										<th scope="row" class="px-2 py-1.5 font-medium whitespace-nowrap">
											{musicalObjectKindLabel(kind)}
										</th>
										<td
											class="px-2 py-1.5 text-xs"
											data-testid={`bench-generator-matrix-${kind}-predicates`}
											data-values={getAllowedDiscriminatePredicates(kind).join(' ')}
										>
											{generatorPredicates(kind)}
										</td>
										{#each GENERATOR_BOOLEAN_PROPERTIES as property (property)}
											<td
												class="px-2 py-1.5 text-center text-xs"
												data-testid={`bench-generator-matrix-${kind}-${property}`}
												data-value={OBJECT_PROPERTIES[kind][property] ? 'true' : 'false'}
											>
												{#if OBJECT_PROPERTIES[kind][property]}
													{m.bench_matrix_yes()}
												{/if}
											</td>
										{/each}
										<td
											class="px-2 py-1.5 text-xs"
											data-testid={`bench-generator-matrix-${kind}-formats`}
											data-values={getAllowedQuestionFormats(kind).join(' ')}
										>
											{generatorFormats(kind)}
										</td>
										<td
											class="px-2 py-1.5 text-xs"
											data-testid={`bench-generator-matrix-${kind}-answer-controls`}
											data-values={getAllowedAnswerControls(kind).join(' ')}
										>
											{generatorAnswerControls(kind)}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</BenchSection>
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="answer-controls"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-answer-controls"
		>
			{#if activeTab === 'answer-controls'}
				<BenchSection
					id="bench-answer-control-matrix-section"
					title={m.bench_answer_control_matrix_title()}
					expanded={true}
					onToggle={() => {}}
				>
					<p class="text-sm text-muted-foreground">{m.bench_answer_control_matrix_description()}</p>
					<div class="max-w-full overflow-x-auto" data-testid="bench-answer-control-matrix-wrap">
						<table
							class="w-full min-w-max border-collapse text-left text-sm"
							data-testid="bench-answer-control-matrix"
						>
							<thead>
								<tr class="border-b">
									<th class="px-2 py-1.5 font-medium">{m.bench_matrix_answer_control()}</th>
									{#each CANONICAL_REPRESENTATIONS as representation (representation)}
										<th class="px-2 py-1.5 text-xs font-medium whitespace-nowrap">
											{representationLabel(representation)}
										</th>
									{/each}
								</tr>
							</thead>
							<tbody>
								{#each ANSWER_CONTROL_IDS as control (control)}
									<tr
										class="border-b last:border-b-0"
										data-testid={`bench-answer-matrix-row-${control}`}
									>
										<th scope="row" class="px-2 py-1.5 font-medium whitespace-nowrap">
											{answerControlLabel(control)}
										</th>
										{#each CANONICAL_REPRESENTATIONS as representation (representation)}
											<td
												class={[
													'px-2 py-1.5 text-center text-xs whitespace-nowrap',
													isAnswerControlCompatible(control, representation)
														? 'font-medium text-foreground'
														: ''
												]}
												data-testid={`bench-answer-matrix-${control}-${representation}`}
												data-compatible={isAnswerControlCompatible(control, representation)
													? 'true'
													: 'false'}
											>
												{isAnswerControlCompatible(control, representation)
													? m.bench_matrix_compatible()
													: ''}
											</td>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</BenchSection>
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="dictations"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-dictations"
		>
			{#if activeTab === 'dictations'}
				<div class="flex flex-col gap-1">
					<h3 class="text-lg leading-snug font-semibold">
						{m.bench_dictation_preview_title()}
					</h3>
					<p class="text-sm text-muted-foreground">
						{m.bench_dictation_preview_description()}
					</p>
				</div>
				{#each DICTATION_PREVIEW_GROUPS as group (group)}
					<BenchSection
						id={`bench-dictation-preview-${group}`}
						title={dictationPreviewGroupTitle(group)}
						expanded={expanded[`bench-dictation-preview-${group}`]}
						onToggle={() => toggleSection(`bench-dictation-preview-${group}`)}
					>
						<DictationPreview {group} />
					</BenchSection>
				{/each}
			{/if}
		</Tabs.Content>

		<Tabs.Content
			value="topics"
			class="flex min-w-0 flex-col gap-6"
			data-testid="bench-panel-topics"
		>
			{#if activeTab === 'topics'}
				<BenchSection
					id="bench-content-preview"
					title={m.bench_content_preview_title()}
					expanded={expanded['bench-content-preview']}
					onToggle={() => toggleSection('bench-content-preview')}
				>
					<p class="text-sm text-muted-foreground">{m.bench_content_preview_description()}</p>
					<ul class="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
						{#each topicContentModules as module (module.id)}
							<li>
								<a
									href={resolve('/bench/topics/[topicId]', { topicId: module.id })}
									class="text-primary underline-offset-4 hover:underline"
									data-testid="bench-content-preview-link"
								>
									{topicTitle(module)}
								</a>
							</li>
						{/each}
					</ul>
				</BenchSection>
			{/if}
		</Tabs.Content>
	</Tabs.Root>
</div>
