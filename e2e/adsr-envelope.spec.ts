import { test, expect } from '@playwright/test';

test.describe('ADSR envelope', () => {
	test('plays a looped envelope with a pause without crashing at zero decay', async ({ page }) => {
		const pageErrors: string[] = [];
		page.on('pageerror', (error) => pageErrors.push(error.message));

		await page.goto('/explore/explore-adsr-envelope');
		const explorer = page.getByTestId('envelope-explorer');
		await expect(explorer).toBeVisible();

		await page.getByTestId('envelope-attack').fill('0');
		await page.getByTestId('envelope-decay').fill('0');
		await page.getByTestId('envelope-sustain').fill('0.5');
		await page.getByTestId('envelope-release').fill('0');
		await expect(explorer).toHaveAttribute('data-decay', '0');
		await expect(page.getByTestId('envelope-decay')).toHaveValue('0');

		// One non-looping pass at zero decay finishes cleanly.
		await page.getByTestId('envelope-play').click();
		await expect(explorer).toHaveAttribute('data-playing', 'true');
		await expect
			.poll(async () => Number(await explorer.getAttribute('data-cycles')), { timeout: 5000 })
			.toBeGreaterThanOrEqual(1);
		await expect(explorer).toHaveAttribute('data-playing', 'false', { timeout: 5000 });

		// Loop repeats the envelope after the short pause without errors.
		await page.getByTestId('envelope-loop').click();
		await expect(explorer).toHaveAttribute('data-loop', 'true');
		await page.getByTestId('envelope-play').click();
		await expect(explorer).toHaveAttribute('data-playing', 'true');
		await expect
			.poll(async () => Number(await explorer.getAttribute('data-cycles')), { timeout: 6000 })
			.toBeGreaterThanOrEqual(3);
		await page.getByTestId('envelope-play').click();
		await expect(explorer).toHaveAttribute('data-playing', 'false');
		expect(pageErrors).toEqual([]);
	});
});
