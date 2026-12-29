<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import EnvelopeCurve from '#lib/components/EnvelopeCurve.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import {
		DEFAULT_ENVELOPE,
		ENVELOPE_HOLD_SECONDS,
		ENVELOPE_LOOP_PAUSE_MS,
		ENVELOPE_PRESETS,
		createEnvelope,
		envelopeDuration,
		envelopePreset,
		type Envelope,
		type EnvelopePresetId
	} from '#lib/domain/index.ts';
	import { messageTextWith } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		attack = undefined,
		decay = undefined,
		sustain = undefined,
		release = undefined,
		preset = undefined,
		frequency = 330,
		showControls = true,
		allowPresets = true,
		loop = false,
		class: className = ''
	}: {
		attack?: number;
		decay?: number;
		sustain?: number;
		release?: number;
		preset?: EnvelopePresetId;
		frequency?: number;
		showControls?: boolean;
		allowPresets?: boolean;
		loop?: boolean;
		class?: string;
	} = $props();

	const audio = getAudioPort();
	const clock = getClockPort();

	function initialEnvelope(): Envelope {
		const base = preset ? envelopePreset(preset) : { ...DEFAULT_ENVELOPE };
		return createEnvelope({
			attack: attack ?? base.attack,
			decay: decay ?? base.decay,
			sustain: sustain ?? base.sustain,
			release: release ?? base.release
		});
	}

	let env = $state<Envelope>(untrack(initialEnvelope));
	let playing = $state(false);
	let loopEnabled = $state(untrack(() => loop));
	let progress = $state<number | null>(null);
	let cycleCount = $state(0);

	let rafId = 0;
	let pauseTimer = 0;
	let cycleToken = 0;
	let stopVoice: (() => void) | null = null;

	function formatSeconds(value: number): string {
		return m.envelope_seconds({ value: value.toFixed(2) });
	}

	function formatPercent(value: number): string {
		return m.envelope_percent({ value: Math.round(value * 100) });
	}

	function presetLabel(id: EnvelopePresetId): string {
		const preset = ENVELOPE_PRESETS.find((item) => item.id === id);
		return messageTextWith(preset?.labelKey) ?? id;
	}

	function updateParam(key: keyof Envelope, value: number) {
		if (!Number.isFinite(value)) return;
		env = createEnvelope({ ...env, [key]: value });
	}

	function applyPreset(id: EnvelopePresetId) {
		env = envelopePreset(id);
		if (playing) stopPlayback();
	}

	function cancelVoice() {
		if (!stopVoice) return;
		stopVoice();
		stopVoice = null;
	}

	function clearTimers() {
		if (rafId) {
			clock.cancelAnimationFrame(rafId);
			rafId = 0;
		}
		if (pauseTimer) {
			clock.clearTimeout(pauseTimer);
			pauseTimer = 0;
		}
		cycleToken += 1;
	}

	function stopPlayback() {
		clearTimers();
		cancelVoice();
		playing = false;
		progress = null;
	}

	function startEnvelopeAudio(snapshot: Envelope, frequencyHz: number): (() => void) | null {
		const context = audio.getAudioContext();
		if (!context) return null;
		try {
			if (context.state === 'suspended') void context.resume();
			// Clamp to short positive ramps so a zero decay or release never schedules a
			// zero-length ramp or throws in WebAudio.
			const attackSeconds = Math.max(0.005, Math.max(0, snapshot.attack));
			const decaySeconds = Math.max(0.005, Math.max(0, snapshot.decay));
			const releaseSeconds = Math.max(0.02, Math.max(0, snapshot.release));
			const sustainLevel = Math.min(1, Math.max(0, snapshot.sustain));
			const start = context.currentTime + 0.02;
			const peak = 0.2;
			const sustainGain = Math.max(0.0001, peak * sustainLevel);
			const oscillator = context.createOscillator();
			const gain = context.createGain();
			oscillator.type = 'triangle';
			oscillator.frequency.value = Math.min(20000, Math.max(20, frequencyHz));
			gain.gain.setValueAtTime(0.0001, start);
			gain.gain.linearRampToValueAtTime(peak, start + attackSeconds);
			gain.gain.linearRampToValueAtTime(sustainGain, start + attackSeconds + decaySeconds);
			const releaseStart = start + attackSeconds + decaySeconds + ENVELOPE_HOLD_SECONDS;
			gain.gain.setValueAtTime(sustainGain, releaseStart);
			gain.gain.linearRampToValueAtTime(0.0001, releaseStart + releaseSeconds);
			oscillator.connect(gain);
			gain.connect(context.destination);
			oscillator.start(start);
			oscillator.stop(releaseStart + releaseSeconds + 0.05);
			let stopped = false;
			const cleanup = () => {
				if (stopped) return;
				stopped = true;
				try {
					oscillator.disconnect();
					gain.disconnect();
				} catch {
					// Audio is best effort: the nodes may already be gone.
				}
			};
			oscillator.onended = cleanup;
			return () => {
				try {
					oscillator.stop();
				} catch {
					// Already stopped.
				}
				cleanup();
			};
		} catch {
			return null;
		}
	}

	function beginCycle() {
		if (!playing) return;
		cycleToken += 1;
		const token = cycleToken;
		const snapshot = { ...env };
		const duration = Math.max(0.05, envelopeDuration(snapshot));
		progress = 0;
		cycleCount += 1;
		const startedAt = clock.now();
		cancelVoice();
		stopVoice = startEnvelopeAudio(snapshot, frequency);
		const tick = (now: number) => {
			if (!playing || token !== cycleToken) return;
			const elapsed = (now - startedAt) / 1000;
			const next = Math.min(1, elapsed / duration);
			progress = next;
			if (next < 1) {
				rafId = clock.requestAnimationFrame(tick);
				return;
			}
			rafId = 0;
			progress = null;
			cancelVoice();
			if (loopEnabled) {
				pauseTimer = clock.setTimeout(() => {
					pauseTimer = 0;
					if (playing && loopEnabled) beginCycle();
					else if (playing) playing = false;
				}, ENVELOPE_LOOP_PAUSE_MS);
			} else {
				playing = false;
			}
		};
		rafId = clock.requestAnimationFrame(tick);
	}

	function startPlayback() {
		if (playing) return;
		playing = true;
		beginCycle();
	}

	function togglePlay() {
		if (playing) stopPlayback();
		else startPlayback();
	}

	function setLoop(next: boolean) {
		loopEnabled = next;
		if (!next && pauseTimer) {
			clock.clearTimeout(pauseTimer);
			pauseTimer = 0;
			playing = false;
		}
	}

	onMount(() => {
		return () => {
			stopPlayback();
		};
	});
</script>

<div
	class={['flex flex-col gap-4 rounded-lg border bg-secondary/20 p-4', className]}
	data-testid="envelope-explorer"
	data-playing={playing ? 'true' : 'false'}
	data-loop={loopEnabled ? 'true' : 'false'}
	data-cycles={cycleCount}
	data-decay={env.decay}
>
	<div class="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
		<div class="flex flex-col gap-3">
			{#if showControls}
				{#if allowPresets}
					<div class="flex flex-wrap items-center gap-1.5" data-testid="envelope-presets">
						<span class="text-xs font-medium text-muted-foreground">
							{m.envelope_presets_label()}
						</span>
						{#each ENVELOPE_PRESETS as item (item.id)}
							<Button
								variant="outline"
								size="sm"
								class="h-auto rounded-full px-2.5 py-1 text-xs font-medium"
								data-testid={`envelope-preset-${item.id}`}
								onclick={() => applyPreset(item.id)}
							>
								{presetLabel(item.id)}
							</Button>
						{/each}
					</div>
				{/if}

				<p
					class="text-xs leading-snug text-muted-foreground"
					data-testid="envelope-axis-explanation"
				>
					{m.envelope_axis_explanation()}
				</p>

				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.envelope_attack()}
						<span class="text-foreground tabular-nums" data-testid="envelope-attack-value">
							{formatSeconds(env.attack)}
						</span>
					</span>
					<Slider
						min="0"
						max="2"
						step="0.01"
						value={env.attack}
						oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
							updateParam('attack', Number(event.currentTarget.value))}
						class="h-2 w-full cursor-default accent-primary"
						data-testid="envelope-attack"
						aria-label={m.envelope_attack()}
					/>
				</label>

				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.envelope_decay()}
						<span class="text-foreground tabular-nums" data-testid="envelope-decay-value">
							{formatSeconds(env.decay)}
						</span>
					</span>
					<Slider
						min="0"
						max="2"
						step="0.01"
						value={env.decay}
						oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
							updateParam('decay', Number(event.currentTarget.value))}
						class="h-2 w-full cursor-default accent-primary"
						data-testid="envelope-decay"
						aria-label={m.envelope_decay()}
					/>
				</label>

				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.envelope_sustain()}
						<span class="text-foreground tabular-nums" data-testid="envelope-sustain-value">
							{formatPercent(env.sustain)}
						</span>
					</span>
					<Slider
						min="0"
						max="1"
						step="0.01"
						value={env.sustain}
						oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
							updateParam('sustain', Number(event.currentTarget.value))}
						class="h-2 w-full cursor-default accent-primary"
						data-testid="envelope-sustain"
						aria-label={m.envelope_sustain()}
					/>
				</label>

				<label class="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
					<span class="flex items-center justify-between gap-2">
						{m.envelope_release()}
						<span class="text-foreground tabular-nums" data-testid="envelope-release-value">
							{formatSeconds(env.release)}
						</span>
					</span>
					<Slider
						min="0"
						max="3"
						step="0.01"
						value={env.release}
						oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
							updateParam('release', Number(event.currentTarget.value))}
						class="h-2 w-full cursor-default accent-primary"
						data-testid="envelope-release"
						aria-label={m.envelope_release()}
					/>
				</label>
			{/if}

			<div class="flex flex-wrap items-center gap-2">
				<Button size="sm" onclick={togglePlay} data-testid="envelope-play">
					{playing ? m.envelope_stop() : m.envelope_play()}
				</Button>
				<label class="flex items-center gap-2 text-xs font-medium text-muted-foreground">
					<Switch
						checked={loopEnabled}
						onCheckedChange={(value: boolean) => setLoop(value)}
						data-testid="envelope-loop"
						aria-label={m.envelope_loop()}
					/>
					{m.envelope_loop()}
				</label>
			</div>
			<p class="text-[11px] text-muted-foreground">
				{m.envelope_loop_note({
					hold: ENVELOPE_HOLD_SECONDS,
					pause: ENVELOPE_LOOP_PAUSE_MS / 1000
				})}
			</p>
			<p class="text-[11px] text-muted-foreground">{m.envelope_audio_note()}</p>
		</div>

		<div class="flex flex-col gap-2">
			<div class="rounded-lg border bg-secondary/20 p-2">
				<EnvelopeCurve {env} {progress} />
			</div>
		</div>
	</div>
</div>
