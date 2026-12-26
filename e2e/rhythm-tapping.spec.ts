import { test, expect } from '@playwright/test';

test.describe('Rhythm tapping quiz', () => {
	test('starts the tapping quiz with one countdown, chains attempts and records the result', async ({
		page
	}) => {
		await page.goto('/topics/tapping-accuracy/quiz');
		const quiz = page.getByTestId('rhythm-tapping');
		await expect(quiz).toBeVisible();

		await page.getByTestId('rhythm-tapping-attempts').selectOption('2');
		await page.getByTestId('rhythm-tapping-tolerance-large').click();
		await page.getByTestId('rhythm-tapping-tempo').evaluate((element) => {
			const input = element as HTMLInputElement;
			input.value = '120';
			input.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await expect(quiz).toHaveAttribute('data-attempts', '2');
		await expect(quiz).toHaveAttribute('data-tolerance', 'large');
		await expect(quiz).toHaveAttribute('data-tempo', '120');

		await page.getByTestId('rhythm-tapping-start').click();
		await expect(quiz).toHaveAttribute('data-playing', 'true');
		await expect(page.getByTestId('rhythm-tapping-status')).toContainText(/Countdown/i);

		await expect
			.poll(async () => parseFloat((await quiz.getAttribute('data-phase')) ?? '-99'), {
				timeout: 6000
			})
			.toBeGreaterThanOrEqual(0);

		await page.keyboard.press('j');
		for (let index = 0; index < 4; index += 1) {
			await page.waitForTimeout(160);
			await page.keyboard.press('j');
		}
		await page.getByTestId('rhythm-tapping-pad').dispatchEvent('pointerdown');

		await expect(quiz).toHaveAttribute('data-finished', 'true', { timeout: 12000 });
		await expect(page.getByTestId('rhythm-tapping-result')).toBeVisible();
		await expect(page.getByTestId('rhythm-tapping-total-score')).toContainText('/ 100');
		await expect(page.getByTestId('rhythm-tapping-timeline-lane-1')).toBeVisible();
		await expect(page.getByTestId('rhythm-tapping-timeline-lane-2')).toBeVisible();
		await expect(page.getByTestId('rhythm-tapping-best-score')).toContainText('/ 100');
		await expect(page.getByTestId('rhythm-tapping-trend')).toBeVisible();
		await expect(page.getByTestId('rhythm-tapping-curve')).toBeVisible();

		await page.waitForTimeout(200);
		await page.goto('/topics/tapping-accuracy');
		await expect(page.getByTestId('topic-best-score')).toContainText('/ 10');
		await expect(page.getByTestId('topic-sessions')).toContainText(/Quiz/i);
	});
});
