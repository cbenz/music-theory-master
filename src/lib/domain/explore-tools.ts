/** Explore tool ids wired to a UI tool component. */
export const EXPLORE_TOOL_IDS = [
	'frequency',
	'note-names',
	'chords',
	'interval-identification',
	'interval-construction',
	'interference',
	'timbre',
	'sound-lab',
	'sound-properties',
	'hearing-range',
	'string-experiment',
	'rhythm-duration',
	'rhythm-tempo',
	'rhythm-measure',
	'rhythm-values',
	'rhythm-lab',
	'rhythm-tracks',
	'envelope'
] as const;

export type ExploreToolId = (typeof EXPLORE_TOOL_IDS)[number];

export function isSupportedExploreTool(toolId: string): toolId is ExploreToolId {
	return (EXPLORE_TOOL_IDS as readonly string[]).includes(toolId);
}

export function isRhythmExploreToolId(toolId: string): boolean {
	return toolId.startsWith('rhythm-');
}
