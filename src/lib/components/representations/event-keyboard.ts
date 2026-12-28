/**
 * Shared keyboard contract for representations that expose Note events to
 * editing (ADR 0018). The piano roll and Sheet music both map their events
 * onto this shape and let the shared helpers order focus, select and move.
 */
export type KeyboardEventItem = {
	id: string;
	start: number;
	duration: number;
	note: {
		id: string;
		midi: number;
	};
	readonly?: boolean;
};

export type KeyboardEventUpdate = {
	id: string;
	start: number;
	duration: number;
	note: KeyboardEventItem['note'];
};

export type KeyboardEventChange = {
	item: KeyboardEventItem;
	next: KeyboardEventUpdate;
};

export type EventKeyboardLayout = {
	items: readonly KeyboardEventItem[];
	selectedIds: readonly string[];
	availableNotes: readonly { id: string; midi: number }[];
	snapStep: number;
	timelineTotal?: number;
	explicitDuration?: boolean;
	mode?: 'pitched' | 'rhythm';
	disabled?: boolean;
	selectable?: boolean;
	editable?: boolean;
	allowMove?: boolean;
	allowResize?: boolean;
};

export type EventKeyboardIntent =
	| { kind: 'focus'; id: string }
	| { kind: 'selected'; id: string; additive: boolean }
	| { kind: 'selectionCleared' }
	| { kind: 'selectionChanged'; ids: readonly string[] }
	| { kind: 'updated'; changes: KeyboardEventChange[] }
	| { kind: 'deleted'; ids: readonly string[] };

export type EventKeyboardKeyContext = {
	layout: EventKeyboardLayout;
	focusedId: string | null;
};

/**
 * Orders Note events for keyboard focus: chronological by start, then from
 * the lowest to the highest pitch, with the event id as a final tie-break.
 */
export function orderKeyboardEvents<T extends KeyboardEventItem>(events: readonly T[]): T[] {
	return [...events].sort((left, right) => {
		if (left.start !== right.start) return left.start - right.start;
		if (left.note.midi !== right.note.midi) return left.note.midi - right.note.midi;
		return left.id.localeCompare(right.id);
	});
}

export function nextFocusItem(
	events: readonly KeyboardEventItem[],
	currentId: string | null,
	direction: 1 | -1
): KeyboardEventItem | null {
	const ordered = orderKeyboardEvents(events);
	if (ordered.length === 0) return null;
	const index = currentId ? ordered.findIndex((item) => item.id === currentId) : -1;
	if (index === -1) return direction === 1 ? (ordered[0] ?? null) : (ordered.at(-1) ?? null);
	const next = (index + direction + ordered.length) % ordered.length;
	return ordered[next] ?? null;
}

const CHROMATIC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function chromaticNote(id: string, midi: number): KeyboardEventItem['note'] {
	return { id: `${id}#${midi}`, midi };
}

export function pitchStepNote(
	availableNotes: readonly { id: string; midi: number }[],
	current: KeyboardEventItem['note'],
	direction: 1 | -1
): KeyboardEventItem['note'] | null {
	const ordered = [...availableNotes].sort((left, right) => left.midi - right.midi);
	if (ordered.length === 0) return null;
	const targetMidi = current.midi + direction;
	const exact = ordered.find((candidate) => candidate.midi === targetMidi);
	if (exact) return { id: exact.id, midi: exact.midi };
	const chromaticMidis = ordered
		.filter((candidate) => candidate.midi % 12 !== 0)
		.map((candidate) => candidate.midi);
	if (chromaticMidis.length > 0) {
		const next =
			direction === 1
				? [...ordered]
						.sort((a, b) => a.midi - b.midi)
						.find((candidate) => candidate.midi > current.midi)
				: [...ordered]
						.sort((a, b) => b.midi - a.midi)
						.find((candidate) => candidate.midi < current.midi);
		if (next) return { id: next.id, midi: next.midi };
	}
	const name = CHROMATIC_NAMES[((targetMidi % 12) + 12) % 12] ?? 'C';
	const octave = Math.floor(targetMidi / 12) - 1;
	return chromaticNote(`${name}${octave}`, targetMidi);
}

function clampShift(
	items: readonly KeyboardEventItem[],
	delta: number,
	layout: EventKeyboardLayout
): number {
	if (items.length === 0 || delta === 0) return delta;
	const minStart = Math.min(...items.map((item) => item.start));
	let shift = delta;
	if (shift < 0) shift = Math.max(shift, -minStart);
	if (layout.explicitDuration && layout.timelineTotal !== undefined) {
		const maxEnd = Math.max(...items.map((item) => item.start + item.duration));
		shift = Math.min(shift, Math.max(0, layout.timelineTotal - maxEnd));
	}
	return shift;
}

export function moveSelectionByStep(
	items: readonly KeyboardEventItem[],
	selectedIds: readonly string[],
	step: number,
	direction: 1 | -1,
	layout: EventKeyboardLayout
): KeyboardEventChange[] {
	if (!(step > 0)) return [];
	const selected = selectedIds.filter((id) => items.some((item) => item.id === id));
	if (selected.length === 0) return [];
	const active = items.filter((item) => selected.includes(item.id) && !item.readonly);
	if (active.length === 0) return [];
	const delta = clampShift(active, step * direction, layout);
	if (delta === 0) return [];
	return active
		.map((item) => ({
			item,
			next: {
				id: item.id,
				start: Number((item.start + delta).toFixed(10)),
				duration: item.duration,
				note: item.note
			}
		}))
		.filter((change) => change.next.start !== change.item.start);
}

export function resizeSelectionByStep(
	items: readonly KeyboardEventItem[],
	selectedIds: readonly string[],
	step: number,
	direction: 1 | -1,
	layout: EventKeyboardLayout
): KeyboardEventChange[] {
	if (!(step > 0)) return [];
	const active = items.filter((item) => selectedIds.includes(item.id) && !item.readonly);
	if (active.length === 0) return [];
	const changes: KeyboardEventChange[] = [];
	for (const item of active) {
		let duration = item.duration + direction * step;
		duration = Math.max(step, duration);
		if (layout.explicitDuration && layout.timelineTotal !== undefined) {
			duration = Math.min(duration, Math.max(step, layout.timelineTotal - item.start));
		}
		duration = Number(duration.toFixed(10));
		if (duration === item.duration) continue;
		changes.push({
			item,
			next: { id: item.id, start: item.start, duration, note: item.note }
		});
	}
	return changes;
}

export function pitchSelectionByStep(
	items: readonly KeyboardEventItem[],
	selectedIds: readonly string[],
	direction: 1 | -1,
	layout: EventKeyboardLayout
): KeyboardEventChange[] {
	if (layout.mode === 'rhythm') return [];
	if (layout.allowMove === false) return [];
	const active = items.filter((item) => selectedIds.includes(item.id) && !item.readonly);
	const changes: KeyboardEventChange[] = [];
	for (const item of active) {
		const nextNote = pitchStepNote(layout.availableNotes, item.note, direction);
		if (!nextNote || nextNote.id === item.note.id) continue;
		changes.push({
			item,
			next: { id: item.id, start: item.start, duration: item.duration, note: nextNote }
		});
	}
	return changes;
}

function selectionIds(layout: EventKeyboardLayout): string[] {
	return layout.items.map((item) => item.id).filter((id) => layout.selectedIds.includes(id));
}

/**
 * Maps one keyboard event plus the current focus and selection to abstract
 * intents. Both the piano roll and Sheet music translate those intents into
 * their own callbacks; the same key produces the same intent everywhere.
 */
export function handleEventKeyboardKey(
	keyEvent: Pick<
		KeyboardEvent,
		'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'preventDefault' | 'defaultPrevented'
	>,
	context: EventKeyboardKeyContext
): EventKeyboardIntent[] {
	const { layout } = context;
	if (layout.disabled) return [];
	const focused = context.focusedId
		? (layout.items.find((item) => item.id === context.focusedId) ?? null)
		: null;
	const modifier = keyEvent.ctrlKey || keyEvent.metaKey;

	if (keyEvent.key === 'Tab' && !modifier && !keyEvent.altKey) {
		const direction = keyEvent.shiftKey ? -1 : 1;
		const initial = context.focusedId ?? (direction === 1 ? null : (layout.items[0]?.id ?? null));
		const target = nextFocusItem(layout.items, initial, direction);
		if (target) {
			keyEvent.preventDefault();
			return [{ kind: 'focus', id: target.id }];
		}
		return [];
	}

	if (keyEvent.key === ' ' && !modifier && !keyEvent.altKey) {
		if (!focused || !layout.selectable) return [];
		keyEvent.preventDefault();
		return [{ kind: 'selected', id: focused.id, additive: keyEvent.shiftKey }];
	}

	if (keyEvent.key === 'Enter') return [];

	if (modifier && !keyEvent.altKey && keyEvent.key.toLowerCase() === 'a') {
		if (!layout.selectable) return [];
		keyEvent.preventDefault();
		return [
			{
				kind: 'selectionChanged',
				ids: keyEvent.shiftKey ? [] : selectionIds(layout)
			}
		];
	}

	if (keyEvent.key === 'Delete' && !modifier && !keyEvent.shiftKey) {
		if (!layout.editable) return [];
		const ids = layout.items
			.filter((item) => layout.selectedIds.includes(item.id) && !item.readonly)
			.map((item) => item.id);
		if (ids.length === 0) return [];
		keyEvent.preventDefault();
		return [{ kind: 'deleted', ids }];
	}

	if (keyEvent.key === 'Backspace') return [];

	if (!layout.editable || !modifier || keyEvent.altKey) return [];
	const step = layout.snapStep > 0 ? layout.snapStep : 0;

	if (keyEvent.key === 'ArrowUp' || keyEvent.key === 'ArrowDown') {
		if (layout.allowMove === false || layout.mode === 'rhythm') return [];
		const changes = pitchSelectionByStep(
			layout.items,
			layout.selectedIds,
			keyEvent.key === 'ArrowUp' ? 1 : -1,
			layout
		);
		if (changes.length === 0) return [];
		keyEvent.preventDefault();
		return [{ kind: 'updated', changes }];
	}

	if (keyEvent.key === 'ArrowLeft' || keyEvent.key === 'ArrowRight') {
		if (!(step > 0)) return [];
		const direction = keyEvent.key === 'ArrowRight' ? 1 : -1;
		const changes = keyEvent.shiftKey
			? layout.allowResize === false
				? []
				: resizeSelectionByStep(layout.items, layout.selectedIds, step, direction, layout)
			: layout.allowMove === false
				? []
				: moveSelectionByStep(layout.items, layout.selectedIds, step, direction, layout);
		if (changes.length === 0) return [];
		keyEvent.preventDefault();
		return [{ kind: 'updated', changes }];
	}

	return [];
}
