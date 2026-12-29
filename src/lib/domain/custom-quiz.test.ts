import { describe, expect, it } from 'vitest';
import {
	CustomQuizValidationError,
	contentCatalog,
	createDefaultUserData,
	createCustomQuizSession,
	createInMemoryAdapter,
	createTopicCustomQuizSession,
	createTopicQuizSession,
	customQuizIdFor,
	defaultCustomQuizConfig,
	exportUserData,
	getActiveQuizSession,
	getStarredCustomQuiz,
	getTopic,
	goToNextQuestion,
	importUserData,
	isCustomQuizStarred,
	listQuestionTypes,
	listStarredCustomQuizzes,
	loadUserData,
	migrateUserData,
	modifyStarredCustomQuiz,
	questionTypeKey,
	recordCustomQuizSession,
	saveUserData,
	setActiveQuizSession,
	starCustomQuiz,
	submitQuizAnswer,
	toggleCustomQuizStar,
	topicCustomQuizConfig,
	unstarCustomQuiz,
	validateCustomQuizConfig,
	type CustomQuizConfig,
	type MixedActivity,
	type Question,
	type Topic
} from './index';

function chordConfig(overrides: Partial<CustomQuizConfig> = {}): CustomQuizConfig {
	return {
		generators: [
			{
				kind: 'chord',
				constraints: { roots: ['C', 'G'], types: ['major', 'minor'], inversions: [0] }
			}
		],
		representations: ['keyboard'],
		length: 4,
		difficulty: 'medium',
		...overrides
	};
}

describe('Custom quiz configuration validation', () => {
	it('accepts a coherent generator, classification, representation and length combination', () => {
		expect(validateCustomQuizConfig(chordConfig())).toEqual([]);
	});

	it('rejects invalid generator constraints with their path', () => {
		const issues = validateCustomQuizConfig(
			chordConfig({
				generators: [{ kind: 'chord', constraints: { types: [] } }]
			})
		);
		expect(issues.map((issue) => issue.code)).toContain('empty-constraint-list');
		expect(issues.some((issue) => issue.path?.startsWith('generators[0]'))).toBe(true);
	});

	it('rejects incompatible representation and classification combinations clearly', () => {
		const incompatibleRepresentation = validateCustomQuizConfig(
			chordConfig({ generators: [{ kind: 'note' }], representations: ['piano-roll'] })
		);
		expect(incompatibleRepresentation.map((issue) => issue.code)).toContain(
			'incompatible-custom-quiz'
		);

		const chordOnPianoRoll = validateCustomQuizConfig(
			chordConfig({ representations: ['piano-roll'] })
		);
		expect(chordOnPianoRoll.map((issue) => issue.code)).toContain('incompatible-custom-quiz');

		const intervalConfig = chordConfig({
			generators: [{ kind: 'interval' }],
			representations: ['keyboard'],
			length: 2,
			difficulty: 'easy'
		});
		expect(validateCustomQuizConfig(intervalConfig)).toEqual([]);
		const intervalSession = createCustomQuizSession(intervalConfig, createDefaultUserData('en'), {
			seed: 5
		});
		for (const question of intervalSession.questions) {
			expect(['interval-selector', 'choice-selector']).toContain(question.answerControl);
			if (question.format === 'discriminate') {
				expect(question.answerControl).toBe('choice-selector');
			} else {
				expect(question.answerControl).toBe('interval-selector');
			}
		}

		const incoherentClassification = validateCustomQuizConfig(
			chordConfig({
				classification: { format: ['discriminate'], production: ['name'] }
			})
		);
		expect(incoherentClassification.map((issue) => issue.code)).toContain(
			'incompatible-custom-quiz'
		);
	});

	it('supports all four dictation generators with prompt and timing axes', () => {
		const base = {
			representations: ['piano-roll' as const],
			classification: {
				perception: ['hear' as const],
				production: ['play' as const],
				format: ['construct' as const]
			},
			length: 1,
			difficulty: 'easy' as const
		};
		for (const kind of [
			'note-dictation',
			'written-rhythm-dictation',
			'tapped-rhythm-dictation',
			'long-rhythm-dictation'
		] as const) {
			const config = {
				...base,
				generators: [{ kind }],
				...(kind === 'tapped-rhythm-dictation' || kind === 'long-rhythm-dictation'
					? {
							promptRepresentation: 'staff' as const,
							promptAudio: false,
							timing: 'live' as const
						}
					: {})
			};
			expect(validateCustomQuizConfig(config)).toEqual([]);
			const session = createCustomQuizSession(config, createDefaultUserData('en'), { seed: 3 });
			const question = session.questions[0];
			expect(question).toBeDefined();
			expect(question?.answerControl).toBe(kind);
			if (kind === 'tapped-rhythm-dictation' || kind === 'long-rhythm-dictation') {
				expect(question?.promptRepresentation).toBe('staff');
				expect(question?.promptAudio).toBe(false);
				expect(question?.timing).toBe('live');
			} else {
				expect(question?.promptRepresentation).toBe('audio');
				expect(question?.timing).toBe(kind === 'written-rhythm-dictation' ? 'live' : undefined);
			}
		}

		const visualAudioMemory = {
			...base,
			generators: [{ kind: 'long-rhythm-dictation' as const }],
			promptRepresentation: 'piano-roll' as const,
			promptAudio: true,
			timing: 'memory' as const
		};
		expect(validateCustomQuizConfig(visualAudioMemory)).toEqual([]);
		const memoryQuestion = createCustomQuizSession(visualAudioMemory, createDefaultUserData('en'), {
			seed: 4
		}).questions[0];
		expect(memoryQuestion?.promptRepresentation).toBe('piano-roll');
		expect(memoryQuestion?.promptAudio).toBe(true);
		expect(memoryQuestion?.timing).toBe('memory');

		const silentMemory = {
			...visualAudioMemory,
			promptAudio: false
		};
		expect(validateCustomQuizConfig(silentMemory).map((issue) => issue.code)).toContain(
			'incompatible-custom-quiz'
		);
		const writtenMemory = {
			...base,
			generators: [{ kind: 'written-rhythm-dictation' as const }],
			timing: 'memory' as const
		};
		expect(validateCustomQuizConfig(writtenMemory).map((issue) => issue.code)).toContain(
			'incompatible-custom-quiz'
		);
	});

	it('rejects a length larger than the available unique Questions', () => {
		const config = chordConfig({
			generators: [
				{
					kind: 'note',
					constraints: { letters: ['C'], accidentals: [0], octaves: [4] }
				}
			],
			representations: ['keyboard'],
			classification: { perception: ['read'], production: ['name'], format: ['identify'] },
			length: 3
		});
		const issues = validateCustomQuizConfig(config);
		const insufficient = issues.find((issue) => issue.code === 'insufficient-custom-pool');
		expect(insufficient).toMatchObject({ requested: 3, available: 1 });
	});

	it('rejects invalid length, difficulty and empty generator or representation lists', () => {
		expect(validateCustomQuizConfig(chordConfig({ length: 0 })).map((i) => i.code)).toContain(
			'invalid-custom-length'
		);
		expect(validateCustomQuizConfig(chordConfig({ generators: [] })).map((i) => i.code)).toContain(
			'invalid-custom-generators'
		);
		expect(
			validateCustomQuizConfig(chordConfig({ representations: [] })).map((i) => i.code)
		).toContain('invalid-custom-representations');
		expect(
			validateCustomQuizConfig(
				chordConfig({ difficulty: 'impossible' as CustomQuizConfig['difficulty'] })
			).map((i) => i.code)
		).toContain('invalid-custom-difficulty');
	});
});

describe('Custom quiz session creation', () => {
	it('launches without a star, draws unique Questions and captures the configuration', () => {
		const data = createDefaultUserData('en');
		const config = chordConfig();
		const session = createCustomQuizSession(config, data, { seed: 7 });

		expect(session.scope).toBe('custom');
		expect(session.completed).toBe(false);
		expect(session.questions).toHaveLength(4);
		expect(new Set(session.questions.map((question) => question.id)).size).toBe(4);
		expect(session.settings).toEqual({ length: 4, difficulty: 'medium' });
		expect(session.customConfig).toEqual(config);
		expect(session.customQuizId).toBeTruthy();
		for (const question of session.questions) {
			expect(question.topicId).toBe('custom');
			expect(question.difficulty).toBe('medium');
		}
		expect(data.favorites.customQuizzes).toEqual([]);
	});

	it('is deterministic for a seed and produces a stable pool', () => {
		const first = createCustomQuizSession(chordConfig(), createDefaultUserData('en'), {
			seed: 42
		});
		const second = createCustomQuizSession(chordConfig(), createDefaultUserData('en'), {
			seed: 42
		});
		expect(first.questions.map((question) => question.id)).toEqual(
			second.questions.map((question) => question.id)
		);
	});

	it('answers a Custom interval quiz through both choice and selector paths without throwing', () => {
		const config = chordConfig({
			generators: [{ kind: 'interval', constraints: { roots: ['C4'], numbers: [2, 3, 4, 5] } }],
			representations: ['keyboard'],
			classification: {
				perception: ['hear'],
				production: ['designate', 'name'],
				format: ['discriminate', 'identify']
			},
			length: 4,
			difficulty: 'easy'
		});
		expect(validateCustomQuizConfig(config)).toEqual([]);
		const session = createCustomQuizSession(config, createDefaultUserData('en'), { seed: 9 });
		expect(session.questions).toHaveLength(4);
		for (const question of session.questions) {
			if (question.answerControl === 'choice-selector') {
				expect(() =>
					submitQuizAnswer(session, question.expectedAnswer.value, question.id)
				).not.toThrow();
			} else {
				expect(question.answerControl).toBe('interval-selector');
				expect(() =>
					submitQuizAnswer(session, { number: 3, quality: 'major' }, question.id)
				).not.toThrow();
			}
		}
	});

	it('throws a validation error when the pool cannot satisfy the length', () => {
		const config = chordConfig({
			generators: [
				{ kind: 'note', constraints: { letters: ['C'], accidentals: [0], octaves: [4] } }
			],
			classification: { perception: ['read'], production: ['name'], format: ['identify'] },
			length: 2
		});
		expect(() => createCustomQuizSession(config, createDefaultUserData('en'))).toThrow(
			CustomQuizValidationError
		);
	});
});

describe('Custom quiz star lifecycle', () => {
	it('stars a valid configuration with its title, constraints and empty stats', () => {
		const config = chordConfig({ title: '  Mes accords  ' });
		const data = createDefaultUserData('en');
		const starred = starCustomQuiz(data, config);

		expect(isCustomQuizStarred(starred, config)).toBe(true);
		expect(isCustomQuizStarred(data, config)).toBe(false);
		const favorite = getStarredCustomQuiz(starred, customQuizIdFor(config));
		expect(favorite).toMatchObject({
			config: { ...chordConfig(), title: 'Mes accords' },
			stats: { attempts: 0 }
		});
		expect(listStarredCustomQuizzes(starred)).toHaveLength(1);
		expect(starCustomQuiz(starred, config).favorites.customQuizzes).toHaveLength(1);
	});

	it('waits for a validation error instead of starring an impossible configuration', () => {
		const config = chordConfig({ length: 0 });
		expect(() => starCustomQuiz(createDefaultUserData('en'), config)).toThrow(
			CustomQuizValidationError
		);
	});

	it('unstars and deletes the configuration', () => {
		const config = chordConfig();
		const starred = starCustomQuiz(createDefaultUserData('en'), config);
		const unstarred = unstarCustomQuiz(starred, customQuizIdFor(config));

		expect(unstarred.favorites.customQuizzes).toEqual([]);
		expect(starred.favorites.customQuizzes).toHaveLength(1);
		expect(toggleCustomQuizStar(unstarred, config).favorites.customQuizzes).toHaveLength(1);
		expect(toggleCustomQuizStar(starred, config).favorites.customQuizzes).toEqual([]);
	});

	it('clears the star when parameters change and keeps it when unchanged', () => {
		const config = chordConfig();
		const starred = starCustomQuiz(createDefaultUserData('en'), config);
		const id = customQuizIdFor(config);

		expect(modifyStarredCustomQuiz(starred, id, config).favorites.customQuizzes).toHaveLength(1);
		const changed = chordConfig({ length: 5 });
		expect(modifyStarredCustomQuiz(starred, id, changed).favorites.customQuizzes).toEqual([]);
	});

	it('persists favorites through storage and export/import', async () => {
		const config = chordConfig({ title: 'Accords' });
		const data = starCustomQuiz(createDefaultUserData('fr'), config);
		const adapter = createInMemoryAdapter();
		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);
		expect(loaded.favorites.customQuizzes).toEqual(data.favorites.customQuizzes);

		const imported = importUserData(exportUserData(data));
		expect(imported.favorites).toEqual(data.favorites);
	});
});

describe('Custom quiz session isolation and stats', () => {
	it('persists the active Custom session for reload', () => {
		const config = chordConfig();
		const session = createCustomQuizSession(config, createDefaultUserData('en'), { seed: 3 });
		const stored = setActiveQuizSession(createDefaultUserData('en'), session);
		const loaded = migrateUserData(JSON.parse(JSON.stringify(stored)));
		const restored = getActiveQuizSession(loaded);
		expect(restored).toMatchObject({
			scope: 'custom',
			customQuizId: session.customQuizId,
			customConfig: config,
			seed: 3
		});
		expect(restored?.questions).toHaveLength(4);
	});

	it('updates shared SRS and Review items without touching Topic progress, best scores or Awards', () => {
		const config = chordConfig({
			generators: [
				{
					kind: 'note',
					constraints: {
						letters: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
						accidentals: [0],
						octaves: [4]
					}
				}
			],
			classification: { perception: ['read'], production: ['designate'], format: ['discriminate'] },
			length: 2
		});
		const initial = createDefaultUserData('en');
		expect(validateCustomQuizConfig(config)).toEqual([]);
		let session = createCustomQuizSession(config, initial, { seed: 1 });
		expect(session.questions).toHaveLength(2);

		// Answer the first Question wrong and the second one right.
		session = submitQuizAnswer(session, 'wrong-candidate');
		session = goToNextQuestion(session);
		session = submitQuizAnswer(session, session.questions[1].expectedAnswer.value);
		session = goToNextQuestion(session);
		expect(session.completed).toBe(true);

		const recorded = recordCustomQuizSession(initial, session, '2026-12-24T10:00:00.000Z');
		expect(recorded.topicProgress).toEqual(initial.topicProgress);
		expect(recorded.sectionQuizProgress).toEqual(initial.sectionQuizProgress);
		expect(recorded.topicAwards).toEqual(initial.topicAwards);
		expect(recorded.topicProgress['note-names']).toBeUndefined();
		expect(recorded.reviewItems).toHaveLength(1);
		expect(recorded.reviewItems[0]?.question.id).toBe(session.questions[0].id);
		expect(recorded.questionSrs[session.questions[0].id]?.lastResult).toBe('fail');
		expect(recorded.questionSrs[session.questions[1].id]?.lastResult).toBe('pass');
		// The session was not starred: no configuration or stats are persisted.
		expect(recorded.favorites.customQuizzes).toEqual([]);
	});

	it('updates lightweight stats on the starred configuration only', () => {
		const config = chordConfig({
			generators: [
				{
					kind: 'note',
					constraints: {
						letters: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
						accidentals: [0],
						octaves: [4]
					}
				}
			],
			classification: { perception: ['read'], production: ['designate'], format: ['discriminate'] },
			length: 2
		});
		const initial = starCustomQuiz(createDefaultUserData('en'), config);
		let session = createCustomQuizSession(config, initial, { seed: 2 });
		session = submitQuizAnswer(session, session.questions[0].expectedAnswer.value);
		session = goToNextQuestion(session);
		session = submitQuizAnswer(session, 'wrong-candidate');
		session = goToNextQuestion(session);
		const at = '2026-12-24T10:00:00.000Z';
		const recorded = recordCustomQuizSession(initial, session, at);
		const favorite = recorded.favorites.customQuizzes[0];
		expect(favorite?.stats).toEqual({ attempts: 1, bestScore: 5, lastSessionAt: at });
		expect(recorded.topicProgress).toEqual(initial.topicProgress);
		expect(recorded.topicAwards).toEqual(initial.topicAwards);
		expect(recorded.reviewItems).toHaveLength(1);
	});
});

describe('default Custom quiz configuration', () => {
	it('is valid out of the box', () => {
		expect(validateCustomQuizConfig(defaultCustomQuizConfig())).toEqual([]);
	});
});

describe('Topic-derived Custom quiz configuration', () => {
	it('validates, stars and replays a Custom quiz created from a Topic pool with edited settings', () => {
		const topic = contentCatalog.topics.find((candidate) => candidate.id === 'note-names');
		if (!topic) throw new Error('missing note-names topic');
		const config = topicCustomQuizConfig(topic, { length: 2, difficulty: 'all' });
		expect(config.sourceTopicId).toBe('note-names');
		expect(validateCustomQuizConfig(config)).toEqual([]);

		const starred = starCustomQuiz(createDefaultUserData('en'), config);
		expect(starred.favorites.customQuizzes[0]?.config).toMatchObject({
			sourceTopicId: 'note-names',
			length: 2,
			difficulty: 'all'
		});

		let session = createCustomQuizSession(config, starred, { seed: 4 });
		expect(session.scope).toBe('custom');
		expect(session.questions).toHaveLength(2);
		expect(session.questions.every((question) => question.topicId === 'note-names')).toBe(true);
		for (let index = 0; index < session.questions.length; index += 1) {
			const expected = session.questions[index]?.expectedAnswer.value;
			session = submitQuizAnswer(session, expected);
			session = goToNextQuestion(session);
		}
		const recorded = recordCustomQuizSession(starred, session, '2026-12-24T10:00:00.000Z');
		expect(recorded.topicProgress).toEqual(starred.topicProgress);
		expect(recorded.topicAwards).toEqual(starred.topicAwards);
		expect(recorded.favorites.customQuizzes[0]?.stats.attempts).toBe(1);
	});

	it('rejects an unknown or insufficient source Topic pool', () => {
		const topic = getTopic(contentCatalog, 'note-names');
		if (!topic) throw new Error('missing note-names topic');
		const tooLong = topicCustomQuizConfig(topic, { length: 999, difficulty: 'all' });
		expect(validateCustomQuizConfig(tooLong).map((issue) => issue.code)).toContain(
			'insufficient-custom-pool'
		);
		const unknown = topicCustomQuizConfig(topic, { length: 1, difficulty: 'all' });
		unknown.sourceTopicId = 'missing-topic';
		expect(validateCustomQuizConfig(unknown).map((issue) => issue.code)).toContain(
			'unknown-custom-topic'
		);
	});
});

function typedQuestion(
	id: string,
	classification: {
		object?: 'note' | 'chord';
		perception: 'read' | 'hear';
		production: 'name' | 'designate' | 'play';
		format: 'identify' | 'discriminate' | 'construct';
	},
	overrides: Partial<Question> = {}
): Question {
	return {
		id,
		topicId: 'note-names',
		layer: 'cultural',
		perception: classification.perception,
		production: classification.production,
		format: classification.format,
		statement: { text: `Prompt ${id}` },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['keyboard'],
		difficulty: 'easy',
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		},
		...(classification.object
			? {
					typeLabel: {
						object: classification.object,
						perception: classification.perception,
						production: classification.production,
						format: classification.format
					}
				}
			: {}),
		...overrides
	};
}

function mixedTypeTopic(): Topic {
	const questions = [
		typedQuestion('q-note-1', {
			object: 'note',
			perception: 'read',
			production: 'name',
			format: 'identify'
		}),
		typedQuestion('q-note-3', {
			object: 'note',
			perception: 'hear',
			production: 'designate',
			format: 'discriminate'
		}),
		typedQuestion('q-note-2', {
			object: 'note',
			perception: 'read',
			production: 'name',
			format: 'identify'
		}),
		typedQuestion('q-note-4', {
			object: 'note',
			perception: 'hear',
			production: 'designate',
			format: 'discriminate'
		})
	];
	const activity: MixedActivity = {
		id: 'activity-test',
		topicId: 'note-names',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps: [] },
		pool: { questions },
		quizConfig: { length: 2 }
	};
	return { id: 'note-names', title: 'Note names', activity };
}

function catalogFor(topic: Topic) {
	return { sections: [{ id: 'notes', title: 'Notes' }], topics: [topic] };
}

describe('Topic question type filtering', () => {
	it('derives distinct question types from the existing Question classification', () => {
		const questions = [
			typedQuestion('q-1', {
				object: 'note',
				perception: 'read',
				production: 'name',
				format: 'identify'
			}),
			typedQuestion('q-2', {
				object: 'note',
				perception: 'read',
				production: 'name',
				format: 'identify'
			}),
			typedQuestion('q-3', {
				object: 'note',
				perception: 'hear',
				production: 'designate',
				format: 'discriminate'
			})
		];
		const types = listQuestionTypes(questions);
		expect(types).toHaveLength(2);
		expect(types[0]).toMatchObject({
			key: questionTypeKey(questions[0]),
			count: 2
		});
		expect(types[1]).toMatchObject({
			key: questionTypeKey(questions[2]),
			count: 1
		});
		expect(types[0].key).not.toBe(types[1].key);
	});

	it('falls back to Question fields when no typeLabel is stored', () => {
		const draft = typedQuestion('q-draft', {
			perception: 'hear',
			production: 'designate',
			format: 'discriminate'
		});
		expect(questionTypeKey(draft)).toBe('object:hear:designate:discriminate');
	});

	it('keeps the fixed Topic Quiz mixed across question types', () => {
		const topic = mixedTypeTopic();
		const fixed = createTopicQuizSession(topic, createDefaultUserData('en'), { seed: 3 });
		expect(fixed.scope).toBe('topic');
		expect(fixed.questions).toHaveLength(2);
		expect(new Set(fixed.questions.map(questionTypeKey)).size).toBe(2);
	});

	it('narrows a Topic-derived Custom quiz to selected question types', () => {
		const topic = mixedTypeTopic();
		const targetKey = questionTypeKey(topic.activity.pool.questions[2]);
		const config = topicCustomQuizConfig(topic, {
			length: 2,
			difficulty: 'all',
			questionTypes: [targetKey]
		});
		expect(config.questionTypes).toEqual([targetKey]);
		expect(validateCustomQuizConfig(config, catalogFor(topic))).toEqual([]);

		const session = createTopicCustomQuizSession(topic, createDefaultUserData('en'), {
			seed: 4,
			length: 2,
			difficulty: 'all',
			questionTypes: [targetKey]
		});
		expect(session.scope).toBe('custom');
		expect(session.questions).toHaveLength(2);
		expect(session.questions.every((question) => questionTypeKey(question) === targetKey)).toBe(
			true
		);
		expect(session.customConfig?.questionTypes).toEqual([targetKey]);
	});

	it('restores the fixed Topic Quiz configuration when every type is selected', () => {
		const topic = mixedTypeTopic();
		const allKeys = listQuestionTypes(topic.activity.pool.questions).map((type) => type.key);
		const allSelected = topicCustomQuizConfig(topic, {
			length: 2,
			difficulty: 'all',
			questionTypes: allKeys
		});
		expect(allSelected.questionTypes).toBeUndefined();
		expect(allSelected).toEqual(topicCustomQuizConfig(topic, { length: 2 }));
	});

	it('rejects unknown question types and lengths larger than the filtered pool', () => {
		const topic = mixedTypeTopic();
		const targetKey = questionTypeKey(topic.activity.pool.questions[2]);
		const unknown = topicCustomQuizConfig(topic, {
			length: 1,
			difficulty: 'all',
			questionTypes: ['missing-type']
		});
		expect(
			validateCustomQuizConfig(unknown, catalogFor(topic)).map((issue) => issue.code)
		).toContain('invalid-custom-question-type');

		const tooLong = topicCustomQuizConfig(topic, {
			length: 3,
			difficulty: 'all',
			questionTypes: [targetKey]
		});
		const insufficient = validateCustomQuizConfig(tooLong, catalogFor(topic)).find(
			(issue) => issue.code === 'insufficient-custom-pool'
		);
		expect(insufficient).toMatchObject({ requested: 3, available: 2 });
	});

	it('persists filtered Custom sessions and updates shared SRS without Topic progress or Awards', () => {
		const topic = mixedTypeTopic();
		const targetKey = questionTypeKey(topic.activity.pool.questions[2]);
		const initial = createDefaultUserData('en');
		let session = createTopicCustomQuizSession(topic, initial, {
			seed: 5,
			length: 2,
			difficulty: 'all',
			questionTypes: [targetKey]
		});
		const stored = setActiveQuizSession(initial, session);
		const loaded = migrateUserData(JSON.parse(JSON.stringify(stored)));
		expect(getActiveQuizSession(loaded)?.customConfig?.questionTypes).toEqual([targetKey]);

		for (let index = 0; index < session.questions.length; index += 1) {
			session = submitQuizAnswer(session, 'yes');
			session = goToNextQuestion(session);
		}
		expect(session.completed).toBe(true);
		const recorded = recordCustomQuizSession(initial, session, '2026-12-24T10:00:00.000Z');
		expect(recorded.topicProgress).toEqual(initial.topicProgress);
		expect(recorded.topicAwards).toEqual(initial.topicAwards);
		for (const question of session.questions) {
			expect(recorded.questionSrs[question.id]?.lastResult).toBe('pass');
		}
	});
});
