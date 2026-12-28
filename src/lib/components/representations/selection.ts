export type SelectionOptions = {
	additive?: boolean;
};

export function selectionOptionsFromEvent(event: {
	shiftKey: boolean;
}): SelectionOptions | undefined {
	return event.shiftKey ? { additive: true } : undefined;
}

export function selectedAfterSelect(
	ids: readonly string[],
	id: string,
	additive = false
): string[] {
	const isSelected = ids.includes(id);
	if (additive) {
		return isSelected ? ids.filter((candidate) => candidate !== id) : [...ids, id];
	}
	if (isSelected && ids.length > 1) return [id];
	if (isSelected) return [];
	return [id];
}

export type MarqueeBox = {
	left: number;
	top: number;
	width: number;
	height: number;
};

export type SelectionRect = {
	left: number;
	top: number;
	right: number;
	bottom: number;
};

export function selectionRectFromPoints(
	startX: number,
	startY: number,
	endX: number,
	endY: number
): SelectionRect {
	return {
		left: Math.min(startX, endX),
		top: Math.min(startY, endY),
		right: Math.max(startX, endX),
		bottom: Math.max(startY, endY)
	};
}

export function selectionRectsIntersect(left: SelectionRect, right: SelectionRect): boolean {
	return (
		left.left < right.right &&
		left.right > right.left &&
		left.top < right.bottom &&
		left.bottom > right.top
	);
}

export function selectionAfterBox(
	initialIds: readonly string[],
	hitIds: readonly string[],
	additive = false
): string[] {
	if (!additive) return [...new Set(hitIds)];
	return [...new Set([...initialIds, ...hitIds])];
}

/** Gives each repeated item id a distinct selection key (`C4`, `C4#1`, ...). */
export function uniqueSelectionKeys(items: readonly { id: string }[]): string[] {
	const seen = new Map<string, number>();
	return items.map((item) => {
		const count = seen.get(item.id) ?? 0;
		seen.set(item.id, count + 1);
		return count === 0 ? item.id : `${item.id}#${count}`;
	});
}

/** Commits box-selection hits through the bulk callback or the single-item fallback. */
export function commitSelectionIntent({
	hitIds,
	selectedIds,
	additive,
	onSelectionChange,
	onSelect
}: {
	hitIds: readonly string[];
	selectedIds: readonly string[];
	additive: boolean;
	onSelectionChange?: (ids: readonly string[], options?: SelectionOptions) => void;
	onSelect?: (id: string, options?: SelectionOptions) => void;
}): void {
	if (onSelectionChange) {
		onSelectionChange(hitIds, additive ? { additive: true } : undefined);
		return;
	}
	if (!onSelect) return;
	const selected = new Set(selectedIds);
	if (additive) {
		for (const id of hitIds) {
			if (!selected.has(id)) onSelect(id, { additive: true });
		}
		return;
	}
	if (hitIds.length === 0) return;
	if (hitIds.length === selectedIds.length && hitIds.every((id) => selected.has(id))) return;
	hitIds.forEach((id, index) => {
		if (index === 0) onSelect(id);
		else onSelect(id, { additive: true });
	});
}

export function selectionKeysAfterMove({
	before,
	after,
	fromIndex,
	toIndex,
	selectedKeys
}: {
	before: readonly { id: string }[];
	after: readonly { id: string }[];
	fromIndex: number;
	toIndex: number;
	selectedKeys: readonly string[];
}): string[] {
	const beforeKeys = uniqueSelectionKeys(before);
	const afterKeys = uniqueSelectionKeys(after);
	const selected = new Set(selectedKeys);
	const next = new Set<string>();
	before.forEach((_, oldIndex) => {
		if (!selected.has(beforeKeys[oldIndex] ?? '')) return;
		let newIndex: number;
		if (oldIndex === fromIndex) {
			newIndex = toIndex;
		} else {
			newIndex = oldIndex > fromIndex ? oldIndex - 1 : oldIndex;
			if (newIndex >= toIndex) newIndex += 1;
		}
		const key = afterKeys[newIndex];
		if (key) next.add(key);
	});
	return [...next];
}
