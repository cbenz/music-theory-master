import { test, expect } from '@playwright/test';

test.describe('Sound & acoustics content', () => {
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
});
