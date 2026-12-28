import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('#lib/audio/note-player.ts', () => ({
	playNoteInfo: vi.fn(),
	playFrequencyHz: vi.fn(),
	playChordNotes: vi.fn()
}));
vi.mock('#lib/representation/staff-adapter.ts', () => ({
	renderStaff: vi.fn(() => ({ destroy: () => {} }))
}));
import ChordRepresentation from './ChordRepresentation.svelte';
import IntervalRepresentation from './IntervalRepresentation.svelte';
import NoteRepresentation from './NoteRepresentation.svelte';
import NoteSelector from './NoteSelector.svelte';
import NoteName from './NoteName.svelte';
import NotationNudge from './NotationNudge.svelte';
import RepresentationToggles from './RepresentationToggles.svelte';
import SynchronizedNoteRepresentations from './SynchronizedNoteRepresentations.svelte';
import VisualBench from './VisualBench.svelte';
import PianoKeyboard from './representations/PianoKeyboard.svelte';
import PianoRoll from './representations/PianoRoll.svelte';
import StaffNotation from './representations/StaffNotation.svelte';
import {
	ANSWER_CONTROL_IDS,
	ANSWER_CONTROL_REGISTRY,
	CANONICAL_REPRESENTATIONS,
	GENERATOR_KINDS,
	OBJECT_PROPERTIES,
	createSpelledNote,
	getAllowedAnswerControls,
	getAllowedDiscriminatePredicates,
	getAllowedQuestionFormats,
	isAnswerControlCompatible,
	notesInOctave,
	parseChordSymbol
} from '#lib/domain/index.ts';
import { renderStaff } from '#lib/representation/staff-adapter.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import {
	createFakeAudioPort,
	createFakeClock,
	type FakeAudioPort,
	type FakeClock
} from '#lib/testing/ports.ts';

let audio: FakeAudioPort;
let clock: FakeClock;

beforeEach(() => {
	audio = createFakeAudioPort();
	clock = createFakeClock(0);
	configurePorts({ audio, clock });
});

afterEach(() => {
	resetPorts();
});

describe('NoteName', () => {
	it('renders note parts in separate spans with the canonical text content', () => {
		const { unmount } = render(NoteName, { note: 'C#4', naming: 'letters' });
		const root = document.querySelector('[data-note-name="C#4"]')!;
		expect(root.textContent).toBe('C♯4');
		expect(root.querySelector('[data-note-part="base"]')?.textContent).toBe('C');
		expect(root.querySelector('[data-note-part="accidental"]')?.textContent).toBe('♯');
		expect(root.querySelector('[data-note-part="octave"]')?.textContent).toBe('4');
		unmount();

		const { unmount: unmountSolfege } = render(NoteName, { note: 'Eb3', naming: 'solfege' });
		const solfegeRoot = document.querySelector('[data-note-name="Eb3"]')!;
		expect(solfegeRoot.textContent).toBe('Mi♭3');
		expect(solfegeRoot.querySelector('[data-note-part="base"]')?.textContent).toBe('Mi');
		expect(solfegeRoot.querySelector('[data-note-part="accidental"]')?.textContent).toBe('♭');
		expect(solfegeRoot.querySelector('[data-note-part="octave"]')?.textContent).toBe('3');
		unmountSolfege();
	});
});

describe('synchronized representations', () => {
	it('keeps keyboard and grid selection synchronized in selectable mode', async () => {
		render(SynchronizedNoteRepresentations, {
			representations: ['keyboard', 'piano-roll'],
			notes: notesInOctave(4),
			selectable: true,
			playable: false
		});

		await fireEvent.click(screen.getByTestId('note-representation-key-C4'));
		expect(
			screen.getByTestId('note-representation-piano-roll-C4').getAttribute('aria-pressed')
		).toBe('true');

		await fireEvent.click(screen.getByTestId('note-representation-piano-roll-D4'));
		expect(screen.getByTestId('note-representation-key-D4').getAttribute('aria-pressed')).toBe(
			'true'
		);
		expect(screen.getByTestId('note-representation-key-C4').getAttribute('aria-pressed')).toBe(
			'false'
		);
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(false);
	});

	it('plays a held note through the injected audio port when playable', async () => {
		render(SynchronizedNoteRepresentations, {
			representations: ['keyboard'],
			notes: notesInOctave(4),
			selectable: true,
			playable: true
		});
		const key = screen.getByTestId('note-representation-key-C4');
		await fireEvent.pointerDown(key, { pointerId: 1, button: 0 });
		expect(audio.calls).toContainEqual({
			method: 'pressNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('note-representation-key-C4').getAttribute('data-pressed')).toBe(
				'true'
			)
		);
		await fireEvent.pointerUp(key, { pointerId: 1 });
		clock.advance(120);
		await waitFor(() =>
			expect(
				screen.getByTestId('note-representation-key-C4').getAttribute('data-pressed')
			).toBeNull()
		);
		expect(audio.calls).toContainEqual({
			method: 'releaseNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
	});

	it('removes staff toggles when hide staff is on and reports toggles', async () => {
		const onchange = vi.fn();
		render(RepresentationToggles, {
			spec: { default: 'keyboard', allowed: ['keyboard', 'piano-roll', 'staff'] },
			value: ['keyboard'],
			hideStaff: true,
			onchange
		});

		expect(screen.queryByTestId('representation-toggle-staff')).toBeNull();
		expect(screen.getByTestId('representation-toggle-piano-roll')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('representation-toggle-piano-roll'));
		expect(onchange).toHaveBeenCalledWith(['keyboard', 'piano-roll']);
	});

	it('renders the notation nudge as a help popover that links to the note-reading tutorial', async () => {
		const { unmount } = render(NotationNudge, { visible: true });
		const trigger = screen.getByTestId('notation-nudge-trigger');
		expect(trigger.tagName).toBe('BUTTON');
		expect(trigger.querySelector('svg.lucide-circle-help')).toBeTruthy();
		expect(screen.queryByTestId('notation-nudge-link')).toBeNull();

		await fireEvent.click(trigger);
		await waitFor(() =>
			expect(screen.getByTestId('notation-nudge-link').getAttribute('href')).toBe(
				'/topics/staff-reading/tutorial'
			)
		);

		await fireEvent.keyDown(document, { key: 'Escape' });
		await waitFor(() => expect(screen.queryByTestId('notation-nudge-link')).toBeNull());
		unmount();

		render(NotationNudge, { visible: false });
		expect(screen.queryByTestId('notation-nudge')).toBeNull();
	});

	it('opens the notation nudge popover from the keyboard', async () => {
		render(NotationNudge, { visible: true });
		const trigger = screen.getByTestId('notation-nudge-trigger');
		trigger.focus();
		await fireEvent.keyDown(trigger, { key: 'Enter' });
		await waitFor(() => expect(screen.getByTestId('notation-nudge-link')).toBeTruthy());
	});
});

describe('PianoKeyboard', () => {
	it('labels black keys with accidentals and emits the selected note', async () => {
		const onNoteSelect = vi.fn();
		render(PianoKeyboard, {
			notes: notesInOctave(4),
			allowAllKeys: true,
			showNoteNames: true,
			onNoteSelect
		});

		const sharpKey = screen.getByTestId('piano-key-C#4');
		expect(sharpKey.textContent).toContain('C♯');
		expect(sharpKey.getAttribute('aria-label')).toBe('C♯4');
		await fireEvent.click(screen.getByTestId('piano-key-C4'));
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));
	});

	it('reports plain and Shift selection modifiers', async () => {
		const onNoteSelect = vi.fn();
		render(PianoKeyboard, {
			notes: notesInOctave(4),
			selectedIds: ['C4'],
			onNoteSelect
		});
		await fireEvent.click(screen.getByTestId('piano-key-E4'));
		expect(onNoteSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'E4' }));
		await fireEvent.click(screen.getByTestId('piano-key-C4'), { shiftKey: true });
		expect(onNoteSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'C4' }), {
			additive: true
		});
	});

	it('hides note names by default', () => {
		render(PianoKeyboard, { notes: notesInOctave(4), onNoteSelect: vi.fn() });
		expect(screen.getByTestId('piano-key-C4').textContent?.trim()).toBe('');
		expect(screen.getByTestId('piano-key-C#4').textContent?.trim()).toBe('');
	});

	it('keeps note names visible on disabled keys', () => {
		render(PianoKeyboard, {
			notes: notesInOctave(4),
			disabledIds: ['C4', 'C#4'],
			showNoteNames: true,
			onNoteSelect: vi.fn()
		});
		expect(screen.getByTestId('piano-key-C4').textContent).toContain('C');
		expect(screen.getByTestId('piano-key-C#4').textContent).toContain('C♯');
		expect(screen.getByTestId('piano-key-C#4').querySelector('svg')).toBeTruthy();
	});

	it('keeps black keys enabled by default and supports per-key disabled and highlighted states', async () => {
		const onNoteSelect = vi.fn();
		const { rerender } = render(PianoKeyboard, {
			notes: notesInOctave(4),
			showNoteNames: true,
			onNoteSelect
		});
		const sharpKey = screen.getByTestId('piano-key-C#4');
		expect(sharpKey.hasAttribute('disabled')).toBe(false);
		expect(sharpKey.textContent).toContain('C♯');
		await fireEvent.click(sharpKey);
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'C#4' }));

		await rerender({
			notes: notesInOctave(4),
			disabledIds: ['C#4'],
			highlightedIds: ['C4', 'E4'],
			onNoteSelect
		});
		expect(screen.getByTestId('piano-key-C#4').hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('piano-key-C4').hasAttribute('disabled')).toBe(false);
		expect(screen.getByTestId('piano-key-C4').getAttribute('data-highlighted')).toBe('true');
		expect(screen.getByTestId('piano-key-E4').getAttribute('data-highlighted')).toBe('true');
	});

	it('aligns selection order badges without shifting the key label on black keys', () => {
		render(PianoKeyboard, {
			notes: notesInOctave(4),
			selectedIds: ['C4', 'C#4'],
			showSelectionOrder: true,
			showNoteNames: true
		});
		const whiteOrder = [...screen.getByTestId('piano-key-C4').querySelectorAll('span')].find(
			(span) => span.textContent?.trim() === '1'
		);
		const blackKey = screen.getByTestId('piano-key-C#4');
		const blackOrder = [...blackKey.querySelectorAll('span')].find(
			(span) => span.textContent?.trim() === '2'
		);
		expect(whiteOrder?.className).toContain('absolute');
		expect(blackOrder?.className).toContain('absolute');
		expect(blackOrder?.className).toContain('border-background');
		expect(blackOrder?.className).toContain('text-background');
		expect(blackKey.textContent).toContain('C♯');
	});

	it('reports selection when selectable and non-editable, and stays inert and muted when disabled', async () => {
		const onNoteSelect = vi.fn();
		const { rerender } = render(PianoKeyboard, {
			notes: notesInOctave(4),
			selectedIds: ['D4'],
			selectable: true,
			editable: false,
			onNoteSelect
		});
		expect(screen.getByTestId('piano-key-D4').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('piano-keyboard').getAttribute('data-selectable')).toBe('true');
		expect(screen.getByTestId('piano-keyboard').getAttribute('data-editable')).toBe('false');
		expect(screen.getByTestId('piano-keyboard').hasAttribute('data-readonly')).toBe(false);

		await fireEvent.click(screen.getByTestId('piano-key-C4'));
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));

		await rerender({
			notes: notesInOctave(4),
			selectedIds: ['D4'],
			selectable: false,
			editable: true,
			onNoteSelect
		});
		onNoteSelect.mockClear();
		await fireEvent.click(screen.getByTestId('piano-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
		expect(screen.getByTestId('piano-keyboard').getAttribute('data-selectable')).toBe('false');
		expect(screen.getByTestId('piano-keyboard').getAttribute('data-editable')).toBe('true');

		await rerender({
			notes: notesInOctave(4),
			selectedIds: ['D4'],
			disabled: true,
			onNoteSelect
		});
		expect(screen.getByTestId('piano-key-C4').hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('piano-key-C4').className).toContain('cursor-not-allowed');
		expect(screen.getByTestId('piano-keyboard').className).toContain('opacity-60');
		expect(screen.getByTestId('piano-keyboard').getAttribute('data-disabled')).toBe('true');
		await fireEvent.click(screen.getByTestId('piano-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
	});

	it('emits press and release intents on pointer gestures and renders controlled pressed state', async () => {
		const onNotePressStart = vi.fn();
		const onNotePressEnd = vi.fn();
		const { rerender } = render(PianoKeyboard, {
			notes: notesInOctave(4),
			playable: true,
			pressedIds: [],
			onNotePressStart,
			onNotePressEnd
		});
		expect(screen.getByTestId('piano-keyboard').getAttribute('data-playable')).toBe('true');
		const c4 = screen.getByTestId('piano-key-C4');
		expect(c4.getAttribute('data-pressed')).toBeNull();

		await fireEvent.pointerDown(c4, { pointerId: 1, button: 0 });
		expect(onNotePressStart).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));
		expect(onNotePressEnd).not.toHaveBeenCalled();

		await rerender({
			notes: notesInOctave(4),
			playable: true,
			pressedIds: ['C4'],
			onNotePressStart,
			onNotePressEnd
		});
		expect(screen.getByTestId('piano-key-C4').getAttribute('data-pressed')).toBe('true');
		expect(screen.getByTestId('piano-key-C4').className).toContain('key-pressed');
		expect(screen.getByTestId('piano-key-C4').getAttribute('data-selected')).toBeNull();

		await fireEvent.pointerUp(screen.getByTestId('piano-key-C4'), { pointerId: 1 });
		expect(onNotePressEnd).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));
	});

	it('glides presses across keys without dragSelect and releases the previous key', async () => {
		const onNotePressStart = vi.fn();
		const onNotePressEnd = vi.fn();
		render(PianoKeyboard, {
			notes: notesInOctave(4),
			playable: true,
			onNotePressStart,
			onNotePressEnd
		});

		await fireEvent.pointerDown(screen.getByTestId('piano-key-C4'), {
			pointerId: 1,
			button: 0
		});
		await fireEvent.pointerLeave(screen.getByTestId('piano-key-C4'), { pointerId: 1 });
		await fireEvent.pointerEnter(screen.getByTestId('piano-key-D4'), { pointerId: 1 });
		expect(onNotePressStart.mock.calls.map(([note]) => (note as { id: string }).id)).toEqual([
			'C4',
			'D4'
		]);
		expect(onNotePressEnd.mock.calls.map(([note]) => (note as { id: string }).id)).toEqual(['C4']);

		await fireEvent.pointerLeave(screen.getByTestId('piano-key-D4'), { pointerId: 1 });
		expect(onNotePressEnd.mock.calls.map(([note]) => (note as { id: string }).id)).toEqual([
			'C4',
			'D4'
		]);
	});

	it('auditions without selecting when playable and not selectable, and stays silent when disabled', async () => {
		const onNoteSelect = vi.fn();
		const onNotePressStart = vi.fn();
		const onNotePressEnd = vi.fn();
		const { rerender } = render(PianoKeyboard, {
			notes: notesInOctave(4),
			selectable: false,
			playable: true,
			onNoteSelect,
			onNotePressStart,
			onNotePressEnd
		});
		await fireEvent.click(screen.getByTestId('piano-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
		expect(onNotePressStart).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));
		expect(onNotePressEnd).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));

		onNotePressStart.mockClear();
		onNotePressEnd.mockClear();
		await rerender({
			notes: notesInOctave(4),
			selectable: false,
			playable: true,
			disabled: true,
			onNoteSelect,
			onNotePressStart,
			onNotePressEnd
		});
		await fireEvent.pointerDown(screen.getByTestId('piano-key-C4'), {
			pointerId: 1,
			button: 0
		});
		expect(onNotePressStart).not.toHaveBeenCalled();
		expect(onNotePressEnd).not.toHaveBeenCalled();
	});
});

describe('PianoRoll', () => {
	const octave = notesInOctave(4);
	const note = (id: string) => octave.find((candidate) => candidate.id === id)!;

	it('renders pitch-by-time events with stable ids and start and duration geometry', () => {
		const events = [
			{ id: 'c4-short', note: note('C4'), start: 0, duration: 1 },
			{ id: 'e4-long', note: note('E4'), start: 1, duration: 3 }
		];
		render(PianoRoll, {
			props: { notes: octave, events, showNoteNames: true }
		});
		expect(screen.getByTestId('piano-roll')).toBeTruthy();
		const shortBar = screen.getByTestId('piano-roll-cell-c4-short');
		const longBar = screen.getByTestId('piano-roll-cell-e4-long');
		expect(shortBar.getAttribute('data-event-id')).toBe('c4-short');
		expect(shortBar.getAttribute('data-start')).toBe('0');
		expect(shortBar.getAttribute('data-duration')).toBe('1');
		expect(longBar.getAttribute('data-duration')).toBe('3');
		expect(longBar.getAttribute('style')).toContain('width: 75%');
		expect(shortBar.getAttribute('style')).toContain('left: 0%');
	});

	it('selects and highlights timeline events individually, including events of the same pitch', async () => {
		const onEventSelect = vi.fn();
		const events = [
			{ id: 'c4-first', note: note('C4'), start: 0, duration: 1 },
			{ id: 'c4-second', note: note('C4'), start: 1, duration: 1 }
		];
		const { rerender } = render(PianoRoll, {
			props: {
				notes: octave,
				events,
				selectedEventIds: ['c4-second'],
				highlightedEventIds: ['c4-first'],
				onEventSelect
			}
		});
		const first = screen.getByTestId('piano-roll-cell-c4-first');
		const second = screen.getByTestId('piano-roll-cell-c4-second');
		expect(first.getAttribute('aria-pressed')).toBe('false');
		expect(second.getAttribute('aria-pressed')).toBe('true');
		expect(first.getAttribute('data-highlighted')).toBe('true');
		expect(second.getAttribute('data-highlighted')).toBeNull();

		await fireEvent.click(first);
		expect(onEventSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'c4-first' }));

		await rerender({
			notes: octave,
			events,
			selectedEventIds: ['c4-second'],
			selectable: false,
			onEventSelect
		});
		onEventSelect.mockClear();
		await fireEvent.click(first);
		expect(onEventSelect).not.toHaveBeenCalled();

		await rerender({
			notes: octave,
			events,
			selectedEventIds: ['c4-second'],
			disabled: true,
			onEventSelect
		});
		expect(first.hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('piano-roll').className).toContain('opacity-60');
		await fireEvent.click(first);
		expect(onEventSelect).not.toHaveBeenCalled();
	});

	it('filters displayed rows and hides events on other rows without mutating stored events', async () => {
		const events = [
			{ id: 'c4', note: note('C4'), start: 0, duration: 1 },
			{ id: 'e4', note: note('E4'), start: 1, duration: 1 },
			{ id: 'g4', note: note('G4'), start: 2, duration: 1 }
		];
		const { rerender } = render(PianoRoll, {
			props: { notes: octave, events, displayedNoteIds: ['C4', 'E4'] }
		});
		expect(screen.getByTestId('piano-roll-row-C4')).toBeTruthy();
		expect(screen.getByTestId('piano-roll-row-E4')).toBeTruthy();
		expect(screen.queryByTestId('piano-roll-row-G4')).toBeNull();
		expect(screen.queryByTestId('piano-roll-row-D4')).toBeNull();
		expect(screen.getByTestId('piano-roll-cell-c4')).toBeTruthy();
		expect(screen.getByTestId('piano-roll-cell-e4')).toBeTruthy();
		expect(screen.queryByTestId('piano-roll-cell-g4')).toBeNull();
		expect(events).toHaveLength(3);

		const foreign = [{ id: 'foreign', note: createSpelledNote('F', 1, 4), start: 0, duration: 2 }];
		await rerender({ notes: [note('C4')], events: foreign, displayedNoteIds: ['C4'] });
		expect(screen.queryByTestId('piano-roll-row-F#4')).toBeNull();
		expect(screen.queryByTestId('piano-roll-cell-foreign')).toBeNull();

		await rerender({ notes: octave, events, displayedNoteIds: ['C4', 'E4', 'G4'] });
		expect(screen.getByTestId('piano-roll-cell-g4')).toBeTruthy();
	});

	it('expresses events and duration in the active time scale unit with no conversion', async () => {
		const events = [{ id: 'event', note: note('C4'), start: 0, duration: 2 }];
		const { rerender } = render(PianoRoll, {
			props: { notes: octave, events, timeScale: 'bars', beatsPerBar: 4 }
		});
		const labels = () =>
			screen.getAllByTestId('piano-roll-ruler-label').map((node) => node.textContent?.trim());
		expect(labels()).toEqual(['1', '2']);
		expect(screen.getByTestId('piano-roll').getAttribute('data-duration')).toBe('2');

		await rerender({ notes: octave, events, timeScale: 'bars', beatsPerBar: 3 });
		expect(labels()).toEqual(['1', '2']);

		await rerender({
			notes: octave,
			events: [{ id: 'event', note: note('C4'), start: 0, duration: 8 }],
			timeScale: 'beats'
		});
		expect(labels()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);

		await rerender({
			notes: octave,
			events: [{ id: 'event', note: note('C4'), start: 0, duration: 3 }],
			timeScale: 'seconds'
		});
		expect(labels()).toEqual(['0s', '1s', '2s', '3s']);
	});

	it('defaults duration to the enclosing span of rendered events with a minimum of one', async () => {
		const { rerender } = render(PianoRoll, {
			props: {
				notes: octave,
				events: [{ id: 'tiny', note: note('C4'), start: 0, duration: 0.25 }],
				timeScale: 'seconds'
			}
		});
		expect(screen.getByTestId('piano-roll').getAttribute('data-duration')).toBe('1');
		expect(
			screen.getAllByTestId('piano-roll-ruler-label').map((node) => node.textContent?.trim())
		).toEqual(['0s', '1s']);

		await rerender({
			notes: octave,
			events: [
				{ id: 'c4', note: note('C4'), start: 0, duration: 2 },
				{ id: 'hidden', note: note('G4'), start: 0, duration: 10 }
			],
			displayedNoteIds: ['C4']
		});
		expect(screen.getByTestId('piano-roll').getAttribute('data-duration')).toBe('2');

		await rerender({
			notes: octave,
			events: [{ id: 'c4', note: note('C4'), start: 1, duration: 2 }],
			duration: 8,
			timeScale: 'beats'
		});
		expect(screen.getByTestId('piano-roll').getAttribute('data-duration')).toBe('8');
		expect(screen.getByTestId('piano-roll-cell-c4').getAttribute('style')).toContain('left: 12.5%');
		expect(screen.getByTestId('piano-roll-cell-c4').getAttribute('style')).toContain('width: 25%');
	});

	it('renders one pitch-ignoring row in rhythm mode', () => {
		const events = [
			{ id: 'first', note: note('C4'), start: 0, duration: 1 },
			{ id: 'second', note: note('G4'), start: 1, duration: 1 }
		];
		render(PianoRoll, {
			props: { notes: octave, events, mode: 'rhythm' }
		});
		expect(screen.getByTestId('piano-roll').getAttribute('data-mode')).toBe('rhythm');
		expect(document.querySelectorAll('[data-row-id]')).toHaveLength(1);
		expect(screen.getByTestId('piano-roll-cell-first')).toBeTruthy();
		expect(screen.getByTestId('piano-roll-cell-second')).toBeTruthy();
	});

	it('supports no-timeline pitch picking across displayed octaves without enforcing cardinality', async () => {
		const onNoteSelect = vi.fn();
		const multiOctave = [...notesInOctave(3), ...notesInOctave(4)];
		const { rerender } = render(PianoRoll, {
			notes: multiOctave,
			displayedNoteIds: ['C3', 'D3', 'C4'],
			selectedIds: ['C3', 'C4'],
			highlightedIds: ['D3'],
			onNoteSelect
		});
		expect(screen.queryByTestId('piano-roll-cell-E4')).toBeNull();
		expect(screen.getByTestId('piano-roll-cell-C3').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('piano-roll-cell-C4').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('piano-roll-cell-D3').getAttribute('data-highlighted')).toBe('true');
		expect(screen.getByTestId('piano-roll-rows').className).toContain('overflow-y-auto');

		await fireEvent.click(screen.getByTestId('piano-roll-cell-D3'));
		expect(onNoteSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'D3' }));
		await fireEvent.click(screen.getByTestId('piano-roll-cell-C3'));
		expect(onNoteSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'C3' }));
		expect(onNoteSelect).toHaveBeenCalledTimes(2);

		await rerender({
			notes: multiOctave,
			displayedNoteIds: ['C3', 'D3', 'C4'],
			selectedIds: ['C3', 'D3', 'C4'],
			onNoteSelect
		});
		expect(screen.getByTestId('piano-roll-cell-C3').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('piano-roll-cell-D3').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('piano-roll-cell-C4').getAttribute('aria-pressed')).toBe('true');
	});

	it('separates selectable non-editable selection from disabled state', async () => {
		const onNoteSelect = vi.fn();
		const { rerender } = render(PianoRoll, {
			notes: notesInOctave(4),
			showNoteNames: true,
			selectable: true,
			editable: false,
			onNoteSelect
		});
		expect(screen.getByTestId('piano-roll')).toBeTruthy();
		expect(screen.getByTestId('piano-roll').getAttribute('data-selectable')).toBe('true');
		expect(screen.getByTestId('piano-roll').getAttribute('data-editable')).toBe('false');
		expect(screen.getByTestId('piano-roll').hasAttribute('data-readonly')).toBe(false);
		await fireEvent.click(screen.getByTestId('piano-roll-cell-E4'));
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'E4' }));

		await rerender({
			notes: notesInOctave(4),
			selectable: false,
			editable: true,
			onNoteSelect
		});
		await fireEvent.click(screen.getByTestId('piano-roll-cell-E4'));
		expect(onNoteSelect).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('piano-roll').getAttribute('data-selectable')).toBe('false');
		expect(screen.getByTestId('piano-roll').getAttribute('data-editable')).toBe('true');

		await rerender({ notes: notesInOctave(4), disabled: true, onNoteSelect });
		expect(screen.getByTestId('piano-roll').getAttribute('data-disabled')).toBe('true');
		expect(screen.getByTestId('piano-roll').className).toContain('opacity-60');
		expect(screen.getByTestId('piano-roll-cell-E4').hasAttribute('disabled')).toBe(true);
		await fireEvent.click(screen.getByTestId('piano-roll-cell-E4'));
		expect(onNoteSelect).toHaveBeenCalledTimes(1);
	});
});

describe('StaffNotation', () => {
	it('renders through the staff adapter and maps selectable, editable and disabled', async () => {
		const onNoteSelect = vi.fn();
		const notes = [{ id: 'C4', name: 'C', octave: 4 }];
		const { rerender } = render(StaffNotation, {
			notes,
			selectedIds: ['C4'],
			selectable: true,
			editable: false,
			onNoteSelect
		});
		expect(screen.getByTestId('staff-notation').getAttribute('data-selectable')).toBe('true');
		expect(screen.getByTestId('staff-notation').getAttribute('data-editable')).toBe('false');
		expect(screen.getByTestId('staff-notation').getAttribute('data-disabled')).toBe('false');
		expect(screen.getByTestId('staff-notation').hasAttribute('data-readonly')).toBe(false);
		expect(screen.getByTestId('staff-notation').className).toContain('select-none');
		expect(renderStaff).toHaveBeenLastCalledWith(
			expect.any(HTMLElement),
			expect.objectContaining({
				interactive: true,
				selectedIds: ['C4'],
				clef: 'treble',
				mode: 'pitched'
			})
		);

		await rerender({
			notes,
			selectable: false,
			editable: true,
			onNoteSelect
		});
		expect(screen.getByTestId('staff-notation').getAttribute('data-selectable')).toBe('false');
		expect(screen.getByTestId('staff-notation').getAttribute('data-editable')).toBe('true');
		expect(renderStaff).toHaveBeenLastCalledWith(
			expect.any(HTMLElement),
			expect.objectContaining({ interactive: false })
		);

		await rerender({
			notes,
			selectable: true,
			disabled: true,
			onNoteSelect
		});
		expect(screen.getByTestId('staff-notation').getAttribute('data-disabled')).toBe('true');
		expect(screen.getByTestId('staff-notation').className).toContain('opacity-60');
		expect(renderStaff).toHaveBeenLastCalledWith(
			expect.any(HTMLElement),
			expect.objectContaining({ interactive: false })
		);
	});

	it('forwards every clef value and the pitched or rhythm mode to the adapter', async () => {
		const notes = [{ id: 'C4', name: 'C', octave: 4 }];
		const { rerender } = render(StaffNotation, { notes });
		expect(renderStaff).toHaveBeenLastCalledWith(
			expect.any(HTMLElement),
			expect.objectContaining({ clef: 'treble', mode: 'pitched' })
		);
		expect(screen.getByTestId('staff-notation').getAttribute('data-mode')).toBe('pitched');

		for (const clef of ['bass', 'alto', 'none'] as const) {
			await rerender({ notes, clef });
			expect(renderStaff).toHaveBeenLastCalledWith(
				expect.any(HTMLElement),
				expect.objectContaining({ clef, mode: 'pitched' })
			);
			expect(screen.getByTestId('staff-notation').getAttribute('data-clef')).toBe(clef);
		}

		await rerender({ notes, clef: 'none', mode: 'rhythm' });
		expect(renderStaff).toHaveBeenLastCalledWith(
			expect.any(HTMLElement),
			expect.objectContaining({ clef: 'none', mode: 'rhythm' })
		);
		expect(screen.getByTestId('staff-notation').getAttribute('data-mode')).toBe('rhythm');
		expect(screen.getByTestId('staff-notation').getAttribute('data-clef')).toBe('none');
	});
});

describe('Representation wrappers', () => {
	it('forwards selectable, editable and disabled from NoteRepresentation', async () => {
		const onNoteSelect = vi.fn();
		const notes = notesInOctave(4);
		const { rerender } = render(NoteRepresentation, {
			representation: 'keyboard',
			notes,
			selectable: true,
			editable: false,
			playable: false,
			showPlayButton: false,
			onNoteSelect
		});
		await fireEvent.click(screen.getByTestId('note-representation-key-C4'));
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));
		expect(screen.getByTestId('note-representation-keyboard').getAttribute('data-selectable')).toBe(
			'true'
		);
		expect(screen.getByTestId('note-representation-keyboard').getAttribute('data-editable')).toBe(
			'false'
		);

		await rerender({
			representation: 'keyboard',
			notes,
			selectable: false,
			editable: true,
			playable: false,
			showPlayButton: false,
			onNoteSelect
		});
		onNoteSelect.mockClear();
		await fireEvent.click(screen.getByTestId('note-representation-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
		expect(screen.getByTestId('note-representation-keyboard').getAttribute('data-selectable')).toBe(
			'false'
		);
		expect(screen.getByTestId('note-representation-keyboard').getAttribute('data-editable')).toBe(
			'true'
		);

		await rerender({
			representation: 'keyboard',
			notes,
			selectable: true,
			disabled: true,
			playable: false,
			showPlayButton: false,
			onNoteSelect
		});
		expect(screen.getByTestId('note-representation-keyboard').getAttribute('data-disabled')).toBe(
			'true'
		);
		expect(screen.getByTestId('note-representation-keyboard').className).toContain('opacity-60');
		await fireEvent.click(screen.getByTestId('note-representation-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
	});

	it('auditions held keys through the player when playable, without selecting when not selectable', async () => {
		const onNoteSelect = vi.fn();
		const notes = notesInOctave(4);
		const { rerender } = render(NoteRepresentation, {
			representation: 'keyboard',
			notes,
			selectable: false,
			playable: true,
			showPlayButton: false,
			onNoteSelect
		});
		const key = screen.getByTestId('note-representation-key-C4');
		await fireEvent.pointerDown(key, { pointerId: 1, button: 0 });
		expect(audio.calls).toContainEqual({
			method: 'pressNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('note-representation-key-C4').getAttribute('data-pressed')).toBe(
				'true'
			)
		);
		await fireEvent.click(key, { detail: 1 });
		expect(onNoteSelect).not.toHaveBeenCalled();

		await fireEvent.pointerUp(key, { pointerId: 1 });
		expect(audio.calls.some((call) => call.method === 'releaseNote')).toBe(false);
		clock.advance(120);
		expect(audio.calls).toContainEqual({
			method: 'releaseNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(
				screen.getByTestId('note-representation-key-C4').getAttribute('data-pressed')
			).toBeNull()
		);

		await rerender({
			representation: 'keyboard',
			notes,
			selectable: true,
			playable: true,
			showPlayButton: false,
			onNoteSelect
		});
		await fireEvent.click(screen.getByTestId('note-representation-key-E4'), { detail: 1 });
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'E4' }));

		audio.calls.length = 0;
		await fireEvent.pointerDown(screen.getByTestId('note-representation-key-E4'), {
			pointerId: 1,
			button: 0
		});
		expect(audio.calls).toContainEqual({
			method: 'pressNote',
			args: [expect.objectContaining({ id: 'E4' })]
		});
	});

	it('forwards selectable, editable and disabled from IntervalRepresentation', async () => {
		const onNoteSelect = vi.fn();
		const notes = [createSpelledNote('C', 0, 4), createSpelledNote('E', 0, 4)];
		const { rerender } = render(IntervalRepresentation, {
			representation: 'keyboard',
			notes,
			selectable: true,
			editable: false,
			onNoteSelect
		});
		await fireEvent.click(screen.getByTestId('interval-key-C4'));
		expect(onNoteSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'C4' }));
		expect(
			screen.getByTestId('interval-representation-keyboard').getAttribute('data-selectable')
		).toBe('true');
		expect(
			screen.getByTestId('interval-representation-keyboard').getAttribute('data-editable')
		).toBe('false');

		await rerender({
			representation: 'keyboard',
			notes,
			selectable: false,
			editable: true,
			onNoteSelect
		});
		onNoteSelect.mockClear();
		await fireEvent.click(screen.getByTestId('interval-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
		expect(
			screen.getByTestId('interval-representation-keyboard').getAttribute('data-selectable')
		).toBe('false');
		expect(
			screen.getByTestId('interval-representation-keyboard').getAttribute('data-editable')
		).toBe('true');

		await rerender({
			representation: 'keyboard',
			notes,
			selectable: true,
			disabled: true,
			onNoteSelect
		});
		expect(
			screen.getByTestId('interval-representation-keyboard').getAttribute('data-disabled')
		).toBe('true');
		expect(screen.getByTestId('interval-representation-keyboard').className).toContain(
			'opacity-60'
		);
		await fireEvent.click(screen.getByTestId('interval-key-C4'));
		expect(onNoteSelect).not.toHaveBeenCalled();
	});

	it('reports ChordRepresentation selections from degrees and keyboard surfaces', async () => {
		const chord = parseChordSymbol('C');
		if (!chord) throw new Error('expected chord');
		const onNoteSelect = vi.fn();
		const { rerender } = render(ChordRepresentation, {
			representation: 'degrees',
			chord,
			selectable: true,
			selectedIds: ['E4'],
			onNoteSelect
		});
		const degrees = screen.getByTestId('chord-representation-degrees');
		const e4 = degrees.querySelector<HTMLButtonElement>('[data-note-id="E4"]')!;
		expect(e4.getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(degrees.querySelector<HTMLButtonElement>('[data-note-id="C4"]')!);
		expect(onNoteSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'C4' }));

		await rerender({
			representation: 'keyboard',
			chord,
			selectable: true,
			selectedIds: ['E4'],
			onNoteSelect
		});
		await fireEvent.click(screen.getByTestId('chord-representation-key-E4'));
		expect(onNoteSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'E4' }));
	});

	it('exposes selectable, editable and disabled on ChordRepresentation', async () => {
		const chord = parseChordSymbol('C');
		if (!chord) throw new Error('expected chord');
		const { rerender } = render(ChordRepresentation, {
			representation: 'degrees',
			chord,
			selectable: true,
			editable: false
		});
		const root = screen.getByTestId('chord-representation');
		expect(root.getAttribute('data-selectable')).toBe('true');
		expect(root.getAttribute('data-editable')).toBe('false');
		expect(root.getAttribute('data-disabled')).toBe('false');
		expect(root.hasAttribute('data-readonly')).toBe(false);

		await rerender({
			representation: 'degrees',
			chord,
			selectable: true,
			editable: true,
			disabled: true
		});
		expect(root.getAttribute('data-editable')).toBe('true');
		expect(root.getAttribute('data-disabled')).toBe('true');
		expect(screen.getByTestId('chord-representation-degrees').className).toContain('opacity-60');
	});
});

describe('NoteSelector', () => {
	it('reports note and accidental selections and locks with disabled', async () => {
		const onSelect = vi.fn();
		const { rerender } = render(NoteSelector, {
			allowAccidentals: true,
			onSelect
		});
		await fireEvent.click(screen.getByTestId('note-note-C'));
		expect(onSelect).toHaveBeenLastCalledWith({ name: 'C' });
		await rerender({ allowAccidentals: true, selected: { name: 'C' }, onSelect });
		await fireEvent.click(screen.getByTestId('accidental-note-sharp'));
		expect(onSelect).toHaveBeenLastCalledWith({ name: 'C', accidental: 1 });

		await rerender({ allowAccidentals: true, disabled: true, onSelect });
		expect(screen.getByTestId('note-note-D').hasAttribute('disabled')).toBe(true);
		await fireEvent.click(screen.getByTestId('note-note-D'));
		expect(onSelect).toHaveBeenCalledTimes(2);
		const root = screen.getByTestId('note-selector-note');
		expect(root.getAttribute('data-disabled')).toBe('true');
		expect(root.hasAttribute('data-readonly')).toBe(false);
	});

	it('rejects an incompatible representation pair', () => {
		render(NoteSelector, {
			representation: 'piano-roll',
			onSelect: vi.fn()
		});
		expect(screen.getByTestId('note-selector-incompatible')).toBeTruthy();
	});
});

describe('VisualBench', () => {
	it('renders seven localized tabs with Representations active by default', async () => {
		render(VisualBench);
		for (const testId of [
			'bench-tab-representations',
			'bench-tab-selectors',
			'bench-tab-builders',
			'bench-tab-design-system',
			'bench-tab-generators',
			'bench-tab-answer-controls',
			'bench-tab-questions'
		]) {
			expect(screen.getByTestId(testId)).toBeTruthy();
		}
		for (const testId of [
			'bench-note-name',
			'bench-keyboard',
			'bench-piano-roll',
			'bench-staff',
			'bench-common-representation'
		]) {
			expect(screen.getByTestId(testId)).toBeTruthy();
		}
		expect(screen.queryByTestId('bench-note-selector')).toBeNull();

		await fireEvent.click(screen.getByTestId('bench-tab-selectors'));
		expect(screen.getByTestId('bench-note-selector')).toBeTruthy();
		expect(screen.getByTestId('bench-chord-selector')).toBeTruthy();
		expect(screen.queryByTestId('bench-keyboard')).toBeNull();

		await fireEvent.click(screen.getByTestId('bench-tab-builders'));
		expect(screen.getByTestId('bench-note-builder')).toBeTruthy();
		expect(screen.getByTestId('bench-interval-builder')).toBeTruthy();
		expect(screen.getByTestId('bench-chord-builder')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('bench-tab-design-system'));
		expect(screen.getByTestId('bench-answer-buttons')).toBeTruthy();
		expect(screen.getByTestId('bench-answer-button-correct')).toBeTruthy();
		expect(screen.getByTestId('bench-answer-button-incorrect')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('bench-tab-generators'));
		expect(screen.getByTestId('bench-generator-matrix')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('bench-tab-answer-controls'));
		expect(screen.getByTestId('bench-answer-control-matrix')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('bench-tab-questions'));
		expect(screen.getByTestId('bench-generated-questions')).toBeTruthy();
		expect(screen.getByTestId('bench-content-preview')).toBeTruthy();
	});

	it('names Representation Props and Examples blocks', () => {
		render(VisualBench);
		for (const prefix of ['bench-keyboard', 'bench-piano-roll', 'bench-staff']) {
			const props = screen.getByTestId(`${prefix}-props`);
			const examples = screen.getByTestId(`${prefix}-examples`);
			expect(props.textContent).toContain('Props');
			expect(examples.textContent).toContain('Examples');
		}
		expect(screen.getByTestId('bench-keyboard-example-selectedIds')).toBeTruthy();
		expect(screen.getByTestId('bench-keyboard-example-highlightedIds')).toBeTruthy();
		expect(screen.getByTestId('bench-keyboard-example-disabledIds')).toBeTruthy();
		expect(screen.getByTestId('bench-keyboard-example-passive')).toBeTruthy();
	});

	it('collapses every card with open all and close all, and composes keyboard states from the toolbar', async () => {
		render(VisualBench);
		await fireEvent.click(screen.getByTestId('bench-close-all'));
		expect(screen.getByTestId('bench-keyboard').getAttribute('data-expanded')).toBe('false');
		await fireEvent.click(screen.getByTestId('bench-open-all'));
		expect(screen.getByTestId('bench-keyboard').getAttribute('data-expanded')).toBe('true');

		const titleTrigger = screen.getByTestId('bench-keyboard-toggle');
		expect(titleTrigger.textContent).toContain('Piano keyboard');
		await fireEvent.click(titleTrigger);
		expect(screen.getByTestId('bench-keyboard').getAttribute('data-expanded')).toBe('false');
		await fireEvent.click(titleTrigger);
		expect(screen.getByTestId('bench-keyboard').getAttribute('data-expanded')).toBe('true');

		expect(screen.getByTestId('bench-key-passive-E4').tagName).toBe('BUTTON');
		expect(screen.getByTestId('bench-key-example-title-passive').textContent).toBe(
			'selectable={false}'
		);
		expect(screen.getByTestId('bench-key-example-title-selectedIds').textContent).toContain(
			'selectedIds={'
		);
		expect(screen.getByTestId('bench-keyboard-live-props').textContent).toContain(
			"selectedIds={['C4']}"
		);

		expect(screen.getByTestId('bench-key-C#4').hasAttribute('disabled')).toBe(false);
		await fireEvent.click(screen.getByTestId('bench-key-highlight-C4'));
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-highlighted')).toBe('true');
		await fireEvent.click(screen.getByTestId('bench-key-highlight-clear'));
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-highlighted')).toBeNull();
		await fireEvent.click(screen.getByTestId('bench-key-disable-C#4'));
		expect(screen.getByTestId('bench-key-C#4').hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('bench-key-C4').hasAttribute('disabled')).toBe(false);
		await fireEvent.click(screen.getByTestId('bench-keyboard-reset'));
		expect(screen.getByTestId('bench-key-C#4').hasAttribute('disabled')).toBe(false);
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-selected')).toBeNull();
		expect(screen.getByTestId('bench-keyboard-live-props').textContent).toBe('default');
		await fireEvent.click(screen.getByTestId('bench-key-names-switch'));
		await fireEvent.click(screen.getByTestId('bench-key-naming-solfege'));
		expect(screen.getByTestId('bench-key-C4').textContent).toContain('Do');
		await fireEvent.click(screen.getByTestId('bench-key-naming-letters'));
		expect(screen.getByTestId('bench-key-C4').textContent).toContain('C');
		await fireEvent.click(screen.getByTestId('bench-key-example-use-selectedIds'));
		expect(screen.getByTestId('bench-keyboard-live-props').textContent).toContain('selectedIds={');
		await fireEvent.click(screen.getByTestId('bench-key-example-use-disabledIds'));
		expect(screen.getByTestId('bench-keyboard-live-props').textContent).toContain('disabledIds={');
		await fireEvent.click(screen.getByTestId('bench-key-example-regenerate-highlightedIds'));
		expect(screen.getByTestId('bench-key-example-title-highlightedIds').textContent).toContain(
			'highlightedIds={'
		);
	});

	it('auditions the interactive bench keyboard when its playable switch is on', async () => {
		render(VisualBench);
		const key = screen.getByTestId('bench-key-C4');
		expect(screen.getByTestId('bench-keyboard-live').getAttribute('data-playable')).toBe('false');
		await fireEvent.click(screen.getByTestId('bench-key-playable-switch'));
		expect(screen.getByTestId('bench-keyboard-live').getAttribute('data-playable')).toBe('true');
		expect(screen.getByTestId('bench-keyboard-live-props').textContent).toContain('playable');

		await fireEvent.pointerDown(key, { pointerId: 1, button: 0 });
		expect(audio.calls).toContainEqual({
			method: 'pressNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('bench-key-C4').getAttribute('data-pressed')).toBe('true')
		);
		await fireEvent.pointerUp(key, { pointerId: 1 });
		clock.advance(120);
		expect(audio.calls).toContainEqual({
			method: 'releaseNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('bench-key-C4').getAttribute('data-pressed')).toBeNull()
		);

		await fireEvent.click(screen.getByTestId('bench-keyboard-reset'));
		expect(screen.getByTestId('bench-keyboard-live').getAttribute('data-playable')).toBe('false');
	});

	it('replaces representation selection without Shift and extends it with Shift', async () => {
		render(VisualBench);

		expect(screen.getByTestId('bench-key-C4').getAttribute('data-selected')).toBe('true');
		await fireEvent.click(screen.getByTestId('bench-key-E4'));
		expect(screen.getByTestId('bench-key-E4').getAttribute('data-selected')).toBe('true');
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-selected')).toBeNull();
		await fireEvent.click(screen.getByTestId('bench-key-C4'), { shiftKey: true });
		expect(screen.getByTestId('bench-key-E4').getAttribute('data-selected')).toBe('true');
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-selected')).toBe('true');
		await fireEvent.click(screen.getByTestId('bench-key-C4'));
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-selected')).toBe('true');
		expect(screen.getByTestId('bench-key-E4').getAttribute('data-selected')).toBeNull();
		await fireEvent.click(screen.getByTestId('bench-key-C4'));
		expect(screen.getByTestId('bench-key-C4').getAttribute('data-selected')).toBeNull();

		const example = screen.getByTestId('bench-keyboard-example-selectedIds-piano');
		const keys = () => [
			...example.querySelectorAll<HTMLElement>('button[data-testid^="bench-key-selectedIds-"]')
		];
		const selectedIds = () =>
			keys()
				.filter((key) => key.getAttribute('data-selected') === 'true')
				.map((key) => key.dataset.testid);
		const unselected = keys().filter((key) => key.getAttribute('data-selected') !== 'true');
		await fireEvent.click(unselected[0]);
		expect(selectedIds()).toEqual([unselected[0]?.dataset.testid]);
		await fireEvent.click(unselected[1], { shiftKey: true });
		expect(selectedIds().sort()).toEqual(
			[unselected[0]?.dataset.testid, unselected[1]?.dataset.testid].sort()
		);

		const staffCall = vi
			.mocked(renderStaff)
			.mock.calls.find(([container]) => container.closest('[data-testid="bench-staff-live"]'));
		staffCall?.[1].onNoteClick?.('n2');
		await waitFor(() =>
			expect(screen.getByTestId('bench-staff-live-props').textContent).toBe("selectedIds={['n2']}")
		);
		staffCall?.[1].onNoteClick?.('n0', { additive: true });
		await waitFor(() =>
			expect(screen.getByTestId('bench-staff-live-props').textContent).toContain("'n0'")
		);
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain("'n2'");
	});

	it('switches the common representation interface while keeping notes, selection and shared props', async () => {
		render(VisualBench);
		const section = screen.getByTestId('bench-common-representation');
		expect(section.textContent).toContain('Common representation interface');
		const live = screen.getByTestId('bench-common-live-props');
		expect(live.textContent).toContain(
			"notes={['C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4']}"
		);
		expect(live.textContent).toContain("selectedIds={['C4']}");
		for (const specific of ['clef', 'chord', 'timeScale', 'showNoteNames', 'noteNaming']) {
			expect(live.textContent).not.toContain(specific);
		}

		expect(screen.getByTestId('bench-common-key-C4').getAttribute('data-selected')).toBe('true');
		await fireEvent.click(screen.getByTestId('bench-common-key-E4'));
		expect(screen.getByTestId('bench-common-key-E4').getAttribute('data-selected')).toBe('true');
		expect(screen.getByTestId('bench-common-key-C4').getAttribute('data-selected')).toBeNull();
		expect(live.textContent).toContain("selectedIds={['E4']}");

		await fireEvent.click(screen.getByTestId('bench-common-selectable-switch'));
		await fireEvent.click(screen.getByTestId('bench-common-editable-switch'));
		await fireEvent.click(screen.getByTestId('bench-common-disabled-switch'));
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-selectable')).toBe(
			'false'
		);
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-editable')).toBe('true');
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-disabled')).toBe('true');
		expect(live.textContent).toContain('disabled selectable={false} editable');

		await fireEvent.click(screen.getByTestId('bench-common-representation-piano-roll'));
		const roll = screen.getByTestId('bench-common-piano-roll');
		expect(roll.getAttribute('data-selectable')).toBe('false');
		expect(roll.getAttribute('data-editable')).toBe('true');
		expect(roll.getAttribute('data-disabled')).toBe('true');
		expect(screen.getByTestId('bench-common-roll-cell-E4').getAttribute('data-selected')).toBe(
			'true'
		);
		expect(live.textContent).toContain("selectedIds={['E4']}");

		await fireEvent.click(screen.getByTestId('bench-common-disabled-switch'));
		await fireEvent.click(screen.getByTestId('bench-common-selectable-switch'));
		await fireEvent.click(screen.getByTestId('bench-common-representation-staff'));
		const staffCall = vi
			.mocked(renderStaff)
			.mock.calls.filter(([container]) => container.closest('[data-testid="bench-common-staff"]'))
			.at(-1);
		expect(staffCall?.[1].notes).toHaveLength(12);
		expect(staffCall?.[1].selectedIds).toEqual(['E4']);
		expect(staffCall?.[1].editable).toBe(true);
		expect(staffCall?.[1].interactive).toBe(true);
		expect(staffCall?.[1].onNoteMove).toBeTypeOf('function');

		staffCall?.[1].onNoteMove?.({
			fromIndex: 4,
			toIndex: 4,
			note: { id: 'B3', name: 'B', octave: 3 }
		});
		await waitFor(() => expect(live.textContent).toContain("selectedIds={['B3']}"));
		expect(live.textContent).toContain("'B3'");

		await fireEvent.click(screen.getByTestId('bench-common-representation-keyboard'));
		expect(screen.getByTestId('bench-common-key-B3').getAttribute('data-selected')).toBe('true');
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-editable')).toBe('true');
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-selectable')).toBe(
			'true'
		);
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-disabled')).toBe('false');

		await fireEvent.click(screen.getByTestId('bench-common-reset'));
		expect(live.textContent).toContain("selectedIds={['C4']}");
		expect(live.textContent).not.toContain('B3');
		expect(screen.getByTestId('bench-common-keyboard').getAttribute('data-editable')).toBe('false');
	});

	it('auditions the common keyboard when playable is toggled on', async () => {
		render(VisualBench);
		const keyboard = screen.getByTestId('bench-common-keyboard');
		expect(keyboard.getAttribute('data-playable')).toBe('false');
		await fireEvent.click(screen.getByTestId('bench-common-playable-switch'));
		expect(keyboard.getAttribute('data-playable')).toBe('true');
		expect(screen.getByTestId('bench-common-live-props').textContent).toContain('playable');

		const key = screen.getByTestId('bench-common-key-C4');
		await fireEvent.pointerDown(key, { pointerId: 1, button: 0 });
		expect(audio.calls).toContainEqual({
			method: 'pressNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('bench-common-key-C4').getAttribute('data-pressed')).toBe('true')
		);
		await fireEvent.pointerUp(key, { pointerId: 1 });
		clock.advance(120);
		expect(audio.calls).toContainEqual({
			method: 'releaseNote',
			args: [expect.objectContaining({ id: 'C4' })]
		});
		await waitFor(() =>
			expect(screen.getByTestId('bench-common-key-C4').getAttribute('data-pressed')).toBeNull()
		);
	});

	it('uses bass-register notes in the bass clef staff example and a realistic C7 chord example', () => {
		render(VisualBench);
		const bassCall = vi
			.mocked(renderStaff)
			.mock.calls.find(([container]) =>
				container.closest('[data-testid="bench-staff-example-bass"]')
			);
		expect(bassCall?.[1].clef).toBe('bass');
		expect(bassCall?.[1].notes.map((note) => note.id)).toEqual([
			'C3',
			'D3',
			'E3',
			'F3',
			'G3',
			'A3',
			'B3'
		]);

		const chordCall = vi
			.mocked(renderStaff)
			.mock.calls.find(([container]) =>
				container.closest('[data-testid="bench-staff-example-chord"]')
			);
		expect(chordCall?.[1].chord).toBe(true);
		expect(chordCall?.[1].notes.map((note) => note.id)).toEqual(['C4', 'E4', 'G4', 'Bb4']);
		expect(chordCall?.[1].notes.at(-1)).toMatchObject({ name: 'B', octave: 4, accidental: -1 });
	});

	it('composes staff states from its toolbar', async () => {
		render(VisualBench);
		expect(screen.getByTestId('bench-staff-toolbar')).toBeTruthy();
		expect(screen.getByTestId('bench-staff-live-props').textContent).toBe("selectedIds={['n0']}");
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-selectable')).toBe('true');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-editable')).toBe('false');

		const staffCall = vi
			.mocked(renderStaff)
			.mock.calls.find(([container]) => container.closest('[data-testid="bench-staff-live"]'));
		staffCall?.[1].onNoteClick?.('n2');
		await waitFor(() =>
			expect(screen.getByTestId('bench-staff-live-props').textContent).toContain("'n2'")
		);

		await fireEvent.click(screen.getByTestId('bench-staff-selectable-switch'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain(
			'selectable={false}'
		);
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-selectable')).toBe('false');

		await fireEvent.click(screen.getByTestId('bench-staff-editable-switch'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('editable');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-editable')).toBe('true');

		await fireEvent.click(screen.getByTestId('bench-staff-disabled-switch'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('disabled');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-disabled')).toBe('true');

		await fireEvent.click(screen.getByTestId('bench-staff-chord-switch'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('chord');

		await fireEvent.click(screen.getByTestId('bench-staff-clef-bass'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('clef="bass"');

		await fireEvent.click(screen.getByTestId('bench-staff-clef-none'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('clef="none"');

		await fireEvent.click(screen.getByTestId('bench-staff-mode-rhythm'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('mode="rhythm"');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-mode')).toBe('rhythm');
		await fireEvent.click(screen.getByTestId('bench-staff-box-select-switch'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toContain('allowBoxSelect');

		await fireEvent.click(screen.getByTestId('bench-staff-reset'));
		expect(screen.getByTestId('bench-staff-live-props').textContent).toBe('default');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-selectable')).toBe('true');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-editable')).toBe('false');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-disabled')).toBe('false');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-mode')).toBe('pitched');
		expect(screen.getByTestId('bench-staff-live').getAttribute('data-clef')).toBe('treble');
	});

	it('reorders and repitches the live staff notes on a move intent', async () => {
		render(VisualBench);
		const liveStaffCall = () =>
			vi
				.mocked(renderStaff)
				.mock.calls.filter(([container]) => container.closest('[data-testid="bench-staff-live"]'))
				.at(-1);
		expect(liveStaffCall()?.[1].notes.map((note) => note.id)).toEqual([
			'n0',
			'n1',
			'n2',
			'n3',
			'n4',
			'n5',
			'n6'
		]);

		liveStaffCall()?.[1].onNoteMove?.({
			fromIndex: 0,
			toIndex: 1,
			note: { id: 'n0', name: 'D', octave: 4 }
		});
		await waitFor(() => {
			const notes = liveStaffCall()?.[1].notes;
			expect(notes?.map((note) => note.id).slice(0, 3)).toEqual(['n1', 'n0', 'n2']);
			expect(notes?.[1]?.name).toBe('D');
			expect(screen.getByTestId('bench-staff-live-props').textContent).toContain("['n0']");
		});

		await fireEvent.click(screen.getByTestId('bench-staff-reset'));
		await waitFor(() => {
			const notes = liveStaffCall()?.[1].notes;
			expect(notes?.map((note) => note.id).slice(0, 3)).toEqual(['n0', 'n1', 'n2']);
			expect(notes?.[0]?.name).toBe('C');
		});
	});

	it('keeps the repitched live staff note selected when it lands on an existing pitch', async () => {
		render(VisualBench);
		const liveStaffCall = () =>
			vi
				.mocked(renderStaff)
				.mock.calls.filter(([container]) => container.closest('[data-testid="bench-staff-live"]'))
				.at(-1);
		await fireEvent.click(screen.getByTestId('bench-staff-editable-switch'));
		liveStaffCall()?.[1].onNoteClick?.('n2');
		const wrapper = screen.getByTestId('bench-staff-live');
		wrapper.focus();
		await fireEvent.keyDown(wrapper, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			expect(liveStaffCall()?.[1].notes[2]?.name).toBe('D');
		});
		await fireEvent.keyDown(wrapper, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			const notes = liveStaffCall()?.[1].notes;
			expect(notes?.map((note) => note.name).slice(0, 3)).toEqual(['C', 'D', 'D']);
			expect(liveStaffCall()?.[1].selectedIds).toEqual(['n2']);
		});
	});

	it('steps the live staff note back down after repitching it to a new pitch', async () => {
		render(VisualBench);
		const liveStaffCall = () =>
			vi
				.mocked(renderStaff)
				.mock.calls.filter(([container]) => container.closest('[data-testid="bench-staff-live"]'))
				.at(-1);
		await fireEvent.click(screen.getByTestId('bench-staff-editable-switch'));
		liveStaffCall()?.[1].onNoteClick?.('n2');
		const wrapper = screen.getByTestId('bench-staff-live');
		wrapper.focus();
		await fireEvent.keyDown(wrapper, { key: 'ArrowUp', ctrlKey: true });
		await waitFor(() => {
			expect(liveStaffCall()?.[1].notes[2]?.name).toBe('F');
		});
		await fireEvent.keyDown(wrapper, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			const notes = liveStaffCall()?.[1].notes;
			expect(notes?.map((note) => note.name).slice(0, 3)).toEqual(['C', 'D', 'E']);
			expect(liveStaffCall()?.[1].selectedIds).toEqual(['n2']);
		});
		await fireEvent.keyDown(wrapper, { key: 'ArrowDown', ctrlKey: true });
		await waitFor(() => {
			expect(liveStaffCall()?.[1].notes[2]?.accidental).toBe(1);
		});
	});

	it('fills Selector cards with Props, Examples, compatibility hints and a compatible representation picker', async () => {
		render(VisualBench);
		await fireEvent.click(screen.getByTestId('bench-tab-selectors'));

		for (const prefix of [
			'bench-note-selector',
			'bench-interval-selector',
			'bench-chord-selector'
		]) {
			expect(screen.getByTestId(`${prefix}-props`).textContent).toContain('Props');
			expect(screen.getByTestId(`${prefix}-examples`).textContent).toContain('Examples');
		}
		expect(screen.getByTestId('bench-note-selector-example-accidentals')).toBeTruthy();
		expect(screen.getByTestId('bench-note-selector-example-disabled')).toBeTruthy();
		expect(screen.getByTestId('bench-note-selector-toolbar')).toBeTruthy();
		const noteProps = screen.getByTestId('bench-note-selector-live-props');
		expect(noteProps.textContent).toBe('default');

		await fireEvent.click(screen.getByTestId('note-note-D'));
		expect(screen.getByTestId('note-note-D').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('note-note-C').getAttribute('aria-pressed')).toBe('false');

		await fireEvent.click(screen.getByTestId('note-bench-chord-root-D'));
		expect(screen.getByTestId('note-bench-chord-root-D').getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByTestId('note-bench-chord-root-C').getAttribute('aria-pressed')).toBe(
			'false'
		);

		await fireEvent.click(screen.getByTestId('bench-note-selector-show-accidental-switch'));
		expect(noteProps.textContent).toContain('showAccidental');
		expect(screen.getByTestId('accidental-bench-note-example-sharp')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('bench-note-selector-show-letter-switch'));
		expect(noteProps.textContent).toContain('showLetter={false}');
		expect(screen.queryByTestId('note-bench-note-example-C')).toBeNull();
		await fireEvent.click(screen.getByTestId('bench-note-selector-show-letter-switch'));
		await fireEvent.click(screen.getByTestId('bench-note-selector-allow-natural-switch'));
		expect(screen.queryByTestId('accidental-bench-note-example-natural')).toBeNull();
		await fireEvent.click(screen.getByTestId('bench-note-selector-accidental-display-full'));
		expect(screen.getByTestId('accidental-bench-note-example-sharp').textContent?.trim()).toBe(
			'Sharp'
		);
		await fireEvent.click(screen.getByTestId('bench-note-selector-naming-solfege'));
		expect(screen.getByTestId('note-bench-note-example-C').textContent?.trim()).toBe('Do');
		await fireEvent.click(screen.getByTestId('bench-note-selector-disabled-switch'));
		expect(screen.getByTestId<HTMLButtonElement>('note-bench-note-example-C').disabled).toBe(true);
		expect(noteProps.textContent).toContain('disabled');

		const noteCompatible =
			screen.getByTestId('bench-note-selector-compatibility').textContent ?? '';
		expect(noteCompatible).toContain('Compatible');
		expect(noteCompatible).toContain('Keyboard');
		const noteIncompatible =
			screen.getByTestId('bench-note-selector-incompatibility').textContent ?? '';
		expect(noteIncompatible).toContain('Incompatible');
		expect(noteIncompatible).toContain('Piano roll');
		expect(screen.queryByTestId('bench-note-selector-representation-keyboard')).toBeNull();

		const chordRepresentations = ANSWER_CONTROL_REGISTRY['chord-selector'].representations;
		for (const representation of chordRepresentations) {
			expect(
				screen.getByTestId(`bench-chord-selector-representation-${representation}`)
			).toBeTruthy();
		}
		expect(screen.queryByTestId('bench-chord-selector-representation-piano-roll')).toBeNull();
		expect(screen.queryByTestId('accidental-bench-chord-example-root-sharp')).toBeNull();

		const chordExample = screen.getByTestId('bench-chord-selector-example');
		expect(chordExample.getAttribute('data-representation')).toBe(chordRepresentations[0]);
		const nextChordRepresentation = chordRepresentations[1];
		if (!nextChordRepresentation)
			throw new Error('expected a second compatible chord representation');
		await fireEvent.click(
			screen.getByTestId(`bench-chord-selector-representation-${nextChordRepresentation}`)
		);
		expect(chordExample.getAttribute('data-representation')).toBe(nextChordRepresentation);

		const intervalRepresentations = ANSWER_CONTROL_REGISTRY['interval-selector'].representations;
		expect(
			screen.getByTestId('bench-interval-selector-example').getAttribute('data-representation')
		).toBe(intervalRepresentations[0]);
		const nextIntervalRepresentation = intervalRepresentations[1];
		if (!nextIntervalRepresentation) {
			throw new Error('expected a second compatible interval representation');
		}
		await fireEvent.click(
			screen.getByTestId(`bench-interval-selector-representation-${nextIntervalRepresentation}`)
		);
		expect(
			screen.getByTestId('bench-interval-selector-example').getAttribute('data-representation')
		).toBe(nextIntervalRepresentation);
	});

	it('records the last Selector callback payload and call count per card without synchronizing them', async () => {
		render(VisualBench);
		await fireEvent.click(screen.getByTestId('bench-tab-selectors'));

		expect(screen.getByTestId('bench-note-selector-call-count').textContent?.trim()).toBe('0');
		expect(screen.getByTestId('bench-chord-selector-call-count').textContent?.trim()).toBe('0');
		expect(screen.getByTestId('bench-interval-selector-call-count').textContent?.trim()).toBe('0');

		await fireEvent.click(screen.getByTestId('note-bench-note-example-C'));
		expect(screen.getByTestId('bench-note-selector-call-count').textContent?.trim()).toBe('1');
		expect(screen.getByTestId('bench-note-selector-last-call').textContent).toContain('"name":"C"');

		await fireEvent.click(screen.getByTestId('note-bench-note-example-D'));
		expect(screen.getByTestId('bench-note-selector-call-count').textContent?.trim()).toBe('2');
		expect(screen.getByTestId('bench-note-selector-last-call').textContent).toContain('"name":"D"');

		await fireEvent.click(screen.getByTestId('bench-chord-example-quality-minor'));
		expect(screen.getByTestId('bench-chord-selector-call-count').textContent?.trim()).toBe('1');
		expect(screen.getByTestId('bench-chord-selector-last-call').textContent).toContain(
			'"quality":"minor"'
		);

		await fireEvent.click(screen.getByTestId('bench-interval-example-number-5'));
		expect(screen.getByTestId('bench-interval-selector-call-count').textContent?.trim()).toBe('1');
		expect(screen.getByTestId('bench-interval-selector-last-call').textContent).toContain(
			'"number":5'
		);
		expect(screen.getByTestId('bench-note-selector-call-count').textContent?.trim()).toBe('2');
	});

	it('fills Builder cards with Props and Examples on the keyboard and no-timeline piano roll', async () => {
		render(VisualBench);
		await fireEvent.click(screen.getByTestId('bench-tab-builders'));

		for (const kind of ['note', 'interval', 'chord']) {
			const prefix = `bench-${kind}-builder`;
			expect(screen.getByTestId(`${prefix}-props`).textContent).toContain('Props');
			expect(screen.getByTestId(`${prefix}-examples`).textContent).toContain('Examples');
			expect(screen.getByTestId(`${prefix}-keyboard`)).toBeTruthy();
			expect(screen.getByTestId(`${prefix}-piano-roll`)).toBeTruthy();
			expect(screen.queryByTestId(`${prefix}-piano-roll-ruler`)).toBeNull();
			expect(
				screen.getByTestId(`${prefix}-props-disabled-control`).getAttribute('data-disabled')
			).toBe('true');
		}

		expect(screen.getByTestId('bench-note-builder-keyboard-call-count').textContent?.trim()).toBe(
			'0'
		);
		await fireEvent.click(screen.getByTestId('bench-note-builder-key-E4'));
		expect(screen.getByTestId('bench-note-builder-keyboard-call-count').textContent?.trim()).toBe(
			'1'
		);
		expect(screen.getByTestId('bench-note-builder-keyboard-last-call').textContent).toContain('E4');
		await fireEvent.click(screen.getByTestId('bench-note-builder-validate'));
		expect(screen.getByTestId('bench-note-builder-keyboard-call-count').textContent?.trim()).toBe(
			'2'
		);
		expect(screen.getByTestId('bench-note-builder-keyboard-last-call').textContent).toContain(
			'onValidate'
		);
		expect(screen.getByTestId('bench-note-builder-keyboard-last-call').textContent).toContain(
			'true'
		);
		expect(screen.getByTestId('bench-note-builder-feedback').getAttribute('data-correct')).toBe(
			'true'
		);

		await fireEvent.click(screen.getByTestId('bench-note-builder-roll-cell-E4'));
		expect(screen.getByTestId('bench-note-builder-piano-roll-last-call').textContent).toContain(
			'E4'
		);
		expect(screen.getByTestId('bench-note-builder-piano-roll-call-count').textContent?.trim()).toBe(
			'1'
		);
		expect(screen.getByTestId('bench-note-builder-keyboard-call-count').textContent?.trim()).toBe(
			'2'
		);

		await fireEvent.click(screen.getByTestId('bench-interval-builder-roll-cell-C4'));
		await fireEvent.click(screen.getByTestId('bench-interval-builder-roll-cell-E4'));
		expect(screen.getByTestId('bench-interval-builder-piano-roll-last-call').textContent).toContain(
			'C4'
		);
		await fireEvent.click(screen.getByTestId('bench-interval-builder-roll-validate'));
		expect(
			screen.getByTestId('bench-interval-builder-roll-feedback').getAttribute('data-correct')
		).toBe('true');

		await fireEvent.click(screen.getByTestId('bench-chord-builder-key-C4'));
		await fireEvent.click(screen.getByTestId('bench-chord-builder-key-E4'));
		await fireEvent.click(screen.getByTestId('bench-chord-builder-key-G4'));
		expect(screen.getByTestId('bench-chord-builder-keyboard-last-call').textContent).toContain(
			'G4'
		);
		await fireEvent.click(screen.getByTestId('bench-chord-builder-validate'));
		expect(screen.getByTestId('bench-chord-builder-feedback').getAttribute('data-correct')).toBe(
			'true'
		);
	});

	it('derives ChordSelector representation choices from the answer-control registry', async () => {
		const chordSelector = ANSWER_CONTROL_REGISTRY['chord-selector'] as {
			representations: readonly string[];
		};
		const original = chordSelector.representations;
		try {
			chordSelector.representations = ['keyboard'];
			render(VisualBench);
			await fireEvent.click(screen.getByTestId('bench-tab-selectors'));
			expect(screen.getByTestId('bench-chord-selector-representation-keyboard')).toBeTruthy();
			expect(screen.queryByTestId('bench-chord-selector-representation-staff')).toBeNull();
			expect(screen.queryByTestId('bench-chord-selector-representation-piano-roll')).toBeNull();
		} finally {
			chordSelector.representations = original;
		}
	});

	it('derives the Answer control x Representation matrix from the domain registry', async () => {
		const noteSelector = ANSWER_CONTROL_REGISTRY['note-selector'] as {
			representations: readonly string[];
		};
		const original = noteSelector.representations;
		try {
			noteSelector.representations = ['piano-roll'];
			render(VisualBench);
			await fireEvent.click(screen.getByTestId('bench-tab-answer-controls'));
			for (const control of ANSWER_CONTROL_IDS) {
				for (const representation of CANONICAL_REPRESENTATIONS) {
					const cell = screen.getByTestId(`bench-answer-matrix-${control}-${representation}`);
					if (control === 'note-selector') {
						if (representation === 'piano-roll') {
							expect(cell.textContent).toContain('Compatible');
						} else {
							expect(cell.textContent?.trim()).toBe('');
						}
					} else {
						const compatible = isAnswerControlCompatible(control, representation);
						if (compatible) {
							expect(cell.textContent).toContain('Compatible');
						} else {
							expect(cell.textContent?.trim()).toBe('');
						}
					}
				}
			}
		} finally {
			noteSelector.representations = original;
		}
	});

	it('mirrors piano roll raw props in Props and drives the live roll', async () => {
		render(VisualBench);
		const props = screen.getByTestId('bench-piano-roll-props');
		for (const testId of [
			'bench-roll-selectable-switch',
			'bench-roll-editable-switch',
			'bench-roll-disabled-switch',
			'bench-roll-allow-resize-switch',
			'bench-roll-allow-move-switch',
			'bench-roll-box-select-switch',
			'bench-roll-timeline-switch',
			'bench-roll-highlight-switch',
			'bench-roll-duration-input',
			'bench-roll-snap-step-input',
			'bench-roll-default-duration-input',
			'bench-roll-beats-per-bar-input',
			'bench-roll-mode-pitched',
			'bench-roll-mode-rhythm',
			'bench-roll-scale-beats',
			'bench-roll-displayed-C4'
		]) {
			expect(screen.getByTestId(testId)).toBeTruthy();
		}
		expect(props.querySelector('select')).toBeNull();
		expect(props.querySelector('[data-testid^="bench-roll-example-"]')).toBeNull();

		const live = screen.getByTestId('bench-roll-live-props');
		expect(live.textContent).toContain("selectedEventIds={['E4']}");
		expect(screen.queryByTestId('bench-roll-chromatic')).toBeNull();
		expect(screen.getAllByTestId('bench-roll-live')).toHaveLength(1);
		const roll = document.querySelector<HTMLElement>(
			'[data-testid="bench-roll-live"][data-timeline="true"]'
		)!;

		await fireEvent.click(screen.getByTestId('bench-roll-allow-resize-switch'));
		expect(live.textContent).toContain('allowResize={false}');
		await fireEvent.click(screen.getByTestId('bench-roll-allow-move-switch'));
		expect(live.textContent).toContain('allowMove={false}');

		await fireEvent.input(screen.getByTestId('bench-roll-duration-input'), {
			target: { value: '8' }
		});
		expect(live.textContent).toContain('duration={8}');
		expect(roll.getAttribute('data-duration')).toBe('8');
		await fireEvent.input(screen.getByTestId('bench-roll-snap-step-input'), {
			target: { value: '0.5' }
		});
		expect(live.textContent).toContain('snapStep={0.5}');

		await fireEvent.click(screen.getByTestId('bench-roll-mode-rhythm'));
		expect(live.textContent).toContain('mode="rhythm"');
		expect(roll.getAttribute('data-mode')).toBe('rhythm');
		await fireEvent.click(screen.getByTestId('bench-roll-mode-pitched'));

		await fireEvent.click(screen.getByTestId('bench-roll-displayed-C4'));
		expect(live.textContent).toContain('displayedNoteIds={');
		expect(screen.queryByTestId('bench-roll-live-row-C4')).toBeNull();
		await fireEvent.click(screen.getByTestId('bench-roll-displayed-clear'));
		expect(screen.getByTestId('bench-roll-live-row-C4')).toBeTruthy();
		expect(live.textContent).not.toContain('displayedNoteIds');

		await fireEvent.click(screen.getByTestId('bench-roll-highlight-switch'));
		expect(live.textContent).toContain("highlightedEventIds={['C4', 'G4']}");
		await fireEvent.click(screen.getByTestId('bench-roll-selectable-switch'));
		expect(live.textContent).toContain('selectable={false}');
		await fireEvent.click(screen.getByTestId('bench-roll-editable-switch'));
		expect(live.textContent).toContain('editable');
		await fireEvent.click(screen.getByTestId('bench-roll-disabled-switch'));
		expect(live.textContent).toContain('disabled');
		await fireEvent.click(screen.getByTestId('bench-roll-selectable-switch'));
		await fireEvent.click(screen.getByTestId('bench-roll-disabled-switch'));

		await fireEvent.click(screen.getByTestId('bench-roll-box-select-switch'));
		expect(live.textContent).toContain('allowBoxSelect');
		await fireEvent.click(screen.getByTestId('bench-roll-timeline-switch'));
		expect(live.textContent).toContain('showTimeline={false}');
		expect(roll.getAttribute('data-timeline')).toBe('false');
		expect(roll.getAttribute('data-event-list')).toBe('true');
		expect(screen.queryByTestId('bench-roll-live-lane-C4')).toBeNull();
		expect(screen.getByTestId('bench-roll-cell-C4').className).toContain('w-full');
		await fireEvent.click(screen.getByTestId('bench-roll-cell-C4'));
		expect(screen.getByTestId('bench-roll-cell-C4').getAttribute('data-selected')).toBe('true');

		await fireEvent.click(screen.getByTestId('bench-roll-reset'));
		expect(live.textContent).toBe('showNoteNames');
		expect(roll.getAttribute('data-mode')).toBe('pitched');
		expect(roll.getAttribute('data-duration')).toBe('5');
	});

	it('steps the selected live roll event up then back down with Ctrl+arrows while keeping focus', async () => {
		const user = userEvent.setup();
		render(VisualBench);
		await user.click(screen.getByTestId('bench-roll-editable-switch'));
		const root = screen.getByTestId('bench-roll-live');
		const cell = () => screen.getByTestId('bench-roll-cell-E4');
		await user.click(screen.getByTestId('bench-roll-cell-C4'));
		await user.click(cell());
		expect(cell().getAttribute('data-selected')).toBe('true');
		// A real click focuses the button; the container must take that focus
		// back so it survives the lane re-render after the pitch shortcut.
		expect(document.activeElement).toBe(root);

		await user.keyboard('{Control>}{ArrowUp}{/Control}');
		await waitFor(() => expect(cell().getAttribute('data-note-id')).toBe('F4'));
		expect(document.activeElement).toBe(root);
		expect(cell().getAttribute('data-selected')).toBe('true');

		await user.keyboard('{Control>}{ArrowDown}{/Control}');
		await waitFor(() => expect(cell().getAttribute('data-note-id')).toBe('E4'));
		expect(document.activeElement).toBe(root);
		expect(cell().getAttribute('data-selected')).toBe('true');
	});

	it('keeps canonical beat values, converts bars through beatsPerBar and keeps a separate seconds set', async () => {
		render(VisualBench);
		const live = screen.getByTestId('bench-roll-live-props');
		expect(screen.getByTestId('bench-roll-cell-E4').getAttribute('data-duration')).toBe('2');

		await fireEvent.click(screen.getByTestId('bench-roll-scale-bars'));
		expect(screen.getByTestId('bench-roll-cell-C4').getAttribute('data-duration')).toBe('0.25');
		expect(screen.getByTestId('bench-roll-cell-E4').getAttribute('data-duration')).toBe('0.5');
		await fireEvent.input(screen.getByTestId('bench-roll-beats-per-bar-input'), {
			target: { value: '2' }
		});
		expect(live.textContent).toContain('beatsPerBar={2}');
		expect(screen.getByTestId('bench-roll-cell-C4').getAttribute('data-duration')).toBe('0.5');

		await fireEvent.click(screen.getByTestId('bench-roll-scale-seconds'));
		expect(live.textContent).toContain('timeScale="seconds"');
		expect(screen.getByTestId('bench-roll-cell-C4').getAttribute('data-duration')).toBe('0.5');
		expect(screen.getByTestId('bench-roll-cell-E4').getAttribute('data-duration')).toBe('1');
		const secondsExample = screen.getByTestId('bench-roll-example-seconds-roll');
		expect(secondsExample.getAttribute('data-duration')).toBe('3');
		expect(
			screen.getByTestId('bench-roll-example-seconds-cell-E4').getAttribute('data-duration')
		).toBe('1.25');

		await fireEvent.click(screen.getByTestId('bench-roll-scale-beats'));
		expect(screen.getByTestId('bench-roll-cell-E4').getAttribute('data-duration')).toBe('2');
		expect(screen.queryByTestId('bench-roll-example-seconds')).toBeTruthy();
	});

	it('renders usable piano roll examples with local callbacks', async () => {
		render(VisualBench);
		const examples = [
			['viewer', 'Viewer'],
			['editor', 'Editor'],
			['dictation', 'Fill-in-the-blanks dictation'],
			['selection', 'Selection'],
			['highlight', 'Highlight'],
			['readonly-selectable', 'Readonly selectable'],
			['disabled', 'Disabled'],
			['rhythm', 'Rhythm mode'],
			['d-major', 'D-major filtered rows'],
			['seconds', 'Seconds example']
		] as const;
		for (const [id, label] of examples) {
			expect(screen.getByTestId(`bench-roll-example-${id}`).textContent).toContain(label);
			expect(screen.getByTestId(`bench-roll-example-${id}-roll`)).toBeTruthy();
		}

		expect(screen.getByTestId('bench-roll-example-viewer-roll').getAttribute('data-editable')).toBe(
			'false'
		);
		expect(
			screen.getByTestId('bench-roll-example-dictation-roll').getAttribute('data-editable')
		).toBe('true');
		expect(
			screen
				.getByTestId('bench-roll-example-dictation-cell-dictation-given-c4')
				.getAttribute('data-readonly')
		).toBe('true');
		expect(
			screen.getByTestId('bench-roll-example-disabled-roll').getAttribute('data-disabled')
		).toBe('true');
		expect(
			screen
				.getByTestId('bench-roll-example-selection-cell-selection-c4-b')
				.getAttribute('data-selected')
		).toBe('true');
		expect(
			screen.getByTestId('bench-roll-example-highlight-cell-C4').getAttribute('data-highlighted')
		).toBe('true');
		expect(
			screen
				.getByTestId('bench-roll-example-readonly-selectable-cell-readonly-E4')
				.getAttribute('data-readonly')
		).toBe('true');
		expect(
			screen.queryByTestId('bench-roll-example-readonly-selectable-cell-readonly-E4-resize-right')
		).toBeNull();

		const rhythmRoll = screen.getByTestId('bench-roll-example-rhythm-roll');
		expect(rhythmRoll.getAttribute('data-mode')).toBe('rhythm');
		expect(screen.getByTestId('bench-roll-example-rhythm-roll-row-rhythm')).toBeTruthy();
		expect(screen.queryByTestId('bench-roll-example-rhythm-roll-row-C4')).toBeNull();

		const dMajorRows = [
			...screen
				.getByTestId('bench-roll-example-d-major-roll-rows')
				.querySelectorAll<HTMLElement>('[data-row-id]')
		].map((row) => row.dataset.rowId);
		expect(dMajorRows).toEqual(['C#5', 'B4', 'A4', 'G4', 'F#4', 'E4', 'D4']);
		expect(screen.queryByTestId('bench-roll-example-d-major-roll-row-C#4')).toBeNull();
		expect(screen.queryByTestId('bench-roll-example-d-major-roll-row-C4')).toBeNull();
		expect(screen.queryByTestId('bench-roll-example-d-major-roll-row-G#4')).toBeNull();
		expect(screen.getByTestId('bench-roll-example-d-major-cell-d-major-d4')).toBeTruthy();
		expect(screen.queryByTestId('bench-roll-example-d-major-cell-d-major-hidden-c4')).toBeNull();

		const editorBar = screen.getByTestId('bench-roll-example-editor-cell-E4');
		await fireEvent.click(editorBar);
		expect(editorBar.getAttribute('data-selected')).toBe('true');
		const editorRoll = screen.getByTestId('bench-roll-example-editor-roll');
		editorRoll.focus();
		await fireEvent.keyDown(editorRoll, { key: 'ArrowRight', ctrlKey: true });
		expect(screen.getByTestId('bench-roll-example-editor-cell-E4').getAttribute('data-start')).toBe(
			'1.25'
		);
		await fireEvent.click(screen.getByTestId('bench-roll-example-editor-roll-delete'));
		expect(screen.queryByTestId('bench-roll-example-editor-cell-E4')).toBeNull();

		const selectionBar = screen.getByTestId('bench-roll-example-selection-cell-selection-c4-a');
		await fireEvent.click(selectionBar);
		expect(selectionBar.getAttribute('data-selected')).toBe('true');
	});

	it('derives the Generator x Properties matrix from the object-properties registry', async () => {
		const original = OBJECT_PROPERTIES.duration.selectable;
		try {
			OBJECT_PROPERTIES.duration.selectable = true;
			render(VisualBench);
			await fireEvent.click(screen.getByTestId('bench-tab-generators'));
			for (const kind of GENERATOR_KINDS) {
				const properties = OBJECT_PROPERTIES[kind];
				const predicates = getAllowedDiscriminatePredicates(kind);
				const formats = getAllowedQuestionFormats(kind);
				const controls = getAllowedAnswerControls(kind);
				const predicatesCell = screen.getByTestId(`bench-generator-matrix-${kind}-predicates`);
				expect(predicatesCell.getAttribute('data-values')).toBe(predicates.join(' '));
				if (predicates.length > 0) {
					expect(predicatesCell.textContent?.trim()).not.toBe('');
				} else {
					expect(predicatesCell.textContent?.trim()).toBe('');
				}
				const formatsCell = screen.getByTestId(`bench-generator-matrix-${kind}-formats`);
				expect(formatsCell.getAttribute('data-values')).toBe(formats.join(' '));
				if (formats.length > 0) {
					expect(formatsCell.textContent?.trim()).not.toBe('');
				} else {
					expect(formatsCell.textContent?.trim()).toBe('');
				}
				const controlsCell = screen.getByTestId(`bench-generator-matrix-${kind}-answer-controls`);
				expect(controlsCell.getAttribute('data-values')).toBe(controls.join(' '));
				if (controls.length > 0) {
					expect(controlsCell.textContent?.trim()).not.toBe('');
				} else if (properties.selectable || properties.buildable) {
					expect(controlsCell.textContent).toContain('TODO');
				} else {
					expect(controlsCell.textContent?.trim()).toBe('');
				}
				for (const key of [
					'invertible',
					'nameable',
					'selectable',
					'buildable',
					'fixable'
				] as const) {
					const cell = screen.getByTestId(`bench-generator-matrix-${kind}-${key}`);
					expect(cell.getAttribute('data-value')).toBe(properties[key] ? 'true' : 'false');
				}
			}
		} finally {
			OBJECT_PROPERTIES.duration.selectable = original;
		}
	});
});
