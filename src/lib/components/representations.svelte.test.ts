import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
import NotationNudge from './NotationNudge.svelte';
import RepresentationToggles from './RepresentationToggles.svelte';
import SynchronizedNoteRepresentations from './SynchronizedNoteRepresentations.svelte';
import { notesInOctave } from '#lib/domain/index.ts';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock, type FakeAudioPort } from '#lib/testing/ports.ts';

let audio: FakeAudioPort;

beforeEach(() => {
	audio = createFakeAudioPort();
	configurePorts({ audio, clock: createFakeClock(0) });
});

afterEach(() => {
	resetPorts();
});

describe('synchronized representations', () => {
	it('keeps keyboard and grid selection synchronized in interactive mode', async () => {
		render(SynchronizedNoteRepresentations, {
			representations: ['keyboard', 'grid'],
			notes: notesInOctave(4),
			interactive: true,
			playable: false
		});

		await fireEvent.click(screen.getByTestId('note-representation-key-C4'));
		expect(screen.getByTestId('note-representation-grid-C4').getAttribute('aria-pressed')).toBe(
			'true'
		);

		await fireEvent.click(screen.getByTestId('note-representation-grid-D4'));
		expect(screen.getByTestId('note-representation-key-D4').getAttribute('aria-pressed')).toBe(
			'true'
		);
		expect(screen.getByTestId('note-representation-key-C4').getAttribute('aria-pressed')).toBe(
			'false'
		);
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(false);
	});

	it('plays a note through the injected audio port when playable', async () => {
		render(SynchronizedNoteRepresentations, {
			representations: ['keyboard'],
			notes: notesInOctave(4),
			interactive: true,
			playable: true
		});

		await fireEvent.click(screen.getByTestId('note-representation-key-C4'));
		expect(audio.calls.some((call) => call.method === 'playNote')).toBe(true);
	});

	it('removes staff toggles when hide staff is on and reports toggles', async () => {
		const onchange = vi.fn();
		render(RepresentationToggles, {
			spec: { default: 'keyboard', allowed: ['keyboard', 'grid', 'staff'] },
			value: ['keyboard'],
			hideStaff: true,
			onchange
		});

		expect(screen.queryByTestId('representation-toggle-staff')).toBeNull();
		expect(screen.getByTestId('representation-toggle-grid')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('representation-toggle-grid'));
		expect(onchange).toHaveBeenCalledWith(['keyboard', 'grid']);
	});

	it('renders the notation nudge link only when visible', () => {
		const { unmount } = render(NotationNudge, { visible: true });
		expect(screen.getByTestId('notation-nudge-link')).toBeTruthy();
		unmount();
		render(NotationNudge, { visible: false });
		expect(screen.queryByTestId('notation-nudge')).toBeNull();
	});
});
