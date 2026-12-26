<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { ButtonGroup } from '#lib/components/ui/button-group/index.ts';
	import {
		RHYTHM_EXPLORER_BEATS,
		addRhythmHit,
		addRhythmTrack,
		createDefaultRhythmTracks,
		createPolyrhythm32Tracks,
		moveRhythmHit,
		removeRhythmHit,
		removeRhythmTrack,
		setRhythmTrackGrid,
		snapRhythmBeatToGrid,
		type RhythmGridId,
		type RhythmTimbreId,
		type RhythmTrack
	} from '#lib/domain/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import { m } from '#lib/paraglide/messages.js';
	import RhythmTrackEditor from './RhythmTrackEditor.svelte';
	import RhythmTrackSurface from './RhythmTrackSurface.svelte';

	const audio = getAudioPort();
	const clock = getClockPort();
	const MIN_TEMPO = 40;
	const MAX_TEMPO = 200;
	const MORPH_DURATION_MS = 620;

	let tracks = $state<RhythmTrack[]>(createDefaultRhythmTracks());
	let tempo = $state(96);
	let playing = $state(false);
	let phase = $state(0);
	let view = $state<'line' | 'circle'>('line');
	let morphProgress = $state(0);

	let rafId: number | undefined;
	let morphRafId: number | undefined;
	let lastFrame = 0;

	const labelNumbers = $derived(tracks.map((_, index) => index + 1));
	const totalHits = $derived(tracks.reduce((sum, track) => sum + track.hits.length, 0));
	const hasPolyrhythm = $derived(
		tracks.some((track) => track.hits.length === 2) &&
			tracks.some((track) => track.hits.length === 3)
	);
	const beatSeconds = $derived(60 / tempo);
	const measureSeconds = $derived(beatSeconds * RHYTHM_EXPLORER_BEATS);
	const pulseBeat = $derived(playing ? Math.floor(phase) % RHYTHM_EXPLORER_BEATS : -1);

	function clampTempo(value: number): number {
		if (!Number.isFinite(value)) return tempo;
		return Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, Math.round(value)));
	}

	function setTempo(value: number): void {
		tempo = clampTempo(value);
	}

	function fireAt(position: number): void {
		audio.playRhythmTick(position === 0);
		for (const track of tracks) {
			if (track.hits.some((hit) => Math.abs(hit - position) < 0.0001)) {
				audio.playRhythmPercussion(track.timbre);
			}
		}
	}

	function fireRange(from: number, to: number): void {
		if (to <= from) return;
		for (let beat = 1; beat < RHYTHM_EXPLORER_BEATS; beat += 1) {
			if (beat > from && beat <= to) audio.playRhythmTick(false);
		}
		for (const track of tracks) {
			for (const hit of track.hits) {
				if (hit > from && hit <= to) audio.playRhythmPercussion(track.timbre);
			}
		}
	}

	function loop(now: number): void {
		if (!playing) return;
		const deltaSeconds = Math.min((now - lastFrame) / 1000, 0.12);
		lastFrame = now;
		let nextPhase = phase + (deltaSeconds * tempo) / 60;
		if (nextPhase >= RHYTHM_EXPLORER_BEATS) {
			while (nextPhase >= RHYTHM_EXPLORER_BEATS) nextPhase -= RHYTHM_EXPLORER_BEATS;
			fireRange(phase, RHYTHM_EXPLORER_BEATS);
			fireAt(0);
			fireRange(0, nextPhase);
		} else {
			fireRange(phase, nextPhase);
		}
		phase = nextPhase;
		rafId = clock.requestAnimationFrame(loop);
	}

	function start(): void {
		if (playing) return;
		playing = true;
		phase = 0;
		lastFrame = clock.now();
		fireAt(0);
		rafId = clock.requestAnimationFrame(loop);
	}

	function stop(): void {
		playing = false;
		if (rafId !== undefined) {
			clock.cancelAnimationFrame(rafId);
			rafId = undefined;
		}
		phase = 0;
	}

	function togglePlay(): void {
		if (playing) stop();
		else start();
	}

	function updateTrack(trackId: string, updater: (track: RhythmTrack) => RhythmTrack): void {
		tracks = tracks.map((track) => (track.id === trackId ? updater(track) : track));
	}

	function handleAdd(): void {
		tracks = addRhythmTrack(tracks);
	}

	function handleRemove(trackId: string): void {
		tracks = removeRhythmTrack(tracks, trackId);
	}

	function handleSetTimbre(trackId: string, timbre: RhythmTimbreId): void {
		updateTrack(trackId, (track) => ({ ...track, timbre }));
	}

	function handleSetGrid(trackId: string, grid: RhythmGridId): void {
		updateTrack(trackId, (track) => setRhythmTrackGrid(track, grid));
	}

	function handleSetArmed(trackId: string, armed: boolean): void {
		updateTrack(trackId, (track) => ({ ...track, armed }));
	}

	function tapTrack(trackId: string): void {
		const track = tracks.find((candidate) => candidate.id === trackId);
		if (!track) return;
		audio.playRhythmPercussion(track.timbre);
		if (!playing) return;
		const snapped = snapRhythmBeatToGrid(phase, track.grid);
		if (track.hits.some((hit) => Math.abs(hit - snapped) < 0.0001)) return;
		const updated = addRhythmHit(track, phase);
		if (updated !== track) updateTrack(trackId, () => updated);
	}

	function previewTrack(trackId: string): void {
		const track = tracks.find((candidate) => candidate.id === trackId);
		if (track) audio.playRhythmPercussion(track.timbre);
	}

	function handleAddHit(trackId: string, position: number): void {
		const track = tracks.find((candidate) => candidate.id === trackId);
		if (!track) return;
		const updated = addRhythmHit(track, position);
		if (updated === track) return;
		updateTrack(trackId, () => updated);
		audio.playRhythmPercussion(track.timbre);
	}

	function handleRemoveHit(trackId: string, position: number): void {
		updateTrack(trackId, (track) => removeRhythmHit(track, position));
	}

	function handleMoveHit(trackId: string, from: number, to: number): number {
		const track = tracks.find((candidate) => candidate.id === trackId);
		if (!track) return from;
		const updated = moveRhythmHit(track, from, to);
		if (updated === track) return from;
		updateTrack(trackId, () => updated);
		return snapRhythmBeatToGrid(to, track.grid);
	}

	function handlePolyrhythm(): void {
		stop();
		tracks = createPolyrhythm32Tracks();
	}

	function handleReset(): void {
		stop();
		tracks = createDefaultRhythmTracks();
	}

	function stopMorph(): void {
		if (morphRafId !== undefined) {
			clock.cancelAnimationFrame(morphRafId);
			morphRafId = undefined;
		}
	}

	function animateMorph(target: number): void {
		stopMorph();
		const from = morphProgress;
		const start = clock.now();
		const tick = (now: number) => {
			const ratio = Math.min(1, (now - start) / MORPH_DURATION_MS);
			const eased = ratio * ratio * (3 - 2 * ratio);
			morphProgress = from + (target - from) * eased;
			if (ratio < 1) {
				morphRafId = clock.requestAnimationFrame(tick);
			} else {
				morphRafId = undefined;
			}
		};
		morphRafId = clock.requestAnimationFrame(tick);
	}

	function selectView(next: 'line' | 'circle'): void {
		if (next === view) return;
		view = next;
		animateMorph(next === 'circle' ? 1 : 0);
	}

	function handleTempoInput(event: Event & { currentTarget: HTMLInputElement }): void {
		setTempo(Number(event.currentTarget.value));
	}

	onDestroy(() => {
		stop();
		stopMorph();
	});
</script>

<div class="flex flex-col gap-5" data-testid="rhythm-tracks-explorer" data-view={view}>
	<div class="flex flex-col gap-3 rounded-xl border bg-card px-3 py-3">
		<div class="flex flex-wrap items-center gap-2">
			<Button
				variant={playing ? 'secondary' : 'default'}
				onclick={togglePlay}
				data-testid="rhythm-tracks-play"
				data-playing={playing ? 'true' : 'false'}
			>
				{playing ? m.rhythm_tracks_pause() : m.rhythm_tracks_play()}
			</Button>
			<div class="flex items-center gap-1.5" role="img" aria-label={m.rhythm_tracks_tempo()}>
				{#each [0, 1, 2, 3] as beat (beat)}
					<span
						class={[
							'h-3 w-3 rounded-full border transition-all duration-75',
							pulseBeat === beat ? 'scale-125 border-primary bg-primary' : 'border-border bg-muted'
						]}
					></span>
				{/each}
			</div>
			<span class="text-xs text-muted-foreground tabular-nums" data-testid="rhythm-tracks-summary">
				{m.rhythm_tracks_summary({ tracks: tracks.length, hits: totalHits })}
			</span>
			{#if hasPolyrhythm}
				<span
					class="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
					data-testid="rhythm-tracks-polyrhythm-badge"
				>
					{m.rhythm_tracks_polyrhythm_badge()}
				</span>
			{/if}
		</div>

		<div class="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:gap-4">
			<div class="flex items-center gap-2">
				<label for="rhythm-tracks-tempo" class="text-sm font-medium whitespace-nowrap">
					{m.rhythm_tracks_tempo()}
				</label>
				<output
					class="font-semibold tabular-nums"
					data-testid="rhythm-tracks-tempo-value"
					for="rhythm-tracks-tempo"
				>
					{m.rhythm_tempo_bpm({ tempo })}
				</output>
			</div>
			<input
				id="rhythm-tracks-tempo"
				type="range"
				min={MIN_TEMPO}
				max={MAX_TEMPO}
				step="1"
				value={tempo}
				oninput={handleTempoInput}
				class="h-2 w-full min-w-32 flex-1 cursor-default accent-primary sm:max-w-xs"
				aria-label={m.rhythm_tracks_tempo_aria()}
				data-testid="rhythm-tracks-tempo"
			/>
			<span class="text-xs text-muted-foreground" data-testid="rhythm-tracks-tempo-info">
				{m.rhythm_tracks_tempo_info({
					beatSeconds: beatSeconds.toFixed(2),
					measureSeconds: measureSeconds.toFixed(2)
				})}
			</span>
		</div>
	</div>

	<div class="grid items-start gap-4 lg:grid-cols-[19rem_1fr]">
		<aside class="rounded-xl border bg-card p-3" aria-label={m.rhythm_tracks_editor_title()}>
			<RhythmTrackEditor
				{tracks}
				onAdd={handleAdd}
				onRemove={handleRemove}
				onSetTimbre={handleSetTimbre}
				onSetGrid={handleSetGrid}
				onSetArmed={handleSetArmed}
				onTap={tapTrack}
				onPolyrhythm={handlePolyrhythm}
				onReset={handleReset}
			/>
		</aside>

		<section
			class="space-y-3 rounded-xl border bg-card p-3"
			data-testid="rhythm-tracks-surface-card"
		>
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="space-y-0.5">
					<h2 class="text-sm font-semibold">{m.rhythm_tracks_surface_title()}</h2>
					<p class="text-xs text-muted-foreground">{m.rhythm_tracks_surface_hint()}</p>
				</div>
				<ButtonGroup role="tablist" aria-label={m.rhythm_tracks_view()}>
					<Button
						size="sm"
						variant={view === 'line' ? 'default' : 'ghost'}
						role="tab"
						aria-selected={view === 'line'}
						onclick={() => selectView('line')}
						data-testid="rhythm-tracks-tab-line"
					>
						{m.rhythm_tracks_view_line()}
					</Button>
					<Button
						size="sm"
						variant={view === 'circle' ? 'default' : 'ghost'}
						role="tab"
						aria-selected={view === 'circle'}
						onclick={() => selectView('circle')}
						data-testid="rhythm-tracks-tab-circle"
					>
						{m.rhythm_tracks_view_circle()}
					</Button>
				</ButtonGroup>
			</div>

			<div class="rounded-lg border bg-muted/10 p-2">
				<RhythmTrackSurface
					{tracks}
					{labelNumbers}
					{phase}
					{playing}
					progress={morphProgress}
					label={view === 'line'
						? m.rhythm_tracks_surface_line_label()
						: m.rhythm_tracks_surface_circle_label()}
					onAddHit={handleAddHit}
					onRemoveHit={handleRemoveHit}
					onMoveHit={handleMoveHit}
					onPreviewHit={previewTrack}
				/>
			</div>
		</section>
	</div>
</div>
