import { test, expect } from '@playwright/test';

test.describe('pilot tutorial', () => {
	test('gates the checkpoint, resumes after reload and completes the tutorial', async ({
		page
	}) => {
		await page.goto('/topics/note-names/tutorial');
		await expect(page.getByRole('heading', { level: 1, name: 'Name the notes' })).toBeVisible();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-explore'
		);
		await expect(page.getByTestId('step-checkpoint-card')).toHaveAttribute(
			'data-revealed',
			'false'
		);
		await expect(page.getByTestId('step-checkpoint-status')).toContainText('Locked');
		await expect(page.getByTestId('tutorial-next')).toBeDisabled();
		await expect(page.getByTestId('skip-button')).toBeVisible();

		await page.getByTestId('piano-key-C4').click();
		await page.getByTestId('piano-key-D4').click();
		await expect(page.getByTestId('step-checkpoint-card')).toHaveAttribute('data-revealed', 'true');
		await page.getByTestId('step-checkpoint-option-note-names-explore-checkpoint-D').click();
		await expect(
			page.getByTestId('step-checkpoint-option-note-names-explore-checkpoint-D')
		).toContainText('Correct');
		await expect(page.getByTestId('tutorial-next')).toBeEnabled();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);

		// Reload resumes from persisted progress without a URL step parameter.
		await page.reload();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);

		await page.getByTestId('tutorial-previous').click();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-explore'
		);
		await expect(
			page.getByTestId('step-checkpoint-option-note-names-explore-checkpoint-D')
		).toBeDisabled();
		await expect(page.getByTestId('step-checkpoint-status')).toContainText('Checkpoint passed');

		await page.getByTestId('tutorial-next').click();
		await page.getByTestId('note-cell-E4').click();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('success-screen')).toBeVisible();
		await expect(page.getByTestId('success-trophy')).toBeVisible();

		await page.reload();
		await expect(page.getByTestId('success-screen')).toBeVisible();
	});
});
