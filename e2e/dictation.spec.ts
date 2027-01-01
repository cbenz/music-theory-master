import { test, expect, type Page } from '@playwright/test';

async function openDictationPreview(page: Page) {
	await page.goto('/bench');
	await page.getByTestId('bench-tab-dictations').click();
	await expect(page.getByTestId('bench-dictation-preview-note')).toBeVisible();
}

test.describe('Dictation bench invariants', () => {
	test('renders real ties on multi-measure rhythm staff lines', async ({ page }) => {
		await openDictationPreview(page);
		const card = page.getByTestId('bench-dictation-tapped-staff-tie');
		await card.scrollIntoViewIfNeeded();
		const tie = card.locator('[data-staff-tie]').first();
		await expect(tie).toBeVisible();
		await expect(tie).toHaveAttribute('data-tie-to-measure', /\d+/);
	});

	test('aligns tapping feedback under the staff and shows the playhead on the active line', async ({
		page
	}) => {
		await openDictationPreview(page);
		const card = page.getByTestId('bench-dictation-tapped-staff-silent-live');
		await card.scrollIntoViewIfNeeded();
		const target = card.getByTestId(
			'bench-dictation-tapped-staff-silent-live-tapped-rhythm-dictation-target-0'
		);
		await expect(target).toBeAttached();
		await expect
			.poll(async () => (await target.getAttribute('data-note-x')) ?? '', { timeout: 5000 })
			.not.toBe('');
		const noteX = Number(await target.getAttribute('data-note-x'));
		const targetX = Number(await target.getAttribute('x1'));
		expect(Math.abs(targetX - noteX)).toBeLessThan(2);

		const control = card.getByTestId(
			'bench-dictation-tapped-staff-silent-live-tapped-rhythm-dictation-control'
		);
		await card
			.getByTestId('bench-dictation-tapped-staff-silent-live-tapped-rhythm-dictation-start')
			.click();
		await expect(control).toHaveAttribute('data-playing', 'true');
		await expect
			.poll(async () => parseFloat((await control.getAttribute('data-phase')) ?? '-99'), {
				timeout: 6000
			})
			.toBeGreaterThanOrEqual(0);
		const playhead = card.getByTestId(
			'bench-dictation-tapped-staff-silent-live-tapped-rhythm-dictation-playhead'
		);
		await expect(playhead).toBeAttached();
		const bounds = await card
			.getByTestId(
				'bench-dictation-tapped-staff-silent-live-tapped-rhythm-dictation-staff-feedback-rule'
			)
			.boundingBox();
		const playheadX = Number(await playhead.getAttribute('x1'));
		expect(playheadX).toBeGreaterThanOrEqual(0);
		expect(bounds).not.toBeNull();
		expect(playheadX).toBeLessThanOrEqual((bounds?.width ?? 0) + 20);
	});

	for (const viewport of [
		{ name: 'mobile', width: 375, height: 812 },
		{ name: 'desktop', width: 1280, height: 800 }
	]) {
		test(`keeps the dictation preview inside the ${viewport.name} viewport without horizontal overflow`, async ({
			page
		}) => {
			await page.setViewportSize({ width: viewport.width, height: viewport.height });
			await openDictationPreview(page);
			await page.getByTestId('bench-dictation-long-staff-tie').scrollIntoViewIfNeeded();
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth
			);
			expect(overflow).toBeLessThanOrEqual(1);
		});
	}
});

test.describe('Dictation family smokes', () => {
	test('exposes interactive solved feedback for note, written rhythm, tapped rhythm and long rhythm', async ({
		page
	}) => {
		await openDictationPreview(page);
		const families = [
			{
				id: 'bench-dictation-note-audio',
				correction: 'bench-dictation-note-audio-note-dictation-correction'
			},
			{
				id: 'bench-dictation-written-audio',
				correction: 'bench-dictation-written-audio-written-rhythm-dictation-correction'
			},
			{
				id: 'bench-dictation-tapped-audio-live',
				correction: 'bench-dictation-tapped-audio-live-tapped-rhythm-dictation-correction'
			},
			{
				id: 'bench-dictation-long-audio-live',
				correction: 'bench-dictation-long-audio-live-long-rhythm-dictation-correction'
			}
		];
		for (const family of families) {
			const card = page.getByTestId(family.id);
			await card.scrollIntoViewIfNeeded();
			await expect(card).toBeVisible();
			await card.getByTestId(`${family.id}-show-feedback`).click();
			await expect(card.getByTestId(family.correction)).toBeVisible();
		}
		await expect(page.getByTestId('bench-dictation-long-piano-roll-audio-live')).toBeVisible();
		await expect(page.getByTestId('bench-dictation-long-piano-roll-memory')).toBeVisible();
	});
});
