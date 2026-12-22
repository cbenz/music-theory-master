import { m } from '#lib/paraglide/messages.js';
import {
	intervalNatureId,
	intervalNatureLabel as fallbackIntervalNatureLabel
} from '#lib/domain/index.ts';
import type {
	Activity,
	ActivityKind,
	ActivityStatus,
	Block,
	ChoiceOption,
	IntervalNature,
	Layer,
	NoteInfo,
	ProgressStatus,
	Question,
	Representation,
	Topic
} from '#lib/domain/index.ts';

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
	'explore-note-names': m.activity_explore_note_names,
	'tutorial-note-names': m.activity_tutorial_note_names,
	'tutorial-vibration-to-pitch': m.activity_tutorial_vibration_to_pitch,
	'quiz-note-names-identify-1': m.activity_quiz_note_names_identify_1,
	'quiz-note-names-identify-2': m.activity_quiz_note_names_identify_2,
	'quiz-note-names-construct-1': m.activity_quiz_note_names_construct_1,
	'quiz-sound-acoustics-compare-1': m.activity_quiz_sound_acoustics_compare_1,
	'quiz-sound-acoustics-recap': m.activity_quiz_sound_acoustics_recap,
	'tutorial-intervals': m.activity_tutorial_intervals,
	'explore-interval-identification': m.activity_explore_interval_identification,
	'explore-interval-construction': m.activity_explore_interval_construction
};

const activityDescriptionLookup: Record<string, () => string> = {
	'tutorial-note-names': m.tutorial_note_names_description,
	'tutorial-vibration-to-pitch': m.tutorial_vibration_description,
	'explore-note-names': m.explore_note_names_description,
	'explore-frequency': m.explore_frequency_description,
	'quiz-note-names-identify-1': m.quiz_note_names_identify_description,
	'quiz-note-names-identify-2': m.quiz_note_names_staff_description,
	'quiz-note-names-construct-1': m.quiz_note_names_construct_description,
	'quiz-sound-acoustics-compare-1': m.quiz_compare_description,
	'quiz-sound-acoustics-recap': m.quiz_recap_description,
	'tutorial-intervals': m.tutorial_intervals_description,
	'explore-interval-identification': m.explore_interval_identification_description,
	'explore-interval-construction': m.explore_interval_construction_description
};

export function activityDescription(activity: Activity): string {
	return (activityDescriptionLookup[activity.id] ?? (() => ''))();
}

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

const representationLabelLookup: Record<Representation, () => string> = {
	staff: m.representation_staff,
	keyboard: m.representation_keyboard,
	'piano-roll': m.representation_piano_roll,
	fretboard: m.representation_fretboard,
	waveform: m.representation_waveform,
	spectrum: m.representation_spectrum,
	'chromatic-circle': m.representation_chromatic_circle,
	degrees: m.representation_degrees,
	solfege: m.representation_solfege,
	audio: m.representation_audio
};

export function representationLabel(representation: Representation): string {
	return representationLabelLookup[representation]();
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

const textBlockLookup: Record<string, () => string> = {
	tutorial_vibration_step_vibration_text: m.tutorial_vibration_step_vibration_text,
	tutorial_vibration_step_frequency_text: m.tutorial_vibration_step_frequency_text,
	tutorial_vibration_step_pitch_text: m.tutorial_vibration_step_pitch_text,
	tutorial_note_names_step_1_text: m.tutorial_note_names_step_1_text,
	tutorial_note_names_step_2_text: m.tutorial_note_names_step_2_text,
	tutorial_note_names_step_3_text: m.tutorial_note_names_step_3_text,
	tutorial_note_names_step_4_text: m.tutorial_note_names_step_4_text,
	tutorial_intervals_step_1_text: m.tutorial_intervals_step_1_text,
	tutorial_intervals_step_2_text: m.tutorial_intervals_step_2_text,
	tutorial_intervals_step_3_text: m.tutorial_intervals_step_3_text,
	tutorial_intervals_step_4_text: m.tutorial_intervals_step_4_text
};

export function textBlockContent(block: Extract<Block, { kind: 'text' }>): string {
	if (block.messageKey) {
		const localized = textBlockLookup[block.messageKey];
		if (localized) return localized();
	}
	return block.content;
}

const progressStatusLookup: Record<ProgressStatus, () => string> = {
	'not-started': m.tutorial_status_not_started,
	'in-progress': m.tutorial_status_in_progress,
	done: m.tutorial_status_done
};

export function progressStatusLabel(status: ProgressStatus): string {
	return progressStatusLookup[status]();
}

const activityStatusLookup: Record<ActivityStatus, () => string> = {
	'not-started': m.tutorial_status_not_started,
	'in-progress': m.tutorial_status_in_progress,
	done: m.tutorial_status_done,
	visited: m.activity_status_visited
};

export function activityStatusLabel(activity: Activity, status: ActivityStatus): string {
	if (activity.kind === 'explore' && status === 'not-started') {
		return m.activity_status_not_visited();
	}
	return activityStatusLookup[status]();
}

const questionTextLookup: Record<string, () => string> = {
	'vibration-q1': m.mini_quiz_vibration_q1,
	'vibration-q2': m.mini_quiz_vibration_q2,
	'note-names-q1': m.mini_quiz_note_names_q1,
	'note-names-q2': m.mini_quiz_note_names_q2,
	'note-names-q3': m.mini_quiz_note_names_q3,
	'intervals-q1': m.mini_quiz_intervals_q1,
	'intervals-q2': m.mini_quiz_intervals_q2,
	'intervals-q3': m.mini_quiz_intervals_q3
};

const optionTextLookup: Record<string, () => string> = {
	'vibration-q1:pushes-air': m.mini_quiz_vibration_q1_pushes_air,
	'vibration-q1:leaves-air-still': m.mini_quiz_vibration_q1_leaves_air_still,
	'vibration-q1:removes-air': m.mini_quiz_vibration_q1_removes_air,
	'vibration-q2:higher-pitch': m.mini_quiz_vibration_q2_higher_pitch,
	'vibration-q2:lower-pitch': m.mini_quiz_vibration_q2_lower_pitch,
	'vibration-q2:same-pitch': m.mini_quiz_vibration_q2_same_pitch,
	'intervals-q2:major-third': m.mini_quiz_intervals_q2_major_third,
	'intervals-q2:minor-third': m.mini_quiz_intervals_q2_minor_third,
	'intervals-q2:perfect-fourth': m.mini_quiz_intervals_q2_perfect_fourth,
	'intervals-q3:minor-sixth': m.mini_quiz_intervals_q3_minor_sixth,
	'intervals-q3:major-sixth': m.mini_quiz_intervals_q3_major_sixth,
	'intervals-q3:minor-third': m.mini_quiz_intervals_q3_minor_third
};

export function questionText(question: Question): string {
	return questionTextLookup[question.id]?.() ?? question.statement.text ?? question.id;
}

export function questionOptions(question: Question): ChoiceOption[] {
	const payload = question.statement.payload as { options?: ChoiceOption[] } | undefined;
	return payload?.options ?? [];
}

export function optionText(question: Question, option: ChoiceOption): string {
	return optionTextLookup[`${question.id}:${option.id}`]?.() ?? option.text;
}

const quizAnswerLookup: Record<string, () => string> = {
	higher: m.quiz_answer_higher,
	lower: m.quiz_answer_lower,
	equal: m.quiz_answer_equal
};

export function quizAnswerLabel(value: unknown): string {
	if (typeof value === 'string' && quizAnswerLookup[value]) {
		return quizAnswerLookup[value]();
	}
	if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
		return String(value);
	}
	return '';
}

export function noteLabel(note: NoteInfo, options: { octave?: boolean } = {}): string {
	return options.octave === false ? note.name : `${note.name}${note.octave}`;
}

const intervalLabelLookup: Record<string, () => string> = {
	'perfect-unison': m.interval_label_perfect_unison,
	'perfect-fourth': m.interval_label_perfect_fourth,
	'perfect-fifth': m.interval_label_perfect_fifth,
	'perfect-octave': m.interval_label_perfect_octave,
	'major-second': m.interval_label_major_second,
	'minor-second': m.interval_label_minor_second,
	'major-third': m.interval_label_major_third,
	'minor-third': m.interval_label_minor_third,
	'major-sixth': m.interval_label_major_sixth,
	'minor-sixth': m.interval_label_minor_sixth,
	'major-seventh': m.interval_label_major_seventh,
	'minor-seventh': m.interval_label_minor_seventh,
	'augmented-unison': m.interval_label_augmented_unison,
	'diminished-unison': m.interval_label_diminished_unison,
	'augmented-second': m.interval_label_augmented_second,
	'diminished-second': m.interval_label_diminished_second,
	'augmented-third': m.interval_label_augmented_third,
	'diminished-third': m.interval_label_diminished_third,
	'augmented-fourth': m.interval_label_augmented_fourth,
	'diminished-fourth': m.interval_label_diminished_fourth,
	'augmented-fifth': m.interval_label_augmented_fifth,
	'diminished-fifth': m.interval_label_diminished_fifth,
	'augmented-sixth': m.interval_label_augmented_sixth,
	'diminished-sixth': m.interval_label_diminished_sixth,
	'augmented-seventh': m.interval_label_augmented_seventh,
	'diminished-seventh': m.interval_label_diminished_seventh,
	'augmented-octave': m.interval_label_augmented_octave,
	'diminished-octave': m.interval_label_diminished_octave
};

export function intervalNatureLabel(nature: IntervalNature): string {
	const id = intervalNatureId(nature);
	return (intervalLabelLookup[id] ?? (() => fallbackIntervalNatureLabel(nature)))();
}
