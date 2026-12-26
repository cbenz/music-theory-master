import { describe, expect, it } from 'vitest';
import {
	CANONICAL_REPRESENTATIONS,
	HINT_SCORE_PENALTY,
	PRODUCTIONS,
	QUESTION_FORMATS,
	REPRESENTATION_REGISTRY,
	getRepresentationDefinition,
	getChildSections,
	getChildTopics,
	getSectionDescendantTopics,
	getTopic,
	getTopicPath,
	isRepresentation,
	normalizeRepresentation,
	validateCatalog,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type Topic
} from './index';

function question(overrides: Partial<Question> = {}): Question {
	return {
		id: 'q1',
		topicId: 'note-names',
		layer: 'cultural',
		tradition: 'western-common-practice',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note' },
		expectedAnswer: { type: 'note-name', value: 'C' },
		representations: ['keyboard'],
		hint: { text: 'Look at the white keys' },
		...overrides
	};
}

function activity(overrides: Partial<MixedActivity> = {}): MixedActivity {
	const topicId = overrides.topicId ?? 'note-names';
	return {
		id: 'activity-note-names',
		topicId,
		layer: 'cultural',
		tradition: 'western-common-practice',
		requiresNotation: false,
		tutorial: {
			steps: [
				{
					id: 'step-1',
					blocks: [{ kind: 'text', content: 'Play a note' }],
					representations: ['keyboard', 'piano-roll'],
					checkpoint: { question: question({ id: 'checkpoint-q', topicId }) }
				}
			]
		},
		pool: { questions: [question()] },
		...overrides
	};
}

function topic(overrides: Partial<Topic> = {}): Topic {
	return {
		id: 'note-names',
		parentId: 'notes',
		title: 'Note names',
		activity: activity(),
		...overrides
	};
}

function catalog(overrides: Partial<ContentCatalog> = {}): ContentCatalog {
	return {
		sections: [
			{ id: 'notes', title: 'Notes' },
			{ id: 'rhythm', title: 'Rhythm & meter', parentId: 'notes' }
		],
		topics: [topic()],
		...overrides
	};
}

describe('representation registry', () => {
	it('uses piano-roll as the canonical representation id and display key', () => {
		expect(CANONICAL_REPRESENTATIONS).toContain('piano-roll');
		expect(CANONICAL_REPRESENTATIONS).not.toContain('grid');
		const roll = REPRESENTATION_REGISTRY['piano-roll'];
		expect(roll).toMatchObject({
			id: 'piano-roll',
			messageKey: 'representation_piano_roll'
		});
	});

	it('normalises the legacy grid id to piano-roll while still recognising it', () => {
		expect(normalizeRepresentation('grid')).toBe('piano-roll');
		expect(normalizeRepresentation('piano-roll')).toBe('piano-roll');
		expect(isRepresentation('grid')).toBe(true);
		expect(isRepresentation('piano-roll')).toBe(true);
		expect(isRepresentation('theremin')).toBe(false);
		expect(getRepresentationDefinition('grid').id).toBe('piano-roll');
		expect(getRepresentationDefinition('piano-roll').id).toBe('piano-roll');
	});

	it('rejects legacy grid in new catalogue data while still normalising old snapshots', () => {
		const legacy = catalog({
			topics: [
				topic({
					activity: activity({
						tutorial: {
							steps: [
								{
									id: 'step-1',
									blocks: [],
									representations: ['grid']
								}
							]
						},
						pool: {
							questions: [
								question({
									id: 'q2',
									representations: ['grid'],
									production: 'play'
								})
							]
						}
					})
				})
			]
		});

		const codes = validateCatalog(legacy).map((issue) => issue.code);
		expect(codes).toContain('invalid-representation');
		expect(normalizeRepresentation('grid')).toBe('piano-roll');
	});
});

describe('catalog model and validation', () => {
	it('accepts a valid recursive catalog with mixed activities, explores and a Section quiz', () => {
		const notesQuizQuestion = question({ id: 'section-q1' });
		const valid = catalog({
			sections: [
				{
					id: 'notes',
					title: 'Notes',
					explore: [
						{
							id: 'explore-notes-lab',
							layer: 'physical',
							toolId: 'note-lab',
							requiresNotation: false,
							representations: {
								default: 'keyboard',
								allowed: ['keyboard', 'piano-roll', 'audio']
							}
						}
					],
					quiz: {
						id: 'section-quiz-notes',
						sectionId: 'notes',
						requiresNotation: false,
						questions: [notesQuizQuestion]
					}
				},
				{ id: 'rhythm', title: 'Rhythm & meter', parentId: 'notes' }
			]
		});

		expect(validateCatalog(valid)).toEqual([]);
		expect(getTopic(valid, 'note-names')?.title).toBe('Note names');
		expect(getChildSections(valid, 'notes').map((section) => section.id)).toEqual(['rhythm']);
		expect(getChildSections(valid).map((section) => section.id)).toEqual(['notes']);
		expect(getChildTopics(valid, 'notes').map((item) => item.id)).toEqual(['note-names']);
		expect(getTopicPath(valid, 'note-names').map((node) => node.id)).toEqual([
			'notes',
			'note-names'
		]);
		expect(getSectionDescendantTopics(valid, 'notes').map((item) => item.id)).toEqual([
			'note-names'
		]);
	});

	it('rejects duplicate ids and broken Section/Topic references', () => {
		const invalid = catalog({
			sections: [
				{ id: 'notes', title: 'Notes' },
				{ id: 'notes', title: 'Duplicate' },
				{ id: 'orphan', title: 'Orphan', parentId: 'missing' },
				{ id: 'cycle-a', title: 'A', parentId: 'cycle-b' },
				{ id: 'cycle-b', title: 'B', parentId: 'cycle-a' }
			],
			topics: [
				topic({ id: 'note-names', parentId: 'missing' }),
				topic({
					id: 'wrong-parent',
					parentId: 'note-names',
					activity: activity({ id: 'activity-wrong', topicId: 'missing' })
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);

		expect(codes).toContain('duplicate-section-id');
		expect(codes).toContain('missing-parent-section');
		expect(codes).toContain('section-cycle');
		expect(codes).toContain('missing-parent-topic');
		expect(codes).toContain('unknown-activity-topic');
	});

	it('rejects mixed activity topic mismatches and duplicate activity ids', () => {
		const invalid = catalog({
			topics: [
				topic({
					id: 'note-names',
					activity: activity({ id: 'shared', topicId: 'other' })
				}),
				topic({
					id: 'other',
					parentId: 'rhythm',
					title: 'Other',
					activity: activity({ id: 'shared', topicId: 'other' })
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('activity-topic-mismatch');
		expect(codes).toContain('duplicate-activity-id');
	});

	it('rejects duplicate or out-of-scope Section quiz contents', () => {
		const invalid = catalog({
			topics: [
				topic(),
				topic({
					id: 'rhythm-values',
					parentId: 'rhythm',
					title: 'Rhythm values',
					activity: activity({ id: 'activity-rhythm', topicId: 'rhythm-values' })
				})
			],
			sections: [
				{
					id: 'notes',
					title: 'Notes',
					quiz: {
						id: 'section-quiz-notes',
						sectionId: 'notes',
						requiresNotation: false,
						questions: [
							question({ id: 'duplicate' }),
							question({ id: 'duplicate' }),
							question({ id: 'outside', topicId: 'rhythm-values' }),
							question({ id: 'unknown-topic', topicId: 'nope' })
						]
					}
				},
				{ id: 'rhythm', title: 'Rhythm & meter' }
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);

		expect(codes).toContain('duplicate-section-quiz-question');
		expect(codes).toContain('section-quiz-question-out-of-scope');
		expect(codes).toContain('unknown-question-topic');
	});

	it('accepts a Section quiz whose questions are derived from descendant Topic pools', () => {
		const derived = catalog({
			sections: [
				{
					id: 'notes',
					title: 'Notes',
					quiz: { id: 'section-quiz-notes', sectionId: 'notes', requiresNotation: false }
				}
			]
		});
		expect(validateCatalog(derived)).toEqual([]);
	});

	it('rejects a Section quiz owned by another Section and an empty Section quiz', () => {
		const invalid = catalog({
			sections: [
				{
					id: 'notes',
					title: 'Notes',
					quiz: {
						id: 'section-quiz-notes',
						sectionId: 'rhythm',
						requiresNotation: false,
						questions: [question()]
					}
				},
				{
					id: 'rhythm',
					title: 'Rhythm & meter',
					quiz: {
						id: 'section-quiz-rhythm',
						sectionId: 'rhythm',
						requiresNotation: false,
						questions: []
					}
				}
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('section-quiz-section-mismatch');
		expect(codes).toContain('empty-section-quiz');
	});
});

describe('question facets, hint and pool contracts', () => {
	it('exposes perception, production, question format and Hint structures', () => {
		expect(HINT_SCORE_PENALTY).toBe(10);
		const valid = catalog();
		expect(validateCatalog(valid)).toEqual([]);
		const stored = getTopic(valid, 'note-names')?.activity.pool.questions[0];
		expect(stored).toMatchObject({
			perception: 'read',
			production: 'name',
			format: 'identify',
			hint: { text: 'Look at the white keys' }
		});
	});

	it('removes compare, allows designate and rejects incoherent format/production pairs', () => {
		expect(PRODUCTIONS).toContain('designate');
		expect(QUESTION_FORMATS).toEqual(['identify', 'discriminate', 'construct', 'fix']);

		const discriminated = catalog({
			topics: [
				topic({
					activity: activity({
						pool: {
							questions: [
								question({
									id: 'q1',
									format: 'discriminate',
									production: 'designate'
								})
							]
						}
					})
				})
			]
		});
		expect(validateCatalog(discriminated)).toEqual([]);

		const invalid = catalog({
			topics: [
				topic({
					activity: activity({
						pool: {
							questions: [
								question({ id: 'legacy-compare', format: 'compare' as never }),
								question({
									id: 'discriminate-as-name',
									format: 'discriminate',
									production: 'name'
								})
							]
						}
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('invalid-question-format');
		expect(codes).toContain('incoherent-classification');
	});

	it('rejects invalid facets, formats, empty hints and empty statements', () => {
		const invalid = catalog({
			topics: [
				topic({
					activity: activity({
						pool: {
							questions: [
								question({
									id: 'bad-facets',
									perception: 'smell' as never,
									production: 'think' as never,
									format: 'guess' as never,
									hint: {},
									statement: {}
								})
							]
						}
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('invalid-perception');
		expect(codes).toContain('invalid-production');
		expect(codes).toContain('invalid-question-format');
		expect(codes).toContain('invalid-hint');
		expect(codes).toContain('empty-question-statement');
	});

	it('validates authored Step checkpoints independently from the Question pool', () => {
		const valid = catalog({
			topics: [
				topic({
					activity: activity({
						tutorial: {
							steps: [
								{
									id: 'step-1',
									blocks: [],
									representations: ['keyboard'],
									checkpoint: {
										action: { requiredNotes: ['C4'] },
										question: question({ id: 'step-checkpoint-q' })
									}
								}
							]
						}
					})
				})
			]
		});
		expect(validateCatalog(valid)).toEqual([]);

		const invalid = catalog({
			topics: [
				topic({
					activity: activity({
						tutorial: {
							steps: [
								{
									id: 'step-1',
									blocks: [],
									representations: ['keyboard'],
									checkpoint: {}
								},
								{
									id: 'step-2',
									blocks: [],
									representations: ['keyboard'],
									checkpoint: { question: question({ id: 'q1' }) }
								},
								{
									id: 'step-3',
									blocks: [],
									representations: ['keyboard'],
									miniQuiz: { questionIds: ['q1'], allowSkip: true }
								} as never
							]
						}
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('empty-step-checkpoint');
		expect(codes).toContain('checkpoint-question-in-pool');
		expect(codes).toContain('legacy-mini-quiz-not-allowed');
	});

	it('validates Tutorial links to another Tutorial and rejects self or missing targets', () => {
		const linked = catalog({
			topics: [
				topic({
					activity: activity({
						tutorial: {
							steps: [
								{
									id: 'step-1',
									blocks: [{ kind: 'text', content: 'Read the statement.' }],
									representations: ['keyboard'],
									tutorialLink: { topicId: 'other', messageKey: 'pilot_step_1_body' }
								}
							]
						}
					})
				}),
				topic({
					id: 'other',
					parentId: 'notes',
					title: 'Other',
					activity: activity({
						id: 'activity-other',
						topicId: 'other',
						pool: { questions: [question({ id: 'q-other', topicId: 'other' })] }
					})
				})
			]
		});
		expect(validateCatalog(linked)).toEqual([]);

		const invalid = catalog({
			topics: [
				topic({
					activity: activity({
						tutorial: {
							steps: [
								{
									id: 'step-self',
									blocks: [],
									representations: ['keyboard'],
									tutorialLink: { topicId: 'note-names', text: 'Self' }
								},
								{
									id: 'step-missing',
									blocks: [],
									representations: ['keyboard'],
									tutorialLink: { topicId: 'missing', text: 'Missing' }
								},
								{
									id: 'step-empty',
									blocks: [],
									representations: ['keyboard'],
									tutorialLink: { topicId: 'other' }
								}
							]
						}
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('tutorial-link-to-self');
		expect(codes).toContain('unknown-tutorial-link-topic');
		expect(codes).toContain('empty-tutorial-link');
	});

	it('rejects duplicate question ids in a Topic pool', () => {
		const invalid = catalog({
			topics: [
				topic({
					activity: activity({
						pool: { questions: [question({ id: 'same' }), question({ id: 'same' })] }
					})
				})
			]
		});
		expect(validateCatalog(invalid).map((issue) => issue.code)).toContain('duplicate-question-id');
	});
});

describe('representation combinations and lessons', () => {
	function activityWithRepresentations(
		options: {
			requiresNotation?: boolean;
			stepRepresentations?: Question['representations'];
			questionRepresentations?: Question['representations'];
			question?: Partial<Question>;
			representationLessons?: { representation: string; mode?: string }[];
		} = {}
	): Topic {
		const stepRepresentations = options.stepRepresentations ?? ['keyboard'];
		const questionRepresentations = options.questionRepresentations ?? ['keyboard'];
		return topic({
			activity: activity({
				requiresNotation: options.requiresNotation ?? false,
				tutorial: {
					steps: [
						{
							id: 'step-1',
							blocks: [],
							representations: stepRepresentations,
							representationLessons: options.representationLessons as never,
							checkpoint: { question: question({ id: 'checkpoint-q' }) }
						}
					]
				},
				pool: {
					questions: [
						question({
							...options.question,
							representations: questionRepresentations,
							...(options.question?.production === 'write' ? {} : { production: 'name' })
						})
					]
				}
			})
		});
	}

	it('rejects empty, duplicate and unknown representation lists', () => {
		const invalid = catalog({
			topics: [
				activityWithRepresentations({
					stepRepresentations: [],
					questionRepresentations: ['keyboard', 'keyboard']
				}),
				topic({
					id: 'other',
					parentId: 'rhythm',
					title: 'Other',
					activity: activity({
						id: 'activity-other',
						topicId: 'other',
						pool: {
							questions: [
								question({
									id: 'q-other',
									topicId: 'other',
									representations: ['theremin' as never]
								})
							]
						}
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('invalid-representation-list');
		expect(codes).toContain('duplicate-representation');
		expect(codes).toContain('invalid-representation');
	});

	it('rejects writing without staff and reading audio-only prompts', () => {
		const invalid = catalog({
			topics: [
				activityWithRepresentations({
					questionRepresentations: ['keyboard'],
					question: { production: 'write', perception: 'read' }
				}),
				topic({
					id: 'other',
					parentId: 'rhythm',
					title: 'Other',
					activity: activity({
						id: 'activity-other',
						topicId: 'other',
						pool: {
							questions: [
								question({
									id: 'q-other',
									topicId: 'other',
									perception: 'read',
									production: 'play',
									representations: ['audio']
								})
							]
						}
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('invalid-representation-combination');
	});

	it('rejects missing non-staff fallbacks when notation is not required', () => {
		const invalid = catalog({
			topics: [
				activityWithRepresentations({
					requiresNotation: false,
					stepRepresentations: ['staff'],
					questionRepresentations: ['staff']
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('missing-non-staff-representation');
	});

	it('allows staff-only content when the activity requires notation', () => {
		const valid = catalog({
			topics: [
				activityWithRepresentations({
					requiresNotation: true,
					stepRepresentations: ['staff'],
					questionRepresentations: ['staff']
				})
			]
		});
		expect(validateCatalog(valid)).toEqual([]);
	});

	it('rejects Explore specs without default in allowed, without non-staff fallback or requiring notation', () => {
		const invalid = catalog({
			sections: [
				{
					id: 'notes',
					title: 'Notes',
					explore: [
						{
							id: 'explore-1',
							layer: 'physical',
							toolId: 'lab',
							requiresNotation: false,
							representations: { default: 'audio', allowed: ['keyboard'] }
						},
						{
							id: 'explore-2',
							layer: 'physical',
							toolId: 'lab',
							requiresNotation: true as never,
							representations: { default: 'staff', allowed: ['staff'] }
						}
					]
				}
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('invalid-representation-default');
		expect(codes).toContain('missing-non-staff-representation');
		expect(codes).toContain('explore-must-not-require-notation');
	});

	it('validates representation lesson tags', () => {
		const invalid = catalog({
			topics: [
				activityWithRepresentations({
					stepRepresentations: ['keyboard'],
					representationLessons: [{ representation: 'piano-roll', mode: 'read' }]
				}),
				topic({
					id: 'other',
					parentId: 'rhythm',
					title: 'Other',
					activity: activity({
						id: 'activity-other',
						topicId: 'other',
						tutorial: {
							steps: [
								{
									id: 'step-1',
									blocks: [],
									representations: ['keyboard'],
									representationLessons: [{ representation: 'keyboard', mode: 'write' }],
									checkpoint: {
										question: question({ id: 'checkpoint-other', topicId: 'other' })
									}
								}
							]
						},
						pool: { questions: [question({ id: 'q-other', topicId: 'other' })] }
					})
				})
			]
		});
		const codes = validateCatalog(invalid).map((issue) => issue.code);
		expect(codes).toContain('representation-lesson-not-in-step');
		expect(codes).toContain('invalid-representation-combination');
	});
});
