import type { AudioPort, ClockPort, TimedNotesPlayback } from '#lib/audio/ports.ts';
import type { PianoRollEvent } from './representations/piano-layout.ts';

export type PianoRollPlaybackOptions = {
	getEvents: () => readonly PianoRollEvent[];
	getTimeline: () => {
		total: number;
		beatsPerUnit?: number;
		beatsPerBar?: number;
	};
	tempoBpm: number;
	metronome?: boolean;
};

/** Operates playback of note events for a piano roll without owning the representation. */
export class PianoRollPlayback {
	playing = $state(false);
	playhead = $state<number | null>(null);
	private handle: TimedNotesPlayback | null = null;
	private raf: number | null = null;

	constructor(
		private readonly audio: AudioPort,
		private readonly clock: ClockPort,
		private readonly options: PianoRollPlaybackOptions
	) {}

	private finish(): void {
		if (this.raf !== null) {
			this.clock.cancelAnimationFrame(this.raf);
			this.raf = null;
		}
		this.handle = null;
		this.playing = false;
		this.playhead = null;
	}

	stop(): void {
		const handle = this.handle;
		this.handle = null;
		if (this.raf !== null) {
			this.clock.cancelAnimationFrame(this.raf);
			this.raf = null;
		}
		handle?.stop();
		this.playing = false;
		this.playhead = null;
	}

	toggle(): void {
		if (this.playing) {
			this.stop();
			return;
		}
		const timeline = this.options.getTimeline();
		const beatsPerUnit = timeline.beatsPerUnit ?? 1;
		const beatsPerBar = timeline.beatsPerBar ?? 4;
		const total = timeline.total > 0 ? timeline.total : 1;
		const eventsForPlayback = [...this.options.getEvents()]
			.filter((event) => event.id !== '__draft__')
			.map((event) => ({
				pitch: { frequencyHz: event.note.frequencyHz, midi: event.note.midi },
				startBeats: event.start * beatsPerUnit,
				durationBeats: Math.max(0.25, event.duration) * beatsPerUnit
			}))
			.sort((left, right) => left.startBeats - right.startBeats);
		const handle = this.audio.playTimedNotes(eventsForPlayback, {
			tempoBpm: this.options.tempoBpm,
			beats: total * beatsPerUnit,
			beatsPerBar,
			metronome: this.options.metronome === true
		});
		if (!handle.played) return;
		this.handle = handle;
		this.playing = true;
		this.playhead = 0;
		const startedAt = this.clock.now();
		const durationSeconds = Math.max(handle.durationSeconds, 0.001);
		const tick = (now: number) => {
			if (this.handle !== handle) return;
			const ratio = Math.min(1, Math.max(0, (now - startedAt) / 1000 / durationSeconds));
			this.playhead = ratio * total;
			if (ratio < 1) {
				this.raf = this.clock.requestAnimationFrame(tick);
			} else {
				this.stop();
			}
		};
		this.raf = this.clock.requestAnimationFrame(tick);
		void handle.completed.then(() => {
			if (this.handle === handle) this.finish();
		});
	}

	destroy(): void {
		this.stop();
	}
}
