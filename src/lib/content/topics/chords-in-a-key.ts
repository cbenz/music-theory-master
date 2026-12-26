import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'chords-in-a-key',
	parentId: 'harmony-progressions',
	title: 'Chords in a key',
	titleKey: 'harmony_topic_chords_in_a_key',
	draft: true,
	activity: {
		id: 'activity-chords-in-a-key',
		titleKey: 'harmony_activity_chords_in_a_key_title',
		descriptionKey: 'harmony_activity_chords_in_a_key_description',
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false
	},
	steps: [
		{
			id: 'chords-in-key-triad',
			title: {
				messageKey: 'harmony_step_triad_title'
			},
			body: {
				messageKey: 'harmony_step_triad_body'
			},
			instruction: {
				messageKey: 'harmony_step_triad_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					notes: ['C4', 'E4', 'G4', 'A4', 'B4']
				},
				{
					kind: 'chord',
					symbol: 'C'
				}
			],
			representations: ['keyboard', 'grid', 'degrees'],
			checkpoint: {
				action: {
					requiredNotes: ['C4'],
					minDistinctNotes: 3
				},
				question: {
					id: 'chords-in-key-triad-checkpoint',
					topicId: 'chords-in-a-key',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'harmony_q_chord_degree_one'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'c-major'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'harmony_q_chord_degree_one_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'c-major',
								text: 'C major',
								messageKey: 'harmony_option_c_major'
							},
							{
								id: 'd-minor',
								text: 'D minor',
								messageKey: 'harmony_option_d_minor'
							},
							{
								id: 'g-major',
								text: 'G major',
								messageKey: 'harmony_option_g_major'
							}
						]
					}
				}
			}
		},
		{
			id: 'chords-in-key-progression',
			title: {
				messageKey: 'harmony_step_progression_title'
			},
			body: {
				messageKey: 'harmony_step_progression_body'
			},
			instruction: {
				messageKey: 'harmony_step_progression_instruction'
			},
			blocks: [
				{
					kind: 'note-playground',
					notes: ['C4', 'E4', 'G4', 'F4', 'A4']
				},
				{
					kind: 'chord',
					symbol: 'G'
				}
			],
			representations: ['keyboard', 'degrees'],
			checkpoint: {
				action: {
					requiredNotes: ['G4'],
					minDistinctNotes: 2
				},
				question: {
					id: 'chords-in-key-progression-checkpoint',
					topicId: 'chords-in-a-key',
					layer: 'cultural',
					tradition: 'western-common-practice',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'harmony_q_chord_degree_six'
					},
					expectedAnswer: {
						type: 'choice',
						value: 'a-minor'
					},
					representations: ['keyboard', 'degrees'],
					hint: {
						messageKey: 'harmony_q_chord_degree_six_hint'
					},
					parameters: {
						kind: 'choice',
						options: [
							{
								id: 'e-minor',
								text: 'E minor',
								messageKey: 'harmony_option_e_minor'
							},
							{
								id: 'a-minor',
								text: 'A minor',
								messageKey: 'harmony_option_a_minor'
							},
							{
								id: 'b-diminished',
								text: 'B diminished',
								messageKey: 'harmony_option_b_diminished'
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
				id: 'chords-in-key-degree-one',
				topicId: 'chords-in-a-key',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_chord_degree_one'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'c-major'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_chord_degree_one_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'c-major',
							text: 'C major',
							messageKey: 'harmony_option_c_major'
						},
						{
							id: 'd-minor',
							text: 'D minor',
							messageKey: 'harmony_option_d_minor'
						},
						{
							id: 'g-major',
							text: 'G major',
							messageKey: 'harmony_option_g_major'
						}
					]
				}
			},
			{
				id: 'chords-in-key-degree-five',
				topicId: 'chords-in-a-key',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_chord_degree_five'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'g-major'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_chord_degree_five_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'f-major',
							text: 'F major',
							messageKey: 'harmony_option_f_major'
						},
						{
							id: 'g-major',
							text: 'G major',
							messageKey: 'harmony_option_g_major'
						},
						{
							id: 'a-minor',
							text: 'A minor',
							messageKey: 'harmony_option_a_minor'
						}
					]
				}
			},
			{
				id: 'chords-in-key-degree-six',
				topicId: 'chords-in-a-key',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_chord_degree_six'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'a-minor'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_chord_degree_six_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'e-minor',
							text: 'E minor',
							messageKey: 'harmony_option_e_minor'
						},
						{
							id: 'a-minor',
							text: 'A minor',
							messageKey: 'harmony_option_a_minor'
						},
						{
							id: 'b-diminished',
							text: 'B diminished',
							messageKey: 'harmony_option_b_diminished'
						}
					]
				}
			},
			{
				id: 'chords-in-key-degree-four',
				topicId: 'chords-in-a-key',
				layer: 'cultural',
				tradition: 'western-common-practice',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'harmony_q_chord_degree_four'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'f-major'
				},
				representations: ['keyboard', 'degrees'],
				hint: {
					messageKey: 'harmony_q_chord_degree_four_hint'
				},
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'f-major',
							text: 'F major',
							messageKey: 'harmony_option_f_major'
						},
						{
							id: 'g-major',
							text: 'G major',
							messageKey: 'harmony_option_g_major'
						},
						{
							id: 'c-major',
							text: 'C major',
							messageKey: 'harmony_option_c_major'
						}
					]
				}
			}
		]
	}
} satisfies TopicContentModule;
