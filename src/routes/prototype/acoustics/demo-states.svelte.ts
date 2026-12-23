import {
	createVoice,
	playAdsrEnvelope,
	playSeparateClicks,
	type VoiceHandle
} from './audio-engine.ts';
import {
	ENVELOPE_LOOP_PAUSE_MS,
	MAX_OSCILLATORS,
	MIN_OSCILLATORS,
	envelopeDuration,
	frequencyRegion,
	isAudible,
	type Envelope,
	type LabView,
	type Oscillator,
	type Waveform
} from './types.ts';

export class PropertiesState {
	frequency = $state(440);
	amplitude = $state(0.5);
	playing = $state(false);
	voice: VoiceHandle | null = null;

	get region() {
		return frequencyRegion(this.frequency);
	}

	get audible() {
		return isAudible(this.frequency);
	}

	setFrequency(next: number) {
		if (!Number.isFinite(next)) return;
		this.frequency = Math.min(30000, Math.max(10, next));
		this.syncVoice();
	}

	setAmplitude(next: number) {
		if (!Number.isFinite(next)) return;
		this.amplitude = Math.min(1, Math.max(0, next));
		this.syncVoice();
	}

	togglePlay() {
		if (this.playing) {
			this.stop();
			return;
		}
		if (!this.audible) return;
		this.playing = true;
		this.syncVoice();
	}

	syncVoice() {
		if (!this.playing) return;
		if (!this.audible) {
			this.stop();
			return;
		}
		if (this.voice) {
			this.voice.update(this.frequency, this.amplitude, 'sine');
		} else {
			this.voice = createVoice(this.frequency, this.amplitude, 'sine');
		}
	}

	stop() {
		this.voice?.stop();
		this.voice = null;
		this.playing = false;
	}

	playClicks() {
		playSeparateClicks();
	}

	dispose() {
		this.stop();
	}
}

export class EnvelopeState {
	env = $state<Envelope>({ attack: 0.08, decay: 0.2, sustain: 0.6, release: 0.4 });
	progress = $state<number | null>(null);
	playing = $state(false);
	loop = $state(false);
	rafId = 0;
	pauseTimer = 0;

	get duration() {
		return envelopeDuration(this.env);
	}

	setParam(key: keyof Envelope, value: number) {
		if (!Number.isFinite(value)) return;
		this.env[key] = value;
	}

	applyPreset(env: Envelope) {
		this.env = { ...env };
	}

	setLoop(next: boolean) {
		this.loop = next;
		if (!next) {
			this.clearPause();
			if (this.playing && this.progress === null) this.playing = false;
		}
	}

	play() {
		this.cancelAnimation();
		this.clearPause();
		const duration = playAdsrEnvelope({ ...this.env });
		this.playing = true;
		this.progress = 0;
		const startedAt = performance.now();
		const tick = (now: number) => {
			const elapsed = (now - startedAt) / 1000;
			const next = Math.min(1, elapsed / duration);
			this.progress = next;
			if (next < 1) {
				this.rafId = requestAnimationFrame(tick);
				return;
			}
			this.rafId = 0;
			this.progress = null;
			if (this.loop) {
				// Keep playing=true during the short silent gap, then restart the envelope.
				this.pauseTimer = window.setTimeout(() => {
					this.pauseTimer = 0;
					if (this.loop) this.play();
					else this.playing = false;
				}, ENVELOPE_LOOP_PAUSE_MS);
			} else {
				this.playing = false;
			}
		};
		this.rafId = requestAnimationFrame(tick);
	}

	clearPause() {
		if (this.pauseTimer) {
			window.clearTimeout(this.pauseTimer);
			this.pauseTimer = 0;
		}
	}

	cancelAnimation() {
		if (this.rafId) cancelAnimationFrame(this.rafId);
		this.rafId = 0;
	}

	stop() {
		this.cancelAnimation();
		this.clearPause();
		this.playing = false;
		this.progress = null;
	}

	dispose() {
		this.stop();
	}
}

export class LabState {
	oscillators = $state<Oscillator[]>([
		{ id: 1, frequency: 440, amplitude: 0.5, waveform: 'sine' },
		{ id: 2, frequency: 444, amplitude: 0.45, waveform: 'sine' }
	]);
	view = $state<LabView>('waveform');
	playing = $state(false);
	nextId = 3;
	voices: Record<number, VoiceHandle> = {};

	get canAdd() {
		return this.oscillators.length < MAX_OSCILLATORS;
	}

	get canRemove() {
		return this.oscillators.length > MIN_OSCILLATORS;
	}

	get closestPair() {
		let best: { delta: number; a: Oscillator; b: Oscillator } | null = null;
		for (let i = 0; i < this.oscillators.length; i += 1) {
			for (let j = i + 1; j < this.oscillators.length; j += 1) {
				const a = this.oscillators[i];
				const b = this.oscillators[j];
				if (!a || !b) continue;
				const delta = Math.abs(a.frequency - b.frequency);
				if (delta > 0.05 && delta <= 40 && (!best || delta < best.delta)) {
					best = { delta, a, b };
				}
			}
		}
		return best;
	}

	get beatDelta() {
		return this.closestPair?.delta ?? null;
	}

	get hasRichWaveform() {
		return this.oscillators.some((oscillator) => oscillator.waveform !== 'sine');
	}

	addOscillator() {
		if (!this.canAdd) return;
		const candidates = [220, 330, 660, 880];
		const used = this.oscillators.map((oscillator) => oscillator.frequency);
		const frequency = candidates.find((value) => !used.includes(value)) ?? 550;
		this.oscillators.push({
			id: this.nextId,
			frequency,
			amplitude: 0.35,
			waveform: 'sine'
		});
		this.nextId += 1;
		this.syncAudio();
	}

	removeOscillator(id: number) {
		if (!this.canRemove) return;
		const index = this.oscillators.findIndex((oscillator) => oscillator.id === id);
		if (index === -1) return;
		this.oscillators.splice(index, 1);
		this.syncAudio();
	}

	updateOscillator(id: number, patch: Partial<Omit<Oscillator, 'id'>>) {
		const oscillator = this.oscillators.find((item) => item.id === id);
		if (!oscillator) return;
		if (patch.frequency !== undefined) {
			if (!Number.isFinite(patch.frequency)) return;
			oscillator.frequency = Math.min(2000, Math.max(40, patch.frequency));
		}
		if (patch.amplitude !== undefined) {
			if (!Number.isFinite(patch.amplitude)) return;
			oscillator.amplitude = Math.min(1, Math.max(0, patch.amplitude));
		}
		if (patch.waveform !== undefined) oscillator.waveform = patch.waveform;
		this.syncAudio();
	}

	setWaveform(id: number, waveform: Waveform) {
		this.updateOscillator(id, { waveform });
	}

	useBeatDemo(delta = 4) {
		this.oscillators = [
			{ id: this.nextId, frequency: 440, amplitude: 0.5, waveform: 'sine' },
			{ id: this.nextId + 1, frequency: 440 + delta, amplitude: 0.45, waveform: 'sine' }
		];
		this.nextId += 2;
		this.syncAudio();
	}

	useHarmonicsDemo() {
		this.oscillators = [{ id: this.nextId, frequency: 220, amplitude: 0.6, waveform: 'sawtooth' }];
		this.nextId += 1;
		this.syncAudio();
	}

	setView(view: LabView) {
		this.view = view;
	}

	togglePlay() {
		if (this.playing) {
			this.playing = false;
			this.stopVoices();
		} else {
			this.playing = true;
			this.syncAudio();
		}
	}

	syncAudio() {
		if (!this.playing) return;
		const activeIds = this.oscillators.map((oscillator) => oscillator.id);
		for (const [key, voice] of Object.entries(this.voices)) {
			const id = Number(key);
			if (!activeIds.includes(id)) {
				voice.stop();
				delete this.voices[id];
			}
		}
		for (const oscillator of this.oscillators) {
			const existing = this.voices[oscillator.id];
			if (existing) {
				existing.update(oscillator.frequency, oscillator.amplitude, oscillator.waveform);
			} else {
				const voice = createVoice(
					oscillator.frequency,
					oscillator.amplitude,
					oscillator.waveform,
					0.12
				);
				if (voice) this.voices[oscillator.id] = voice;
			}
		}
	}

	stopVoices() {
		for (const voice of Object.values(this.voices)) voice.stop();
		this.voices = {};
	}

	dispose() {
		this.playing = false;
		this.stopVoices();
	}
}
