import { playTick, playTone } from './audio.ts';
import {
	BEATS,
	POLYRHYTHM,
	PRESETS,
	frequencyForSegment,
	segmentsFromPattern,
	type Pattern,
	type Segment
} from './rhythm.ts';

export type Hand = 'left' | 'right';

export type TapHit = {
	id: number;
	hand: Hand;
	position: number;
};

export class RhythmEngine {
	pattern = $state<Pattern>([...PRESETS.regular]);
	tempo = $state(96);
	playing = $state(false);
	phase = $state(0);
	layerTwo = $state(false);
	layerThree = $state(false);
	taps = $state<TapHit[]>([]);
	lastTap = $state('aucune frappe');

	segments = $derived(segmentsFromPattern(this.pattern));

	private raf: number | undefined;
	private lastFrame = 0;
	private tapId = 0;

	toggleSlot(index: number): void {
		const next = [...this.pattern];
		next[index] = !next[index];
		this.pattern = next;
	}

	setPattern(next: readonly boolean[]): void {
		this.pattern = [...next];
	}

	togglePlay(): void {
		if (this.playing) this.stop();
		else this.start();
	}

	start(): void {
		if (this.playing) return;
		this.playing = true;
		this.phase = 0;
		this.taps = [];
		this.lastFrame = performance.now();
		this.fireAt(0);
		this.raf = requestAnimationFrame(this.loop);
	}

	stop(): void {
		this.playing = false;
		if (this.raf !== undefined) {
			cancelAnimationFrame(this.raf);
			this.raf = undefined;
		}
		this.phase = 0;
	}

	dispose(): void {
		this.stop();
	}

	toggleLayer(layer: 'two' | 'three'): void {
		if (layer === 'two') this.layerTwo = !this.layerTwo;
		else this.layerThree = !this.layerThree;
	}

	tap(hand: Hand): void {
		const label = hand === 'left' ? 'main gauche' : 'main droite';
		if (this.playing) {
			const position = this.phase;
			this.taps = [...this.taps, { id: ++this.tapId, hand, position }];
			this.lastTap = `${label} à ${position.toFixed(2).replace('.', ',')} temps`;
		} else {
			this.lastTap = `${label} (hors lecture)`;
		}
		playTone(hand === 'left' ? 329.63 : 440, {
			duration: 0.16,
			volume: 0.12,
			waveform: hand === 'left' ? 'sine' : 'triangle'
		});
	}

	private loop = (now: number): void => {
		if (!this.playing) return;
		const deltaSeconds = Math.min((now - this.lastFrame) / 1000, 0.12);
		this.lastFrame = now;

		let nextPhase = this.phase + (deltaSeconds * this.tempo) / 60;
		if (nextPhase >= BEATS) {
			while (nextPhase >= BEATS) nextPhase -= BEATS;
			this.fireRange(this.phase, BEATS);
			this.taps = [];
			this.fireAt(0);
			this.fireRange(0, nextPhase);
		} else {
			this.fireRange(this.phase, nextPhase);
		}

		this.phase = nextPhase;
		this.raf = requestAnimationFrame(this.loop);
	};

	private fireRange(from: number, to: number): void {
		if (to <= from) return;

		for (let beat = 1; beat < BEATS; beat += 1) {
			if (beat > from && beat <= to) playTick(false);
		}
		for (const segment of this.segments) {
			if (segment.start > from && segment.start <= to) this.playSegment(segment);
		}
		if (this.layerTwo) {
			for (const hit of POLYRHYTHM.two) {
				if (hit > from && hit <= to) {
					playTone(392, { duration: 0.12, volume: 0.07, waveform: 'sine' });
				}
			}
		}
		if (this.layerThree) {
			for (const hit of POLYRHYTHM.three) {
				if (hit > from && hit <= to) {
					playTone(523.25, { duration: 0.12, volume: 0.07, waveform: 'sine' });
				}
			}
		}
	}

	private fireAt(position: number): void {
		playTick(position === 0);
		for (const segment of this.segments) {
			if (Math.abs(segment.start - position) < 0.0001) this.playSegment(segment);
		}
		if (this.layerTwo) {
			for (const hit of POLYRHYTHM.two) {
				if (Math.abs(hit - position) < 0.0001) {
					playTone(392, { duration: 0.12, volume: 0.07, waveform: 'sine' });
				}
			}
		}
		if (this.layerThree) {
			for (const hit of POLYRHYTHM.three) {
				if (Math.abs(hit - position) < 0.0001) {
					playTone(523.25, { duration: 0.12, volume: 0.07, waveform: 'sine' });
				}
			}
		}
	}

	private playSegment(segment: Segment): void {
		playTone(frequencyForSegment(segment), {
			duration: Math.min(0.9, 0.16 + segment.length * 0.14),
			volume: 0.1,
			waveform: 'triangle'
		});
	}
}
