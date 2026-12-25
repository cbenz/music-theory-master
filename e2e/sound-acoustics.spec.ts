import { test, expect } from '@playwright/test';

test.describe('Sound & acoustics content', () => {
	test('explores animated sound properties with frequency and amplitude controls and hearing boundaries', async ({
		page
	}) => {
		await page.goto('/explore/explore-sound-properties');
		const properties = page.getByTestId('sound-properties');
		await expect(properties).toBeVisible();
		await expect(page.getByTestId('sound-properties-frequency')).toBeVisible();
		await expect(page.getByTestId('sound-properties-amplitude')).toBeVisible();
		await expect(properties).toHaveAttribute('data-region', 'audible');

		await page.getByTestId('sound-properties-frequency').fill('440');
		await expect(page.getByTestId('sound-properties-frequency-value')).toContainText('440 Hz');
		await page.getByTestId('sound-properties-amplitude').fill('0.8');
		await expect(page.getByTestId('sound-properties-amplitude-value')).toContainText('80');
		await expect(page.getByTestId('sound-properties-play')).toBeEnabled();
		await page.getByTestId('sound-properties-play').click();
		// Without audio hardware the click is a best-effort no-op; the visual stays interactive.
		await page.getByTestId('sound-properties-waveform').selectOption('square');

		await page.getByTestId('sound-properties-frequency').fill('10');
		await expect(properties).toHaveAttribute('data-region', 'infrasound');
		await expect(page.getByTestId('sound-properties-play')).toBeDisabled();
		await expect(page.getByTestId('sound-properties-clicks')).toBeVisible();
		await expect(page.getByTestId('sound-properties-region-message')).toContainText(
			/not synthesized/i
		);

		await page.getByTestId('sound-properties-frequency').fill('21000');
		await expect(properties).toHaveAttribute('data-region', 'ultrasound');
		await expect(page.getByTestId('sound-properties-play')).toBeDisabled();
		await expect(page.getByTestId('sound-properties-region-message')).toContainText(/inaudible/i);
	});

	test('shows hearing-range boundaries without synthesizing infrasound or ultrasound', async ({
		page
	}) => {
		await page.goto('/explore/explore-hearing-range');
		const range = page.getByTestId('hearing-range');
		await expect(range).toBeVisible();
		await expect(page.getByTestId('hearing-range-region')).toContainText('Audible range');

		await page.getByTestId('hearing-range-slider').fill('10');
		await expect(page.getByTestId('hearing-range-region')).toContainText('Infrasound');
		await expect(page.getByTestId('hearing-range-play')).toBeDisabled();
		await expect(page.getByTestId('hearing-range-clicks')).toBeVisible();
		await expect(page.getByTestId('hearing-range-message')).toContainText(/clicks/i);

		await page.getByTestId('hearing-range-slider').fill('21000');
		await expect(page.getByTestId('hearing-range-region')).toContainText('Ultrasound');
		await expect(page.getByTestId('hearing-range-play')).toBeDisabled();
		await expect(page.getByTestId('hearing-range-message')).toContainText(/never played/i);

		await page.getByTestId('hearing-range-slider').fill('440');
		await expect(page.getByTestId('hearing-range-region')).toContainText('Audible range');
		await expect(page.getByTestId('hearing-range-play')).toBeEnabled();
	});

	test('runs string open/stopped experiments with fractions and the octave ratio', async ({
		page
	}) => {
		await page.goto('/explore/explore-strings');
		await expect(page.getByTestId('string-experiment')).toBeVisible();
		await expect(page.getByTestId('string-experiment')).toHaveAttribute('data-frequency', '220');
		await page.getByTestId('string-stop-half').click();
		await expect(page.getByTestId('string-experiment')).toHaveAttribute('data-frequency', '440');
		await expect(page.getByTestId('string-relation')).toContainText(/one octave/i);

		await page.getByTestId('string-stop-quarter').click();
		await expect(page.getByTestId('string-experiment')).toHaveAttribute('data-frequency', '880');
		await page.getByTestId('string-stop-open').click();
		await expect(page.getByTestId('string-experiment')).toHaveAttribute('data-frequency', '220');
	});

	test('offers a wide multi-oscillator sound lab with presets and waveform/spectrum/spectrogram toggles', async ({
		page
	}) => {
		await page.goto('/explore/explore-sound-lab');
		const lab = page.getByTestId('sound-lab');
		await expect(lab).toBeVisible();
		await expect(lab).toHaveAttribute('data-oscillator-count', '1');
		await expect(page.getByTestId('sound-scope-waveform')).toBeVisible();
		await expect(page.getByTestId('sound-scope-spectrum')).toHaveCount(0);
		await expect(page.getByTestId('sound-scope-spectrogram')).toHaveCount(0);

		await page.getByTestId('sound-lab-add-oscillator').click();
		await expect(lab).toHaveAttribute('data-oscillator-count', '2');
		await expect(page.getByTestId('sound-lab-freq-b')).toBeVisible();
		await page.getByTestId('sound-lab-remove-b').click();
		await expect(lab).toHaveAttribute('data-oscillator-count', '1');

		await page.getByTestId('sound-lab-view-spectrum').click();
		await expect(page.getByTestId('sound-scope-spectrum')).toBeVisible();
		await page.getByTestId('sound-lab-view-spectrogram').click();
		await expect(page.getByTestId('sound-scope-spectrogram')).toBeVisible();
		await page.getByTestId('sound-lab-view-waveform').click();
		await expect(page.getByTestId('sound-scope-waveform')).toHaveCount(0);

		await page.getByTestId('sound-lab-preset-interference').click();
		await expect(lab).toHaveAttribute('data-oscillator-count', '2');
		await expect(page.getByTestId('sound-lab-beat-frequency')).toContainText('4');
		await expect(page.getByTestId('sound-lab-freq-a')).toHaveValue('440');
		await expect(page.getByTestId('sound-lab-freq-b')).toHaveValue('444');
		await page.getByTestId('sound-lab-freq-b').fill('448');
		await expect(page.getByTestId('sound-lab-beat-frequency')).toContainText('8');
		await page.getByTestId('sound-lab-waveform-a').selectOption('square');
		await page.getByTestId('sound-lab-amplitude-a').fill('0.2');
		await page.getByTestId('sound-lab-toggle').click();
	});

	test('lists Sound & acoustics Topics with Tutorial, Quiz and Explore links', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByTestId('topic-title-sound-properties')).toHaveAttribute(
			'href',
			'/topics/sound-properties'
		);
		await expect(page.getByTestId('topic-tutorial-sound-properties')).toHaveAttribute(
			'href',
			'/tutorials/sound-properties'
		);
		await expect(page.getByTestId('topic-quiz-sound-properties')).toHaveAttribute(
			'href',
			'/topics/sound-properties/quiz'
		);
		await expect(page.getByTestId('topic-explorer-sound-properties')).toHaveAttribute(
			'href',
			'/explore/explore-sound-properties'
		);

		await page.goto('/tutorials/sound-properties');
		await expect(page.getByTestId('sound-properties')).toBeVisible();
		await expect(page.getByTestId('tutorial-current-step')).toBeVisible();

		await page.goto('/topics/sound-properties/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
	});
});
