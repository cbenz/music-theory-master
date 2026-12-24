<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		RHYTHM_GRIDS,
		RHYTHM_MAX_TRACKS,
		RHYTHM_TIMBRES,
		RHYTHM_TRACK_TAP_KEYS,
		type RhythmGridId,
		type RhythmTimbreId,
		type RhythmTrack
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { TIMBRE_CLASSES, gridLabel, timbreLabel } from './rhythm-track-ui.ts';

	let {
		tracks,
		onAdd,
		onRemove,
		onSetTimbre,
		onSetGrid,
		onSetArmed,
		onTap,
		onPolyrhythm,
		onReset
	}: {
		tracks: readonly RhythmTrack[];
		onAdd: () => void;
		onRemove: (trackId: string) => void;
		onSetTimbre: (trackId: string, timbre: RhythmTimbreId) => void;
		onSetGrid: (trackId: string, grid: RhythmGridId) => void;
		onSetArmed: (trackId: string, armed: boolean) => void;
		onTap: (trackId: string) => void;
		onPolyrhythm: () => void;
		onReset: () => void;
	} = $props();

	const rows = $derived(
		tracks.map((track, index) => ({
			track,
			index,
			keyLabel: (RHYTHM_TRACK_TAP_KEYS[index] ?? '?').toUpperCase(),
			label: m.rhythm_tracks_track_label({ number: index + 1 }),
			colors: TIMBRE_CLASSES[track.timbre]
		}))
	);

	function isTypingTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		if (
			target.tagName === 'INPUT' ||
			target.tagName === 'TEXTAREA' ||
			target.tagName === 'SELECT'
		) {
			return true;
		}
		return target.isContentEditable || target.closest('[contenteditable]') !== null;
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
		if (isTypingTarget(event.target)) return;
		const key = event.key.toLowerCase();
		const index = RHYTHM_TRACK_TAP_KEYS.findIndex((tapKey) => tapKey === key);
		if (index < 0) return;
		const track = tracks[index];
		if (!track?.armed) return;
		event.preventDefault();
		onTap(track.id);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-3" data-testid="rhythm-track-editor">
	<div class="flex items-start justify-between gap-2">
		<div>
			<h2 class="text-sm font-semibold">{m.rhythm_tracks_editor_title()}</h2>
			<p class="text-xs text-muted-foreground">{m.rhythm_tracks_editor_subtitle()}</p>
		</div>
		<div class="flex shrink-0 items-center gap-2">
			<span class="text-xs text-muted-foreground tabular-nums" data-testid="rhythm-tracks-count">
				{m.rhythm_tracks_count({ count: tracks.length, max: RHYTHM_MAX_TRACKS })}
			</span>
			<Button
				size="sm"
				variant="outline"
				disabled={tracks.length >= RHYTHM_MAX_TRACKS}
				onclick={onAdd}
				data-testid="rhythm-tracks-add"
			>
				{m.rhythm_tracks_add()}
			</Button>
		</div>
	</div>

	<div class="max-h-[32rem] space-y-2 overflow-y-auto overscroll-contain pr-1">
		{#each rows as row (row.track.id)}
			<div
				class="space-y-2 rounded-lg border bg-muted/20 p-2"
				data-testid={`rhythm-track-row-${row.index}`}
				data-track-id={row.track.id}
				data-hits={row.track.hits.length}
			>
				<div class="flex items-center gap-1.5">
					<span class={['h-2.5 w-2.5 shrink-0 rounded-full', row.colors.bg]}></span>
					<span class="min-w-0 flex-1 truncate text-xs font-semibold">{row.label}</span>
					<span
						class="text-[10px] whitespace-nowrap text-muted-foreground"
						data-testid={`rhythm-track-${row.index}-hits`}
					>
						{m.rhythm_tracks_hit_count({ count: row.track.hits.length })}
					</span>
					{#if tracks.length > 1}
						<Button
							size="icon-sm"
							variant="outline"
							aria-label={m.rhythm_tracks_remove_track({ label: row.label })}
							onclick={() => onRemove(row.track.id)}
							data-testid={`rhythm-track-${row.index}-remove`}
						>
							×
						</Button>
					{/if}
				</div>

				<div class="grid grid-cols-2 gap-1.5">
					<label class="flex flex-col gap-1 text-[11px] text-muted-foreground">
						<span>{m.rhythm_tracks_timbre()}</span>
						<select
							class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							value={row.track.timbre}
							aria-label={m.rhythm_tracks_timbre_of({ label: row.label })}
							data-testid={`rhythm-track-${row.index}-timbre`}
							onchange={(event) =>
								onSetTimbre(row.track.id, event.currentTarget.value as RhythmTimbreId)}
						>
							{#each RHYTHM_TIMBRES as timbre (timbre.id)}
								<option value={timbre.id}>{timbreLabel(timbre.id)}</option>
							{/each}
						</select>
					</label>
					<label class="flex flex-col gap-1 text-[11px] text-muted-foreground">
						<span>{m.rhythm_tracks_grid()}</span>
						<select
							class="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							value={row.track.grid}
							aria-label={m.rhythm_tracks_grid_of({ label: row.label })}
							data-testid={`rhythm-track-${row.index}-grid`}
							onchange={(event) =>
								onSetGrid(row.track.id, event.currentTarget.value as RhythmGridId)}
						>
							{#each RHYTHM_GRIDS as grid (grid.id)}
								<option value={grid.id}>{gridLabel(grid.id)}</option>
							{/each}
						</select>
					</label>
				</div>

				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-1.5">
						<Switch
							checked={row.track.armed}
							onCheckedChange={(checked: boolean) => onSetArmed(row.track.id, checked)}
							aria-label={m.rhythm_tracks_arm({ label: row.label, key: row.keyLabel })}
							data-testid={`rhythm-track-${row.index}-arm`}
						/>
						<span class="text-[11px] text-muted-foreground">
							{m.rhythm_tracks_keyboard()}
							<kbd
								class="ml-0.5 rounded border bg-background px-1 font-sans text-[10px] font-semibold"
							>
								{row.keyLabel}
							</kbd>
						</span>
					</div>
					<Button
						size="sm"
						variant="outline"
						class="touch-manipulation select-none active:scale-95"
						aria-label={m.rhythm_tracks_tap_aria({ label: row.label, key: row.keyLabel })}
						onpointerdown={() => onTap(row.track.id)}
						data-testid={`rhythm-track-${row.index}-tap`}
					>
						<span class={['h-2 w-2 rounded-full', row.colors.bg]}></span>
						{m.rhythm_tracks_tap()}
					</Button>
				</div>
			</div>
		{/each}
	</div>

	<div class="flex flex-wrap gap-1.5 border-t pt-3">
		<Button
			variant="outline"
			size="sm"
			onclick={onPolyrhythm}
			data-testid="rhythm-tracks-polyrhythm"
		>
			{m.rhythm_tracks_polyrhythm()}
		</Button>
		<Button variant="ghost" size="sm" onclick={onReset} data-testid="rhythm-tracks-reset">
			{m.rhythm_tracks_reset()}
		</Button>
	</div>
</div>
