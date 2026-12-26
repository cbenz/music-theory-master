import { test, expect } from '@playwright/test';

test.describe('browser smoke', () => {
	test('switches locale twice through the language dropdown and keeps it usable', async ({
		page
	}) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('link', { name: 'Music Theory Master' })).toBeVisible();

		await page.getByTestId('language-menu-trigger').click();
		await expect(page.getByTestId('language-option-en')).toContainText('English');
		await expect(page.getByTestId('language-option-fr')).toContainText('Français');
		await page.getByTestId('language-option-fr').click();

		await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
		await expect(page.getByTestId('language-menu-trigger')).toContainText('Français');
		await page.getByTestId('language-menu-trigger').click();
		await expect(page.getByTestId('language-option-fr')).toBeVisible();
		await page.getByTestId('language-option-en').click();

		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByTestId('language-menu-trigger')).toContainText('English');
	});

	test('refreshes a deep English URL', async ({ page }) => {
		await page.goto('/topics/frequency/tutorial');
		await expect(
			page.getByRole('heading', { level: 1, name: 'From vibration to pitch' })
		).toBeVisible();

		await page.reload();
		await expect(
			page.getByRole('heading', { level: 1, name: 'From vibration to pitch' })
		).toBeVisible();
		await expect(page.getByTestId('tutorial-current-step')).toBeVisible();
	});

	test('reloads offline after first visit', async ({ page, context }) => {
		await page.goto('/topics/frequency');
		await expect(page.getByRole('heading', { level: 1, name: 'Frequency' })).toBeVisible();

		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
		});
		await page.reload();
		await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, {
			timeout: 15_000
		});

		await context.setOffline(true);
		await page.reload();
		await expect(page.getByRole('heading', { level: 1, name: 'Frequency' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Topics' }).first()).toBeVisible();
		await context.setOffline(false);
	});

	test('opens the About page from the top bar on mobile without horizontal overflow', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		await page.getByTestId('topbar-about-link').click();
		await expect(page).toHaveURL(/\/about$/);
		await expect(page.getByTestId('about-page')).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow).toBeLessThanOrEqual(1);
	});
});

test.describe('Custom quiz smoke', () => {
	test('builds, stars, lists and launches a Custom quiz on mobile', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/custom-quiz');
		await expect(
			page.getByRole('heading', { level: 1, name: 'Custom quiz builder' })
		).toBeVisible();

		await page.getByTestId('custom-quiz-title').fill('Mes accords');
		await page.getByTestId('custom-quiz-generator-note').click();
		await page.getByTestId('custom-quiz-generator-chord').click();
		await page.getByTestId('custom-quiz-chord-type-major').click();
		await page.getByTestId('custom-quiz-chord-type-major7').click();
		await page.getByTestId('custom-quiz-length').fill('2');
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow).toBeLessThanOrEqual(1);

		await page.getByTestId('custom-quiz-star').click();
		await page.waitForTimeout(150);

		await page.goto('/favorites');
		await expect(page.getByTestId('favorites-custom-quizzes-list')).toBeVisible();
		await page.locator('[data-testid^="favorite-custom-quiz-link-"]').first().click();

		await expect(page).toHaveURL(/\/custom-quiz\?quiz=/);
		await expect(page.getByTestId('custom-quiz-preparation')).toBeVisible();

		await page.getByTestId('custom-quiz-launch').click();
		await expect(page.getByTestId('question-card')).toBeVisible();
	});
});
