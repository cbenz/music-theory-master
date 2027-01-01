import { SplendidGrandPiano } from 'smplr';

export type SampledPianoHandle = {
	stop?: () => void;
};

export type SampledPianoInstrument = {
	ready?: Promise<void>;
	start: (args: {
		note: number;
		velocity?: number;
		time?: number;
		duration?: number;
	}) => SampledPianoHandle | void;
	stop?: () => void;
	dispose?: () => void;
};

export type SampledPianoLoader = (context: AudioContext) => SampledPianoInstrument;

let customLoader: SampledPianoLoader | null = null;
let instrument: SampledPianoInstrument | null = null;
let instrumentReady = false;
let instrumentLoading = false;
let instrumentFailed = false;
let readyPromise: Promise<boolean> | null = null;

/** Local subset of the public-domain AKAI Splendid Grand Piano samples. */
export const SAMPLED_PIANO_BASE_URL = '/audio/piano';
/** One velocity layer (MP, 68–84) and one root every five semitones. */
export const SAMPLED_PIANO_NOTES = [47, 52, 57, 62, 67, 72, 77, 82, 87] as const;
export const SAMPLED_PIANO_VELOCITY_RANGE: [number, number] = [68, 84];

function defaultLoader(context: AudioContext): SampledPianoInstrument {
	// Keep smplr's concrete types inside this adapter: the rest of the app only
	// consumes the structural SampledPianoInstrument contract.
	return SplendidGrandPiano(context, {
		baseUrl: SAMPLED_PIANO_BASE_URL,
		notesToLoad: {
			notes: [...SAMPLED_PIANO_NOTES],
			velocityRange: SAMPLED_PIANO_VELOCITY_RANGE,
			fallback: 'nearest'
		}
	});
}

/** Test seam: inject a fake instrument loader or reset to the smplr sampler. */
export function configureSampledPianoLoader(loader: SampledPianoLoader | null = null): void {
	customLoader = loader;
	instrument = null;
	instrumentReady = false;
	instrumentLoading = false;
	instrumentFailed = false;
	readyPromise = null;
}

export function resetSampledPiano(): void {
	configureSampledPianoLoader(customLoader);
}

function ensureInstrument(context: AudioContext): Promise<boolean> {
	if (instrumentReady && instrument) return Promise.resolve(true);
	if (instrumentFailed) return Promise.resolve(false);
	if (instrumentLoading && readyPromise) return readyPromise;
	instrumentLoading = true;
	try {
		const loader = customLoader ?? defaultLoader;
		const next = loader(context);
		instrument = next;
		readyPromise = Promise.resolve(next.ready)
			.then(() => {
				instrumentReady = true;
				return true;
			})
			.catch(() => {
				instrumentFailed = true;
				instrument = null;
				return false;
			})
			.finally(() => {
				instrumentLoading = false;
			});
	} catch {
		instrumentFailed = true;
		instrumentLoading = false;
		readyPromise = Promise.resolve(false);
	}
	return readyPromise;
}

/** Starts loading the sampled piano ahead of the first playback. */
export function preloadSampledPiano(context: AudioContext | null | undefined): void {
	if (!context) return;
	void ensureInstrument(context);
}

/** Resolves once the sampled piano is playable, or false when loading fails. */
export function whenSampledPianoReady(context: AudioContext | null | undefined): Promise<boolean> {
	if (!context) return Promise.resolve(false);
	return ensureInstrument(context);
}

/**
 * Tries to play a sampled piano note. Returns false when Web Audio is
 * unavailable, the sampler is still loading or loading failed, so callers can
 * fall back to the oscillator voice safely (including headless environments).
 */
export function tryPlaySampledPiano(
	context: AudioContext | null | undefined,
	midi: number,
	options: { duration?: number; velocity?: number; time?: number } = {}
): boolean {
	if (!context) return false;
	if (!instrumentReady) {
		void ensureInstrument(context);
		return false;
	}
	if (!instrument) return false;
	try {
		instrument.start({
			note: midi,
			velocity: options.velocity ?? 80,
			time: options.time,
			duration: options.duration ?? 0.9
		});
		return true;
	} catch {
		instrumentFailed = true;
		instrument = null;
		instrumentReady = false;
		return false;
	}
}

/**
 * Starts a sampled piano note and returns a handle whose `stop()` cuts it,
 * or null when the sampler is unavailable so callers can fall back to the
 * oscillator voice. Omitting `duration` lets the sample decay on its own
 * until the caller stops it.
 */
export function tryStartSampledPiano(
	context: AudioContext | null | undefined,
	midi: number,
	options: { duration?: number; velocity?: number; time?: number } = {}
): SampledPianoHandle | null {
	if (!context) return null;
	if (!instrumentReady) {
		void ensureInstrument(context);
		return null;
	}
	if (!instrument) return null;
	try {
		const args: { note: number; velocity?: number; time?: number; duration?: number } = {
			note: midi,
			velocity: options.velocity ?? 80
		};
		if (options.time !== undefined) args.time = options.time;
		if (options.duration !== undefined) args.duration = options.duration;
		const handle = instrument.start(args);
		let stopped = false;
		return {
			stop() {
				if (stopped) return;
				stopped = true;
				try {
					handle?.stop?.();
				} catch {
					// the sample may already have ended
				}
			}
		};
	} catch {
		instrumentFailed = true;
		instrument = null;
		instrumentReady = false;
		return null;
	}
}

export function isSampledPianoReady(): boolean {
	return instrumentReady;
}
