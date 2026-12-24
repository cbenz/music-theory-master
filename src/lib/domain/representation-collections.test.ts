import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	completeV2RepresentationCollectionStep,
	createDefaultUserData,
	createV2RepresentationCollectionQuizSession,
	getQuestionSrs,
	getV2GuidedPathTopics,
	getV2MixedQuizTopics,
	getV2RepresentationCollection,
	getV2RepresentationCollectionByQuizId,
	getV2RepresentationCollectionProgress,
	getV2RepresentationCollectionQuizQuestions,
	getV2RepresentationCollectionResumeStep,
	getV2RepresentationCollections,
	getV2TutorialProgress,
	goToNextV2Question,
	recordV2RepresentationCollectionQuizSession,
	skipV2RepresentationCollectionStep,
	submitV2QuizAnswer,
	visitV2RepresentationCollectionStep,
	type MixedActivity,
	type UserData,
	type V2ContentCatalog,
	type V2Question,
	type V2Step,
	type V2Topic
} from './index';

const T0 = '2026-12-21T10:00:00.000Z';
const T1 = '2026-12-22T10:00:00.000Z';

function choiceQuestion(
	id: string,
	topicId: string,
	representations: V2Question['representations'],
	answer = 'yes'
): V2Question {
	return {
		id,
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: id },
		expectedAnswer: { type: 'choice', value: answer },
		representations,
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		}
	};
}

function lessonStep(
	id: string,
	representations: V2Step['representations'],
	lessons: V2Step['representationLessons']
): V2Step {
	return {
		id,
		blocks: [{ kind: 'text', content: id }],
		representations,
		representationLessons: lessons
	};
}

function topicWith(
	id: string,
	parentId: string,
	steps: V2Step[],
	questions: V2Question[] = []
): V2Topic {
	const activity: MixedActivity = {
		id: `activity-${id}`,
		topicId: id,
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps },
		pool: { questions }
	};
	return { id, parentId, title: id, activity };
}

function syntheticCatalog(): V2ContentCatalog {
	return {
		sections: [
			{ id: 'notes', title: 'Notes' },
			{ id: 'representations', title: 'Representations' }
		],
		topics: [
			topicWith(
				'notes-topic',
				'notes',
				[
					lessonStep('staff-read-1', ['staff'], [{ representation: 'staff', mode: 'read' }]),
					lessonStep(
						'keyboard-manipulate-1',
						['keyboard'],
						[{ representation: 'keyboard', mode: 'manipulate' }]
					),
					lessonStep('staff-write-1', ['staff'], [{ representation: 'staff', mode: 'write' }]),
					lessonStep(
						'keyboard-read-1',
						['keyboard'],
						[{ representation: 'keyboard', mode: 'read' }]
					),
					lessonStep('untagged', ['staff', 'keyboard'], undefined)
				],
				[
					choiceQuestion('q-keyboard', 'notes-topic', ['keyboard']),
					choiceQuestion('q-staff', 'notes-topic', ['staff']),
					choiceQuestion('q-both', 'notes-topic', ['staff', 'keyboard']),
					choiceQuestion('q-audio', 'notes-topic', ['audio'])
				]
			),
			{
				id: 'virtual-keyboard',
				parentId: 'representations',
				title: 'Piano keyboard',
				activity: {
					id: 'activity-virtual-keyboard',
					topicId: 'virtual-keyboard',
					layer: 'cultural',
					requiresNotation: false,
					tutorial: { steps: [] },
					pool: { questions: [choiceQuestion('q-virtual', 'virtual-keyboard', ['keyboard'])] }
				}
			}
		]
	};
}

function correctAnswer(question: V2Question): unknown {
	return question.expectedAnswer.value;
}

function answerAll(
	session: ReturnType<typeof createV2RepresentationCollectionQuizSession>,
	wrongIds: Set<string> = new Set()
) {
	let current = session;
	for (const question of session.questions) {
		if (wrongIds.has(question.id)) {
			current = submitV2QuizAnswer(current, 'wrong', question.id);
		}
		current = submitV2QuizAnswer(current, correctAnswer(question), question.id);
		current = goToNextV2Question(current);
	}
	return current;
}

describe('virtual representation collection derivation', () => {
	it('derives Sheet music, Piano keyboard and Note grid collections from tagged lessons', () => {
		const collections = getV2RepresentationCollections(contentCatalogV2);
		expect(collections.map((collection) => collection.representation)).toEqual([
			'staff',
			'keyboard',
			'grid'
		]);
		expect(collections.map((collection) => collection.id)).toEqual([
			'virtual-sheet-music',
			'virtual-keyboard',
			'virtual-note-grid'
		]);
		expect(collections.map((collection) => collection.title)).toEqual([
			'Sheet music',
			'Piano keyboard',
			'Note grid'
		]);

		for (const collection of collections) {
			expect(collection.lessons.length).toBeGreaterThan(0);
			expect(collection.quizId).toBeTruthy();
			expect(collection.topicIds.length).toBeGreaterThan(0);
		}

		// Entries reference source content instead of duplicating steps.
		const keyboard = getV2RepresentationCollection(contentCatalogV2, 'virtual-keyboard');
		expect(keyboard?.lessons.map((lesson) => [lesson.topicId, lesson.stepId])).toEqual([
			['note-representations', 'note-representations-explore'],
			['note-representations', 'note-representations-practice'],
			['note-names', 'note-names-explore'],
			['note-names', 'note-names-play']
		]);
		const sourceTopic = contentCatalogV2.topics.find((topic) => topic.id === 'note-names');
		expect(keyboard?.lessons[2]?.step).toBe(sourceTopic?.activity.tutorial.steps[0]);
	});

	it('gathers only tagged lessons in source order without duplicates', () => {
		const catalog = syntheticCatalog();
		const collections = getV2RepresentationCollections(catalog);
		const staff = collections.find((collection) => collection.representation === 'staff');
		const keyboard = collections.find((collection) => collection.representation === 'keyboard');
		expect(staff?.lessons.map((lesson) => lesson.stepId)).toEqual([
			'staff-read-1',
			'staff-write-1'
		]);
		expect(keyboard?.lessons.map((lesson) => lesson.stepId)).toEqual([
			'keyboard-read-1',
			'keyboard-manipulate-1'
		]);
		expect(new Set(keyboard?.lessons.map((lesson) => lesson.stepId)).size).toBe(
			keyboard?.lessons.length
		);
		expect(keyboard?.lessons.some((lesson) => lesson.stepId === 'untagged')).toBe(false);
		for (const collection of [staff, keyboard]) {
			const modes = collection?.lessons.map((lesson) => lesson.mode) ?? [];
			expect(modes.length).toBeGreaterThan(1);
			for (let index = 1; index < modes.length; index += 1) {
				expect(modes[index]).not.toBe(modes[index - 1]);
			}
		}
	});

	it('uses reading and writing for Sheet music and reading and manipulation for other surfaces', () => {
		for (const collection of getV2RepresentationCollections(contentCatalogV2)) {
			const modes = collection.lessons.map((lesson) => lesson.mode);
			expect(modes.length).toBeGreaterThan(1);
			if (collection.representation === 'staff') {
				expect(modes).toContain('read');
				expect(modes).toContain('write');
				expect(modes).not.toContain('manipulate');
			} else {
				expect(modes).toContain('read');
				expect(modes).toContain('manipulate');
				expect(modes).not.toContain('write');
			}
			for (let index = 1; index < modes.length; index += 1) {
				expect(modes[index], `${collection.id} lesson ${index}`).not.toBe(modes[index - 1]);
			}
		}
	});

	it('excludes virtual collections and their quizzes from the Guided path and Mixed quiz', () => {
		const collections = getV2RepresentationCollections(contentCatalogV2);
		const pathIds = new Set(getV2GuidedPathTopics(contentCatalogV2).map((topic) => topic.id));
		const data = createDefaultUserData('en');
		for (const collection of collections) {
			expect(pathIds.has(collection.id)).toBe(false);
			expect(pathIds.has(collection.topicId)).toBe(false);
			const mixedTopics = getV2MixedQuizTopics(contentCatalogV2, data).map((topic) => topic.id);
			expect(mixedTopics).not.toContain(collection.id);
		}
	});
});

describe('virtual collection tutorial and shared step completion', () => {
	it('exposes its own title, steps and derived progress from source steps', () => {
		const catalog = syntheticCatalog();
		const collection = getV2RepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const initial = getV2RepresentationCollectionProgress(
			catalog,
			createDefaultUserData('en'),
			collection.id
		);
		expect(initial).toMatchObject({
			status: 'not-started',
			completedSteps: 0,
			totalSteps: 2,
			done: false
		});

		let data = createDefaultUserData('en');
		const first = getV2RepresentationCollectionResumeStep(catalog, data, collection.id);
		expect(first?.stepId).toBe('keyboard-read-1');

		data = completeV2RepresentationCollectionStep(catalog, data, collection.id, 'keyboard-read-1', {
			at: T0
		});
		expect(getV2TutorialProgress(data, 'notes-topic')?.steps['keyboard-read-1']).toMatchObject({
			reached: true,
			passed: true
		});
		expect(getV2RepresentationCollectionProgress(catalog, data, collection.id)).toMatchObject({
			status: 'in-progress',
			completedSteps: 1,
			totalSteps: 2,
			currentStepId: 'keyboard-manipulate-1'
		});

		data = skipV2RepresentationCollectionStep(
			catalog,
			data,
			collection.id,
			'keyboard-manipulate-1',
			T1
		);
		expect(getV2RepresentationCollectionProgress(catalog, data, collection.id)).toMatchObject({
			status: 'done',
			completedSteps: 2,
			done: true
		});
	});

	it('shares completion with the source Topic tutorial in both directions', () => {
		const catalog = syntheticCatalog();
		const collection = getV2RepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');

		let data = createDefaultUserData('en');
		data = completeV2RepresentationCollectionStep(catalog, data, collection.id, 'keyboard-read-1', {
			at: T0
		});
		expect(getV2RepresentationCollectionProgress(catalog, data, collection.id).completedSteps).toBe(
			1
		);

		data = visitV2RepresentationCollectionStep(
			catalog,
			data,
			collection.id,
			'keyboard-manipulate-1',
			T1
		);
		expect(
			getV2TutorialProgress(data, 'notes-topic')?.steps['keyboard-manipulate-1']?.reached
		).toBe(true);
	});

	it('progresses a real virtual collection across lessons from different source Topics', () => {
		const collection = getV2RepresentationCollection(contentCatalogV2, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const transitionIndex = collection.lessons.findIndex(
			(lesson, index) => index > 0 && lesson.topicId !== collection.lessons[index - 1]?.topicId
		);
		expect(transitionIndex).toBeGreaterThan(0);
		const current = collection.lessons[transitionIndex];
		if (!current) throw new Error('expected cross-topic lesson');

		let data = createDefaultUserData('en');
		for (const lesson of collection.lessons.slice(0, transitionIndex)) {
			data = skipV2RepresentationCollectionStep(
				contentCatalogV2,
				data,
				collection.id,
				lesson.stepId,
				T0
			);
		}
		expect(() =>
			skipV2RepresentationCollectionStep(contentCatalogV2, data, collection.id, current.stepId, T1)
		).not.toThrow(/locked/i);
		const progressed = skipV2RepresentationCollectionStep(
			contentCatalogV2,
			data,
			collection.id,
			current.stepId,
			T1
		);
		expect(getV2TutorialProgress(progressed, current.topicId)?.steps[current.stepId]?.skipped).toBe(
			true
		);
	});

	it('enforces the collection step order independently from the source topic order', () => {
		const catalog = syntheticCatalog();
		const collection = getV2RepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		expect(() =>
			completeV2RepresentationCollectionStep(
				catalog,
				createDefaultUserData('en'),
				collection.id,
				'keyboard-manipulate-1',
				{ at: T0 }
			)
		).toThrow(/locked/i);
	});
});

describe('virtual representation collection quiz', () => {
	it('composes Questions tagged with the collection Representation from source Topics only', () => {
		const catalog = syntheticCatalog();
		const data = createDefaultUserData('en');
		const keyboardQuestions = getV2RepresentationCollectionQuizQuestions(
			catalog,
			'virtual-keyboard',
			data,
			T0
		);
		expect(keyboardQuestions.map((question) => question.id).sort()).toEqual([
			'q-both',
			'q-keyboard'
		]);
		const staffQuestions = getV2RepresentationCollectionQuizQuestions(
			catalog,
			'virtual-sheet-music',
			data,
			T0
		);
		expect(staffQuestions.map((question) => question.id).sort()).toEqual(['q-both', 'q-staff']);
	});

	it('updates shared SRS without storing a separate score or completion', () => {
		const catalog = syntheticCatalog();
		const collection = getV2RepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const initial = createDefaultUserData('en');

		let session = createV2RepresentationCollectionQuizSession(catalog, collection.id, initial, {
			seed: 1,
			now: T0
		});
		expect(session.scope).toBe('collection');
		expect(session.completed).toBe(false);
		expect(session.questions.map((question) => question.id).sort()).toEqual([
			'q-both',
			'q-keyboard'
		]);

		session = answerAll(session, new Set(['q-keyboard']));
		expect(session.completed).toBe(true);
		const next = recordV2RepresentationCollectionQuizSession(initial, session, T1);

		expect(getQuestionSrs(next, 'q-keyboard')).toMatchObject({
			intervalIndex: 0,
			lastResult: 'fail'
		});
		expect(getQuestionSrs(next, 'q-both')).toMatchObject({ lastResult: 'pass' });
		expect(next.reviewItems.some((item) => item.question.id === 'q-keyboard')).toBe(true);
		// No per-Topic quiz stats, virtual progress or separate score record is written.
		expect(next.topicProgress).toEqual({});
		expect(Object.keys(next.topicProgress).some((id) => id.startsWith('virtual-'))).toBe(false);
	});

	it('finds a collection by its quiz id', () => {
		const collection = getV2RepresentationCollection(contentCatalogV2, 'virtual-note-grid');
		expect(collection).toBeDefined();
		expect(
			getV2RepresentationCollectionByQuizId(contentCatalogV2, collection?.quizId ?? '')
		).toEqual(collection);
	});

	it('draws collection quiz questions in shared SRS order', () => {
		const catalog = syntheticCatalog();
		const collection = getV2RepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const seeded: UserData = {
			...createDefaultUserData('en'),
			questionSrs: {
				'q-both': {
					questionId: 'q-both',
					intervalIndex: 1,
					dueAt: '2026-12-20T10:00:00.000Z',
					lastResult: 'pass'
				},
				'q-keyboard': {
					questionId: 'q-keyboard',
					intervalIndex: 0,
					dueAt: '2027-01-10T10:00:00.000Z',
					lastResult: 'fail'
				}
			}
		};
		const ordered = getV2RepresentationCollectionQuizQuestions(catalog, collection.id, seeded, T0);
		expect(ordered.map((question) => question.id)).toEqual(['q-both', 'q-keyboard']);
	});
});
