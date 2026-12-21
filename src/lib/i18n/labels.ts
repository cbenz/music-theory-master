import { m } from '#lib/paraglide/messages.js';
import type { Activity, ActivityKind, Layer, Topic } from '#lib/domain/index.ts';

const topicTitleLookup: Record<string, () => string> = {
	'sound-acoustics': m.topic_sound_acoustics,
	'notes-notation': m.topic_notes_notation,
	'rhythm-meter': m.topic_rhythm_meter,
	intervals: m.topic_intervals,
	'scales-keys': m.topic_scales_keys,
	chords: m.topic_chords,
	'harmony-progressions': m.topic_harmony_progressions,
	frequency: m.topic_frequency,
	'note-names': m.topic_note_names
};

export function topicTitle(topic: Topic): string {
	return (topicTitleLookup[topic.id] ?? (() => topic.title))();
}

const activityTitleLookup: Record<string, () => string> = {
	'explore-frequency': m.activity_explore_frequency,
	'tutorial-note-names': m.activity_tutorial_note_names
};

export function activityTitle(activity: Activity): string {
	return (activityTitleLookup[activity.id] ?? (() => activity.id))();
}

const kindLabelLookup: Record<ActivityKind, () => string> = {
	explore: m.activity_kind_explore,
	tutorial: m.activity_kind_tutorial,
	quiz: m.activity_kind_quiz
};

export function activityKindLabel(kind: ActivityKind): string {
	return kindLabelLookup[kind]();
}

const layerLabelLookup: Record<Layer, () => string> = {
	physical: m.layer_physical,
	psychoacoustic: m.layer_psychoacoustic,
	cultural: m.layer_cultural
};

export function layerLabel(layer: Layer): string {
	return layerLabelLookup[layer]();
}

const traditionLabelLookup: Record<string, () => string> = {
	'western-common-practice': m.tradition_western_common_practice
};

export function traditionLabel(tradition: string): string {
	return (traditionLabelLookup[tradition] ?? (() => tradition))();
}
