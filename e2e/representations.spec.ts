import { test, expect } from '@playwright/test';

test.describe('transverse representations', () => {
	test('shows the synchronized keyboard and note grid in a tutorial step with the historical name', async ({
		page
	}) => {
		await page.goto('/tutorials/note-names');
		await expect(page.getByTestId('tutorial-representation-keyboard')).toBeVisible();
		await expect(page.getByTestId('tutorial-representation-grid')).toBeVisible();
		await expect(page.getByTestId('representation-switch')).toHaveCount(0);
		await expect(page.getByTestId('tutorial-representations')).toHaveCount(0);
		await expect(page.getByText(/player-piano roll/i)).toBeVisible();

		await page.getByTestId('piano-key-C4').click();
		await expect(page.getByTestId('note-cell-C4')).toHaveAttribute('aria-pressed', 'true');
		await page.getByTestId('note-cell-D4').click();
		await expect(page.getByTestId('piano-key-D4')).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByTestId('piano-key-C4')).toHaveAttribute('aria-pressed', 'false');
	});

	test('shows every declared representation synchronized on a Question without toggles', async ({
		page
	}) => {
		await page.goto('/topics/note-names/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await expect(page.getByTestId('representation-switch')).toHaveCount(0);
		await expect(page.getByTestId('representation-toggles')).toHaveCount(0);
		await expect(page.getByTestId('synchronized-representation-keyboard')).toBeVisible();
		await expect(page.getByTestId('synchronized-representation-grid')).toBeVisible();
		await expect(page.getByTestId('synchronized-representation-staff')).toBeVisible();

		await page.getByTestId('note-representation-key-C4').click();
		await expect(page.getByTestId('note-representation-grid-C4')).toHaveAttribute(
			'aria-pressed',
			'true'
		);
	});

	test('lets an Explore activity add and remove surfaces while staying synchronized', async ({
		page
	}) => {
		await page.goto('/explore/explore-note-names');
		await expect(page.getByTestId('representation-toggles')).toBeVisible();
		await expect(page.getByTestId('synchronized-representation-keyboard')).toBeVisible();
		await expect(page.getByTestId('synchronized-representation-grid')).toHaveCount(0);

		await page.getByTestId('representation-toggle-grid').click();
		await expect(page.getByTestId('synchronized-representation-grid')).toBeVisible();
		await page.getByTestId('note-representation-key-C4').click();
		await expect(page.getByTestId('note-representation-grid-C4')).toHaveAttribute(
			'aria-pressed',
			'true'
		);

		await page.getByTestId('representation-toggle-keyboard').click();
		await expect(page.getByTestId('synchronized-representation-keyboard')).toHaveCount(0);
		await expect(page.getByTestId('synchronized-representation-grid')).toBeVisible();
	});

	test('keeps hide staff, non-staff fallback and the notation nudge behaviour', async ({
		page
	}) => {
		await page.goto('/topics/intervals/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await expect(page.getByTestId('notation-nudge')).toBeVisible();
		await expect(page.getByTestId('notation-nudge-link')).toHaveAttribute(
			'href',
			'/tutorials/note-names'
		);

		await page.goto('/settings');
		await page.getByTestId('hide-staff-toggle').click();
		await page.goto('/explore/explore-note-names');
		await expect(page.getByTestId('representation-toggle-staff')).toHaveCount(0);
		await expect(page.getByTestId('synchronized-representation-staff')).toHaveCount(0);
		await expect(page.getByTestId('notation-nudge')).toHaveCount(0);
	});

	test('lets an Explore sound lab add and remove waveform/spectrum views and oscillators', async ({
		page
	}) => {
		await page.goto('/explore/explore-timbre');
		await expect(page.getByTestId('representation-toggles')).toBeVisible();
		await expect(page.getByTestId('sound-scope-waveform')).toBeVisible();
		await expect(page.getByTestId('sound-scope-spectrum')).toHaveCount(0);
		await page.getByTestId('representation-toggle-spectrum').click();
		await expect(page.getByTestId('sound-scope-waveform')).toBeVisible();
		await expect(page.getByTestId('sound-scope-spectrum')).toBeVisible();
		await page.getByTestId('representation-toggle-waveform').click();
		await expect(page.getByTestId('sound-scope-waveform')).toHaveCount(0);
		await expect(page.getByTestId('sound-scope-spectrum')).toBeVisible();
		await expect(page.getByTestId('sound-lab-enable-b')).toBeVisible();
	});

	test('opens a virtual representation collection tutorial and its collection quiz', async ({
		page
	}) => {
		await page.goto('/');
		await expect(page.getByTestId('section-card-representations')).toHaveAttribute(
			'data-expanded',
			'false'
		);
		await page.getByTestId('section-toggle-representations').click();
		await expect(page.getByTestId('collection-title-virtual-keyboard')).toHaveAttribute(
			'href',
			'/tutorials/virtual-keyboard'
		);
		await expect(page.getByTestId('collection-title-virtual-note-grid')).toBeVisible();
		await expect(page.getByTestId('collection-title-virtual-sheet-music')).toBeVisible();

		await page.getByTestId('collection-title-virtual-keyboard').click();
		await expect(page).toHaveURL(/\/tutorials\/virtual-keyboard$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Piano keyboard' })).toBeVisible();
		await expect(page.getByTestId('tutorial-current-step')).toHaveAttribute(
			'data-step-id',
			'note-representations-explore'
		);

		await page.goto('/');
		await page.getByTestId('section-toggle-representations').click();
		await page.getByTestId('collection-quiz-virtual-keyboard').click();
		await expect(page).toHaveURL(/\/topics\/virtual-keyboard\/quiz$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Piano keyboard' })).toBeVisible();
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
	});
});
