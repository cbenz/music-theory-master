import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock, type FakeAudioPort } from '#lib/testing/ports.ts';

vi.mock('#lib/representation/staff-adapter.ts', () => ({
	renderStaff: vi.fn(() => ({ destroy: () => {} }))
}));

import DictationPreview from './DictationPreview.svelte';
import { DICTATION_PREVIEW_GROUPS } from './dictation-preview-variants.ts';

let audio: FakeAudioPort;

beforeEach(() => {
	audio = createFakeAudioPort({ autoComplete: true });
	configurePorts({
		audio,
		clock: createFakeClock(0)
	});
});

afterEach(() => {
	resetPorts();
});

describe('DictationPreview', () => {
	it('exposes interactive prompt, answer and feedback variants across dictation families and axes', async () => {
		for (const group of DICTATION_PREVIEW_GROUPS) {
			render(DictationPreview, { props: { group } });
		}
		const cards = Array.from(document.querySelectorAll('[data-preview-card="true"]'));
		expect(cards).toHaveLength(20);
		const ids = cards.map((card) => card.getAttribute('data-testid'));
		expect(ids).toEqual(
			expect.arrayContaining([
				'bench-dictation-note-audio',
				'bench-dictation-written-audio',
				'bench-dictation-tapped-audio-live',
				'bench-dictation-tapped-staff-silent-live',
				'bench-dictation-tapped-piano-roll-memory',
				'bench-dictation-long-audio-live',
				'bench-dictation-long-piano-roll-silent-live',
				'bench-dictation-long-piano-roll-audio-live',
				'bench-dictation-long-staff-memory',
				'bench-dictation-long-piano-roll-memory'
			])
		);
		expect(screen.getByTestId('bench-dictation-note-audio-note-dictation-control')).toBeTruthy();
		expect(
			screen.getByTestId('bench-dictation-written-audio-written-rhythm-dictation-control')
		).toBeTruthy();
		expect(
			screen.getByTestId('bench-dictation-tapped-audio-live-tapped-rhythm-dictation-control')
		).toBeTruthy();
		expect(
			screen.getByTestId(
				'bench-dictation-long-piano-roll-silent-live-long-rhythm-dictation-control'
			)
		).toBeTruthy();
		expect(
			screen.getByTestId('bench-dictation-long-piano-roll-memory-long-rhythm-dictation-control')
		).toBeTruthy();

		await fireEvent.click(screen.getByTestId('bench-dictation-note-audio-show-feedback'));
		await waitFor(() =>
			expect(
				screen.getByTestId('bench-dictation-note-audio-note-dictation-correction')
			).toBeTruthy()
		);
		await fireEvent.click(screen.getByTestId('bench-dictation-long-audio-live-show-feedback'));
		await waitFor(() =>
			expect(
				screen.getByTestId('bench-dictation-long-audio-live-long-rhythm-dictation-correction')
			).toBeTruthy()
		);
	});

	it('lets the bench toolbar choose the number of beats for a note dictation', async () => {
		render(DictationPreview, { props: { group: 'note' } });
		const card = screen.getByTestId('bench-dictation-note-audio');
		const initialQuestionId = card.getAttribute('data-question-id');
		const select = screen.getByTestId('bench-dictation-note-audio-beats');
		expect(select.querySelectorAll('option')).toHaveLength(4);
		await fireEvent.change(select, { target: { value: '8' } });

		expect(card.getAttribute('data-question-id')).not.toBe(initialQuestionId);
		expect(
			screen
				.getByTestId('bench-dictation-note-audio-note-dictation-roll')
				.getAttribute('data-duration')
		).toBe('8');
	});

	it('lets the bench toolbar disable playback of clicked note dictation notes', async () => {
		render(DictationPreview, { props: { group: 'note' } });
		const toggle = screen.getByTestId('bench-dictation-note-audio-play-notes');
		expect(toggle.getAttribute('data-state')).toBe('checked');
		const cell = screen.getByTestId('bench-dictation-note-audio-note-dictation-cell-given-first');
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		await waitFor(() =>
			expect(
				screen
					.getByTestId('bench-dictation-note-audio-note-dictation-roll')
					.getAttribute('data-disabled')
			).toBe('false')
		);

		await fireEvent.click(cell);
		expect(audio.calls.filter((call) => call.method === 'playNote')).toHaveLength(1);
		const rowPlay = screen.getByTestId(
			'bench-dictation-note-audio-note-dictation-roll-row-E4-play'
		);
		await fireEvent.click(rowPlay);
		expect(audio.calls.filter((call) => call.method === 'playNote')).toHaveLength(2);
		await fireEvent.click(toggle);
		expect(toggle.getAttribute('data-state')).toBe('unchecked');
		await fireEvent.click(cell);
		expect(audio.calls.filter((call) => call.method === 'playNote')).toHaveLength(2);
		expect(
			screen.queryByTestId('bench-dictation-note-audio-note-dictation-roll-row-E4-play')
		).toBeNull();
	});

	it('lets the bench toolbar toggle the note dictation metronome', async () => {
		render(DictationPreview, { props: { group: 'note' } });
		const toggle = screen.getByTestId('bench-dictation-note-audio-metronome');
		expect(toggle.getAttribute('data-state')).toBe('checked');
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(
			audio.calls.filter((call) => call.method === 'playTimedNotes').at(-1)?.args[1]
		).toMatchObject({ metronome: true });

		await fireEvent.click(toggle);
		expect(toggle.getAttribute('data-state')).toBe('unchecked');
		await fireEvent.click(screen.getByTestId('note-dictation-play'));
		expect(
			audio.calls.filter((call) => call.method === 'playTimedNotes').at(-1)?.args[1]
		).toMatchObject({ metronome: false });
	});

	it('regenerates a preview question and clears its feedback from the bench toolbar', async () => {
		render(DictationPreview, { props: { group: 'note' } });
		const card = screen.getByTestId('bench-dictation-note-audio');
		const initialQuestionId = card.getAttribute('data-question-id');
		expect(screen.getByTestId('bench-dictation-note-audio-toolbar')).toBeTruthy();
		expect(screen.queryByTestId('bench-dictation-preview-label')).toBeNull();

		await fireEvent.click(screen.getByTestId('bench-dictation-note-audio-show-feedback'));
		await waitFor(() =>
			expect(
				screen.getByTestId('bench-dictation-note-audio-note-dictation-correction')
			).toBeTruthy()
		);

		await fireEvent.click(screen.getByTestId('bench-dictation-note-audio-regenerate'));
		expect(card.getAttribute('data-question-id')).not.toBe(initialQuestionId);
		expect(screen.queryByTestId('bench-dictation-note-audio-note-dictation-correction')).toBeNull();
	});

	it('resets the question and clears the entered answer and feedback', async () => {
		render(DictationPreview, { props: { group: 'written-rhythm' } });
		const card = screen.getByTestId('bench-dictation-written-audio');
		const questionId = card.getAttribute('data-question-id');

		await fireEvent.click(screen.getByTestId('written-rhythm-dictation-play'));
		await waitFor(() =>
			expect(
				screen
					.getByTestId('bench-dictation-written-audio-written-rhythm-dictation-roll')
					.getAttribute('data-disabled')
			).toBe('false')
		);
		await fireEvent.click(
			screen.getByTestId('bench-dictation-written-audio-written-rhythm-dictation-add-quarter')
		);
		expect(
			screen.getByTestId('bench-dictation-written-audio-written-rhythm-dictation-cell-value-1')
		).toBeTruthy();
		await fireEvent.click(screen.getByTestId('bench-dictation-written-audio-show-feedback'));
		await waitFor(() =>
			expect(
				screen.getByTestId('bench-dictation-written-audio-written-rhythm-dictation-correction')
			).toBeTruthy()
		);

		await fireEvent.click(screen.getByTestId('bench-dictation-written-audio-reset'));
		expect(card.getAttribute('data-question-id')).toBe(questionId);
		expect(
			screen.queryByTestId('bench-dictation-written-audio-written-rhythm-dictation-cell-value-1')
		).toBeNull();
		expect(
			screen.queryByTestId('bench-dictation-written-audio-written-rhythm-dictation-correction')
		).toBeNull();
		expect(
			screen
				.getByTestId('bench-dictation-written-audio-written-rhythm-dictation-roll')
				.getAttribute('data-disabled')
		).toBe('true');
	});
});
