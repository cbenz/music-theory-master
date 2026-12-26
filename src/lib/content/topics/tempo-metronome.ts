import type { TopicContentModule } from '#lib/domain/content-module.ts';

export default {
	id: 'tempo-metronome',
	parentId: 'rhythm-meter',
	title: 'rhythm_topic_tempo_metronome',
	titleKey: 'rhythm_topic_tempo_metronome',
	draft: true,
	activity: {
		id: 'activity-tempo-metronome',
		titleKey: 'rhythm_topic_tempo_metronome',
		descriptionKey: 'rhythm_activity_tempo_metronome_description',
		layer: 'physical',
		requiresNotation: false
	},
	steps: [
		{
			id: 'tempo-set',
			title: {
				messageKey: 'rhythm_step_tempo_title'
			},
			body: {
				messageKey: 'rhythm_step_tempo_body'
			},
			instruction: {
				messageKey: 'rhythm_step_tempo_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-metronome',
					tempo: 60,
					minTempo: 40,
					maxTempo: 200,
					beats: 4
				}
			],
			representations: ['grid'],
			representationLessons: [
				{
					representation: 'grid',
					mode: 'read'
				}
			],
			checkpoint: {
				action: {
					minInteractions: 1
				}
			}
		},
		{
			id: 'tempo-seconds',
			title: {
				messageKey: 'rhythm_step_tempo_seconds_title'
			},
			body: {
				messageKey: 'rhythm_step_tempo_seconds_body'
			},
			instruction: {
				messageKey: 'rhythm_step_tempo_seconds_instruction'
			},
			blocks: [
				{
					kind: 'rhythm-metronome',
					tempo: 120,
					minTempo: 40,
					maxTempo: 200,
					beats: 4
				}
			],
			representations: ['grid'],
			representationLessons: [
				{
					representation: 'grid',
					mode: 'manipulate'
				}
			],
			checkpoint: {
				action: {
					minInteractions: 1
				},
				question: {
					id: 'tempo-seconds-checkpoint',
					topicId: 'tempo-metronome',
					layer: 'physical',
					perception: 'read',
					production: 'name',
					format: 'identify',
					statement: {
						messageKey: 'rhythm_q_tempo_60_seconds'
					},
					expectedAnswer: {
						type: 'number',
						value: 1
					},
					representations: ['grid'],
					parameters: {
						kind: 'number',
						min: 0,
						max: 20,
						step: 0.1,
						unit: 's'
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
				id: 'rhythm-tempo-q1',
				topicId: 'tempo-metronome',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tempo_60_seconds'
				},
				expectedAnswer: {
					type: 'number',
					value: 1
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 's'
				}
			},
			{
				id: 'rhythm-tempo-q2',
				topicId: 'tempo-metronome',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tempo_120_seconds'
				},
				expectedAnswer: {
					type: 'number',
					value: 0.5
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 's'
				}
			},
			{
				id: 'rhythm-tempo-q3',
				topicId: 'tempo-metronome',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tempo_meaning'
				},
				expectedAnswer: {
					type: 'choice',
					value: 'one-beat-per-second'
				},
				representations: ['grid'],
				parameters: {
					kind: 'choice',
					options: [
						{
							id: 'one-beat-per-second',
							text: 'One beat per second',
							messageKey: 'rhythm_option_one_beat_per_second'
						},
						{
							id: 'two-beats-per-second',
							text: 'Two beats per second',
							messageKey: 'rhythm_option_two_beats_per_second'
						},
						{
							id: 'one-beat-per-minute',
							text: 'One beat per minute',
							messageKey: 'rhythm_option_one_beat_per_minute'
						}
					]
				}
			},
			{
				id: 'rhythm-tempo-q4',
				topicId: 'tempo-metronome',
				layer: 'physical',
				perception: 'read',
				production: 'name',
				format: 'identify',
				statement: {
					messageKey: 'rhythm_q_tempo_90_beats_in_2s'
				},
				expectedAnswer: {
					type: 'number',
					value: 3
				},
				representations: ['grid'],
				parameters: {
					kind: 'number',
					min: 0,
					max: 20,
					step: 0.1,
					unit: 'beats'
				}
			}
		]
	}
} satisfies TopicContentModule;
