export type ClockPort = {
	now(): number;
	requestAnimationFrame(callback: (time: number) => void): number;
	cancelAnimationFrame(handle: number): void;
	setTimeout(callback: () => void, delayMs: number): number;
	clearTimeout(handle: number): void;
};

export const browserClock: ClockPort = {
	now: () => performance.now(),
	requestAnimationFrame: (callback) => {
		if (typeof globalThis.requestAnimationFrame === 'function') {
			return globalThis.requestAnimationFrame(callback);
		}
		return globalThis.setTimeout(() => callback(performance.now()), 16) as unknown as number;
	},
	cancelAnimationFrame: (handle) => {
		if (typeof globalThis.cancelAnimationFrame === 'function') {
			globalThis.cancelAnimationFrame(handle);
			return;
		}
		globalThis.clearTimeout(handle);
	},
	setTimeout: (callback, delayMs) => globalThis.setTimeout(callback, delayMs) as unknown as number,
	clearTimeout: (handle) => globalThis.clearTimeout(handle)
};

let activeClockPort: ClockPort = browserClock;

export function getClockPort(): ClockPort {
	return activeClockPort;
}

export function configureClockPort(clock: ClockPort | undefined): void {
	if (clock) activeClockPort = clock;
}

export function resetClockPort(): void {
	activeClockPort = browserClock;
}
