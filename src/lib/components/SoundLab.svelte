<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import SoundScope from '#lib/components/SoundScope.svelte';
	import { getSharedAudioContext } from '#lib/audio/note-player.ts';
	import {
		MAX_OSCILLATORS,
		beatFrequency,
		createOscillatorConfig,
		isAudibleFrequency,
		normalizeRepresentationList,
		oscillatorLabPreset,
		planAudibleOscillators,
		type AcousticWaveform,
		type LabPresetId,
		type LabWaveformView,
		type OscillatorConfig,
		type Representation
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	type LabMode = 'timbre' | 'harmonics' | 'interference' | 'lab' | 'waveform' | 'noise';
	type Voice = {
		oscillator?: OscillatorNode;
		noise?: AudioBufferSourceNode;
		gain: GainNode;
		kind: string;
	};

	let {
		mode = 'interference',
		frequencyA = 440,
		frequencyB = 444,
		representation = 'waveform',
		representations = undefined,
		preset = undefined,
		views = undefined,
		oscillators = undefined,
		allowViewToggles = false,
		editable = true,
		class: className = ''
	}: {
		mode?: LabMode;
		frequencyA?: number;
		frequencyB?: number;
		representation?: Representation;
		representations?: readonly Representation[];
		preset?: LabPresetId;
		views?: readonly LabWaveformView[];
		oscillators?: readonly OscillatorConfig[];
		allowViewToggles?: boolean;
		editable?: boolean;
		class?: string;
	} = $props();

	const waveforms: Array<{ value: AcousticWaveform; label: () => string }> = [
		{ value: 'sine', label: m.sound_lab_waveform_sine },
		{ value: 'square', label: m.sound_lab_waveform_square },
		{ value: 'sawtooth', label: m.sound_lab_waveform_sawtooth },
		{ value: 'triangle', label: m.sound_lab_waveform_triangle },
		{ value: 'noise', label: m.sound_lab_waveform_noise }
	];

	const presetChoices: Array<{ id: LabPresetId; label: () => string }> = [
		{ id: 'single', label: m.sound_lab_preset_single },
		{ id: 'interference', label: m.sound_lab_preset_interference },
		{ id: 'harmonics', label: m.sound_lab_preset_harmonics },
		{ id: 'chord', label: m.sound_lab_preset_chord },
		{ id: 'noise', label: m.sound_lab_preset_noise }
	];

	const viewChoices: Array<{ id: LabWaveformView; label: () => string }> = [
		{ id: 'waveform', label: m.sound_lab_waveform_view },
		{ id: 'spectrum', label: m.sound_lab_spectrum_view },
		{ id: 'spectrogram', label: m.sound_lab_spectrogram_view }
	];

	function initialOscillators(): OscillatorConfig[] {
		if (oscillators && oscillators.length > 0) {
			return oscillators.map((oscillator) =>
				createOscillatorConfig({ ...oscillator, phase: oscillator.phase ?? 0 })
			);
		}
		if (preset) return oscillatorLabPreset(preset);
		const a = createOscillatorConfig({
			id: 'a',
			frequency: frequencyA,
			amplitude: 0.5,
			waveform: mode === 'harmonics' ? 'sawtooth' : mode === 'noise' ? 'noise' : 'sine',
			phase: 0
		});
		if (mode === 'lab') return [a];
		const b = createOscillatorConfig({
			id: 'b',
			frequency: frequencyB,
			amplitude: mode === 'interference' ? 0.5 : 0.25,
			waveform: 'sine',
			phase: 0
		});
		return [a, b];
	}

	function initialViews(): LabWaveformView[] {
		if (views !== undefined) return [...views];
		const active = representations
			? normalizeRepresentationList(representations)
			: normalizeRepresentationList([representation]);
		const result: LabWaveformView[] = [];
		for (const surface of active) {
			if ((surface === 'waveform' || surface === 'spectrum') && !result.includes(surface)) {
				result.push(surface);
			}
		}
		return result;
	}

	let labOscillators = $state<OscillatorConfig[]>(untrack(initialOscillators));
	let bEnabled = $state(
		untrack(() => {
			if (oscillators && oscillators.length > 0) {
				return oscillators.some((oscillator) => oscillator.id === 'b');
			}
			if (preset) return oscillatorLabPreset(preset).some((oscillator) => oscillator.id === 'b');
			return mode === 'interference';
		})
	);
	let localViews = $state<LabWaveformView[]>(untrack(initialViews));
	let playing = $state(false);
	let analyser = $state<AnalyserNode | null>(null);

	let audioContext: AudioContext | null = null;
	let analyserNode: AnalyserNode | null = null;
	const voices = new SvelteMap<string, Voice>();

	const activeViews = $derived(
		representations && representations.length > 0
			? normalizeRepresentationList(representations)
			: [representation]
	);
	const propViewsKey = $derived(
		views !== undefined ? `views:${views.join(',')}` : `reps:${activeViews.join(',')}`
	);
	let lastPropViewsKey = untrack(() =>
		views !== undefined ? `views:${views.join(',')}` : `reps:${activeViews.join(',')}`
	);
	$effect(() => {
		const key = propViewsKey;
		if (key === lastPropViewsKey) return;
		lastPropViewsKey = key;
		const next = initialViews();
		localViews = next;
	});

	const executableOscillators = $derived(
		labOscillators.filter((oscillator) => oscillator.id !== 'b' || bEnabled)
	);
	const auditPlan = $derived(planAudibleOscillators(executableOscillators));
	const beatInfo = $derived.by(() => {
		let best: { delta: number; a: OscillatorConfig; b: OscillatorConfig } | null = null;
		for (let i = 0; i < executableOscillators.length; i += 1) {
			for (let j = i + 1; j < executableOscillators.length; j += 1) {
				const a = executableOscillators[i];
				const b = executableOscillators[j];
				if (!a || !b) continue;
				const delta = beatFrequency(a.frequency, b.frequency);
				if (delta > 0 && (!best || delta < best.delta)) best = { delta, a, b };
			}
		}
		return best;
	});
	const hint = $derived(
		mode === 'interference' || preset === 'interference'
			? m.sound_lab_interference_hint()
			: mode === 'harmonics' || preset === 'harmonics'
				? m.sound_lab_harmonics_hint()
				: mode === 'noise' || mode === 'waveform'
					? m.sound_lab_waveform_hint()
					: m.sound_lab_hint()
	);

	function ensureGraph(): AudioContext | null {
		const context = getSharedAudioContext();
		if (!context) return null;
		audioContext = context;
		if (!analyserNode) {
			analyserNode = context.createAnalyser();
			analyserNode.fftSize = 2048;
			analyserNode.smoothingTimeConstant = 0.8;
			analyserNode.connect(context.destination);
			analyser = analyserNode;
		}
		return context;
	}

	function createNoiseBuffer(context: AudioContext): AudioBuffer {
		const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
		const data = buffer.getChannelData(0);
		for (let index = 0; index < data.length; index += 1) {
			data[index] = Math.random() * 2 - 1;
		}
		return buffer;
	}

	function stopVoice(id: string) {
		const voice = voices.get(id);
		if (!voice) return;
		try {
			voice.oscillator?.stop();
			voice.oscillator?.disconnect();
			voice.noise?.stop();
			voice.noise?.disconnect();
			voice.gain.disconnect();
		} catch {
			// already stopped
		}
		voices.delete(id);
	}

	function stopVoices() {
		for (const id of [...voices.keys()]) stopVoice(id);
		playing = false;
	}

	function createVoice(context: AudioContext, oscillator: OscillatorConfig): Voice {
		const gain = context.createGain();
		gain.gain.value = Math.max(0.0001, oscillator.amplitude * 0.18);
		gain.connect(analyserNode ?? context.destination);
		const kind = `${oscillator.waveform}:${oscillator.frequency}`;
		if (oscillator.waveform === 'noise') {
			const source = context.createBufferSource();
			source.buffer = createNoiseBuffer(context);
			source.loop = true;
			source.connect(gain);
			source.start();
			return { noise: source, gain, kind };
		}
		const node = context.createOscillator();
		node.type = oscillator.waveform;
		node.frequency.value = oscillator.frequency;
		node.connect(gain);
		node.start();
		return { oscillator: node, gain, kind };
	}

	function syncVoices() {
		if (!playing || !audioContext) return;
		const context = audioContext;
		const desired = new Map(auditPlan.playable.map((oscillator) => [oscillator.id, oscillator]));
		for (const id of [...voices.keys()]) {
			if (!desired.has(id)) stopVoice(id);
		}
		for (const oscillator of desired.values()) {
			const existing = voices.get(oscillator.id);
			const kind = `${oscillator.waveform}:${oscillator.frequency}`;
			if (!existing || existing.kind !== kind) {
				stopVoice(oscillator.id);
				voices.set(oscillator.id, createVoice(context, oscillator));
				continue;
			}
			const now = context.currentTime;
			if (existing.oscillator) {
				existing.oscillator.frequency.setTargetAtTime(oscillator.frequency, now, 0.02);
			}
			existing.gain.gain.setTargetAtTime(Math.max(0.0001, oscillator.amplitude * 0.18), now, 0.02);
		}
	}

	function start() {
		const context = ensureGraph();
		if (!context) return;
		if (context.state === 'suspended') void context.resume();
		stopVoices();
		playing = true;
		syncVoices();
	}

	function toggle() {
		if (playing) stopVoices();
		else start();
	}

	function updateOscillator(id: string, patch: Partial<OscillatorConfig>) {
		labOscillators = labOscillators.map((oscillator) =>
			oscillator.id === id ? createOscillatorConfig({ ...oscillator, ...patch, id }) : oscillator
		);
		queueMicrotask(syncVoices);
	}

	function setBEnabled(enabled: boolean) {
		bEnabled = enabled;
		queueMicrotask(syncVoices);
	}

	function addOscillator() {
		if (labOscillators.length >= MAX_OSCILLATORS) return;
		const used = new Set(labOscillators.map((oscillator) => oscillator.id));
		const candidates = ['b', 'c', 'd', 'e', 'f', 'g', 'h'];
		const nextId = candidates.find((id) => !used.has(id)) ?? `osc-${Date.now()}`;
		labOscillators = [
			...labOscillators,
			createOscillatorConfig({
				id: nextId,
				frequency: 440,
				amplitude: 0.35,
				waveform: 'sine',
				phase: 0
			})
		];
		if (nextId === 'b') bEnabled = true;
		queueMicrotask(syncVoices);
	}

	function removeOscillator(id: string) {
		if (labOscillators.length <= 1) return;
		labOscillators = labOscillators.filter((oscillator) => oscillator.id !== id);
		if (id === 'b') bEnabled = false;
		if (!bEnabled && labOscillators.length === 1 && labOscillators[0]?.id === 'b') {
			bEnabled = true;
		}
		stopVoice(id);
		queueMicrotask(syncVoices);
	}

	function applyPreset(presetId: LabPresetId) {
		const next = oscillatorLabPreset(presetId);
		labOscillators = next;
		bEnabled = next.some((oscillator) => oscillator.id === 'b');
		if (presetId === 'interference') {
			localViews = Array.from(new Set([...localViews, 'waveform', 'spectrum']));
		}
		if (presetId === 'harmonics' || presetId === 'noise') {
			localViews = Array.from(new Set([...localViews, 'spectrum']));
		}
		queueMicrotask(syncVoices);
	}

	function toggleView(view: LabWaveformView) {
		localViews = localViews.includes(view)
			? localViews.filter((item) => item !== view)
			: [...localViews, view];
	}

	function oscillatorLabel(oscillator: OscillatorConfig, index: number): string {
		if (oscillator.id === 'a') return m.sound_lab_oscillator_a();
		if (oscillator.id === 'b') return m.sound_lab_oscillator_b();
		return m.sound_lab_oscillator_n({ number: index + 1 });
	}

	function degreesToRadians(degrees: number): number {
		return (degrees * Math.PI) / 180;
	}

	function radiansToDegrees(radians: number): number {
		return Math.round(((radians * 180) / Math.PI) % 360);
	}

	onMount(() => {
		return () => {
			stopVoices();
			analyser = null;
			analyserNode?.disconnect();
			analyserNode = null;
		};
	});
</script>

<div
	class={['flex flex-col gap-4 rounded-lg border bg-secondary/20 p-4', className]}
	data-testid="sound-lab"
	data-oscillator-count={executableOscillators.length}
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-col gap-1">
			<h3 class="text-base font-semibold">{m.sound_lab_title()}</h3>
			<p class="max-w-2xl text-xs text-muted-foreground">{hint}</p>
		</div>
		<button
			type="button"
			class="rounded-md border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
			data-testid="sound-lab-toggle"
			onclick={toggle}
		>
			{playing ? m.sound_lab_stop() : m.sound_lab_play()}
		</button>
	</div>

	{#if editable}
		<div class="flex flex-wrap items-center gap-1.5" data-testid="sound-lab-presets">
			<span class="text-xs font-medium text-muted-foreground">{m.sound_lab_presets_label()}</span>
			{#each presetChoices as choice (choice.id)}
				<button
					type="button"
					class="rounded-full border bg-card px-2.5 py-1 text-xs font-medium transition-colors hover:bg-accent"
					data-testid={`sound-lab-preset-${choice.id}`}
					onclick={() => applyPreset(choice.id)}
				>
					{choice.label()}
				</button>
			{/each}
		</div>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2">
		{#each labOscillators as oscillator, index (oscillator.id)}
			<div
				class="flex flex-col gap-3 rounded-lg border bg-card p-3"
				data-testid={`sound-lab-oscillator-${oscillator.id}`}
				data-audible={isAudibleFrequency(oscillator.frequency) ? 'true' : 'false'}
			>
				<div class="flex items-center justify-between gap-2">
					<h4 class="text-sm font-semibold">{oscillatorLabel(oscillator, index)}</h4>
					<div class="flex items-center gap-2">
						{#if oscillator.id === 'b'}
							<label class="flex items-center gap-1.5 text-xs font-medium">
								<input
									type="checkbox"
									checked={bEnabled}
									onchange={(event) => setBEnabled(event.currentTarget.checked)}
									data-testid="sound-lab-enable-b"
								/>
								{m.sound_lab_play()}
							</label>
						{/if}
						{#if editable && labOscillators.length > 1}
							<button
								type="button"
								class="rounded border bg-card px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
								data-testid={`sound-lab-remove-${oscillator.id}`}
								aria-label={m.sound_lab_remove_oscillator()}
								onclick={() => removeOscillator(oscillator.id)}
							>
								×
							</button>
						{/if}
					</div>
				</div>
				{#if !isAudibleFrequency(oscillator.frequency)}
					<p
						class="text-[11px] font-medium text-amber-700 dark:text-amber-400"
						data-testid={`sound-lab-silenced-${oscillator.id}`}
					>
						{m.sound_lab_not_synthesized()}
					</p>
				{/if}
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.sound_lab_frequency()}
						<span class="text-foreground tabular-nums">{Math.round(oscillator.frequency)} Hz</span>
					</span>
					<input
						type="range"
						min="20"
						max="20000"
						step="1"
						value={oscillator.frequency}
						oninput={(event) =>
							updateOscillator(oscillator.id, {
								frequency: Number(event.currentTarget.value)
							})}
						class="h-2 w-full cursor-default accent-primary"
						data-testid={`sound-lab-freq-${oscillator.id}`}
					/>
				</label>
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					{m.sound_lab_waveform()}
					<select
						class="h-9 rounded-md border bg-card px-2 text-sm text-foreground"
						value={oscillator.waveform}
						onchange={(event) =>
							updateOscillator(oscillator.id, {
								waveform: event.currentTarget.value as AcousticWaveform
							})}
						data-testid={`sound-lab-waveform-${oscillator.id}`}
					>
						{#each waveforms as waveform (waveform.value)}
							<option value={waveform.value}>{waveform.label()}</option>
						{/each}
					</select>
				</label>
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.sound_lab_amplitude()}
						<span class="text-foreground tabular-nums">
							{Math.round(oscillator.amplitude * 100)}%
						</span>
					</span>
					<input
						type="range"
						min="0"
						max="1"
						step="0.01"
						value={oscillator.amplitude}
						oninput={(event) =>
							updateOscillator(oscillator.id, {
								amplitude: Number(event.currentTarget.value)
							})}
						class="h-2 w-full cursor-default accent-primary"
						data-testid={`sound-lab-amplitude-${oscillator.id}`}
					/>
				</label>
				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.sound_lab_phase()}
						<span class="text-foreground tabular-nums">
							{radiansToDegrees(oscillator.phase)}°
						</span>
					</span>
					<input
						type="range"
						min="0"
						max="360"
						step="5"
						value={radiansToDegrees(oscillator.phase)}
						oninput={(event) =>
							updateOscillator(oscillator.id, {
								phase: degreesToRadians(Number(event.currentTarget.value))
							})}
						class="h-2 w-full cursor-default accent-primary"
						data-testid={`sound-lab-phase-${oscillator.id}`}
					/>
				</label>
			</div>
		{/each}
	</div>

	{#if editable}
		<div class="flex flex-wrap items-center justify-between gap-2">
			<button
				type="button"
				class="rounded-md border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50"
				disabled={labOscillators.length >= MAX_OSCILLATORS}
				data-testid="sound-lab-add-oscillator"
				onclick={addOscillator}
			>
				{m.sound_lab_add_oscillator()}
			</button>
			{#if auditPlan.silenced.length > 0}
				<span
					class="text-xs font-medium text-amber-700 dark:text-amber-400"
					data-testid="sound-lab-silenced-count"
				>
					{m.sound_lab_silenced_count({ count: auditPlan.silenced.length })}
				</span>
			{/if}
		</div>
	{/if}

	{#if beatInfo && beatInfo.delta <= 80}
		<p class="text-xs font-medium text-foreground" data-testid="sound-lab-beat-frequency">
			{m.sound_lab_beat_readout({ delta: Math.round(beatInfo.delta * 100) / 100 })}
		</p>
	{/if}

	{#if allowViewToggles}
		<div class="flex flex-wrap items-center gap-1.5" data-testid="sound-lab-view-toggles">
			<span class="text-xs font-medium text-muted-foreground">{m.sound_lab_views_label()}</span>
			{#each viewChoices as choice (choice.id)}
				<button
					type="button"
					class={[
						'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
						localViews.includes(choice.id)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
					]}
					aria-pressed={localViews.includes(choice.id)}
					data-testid={`sound-lab-view-${choice.id}`}
					onclick={() => toggleView(choice.id)}
				>
					{choice.label()}
				</button>
			{/each}
		</div>
	{/if}

	{#if localViews.length > 0}
		<div data-testid="sound-lab-views" data-views={localViews.join(',')}>
			<SoundScope {analyser} active={playing} views={localViews} />
		</div>
	{/if}
</div>
