<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import SoundScope from '#lib/components/SoundScope.svelte';
	import { getSharedAudioContext, type OscillatorWaveform } from '#lib/audio/note-player.ts';
	import { normalizeRepresentationList, type Representation } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		mode = 'interference',
		frequencyA = 440,
		frequencyB = 444,
		representation = 'waveform',
		representations = undefined,
		class: className = ''
	}: {
		mode?: 'timbre' | 'harmonics' | 'interference';
		frequencyA?: number;
		frequencyB?: number;
		representation?: Representation;
		representations?: readonly Representation[];
		class?: string;
	} = $props();

	const waveforms: Array<{ value: OscillatorWaveform; label: () => string }> = [
		{ value: 'sine', label: m.sound_lab_waveform_sine },
		{ value: 'square', label: m.sound_lab_waveform_square },
		{ value: 'sawtooth', label: m.sound_lab_waveform_sawtooth },
		{ value: 'triangle', label: m.sound_lab_waveform_triangle }
	];

	let freqA = $state(untrack(() => frequencyA));
	let freqB = $state(untrack(() => frequencyB));
	let waveformA = $state<OscillatorWaveform>(
		untrack(() => (mode === 'harmonics' ? 'sawtooth' : 'sine'))
	);
	let waveformB = $state<OscillatorWaveform>('sine');
	let amplitudeA = $state(0.5);
	let amplitudeB = $state(untrack(() => (mode === 'interference' ? 0.5 : 0)));
	let bEnabled = $state(untrack(() => mode === 'interference'));
	let playing = $state(false);
	let analyser = $state<AnalyserNode | null>(null);

	let audioContext: AudioContext | null = null;
	let analyserNode: AnalyserNode | null = null;
	let oscA: OscillatorNode | null = null;
	let oscB: OscillatorNode | null = null;
	let gainA: GainNode | null = null;
	let gainB: GainNode | null = null;

	const activeViews = $derived(
		representations && representations.length > 0
			? normalizeRepresentationList(representations)
			: [representation]
	);
	const view = $derived<'waveform' | 'spectrum' | 'both' | 'none'>(
		activeViews.includes('waveform') && activeViews.includes('spectrum')
			? 'both'
			: activeViews.includes('spectrum')
				? 'spectrum'
				: activeViews.includes('waveform')
					? 'waveform'
					: 'none'
	);
	const hint = $derived(
		mode === 'interference'
			? m.sound_lab_interference_hint()
			: mode === 'harmonics'
				? m.sound_lab_harmonics_hint()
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

	function createVoice(
		context: AudioContext,
		frequency: number,
		waveform: OscillatorWaveform,
		amplitude: number
	): { oscillator: OscillatorNode; gain: GainNode } {
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		oscillator.type = waveform;
		oscillator.frequency.value = frequency;
		gain.gain.value = Math.max(0.0001, amplitude * 0.3);
		oscillator.connect(gain);
		if (analyserNode) gain.connect(analyserNode);
		oscillator.start();
		return { oscillator, gain };
	}

	function stopVoices() {
		for (const oscillator of [oscA, oscB]) {
			if (!oscillator) continue;
			try {
				oscillator.stop();
				oscillator.disconnect();
			} catch {
				// already stopped
			}
		}
		oscA = null;
		oscB = null;
		try {
			gainA?.disconnect();
			gainB?.disconnect();
		} catch {
			// already disconnected
		}
		gainA = null;
		gainB = null;
		playing = false;
	}

	function start() {
		const context = ensureGraph();
		if (!context) return;
		if (context.state === 'suspended') void context.resume();
		stopVoices();
		const a = createVoice(context, freqA, waveformA, amplitudeA);
		oscA = a.oscillator;
		gainA = a.gain;
		if (bEnabled) {
			const b = createVoice(context, freqB, waveformB, amplitudeB);
			oscB = b.oscillator;
			gainB = b.gain;
		}
		playing = true;
	}

	function updateVoices() {
		if (!playing || !audioContext) return;
		const now = audioContext.currentTime;
		if (oscA) {
			oscA.type = waveformA;
			oscA.frequency.setTargetAtTime(freqA, now, 0.02);
		}
		if (gainA) gainA.gain.setTargetAtTime(Math.max(0.0001, amplitudeA * 0.3), now, 0.02);
		if (bEnabled && !oscB && analyserNode) {
			const b = createVoice(audioContext, freqB, waveformB, amplitudeB);
			oscB = b.oscillator;
			gainB = b.gain;
		} else if (!bEnabled && oscB) {
			try {
				oscB.stop();
				oscB.disconnect();
				gainB?.disconnect();
			} catch {
				// already stopped
			}
			oscB = null;
			gainB = null;
		}
		if (oscB) {
			oscB.type = waveformB;
			oscB.frequency.setTargetAtTime(freqB, now, 0.02);
		}
		if (gainB) gainB.gain.setTargetAtTime(Math.max(0.0001, amplitudeB * 0.3), now, 0.02);
	}

	function toggle() {
		if (playing) stopVoices();
		else start();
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

	<div class="grid gap-4 sm:grid-cols-2">
		<div class="flex flex-col gap-3 rounded-lg border bg-card p-3">
			<h4 class="text-sm font-semibold">{m.sound_lab_oscillator_a()}</h4>
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				{m.sound_lab_frequency()}: <span class="text-foreground tabular-nums">{freqA} Hz</span>
				<input
					type="range"
					min="80"
					max="1200"
					step="1"
					bind:value={freqA}
					oninput={updateVoices}
					class="h-2 w-full cursor-default accent-primary"
					data-testid="sound-lab-freq-a"
				/>
			</label>
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				{m.sound_lab_waveform()}
				<select
					class="h-9 rounded-md border bg-card px-2 text-sm text-foreground"
					bind:value={waveformA}
					onchange={updateVoices}
					data-testid="sound-lab-waveform-a"
				>
					{#each waveforms as waveform (waveform.value)}
						<option value={waveform.value}>{waveform.label()}</option>
					{/each}
				</select>
			</label>
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				{m.sound_lab_amplitude()}:
				<span class="text-foreground tabular-nums">{Math.round(amplitudeA * 100)}%</span>
				<input
					type="range"
					min="0.05"
					max="1"
					step="0.05"
					bind:value={amplitudeA}
					oninput={updateVoices}
					class="h-2 w-full cursor-default accent-primary"
					data-testid="sound-lab-amplitude-a"
				/>
			</label>
		</div>

		<div class="flex flex-col gap-3 rounded-lg border bg-card p-3">
			<div class="flex items-center justify-between gap-2">
				<h4 class="text-sm font-semibold">{m.sound_lab_oscillator_b()}</h4>
				<label class="flex items-center gap-1.5 text-xs font-medium">
					<input
						type="checkbox"
						bind:checked={bEnabled}
						onchange={updateVoices}
						data-testid="sound-lab-enable-b"
					/>
					{m.sound_lab_play()}
				</label>
			</div>
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				{m.sound_lab_frequency()}: <span class="text-foreground tabular-nums">{freqB} Hz</span>
				<input
					type="range"
					min="80"
					max="1200"
					step="1"
					bind:value={freqB}
					disabled={!bEnabled}
					oninput={updateVoices}
					class="h-2 w-full cursor-default accent-primary disabled:opacity-40"
					data-testid="sound-lab-freq-b"
				/>
			</label>
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				{m.sound_lab_waveform()}
				<select
					class="h-9 rounded-md border bg-card px-2 text-sm text-foreground disabled:opacity-40"
					bind:value={waveformB}
					disabled={!bEnabled}
					onchange={updateVoices}
					data-testid="sound-lab-waveform-b"
				>
					{#each waveforms as waveform (waveform.value)}
						<option value={waveform.value}>{waveform.label()}</option>
					{/each}
				</select>
			</label>
			<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
				{m.sound_lab_amplitude()}:
				<span class="text-foreground tabular-nums">{Math.round(amplitudeB * 100)}%</span>
				<input
					type="range"
					min="0.05"
					max="1"
					step="0.05"
					bind:value={amplitudeB}
					disabled={!bEnabled}
					oninput={updateVoices}
					class="h-2 w-full cursor-default accent-primary disabled:opacity-40"
					data-testid="sound-lab-amplitude-b"
				/>
			</label>
		</div>
	</div>

	{#if view !== 'none'}
		<div data-testid="sound-lab-views" data-views={view}>
			<SoundScope {analyser} active={playing} {view} />
		</div>
	{/if}
</div>
