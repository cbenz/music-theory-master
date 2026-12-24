import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

test.describe('app shell', () => {
	test('exposes the flag language menu and user menu with all destinations', async ({ page }) => {
		await page.goto('/');

		await page.getByTestId('language-menu-trigger').click();
		await expect(page.getByTestId('language-option-en')).toContainText('🇬🇧');
		await expect(page.getByTestId('language-option-en')).toContainText('English');
		await expect(page.getByTestId('language-option-fr')).toContainText('🇫🇷');
		await expect(page.getByTestId('language-option-fr')).toContainText('Français');
		await page.keyboard.press('Escape');

		await page.getByTestId('user-menu-trigger').click();
		await expect(page.getByTestId('user-menu-pinned')).toBeVisible();
		await expect(page.getByTestId('user-menu-pinned')).toHaveAttribute('href', '/pinned');
		await expect(page.getByTestId('user-menu-review')).toBeVisible();
		await expect(page.getByTestId('user-menu-review')).toHaveAttribute('href', '/quizzes');
		await expect(page.getByTestId('user-menu-data')).toBeVisible();
		await expect(page.getByTestId('user-menu-data')).toHaveAttribute('href', '/settings#data');
		await expect(page.getByTestId('user-menu-settings')).toBeVisible();
		await page.getByTestId('user-menu-settings').click();
		await expect(page).toHaveURL(/\/settings$/);
	});

	test('shows the due review count in the user menu', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('link', { name: 'Music Theory Master' })).toBeVisible();

		await page.evaluate(async () => {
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
					transaction.objectStore('documents').put(
						{
							version: 4,
							locale: 'en',
							settings: { hideStaff: false, noteNaming: 'letters', keyboardNoteNames: true },
							progress: {},
							topicProgress: {},
							questionSrs: {},
							exploreVisits: {},
							reviewItems: [
								{
									id: 'review-seeded',
									question: {
										id: 'seeded-question',
										topicId: 'sound-acoustics',
										layer: 'psychoacoustic',
										statement: { text: 'Seeded question' },
										expectedAnswer: { type: 'choice', value: 'higher' },
										representations: { default: 'audio', allowed: ['audio'] }
									},
									intervalIndex: 0,
									dueAt: '2020-01-01T00:00:00.000Z',
									lastResult: 'fail'
								}
							],
							pinnedQuestions: []
						},
						'user-data'
					);
					transaction.oncomplete = () => resolve();
					transaction.onerror = () => reject(transaction.error ?? new Error('write failed'));
				};
			});
		});

		await page.reload();
		await page.getByTestId('user-menu-trigger').click();
		await expect(page.getByTestId('user-menu-review-due-count')).toHaveText('1');
	});
});

test.describe('settings', () => {
	test('persists note naming and keyboard names, previews them, and exports them', async ({
		page
	}) => {
		await page.goto('/settings');

		await expect(
			page.getByRole('heading', { level: 3, name: 'Display', exact: true })
		).toBeVisible();
		await expect(
			page.getByRole('heading', { level: 3, name: 'Representations', exact: true })
		).toBeVisible();
		await expect(page.getByRole('heading', { level: 3, name: 'Data', exact: true })).toBeVisible();

		await expect(page.getByTestId('note-naming-letters')).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByTestId('note-representation-key-C4')).toContainText('C');

		await page.getByTestId('note-naming-solfege').click();
		await expect(page.getByTestId('note-naming-solfege')).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByTestId('note-representation-key-C4')).toContainText('Do');
		await expect(page.getByTestId('keyboard-names-inheritance')).toContainText('Solfège');

		await page.getByTestId('keyboard-note-names-switch').click();
		await expect(page.getByTestId('keyboard-note-names-switch')).toHaveAttribute(
			'data-state',
			'unchecked'
		);
		await expect(page.getByTestId('note-representation-key-C4')).not.toContainText('Do');

		await page.reload();
		await expect(page.getByTestId('note-naming-solfege')).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByTestId('keyboard-note-names-switch')).toHaveAttribute(
			'data-state',
			'unchecked'
		);
		await expect(page.getByTestId('note-representation-key-C4')).not.toContainText('Do');

		await page.getByTestId('keyboard-note-names-switch').click();
		await expect(page.getByTestId('note-representation-key-C4')).toContainText('Do');

		const [download] = await Promise.all([
			page.waitForEvent('download'),
			page.getByTestId('export-data').click()
		]);
		const path = await download.path();
		const exported = JSON.parse(await readFile(path, 'utf8')) as {
			settings: { noteNaming: string; keyboardNoteNames: boolean };
		};
		expect(exported.settings.noteNaming).toBe('solfege');
		expect(exported.settings.keyboardNoteNames).toBe(true);

		await page.goto('/explore/explore-note-names');
		await expect(page.getByTestId('explore-note-name')).toContainText('Do4');

		await page.goto('/explore/explore-chords');
		await expect(page.getByTestId('chord-explore-symbol')).toHaveText('C');
		await expect(page.getByTestId('chord-explore-notes')).toContainText('C · E · G');
	});

	test('defaults French to solfège and English to letters', async ({ page }) => {
		await page.addInitScript(() => localStorage.setItem('PARAGLIDE_LOCALE', 'fr'));
		await page.goto('/settings');

		await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
		await expect(
			page.getByRole('heading', { level: 3, name: 'Affichage', exact: true })
		).toBeVisible();
		await expect(page.getByTestId('note-naming-solfege')).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByTestId('note-representation-key-C4')).toContainText('Do');
		await expect(page.getByTestId('keyboard-names-inheritance')).toContainText('Solfège');
	});

	test('resolves keyboard names from local toggle, activity override and global setting', async ({
		page
	}) => {
		await page.goto('/explore/explore-note-names');
		await expect(page.getByTestId('note-representation-key-C4')).toContainText('C');

		await page.getByTestId('keyboard-note-names-toggle').click();
		await expect(page.getByTestId('note-representation-key-C4')).not.toContainText('C');

		await page.reload();
		await expect(page.getByTestId('note-representation-key-C4')).toContainText('C');

		await page.goto('/quizzes/quiz-note-names-construct-1');
		await page.getByTestId('quiz-start').click();
		await expect(page.getByTestId('note-representation-keyboard')).toBeVisible();
		await expect(page.getByTestId('note-representation-key-C4')).not.toContainText('C');
		await expect(page.getByTestId('keyboard-note-names-toggle')).toHaveCount(0);
	});

	test('uses popover help and fits mobile layouts without horizontal overflow', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/settings');
		await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow).toBeLessThanOrEqual(1);

		await page.getByTestId('note-naming-help-trigger').click();
		const noteHelp = page.getByTestId('note-naming-help-content');
		await expect(noteHelp).toBeVisible();
		await expect(noteHelp).toContainText('Letters or solfège');
		const noteBox = await noteHelp.boundingBox();
		expect(noteBox).not.toBeNull();
		expect(noteBox!.x).toBeGreaterThanOrEqual(0);
		expect(noteBox!.x + noteBox!.width).toBeLessThanOrEqual(390);
		await page.keyboard.press('Escape');

		await page.getByTestId('keyboard-names-help-trigger').scrollIntoViewIfNeeded();
		await page.getByTestId('keyboard-names-help-trigger').click();
		const keyboardHelp = page.getByTestId('keyboard-names-help-content');
		await expect(keyboardHelp).toBeVisible();
		await expect(keyboardHelp).toContainText('local toggle');
		const keyboardBox = await keyboardHelp.boundingBox();
		expect(keyboardBox).not.toBeNull();
		expect(keyboardBox!.x).toBeGreaterThanOrEqual(0);
		expect(keyboardBox!.x + keyboardBox!.width).toBeLessThanOrEqual(390);
	});
});
