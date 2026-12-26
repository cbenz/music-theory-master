import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'note-length',
	parentId: 'notes',
	title: 'Note length',
	titleKey: 'topic_note_length',
	draft: true,
	activity: {
		id: 'activity-note-length',
		titleKey: 'activity_note_length_title',
		descriptionKey: 'activity_note_length_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'note-length-explore',
			title: {
				messageKey: 'notes_note_length_step_explore_title'
			},
			body: {
				messageKey: 'notes_note_length_step_explore_body'
			},
			instruction: {
				messageKey: 'notes_note_length_step_explore_instruction'
			},
			blocks: [
				{
					kind: 'note-length-slider',
					minSeconds: 0.1,
					maxSeconds: 4,
					initialSeconds: 1
				}
			],
			representations: ['keyboard', 'audio']
		},
		{
			id: 'note-length-seconds',
			title: {
				messageKey: 'notes_note_length_step_seconds_title'
			},
			body: {
				messageKey: 'notes_note_length_step_seconds_body'
			},
			instruction: {
				messageKey: 'notes_note_length_step_seconds_instruction'
			},
			blocks: [
				{
					kind: 'note-length-slider',
					minSeconds: 0.1,
					maxSeconds: 4,
					initialSeconds: 2
				}
			],
			representations: ['keyboard', 'grid', 'audio'],
			checkpoint: {
				question: {
					id: 'note-length-seconds-checkpoint',
					topicId: 'note-length',
					layer: 'psychoacoustic',
					perception: 'read',
					production: 'designate',
					format: 'discriminate',
					statement: {
						messageKey: 'notes_note_length_short_long_prompt'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'longer'
					},
					representations: ['keyboard', 'audio'],
					hint: {
						messageKey: 'notes_note_length_short_long_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'longer',
								messageKey: 'notes_note_length_option_longer'
							},
							{
								id: 'shorter',
								messageKey: 'notes_note_length_option_shorter'
							}
						]
					}
				}
			}
		}
	],
	quiz: {
		length: 6,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				id: 'note-length-short-long',
				topicId: 'note-length',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'designate',
				format: 'discriminate',
				statement: {
					messageKey: 'notes_note_length_short_long_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'longer'
				},
				representations: ['keyboard', 'audio'],
				hint: {
					messageKey: 'notes_note_length_short_long_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'longer',
							messageKey: 'notes_note_length_option_longer'
						},
						{
							id: 'shorter',
							messageKey: 'notes_note_length_option_shorter'
						}
					]
				}
			},
			{
				id: 'note-length-choice-seconds',
				topicId: 'note-length',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_length_choice_prompt',
					payload: {
						beats: 2,
						bpm: 60
					}
				},
				expectedAnswer: {
					type: 'choice',
					value: '2'
				},
				representations: ['keyboard', 'audio'],
				hint: {
					messageKey: 'notes_note_length_seconds_hint'
				},
				parameters: {
					kind: 'choice',
					beats: 2,
					bpm: 60,
					messageParams: {
						beats: 2,
						bpm: 60
					},
					options: [
						{
							id: '1',
							messageKey: 'notes_note_length_option_seconds_1'
						},
						{
							id: '2',
							messageKey: 'notes_note_length_option_seconds_2'
						},
						{
							id: '4',
							messageKey: 'notes_note_length_option_seconds_4'
						}
					]
				}
			},
			{
				id: 'note-length-3-60',
				topicId: 'note-length',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_length_seconds_prompt',
					payload: {
						beats: 3,
						bpm: 60
					}
				},
				expectedAnswer: {
					type: 'number',
					value: 3
				},
				representations: ['keyboard', 'audio'],
				hint: {
					messageKey: 'notes_note_length_seconds_hint'
				},
				parameters: {
					kind: 'number',
					min: 0,
					max: 16,
					unit: 's',
					beats: 3,
					bpm: 60,
					messageParams: {
						beats: 3,
						bpm: 60
					}
				}
			},
			{
				id: 'note-length-2-60',
				topicId: 'note-length',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_length_seconds_prompt',
					payload: {
						beats: 2,
						bpm: 60
					}
				},
				expectedAnswer: {
					type: 'number',
					value: 2
				},
				representations: ['keyboard', 'audio'],
				hint: {
					messageKey: 'notes_note_length_seconds_hint'
				},
				parameters: {
					kind: 'number',
					min: 0,
					max: 16,
					unit: 's',
					beats: 2,
					bpm: 60,
					messageParams: {
						beats: 2,
						bpm: 60
					}
				}
			},
			{
				id: 'note-length-2-120',
				topicId: 'note-length',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_length_seconds_prompt',
					payload: {
						beats: 2,
						bpm: 120
					}
				},
				expectedAnswer: {
					type: 'number',
					value: 1
				},
				representations: ['keyboard', 'audio'],
				hint: {
					messageKey: 'notes_note_length_seconds_hint'
				},
				parameters: {
					kind: 'number',
					min: 0,
					max: 16,
					unit: 's',
					beats: 2,
					bpm: 120,
					messageParams: {
						beats: 2,
						bpm: 120
					}
				}
			},
			{
				id: 'note-length-4-120',
				topicId: 'note-length',
				layer: 'psychoacoustic',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'notes_note_length_seconds_prompt',
					payload: {
						beats: 4,
						bpm: 120
					}
				},
				expectedAnswer: {
					type: 'number',
					value: 2
				},
				representations: ['keyboard', 'audio'],
				hint: {
					messageKey: 'notes_note_length_seconds_hint'
				},
				parameters: {
					kind: 'number',
					min: 0,
					max: 16,
					unit: 's',
					beats: 4,
					bpm: 120,
					messageParams: {
						beats: 4,
						bpm: 120
					}
				}
			}
		]
	}
} satisfies TopicContentModule;
