import { test, expect } from '@playwright/test';

test.describe('v2 pilot tutorial', () => {
	test('gates manipulation and mini-quiz, gives immediate feedback, allows retry and reaches success', async ({
		page
	}) => {
		await page.goto('/tutorials/activity-note-names');
		await expect(page.getByRole('heading', { level: 1, name: 'Name the notes' })).toBeVisible();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-explore'
		);
		await expect(page.getByTestId('mini-quiz-card')).toHaveAttribute('data-revealed', 'false');
		await expect(page.getByTestId('mini-quiz-status')).toContainText('Locked');
		await expect(page.getByTestId('next-disabled-wrapper')).toHaveAttribute(
			'aria-describedby',
			'v2-next-disabled-reason'
		);
		await expect(page.getByTestId('tutorial-next')).toBeDisabled();

		// The manipulation instruction sits above the content block.
		await expect(page.getByTestId('manipulation-instruction')).toContainText(
			'Play C, then another note'
		);

		await page.getByTestId('piano-key-C4').click();
		await expect(page.getByTestId('mini-quiz-card')).toHaveAttribute('data-revealed', 'false');
		await page.getByTestId('piano-key-D4').click();
		await expect(page.getByTestId('mini-quiz-card')).toHaveAttribute('data-revealed', 'true');
		await expect(page.getByTestId('manipulation-instruction')).toContainText(
			'Manipulation complete'
		);
		await expect(page.getByTestId('gate-hint')).toContainText('Answer the mini-quiz');

		// Immediate per-answer feedback with retry, no validation button and no auto-advance.
		await expect(
			page.getByTestId('mini-quiz-content').getByRole('button', { name: /^(Correct|Incorrect)$/ })
		).toHaveCount(0);
		await page.getByTestId('mini-quiz-option-note-names-mini-q1-E').click();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-E')).toContainText(
			'Incorrect'
		);
		await page.getByTestId('mini-quiz-option-note-names-mini-q1-D').click();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-D')).toContainText(
			'Correct'
		);
		await page.getByTestId('mini-quiz-option-note-names-mini-q2-B').click();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q2-B')).toContainText(
			'Correct'
		);
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-explore'
		);

		// Explanation popover.
		await page.getByTestId('mini-quiz-explanation-note-names-mini-q1-D').click();
		await expect(page.getByTestId('mini-quiz-explanation-popover')).toContainText(
			'The white key right after C is D.'
		);
		await page.keyboard.press('Escape');

		await expect(page.getByTestId('tutorial-next')).toBeEnabled();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);

		// Reload resumes the first unfinished step from a clean URL.
		await page.reload();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);

		// Going back keeps answers and correctness visible and locked.
		await page.getByTestId('tutorial-previous').click();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-explore'
		);
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-D')).toBeDisabled();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-D')).toContainText(
			'Correct'
		);
		await expect(page.getByTestId('mini-quiz-status')).toContainText('Checkpoint passed');

		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);
		await page.getByTestId('note-cell-E4').click();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('success-screen')).toBeVisible();
		await expect(page.getByTestId('success-trophy')).toBeVisible();
		await expect(
			page.getByRole('heading', { level: 1, name: 'You have completed this tutorial' })
		).toBeVisible();

		await page.reload();
		await expect(page.getByTestId('success-screen')).toBeVisible();
	});
});
