import type { Section } from '#lib/domain/catalog.ts';

export const contentSections = [
	{
		id: 'sound-acoustics',
		title: 'Sound & acoustics',
		titleKey: 'topic_sound_acoustics',
		explore: [
			{
				id: 'explore-interference',
				titleKey: 'activity_explore_interference',
				descriptionKey: 'explore_interference_description',
				layer: 'physical',
				toolId: 'interference',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-timbre',
				titleKey: 'activity_explore_timbre',
				descriptionKey: 'explore_timbre_description',
				layer: 'physical',
				toolId: 'timbre',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-sound-lab',
				titleKey: 'explore_sound_lab_title',
				descriptionKey: 'explore_sound_lab_description',
				layer: 'physical',
				toolId: 'sound-lab',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-frequency',
				titleKey: 'activity_explore_frequency',
				descriptionKey: 'explore_frequency_description',
				layer: 'physical',
				toolId: 'frequency',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-sound-colour',
				titleKey: 'explore_sound_colour_title',
				descriptionKey: 'explore_sound_colour_description',
				layer: 'physical',
				toolId: 'sound-lab',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-sound-properties',
				titleKey: 'explore_sound_properties_title',
				descriptionKey: 'explore_sound_properties_description',
				layer: 'physical',
				toolId: 'sound-properties',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-volume',
				titleKey: 'explore_volume_title',
				descriptionKey: 'explore_volume_description',
				layer: 'physical',
				toolId: 'sound-properties',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-waveform',
				titleKey: 'explore_waveform_title',
				descriptionKey: 'explore_waveform_description',
				layer: 'physical',
				toolId: 'sound-lab',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-hearing-range',
				titleKey: 'explore_hearing_range_title',
				descriptionKey: 'explore_hearing_range_description',
				layer: 'psychoacoustic',
				toolId: 'hearing-range',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'audio']
				}
			},
			{
				id: 'explore-frequency-perception',
				titleKey: 'explore_frequency_perception_title',
				descriptionKey: 'explore_frequency_perception_description',
				layer: 'psychoacoustic',
				toolId: 'hearing-range',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'audio']
				}
			},
			{
				id: 'explore-simultaneous-frequencies',
				titleKey: 'explore_simultaneous_frequencies_title',
				descriptionKey: 'explore_simultaneous_frequencies_description',
				layer: 'psychoacoustic',
				toolId: 'sound-lab',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-harmonics',
				titleKey: 'explore_harmonics_title',
				descriptionKey: 'explore_harmonics_description',
				layer: 'physical',
				toolId: 'sound-lab',
				requiresNotation: false,
				representations: {
					default: 'spectrum',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-strings',
				titleKey: 'explore_strings_title',
				descriptionKey: 'explore_strings_description',
				layer: 'physical',
				toolId: 'string-experiment',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'audio']
				}
			},
			{
				id: 'explore-interference-beating',
				titleKey: 'explore_interference_beating_title',
				descriptionKey: 'explore_interference_beating_description',
				layer: 'physical',
				toolId: 'sound-lab',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'spectrum', 'audio']
				}
			},
			{
				id: 'explore-adsr-envelope',
				titleKey: 'explore_adsr_envelope_title',
				descriptionKey: 'explore_adsr_envelope_description',
				layer: 'physical',
				toolId: 'envelope',
				requiresNotation: false,
				representations: {
					default: 'waveform',
					allowed: ['waveform', 'audio']
				}
			}
		],
		quiz: {
			id: 'quiz-sound-acoustics-recap',
			sectionId: 'sound-acoustics',
			titleKey: 'activity_quiz_sound_acoustics_recap',
			descriptionKey: 'quiz_recap_description',
			layer: 'psychoacoustic',
			requiresNotation: false
		},
		defaultExpanded: true
	},
	{
		id: 'notes',
		title: 'Notes',
		titleKey: 'section_notes',
		quiz: {
			id: 'quiz-notes-notation-recap',
			sectionId: 'notes',
			titleKey: 'activity_quiz_notes_notation_recap',
			descriptionKey: 'quiz_recap_description',
			layer: 'cultural',
			tradition: 'western-common-practice',
			requiresNotation: false
		},
		defaultExpanded: true,
		explore: [
			{
				id: 'explore-note-representations',
				titleKey: 'activity_explore_note_representations',
				descriptionKey: 'explore_note_representations_description',
				layer: 'cultural',
				toolId: 'note-names',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'grid', 'staff', 'degrees']
				}
			},
			{
				id: 'explore-note-names',
				titleKey: 'activity_explore_note_names',
				descriptionKey: 'explore_note_names_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'note-names',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'grid']
				}
			}
		]
	},
	{
		id: 'rhythm-meter',
		title: 'Rhythm & meter',
		titleKey: 'topic_rhythm_meter',
		explore: [
			{
				id: 'explore-rhythm-lab',
				titleKey: 'explore_rhythm_lab_title',
				descriptionKey: 'explore_rhythm_lab_description',
				layer: 'physical',
				toolId: 'rhythm-lab',
				requiresNotation: false,
				representations: {
					default: 'grid',
					allowed: ['grid']
				}
			},
			{
				id: 'explore-rhythm-tracks',
				titleKey: 'explore_rhythm_tracks_title',
				descriptionKey: 'explore_rhythm_tracks_description',
				layer: 'physical',
				toolId: 'rhythm-tracks',
				requiresNotation: false,
				representations: {
					default: 'grid',
					allowed: ['grid']
				}
			},
			{
				id: 'explore-rhythm-duration',
				titleKey: 'explore_rhythm_duration_title',
				descriptionKey: 'explore_rhythm_duration_description',
				layer: 'physical',
				toolId: 'rhythm-duration',
				requiresNotation: false,
				representations: {
					default: 'grid',
					allowed: ['grid']
				}
			},
			{
				id: 'explore-rhythm-tempo',
				titleKey: 'explore_rhythm_tempo_title',
				descriptionKey: 'explore_rhythm_tempo_description',
				layer: 'physical',
				toolId: 'rhythm-tempo',
				requiresNotation: false,
				representations: {
					default: 'grid',
					allowed: ['grid']
				}
			},
			{
				id: 'explore-rhythm-measure',
				titleKey: 'explore_rhythm_measure_title',
				descriptionKey: 'explore_rhythm_measure_description',
				layer: 'physical',
				toolId: 'rhythm-measure',
				requiresNotation: false,
				representations: {
					default: 'grid',
					allowed: ['grid']
				}
			},
			{
				id: 'explore-rhythm-values',
				titleKey: 'explore_rhythm_values_title',
				descriptionKey: 'explore_rhythm_values_description',
				layer: 'physical',
				toolId: 'rhythm-values',
				requiresNotation: false,
				representations: {
					default: 'grid',
					allowed: ['grid']
				}
			}
		],
		quiz: {
			id: 'quiz-rhythm-meter-recap',
			sectionId: 'rhythm-meter',
			titleKey: 'rhythm_section_quiz_title',
			descriptionKey: 'rhythm_section_quiz_description',
			requiresNotation: false
		},
		defaultExpanded: true
	},
	{
		id: 'intervals-section',
		title: 'Intervals',
		titleKey: 'topic_intervals',
		quiz: {
			id: 'quiz-intervals-recap',
			sectionId: 'intervals-section',
			titleKey: 'activity_quiz_intervals_recap',
			descriptionKey: 'quiz_recap_description',
			layer: 'cultural',
			tradition: 'western-common-practice',
			requiresNotation: false
		},
		explore: [
			{
				id: 'explore-interval-identification',
				titleKey: 'activity_explore_interval_identification',
				descriptionKey: 'explore_interval_identification_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'interval-identification',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege']
				}
			},
			{
				id: 'explore-interval-construction',
				titleKey: 'activity_explore_interval_construction',
				descriptionKey: 'explore_interval_construction_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'interval-construction',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'chromatic-circle', 'solfege']
				}
			}
		]
	},
	{
		id: 'scales-keys',
		title: 'Scales & keys',
		titleKey: 'topic_scales_keys',
		explore: [
			{
				id: 'explore-scales',
				titleKey: 'scales_explore_section_title',
				descriptionKey: 'scales_explore_section_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'note-names',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'grid', 'degrees']
				}
			},
			{
				id: 'explore-major-scale',
				titleKey: 'scales_explore_major_title',
				descriptionKey: 'scales_explore_major_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'note-names',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'grid', 'degrees']
				}
			}
		],
		quiz: {
			id: 'quiz-scales-keys-recap',
			sectionId: 'scales-keys',
			titleKey: 'scales_section_quiz_title',
			descriptionKey: 'scales_section_quiz_description',
			requiresNotation: false
		}
	},
	{
		id: 'chords-section',
		title: 'Chords',
		titleKey: 'topic_chords',
		quiz: {
			id: 'quiz-chords-recap',
			sectionId: 'chords-section',
			titleKey: 'activity_quiz_chords_recap',
			descriptionKey: 'quiz_recap_description',
			layer: 'cultural',
			tradition: 'western-common-practice',
			requiresNotation: false
		},
		explore: [
			{
				id: 'explore-chords',
				titleKey: 'activity_explore_chords',
				descriptionKey: 'explore_chords_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'chords',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'audio']
				}
			}
		]
	},
	{
		id: 'harmony-progressions',
		title: 'Harmony & progressions',
		titleKey: 'topic_harmony_progressions',
		explore: [
			{
				id: 'explore-harmony',
				titleKey: 'harmony_explore_section_title',
				descriptionKey: 'harmony_explore_section_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'chords',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'audio']
				}
			},
			{
				id: 'explore-chords-in-key',
				titleKey: 'harmony_explore_chords_title',
				descriptionKey: 'harmony_explore_chords_description',
				layer: 'cultural',
				tradition: 'western-common-practice',
				toolId: 'chords',
				requiresNotation: false,
				representations: {
					default: 'keyboard',
					allowed: ['keyboard', 'staff', 'degrees', 'audio']
				}
			}
		],
		quiz: {
			id: 'quiz-harmony-progressions-recap',
			sectionId: 'harmony-progressions',
			titleKey: 'harmony_section_quiz_title',
			descriptionKey: 'harmony_section_quiz_description',
			requiresNotation: false
		}
	}
] satisfies Section[];
