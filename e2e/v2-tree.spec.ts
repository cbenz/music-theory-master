import { test, expect } from '@playwright/test';

test.describe('v2 Sections/Topics tree and Topic page', () => {
	test('opens a closed Section card anywhere, closes it only via arrow/title and resets with open/close all', async ({
		page
	}) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { level: 1, name: 'Topics' })).toBeVisible();

		const intervals = page.getByTestId('section-card-intervals-section');
		await expect(intervals).toHaveAttribute('data-expanded', 'false');
		// Clicking the card outside the title/arrow opens it.
		await intervals.click({ position: { x: 5, y: 5 } });
		await expect(intervals).toHaveAttribute('data-expanded', 'true');
		await expect(page.getByTestId('topic-row-intervals')).toBeVisible();

		// Clicking inside an open card's body does not close it.
		await page.getByTestId('topic-row-intervals').locator('p').click();
		await expect(intervals).toHaveAttribute('data-expanded', 'true');

		// The arrow/title control closes it.
		await page.getByTestId('section-toggle-intervals-section').click();
		await expect(intervals).toHaveAttribute('data-expanded', 'false');

		await page.getByTestId('tree-open-all').click();
		for (const id of [
			'sound-acoustics',
			'notes',
			'rhythm-meter',
			'intervals-section',
			'scales-keys',
			'chords-section',
			'harmony-progressions'
		]) {
			await expect(page.getByTestId(`section-card-${id}`)).toHaveAttribute('data-expanded', 'true');
		}
		await page.getByTestId('tree-close-all').click();
		for (const id of ['sound-acoustics', 'notes', 'intervals-section', 'chords-section']) {
			await expect(page.getByTestId(`section-card-${id}`)).toHaveAttribute(
				'data-expanded',
				'false'
			);
		}
	});

	test('links Topic rows to Topic, Tutorial, Quiz and Explorer modes', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByTestId('topic-title-note-names')).toHaveAttribute(
			'href',
			'/topics/note-names'
		);
		await expect(page.getByTestId('topic-open-note-names')).toHaveAttribute(
			'href',
			'/topics/note-names'
		);
		await expect(page.getByTestId('topic-tutorial-note-names')).toHaveAttribute(
			'href',
			'/tutorials/note-names'
		);
		await expect(page.getByTestId('topic-quiz-note-names')).toHaveAttribute(
			'href',
			'/topics/note-names/quiz'
		);
		await expect(page.getByTestId('topic-explorer-note-names')).toHaveAttribute(
			'href',
			'/explore/explore-note-names'
		);

		await page.getByTestId('topic-tutorial-note-names').click();
		await expect(page).toHaveURL(/\/tutorials\/note-names$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Name the notes' })).toBeVisible();

		// Several Explore tools become a dropdown.
		await page.goto('/');
		await page.getByTestId('section-toggle-intervals-section').click();
		await page.getByTestId('topic-explorer-intervals').click();
		await expect(page.getByTestId('explorer-option-explore-interval-identification')).toBeVisible();
		await expect(page.getByTestId('explorer-option-explore-interval-construction')).toBeVisible();
	});

	test('status menu keeps Done disabled until the Tutorial was completed once', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('status-menu-note-names').click();
		const done = page.getByTestId('status-done-note-names');
		await expect(done).toHaveAttribute('aria-disabled', 'true');
		await page.getByRole('menuitem', { name: 'In progress' }).click();
		await expect(
			page.getByTestId('topic-row-note-names').getByTestId('topic-status-dot')
		).toHaveAttribute('aria-label', 'In progress');

		// Complete the Tutorial by skipping its two steps.
		await page.goto('/tutorials/note-names');
		await page.getByTestId('skip-button').click();
		await page.getByTestId('confirm-skip').click();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('success-screen')).toBeVisible();

		await page.goto('/');
		await page.getByTestId('status-menu-note-names').click();
		await expect(page.getByTestId('status-done-note-names')).not.toHaveAttribute(
			'aria-disabled',
			'true'
		);
		await page.getByTestId('status-done-note-names').click();
		await expect(
			page.getByTestId('topic-row-note-names').getByTestId('topic-status-dot')
		).toHaveAttribute('aria-label', 'Done');
	});

	test('Topic page shows breadcrumb, status, best score, Timeline and actions, and Retour restores only ancestor Sections', async ({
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
