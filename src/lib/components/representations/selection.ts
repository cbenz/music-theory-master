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
	if (additive)
		return ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id];
	return ids.length === 1 && ids[0] === id ? [...ids] : [id];
}
