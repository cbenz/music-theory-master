import { test, expect, type Page } from '@playwright/test';

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - window.innerWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
}

test.describe('Note pitch quiz responsive smoke', () => {
	for (const viewport of [
		{ width: 375, height: 812 },
		{ width: 1280, height: 800 }
	]) {
		test(`starts the Note pitch quiz at ${viewport.width}x${viewport.height} without horizontal overflow`, async ({
			page
		}) => {
			await page.setViewportSize(viewport);
			await page.goto('/topics/note-pitch/quiz');
			await expect(page.getByTestId('quiz-settings')).toBeVisible();
			await expectNoHorizontalOverflow(page);
			await page.getByTestId('quiz-start').click();
			await expect(page.getByTestId('question-card')).toBeVisible();
			await expectNoHorizontalOverflow(page);
		});
	}
});
