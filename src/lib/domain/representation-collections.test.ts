import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	completeRepresentationCollectionStep,
	createDefaultUserData,
	createRepresentationCollectionQuizSession,
	getQuestionSrs,
	getGuidedPathTopics,
	getMixedQuizTopics,
	getRepresentationCollection,
	getRepresentationCollectionByQuizId,
	getRepresentationCollectionProgress,
	getRepresentationCollectionQuizQuestions,
	getRepresentationCollectionResumeStep,
	getRepresentationCollections,
	getTutorialProgress,
	goToNextQuestion,
	recordRepresentationCollectionQuizSession,
	skipRepresentationCollectionStep,
	submitQuizAnswer,
	visitRepresentationCollectionStep,
	type MixedActivity,
	type UserData,
	type ContentCatalog,
	type Question,
	type Step,
	type Topic
} from './index';

const T0 = '2026-12-21T10:00:00.000Z';
const T1 = '2026-12-22T10:00:00.000Z';

function choiceQuestion(
	id: string,
	topicId: string,
	representations: Question['representations'],
	answer = 'yes'
): Question {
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
	representations: Step['representations'],
	lessons: Step['representationLessons']
): Step {
	return {
		id,
		blocks: [{ kind: 'text', content: id }],
		representations,
		representationLessons: lessons
	};
}

function topicWith(id: string, parentId: string, steps: Step[], questions: Question[] = []): Topic {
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

function syntheticCatalog(): ContentCatalog {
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

function correctAnswer(question: Question): unknown {
	return question.expectedAnswer.value;
}

function answerAll(
	session: ReturnType<typeof createRepresentationCollectionQuizSession>,
	wrongIds: Set<string> = new Set()
) {
	let current = session;
	for (const question of session.questions) {
		if (wrongIds.has(question.id)) {
			current = submitQuizAnswer(current, 'wrong', question.id);
		}
		current = submitQuizAnswer(current, correctAnswer(question), question.id);
		current = goToNextQuestion(current);
	}
	return current;
}

describe('virtual representation collection derivation', () => {
	it('derives Sheet music, Piano keyboard and Piano roll collections from tagged lessons', () => {
		const collections = getRepresentationCollections(contentCatalog);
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
			'Piano roll'
		]);

		for (const collection of collections) {
			expect(collection.lessons.length).toBeGreaterThan(0);
			expect(collection.quizId).toBeTruthy();
			expect(collection.topicIds.length).toBeGreaterThan(0);
		}

		// Entries reference source content instead of duplicating steps.
		const keyboard = getRepresentationCollection(contentCatalog, 'virtual-keyboard');
		expect(keyboard?.lessons.map((lesson) => [lesson.topicId, lesson.stepId])).toEqual([
			['note-representations', 'note-representations-explore'],
			['note-representations', 'note-representations-practice'],
			['note-names', 'note-names-explore'],
			['note-names', 'note-names-play']
		]);
		const sourceTopic = contentCatalog.topics.find((topic) => topic.id === 'note-names');
		expect(keyboard?.lessons[2]?.step).toBe(sourceTopic?.activity.tutorial.steps[0]);
	});

	it('gathers only tagged lessons in source order without duplicates', () => {
		const catalog = syntheticCatalog();
		const collections = getRepresentationCollections(catalog);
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
		for (const collection of getRepresentationCollections(contentCatalog)) {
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
		const collections = getRepresentationCollections(contentCatalog);
		const pathIds = new Set(getGuidedPathTopics(contentCatalog).map((topic) => topic.id));
		const data = createDefaultUserData('en');
		for (const collection of collections) {
			expect(pathIds.has(collection.id)).toBe(false);
			expect(pathIds.has(collection.topicId)).toBe(false);
			const mixedTopics = getMixedQuizTopics(contentCatalog, data).map((topic) => topic.id);
			expect(mixedTopics).not.toContain(collection.id);
		}
	});
});

describe('virtual collection tutorial and shared step completion', () => {
	it('exposes its own title, steps and derived progress from source steps', () => {
		const catalog = syntheticCatalog();
		const collection = getRepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const initial = getRepresentationCollectionProgress(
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
		const first = getRepresentationCollectionResumeStep(catalog, data, collection.id);
		expect(first?.stepId).toBe('keyboard-read-1');

		data = completeRepresentationCollectionStep(catalog, data, collection.id, 'keyboard-read-1', {
			at: T0
		});
		expect(getTutorialProgress(data, 'notes-topic')?.steps['keyboard-read-1']).toMatchObject({
			reached: true,
			passed: true
		});
		expect(getRepresentationCollectionProgress(catalog, data, collection.id)).toMatchObject({
			status: 'in-progress',
			completedSteps: 1,
			totalSteps: 2,
			currentStepId: 'keyboard-manipulate-1'
		});

		data = skipRepresentationCollectionStep(
			catalog,
			data,
			collection.id,
			'keyboard-manipulate-1',
			T1
		);
		expect(getRepresentationCollectionProgress(catalog, data, collection.id)).toMatchObject({
			status: 'done',
			completedSteps: 2,
			done: true
		});
	});

	it('shares completion with the source Topic tutorial in both directions', () => {
		const catalog = syntheticCatalog();
		const collection = getRepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');

		let data = createDefaultUserData('en');
		data = completeRepresentationCollectionStep(catalog, data, collection.id, 'keyboard-read-1', {
			at: T0
		});
		expect(getRepresentationCollectionProgress(catalog, data, collection.id).completedSteps).toBe(
			1
		);

		data = visitRepresentationCollectionStep(
			catalog,
			data,
			collection.id,
			'keyboard-manipulate-1',
			T1
		);
		expect(getTutorialProgress(data, 'notes-topic')?.steps['keyboard-manipulate-1']?.reached).toBe(
			true
		);
	});

	it('progresses a real virtual collection across lessons from different source Topics', () => {
		const collection = getRepresentationCollection(contentCatalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const transitionIndex = collection.lessons.findIndex(
			(lesson, index) => index > 0 && lesson.topicId !== collection.lessons[index - 1]?.topicId
		);
		expect(transitionIndex).toBeGreaterThan(0);
		const current = collection.lessons[transitionIndex];
		if (!current) throw new Error('expected cross-topic lesson');

		let data = createDefaultUserData('en');
		for (const lesson of collection.lessons.slice(0, transitionIndex)) {
			data = skipRepresentationCollectionStep(
				contentCatalog,
				data,
				collection.id,
				lesson.stepId,
				T0
			);
		}
		expect(() =>
			skipRepresentationCollectionStep(contentCatalog, data, collection.id, current.stepId, T1)
		).not.toThrow(/locked/i);
		const progressed = skipRepresentationCollectionStep(
			contentCatalog,
			data,
			collection.id,
			current.stepId,
			T1
		);
		expect(getTutorialProgress(progressed, current.topicId)?.steps[current.stepId]?.skipped).toBe(
			true
		);
	});

	it('enforces the collection step order independently from the source topic order', () => {
		const catalog = syntheticCatalog();
		const collection = getRepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		expect(() =>
			completeRepresentationCollectionStep(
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
		const keyboardQuestions = getRepresentationCollectionQuizQuestions(
			catalog,
			'virtual-keyboard',
			data,
			T0
		);
		expect(keyboardQuestions.map((question) => question.id).sort()).toEqual([
			'q-both',
			'q-keyboard'
		]);
		const staffQuestions = getRepresentationCollectionQuizQuestions(
			catalog,
			'virtual-sheet-music',
			data,
			T0
		);
		expect(staffQuestions.map((question) => question.id).sort()).toEqual(['q-both', 'q-staff']);
	});

	it('updates shared SRS without storing a separate score or completion', () => {
		const catalog = syntheticCatalog();
		const collection = getRepresentationCollection(catalog, 'virtual-keyboard');
		if (!collection) throw new Error('expected keyboard collection');
		const initial = createDefaultUserData('en');

		let session = createRepresentationCollectionQuizSession(catalog, collection.id, initial, {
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
		const next = recordRepresentationCollectionQuizSession(initial, session, T1);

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
		const collection = getRepresentationCollection(contentCatalog, 'virtual-note-grid');
		expect(collection).toBeDefined();
		expect(getRepresentationCollectionByQuizId(contentCatalog, collection?.quizId ?? '')).toEqual(
			collection
		);
	});

	it('draws collection quiz questions in shared SRS order', () => {
		const catalog = syntheticCatalog();
		const collection = getRepresentationCollection(catalog, 'virtual-keyboard');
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
		const ordered = getRepresentationCollectionQuizQuestions(catalog, collection.id, seeded, T0);
		expect(ordered.map((question) => question.id)).toEqual(['q-both', 'q-keyboard']);
	});
});
