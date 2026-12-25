import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('#lib/audio/rhythm-player.ts', () => ({
	playMetronomeClick: vi.fn(),
	playRhythmPercussion: vi.fn(),
	playRhythmTick: vi.fn()
}));
import RhythmMeasure from './RhythmMeasure.svelte';
import RhythmMetronome from './RhythmMetronome.svelte';

describe('rhythm components', () => {
	it('updates metronome tempo and seconds per beat', async () => {
		render(RhythmMetronome);
		const metronome = screen.getByTestId('rhythm-metronome');
		expect(metronome.getAttribute('data-tempo')).toBe('60');
		expect(screen.getByTestId('rhythm-metronome-seconds-per-beat').textContent).toContain(
			'1.00 s per beat'
		);

		await fireEvent.input(screen.getByTestId('rhythm-metronome-tempo'), {
			target: { value: '120' }
		});
		expect(metronome.getAttribute('data-tempo')).toBe('120');
		expect(screen.getByTestId('rhythm-metronome-seconds-per-beat').textContent).toContain(
			'0.50 s per beat'
		);
	});

	it('builds complete 4/4 and 3/4 measures and clears them', async () => {
		render(RhythmMeasure);
		const measure = screen.getByTestId('rhythm-measure');
		expect(
			measure.querySelector('[data-testid="rhythm-measure-status"]')?.getAttribute('data-state')
		).toBe('incomplete');

		await fireEvent.click(screen.getByTestId('rhythm-measure-add-half'));
		expect(screen.getByTestId('rhythm-measure-status').getAttribute('data-state')).toBe(
			'incomplete'
		);
		await fireEvent.click(screen.getByTestId('rhythm-measure-add-half'));
		expect(screen.getByTestId('rhythm-measure-status').getAttribute('data-state')).toBe('complete');
		expect(screen.getByTestId('rhythm-measure-fill').textContent).toBe('4 / 4 beats');

		await fireEvent.click(screen.getByTestId('rhythm-measure-clear'));
		expect(screen.getByTestId('rhythm-measure-status').getAttribute('data-state')).toBe(
			'incomplete'
		);

		await fireEvent.click(screen.getByTestId('rhythm-measure-signature-3-4'));
		expect(screen.getByTestId('rhythm-measure-fill').textContent).toBe('0 / 3 beats');
		for (let index = 0; index < 3; index += 1) {
			await fireEvent.click(screen.getByTestId('rhythm-measure-add-quarter'));
		}
		expect(screen.getByTestId('rhythm-measure-status').getAttribute('data-state')).toBe('complete');
		expect(screen.getByTestId('rhythm-measure-fill').textContent).toBe('3 / 3 beats');
	});
});

import RhythmTracksExplorer from './RhythmTracksExplorer.svelte';

describe('multi-track rhythm explorer', () => {
	it('loads the 3:2 polyrhythm preset, edits a lane and accepts keyboard taps while playing', async () => {
		vi.stubGlobal(
			'requestAnimationFrame',
			vi.fn(() => 1)
		);
		vi.stubGlobal('cancelAnimationFrame', vi.fn());
		render(RhythmTracksExplorer);

		await fireEvent.click(screen.getByTestId('rhythm-tracks-polyrhythm'));
		expect(screen.getByTestId('rhythm-tracks-count').textContent).toBe('2/6');
		expect(screen.getByTestId('rhythm-track-row-0').getAttribute('data-hits')).toBe('2');
		expect(screen.getByTestId('rhythm-track-row-1').getAttribute('data-hits')).toBe('3');

		await fireEvent.change(screen.getByTestId('rhythm-track-1-grid'), {
			target: { value: 'eighth' }
		});
		expect(screen.getByTestId<HTMLSelectElement>('rhythm-track-1-grid').value).toBe('eighth');

		await fireEvent.click(screen.getByTestId('rhythm-tracks-play'));
		expect(screen.getByTestId('rhythm-tracks-play').getAttribute('data-playing')).toBe('true');
		await fireEvent.keyDown(window, { key: 'j' });
		await fireEvent.click(screen.getByTestId('rhythm-tracks-play'));
		expect(screen.getByTestId('rhythm-tracks-play').getAttribute('data-playing')).toBe('false');
	});
});
