import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import EnvelopeExplorer from './EnvelopeExplorer.svelte';
import HearingRange from './HearingRange.svelte';
import SoundProperties from './SoundProperties.svelte';
import StringExperiment from './StringExperiment.svelte';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import {
	createFakeAudioPort,
	createFakeClock,
	type FakeAudioPort,
	type FakeClock
} from '#lib/testing/ports.ts';

let audio: FakeAudioPort;
let clock: FakeClock;

beforeAll(() => {
	const canvasContext = new Proxy(
		{ canvas: { width: 640, height: 240 } },
		{
			get(target, property) {
				if (property in target) return target[property as keyof typeof target];
				return vi.fn();
			},
			set(target, property, value) {
				(target as Record<PropertyKey, unknown>)[property] = value;
				return true;
			}
		}
	);
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
		canvasContext as unknown as CanvasRenderingContext2D
	);
});

beforeEach(() => {
	audio = createFakeAudioPort();
	clock = createFakeClock(0);
	configurePorts({ audio, clock });
});

afterEach(() => {
	resetPorts();
});

describe('sound components', () => {
	it('shows hearing-range regions and disables playback outside the audible band', async () => {
		render(HearingRange);
		expect(screen.getByTestId('hearing-range').getAttribute('data-region')).toBe('audible');

		await fireEvent.input(screen.getByTestId('hearing-range-slider'), { target: { value: '10' } });
		expect(screen.getByTestId('hearing-range').getAttribute('data-region')).toBe('infrasound');
		expect(screen.getByTestId('hearing-range-play').hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('hearing-range-region').textContent).toContain('Infrasound');
		await fireEvent.click(screen.getByTestId('hearing-range-clicks'));
		expect(audio.calls.some((call) => call.method === 'playSeparateClicks')).toBe(true);

		await fireEvent.input(screen.getByTestId('hearing-range-slider'), {
			target: { value: '21000' }
		});
		expect(screen.getByTestId('hearing-range').getAttribute('data-region')).toBe('ultrasound');
		expect(screen.getByTestId('hearing-range-play').hasAttribute('disabled')).toBe(true);

		await fireEvent.input(screen.getByTestId('hearing-range-slider'), { target: { value: '440' } });
		expect(screen.getByTestId('hearing-range').getAttribute('data-region')).toBe('audible');
		expect(screen.getByTestId('hearing-range-play').hasAttribute('disabled')).toBe(false);
	});

	it('computes open and stopped string frequencies and the octave relation', async () => {
		render(StringExperiment);
		const experiment = screen.getByTestId('string-experiment');
		expect(experiment.getAttribute('data-frequency')).toBe('220');

		await fireEvent.click(screen.getByTestId('string-stop-half'));
		expect(experiment.getAttribute('data-frequency')).toBe('440');
		expect(screen.getByTestId('string-relation').textContent).toContain('one octave');

		await fireEvent.click(screen.getByTestId('string-stop-quarter'));
		expect(experiment.getAttribute('data-frequency')).toBe('880');
		await fireEvent.click(screen.getByTestId('string-stop-open'));
		expect(experiment.getAttribute('data-frequency')).toBe('220');
		expect(clock.pendingFrames).toBeGreaterThan(0);
	});

	it('updates sound properties and refuses to synthesize inaudible frequencies', async () => {
		render(SoundProperties);
		const properties = screen.getByTestId('sound-properties');
		expect(properties.getAttribute('data-region')).toBe('audible');

		await fireEvent.input(screen.getByTestId('sound-properties-amplitude'), {
			target: { value: '0.8' }
		});
		expect(screen.getByTestId('sound-properties-amplitude-value').textContent).toContain('80');

		await fireEvent.input(screen.getByTestId('sound-properties-frequency'), {
			target: { value: '10' }
		});
		expect(properties.getAttribute('data-region')).toBe('infrasound');
		expect(screen.getByTestId('sound-properties-play').hasAttribute('disabled')).toBe(true);
		expect(screen.getByTestId('sound-properties-clicks')).toBeTruthy();

		await fireEvent.input(screen.getByTestId('sound-properties-frequency'), {
			target: { value: '21000' }
		});
		expect(properties.getAttribute('data-region')).toBe('ultrasound');
		expect(screen.getByTestId('sound-properties-play').hasAttribute('disabled')).toBe(true);
	});

	it('updates ADSR controls and applies percussion preset values', async () => {
		render(EnvelopeExplorer);
		const explanation = screen.getByTestId('envelope-axis-explanation');
		expect(explanation.textContent).toMatch(/horizontal/i);
		expect(explanation.textContent).toMatch(/vertical/i);

		await fireEvent.input(screen.getByTestId('envelope-attack'), { target: { value: '0.5' } });
		expect(screen.getByTestId('envelope-attack-value').textContent).toContain('0.50');

		await fireEvent.click(screen.getByTestId('envelope-preset-percussion'));
		expect(screen.getByTestId<HTMLInputElement>('envelope-attack').value).toBe('0.01');
		expect(screen.getByTestId<HTMLInputElement>('envelope-decay').value).toBe('0.12');
		expect(screen.getByTestId<HTMLInputElement>('envelope-sustain').value).toBe('0');
		expect(screen.getByTestId<HTMLInputElement>('envelope-release').value).toBe('0.08');
	});
});
