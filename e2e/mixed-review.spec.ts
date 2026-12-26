import { test, expect, type Page } from '@playwright/test';

const FREQUENCY_ANSWERS: Record<string, string> = {
	'vibration-q1': 'pushes-air',
	'vibration-q2': 'higher-pitch',
	'compare-pitch-196-392': 'higher',
	'compare-pitch-523.25-261.63': 'lower',
	'compare-pitch-349.23-493.88': 'higher',
	'compare-pitch-349.23-220': 'lower'
};

async function seedFrequencyTutorialDone(page: Page) {
	await page.goto('/');
	await page.evaluate(async () => {
		await new Promise<void>((resolve, reject) => {
			const request = indexedDB.open('music-theory-master-v3', 1);
			request.onupgradeneeded = () => {
				const database = request.result;
				if (!database.objectStoreNames.contains('documents')) {
					database.createObjectStore('documents');
				}
			};
			request.onerror = () => reject(request.error ?? new Error('open failed'));
			request.onsuccess = () => {
				const database = request.result;
				const transaction = database.transaction('documents', 'readwrite');
				transaction.objectStore('documents').put(
					{
						version: 4,
						locale: 'en',
						settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
						progress: {},
						topicProgress: {
							frequency: {
								topicId: 'frequency',
								tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
								quiz: {
									status: 'not-started',
									attempts: 0,
									successes: 0,
									recentSessions: [],
									completedAtLeastOnce: false
								}
							}
						},
						questionSrs: {},
						exploreVisits: {},
						reviewItems: []
					},
					'user-data-v3'
				);
				transaction.oncomplete = () => resolve();
				transaction.onerror = () => reject(transaction.error ?? new Error('write failed'));
			};
		});
	});
	await page.reload();
}

async function makeReviewItemsDue(page: Page) {
	await page.evaluate(async () => {
		await new Promise<void>((resolve, reject) => {
			const request = indexedDB.open('music-theory-master-v3', 1);
			request.onerror = () => reject(request.error ?? new Error('open failed'));
			request.onsuccess = () => {
				const database = request.result;
				const transaction = database.transaction('documents', 'readwrite');
				const store = transaction.objectStore('documents');
				const get = store.get('user-data-v3');
				get.onerror = () => reject(get.error ?? new Error('read failed'));
				get.onsuccess = () => {
					const document = get.result as {
						reviewItems: Array<{ dueAt: string }>;
					};
					document.reviewItems = document.reviewItems.map((item) => ({
						...item,
						dueAt: '2020-01-01T00:00:00.000Z'
					}));
					store.put(document, 'user-data-v3');
				};
				transaction.oncomplete = () => resolve();
				transaction.onerror = () => reject(transaction.error ?? new Error('write failed'));
			};
		});
	});
}

test.describe('Mixed quiz and due review persistence', () => {
	test('persists shared SRS from a Mixed quiz and replays the due item after reload', async ({
		page
	}) => {
		await seedFrequencyTutorialDone(page);
		await page.goto('/review');
		await page.getByTestId('quizzes-mixed-start').click();
		await expect(page).toHaveURL(/\/review\/mixed$/);

		await page.getByTestId('quiz-start').click();
		const questionIds: string[] = [];
		for (let index = 0; index < Object.keys(FREQUENCY_ANSWERS).length; index += 1) {
			const card = page.getByTestId('question-card');
			const questionId = await card.getAttribute('data-question-id');
			if (!questionId) throw new Error('missing question id');
			questionIds.push(questionId);
			const correct = FREQUENCY_ANSWERS[questionId];
			if (!correct) throw new Error(`unexpected mixed question ${questionId}`);
			if (index === 0) {
				const buttons = page.getByTestId('response-card').locator('[data-testid^="choice-"]');
				const count = await buttons.count();
				for (let buttonIndex = 0; buttonIndex < count; buttonIndex += 1) {
					const id = await buttons.nth(buttonIndex).getAttribute('data-testid');
					if (id !== `choice-${correct}`) {
						await buttons.nth(buttonIndex).click();
						break;
					}
				}
				await expect(page.getByTestId('quiz-next')).toBeEnabled();
			}
			if ((await page.getByTestId('quiz-audio-gate').count()) > 0) {
				await page.getByTestId('prompt-audio-play').click();
				await expect(page.getByTestId(`choice-${correct}`)).toBeEnabled();
			}
			await page.getByTestId(`choice-${correct}`).click();
			await expect(page.getByTestId('quiz-next')).toBeEnabled();
			await page.getByTestId('quiz-next').click();
		}
		await expect(page.getByTestId('quiz-result-score')).toBeVisible();

		const seeded = await page.evaluate(async () => {
			return await new Promise<{
				reviewItems: Array<{ id: string }>;
				questionSrs: Record<string, unknown>;
			}>((resolve, reject) => {
				const request = indexedDB.open('music-theory-master-v3', 1);
				request.onerror = () => reject(request.error ?? new Error('open failed'));
				request.onsuccess = () => {
					const database = request.result;
					const transaction = database.transaction('documents', 'readonly');
					const get = transaction.objectStore('documents').get('user-data-v3');
					get.onerror = () => reject(get.error ?? new Error('read failed'));
					get.onsuccess = () => resolve(get.result as never);
				};
			});
		});
		expect(seeded.reviewItems).toHaveLength(1);
		expect(seeded.questionSrs[questionIds[0]]).toBeDefined();

		await makeReviewItemsDue(page);
		await page.goto('/review');
		const reviewItemId = seeded.reviewItems[0]?.id ?? '';
		await page.getByTestId(`review-replay-${reviewItemId}`).click();
		await page.getByTestId(`choice-${FREQUENCY_ANSWERS[questionIds[0]]}`).click();
		await expect(page.getByTestId('due-count-badge')).toHaveText('0');

		await page.reload();
		await expect(page.getByTestId('due-count-badge')).toHaveText('0');
		const persisted = await page.evaluate(async () => {
			return await new Promise<{
				reviewItems: Array<{ intervalIndex: number; dueAt: string; lastResult?: string }>;
				questionSrs: Record<string, { intervalIndex: number; dueAt: string; lastResult?: string }>;
				topicProgress: Record<
					string,
					{ tutorial: { status: string }; quiz: { attempts: number; bestScore?: number } }
				>;
			}>((resolve, reject) => {
				const request = indexedDB.open('music-theory-master-v3', 1);
				request.onerror = () => reject(request.error ?? new Error('open failed'));
				request.onsuccess = () => {
					const database = request.result;
					const transaction = database.transaction('documents', 'readonly');
					const get = transaction.objectStore('documents').get('user-data-v3');
					get.onerror = () => reject(get.error ?? new Error('read failed'));
					get.onsuccess = () => resolve(get.result as never);
				};
			});
		});
		expect(persisted.reviewItems[0]).toMatchObject({ intervalIndex: 1, lastResult: 'pass' });
		expect(persisted.questionSrs[questionIds[0]]).toMatchObject({
			intervalIndex: 1,
			lastResult: 'pass',
			dueAt: persisted.reviewItems[0]?.dueAt
		});
		expect(persisted.topicProgress.frequency?.quiz.attempts).toBe(0);
		expect(persisted.topicProgress.frequency?.quiz.bestScore).toBeUndefined();
		expect(persisted.topicProgress.frequency?.tutorial.status).toBe('done');
	});
});
