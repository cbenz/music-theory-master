import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import GeneratedQuestionPreview from './GeneratedQuestionPreview.svelte';

describe('GeneratedQuestionPreview', () => {
	it('displays generated Questions across formats with readable type labels', () => {
		render(GeneratedQuestionPreview);

		expect(screen.getByTestId('bench-generated-questions')).toBeTruthy();
		const cards = screen.getAllByTestId('generated-question-card');
		expect(cards.length).toBeGreaterThanOrEqual(6);
		const labels = screen
			.getAllByTestId('generated-question-type-label')
			.map((element) => element.textContent?.trim() ?? '');
		expect(labels.some((label) => label.includes('Note') && label.includes('Identify'))).toBe(true);
		expect(labels.some((label) => label.includes('Discriminate'))).toBe(true);
		expect(labels.some((label) => label.includes('Construct'))).toBe(true);
		expect(labels.some((label) => label.includes('Fix'))).toBe(true);
		const dictationCards = cards.filter((card) =>
			(card.getAttribute('data-question-id') ?? '').includes('preview-note-dictation')
		);
		expect(dictationCards).toHaveLength(3);
		expect(labels.some((label) => label.includes('Note dictation'))).toBe(true);
		const rhythmDictationCards = cards.filter((card) =>
			(card.getAttribute('data-question-id') ?? '').includes('preview-written-rhythm-dictation')
		);
		expect(rhythmDictationCards).toHaveLength(3);
		expect(labels.some((label) => label.includes('Written rhythm dictation'))).toBe(true);
		const tappedDictationCards = cards.filter((card) =>
			(card.getAttribute('data-question-id') ?? '').includes('preview-tapped-rhythm-dictation')
		);
		expect(tappedDictationCards).toHaveLength(24);
		expect(labels.some((label) => label.includes('Tapped rhythm dictation'))).toBe(true);
		for (const promptRepresentation of ['staff', 'piano-roll']) {
			for (const promptAudio of ['true', 'false']) {
				const variants = tappedDictationCards.filter(
					(card) =>
						card.getAttribute('data-prompt-representation') === promptRepresentation &&
						card.getAttribute('data-prompt-audio') === promptAudio &&
						card.getAttribute('data-timing') === 'live'
				);
				expect(variants.length).toBeGreaterThan(0);
			}
		}
		for (const promptRepresentation of ['audio', 'staff', 'piano-roll']) {
			const memoryVariants = tappedDictationCards.filter(
				(card) =>
					card.getAttribute('data-prompt-representation') === promptRepresentation &&
					card.getAttribute('data-prompt-audio') === 'true' &&
					card.getAttribute('data-timing') === 'memory'
			);
			expect(memoryVariants.length).toBe(3);
		}
		const longDictationCards = cards.filter((card) =>
			(card.getAttribute('data-question-id') ?? '').includes('preview-long-rhythm-dictation')
		);
		expect(longDictationCards).toHaveLength(72);
		expect(labels.some((label) => label.includes('Long segmented rhythm dictation'))).toBe(true);
		for (const promptAudio of ['true', 'false']) {
			const staffVariants = longDictationCards.filter(
				(card) =>
					card.getAttribute('data-prompt-representation') === 'staff' &&
					card.getAttribute('data-prompt-audio') === promptAudio &&
					card.getAttribute('data-timing') === 'live'
			);
			expect(staffVariants.length).toBeGreaterThan(0);
		}
		for (const promptAudio of ['true', 'false']) {
			const pianoRollVariants = longDictationCards.filter(
				(card) =>
					card.getAttribute('data-prompt-representation') === 'piano-roll' &&
					card.getAttribute('data-prompt-audio') === promptAudio &&
					card.getAttribute('data-timing') === 'live'
			);
			expect(pianoRollVariants.length).toBeGreaterThan(0);
		}
		for (const promptRepresentation of ['audio', 'staff', 'piano-roll']) {
			const memoryVariants = longDictationCards.filter(
				(card) =>
					card.getAttribute('data-prompt-representation') === promptRepresentation &&
					card.getAttribute('data-prompt-audio') === 'true' &&
					card.getAttribute('data-timing') === 'memory'
			);
			expect(memoryVariants).toHaveLength(9);
		}
	});

	it('advances the seed deterministically when regenerating', async () => {
		render(GeneratedQuestionPreview);
		const before = screen
			.getAllByTestId('generated-question-card')[0]
			?.getAttribute('data-question-id');
		expect(screen.getByTestId('preview-seed-value').textContent).toBe('1');
		await fireEvent.click(screen.getByTestId('preview-regenerate'));
		expect(screen.getByTestId('preview-seed-value').textContent).toBe('2');
		expect(
			screen.getAllByTestId('generated-question-card')[0]?.getAttribute('data-question-id')
		).toBeTruthy();
		expect(before).toBeTruthy();
	});
});
