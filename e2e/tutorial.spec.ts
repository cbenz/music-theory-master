import { test, expect } from '@playwright/test';

test.describe('pilot tutorial', () => {
	test('resumes the current Step after reload', async ({ page }) => {
		await page.goto('/topics/note-names/tutorial');
		const currentStep = page.getByTestId('tutorial-current-step');
		await expect(currentStep).toBeVisible();

		const initialStepId = await currentStep.getAttribute('data-step-id');
		const keys = page.locator('[data-testid^="piano-key-"]');
		await keys.nth(0).click();
		await keys.nth(1).click();
		await page.locator('[data-testid^="step-checkpoint-option-"]').first().click();
		await page.getByTestId('tutorial-next').click();
		await expect(currentStep).not.toHaveAttribute('data-step-id', initialStepId ?? '');
		const resumedStepId = await currentStep.getAttribute('data-step-id');
		expect(resumedStepId).toBeTruthy();

		await page.reload();
		await expect(currentStep).toHaveAttribute('data-step-id', resumedStepId ?? '');
	});
});
