import { test, expect } from '@playwright/test';

test.describe('Topic page', () => {
	test('shows breadcrumb, status, best score, Timeline and actions, and Retour restores only ancestor Sections', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('section-toggle-intervals-section').click();
		await page.getByTestId('topic-title-intervals').click();

		await expect(page).toHaveURL(/\/topics\/intervals$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Intervals' })).toBeVisible();
		const pageRoot = page.getByTestId('topic-page');
		await expect(pageRoot.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Topics');
		await expect(pageRoot.getByRole('navigation', { name: 'Breadcrumb' })).toContainText(
			'Intervals'
		);
		await expect(pageRoot.getByTestId('topic-status-badge')).toContainText('Not started');
		await expect(pageRoot.getByTestId('topic-best-score')).toContainText('Best score');
		await expect(page.getByTestId('topic-sessions')).toContainText('Past sessions');
		await expect(pageRoot.getByTestId('topic-page-tutorial')).toHaveAttribute(
			'href',
			'/topics/intervals/tutorial'
		);
		await expect(pageRoot.getByTestId('topic-page-quiz')).toHaveAttribute(
			'href',
			'/topics/intervals/quiz'
		);
		await expect(page.getByTestId('topic-page-explorer')).toHaveCount(0);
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

test.describe('v3 navigation shell', () => {
	test('opens a Section page, its Explore dropdown and returns to the highlighted Section', async ({
		page
	}) => {
		await page.goto('/');
		await expect(page.getByTestId('home-next-tutorial')).toHaveAttribute(
			'href',
			'/topics/frequency/tutorial'
		);
		await expect(page.getByTestId('home-new-quiz')).toBeVisible();
		await expect(page.getByTestId('home-review')).toHaveAttribute('href', '/review');

		await page.getByTestId('section-title-notes').click();
		await expect(page).toHaveURL(/\/sections\/notes$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Notes' })).toBeVisible();
		await expect(page.getByTestId('section-topic-link-note-names')).toHaveAttribute(
			'href',
			'/topics/note-names'
		);
		await expect(page.getByTestId('section-topic-tutorial-note-names')).toHaveAttribute(
			'href',
			'/topics/note-names/tutorial'
		);
		await expect(page.getByTestId('section-topic-quiz-note-names')).toHaveAttribute(
			'href',
			'/topics/note-names/quiz'
		);
		await expect(page.getByTestId('section-page-quiz')).toHaveAttribute(
			'href',
			'/sections/notes/quiz'
		);

		await page.getByTestId('section-page-explorer').click();
		await expect(page.getByTestId('explorer-option-explore-note-names')).toBeVisible();
		await page.keyboard.press('Escape');

		await page.getByTestId('section-back').click();
		await expect(page).toHaveURL(/\/\?highlight=notes$/);
		await expect(page.getByTestId('section-card-notes')).toHaveAttribute(
			'data-highlighted',
			'true'
		);
	});

	test('opens a virtual representation Topic from the Representations Section', async ({
		page
	}) => {
		await page.goto('/topics/virtual-keyboard');
		await expect(page.getByRole('heading', { level: 1, name: 'Piano keyboard' })).toBeVisible();
		await page.getByTestId('topic-page-tutorial').click();
		await expect(page).toHaveURL(/\/topics\/virtual-keyboard\/tutorial$/);
		await expect(page.getByTestId('tutorial')).toBeVisible();
	});
});
