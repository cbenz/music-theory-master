import { SvelteMap } from 'svelte/reactivity';
import type { ClockPort } from './clock.ts';
import { getAudioPort, getClockPort, type AudioPort } from './ports.ts';

export const MINIMUM_TAP_MS = 120;

export type AuditionNote = {
	id: string;
	frequencyHz: number;
	midi?: number;
};

export type AuditionPlayerOptions = {
	audio?: AudioPort;
	clock?: ClockPort;
	minimumTapMs?: number;
};

type PressedEntry = {
	note: AuditionNote;
	startedAt: number;
	released: boolean;
	timer: number | null;
};

export type AuditionPlayer = {
	readonly pressedIds: readonly string[];
	press(note: AuditionNote): void;
	release(noteId: string): void;
	releaseAll(): void;
	destroy(): void;
};

/**
 * Owns the held-note set and its timers. Representations only emit press and
 * release intents; this player calls the audio port and feeds the pressed
 * state back to callers.
 */
export function createAuditionPlayer(options: AuditionPlayerOptions = {}): AuditionPlayer {
	const minimumTapMs = options.minimumTapMs ?? MINIMUM_TAP_MS;
	const entries = new SvelteMap<string, PressedEntry>();
	let pressedIds = $state.raw<string[]>([]);
	let resolvedAudio: AudioPort | null = options.audio ?? null;
	let resolvedClock: ClockPort | null = options.clock ?? null;

	function audio(): AudioPort {
		if (!resolvedAudio) resolvedAudio = getAudioPort();
		return resolvedAudio;
	}

	function clock(): ClockPort {
		if (!resolvedClock) resolvedClock = getClockPort();
		return resolvedClock;
	}

	function syncPressedIds(): void {
		pressedIds = [...entries.keys()];
	}

	function finish(id: string, entry: PressedEntry): void {
		if (entries.get(id) !== entry) return;
		if (entry.timer !== null) {
			clock().clearTimeout(entry.timer);
			entry.timer = null;
		}
		entries.delete(id);
		syncPressedIds();
		audio().releaseNote(entry.note);
	}

	function press(note: AuditionNote): void {
		const current = clock();
		const existing = entries.get(note.id);
		if (existing) {
			if (existing.timer !== null) current.clearTimeout(existing.timer);
			entries.delete(note.id);
			syncPressedIds();
			audio().releaseNote(existing.note);
		}
		const entry: PressedEntry = {
			note,
			startedAt: current.now(),
			released: false,
			timer: null
		};
		entries.set(note.id, entry);
		syncPressedIds();
		audio().pressNote(note);
	}

	function release(noteId: string): void {
		const entry = entries.get(noteId);
		if (!entry || entry.released) return;
		entry.released = true;
		const current = clock();
		const remaining = minimumTapMs - (current.now() - entry.startedAt);
		if (remaining <= 0) {
			finish(noteId, entry);
			return;
		}
		entry.timer = current.setTimeout(() => {
			entry.timer = null;
			finish(noteId, entry);
		}, remaining);
	}

	function releaseAll(): void {
		const current = clock();
		for (const [id, entry] of [...entries.entries()]) {
			if (entry.timer !== null) current.clearTimeout(entry.timer);
			entry.timer = null;
			entries.delete(id);
			audio().releaseNote(entry.note);
		}
		syncPressedIds();
	}

	return {
		get pressedIds(): readonly string[] {
			return pressedIds;
		},
		press,
		release,
		releaseAll,
		destroy: releaseAll
	};
}
