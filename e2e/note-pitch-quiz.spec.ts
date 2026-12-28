import { test, expect, type Page } from '@playwright/test';

const VISUAL_TYPE = 'note:read:designate:discriminate';
const CONSTRUCTION_TYPE = 'note:read:play:construct';

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - window.innerWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
}

async function openFilteredQuiz(page: Page, typeKey: string) {
	await page.goto('/topics/note-pitch/quiz');
	await expect(page.getByTestId('quiz-settings')).toBeVisible();
	const keys = await page
		.locator('[data-testid^="quiz-question-type-"]')
		.evaluateAll((elements) =>
			elements.map((element) =>
				(element.getAttribute('data-testid') ?? '').replace('quiz-question-type-', '')
			)
		);
	for (const key of keys) {
		if (key !== typeKey) {
			await page.getByTestId(`quiz-question-type-${key}`).click();
		}
	}
	await expect(page.getByTestId('quiz-custom-mode-notice')).toBeVisible();
	await page.getByTestId('quiz-start').click();
	await expect(page.getByTestId('question-card')).toBeVisible();
}

async function answerCurrentQuestion(page: Page) {
	if (await page.getByTestId('auditory-comparison-prompt').isVisible()) {
		await page.getByTestId('auditory-play-both').click();
		await expect(page.getByTestId('choice-first')).toBeEnabled();
		await page.getByTestId('choice-first').click();
	} else if (await page.getByTestId('visual-comparison-prompt').isVisible()) {
		if (await page.getByTestId('visual-comparison-keyboard').isVisible()) {
			await page.locator('[data-testid^="visual-key-"]:not([disabled])').last().click();
		} else {
			await page.locator('[data-testid^="choice-"]').first().click();
		}
	} else if (await page.getByTestId('note-construction-prompt').isVisible()) {
		await page.locator('[data-testid^="note-construction-builder-cell-"]').first().click();
		await page.getByTestId('note-construction-validate').click();
	} else {
		throw new Error('unexpected Note pitch question control');
	}
	await expect(page.getByTestId('quiz-feedback')).toBeVisible();
}

async function completeFilteredQuiz(page: Page, typeKey: string, expectedTestId: string) {
	await openFilteredQuiz(page, typeKey);
	await expect(page.getByTestId(expectedTestId)).toBeVisible();
	await expectNoHorizontalOverflow(page);
	for (let index = 0; index < 3; index += 1) {
		await answerCurrentQuestion(page);
		await expectNoHorizontalOverflow(page);
		await page.getByTestId('quiz-next').click();
	}
	await expect(page.getByTestId('quiz-result-score')).toBeVisible();
	await expectNoHorizontalOverflow(page);
}

test.describe('Note pitch quiz responsive smoke', () => {
	test('runs visual multiple choice and piano-roll construction without horizontal overflow on mobile and desktop', async ({
		page
	}) => {
		for (const viewport of [
			{ width: 375, height: 812 },
			{ width: 1280, height: 800 }
		]) {
			await page.setViewportSize(viewport);
			await completeFilteredQuiz(page, VISUAL_TYPE, 'visual-comparison-prompt');
			await completeFilteredQuiz(page, CONSTRUCTION_TYPE, 'note-construction-prompt');
		}
	});
});
