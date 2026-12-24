import { test, expect } from '@playwright/test';

test.describe('Notes Section content', () => {
	test('switches snapping on the frequency-to-note slider, shows Hz and identifies A4 as 440 Hz', async ({
		page
	}) => {
		await page.goto('/tutorials/frequency-to-note');
		await expect(
			page.getByRole('heading', { level: 1, name: 'From frequency to note' })
		).toBeVisible();

		const slider = page.getByTestId('frequency-note-slider');
		const hz = page.getByTestId('frequency-note-hz');
		const noteName = page.getByTestId('frequency-note-name');
		const snapToggle = page.getByTestId('frequency-note-snap-toggle');

		await expect(hz).toHaveText('440 Hz');
		await expect(noteName).toHaveText('A4');
		await expect(snapToggle).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByTestId('frequency-note-reference')).toContainText('440');

		await snapToggle.click();
		await expect(snapToggle).toHaveAttribute('aria-pressed', 'false');
		await slider.fill('450');
		await expect(hz).toHaveText('450 Hz');
		await expect(page.getByTestId('frequency-note-offset')).toBeVisible();
		await expect(noteName).toHaveText('A4');

		await snapToggle.click();
		await expect(snapToggle).toHaveAttribute('aria-pressed', 'true');
		await expect(hz).toHaveText('440 Hz');
		await expect(noteName).toHaveText('A4');
		await expect(page.getByTestId('frequency-note-offset')).toHaveCount(0);
	});

	test('uses solfège note labels in the note-names flow and localises Dans le monde in FR and EN', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('language-menu-trigger').click();
		await page.getByTestId('language-option-fr').click();
		await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

		await page.goto('/tutorials/note-names');
		await expect(page.getByRole('heading', { level: 1, name: 'Nommer les notes' })).toBeVisible();
		await page.getByTestId('piano-key-C4').click();
		await page.getByTestId('piano-key-D4').click();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-D')).toContainText('Ré');
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-E')).toContainText('Mi');
		await page.getByTestId('mini-quiz-option-note-names-mini-q1-D').click();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q1-D')).toContainText(
			'Correct'
		);
		await page.getByTestId('mini-quiz-option-note-names-mini-q2-B').click();
		await expect(page.getByTestId('mini-quiz-option-note-names-mini-q2-B')).toContainText(
			'Correct'
		);
		await page.getByTestId('tutorial-next').click();
		await page.getByTestId('note-cell-E4').click();
		await page.getByTestId('tutorial-next').click();
		await expect(page.getByTestId('success-screen')).toBeVisible();

		await page.goto('/topics/note-names-world');
		await expect(page.getByRole('heading', { level: 1, name: 'Dans le monde' })).toBeVisible();
		await page.goto('/topics/note-names-world/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await expect(page.getByTestId('v2-response-card')).toContainText(/C|D|E|F/);

		await page.goto('/tutorials');
		await page.getByTestId('language-menu-trigger').click();
		await page.getByTestId('language-option-en').click();
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		await page.goto('/topics/note-names-world');
		await expect(page.getByRole('heading', { level: 1, name: 'Around the world' })).toBeVisible();
	});

	test('reaches the new Notes Topics from the tree and renders their tutorials and quizzes', async ({
		page
	}) => {
		await page.goto('/');
		for (const topicId of [
			'frequency-to-note',
			'note-to-frequency',
			'note-representations',
			'note-length',
			'volume-nuances',
			'note-names-world'
		]) {
			await expect(page.getByTestId(`topic-row-${topicId}`)).toBeVisible();
		}

		await page.goto('/tutorials/note-to-frequency');
		await expect(page.getByTestId('note-frequency-buttons-block')).toBeVisible();
		await page.getByTestId('note-frequency-hz-toggle').click();
		await expect(page.getByTestId('note-frequency-hz-toggle')).toHaveAttribute(
			'aria-pressed',
			'false'
		);
		await expect(page.getByTestId('note-frequency-button-A4')).not.toContainText('Hz');
		await page.getByTestId('note-frequency-button-A3').click();
		await expect(page.getByTestId('note-frequency-selected')).toHaveText('A3');

		await page.goto('/tutorials/note-length');
		await expect(page.getByTestId('note-length-slider-block')).toBeVisible();
		await page.getByTestId('note-length-slider').fill('2.5');
		await expect(page.getByTestId('note-length-seconds')).toHaveText('2.5 s');
		await expect(page.getByTestId('note-length-category')).toHaveText('Long');

		await page.goto('/tutorials/volume-nuances');
		await expect(page.getByTestId('volume-nuances-block')).toBeVisible();
		await page.getByTestId('nuance-button-pp').click();
		await expect(page.getByTestId('volume-amplitude')).toHaveText('15 %');
		await page.getByTestId('nuance-button-ff').click();
		await expect(page.getByTestId('volume-amplitude')).toHaveText('100 %');

		await page.goto('/tutorials/note-representations');
		await expect(page.getByTestId('tutorial-representation-keyboard')).toBeVisible();
		await expect(page.getByTestId('tutorial-representation-grid')).toBeVisible();

		await page.goto('/topics/frequency-to-note/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await expect(page.getByTestId('v2-quiz-prompt')).toContainText('Hz');

		await page.goto('/topics/note-length/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
		await expect(page.getByTestId('v2-response-card')).toBeVisible();
	});
});
