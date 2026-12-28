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
