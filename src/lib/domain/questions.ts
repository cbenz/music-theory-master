function idPart(value: string | number): string {
	return String(value).replaceAll(' ', '_').replaceAll('|', '/');
}

/**
 * Builds a stable, semantic Question id that does not depend on the session
 * seed or the question's index: the same logical question always gets the same
 * id so Review items update and Pinned questions dedupe across sessions.
 */
export function stableQuestionId(prefix: string, ...parts: Array<string | number>): string {
	const suffix = parts.map(idPart).join('-');
	return suffix.length > 0 ? `${prefix}-${suffix}` : prefix;
}

export function uniqueQuestionId(baseId: string, used: Set<string>, occurrence: number): string {
	let candidate = baseId;
	if (used.has(candidate)) {
		candidate = `${baseId}~${occurrence}`;
		let extra = 2;
		while (used.has(candidate)) {
			candidate = `${baseId}~${occurrence}-${extra}`;
			extra += 1;
		}
	}
	used.add(candidate);
	return candidate;
}
