import { test, expect, type Page } from '@playwright/test';

type TextMetrics = {
	testId: string;
	text: string;
	width: number;
	height: number;
	scrollWidth: number;
	scrollHeight: number;
	clientWidth: number;
	clientHeight: number;
	overflowX: string;
	lineClamp: string;
};

async function readTextMetrics(page: Page, selector: string): Promise<TextMetrics[]> {
	return page.locator(selector).evaluateAll((elements) =>
		elements
			.filter((element) => {
				const rect = element.getBoundingClientRect();
				return rect.width > 0 && rect.height > 0;
			})
			.map((element) => {
				const rect = element.getBoundingClientRect();
				const style = getComputedStyle(element);
				return {
					testId: element.getAttribute('data-testid') ?? '',
					text: element.textContent?.trim() ?? '',
					width: rect.width,
					height: rect.height,
					scrollWidth: element.scrollWidth,
					scrollHeight: element.scrollHeight,
					clientWidth: element.clientWidth,
					clientHeight: element.clientHeight,
					overflowX: style.textOverflow,
					lineClamp:
						style.getPropertyValue('-webkit-line-clamp') || style.getPropertyValue('line-clamp')
				};
			})
	);
}

function expectReadable(metrics: TextMetrics[], label: string) {
	expect(metrics.length, `${label} should have visible text nodes`).toBeGreaterThan(0);
	for (const metric of metrics) {
		expect(metric.text.length, `${metric.testId} should contain text`).toBeGreaterThan(0);
		expect(metric.width, `${metric.testId} "${metric.text}" should be laid out`).toBeGreaterThan(0);
		expect(
			metric.scrollWidth,
			`${metric.testId} "${metric.text}" should not overflow horizontally`
		).toBeLessThanOrEqual(metric.clientWidth + 1);
		expect(
			metric.scrollHeight,
			`${metric.testId} "${metric.text}" should not be clipped vertically`
		).toBeLessThanOrEqual(metric.clientHeight + 1);
		expect(metric.overflowX, `${metric.testId} should not use ellipsis truncation`).not.toBe(
			'ellipsis'
		);
		expect(metric.lineClamp, `${metric.testId} should not clamp lines`).not.toBe('1');
	}
}

test.describe('mobile layout geometry', () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test('keeps Section cards and Topic rows readable without horizontal overflow on the home', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByTestId('tree-open-all').click();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);

		const names = await readTextMetrics(page, '[data-testid^="topic-title-"]');
		const descriptions = await readTextMetrics(
			page,
			'[data-testid^="topic-row-"] p.text-muted-foreground'
		);
		const sectionTitles = await readTextMetrics(page, '[data-testid^="section-title-"]');

		expectReadable(names, 'Topic names');
		expectReadable(descriptions, 'Topic descriptions');
		expectReadable(sectionTitles, 'Section names');
		expect(
			await page
				.locator('[data-testid^="topic-row-"]')
				.evaluateAll((rows) => rows.every((row) => row.getBoundingClientRect().width <= 343))
		).toBe(true);
	});

	test('keeps bench tabs and matrices inside the viewport on mobile', async ({ page }) => {
		await page.goto('/bench');
		await expect(page.getByTestId('visual-bench')).toBeVisible();

		const pageOverflow = () =>
			page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

		expect(await pageOverflow()).toBeLessThanOrEqual(0);

		for (const tab of [
			'representations',
			'selectors',
			'builders',
			'design-system',
			'generators',
			'answer-controls',
			'questions'
		]) {
			await page.getByTestId(`bench-tab-${tab}`).click();
			expect(
				await pageOverflow(),
				`bench tab ${tab} should not overflow the page`
			).toBeLessThanOrEqual(0);
		}

		await page.getByTestId('bench-tab-selectors').click();
		await page.getByTestId('bench-chord-selector-representation-staff').click();
		await page.getByTestId('bench-chord-example-quality-minor').click();
		expect(await pageOverflow()).toBeLessThanOrEqual(0);

		await page.getByTestId('bench-tab-builders').click();
		await page.getByTestId('bench-note-builder-key-E4').click();
		expect(await pageOverflow()).toBeLessThanOrEqual(0);
	});

	test('keeps Section page Topic rows readable without horizontal overflow', async ({ page }) => {
		await page.goto('/sections/notes');
		await expect(page.getByTestId('section-page')).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow).toBeLessThanOrEqual(0);

		const names = await readTextMetrics(page, '[data-testid^="section-topic-link-"]');
		const descriptions = await readTextMetrics(
			page,
			'[data-testid^="section-topic-row-"] p.text-muted-foreground'
		);
		expectReadable(names, 'Section page Topic names');
		expectReadable(descriptions, 'Section page Topic descriptions');
	});
});
