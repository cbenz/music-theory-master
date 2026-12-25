import { test, expect } from '@playwright/test';

test.describe('Multi-track rhythm explorer', () => {
	test('adds a lane, edits steps on the surface and switches between lines and circles', async ({
		page
	}) => {
		await page.goto('/explore/explore-rhythm-tracks');
		await expect(page.getByTestId('rhythm-tracks-explorer')).toBeVisible();
		await expect(page.getByTestId('rhythm-tracks-count')).toHaveText('3/6');
		await expect(page.getByTestId('rhythm-tracks-surface')).toHaveAttribute(
			'data-progress',
			'0.00'
		);

		// Add a fourth lane, assign its timbre and grid.
		await page.getByTestId('rhythm-tracks-add').click();
		await expect(page.getByTestId('rhythm-tracks-count')).toHaveText('4/6');
		const addedRow = page.getByTestId('rhythm-track-row-3');
		await expect(addedRow).toHaveAttribute('data-hits', '0');
		await page.getByTestId('rhythm-track-3-timbre').selectOption('bell');
		await expect(page.getByTestId('rhythm-track-3-timbre')).toHaveValue('bell');
		await page.getByTestId('rhythm-track-3-grid').selectOption('sixteenth');
		await expect(page.getByTestId('rhythm-track-3-grid')).toHaveValue('sixteenth');

		// Edit the new lane directly on the surface: click beat 1.5 on the fourth row.
		const surface = page.getByTestId('rhythm-tracks-surface');
		await surface.scrollIntoViewIfNeeded();
		const box = await surface.boundingBox();
		expect(box).not.toBeNull();
		if (!box) return;
		const x = box.x + box.width * (256 / 640);
		const y = box.y + box.height * (247 / 360);
		await page.mouse.click(x, y);
		await expect(addedRow).toHaveAttribute('data-hits', '1');
		await expect(page.getByTestId('rhythm-track-3-hits')).toContainText('1');

		// Switch to concentric circles and back to rows.
		await page.getByTestId('rhythm-tracks-tab-circle').click();
		await expect(page.getByTestId('rhythm-tracks-tab-circle')).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByTestId('rhythm-tracks-explorer')).toHaveAttribute('data-view', 'circle');
		await expect(surface).toHaveAttribute('data-progress', '1.00');
		await page.getByTestId('rhythm-tracks-tab-line').click();
		await expect(page.getByTestId('rhythm-tracks-tab-line')).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(page.getByTestId('rhythm-tracks-explorer')).toHaveAttribute('data-view', 'line');
		await expect(surface).toHaveAttribute('data-progress', '0.00');
	});
});
