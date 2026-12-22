import { test, expect } from '@playwright/test';

test.describe('browser smoke', () => {
	test('switches locale twice and keeps language buttons usable', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('link', { name: 'Topics' })).toBeVisible();

		await page.getByRole('button', { name: 'Français' }).click();
		await expect(page.getByRole('link', { name: 'Sujets' })).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
		await expect(page.getByRole('button', { name: 'Français' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(page.getByRole('button', { name: 'Français' })).toBeEnabled();
		await expect(page.getByRole('button', { name: 'English' })).toBeEnabled();

		await page.getByRole('button', { name: 'English' }).click();
		await expect(page.getByRole('link', { name: 'Topics' })).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(page.getByRole('button', { name: 'Français' })).toBeEnabled();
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
