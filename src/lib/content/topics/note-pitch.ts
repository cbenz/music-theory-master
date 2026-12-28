import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-pitch',
	parentId: 'notes',

	titleKey: 'topic_note_pitch',
	draft: true,
	activity: {
		id: 'activity-note-pitch',
		titleKey: 'activity_note_pitch_title',
		descriptionKey: 'activity_note_pitch_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		keyboardNoteNames: false
	},
	steps: [
		{
			id: 'note-pitch-pitch-class-slider',
			title: {
				messageKey: 'notes_note_pitch_step_slider_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_slider_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_slider_instruction'
			},
			blocks: [
				{
					kind: 'pitch-class-slider'
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				action: {
					pitchClassCount: 12
				}
			}
		},
		{
			id: 'note-pitch-octave-match',
			title: {
				messageKey: 'notes_note_pitch_step_octave_title'
			},
			body: {
				messageKey: 'notes_note_pitch_step_octave_body'
			},
			instruction: {
				messageKey: 'notes_note_pitch_step_octave_instruction'
			},
			blocks: [
				{
					kind: 'octave-match-sliders',
					referenceNoteId: 'C4'
				}
			],
			representations: ['keyboard', 'audio'],
			checkpoint: {
				action: {
					octaveMatch: {
						referenceNoteId: 'C4',
						semitones: 12
					}
				}
			}
		}
	],
	quiz: {
		length: 1,
		difficulty: 'easy',
		kind: 'draft',
		questions: [
			{
				id: 'note-pitch-higher-C4-A4',
				topicId: 'note-pitch',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_pitch_quiz_higher_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'A4'
				},
				representations: ['keyboard'],
				hint: {
					messageKey: 'notes_note_pitch_quiz_higher_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'C4',
							messageKey: 'content_opt_c4_aaa025b3'
						},
						{
							id: 'A4',
							messageKey: 'content_opt_a4_de69a629'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
