export type SeededRandom = () => number;

/** Deterministic PRNG used by seeded Question generators and Quiz shuffles. */
export function createSeededRandom(seed: number): SeededRandom {
	let state = Math.floor(seed) >>> 0 || 0x9e3779b9;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let value = state;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

/** Non-deterministic seed used when starting a fresh Quiz session. */
export function randomSeed(): number {
	if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
		const buffer = new Uint32Array(1);
		crypto.getRandomValues(buffer);
		return buffer[0] ?? 0;
	}
	return Math.floor(Math.random() * 0xffffffff);
}
