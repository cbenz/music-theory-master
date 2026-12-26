import { describe, expect, it } from 'vitest';
import {
	AWARD_THRESHOLDS,
	contentCatalog,
	createDefaultUserData,
	createEmptyQuizStates,
	createInMemoryAdapter,
	exportUserData,
	failReviewItem,
	goToNextQuestion,
	importUserData,
	loadUserData,
	recordMixedQuizSession,
	recordQuizResult,
	recordRepresentationCollectionQuizSession,
	recordSectionQuizSession,
	recordTopicAwardResults,
	saveUserData,
	skipTutorialStep,
	submitQuizAnswer,
	awardTierForStreak,
	deriveTopicAward,
	getTopicAward,
	nextAwardThreshold,
	passReviewItem,
	type ContentCatalog,
	type Question,
	type QuizSession,
	type Topic,
	type UserData
} from './index';

const AT = '2026-12-24T10:00:00.000Z';

function allCorrect(count: number): boolean[] {
	return Array.from({ length: count }, () => true);
}

function choiceQuestion(id: string, topicId = 'note-names'): Question {
	return {
		id,
		topicId,
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: `Prompt ${id}` },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['keyboard'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		}
	};
}

function topicWith(id: string, parentId: string, questions: Question[]): Topic {
	return {
		id,
		parentId,
		title: id,
		activity: {
			id: `activity-${id}`,
			topicId: id,
			layer: 'cultural',
			requiresNotation: false,
			tutorial: {
				steps: [
					{
						id: `${id}-step`,
						blocks: [{ kind: 'text', content: id }],
						representations: ['keyboard']
					}
				]
			},
			pool: { questions }
		}
	};
}

function catalogWith(): ContentCatalog {
	const qA = choiceQuestion('q-a', 'a');
	const qSection = choiceQuestion('q-section', 'a');
	return {
		sections: [
			{
				id: 'section',
				title: 'Section',
				quiz: {
					id: 'quiz-section',
					sectionId: 'section',
					requiresNotation: false,
					questions: [qSection]
				}
			}
		],
		topics: [topicWith('a', 'section', [qA])]
	};
}

function recordResults(
	data: UserData,
	results: boolean[],
	topicId = 'note-names',
	catalog: ContentCatalog = contentCatalog
): UserData {
	const question = choiceQuestion('q-award', topicId);
	return recordQuizResult(catalog, data, topicId, {
		at: AT,
		questionResults: results.map((correct) => ({ question, correct }))
	});
}

function completedSession(
	scope: 'mixed' | 'section' | 'collection',
	question: Question,
	answer: string
): QuizSession {
	const base: QuizSession = {
		scope,
		topicId: scope === 'collection' ? 'virtual-keyboard' : '',
		...(scope === 'section' ? { sectionId: 'section' } : {}),
		activityId:
			scope === 'section'
				? 'quiz-section'
				: scope === 'collection'
					? 'activity-virtual-keyboard'
					: 'mixed-quiz',
		seed: 1,
		questions: [question],
		currentIndex: 0,
		states: createEmptyQuizStates([question]),
		completed: false
	};
	let session = submitQuizAnswer(base, answer);
	session = goToNextQuestion(session);
	return session;
}

describe('Award thresholds', () => {
	it('derives Bronze, Silver, Gold and Platinum tiers from the first-try streak', () => {
		expect(AWARD_THRESHOLDS).toEqual([
			{ tier: 'bronze', threshold: 10 },
			{ tier: 'silver', threshold: 20 },
			{ tier: 'gold', threshold: 30 },
			{ tier: 'platinum', threshold: 50 }
		]);
		expect(awardTierForStreak(0)).toBeUndefined();
		expect(awardTierForStreak(9)).toBeUndefined();
		expect(awardTierForStreak(10)).toBe('bronze');
		expect(awardTierForStreak(19)).toBe('bronze');
		expect(awardTierForStreak(20)).toBe('silver');
		expect(awardTierForStreak(29)).toBe('silver');
		expect(awardTierForStreak(30)).toBe('gold');
		expect(awardTierForStreak(49)).toBe('gold');
		expect(awardTierForStreak(50)).toBe('platinum');
		expect(awardTierForStreak(120)).toBe('platinum');
	});

	it('exposes the next threshold after a streak', () => {
		expect(nextAwardThreshold(0)).toBe(10);
		expect(nextAwardThreshold(9)).toBe(10);
		expect(nextAwardThreshold(10)).toBe(20);
		expect(nextAwardThreshold(30)).toBe(50);
		expect(nextAwardThreshold(50)).toBeUndefined();
		expect(nextAwardThreshold(70)).toBeUndefined();
	});
});

describe('Award streak recording', () => {
	it('increments the Topic streak on first-try correct answers and crosses thresholds', () => {
		let data = createDefaultUserData('en');
		data = recordResults(data, allCorrect(9));
		expect(getTopicAward(data, 'note-names')).toEqual({ streak: 9 });
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 9,
			nextThreshold: 10
		});
		expect(deriveTopicAward(data, 'note-names').tier).toBeUndefined();

		data = recordResults(data, [true]);
		expect(getTopicAward(data, 'note-names')).toEqual({ streak: 10, tier: 'bronze' });
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 10,
			tier: 'bronze',
			nextThreshold: 20
		});

		data = recordResults(data, allCorrect(10));
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 20,
			tier: 'silver',
			nextThreshold: 30
		});

		data = recordResults(data, allCorrect(10));
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 30,
			tier: 'gold',
			nextThreshold: 50
		});

		data = recordResults(data, allCorrect(20));
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 50,
			tier: 'platinum'
		});
		expect(deriveTopicAward(data, 'note-names').nextThreshold).toBeUndefined();
	});

	it('resets the streak on a wrong first attempt but keeps the earned Award', () => {
		let data = createDefaultUserData('en');
		data = recordResults(data, allCorrect(10));
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 10,
			tier: 'bronze'
		});

		data = recordResults(data, [true, false, true]);
		expect(getTopicAward(data, 'note-names')).toEqual({ streak: 1, tier: 'bronze' });
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 1,
			tier: 'bronze',
			nextThreshold: 10
		});
	});

	it('updates the streak sequentially within a session, resetting after the wrong answer', () => {
		let data = createDefaultUserData('en');
		data = recordResults(data, [true, true, false, true, true, true]);
		expect(getTopicAward(data, 'note-names')).toEqual({ streak: 3 });

		data = recordTopicAwardResults(data, 'note-names', [true]);
		expect(getTopicAward(data, 'note-names')).toEqual({ streak: 4 });
	});

	it('keeps Award progress separate per Topic', () => {
		let data = createDefaultUserData('en');
		data = recordResults(data, allCorrect(10), 'note-names');
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({ streak: 10, tier: 'bronze' });
		expect(deriveTopicAward(data, 'intervals')).toMatchObject({ streak: 0 });
		expect(deriveTopicAward(data, 'intervals').tier).toBeUndefined();
	});
});

describe('Award isolation', () => {
	it('never lets Mixed, Section or collection quizzes change a Topic Award', () => {
		const catalog = catalogWith();
		const question = choiceQuestion('q-a', 'a');
		const initial = recordResults(createDefaultUserData('en'), allCorrect(5), 'a', catalog);
		const before = getTopicAward(initial, 'a');
		expect(before).toEqual({ streak: 5 });

		const mixed = recordMixedQuizSession(initial, completedSession('mixed', question, 'yes'), AT);
		const section = recordSectionQuizSession(
			catalog,
			initial,
			completedSession('section', question, 'yes'),
			AT
		);
		const collection = recordRepresentationCollectionQuizSession(
			initial,
			completedSession('collection', question, 'yes'),
			AT
		);

		expect(getTopicAward(mixed, 'a')).toEqual(before);
		expect(getTopicAward(section, 'a')).toEqual(before);
		expect(getTopicAward(collection, 'a')).toEqual(before);
	});

	it('never lets Mixed quiz answers reset an existing Topic streak', () => {
		const catalog = catalogWith();
		const question = choiceQuestion('q-a', 'a');
		const initial = recordResults(createDefaultUserData('en'), allCorrect(5), 'a', catalog);

		const mixed = recordMixedQuizSession(initial, completedSession('mixed', question, 'no'), AT);
		expect(getTopicAward(mixed, 'a')).toEqual({ streak: 5 });
	});

	it('keeps awards out of Review and Tutorial entry points', () => {
		const catalog = catalogWith();
		let data = recordResults(createDefaultUserData('en'), [false], 'a', catalog);
		const reviewItemId = data.reviewItems[0]?.id;
		if (!reviewItemId) throw new Error('expected a review item');
		data = recordResults(data, allCorrect(5), 'a', catalog);
		expect(getTopicAward(data, 'a')).toEqual({ streak: 5 });

		const passed = passReviewItem(data, reviewItemId, AT);
		const failed = failReviewItem(passed, reviewItemId, AT);
		const skipped = skipTutorialStep(catalog, failed, 'a', 'a-step', AT);

		expect(getTopicAward(passed, 'a')).toEqual({ streak: 5 });
		expect(getTopicAward(failed, 'a')).toEqual({ streak: 5 });
		expect(getTopicAward(skipped, 'a')).toEqual({ streak: 5 });
	});
});

describe('Award persistence', () => {
	it('round-trips Awards through reload and export/import', async () => {
		let data = createDefaultUserData('en');
		data = recordResults(data, allCorrect(12));
		expect(deriveTopicAward(data, 'note-names')).toMatchObject({
			streak: 12,
			tier: 'bronze'
		});

		const adapter = createInMemoryAdapter();
		await saveUserData(adapter, data);
		const reloaded = await loadUserData(adapter);
		expect(reloaded).toEqual(data);
		expect(deriveTopicAward(reloaded, 'note-names')).toMatchObject({
			streak: 12,
			tier: 'bronze'
		});

		const imported = importUserData(exportUserData(data));
		expect(imported).toEqual(data);
		expect(getTopicAward(imported, 'note-names')).toEqual({ streak: 12, tier: 'bronze' });
	});
});
