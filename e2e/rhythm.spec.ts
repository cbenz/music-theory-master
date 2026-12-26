import { test, expect } from '@playwright/test';

test.describe('Rhythm & meter content', () => {
	test('plays a 4-beat pattern with a real-time playhead', async ({ page }) => {
		await page.goto('/topics/rhythmic-values/tutorial');
		const sequence = page.getByTestId('rhythm-pattern-sequence');
		await expect(sequence).toBeVisible();
		await expect(page.getByTestId('rhythm-pattern-sequence-total')).toHaveText('4 beats · 4.00 s');
		for (let index = 0; index < 4; index += 1) {
			await expect(page.getByTestId(`rhythm-pattern-sequence-segment-${index}`)).toBeVisible();
		}

		await page.getByTestId('rhythm-pattern-sequence-play').click();
		await expect(sequence).toHaveAttribute('data-playing', 'true');
		const playhead = page.getByTestId('rhythm-pattern-sequence-playhead');
		await expect(playhead).toBeVisible();
		const firstLeft = await playhead.evaluate((element) => (element as HTMLElement).style.left);
		await page.waitForTimeout(350);
		const secondLeft = await playhead.evaluate((element) => (element as HTMLElement).style.left);
		expect(parseFloat(secondLeft)).toBeGreaterThan(parseFloat(firstLeft));

		await page.getByTestId('rhythm-pattern-sequence-play').click();
		await expect(sequence).toHaveAttribute('data-playing', 'false');
		await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	});
});
