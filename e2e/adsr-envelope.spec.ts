import { test, expect } from '@playwright/test';

test.describe('ADSR envelope', () => {
	test('manipulates A/D/S/R controls, explains horizontal vs vertical roles and applies presets', async ({
		page
	}) => {
		await page.goto('/explore/explore-adsr-envelope');
		const explorer = page.getByTestId('envelope-explorer');
		await expect(explorer).toBeVisible();
		await expect(page.getByTestId('envelope-curve')).toBeVisible();

		const explanation = page.getByTestId('envelope-axis-explanation');
		await expect(explanation).toContainText(/horizontal/i);
		await expect(explanation).toContainText(/vertical/i);

		await page.getByTestId('envelope-attack').fill('0.5');
		await expect(page.getByTestId('envelope-attack')).toHaveValue('0.5');
		await expect(page.getByTestId('envelope-attack-value')).toContainText('0.50');

		await page.getByTestId('envelope-decay').fill('0');
		await expect(page.getByTestId('envelope-decay')).toHaveValue('0');
		await expect(page.getByTestId('envelope-decay-value')).toContainText('0.00');

		await page.getByTestId('envelope-sustain').fill('0.3');
		await expect(page.getByTestId('envelope-sustain')).toHaveValue('0.3');
		await expect(page.getByTestId('envelope-sustain-value')).toContainText('30');

		await page.getByTestId('envelope-release').fill('1');
		await expect(page.getByTestId('envelope-release')).toHaveValue('1');
		await expect(page.getByTestId('envelope-release-value')).toContainText('1.00');

		await page.getByTestId('envelope-preset-percussion').click();
		await expect(page.getByTestId('envelope-attack')).toHaveValue('0.01');
		await expect(page.getByTestId('envelope-decay')).toHaveValue('0.12');
		await expect(page.getByTestId('envelope-sustain')).toHaveValue('0');
		await expect(page.getByTestId('envelope-release')).toHaveValue('0.08');
	});

	test('plays a looped envelope with a pause without crashing at zero decay', async ({ page }) => {
		const pageErrors: string[] = [];
		page.on('pageerror', (error) => pageErrors.push(error.message));

		await page.goto('/explore/explore-adsr-envelope');
		const explorer = page.getByTestId('envelope-explorer');
		await expect(explorer).toBeVisible();

		await page.getByTestId('envelope-attack').fill('0');
		await page.getByTestId('envelope-decay').fill('0');
		await page.getByTestId('envelope-sustain').fill('0.5');
		await page.getByTestId('envelope-release').fill('0');
		await expect(explorer).toHaveAttribute('data-decay', '0');
		await expect(page.getByTestId('envelope-decay')).toHaveValue('0');

		// One non-looping pass at zero decay finishes cleanly.
		await page.getByTestId('envelope-play').click();
		await expect(explorer).toHaveAttribute('data-playing', 'true');
		await expect
			.poll(async () => Number(await explorer.getAttribute('data-cycles')), { timeout: 5000 })
			.toBeGreaterThanOrEqual(1);
		await expect(explorer).toHaveAttribute('data-playing', 'false', { timeout: 5000 });

		// Loop repeats the envelope after the short pause without errors.
		await page.getByTestId('envelope-loop').click();
		await expect(explorer).toHaveAttribute('data-loop', 'true');
		await page.getByTestId('envelope-play').click();
		await expect(explorer).toHaveAttribute('data-playing', 'true');
		await expect
			.poll(async () => Number(await explorer.getAttribute('data-cycles')), { timeout: 6000 })
			.toBeGreaterThanOrEqual(3);
		await page.getByTestId('envelope-play').click();
		await expect(explorer).toHaveAttribute('data-playing', 'false');
		expect(pageErrors).toEqual([]);
	});

	test('lists the ADSR envelope Topic with Tutorial, Quiz and Explore and reuses the envelope block', async ({
		page
	}) => {
		await page.goto('/');
		await expect(page.getByTestId('topic-title-adsr-envelope')).toHaveAttribute(
			'href',
			'/topics/adsr-envelope'
		);
		await expect(page.getByTestId('topic-tutorial-adsr-envelope')).toHaveAttribute(
			'href',
			'/tutorials/adsr-envelope'
		);
		await expect(page.getByTestId('topic-quiz-adsr-envelope')).toHaveAttribute(
			'href',
			'/topics/adsr-envelope/quiz'
		);
		await expect(page.getByTestId('topic-explorer-adsr-envelope')).toHaveAttribute(
			'href',
			'/explore/explore-adsr-envelope'
		);

		await page.goto('/tutorials/adsr-envelope');
		await expect(page.getByTestId('envelope-explorer')).toBeVisible();
		await expect(page.getByTestId('tutorial-current-step')).toBeVisible();

		await page.goto('/tutorials/waveform');
		await expect(page.getByTestId('envelope-explorer')).toBeVisible();

		await page.goto('/tutorials/sound-colour');
		await expect(page.getByTestId('envelope-explorer')).toBeVisible();

		await page.goto('/topics/adsr-envelope/quiz');
		await page.getByTestId('v2-quiz-start').click();
		await expect(page.getByTestId('v2-question-card')).toBeVisible();
	});
});
