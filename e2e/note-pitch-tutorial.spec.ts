import { test, expect, type Page } from '@playwright/test';

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - window.innerWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
}

test.describe('Note pitch tutorial responsive smoke', () => {
	for (const viewport of [
		{ width: 375, height: 812 },
		{ width: 1280, height: 800 }
	]) {
		test(`reaches every Tutorial Step and completes at ${viewport.width}x${viewport.height} without horizontal overflow`, async ({
			page
		}) => {
			await page.setViewportSize(viewport);
			await page.goto('/topics/note-pitch/tutorial');
			await expect(page.getByTestId('tutorial-current-step')).toBeVisible();
			await expectNoHorizontalOverflow(page);

			for (let index = 0; index < 5; index += 1) {
				await expectNoHorizontalOverflow(page);
				await page.getByTestId('skip-button').click();
				await expect(page.getByTestId('skip-dialog')).toBeVisible();
				await page.getByTestId('confirm-skip').click();
			}
			await expect(page.getByTestId('success-screen')).toBeVisible();
			await expectNoHorizontalOverflow(page);
		});
	}
});
