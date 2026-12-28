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
	if (ids.includes(id)) return ids.filter((candidate) => candidate !== id);
	return additive ? [...ids, id] : [id];
}
