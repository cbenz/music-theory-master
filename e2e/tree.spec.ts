import { test, expect } from '@playwright/test';

test.describe('deep links and highlighted rows', () => {
	test('restores the highlighted Topic from a deep Topic URL and scrolls it into view', async ({
		page
	}) => {
		await page.goto('/topics/intervals');
		await expect(page.getByTestId('topic-page')).toBeVisible();

		await page.getByTestId('topic-back').click();
		await expect(page).toHaveURL(/\/\?highlight=intervals$/);
		await expect(page.getByTestId('section-card-intervals-section')).toHaveAttribute(
			'data-expanded',
			'true'
		);
		const row = page.getByTestId('topic-row-intervals');
		await expect(row).toHaveAttribute('data-highlighted', 'true');
		await expect(row).toBeInViewport();
	});

	test('restores a highlighted Section from a deep Section URL', async ({ page }) => {
		await page.goto('/sections/notes');
		await expect(page.getByTestId('section-page')).toBeVisible();

		await page.getByTestId('section-back').click();
		await expect(page).toHaveURL(/\/\?highlight=notes$/);
		const card = page.getByTestId('section-card-notes');
		await expect(card).toHaveAttribute('data-highlighted', 'true');
		await expect(card).toBeInViewport();
	});
});
