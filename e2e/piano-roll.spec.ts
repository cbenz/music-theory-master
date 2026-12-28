import { test, expect } from '@playwright/test';

test.describe('piano roll editing geometry', () => {
	test('draws a snapped event by dragging on an empty lane and moves it across pitches', async ({
		page
	}) => {
		await page.goto('/bench');
		await page.getByTestId('bench-roll-editable-switch').click();
		const roll = page.locator('[data-testid="bench-roll-live"][data-timeline="true"]');
		await expect(roll).toBeVisible();

		const lane = page.getByTestId('bench-roll-live-lane-C4');
		await lane.scrollIntoViewIfNeeded();
		const laneBox = await lane.boundingBox();
		expect(laneBox).toBeTruthy();
		if (!laneBox) return;

		const before = await roll.locator('[data-event-id]').count();
		await page.keyboard.down('Control');
		await page.mouse.move(laneBox.x + laneBox.width * 0.45, laneBox.y + laneBox.height / 2);
		await page.mouse.down();
		await page.mouse.move(laneBox.x + laneBox.width * 0.72, laneBox.y + laneBox.height / 2, {
			steps: 6
		});
		await page.mouse.up();
		await page.keyboard.up('Control');

		await expect(roll.locator('[data-event-id]')).toHaveCount(before + 1);
		const created = roll.locator('button[data-event-id^="event-"]').last();
		await expect(created).toBeVisible();
		const start = Number(await created.getAttribute('data-start'));
		const duration = Number(await created.getAttribute('data-duration'));
		expect(Math.abs(start / 0.25 - Math.round(start / 0.25))).toBeLessThan(0.001);
		expect(Math.abs(duration / 0.25 - Math.round(duration / 0.25))).toBeLessThan(0.001);
		expect(duration).toBeGreaterThanOrEqual(0.25);

		const bar = page.getByTestId('bench-roll-cell-C4');
		const barBox = await bar.boundingBox();
		expect(barBox).toBeTruthy();
		if (!barBox) return;
		await page.mouse.move(barBox.x + barBox.width / 2, barBox.y + barBox.height / 2);
		await page.mouse.down();
		await page.mouse.move(barBox.x + barBox.width / 2, barBox.y + barBox.height / 2 - 32, {
			steps: 5
		});
		await page.mouse.up();
		await expect(bar).toHaveAttribute('data-note-id', 'C#4');
	});
});

test.describe('piano roll keyboard shortcuts', () => {
	test('keeps focus on the roll when stepping a selected event up then back down', async ({
		page
	}) => {
		await page.goto('/bench');
		await page.getByTestId('bench-roll-editable-switch').click();
		const roll = page.locator('[data-testid="bench-roll-live"][data-timeline="true"]');
		const cell = page.getByTestId('bench-roll-cell-E4');
		await page.getByTestId('bench-roll-cell-C4').click();
		await cell.click();
		await expect(cell).toHaveAttribute('data-selected', 'true');
		await expect(roll).toBeFocused();

		await page.keyboard.press('Control+ArrowUp');
		await expect(cell).toHaveAttribute('data-note-id', 'F4');
		await expect(roll).toBeFocused();

		await page.keyboard.press('Control+ArrowDown');
		await expect(cell).toHaveAttribute('data-note-id', 'E4');
		await expect(roll).toBeFocused();
	});
});

test.describe('piano roll mobile geometry', () => {
	test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

	test('keeps page scroll on empty lanes, captures bars and auto-scrolls at the horizontal edge', async ({
		page
	}) => {
		await page.goto('/bench');
		await page.getByTestId('bench-roll-editable-switch').click();

		const lane = page.getByTestId('bench-roll-live-lane-D4');
		const bar = page.getByTestId('bench-roll-cell-C4');
		await lane.scrollIntoViewIfNeeded();
		await expect(lane).toHaveCSS('touch-action', 'pan-y');
		await expect(bar).toHaveCSS('touch-action', 'none');

		const viewport = page.getByTestId('bench-roll-live-viewport');
		await viewport.scrollIntoViewIfNeeded();
		await viewport.evaluate((element) => {
			element.scrollLeft = 0;
		});
		const metrics = await viewport.evaluate((element) => ({
			scrollWidth: element.scrollWidth,
			clientWidth: element.clientWidth
		}));
		expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);

		const viewportBox = await viewport.boundingBox();
		const laneBox = await lane.boundingBox();
		expect(viewportBox).toBeTruthy();
		expect(laneBox).toBeTruthy();
		if (!viewportBox || !laneBox) return;

		const startX = viewportBox.x + viewportBox.width - 12;
		const y = laneBox.y + laneBox.height / 2;
		await page.keyboard.down('Control');
		await page.mouse.move(startX, y);
		await page.mouse.down();
		await page.mouse.move(startX - 2, y + 1);
		await expect
			.poll(async () => viewport.evaluate((element) => element.scrollLeft), { timeout: 4000 })
			.toBeGreaterThan(0);
		await page.mouse.up();
		await page.keyboard.up('Control');
	});
});
