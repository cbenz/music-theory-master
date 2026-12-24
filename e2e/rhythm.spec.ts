import { test, expect } from '@playwright/test';

test.describe('Rhythm & meter content', () => {
	test('reaches all rhythm Topics from the tree with Tutorial, Quiz and Explore actions', async ({
		page
	}) => {
		await page.goto('/');
		const section = page.getByTestId('section-card-rhythm-meter');
		await expect(section).toHaveAttribute('data-expanded', 'true');

		for (const topicId of [
			'note-duration',
			'tempo-metronome',
			'measures',
			'rhythmic-values',
			'rhythmic-notation',
			'dotted-triplets',
			'tapping-accuracy'
		]) {
			await expect(page.getByTestId(`topic-row-${topicId}`)).toBeVisible();
			await expect(page.getByTestId(`topic-tutorial-${topicId}`)).toHaveAttribute(
				'href',
				`/tutorials/${topicId}`
			);
			await expect(page.getByTestId(`topic-quiz-${topicId}`)).toHaveAttribute(
				'href',
				`/topics/${topicId}/quiz`
			);
		}

		await expect(page.getByTestId('topic-explorer-rhythmic-values')).toHaveAttribute(
			'href',
			'/explore/explore-rhythm-values'
		);
		await expect(page.getByTestId('section-explorer-rhythm-meter')).toBeVisible();
		await expect(page.getByTestId('section-quiz-rhythm-meter')).toHaveAttribute(
			'href',
			'/quizzes/quiz-rhythm-meter-recap'
		);

		// Explore tools open the v2 rhythm playground and record the visit.
		await page.getByTestId('topic-explorer-rhythmic-values').click();
		await expect(page).toHaveURL(/\/explore\/explore-rhythm-values$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Rhythm pattern' })).toBeVisible();
		await expect(page.getByTestId('explore-pattern')).toBeVisible();
		await expect(page.getByText('Visit saved locally')).toBeVisible();
	});

	test('plays a 4-beat pattern with a real-time playhead', async ({ page }) => {
		await page.goto('/tutorials/rhythmic-values');
		const sequence = page.getByTestId('rhythm-pattern-sequence');
		await expect(sequence).toBeVisible();
		await expect(page.getByTestId('rhythm-pattern-sequence-total')).toHaveText('4 beats · 4.00 s');
		for (let index = 0; index < 4; index += 1) {
			await expect(page.getByTestId(`rhythm-pattern-sequence-segment-${index}`)).toBeVisible();
		}

		await page.getByTestId('rhythm-pattern-sequence-play').click();
		await expect(sequence).toHaveAttribute('data-playing', 'true');
		const playhead = page.getByTestId('rhythm-pattern-sequence-playhead');
		await expect(playhead).toBeVisible();
		const firstLeft = await playhead.evaluate((element) => (element as HTMLElement).style.left);
		await page.waitForTimeout(350);
		const secondLeft = await playhead.evaluate((element) => (element as HTMLElement).style.left);
		expect(parseFloat(secondLeft)).toBeGreaterThan(parseFloat(firstLeft));

		await page.getByTestId('rhythm-pattern-sequence-play').click();
		await expect(sequence).toHaveAttribute('data-playing', 'false');
		await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	});

	test('changes tempo in the metronome and updates the visible pulse and seconds timeline', async ({
		page
	}) => {
		await page.goto('/tutorials/tempo-metronome');
		const metronome = page.getByTestId('rhythm-metronome');
		await expect(metronome).toHaveAttribute('data-tempo', '60');
		await expect(page.getByTestId('rhythm-metronome-seconds-per-beat')).toHaveText(
			'1.00 s per beat'
		);
		await expect(page.getByTestId('rhythm-metronome-marker-1')).toHaveAttribute(
			'data-seconds',
			'1.00'
		);

		await page.getByTestId('rhythm-metronome-tempo').evaluate((element) => {
			const input = element as HTMLInputElement;
			input.value = '120';
			input.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await expect(metronome).toHaveAttribute('data-tempo', '120');
		await expect(page.getByTestId('rhythm-metronome-seconds-per-beat')).toHaveText(
			'0.50 s per beat'
		);
		await expect(page.getByTestId('rhythm-metronome-marker-1')).toHaveAttribute(
			'data-seconds',
			'0.50'
		);

		await page.getByTestId('rhythm-metronome-play').click();
		await expect(metronome).toHaveAttribute('data-playing', 'true');
		const pulse = page.getByTestId('rhythm-metronome-pulse');
		await expect(pulse).toBeVisible();
		const firstBeat = await pulse.getAttribute('data-beat');
		await expect
			.poll(async () => pulse.getAttribute('data-beat'), { timeout: 2000 })
			.not.toBe(firstBeat);
		await page.getByTestId('rhythm-metronome-play').click();
		await expect(metronome).toHaveAttribute('data-playing', 'false');
	});

	test('builds complete 3/4 and 4/4 measures and plays them', async ({ page }) => {
		await page.goto('/tutorials/measures');
		const measure = page.getByTestId('rhythm-measure');
		await expect(measure.getByTestId('rhythm-measure-status')).toHaveAttribute(
			'data-state',
			'complete'
		);
		await expect(page.getByTestId('rhythm-measure-fill')).toHaveText('4 / 4 beats');

		await page.getByTestId('rhythm-measure-clear').click();
		await expect(measure.getByTestId('rhythm-measure-status')).toHaveAttribute(
			'data-state',
			'incomplete'
		);
		await page.getByTestId('rhythm-measure-add-half').click();
		await expect(measure.getByTestId('rhythm-measure-status')).toHaveAttribute(
			'data-state',
			'incomplete'
		);
		await page.getByTestId('rhythm-measure-add-half').click();
		await expect(measure.getByTestId('rhythm-measure-status')).toHaveAttribute(
			'data-state',
			'complete'
		);

		await page.getByTestId('rhythm-measure-sequence-play').click();
		await expect(page.getByTestId('rhythm-measure-sequence')).toHaveAttribute(
			'data-playing',
			'true'
		);
		await expect(page.getByTestId('rhythm-measure-sequence-playhead')).toBeVisible();
		await page.getByTestId('rhythm-measure-sequence-play').click();

		await page.getByTestId('rhythm-measure-signature-3-4').click();
		await expect(page.getByTestId('rhythm-measure-fill')).toHaveText('0 / 3 beats');
		await page.getByTestId('rhythm-measure-add-quarter').click();
		await page.getByTestId('rhythm-measure-add-quarter').click();
		await page.getByTestId('rhythm-measure-add-quarter').click();
		await expect(measure.getByTestId('rhythm-measure-status')).toHaveAttribute(
			'data-state',
			'complete'
		);
		await expect(page.getByTestId('rhythm-measure-fill')).toHaveText('3 / 3 beats');
	});

	test('represents dotted and triplet notation after duration-based values', async ({ page }) => {
		await page.goto('/tutorials/rhythmic-notation');
		await expect(page.getByTestId('rhythm-pattern-sequence-segment-0')).toContainText('𝅗𝅥');
		await expect(page.getByTestId('rhythm-pattern-sequence-segment-1')).toContainText('♩');

		await page.goto('/tutorials/dotted-triplets');
		await expect(page.getByTestId('rhythm-pattern-sequence-segment-0')).toContainText('·');
		await page.getByTestId('skip-button').click();
		await page.getByTestId('confirm-skip').click();
		await expect(page.getByTestId('rhythm-pattern-sequence-segment-0')).toContainText('3');
	});

	test('answers a rhythm Quiz and records progress on the Topic page', async ({ page }) => {
		await page.goto('/topics/tempo-metronome/quiz');
		await page.getByTestId('v2-quiz-start').click();
		const answers: Record<string, string> = {
			'rhythm-tempo-q1': '1',
			'rhythm-tempo-q2': '0.5',
			'rhythm-tempo-q3': 'one-beat-per-second',
			'rhythm-tempo-q4': '3'
		};
		for (let step = 0; step < 4; step += 1) {
			const card = page.getByTestId('v2-question-card');
			await expect(card).toBeVisible();
			const id = (await card.getAttribute('data-question-id')) ?? '';
			const value = answers[id];
			expect(value).toBeDefined();
			if (id === 'rhythm-tempo-q3') {
				await page.getByTestId(`v2-choice-${value}`).click();
			} else {
				await page.getByTestId('v2-quiz-number-input').fill(value);
				await page.getByTestId('v2-quiz-validate').click();
			}
			await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');
			await page.getByTestId('v2-quiz-next').click();
		}
		await expect(page.getByTestId('v2-quiz-result-score')).toHaveText('400 / 400');

		await page.goto('/topics/tempo-metronome');
		await expect(page.getByTestId('topic-best-score')).toContainText('100 %');
	});
});
