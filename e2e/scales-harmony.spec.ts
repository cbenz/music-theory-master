import { test, expect } from '@playwright/test';

test.describe('Scales & keys and Harmony & progressions content', () => {
	test('reaches Scales & keys Topics, tutorial, quiz, Section quiz and Explore', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('section-card-scales-keys').click();
		await expect(page.getByTestId('topic-row-major-scale')).toBeVisible();
		await expect(page.getByTestId('topic-row-key-signatures')).toBeVisible();
		await expect(page.getByTestId('topic-tutorial-major-scale')).toHaveAttribute(
			'href',
			'/tutorials/major-scale'
		);
		await expect(page.getByTestId('topic-quiz-major-scale')).toHaveAttribute(
			'href',
			'/topics/major-scale/quiz'
		);
		await expect(page.getByTestId('section-quiz-scales-keys')).toHaveAttribute(
			'href',
			'/quizzes/quiz-scales-keys-recap'
		);
		await expect(page.getByTestId('section-explorer-scales-keys')).toBeVisible();

		await page.goto('/tutorials/major-scale');
		await expect(page.getByTestId('tutorial-current-step')).toBeVisible();
		await expect(page.getByTestId('note-playground')).toBeVisible();
		await page.getByTestId('piano-key-C4').click();
		await page.getByTestId('piano-key-D4').click();
		await page.getByTestId('piano-key-E4').click();
		await expect(page.getByTestId('mini-quiz-card')).toHaveAttribute('data-revealed', 'true');
		await page.getByTestId('mini-quiz-option-major-scale-degree-e-3').click();
		await page.getByTestId('mini-quiz-option-major-scale-note-degree-5-G').click();
		await expect(page.getByTestId('tutorial-next')).toBeEnabled();

		await page.goto('/topics/major-scale/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await page.getByTestId('v2-choice-3').click();
		await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');

		await page.goto('/quizzes/quiz-scales-keys-recap');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();

		await page.goto('/explore/explore-scales');
		await expect(page.getByTestId('synchronized-representation-keyboard')).toBeVisible();
	});

	test('reaches Harmony & progressions Topics, tutorial, quiz, Section quiz and Explore', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('section-card-harmony-progressions').click();
		await expect(page.getByTestId('topic-row-chords-in-a-key')).toBeVisible();
		await expect(page.getByTestId('topic-row-cadences')).toBeVisible();
		await expect(page.getByTestId('topic-tutorial-chords-in-a-key')).toHaveAttribute(
			'href',
			'/tutorials/chords-in-a-key'
		);
		await expect(page.getByTestId('topic-quiz-chords-in-a-key')).toHaveAttribute(
			'href',
			'/topics/chords-in-a-key/quiz'
		);
		await expect(page.getByTestId('section-quiz-harmony-progressions')).toHaveAttribute(
			'href',
			'/quizzes/quiz-harmony-progressions-recap'
		);
		await expect(page.getByTestId('section-explorer-harmony-progressions')).toBeVisible();

		await page.goto('/tutorials/chords-in-a-key');
		await expect(page.getByTestId('tutorial-current-step')).toBeVisible();
		await expect(page.getByTestId('note-playground')).toBeVisible();

		await page.goto('/topics/chords-in-a-key/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await page.getByTestId('v2-choice-c-major').click();
		await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');

		await page.goto('/quizzes/quiz-harmony-progressions-recap');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();

		await page.goto('/explore/explore-harmony');
		await expect(page.getByTestId('chords-explorer')).toBeVisible();
	});
});
