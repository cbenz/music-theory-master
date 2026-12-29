import type { AudioPort, ClockPort } from '#lib/audio/ports.ts';
import type { RhythmTimbreId, RhythmValueSpec } from '#lib/domain/index.ts';

/** Shared metronome, timer and replay wiring for rhythm dictation prompts. */
export class RhythmPromptPlayback {
	metronome = $state(true);
	private timers: number[] = [];

	constructor(
		private readonly audio: AudioPort,
		private readonly clock: ClockPort
	) {}

	clearTimers(): void {
		for (const timer of this.timers) this.clock.clearTimeout(timer);
		this.timers = [];
	}

	private scheduleMetronomeTimeouts(beats: number, tempoBpm: number): void {
		if (!this.metronome) return;
		const beatMs = 60000 / tempoBpm;
		const roundedBeats = Math.max(1, Math.round(beats));
		for (let beat = 1; beat < roundedBeats; beat += 1) {
			this.timers.push(
				this.clock.setTimeout(() => this.audio.playMetronomeClick(false), beat * beatMs)
			);
		}
	}

	play(
		values: readonly RhythmValueSpec[],
		options: {
			tempoBpm: number;
			beats: number;
			timbre?: RhythmTimbreId;
			onConsumed?: () => void;
		}
	): void {
		if (values.length === 0) return;
		this.clearTimers();
		if (this.metronome) this.audio.playMetronomeClick(true);
		const playback = this.audio.playRhythmPattern(
			values,
			options.tempoBpm,
			options.timbre ? { timbre: options.timbre } : undefined
		);
		this.scheduleMetronomeTimeouts(options.beats, options.tempoBpm);
		if (!playback.played) {
			this.clearTimers();
			return;
		}
		void playback.completed.then(() => {
			this.clearTimers();
			options.onConsumed?.();
		});
	}

	toggleMetronome(): void {
		this.metronome = !this.metronome;
	}

	dispose(): void {
		this.clearTimers();
	}
}
