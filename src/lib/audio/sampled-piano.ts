import { SplendidGrandPiano } from 'smplr';

export type SampledPianoInstrument = {
	ready?: Promise<void>;
	start: (args: { note: number; velocity?: number; time?: number; duration?: number }) => void;
	stop?: () => void;
	dispose?: () => void;
};

export type SampledPianoLoader = (context: AudioContext) => SampledPianoInstrument;

let customLoader: SampledPianoLoader | null = null;
let instrument: SampledPianoInstrument | null = null;
let instrumentReady = false;
let instrumentLoading = false;
let instrumentFailed = false;

function defaultLoader(context: AudioContext): SampledPianoInstrument {
	// Keep smplr's concrete types inside this adapter: the rest of the app only
	// consumes the structural SampledPianoInstrument contract.
	return SplendidGrandPiano(context);
}

/** Test seam: inject a fake instrument loader or reset to the smplr sampler. */
export function configureSampledPianoLoader(loader: SampledPianoLoader | null = null): void {
	customLoader = loader;
	instrument = null;
	instrumentReady = false;
	instrumentLoading = false;
	instrumentFailed = false;
}

export function resetSampledPiano(): void {
	configureSampledPianoLoader(customLoader);
}

function ensureInstrument(context: AudioContext): void {
	if (instrument || instrumentLoading || instrumentFailed) return;
	instrumentLoading = true;
	try {
		const loader = customLoader ?? defaultLoader;
		const next = loader(context);
		instrument = next;
		Promise.resolve(next.ready)
			.then(() => {
				instrumentReady = true;
			})
			.catch(() => {
				instrumentFailed = true;
				instrument = null;
			})
			.finally(() => {
				instrumentLoading = false;
			});
	} catch {
		instrumentFailed = true;
		instrumentLoading = false;
	}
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
		ensureInstrument(context);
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

export function isSampledPianoReady(): boolean {
	return instrumentReady;
}
