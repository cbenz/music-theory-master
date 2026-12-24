import { test, expect, type Page } from '@playwright/test';

async function seedTopicProgress(page: Page, topicIds: string[]) {
	await page.goto('/tutorials');
	await page.evaluate(async (ids) => {
		await new Promise<void>((resolve, reject) => {
			const request = indexedDB.open('music-theory-master', 1);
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
				const topicProgress: Record<string, unknown> = {};
				for (const id of ids) {
					topicProgress[id] = {
						topicId: id,
						tutorial: { status: 'done', steps: {}, completedAtLeastOnce: true },
						quiz: {
							status: 'not-started',
							attempts: 0,
							successes: 0,
							recentSessions: [],
							completedAtLeastOnce: false
						}
					};
				}
				transaction.objectStore('documents').put(
					{
						version: 4,
						locale: 'en',
						settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
						progress: {},
						topicProgress,
						questionSrs: {},
						exploreVisits: {},
						reviewItems: [],
						pinnedQuestions: []
					},
					'user-data'
				);
				transaction.oncomplete = () => resolve();
				transaction.onerror = () => reject(transaction.error ?? new Error('write failed'));
			};
		});
	}, topicIds);
	await page.reload();
}

test.describe('Section actions', () => {
	test('launches the Section quiz from the Section header with a v2 question card', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('section-quiz-notes').click();
		await expect(page).toHaveURL(/\/quizzes\/quiz-notes-notation-recap$/);
		await expect(page.getByTestId('v2-section-quiz-page')).toBeVisible();
		await expect(page.getByRole('heading', { level: 1, name: 'Notes' })).toBeVisible();
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await expect(page.getByTestId('v2-quiz-question-counter')).toContainText('1 /');
	});

	test('launches the Section tutorial on the first unfinished Tutorial, skipping done ones', async ({
		page
	}) => {
		await seedTopicProgress(page, [
			'frequency-to-note',
			'note-to-frequency',
			'note-representations',
			'note-length',
			'volume-nuances',
			'note-names',
			'note-names-world'
		]);
		await page.goto('/');
		await page.getByTestId('section-tutorial-notes').click();
		await expect(page).toHaveURL(/\/tutorials\/staff-reading$/);
		await expect(
			page.getByRole('heading', { level: 1, name: 'Clefs, accidentals and note values' })
		).toBeVisible();
	});
});
