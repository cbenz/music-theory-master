import { test, expect, type Page } from '@playwright/test';

async function startQuiz(page: Page, topicId: string) {
	await page.goto(`/topics/${topicId}/quiz`);
	await page.getByTestId('v2-quiz-start').click();
	await expect(page.getByTestId('v2-question-card')).toBeVisible();
}

function questionId(page: Page) {
	return page.getByTestId('v2-question-card').getAttribute('data-question-id');
}

test.describe('v2 pilot quiz', () => {
	test('answers note questions with immediate part feedback, hint penalty and neutral unanswered state', async ({
		page
	}) => {
		await startQuiz(page, 'note-names');

		let sawFullAccidentalLabels = false;
		let sawSymbolAccidentalLabels = false;
		let hintUsed = false;

		for (let step = 0; step < 3; step += 1) {
			const id = await questionId(page);
			await expect(page.getByTestId('v2-quiz-next')).toBeDisabled();
			// Unanswered answers stay neutral: no feedback and no incorrect colour.
			await expect(page.getByTestId('v2-quiz-feedback')).toHaveCount(0);
			// Navigation controls live outside the response card.
			await expect(
				page.getByTestId('v2-response-card').getByTestId('v2-quiz-previous')
			).toHaveCount(0);
			await expect(page.getByTestId('v2-question-navigation')).toBeVisible();

			if (id === 'v2-note-e4') {
				await page.getByTestId('note-note-E').click();
				await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');
			} else if (id === 'v2-note-fsharp4') {
				// Learning accidentals shows full labels.
				sawFullAccidentalLabels = true;
				await expect(page.getByTestId('accidental-note-flat')).toHaveText('Bémol');
				await expect(page.getByTestId('accidental-note-natural')).toHaveText('Bécarre');
				await expect(page.getByTestId('accidental-note-sharp')).toHaveText('Dièse');

				// Use the hint next to the prompt; it reduces the question score by 10.
				await page.getByTestId('v2-quiz-hint').click();
				await expect(page.getByTestId('v2-quiz-hint-popover')).toBeVisible();
				await expect(page.getByTestId('v2-hint-penalty')).toBeVisible();
				hintUsed = true;
				await page.getByTestId('v2-quiz-hint').click();

				// Picking the note before the accidental stays neutral.
				await page.getByTestId('note-note-F').click();
				await expect(page.getByTestId('v2-quiz-feedback')).toHaveCount(0);
				await expect(page.getByTestId('v2-quiz-next')).toBeDisabled();

				// Wrong accidental gives immediate red feedback, with the correct note part green.
				await page.getByTestId('accidental-note-natural').click();
				await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'false');
				await expect(page.getByTestId('v2-quiz-next')).toBeDisabled();

				// Retry with the right accidental succeeds.
				await page.getByTestId('accidental-note-sharp').click();
				await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');
			} else if (id === 'v2-note-bflat4') {
				sawSymbolAccidentalLabels = true;
				await expect(page.getByTestId('accidental-note-flat')).toHaveText('♭');
				await expect(page.getByTestId('accidental-note-sharp')).toHaveText('♯');
				await page.getByTestId('note-note-B').click();
				await page.getByTestId('accidental-note-flat').click();
				await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');
			}

			await expect(page.getByTestId('v2-quiz-next')).toBeEnabled();
			await page.getByTestId('v2-quiz-next').click();
		}

		expect(sawFullAccidentalLabels).toBe(true);
		expect(sawSymbolAccidentalLabels).toBe(true);
		expect(hintUsed).toBe(true);

		await expect(page.getByTestId('v2-quiz-result-score')).toBeVisible();
		// Three correct questions at 100 points, minus the 10-point hint penalty.
		await expect(page.getByTestId('v2-quiz-result-score')).toHaveText('290 / 300');
		await expect(page.getByTestId('v2-result-hint-penalty')).toBeVisible();
		await expect(page.getByTestId('v2-result-question-score')).toContainText(['90 / 100']);
	});

	test('answers chord root/quality and interval/number questions with consistent controls', async ({
		page
	}) => {
		await startQuiz(page, 'chords');
		for (let step = 0; step < 2; step += 1) {
			const id = await questionId(page);
			const [name, quality] =
				id === 'v2-chord-bb-major' ? ['B', 'flat', 'major'] : ['C', 'natural', 'major'];
			const [rootName, accidentalLabel, chordQuality] = [name, quality, 'minor'];
			// First give a wrong quality to verify independent part feedback.
			await page.getByTestId(`note-chord-root-${rootName}`).click();
			await page.getByTestId(`accidental-chord-root-${accidentalLabel}`).click();
			await page.getByTestId(`quality-${chordQuality}`).click();
			await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'false');
			// The root part was right even though the quality was wrong.
			await page.getByTestId('quality-major').click();
			await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');
			await expect(page.getByTestId('v2-response-card').getByTestId('v2-quiz-next')).toHaveCount(0);
			await page.getByTestId('v2-quiz-next').click();
		}
		await expect(page.getByTestId('v2-quiz-result-score')).toHaveText('200 / 200');

		await startQuiz(page, 'intervals');
		for (let step = 0; step < 2; step += 1) {
			const id = await questionId(page);
			if (id === 'v2-interval-fifth') {
				await expect(page.getByTestId('v2-choice-perfect-fifth')).toBeVisible();
				await page.getByTestId('v2-choice-major-third').click();
				await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'false');
				await page.getByTestId('v2-choice-perfect-fifth').click();
			} else {
				// Non-frank input keeps Valider inside the response card next to its input.
				const validate = page.getByTestId('v2-quiz-validate');
				await expect(validate).toBeVisible();
				await expect(
					page.getByTestId('v2-response-card').getByTestId('v2-quiz-validate')
				).toBeVisible();
				await page.getByTestId('v2-quiz-number-input').fill('7');
				await validate.click();
			}
			await expect(page.getByTestId('v2-quiz-feedback')).toHaveAttribute('data-correct', 'true');
			await page.getByTestId('v2-quiz-next').click();
		}
		await expect(page.getByTestId('v2-quiz-result-score')).toHaveText('200 / 200');
	});
});
