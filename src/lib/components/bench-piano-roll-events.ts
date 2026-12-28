import type { PianoRollEvent, TimeScale } from './representations/piano-layout.ts';

export function toggledId(ids: readonly string[], id: string): string[] {
	return ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id];
}

export function selectedAfterEventSelect(
	ids: readonly string[],
	id: string,
	additive = false
): string[] {
	if (additive) return toggledId(ids, id);
	return ids.length === 1 && ids[0] === id ? [...ids] : [id];
}

export function createRollEvent(list: PianoRollEvent[], event: PianoRollEvent): PianoRollEvent[] {
	if (list.some((candidate) => candidate.id === event.id)) {
		return list.map((candidate) => (candidate.id === event.id ? event : candidate));
	}
	return [...list, event];
}

export function updateRollEvent(list: PianoRollEvent[], event: PianoRollEvent): PianoRollEvent[] {
	return list.map((candidate) => (candidate.id === event.id ? event : candidate));
}

export function deleteRollEvent(list: PianoRollEvent[], event: PianoRollEvent): PianoRollEvent[] {
	return list.filter((candidate) => candidate.id !== event.id);
}

/** Bench state stores canonical beats; bars are derived by dividing by beatsPerBar. */
export function eventsForTimeScale(
	events: readonly PianoRollEvent[],
	timeScale: TimeScale,
	beatsPerBar: number
): PianoRollEvent[] {
	if (timeScale !== 'bars') return [...events];
	const bars = Math.max(1, beatsPerBar);
	return events.map((event) => ({
		...event,
		start: event.start / bars,
		duration: event.duration / bars
	}));
}

export function canonicalBeatEvent(
	event: PianoRollEvent,
	timeScale: TimeScale,
	beatsPerBar: number
): PianoRollEvent {
	if (timeScale !== 'bars') return event;
	const bars = Math.max(1, beatsPerBar);
	return {
		...event,
		start: event.start * bars,
		duration: event.duration * bars
	};
}
