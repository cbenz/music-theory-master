<script lang="ts">
	import { untrack } from 'svelte';
	import PianoRoll from './representations/PianoRoll.svelte';
	import type {
		PianoRollEvent,
		PianoRollMode,
		RepresentationNote,
		TimeScale
	} from './representations/piano-layout.ts';
	import type { NoteNaming } from '#lib/domain/index.ts';

	let {
		id,
		label,
		propsCode,
		notes,
		initialEvents,
		initialSelectedEventIds = [],
		initialHighlightedEventIds = [],
		editable = false,
		selectable = true,
		disabled = false,
		allowResize = true,
		allowMove = true,
		duration = undefined,
		snapStep = undefined,
		defaultDuration = 1,
		showNoteNames = false,
		noteNaming = 'letters',
		timeScale = 'beats',
		beatsPerBar = 4,
		mode = 'pitched',
		displayedNoteIds = undefined,
		class: className = ''
	}: {
		id: string;
		label: string;
		propsCode: string;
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
		class?: string;
	} = $props();

	let events = $state<PianoRollEvent[]>(untrack(() => [...initialEvents]));
	let selectedEventIds = $state<string[]>(untrack(() => [...initialSelectedEventIds]));

	function toggledId(ids: string[], eventId: string): string[] {
		return ids.includes(eventId)
			? ids.filter((candidate) => candidate !== eventId)
			: [...ids, eventId];
	}

	function createEvent(event: PianoRollEvent) {
		if (events.some((candidate) => candidate.id === event.id)) {
			events = events.map((candidate) => (candidate.id === event.id ? event : candidate));
			return;
		}
		events = [...events, event];
	}

	function updateEvent(event: PianoRollEvent) {
		events = events.map((candidate) => (candidate.id === event.id ? event : candidate));
	}

	function deleteEvent(event: PianoRollEvent) {
		events = events.filter((candidate) => candidate.id !== event.id);
		selectedEventIds = selectedEventIds.filter((candidate) => candidate !== event.id);
	}

	function toggleSelected(event: PianoRollEvent) {
		selectedEventIds = toggledId(selectedEventIds, event.id);
	}
</script>

<figure class={['flex min-w-0 flex-col gap-2', className]} data-testid={`bench-roll-example-${id}`}>
	<figcaption class="flex flex-col gap-0.5">
		<span class="text-sm font-medium">{label}</span>
		<code
			class="font-mono text-xs leading-snug text-balance break-words text-muted-foreground"
			data-testid={`bench-roll-example-props-${id}`}
		>
			{propsCode}
		</code>
	</figcaption>
	<PianoRoll
		{notes}
		{events}
		{editable}
		{selectable}
		{disabled}
		{allowResize}
		{allowMove}
		{duration}
		{snapStep}
		{defaultDuration}
		{showNoteNames}
		{noteNaming}
		{timeScale}
		{beatsPerBar}
		{mode}
		{displayedNoteIds}
		{selectedEventIds}
		highlightedEventIds={initialHighlightedEventIds}
		testIdPrefix={`bench-roll-example-${id}-cell`}
		containerTestId={`bench-roll-example-${id}-roll`}
		onEventSelect={toggleSelected}
		onEventCreate={createEvent}
		onEventUpdate={updateEvent}
		onEventDelete={deleteEvent}
	/>
</figure>
