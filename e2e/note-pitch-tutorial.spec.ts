import { test, expect, type Locator, type Page } from '@playwright/test';

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - window.innerWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
}

async function setRangeValue(locator: Locator, value: number) {
	await locator.evaluate((element, nextValue) => {
		const input = element as HTMLInputElement;
		input.value = String(nextValue);
		input.dispatchEvent(new Event('input', { bubbles: true }));
	}, value);
}

async function completeNotePitchTutorial(page: Page) {
	await page.goto('/topics/note-pitch/tutorial');
	const currentStep = page.getByTestId('tutorial-current-step');
	await expect(currentStep).toHaveAttribute('data-step-id', 'note-pitch-pitch-class-slider');

	const slider = page.getByTestId('pitch-class-slider');
	for (let index = 0; index < 12; index += 1) {
		await setRangeValue(slider, index);
	}
	await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	await expectNoHorizontalOverflow(page);
	await page.getByTestId('tutorial-next').click();

	await expect(currentStep).toHaveAttribute('data-step-id', 'note-pitch-octave-match');
	await page.getByTestId('octave-match-reference-play').click();
	await setRangeValue(page.getByTestId('octave-match-target-slider'), 12);
	await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	await expectNoHorizontalOverflow(page);
	await page.getByTestId('tutorial-next').click();

	await expect(currentStep).toHaveAttribute('data-step-id', 'note-pitch-keyboard-playground');
	for (const noteId of ['C4', 'D4', 'E4', 'F4', 'C5']) {
		await page.getByTestId(`keyboard-playground-key-${noteId}`).click();
	}
	await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	await expectNoHorizontalOverflow(page);
	await page.getByTestId('tutorial-next').click();

	await expect(currentStep).toHaveAttribute('data-step-id', 'note-pitch-piano-roll-playground');
	for (const noteId of ['C4', 'D4', 'E4', 'F4', 'C5']) {
		await page.getByTestId(`piano-roll-playground-cell-${noteId}`).click();
	}
	await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	await expectNoHorizontalOverflow(page);
	await page.getByTestId('tutorial-next').click();

	await expect(currentStep).toHaveAttribute('data-step-id', 'note-pitch-movable-staff-note');
	await expectNoHorizontalOverflow(page);
	const block = page.getByTestId('movable-staff-note');
	const staff = page.getByTestId('movable-staff-note-staff');
	await expect(staff).toHaveAttribute('data-clef', 'none');
	await expect(staff).toHaveAttribute('data-mode', 'rhythm');
	await expect(staff.locator('.vf-clef')).toHaveCount(0);
	await expect(staff.locator('.vf-stave path')).toHaveCount(1);
	await expect(staff.locator('[data-staff-note]')).toHaveCount(1);
	await expect(staff.locator('.vf-stem')).toHaveCount(0);
	await expect(block).toHaveAttribute('data-note-id', 'C4');

	for (let step = 0; step < 6; step += 1) {
		await page.getByTestId('movable-staff-note-up').click();
	}
	await expect(page.getByTestId('tutorial-next')).toBeDisabled();
	await page.getByTestId('movable-staff-note-up').click();
	await expect(block).toHaveAttribute('data-note-id', 'G4');
	await expect(block).toHaveAttribute('data-semitone-distance', '7');
	await expect(page.getByTestId('tutorial-next')).toBeEnabled();
	await expectNoHorizontalOverflow(page);

	await page.getByTestId('tutorial-next').click();
	await expect(page.getByTestId('success-screen')).toBeVisible();
	await expectNoHorizontalOverflow(page);
}

test.describe('Note pitch tutorial responsive smoke', () => {
	test('completes the five-step tutorial with the staff note stepper on mobile and desktop without horizontal overflow', async ({
		page
	}) => {
		for (const viewport of [
			{ width: 375, height: 812 },
			{ width: 1280, height: 800 }
		]) {
			await page.setViewportSize(viewport);
			await page.goto('/');
			await page.evaluate(() => localStorage.clear());
			await completeNotePitchTutorial(page);
		}
	});
});
