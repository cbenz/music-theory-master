import { playPercussion, playTick } from './audio.ts';
import {
	BEATS,
	POLYRHYTHM,
	quantizationDivisions,
	segmentsFromHits,
	snapToGrid,
	type QuantizationId,
	type TimbreId
} from './rhythm.ts';

export type Hand = 'left' | 'right';

export type TapHit = {
	id: number;
	hand: Hand;
	position: number;
};

export class RhythmEngine {
	baseHits = $state<number[]>([0, 1, 2, 3]);
	twoHits = $state<number[]>([...POLYRHYTHM.two]);
	threeHits = $state<number[]>([...POLYRHYTHM.three]);
	tempo = $state(96);
	playing = $state(false);
	phase = $state(0);
	layerTwo = $state(false);
	layerThree = $state(false);
	quantization = $state<QuantizationId>('eighth');
	baseTimbre = $state<TimbreId>('wood');
	twoTimbre = $state<TimbreId>('kick');
	threeTimbre = $state<TimbreId>('snare');
	taps = $state<TapHit[]>([]);
	lastTap = $state('aucune frappe');

	segments = $derived(segmentsFromHits(this.baseHits));
	divisions = $derived(quantizationDivisions(this.quantization));

	private raf: number | undefined;
	private lastFrame = 0;
	private tapId = 0;

	togglePlay(): void {
		if (this.playing) this.stop();
		else this.start();
	}

	start(): void {
		if (this.playing) return;
		this.playing = true;
		this.phase = 0;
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

	addHit(laneId: string, position: number): void {
		const hits = this.hitsFor(laneId);
		if (!hits) return;
		const snapped = snapToGrid(position, this.divisions);
		if (hits.some((hit) => Math.abs(hit - snapped) < 0.0001)) return;
		this.writeHits(
			laneId,
			[...hits, snapped].sort((a, b) => a - b)
		);
		playPercussion(this.timbreFor(laneId));
	}

	removeHit(laneId: string, position: number): void {
		const hits = this.hitsFor(laneId);
		if (!hits) return;
		this.writeHits(
			laneId,
			hits.filter((hit) => Math.abs(hit - position) > 0.0001)
		);
	}

	moveHit(laneId: string, from: number, to: number): number {
		const hits = this.hitsFor(laneId);
		if (!hits) return from;
		const snapped = snapToGrid(to, this.divisions);
		const occupied = hits.some(
			(hit) => Math.abs(hit - snapped) < 0.0001 && Math.abs(hit - from) > 0.0001
		);
		if (occupied || Math.abs(snapped - from) < 0.0001) return from;
		this.writeHits(
			laneId,
			hits.map((hit) => (Math.abs(hit - from) < 0.0001 ? snapped : hit)).sort((a, b) => a - b)
		);
		return snapped;
	}

	previewLayer(laneId: string): void {
		playPercussion(this.timbreFor(laneId));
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
		playPercussion(hand === 'left' ? 'wood' : 'bell');
	}

	clearTaps(): void {
		this.taps = [];
		this.lastTap = 'frappes effacées';
	}

	quantizeTaps(): void {
		this.taps = this.taps
			.map((tap) => ({ ...tap, position: snapToGrid(tap.position, this.divisions) }))
			.sort((a, b) => a.position - b.position);
		this.lastTap = 'frappes quantisées';
	}

	private hitsFor(laneId: string): number[] | null {
		if (laneId === 'base') return this.baseHits;
		if (laneId === 'two') return this.twoHits;
		if (laneId === 'three') return this.threeHits;
		return null;
	}

	private writeHits(laneId: string, hits: number[]): void {
		if (laneId === 'base') this.baseHits = hits;
		else if (laneId === 'two') this.twoHits = hits;
		else if (laneId === 'three') this.threeHits = hits;
	}

	private timbreFor(laneId: string): TimbreId {
		if (laneId === 'two') return this.twoTimbre;
		if (laneId === 'three') return this.threeTimbre;
		return this.baseTimbre;
	}

	private loop = (now: number): void => {
		if (!this.playing) return;
		const deltaSeconds = Math.min((now - this.lastFrame) / 1000, 0.12);
		this.lastFrame = now;

		let nextPhase = this.phase + (deltaSeconds * this.tempo) / 60;
		if (nextPhase >= BEATS) {
			while (nextPhase >= BEATS) nextPhase -= BEATS;
			this.fireRange(this.phase, BEATS);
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
			if (segment.start > from && segment.start <= to) {
				playPercussion(this.baseTimbre);
			}
		}
		if (this.layerTwo) {
			for (const hit of this.twoHits) {
				if (hit > from && hit <= to) playPercussion(this.twoTimbre);
			}
		}
		if (this.layerThree) {
			for (const hit of this.threeHits) {
				if (hit > from && hit <= to) playPercussion(this.threeTimbre);
			}
		}
	}

	private fireAt(position: number): void {
		playTick(position === 0);
		for (const segment of this.segments) {
			if (Math.abs(segment.start - position) < 0.0001) {
				playPercussion(this.baseTimbre);
			}
		}
		if (this.layerTwo) {
			for (const hit of this.twoHits) {
				if (Math.abs(hit - position) < 0.0001) playPercussion(this.twoTimbre);
			}
		}
		if (this.layerThree) {
			for (const hit of this.threeHits) {
				if (Math.abs(hit - position) < 0.0001) playPercussion(this.threeTimbre);
			}
		}
	}
}
