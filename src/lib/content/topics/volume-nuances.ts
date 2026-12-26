import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'volume-nuances',
	parentId: 'notes',

	titleKey: 'topic_volume_nuances',
	draft: true,
	activity: {
		id: 'activity-volume-nuances',
		titleKey: 'activity_volume_nuances_title',
		descriptionKey: 'activity_volume_nuances_description',
		layer: 'psychoacoustic',
		requiresNotation: false
	},
	steps: [
		{
			id: 'volume-nuances-explore',
			title: {
				messageKey: 'notes_volume_step_explore_title'
			},
			body: {
				messageKey: 'notes_volume_step_explore_body'
			},
			instruction: {
				messageKey: 'notes_volume_step_explore_instruction'
			},
			blocks: [
				{
					kind: 'volume-nuances',
					initialAmplitude: 0.58,
					noteId: 'A4'
				}
			],
			representations: ['audio', 'waveform']
		},
		{
			id: 'volume-nuances-practice',
			title: {
				messageKey: 'notes_volume_step_practice_title'
			},
			body: {
				messageKey: 'notes_volume_step_practice_body'
			},
			instruction: {
				messageKey: 'notes_volume_step_practice_instruction'
			},
			blocks: [
				{
					kind: 'volume-nuances',
					initialAmplitude: 0.15,
					noteId: 'A4'
				}
			],
			representations: ['audio', 'waveform'],
			checkpoint: {
				question: {
					topicId: 'volume-nuances',
					layer: 'psychoacoustic',
					perception: 'hear',
					production: 'name',
					format: 'identify',
					representations: ['audio', 'waveform'],
					id: 'volume-nuances-practice-checkpoint',
					statement: {
						messageKey: 'notes_volume_ff_prompt'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'very-loud'
					},
					hint: {
						messageKey: 'notes_volume_ff_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'very-soft',

								messageKey: 'notes_volume_option_very_soft'
							},
							{
								id: 'soft',

								messageKey: 'notes_volume_option_soft'
							},
							{
								id: 'moderate',

								messageKey: 'notes_volume_option_moderate'
							},
							{
								id: 'very-loud',

								messageKey: 'notes_volume_option_very_loud'
							}
						]
					}
				}
			}
		}
	],
	quiz: {
		length: 4,
		difficulty: 'medium',
		kind: 'draft',
		questions: [
			{
				topicId: 'volume-nuances',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				representations: ['audio', 'waveform'],
				id: 'volume-nuances-ff',
				statement: {
					messageKey: 'notes_volume_ff_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'very-loud'
				},
				hint: {
					messageKey: 'notes_volume_ff_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'very-soft',

							messageKey: 'notes_volume_option_very_soft'
						},
						{
							id: 'soft',

							messageKey: 'notes_volume_option_soft'
						},
						{
							id: 'moderate',

							messageKey: 'notes_volume_option_moderate'
						},
						{
							id: 'very-loud',

							messageKey: 'notes_volume_option_very_loud'
						}
					]
				}
			},
			{
				topicId: 'volume-nuances',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				representations: ['audio', 'waveform'],
				id: 'volume-nuances-amplitude',
				statement: {
					messageKey: 'notes_volume_amplitude_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'louder'
				},
				hint: {
					messageKey: 'notes_volume_amplitude_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'louder',

							messageKey: 'notes_volume_option_louder'
						},
						{
							id: 'quieter',

							messageKey: 'notes_volume_option_quieter'
						},
						{
							id: 'higher',

							messageKey: 'notes_volume_option_higher'
						},
						{
							id: 'lower',

							messageKey: 'notes_volume_option_lower'
						}
					]
				}
			},
			{
				topicId: 'volume-nuances',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				representations: ['audio', 'waveform'],
				id: 'volume-nuances-softest',
				statement: {
					messageKey: 'notes_volume_softest_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'pp'
				},
				hint: {
					messageKey: 'notes_volume_softest_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'pp',

							messageKey: 'notes_volume_nuance_pp'
						},
						{
							id: 'p',

							messageKey: 'notes_volume_nuance_p'
						},
						{
							id: 'mf',

							messageKey: 'notes_volume_nuance_mf'
						},
						{
							id: 'ff',

							messageKey: 'notes_volume_nuance_ff'
						}
					]
				}
			},
			{
				topicId: 'volume-nuances',
				layer: 'psychoacoustic',
				perception: 'hear',
				production: 'name',
				format: 'identify',
				representations: ['audio', 'waveform'],
				id: 'volume-nuances-louder-than-mf',
				statement: {
					messageKey: 'notes_volume_louder_mf_prompt'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'f'
				},
				hint: {
					messageKey: 'notes_volume_louder_mf_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'pp',

							messageKey: 'notes_volume_nuance_pp'
						},
						{
							id: 'p',

							messageKey: 'notes_volume_nuance_p'
						},
						{
							id: 'mp',

							messageKey: 'notes_volume_nuance_mp'
						},
						{
							id: 'f',

							messageKey: 'notes_volume_nuance_f'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
