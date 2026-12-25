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
						tutorial: {
							status: 'done',
							steps: {},
							completedAtLeastOnce: true
						},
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

test.describe('guided path home', () => {
	test('shows the minimal hero, two outline CTAs and flips between Parcours and Sujets', async ({
		page
	}) => {
		await page.goto('/tutorials');

		await expect(page.getByRole('heading', { level: 1, name: 'Your guided path' })).toBeVisible();
		await expect(page.getByText('Home', { exact: true })).toBeVisible();
		const nextTutorial = page.getByTestId('next-tutorial');
		await expect(nextTutorial).toBeVisible();
		await expect(nextTutorial).toContainText('Start');
		await expect(nextTutorial).toHaveAttribute('data-slot', 'button');
		await expect(nextTutorial).toHaveAttribute('href', '/tutorials/frequency');
		// Prochain quiz appears only once at least one Topic Tutorial is done.
		await expect(page.getByTestId('next-quiz')).toHaveCount(0);

		// Removed home chrome is absent.
		await expect(page.getByText('See path')).toHaveCount(0);
		await expect(page.getByText('Explore music from sound to harmony')).toHaveCount(0);

		await expect(page.getByTestId('guided-path-list')).toBeVisible();
		await expect(page.getByTestId('v2-tree')).toHaveCount(0);
		const rows = page.locator('[data-testid^="path-row-"]');
		await expect(rows.first()).toHaveAttribute('data-testid', 'path-row-frequency');
		await expect(rows.nth(1)).toHaveAttribute('data-testid', 'path-row-note-names');

		await page.getByTestId('surface-tree').click();
		await expect(page.getByTestId('v2-tree')).toBeVisible();
		await expect(page.getByTestId('guided-path-list')).toHaveCount(0);

		await page.getByTestId('surface-path').click();
		await expect(page.getByTestId('guided-path-list')).toBeVisible();
		await expect(page.getByTestId('v2-tree')).toHaveCount(0);

		await nextTutorial.click();
		await expect(page).toHaveURL(/\/tutorials\/frequency$/);
		await expect(
			page.getByRole('heading', { level: 1, name: 'From vibration to pitch' })
		).toBeVisible();
	});

	test('Prochain tutoriel skips done Tutorials in between and switches to Continuer', async ({
		page
	}) => {
		await seedTopicProgress(page, ['frequency', 'note-names']);

		const nextTutorial = page.getByTestId('next-tutorial');
		await expect(nextTutorial).toContainText('Continue');
		await expect(nextTutorial).toContainText('Next tutorial');
		await expect(nextTutorial).toHaveAttribute('href', '/tutorials/intervals');
		await expect(page.getByTestId('path-row-intervals')).toHaveAttribute('data-next', 'true');
		await expect(page.getByTestId('path-row-note-names')).not.toHaveAttribute('data-next', 'true');

		const nextQuiz = page.getByTestId('next-quiz');
		await expect(nextQuiz).toBeVisible();
		await expect(nextQuiz).toContainText('Next quiz');
		await expect(nextQuiz).toHaveAttribute('href', '/quizzes/mixed');

		await nextTutorial.click();
		await expect(page).toHaveURL(/\/tutorials\/intervals$/);
	});

	test('shows Parcours terminé once every Tutorial in the path is done', async ({ page }) => {
		await seedTopicProgress(page, [
			'frequency',
			'note-names',
			'intervals',
			'sound-colour',
			'sound-properties',
			'volume',
			'waveform',
			'hearing-range',
			'frequency-perception',
			'simultaneous-frequencies',
			'harmonics',
			'strings',
			'interference-beating',
			'adsr-envelope',
			'staff-reading',
			'chords',
			'intervals-ratios',
			'chords-ratios',
			'intervals-consonance',
			'chords-consonance',
			'major-scale',
			'key-signatures',
			'chords-in-a-key',
			'cadences',
			'frequency-to-note',
			'note-to-frequency',
			'note-representations',
			'note-length',
			'volume-nuances',
			'note-names-world',
			'note-duration',
			'tempo-metronome',
			'measures',
			'rhythmic-values',
			'rhythmic-notation',
			'dotted-triplets',
			'tapping-accuracy'
		]);

		const nextTutorial = page.getByTestId('next-tutorial');
		await expect(nextTutorial).toContainText('Path complete');
		await expect(nextTutorial).toBeDisabled();
		await expect(page.getByTestId('path-next-badge')).toHaveCount(0);
	});
});
