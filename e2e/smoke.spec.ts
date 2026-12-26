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

	test('opens the About page from the top bar and keeps the home free of a musical scope card', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		await expect(page.getByTestId('home')).not.toContainText('Musical scope');
		await expect(page.getByTestId('home')).not.toContainText('Périmètre musical');

		await page.getByTestId('topbar-about-link').click();
		await expect(page).toHaveURL(/\/about$/);
		await expect(
			page.getByRole('heading', { level: 1, name: 'About Music Theory Master' })
		).toBeVisible();
		const about = page.getByTestId('about-page');
		await expect(about).toContainText('Christophe Benz and contributors');
		await expect(about).toContainText('created to learn music theory in practice');
		await expect(about).toContainText('different systems and difficulties');
		await expect(about).toContainText('currently covers Western music only');
		await expect(about).toContainText(
			'Arabic music, Middle Eastern music, traditional Chinese music and traditional Japanese music'
		);
		await expect(page.getByTestId('about-wikipedia-link')).toHaveAttribute(
			'href',
			'https://en.wikipedia.org/wiki/Western_music'
		);

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow).toBeLessThanOrEqual(1);
	});
});
