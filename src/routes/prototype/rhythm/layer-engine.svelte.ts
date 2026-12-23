import { playPercussion, playTick } from './audio.ts';
import {
	BEATS,
	TIMBRES,
	formatBeats,
	quantizationDivisions,
	snapToGrid,
	type QuantizationId,
	type TimbreId
} from './rhythm.ts';

export type HitLayer = {
	id: string;
	label: string;
	timbre: TimbreId;
	hits: number[];
};

let layerSequence = 0;

function nextLayerId(): string {
	layerSequence += 1;
	return `layer-${layerSequence}`;
}

function createDefaultLayers(): HitLayer[] {
	return [
		{ id: nextLayerId(), label: 'Piste 1', timbre: 'wood', hits: [0, 1, 2, 3] },
		{ id: nextLayerId(), label: 'Piste 2', timbre: 'kick', hits: [0, 2] },
		{
			id: nextLayerId(),
			label: 'Piste 3',
			timbre: 'snare',
			hits: [0, BEATS / 3, (BEATS * 2) / 3]
		}
	];
}

export class LayerEngine {
	layers = $state<HitLayer[]>(createDefaultLayers());
	tempo = $state(96);
	playing = $state(false);
	phase = $state(0);
	quantization = $state<QuantizationId>('eighth');
	lastAction = $state('aucune action');

	divisions = $derived(quantizationDivisions(this.quantization));

	private raf: number | undefined;
	private lastFrame = 0;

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

	addLayer(): void {
		const timbre = TIMBRES[this.layers.length % TIMBRES.length].id;
		const highest = this.layers.reduce((max, layer) => {
			const number = Number(layer.label.match(/\d+/)?.[0] ?? 0);
			return Math.max(max, number);
		}, 0);
		const label = `Piste ${highest + 1}`;
		this.layers = [...this.layers, { id: nextLayerId(), label, timbre, hits: [] }];
		this.lastAction = `ajout ${label} (${timbre})`;
	}

	removeLayer(layerId: string): void {
		if (this.layers.length <= 1) return;
		const layer = this.layers.find((item) => item.id === layerId);
		this.layers = this.layers.filter((item) => item.id !== layerId);
		this.lastAction = `suppression ${layer?.label ?? layerId}`;
	}

	setTimbre(layerId: string, timbre: TimbreId): void {
		this.layers = this.layers.map((layer) => (layer.id === layerId ? { ...layer, timbre } : layer));
		this.lastAction = `timbre ${timbre} · ${layerId}`;
	}

	addHit(layerId: string, position: number): void {
		const layer = this.layers.find((item) => item.id === layerId);
		if (!layer) return;
		const snapped = snapToGrid(position, this.divisions);
		if (layer.hits.some((hit) => Math.abs(hit - snapped) < 0.0001)) return;
		this.layers = this.layers.map((item) =>
			item.id === layerId ? { ...item, hits: [...item.hits, snapped].sort((a, b) => a - b) } : item
		);
		this.lastAction = `frappe ajoutée · ${layer.label} à ${formatBeats(snapped)}`;
		playPercussion(layer.timbre);
	}

	removeHit(layerId: string, position: number): void {
		const layer = this.layers.find((item) => item.id === layerId);
		if (!layer) return;
		this.layers = this.layers.map((item) =>
			item.id === layerId
				? { ...item, hits: item.hits.filter((hit) => Math.abs(hit - position) > 0.0001) }
				: item
		);
		this.lastAction = `frappe retirée · ${layer.label} à ${formatBeats(position)}`;
	}

	moveHit(layerId: string, from: number, to: number): number {
		const layer = this.layers.find((item) => item.id === layerId);
		if (!layer) return from;
		const snapped = snapToGrid(to, this.divisions);
		const occupied = layer.hits.some(
			(hit) => Math.abs(hit - snapped) < 0.0001 && Math.abs(hit - from) > 0.0001
		);
		if (occupied || Math.abs(snapped - from) < 0.0001) return from;
		this.layers = this.layers.map((item) =>
			item.id === layerId
				? {
						...item,
						hits: item.hits
							.map((hit) => (Math.abs(hit - from) < 0.0001 ? snapped : hit))
							.sort((a, b) => a - b)
					}
				: item
		);
		this.lastAction = `frappe déplacée · ${layer.label} de ${formatBeats(from)} à ${formatBeats(
			snapped
		)}`;
		return snapped;
	}

	previewLayer(layerId: string): void {
		const layer = this.layers.find((item) => item.id === layerId);
		if (layer) playPercussion(layer.timbre);
	}

	resetPolyrhythm(): void {
		this.layers = [
			{ id: nextLayerId(), label: 'Piste 1 (2)', timbre: 'kick', hits: [0, 2] },
			{
				id: nextLayerId(),
				label: 'Piste 2 (3)',
				timbre: 'hat',
				hits: [0, BEATS / 3, (BEATS * 2) / 3]
			}
		];
		this.lastAction = 'exemple 3:2 chargé';
	}

	resetDefault(): void {
		this.layers = createDefaultLayers();
		this.lastAction = 'motif par défaut chargé';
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
		for (const layer of this.layers) {
			for (const hit of layer.hits) {
				if (hit > from && hit <= to) playPercussion(layer.timbre);
			}
		}
	}

	private fireAt(position: number): void {
		playTick(position === 0);
		for (const layer of this.layers) {
			for (const hit of layer.hits) {
				if (Math.abs(hit - position) < 0.0001) playPercussion(layer.timbre);
			}
		}
	}
}
