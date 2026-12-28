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
