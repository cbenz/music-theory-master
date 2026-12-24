import { test, expect } from '@playwright/test';

const ICONS = [
	{ path: '/icons/apple-touch-icon.png', size: 180 },
	{ path: '/icons/icon-192.png', size: 192 },
	{ path: '/icons/icon-512.png', size: 512 },
	{ path: '/icons/icon-maskable-512.png', size: 512 }
];

test.describe('UI kit foundation', () => {
	test('Button renders as a link with href and controls keep the expected cursor', async ({
		page
	}) => {
		await page.goto('/');

		const primaryLink = page.locator('a[data-slot="button"]').first();
		await expect(primaryLink).toBeVisible();
		await expect(primaryLink).toHaveAttribute('href', '/topics/sound-acoustics');
		await expect(primaryLink).toHaveCSS('cursor', 'pointer');

		await expect(page.getByTestId('language-menu-trigger')).toHaveCSS('cursor', 'default');
		await expect(page.getByTestId('user-menu-trigger')).toHaveCSS('cursor', 'default');

		await page.goto('/settings');
		const toggle = page.getByTestId('hide-staff-toggle');
		await expect(toggle).toBeVisible();
		await expect(toggle).toHaveCSS('cursor', 'default');

		const namingGroup = page.getByRole('group', { name: 'Note naming' });
		await expect(namingGroup).toHaveAttribute('data-slot', 'button-group');
	});

	test('app icons and favicon render the waveform visibly at declared sizes', async ({ page }) => {
		await page.goto('/');

		const results = await page.evaluate(async (icons) => {
			async function render(url: string, expectedSize?: number) {
				const image = new Image();
				image.src = url;
				await image.decode();
				const width = expectedSize ?? 64;
				const height = expectedSize ?? 64;
				const canvas = document.createElement('canvas');
				canvas.width = width;
				canvas.height = height;
				const context = canvas.getContext('2d');
				if (!context) throw new Error('2d context unavailable');
				context.clearRect(0, 0, width, height);
				context.drawImage(image, 0, 0, width, height);
				const data = context.getImageData(0, 0, width, height).data;
				let brightPixels = 0;
				let brightRed = 0;
				let brightGreen = 0;
				let brightBlue = 0;
				for (let index = 0; index < data.length; index += 4) {
					const red = data[index];
					const green = data[index + 1];
					const blue = data[index + 2];
					const alpha = data[index + 3];
					if (alpha > 128 && Math.max(red, green, blue) > 110) {
						brightPixels += 1;
						if (red > 120) brightRed += 1;
						if (green > 120) brightGreen += 1;
						if (blue > 120) brightBlue += 1;
					}
				}
				return {
					url,
					naturalWidth: image.naturalWidth,
					naturalHeight: image.naturalHeight,
					width,
					height,
					brightPixels,
					brightRed,
					brightGreen,
					brightBlue
				};
			}

			const renderedIcons = [];
			for (const icon of icons) {
				renderedIcons.push(await render(icon.path, icon.size));
			}
			renderedIcons.push(await render('/favicon.svg'));
			return renderedIcons;
		}, ICONS);

		for (let index = 0; index < ICONS.length; index += 1) {
			const icon = ICONS[index];
			const rendered = results[index];
			expect(rendered.naturalWidth).toBe(icon.size);
			expect(rendered.naturalHeight).toBe(icon.size);
			const area = rendered.width * rendered.height;
			expect(rendered.brightPixels, `${icon.path} should show a visible waveform`).toBeGreaterThan(
				area * 0.015
			);
		}

		const favicon = results[results.length - 1];
		expect(favicon.brightPixels, 'favicon should show a visible waveform').toBeGreaterThan(
			favicon.width * favicon.height * 0.015
		);
	});
});
