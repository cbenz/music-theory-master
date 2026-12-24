<script lang="ts">
	import ChordsExplorer from '#lib/components/ChordsExplorer.svelte';
	import EnvelopeExplorer from '#lib/components/EnvelopeExplorer.svelte';
	import HearingRange from '#lib/components/HearingRange.svelte';
	import ImpulseTapper from '#lib/components/ImpulseTapper.svelte';
	import IntervalExplorer from '#lib/components/IntervalExplorer.svelte';
	import NoteNamesExplorer from '#lib/components/NoteNamesExplorer.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
	import SoundProperties from '#lib/components/SoundProperties.svelte';
	import StringExperiment from '#lib/components/StringExperiment.svelte';
	import RhythmExplorer from '#lib/components/rhythm/RhythmExplorer.svelte';
	import type { Explore, NoteNaming, Representation, UserData } from '#lib/domain/index.ts';

	let {
		explore,
		activeRepresentations,
		data = null,
		noteNaming,
		globalKeyboardNoteNames,
		keyboardNoteNamesOverride
	}: {
		explore: Explore;
		activeRepresentations: Representation[];
		data?: UserData | null;
		noteNaming: NoteNaming;
		globalKeyboardNoteNames: boolean;
		keyboardNoteNamesOverride: boolean | null;
	} = $props();
</script>

{#if explore.toolId === 'note-names'}
	<NoteNamesExplorer
		representations={explore.representations}
		requiresNotation={explore.requiresNotation}
		hideStaff={data?.settings.hideStaff === true}
		{data}
		{noteNaming}
		{globalKeyboardNoteNames}
		{keyboardNoteNamesOverride}
		{activeRepresentations}
		exploreId={explore.id}
	/>
{:else if explore.toolId === 'chords'}
	<ChordsExplorer
		representations={explore.representations}
		requiresNotation={explore.requiresNotation}
		hideStaff={data?.settings.hideStaff === true}
		{activeRepresentations}
	/>
{:else if explore.toolId === 'interval-identification'}
	<IntervalExplorer
		mode="identify"
		representations={explore.representations}
		requiresNotation={explore.requiresNotation}
		hideStaff={data?.settings.hideStaff === true}
		{noteNaming}
		{globalKeyboardNoteNames}
		{keyboardNoteNamesOverride}
		{activeRepresentations}
	/>
{:else if explore.toolId === 'interval-construction'}
	<IntervalExplorer
		mode="construct"
		representations={explore.representations}
		requiresNotation={explore.requiresNotation}
		hideStaff={data?.settings.hideStaff === true}
		{noteNaming}
		{globalKeyboardNoteNames}
		{keyboardNoteNamesOverride}
		{activeRepresentations}
	/>
{:else if explore.toolId === 'interference'}
	<SoundLab
		mode="interference"
		frequencyA={440}
		frequencyB={444}
		representations={activeRepresentations}
		allowViewToggles
		editable
	/>
{:else if explore.toolId === 'timbre'}
	<SoundLab
		mode="timbre"
		frequencyA={220}
		frequencyB={440}
		representations={activeRepresentations}
		allowViewToggles
		editable
	/>
{:else if explore.toolId === 'sound-lab'}
	<SoundLab mode="lab" representations={activeRepresentations} allowViewToggles editable />
{:else if explore.toolId === 'sound-properties'}
	<SoundProperties />
{:else if explore.toolId === 'hearing-range'}
	<HearingRange />
{:else if explore.toolId === 'string-experiment'}
	<StringExperiment />
{:else if explore.toolId === 'envelope'}
	<EnvelopeExplorer />
{:else if explore.toolId.startsWith('rhythm-')}
	<RhythmExplorer toolId={explore.toolId} />
{:else}
	<ImpulseTapper representations={activeRepresentations} />
{/if}
