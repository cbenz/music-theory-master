import { m } from '#lib/paraglide/messages.js';
import { parseChordAnswerKey } from '#lib/domain/index.ts';
import {
	intervalNatureFromId,
	intervalNatureId,
	intervalNatureLabel as fallbackIntervalNatureLabel
} from '#lib/domain/index.ts';
import type {
	Activity,
	ActivityKind,
	ActivityStatus,
	Block,
	ChordNote,
	ChordType,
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
	'explore-chords': m.activity_explore_chords,
	'tutorial-chords': m.activity_tutorial_chords,
	'quiz-chords-identify-1': m.activity_quiz_chords_identify_1,
	'quiz-chords-identify-2': m.activity_quiz_chords_identify_2,
	'quiz-chords-construct-1': m.activity_quiz_chords_construct_1,
	'quiz-chords-construct-2': m.activity_quiz_chords_construct_2,
	'quiz-chords-fix-1': m.activity_quiz_chords_fix_1,
	'quiz-chords-fix-2': m.activity_quiz_chords_fix_2,
	'quiz-chords-recap': m.activity_quiz_chords_recap,
	'tutorial-intervals': m.activity_tutorial_intervals,
	'explore-interval-identification': m.activity_explore_interval_identification,
	'explore-interval-construction': m.activity_explore_interval_construction,
	'quiz-intervals-identify-1': m.activity_quiz_intervals_identify_1,
	'quiz-intervals-identify-2': m.activity_quiz_intervals_identify_2,
	'quiz-intervals-identify-3': m.activity_quiz_intervals_identify_3,
	'quiz-intervals-construct-1': m.activity_quiz_intervals_construct_1,
	'quiz-intervals-construct-2': m.activity_quiz_intervals_construct_2,
	'quiz-intervals-construct-3': m.activity_quiz_intervals_construct_3,
	'quiz-intervals-compare-1': m.activity_quiz_intervals_compare_1,
	'quiz-intervals-compare-2': m.activity_quiz_intervals_compare_2,
	'quiz-intervals-compare-3': m.activity_quiz_intervals_compare_3,
	'quiz-intervals-recap': m.activity_quiz_intervals_recap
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
	'tutorial-chords': m.tutorial_chords_description,
	'explore-chords': m.explore_chords_description,
	'quiz-chords-identify-1': m.quiz_chords_identify_description,
	'quiz-chords-identify-2': m.quiz_chords_identify_description,
	'quiz-chords-construct-1': m.quiz_chords_construct_description,
	'quiz-chords-construct-2': m.quiz_chords_construct_description,
	'quiz-chords-fix-1': m.quiz_chords_fix_description,
	'quiz-chords-fix-2': m.quiz_chords_fix_description,
	'quiz-chords-recap': m.quiz_recap_description,
	'tutorial-intervals': m.tutorial_intervals_description,
	'explore-interval-identification': m.explore_interval_identification_description,
	'explore-interval-construction': m.explore_interval_construction_description,
	'quiz-intervals-identify-1': m.quiz_intervals_identify_description,
	'quiz-intervals-identify-2': m.quiz_intervals_identify_description,
	'quiz-intervals-identify-3': m.quiz_intervals_identify_description,
	'quiz-intervals-construct-1': m.quiz_intervals_construct_description,
	'quiz-intervals-construct-2': m.quiz_intervals_construct_description,
	'quiz-intervals-construct-3': m.quiz_intervals_construct_description,
	'quiz-intervals-compare-1': m.quiz_intervals_compare_description,
	'quiz-intervals-compare-2': m.quiz_intervals_compare_description,
	'quiz-intervals-compare-3': m.quiz_intervals_compare_description,
	'quiz-intervals-recap': m.quiz_recap_description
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
	tutorial_chords_step_1_text: m.tutorial_chords_step_1_text,
	tutorial_chords_step_2_text: m.tutorial_chords_step_2_text,
	tutorial_chords_step_3_text: m.tutorial_chords_step_3_text,
	tutorial_chords_step_4_text: m.tutorial_chords_step_4_text,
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
	'chords-q1': m.mini_quiz_chords_q1,
	'chords-q2': m.mini_quiz_chords_q2,
	'chords-q3': m.mini_quiz_chords_q3,
	'chords-q4': m.mini_quiz_chords_q4,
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
	'chords-q1:c-e-g': m.mini_quiz_chords_q1_c_e_g,
	'chords-q1:c-eb-g': m.mini_quiz_chords_q1_c_eb_g,
	'chords-q1:c-e-gb': m.mini_quiz_chords_q1_c_e_gb,
	'chords-q2:diminished-fifth': m.mini_quiz_chords_q2_diminished_fifth,
	'chords-q2:perfect-fifth': m.mini_quiz_chords_q2_perfect_fifth,
	'chords-q2:augmented-fifth': m.mini_quiz_chords_q2_augmented_fifth,
	'chords-q3:g7': m.mini_quiz_chords_q3_g7,
	'chords-q3:gmaj7': m.mini_quiz_chords_q3_gmaj7,
	'chords-q3:gm7': m.mini_quiz_chords_q3_gm7,
	'chords-q4:e': m.mini_quiz_chords_q4_e,
	'chords-q4:g': m.mini_quiz_chords_q4_g,
	'chords-q4:c': m.mini_quiz_chords_q4_c,
	'intervals-q2:major-third': m.mini_quiz_intervals_q2_major_third,
	'intervals-q2:minor-third': m.mini_quiz_intervals_q2_minor_third,
	'intervals-q2:perfect-fourth': m.mini_quiz_intervals_q2_perfect_fourth,
	'intervals-q3:minor-sixth': m.mini_quiz_intervals_q3_minor_sixth,
	'intervals-q3:major-sixth': m.mini_quiz_intervals_q3_major_sixth,
	'intervals-q3:minor-third': m.mini_quiz_intervals_q3_minor_third
};

const chordTypeLabelLookup: Record<ChordType, () => string> = {
	major: m.chord_type_major,
	minor: m.chord_type_minor,
	diminished: m.chord_type_diminished,
	augmented: m.chord_type_augmented,
	major7: m.chord_type_major7,
	dominant7: m.chord_type_dominant7,
	minor7: m.chord_type_minor7,
	'half-diminished7': m.chord_type_half_diminished7
};

export function chordTypeLabel(type: ChordType): string {
	return (chordTypeLabelLookup[type] ?? (() => type))();
}

const chordInversionLabelLookup: Record<number, () => string> = {
	0: m.chord_inversion_root,
	1: m.chord_inversion_first,
	2: m.chord_inversion_second,
	3: m.chord_inversion_third
};

export function chordInversionLabel(inversion: number): string {
	return (chordInversionLabelLookup[inversion] ?? (() => String(inversion)))();
}

export function chordNoteLabel(note: Pick<ChordNote, 'spelling' | 'octave'>): string {
	return `${note.spelling}${note.octave}`;
}

export function chordAnswerLabel(key: string): string {
	const parsed = parseChordAnswerKey(key);
	if (!parsed) return key;
	const root = parsed.root.replaceAll('#', '♯').replaceAll('b', '♭');
	return `${root} ${chordTypeLabel(parsed.type)}, ${chordInversionLabel(parsed.inversion)}`;
}

export function questionText(question: Question): string {
	const localized = questionTextLookup[question.id]?.();
	if (localized) return localized;
	const payload = question.statement.payload as
		{ kind?: string; target?: { symbol?: string; inversion?: number } } | undefined;
	if (payload?.kind === 'identify-chord') return m.quiz_prompt_identify_chord();
	if (payload?.kind === 'construct-chord' && payload.target?.symbol) {
		return m.quiz_prompt_construct_chord({
			symbol: payload.target.symbol,
			inversion: chordInversionLabel(payload.target.inversion ?? 0)
		});
	}
	if (payload?.kind === 'fix-chord' && payload.target?.symbol) {
		return m.quiz_prompt_fix_chord({
			symbol: payload.target.symbol,
			inversion: chordInversionLabel(payload.target.inversion ?? 0)
		});
	}
	if (payload?.kind === 'identify-interval') return m.quiz_prompt_identify_interval();
	if (payload?.kind === 'compare-interval') return m.quiz_prompt_compare_intervals();
	if (payload?.kind === 'construct-interval') {
		const intervalPayload = question.statement.payload as {
			kind: 'construct-interval';
			root?: { id?: string };
			natureId?: string;
		};
		const nature = intervalPayload.natureId
			? intervalNatureFromId(intervalPayload.natureId)
			: undefined;
		if (nature && intervalPayload.root?.id) {
			return m.quiz_prompt_construct_interval({
				nature: intervalNatureLabel(nature),
				root: intervalPayload.root.id
			});
		}
	}
	return question.statement.text ?? question.id;
}

export function questionOptions(question: Question): ChoiceOption[] {
	const payload = question.statement.payload as
		| {
				options?: ChoiceOption[];
				kind?: string;
				choices?: Array<{ id: string }>;
		  }
		| undefined;
	if (payload?.options) return payload.options;
	if (payload?.kind === 'construct-interval' && Array.isArray(payload.choices)) {
		return payload.choices.map((note) => ({ id: note.id, text: note.id }));
	}
	return [];
}

export function optionText(question: Question, option: ChoiceOption): string {
	const localized = optionTextLookup[`${question.id}:${option.id}`]?.();
	if (localized) return localized;
	if (parseChordAnswerKey(option.id)) return chordAnswerLabel(option.id);
	const intervalNature = intervalNatureFromId(option.id);
	if (intervalNature) return intervalNatureLabel(intervalNature);
	if (option.id in quizAnswerLookup) return quizAnswerLookup[option.id]();
	return option.text;
}

const quizAnswerLookup: Record<string, () => string> = {
	higher: m.quiz_answer_higher,
	lower: m.quiz_answer_lower,
	larger: m.quiz_answer_larger,
	smaller: m.quiz_answer_smaller,
	equal: m.quiz_answer_equal
};

export function quizAnswerLabel(value: unknown): string {
	if (typeof value === 'string') {
		if (quizAnswerLookup[value]) return quizAnswerLookup[value]();
		if (parseChordAnswerKey(value)) return chordAnswerLabel(value);
		const intervalNature = intervalNatureFromId(value);
		if (intervalNature) return intervalNatureLabel(intervalNature);
		const noteMatch = /^([A-G])(#{1,2}|b{1,2})?(-?\d+)$/.exec(value);
		if (noteMatch) {
			const accidental = (noteMatch[2] ?? '').replaceAll('#', '♯').replaceAll('b', '♭');
			return `${noteMatch[1]}${accidental}${noteMatch[3]}`;
		}
		return value;
	}
	if (Array.isArray(value)) {
		return value.map((item) => quizAnswerLabel(item)).join(' – ');
	}
	if (typeof value === 'number' || typeof value === 'boolean') {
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
