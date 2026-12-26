import { test, expect } from '@playwright/test';

test.describe('pilot tutorial', () => {
	test('resumes the current Step and completion after reload', async ({ page }) => {
		await page.goto('/topics/note-names/tutorial');
		await page.getByTestId('piano-key-C4').click();
		await page.getByTestId('piano-key-D4').click();
		await page.getByTestId('step-checkpoint-option-note-names-explore-checkpoint-D').click();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);

		await page.reload();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-names-play'
		);

		await page.getByTestId('note-cell-E4').click();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('success-screen')).toBeVisible();

		await page.reload();
		await expect(page.getByTestId('success-screen')).toBeVisible();
	});
});
