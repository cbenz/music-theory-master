import { test, expect } from '@playwright/test';

test.describe('v2 Topic page', () => {
	test('shows breadcrumb, status, best score, Timeline and actions, and Retour restores only ancestor Sections', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('section-toggle-intervals-section').click();
		await page.getByTestId('topic-title-intervals').click();

		await expect(page).toHaveURL(/\/topics\/intervals$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Intervals' })).toBeVisible();
		const pageRoot = page.getByTestId('v2-topic-page');
		await expect(pageRoot.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Topics');
		await expect(pageRoot.getByRole('navigation', { name: 'Breadcrumb' })).toContainText(
			'Intervals'
		);
		await expect(pageRoot.getByTestId('topic-status-badge')).toContainText('Not started');
		await expect(pageRoot.getByTestId('topic-best-score')).toContainText('Best score');
		await expect(page.getByTestId('topic-sessions')).toContainText('Past sessions');
		await expect(pageRoot.getByTestId('topic-page-tutorial')).toHaveAttribute(
			'href',
			'/tutorials/intervals'
		);
		await expect(pageRoot.getByTestId('topic-page-quiz')).toHaveAttribute(
			'href',
			'/topics/intervals/quiz'
		);
		await expect(pageRoot.getByTestId('topic-page-explorer')).toBeVisible();
		await expect(page.locator('aside')).toHaveCount(0);

		await pageRoot.getByTestId('topic-back').click();
		await expect(page).toHaveURL(/\/\?highlight=intervals$/);
		await expect(page.getByTestId('section-card-intervals-section')).toHaveAttribute(
			'data-expanded',
			'true'
		);
		await expect(page.getByTestId('section-card-notes')).toHaveAttribute('data-expanded', 'false');
		const row = page.getByTestId('topic-row-intervals');
		await expect(row).toHaveAttribute('data-highlighted', 'true');
		await expect(row).toBeInViewport();
	});
});
