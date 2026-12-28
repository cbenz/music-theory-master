<script lang="ts">
	import { ChevronDown, ChevronUp } from '@lucide/svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import StaffNotation from '#lib/components/representations/StaffNotation.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { spelledNoteFromId, type SpelledNote } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	const CHROMATIC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
	const MIN_MIDI = 24;
	const MAX_MIDI = 96;

	let {
		initialNoteId = 'C4',
		disabled = false,
		onchange,
		onselect,
		onplay
	}: {
		initialNoteId?: string;
		disabled?: boolean;
		onchange?: (note: SpelledNote, semitoneDistance: number) => void;
		onselect?: (note: SpelledNote, semitoneDistance: number) => void;
		onplay?: (noteId: string) => void;
	} = $props();

	const audio = getAudioPort();
	const initialNote = $derived(spelledNoteFromId(initialNoteId) ?? spelledNoteFromId('C4')!);
	let semitoneOffset = $state(0);

	function noteForMidi(midi: number): SpelledNote {
		const clamped = Math.min(MAX_MIDI, Math.max(MIN_MIDI, midi));
		const name = CHROMATIC_NAMES[((clamped % 12) + 12) % 12];
		const octave = Math.floor(clamped / 12) - 1;
		return spelledNoteFromId(`${name}${octave}`)!;
	}

	const currentNote = $derived(noteForMidi(initialNote.midi + semitoneOffset));
	const semitoneDistance = $derived(currentNote.midi - initialNote.midi);

	function move(direction: 1 | -1) {
		if (disabled) return;
		const nextMidi = currentNote.midi + direction;
		if (nextMidi < MIN_MIDI || nextMidi > MAX_MIDI) return;
		const nextNote = noteForMidi(nextMidi);
		semitoneOffset = nextNote.midi - initialNote.midi;
		const distance = nextNote.midi - initialNote.midi;
		audio.playNote(nextNote);
		onplay?.(nextNote.id);
		onchange?.(nextNote, distance);
		onselect?.(nextNote, distance);
	}
</script>

<div
	class={['flex flex-col gap-3', disabled ? 'opacity-60' : '']}
	data-testid="movable-staff-note"
	data-note-id={currentNote.id}
	data-initial-note-id={initialNote.id}
	data-semitone-distance={semitoneDistance}
	data-disabled={disabled ? 'true' : 'false'}
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
			{m.notes_staff_note_stepper_label()}
		</span>
	</div>
	<div class="flex items-center gap-3">
		<div class="min-w-0 flex-1">
			<StaffNotation
				notes={[
					{
						id: currentNote.id,
						name: currentNote.letter,
						accidental: currentNote.accidental,
						octave: currentNote.octave,
						duration: 'whole'
					}
				]}
				selectedIds={[currentNote.id]}
				clef="none"
				mode="rhythm"
				{disabled}
				selectable={false}
				height={140}
				containerTestId="movable-staff-note-staff"
			/>
		</div>
		<div class="flex shrink-0 flex-col gap-2">
			<Button
				variant="outline"
				size="icon"
				class="h-11 w-11"
				aria-label={m.notes_staff_note_move_up()}
				{disabled}
				onclick={() => move(1)}
				data-testid="movable-staff-note-up"
			>
				<ChevronUp class="h-5 w-5" aria-hidden="true" />
			</Button>
			<Button
				variant="outline"
				size="icon"
				class="h-11 w-11"
				aria-label={m.notes_staff_note_move_down()}
				{disabled}
				onclick={() => move(-1)}
				data-testid="movable-staff-note-down"
			>
				<ChevronDown class="h-5 w-5" aria-hidden="true" />
			</Button>
		</div>
	</div>
	<p class="text-[11px] text-muted-foreground">{m.notes_staff_note_stepper_hint()}</p>
</div>
