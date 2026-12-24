import { test, expect } from '@playwright/test';

test.describe('browser smoke', () => {
	test('switches locale twice through the flag dropdown and keeps it usable', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('link', { name: 'Music Theory Master' })).toBeVisible();

		await page.getByTestId('language-menu-trigger').click();
		await expect(page.getByTestId('language-option-en')).toContainText('🇬🇧');
		await expect(page.getByTestId('language-option-en')).toContainText('English');
		await expect(page.getByTestId('language-option-fr')).toContainText('🇫🇷');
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
		await page.goto('/tutorials/tutorial-vibration-to-pitch');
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
});
