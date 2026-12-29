import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { configurePorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
import {
	createCustomQuizSession,
	createDefaultUserData,
	customQuizIdFor,
	defaultCustomQuizConfig,
	setActiveQuizSession,
	starCustomQuiz,
	type CustomQuizConfig,
	type UserData
} from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';

const mockPage = vi.hoisted(() => ({ url: new URL('http://localhost/') }));

vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({ page: mockPage }));

import CustomQuiz from './CustomQuiz.svelte';

function discriminatedChordConfig(overrides: Partial<CustomQuizConfig> = {}): CustomQuizConfig {
	return {
		title: 'Notes à discriminer',
		generators: [
			{
				kind: 'note',
				constraints: {
					letters: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
					accidentals: [0],
					octaves: [4]
				}
			}
		],
		classification: { perception: ['read'], production: ['designate'], format: ['discriminate'] },
		representations: ['keyboard'],
		length: 2,
		difficulty: 'medium',
		...overrides
	};
}

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
	mockPage.url = new URL('http://localhost/custom-quiz');
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
});

describe('CustomQuiz builder validation', () => {
	it('rejects an incompatible combination with a clear message and no session', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());

		// Drop every default representation, then allow only the piano roll,
		// which cannot carry a single-note answer control.
		await fireEvent.click(screen.getByTestId('custom-quiz-representation-keyboard'));
		await fireEvent.click(screen.getByTestId('custom-quiz-representation-staff'));
		await fireEvent.click(screen.getByTestId('custom-quiz-representation-audio'));
		await fireEvent.click(screen.getByTestId('custom-quiz-representation-piano-roll'));
		await fireEvent.click(screen.getByTestId('custom-quiz-start'));

		await waitFor(() => expect(screen.getByTestId('custom-quiz-validation-errors')).toBeTruthy());
		expect(screen.getByTestId('custom-quiz-error').textContent).toMatch(/no compatible Question/i);
		expect(screen.queryByTestId('question-card')).toBeNull();
	});

	it('reports an insufficient pool with requested and available counts', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());

		await fireEvent.click(screen.getByTestId('custom-quiz-generator-note'));
		await fireEvent.click(screen.getByTestId('custom-quiz-generator-frequency'));
		await fireEvent.input(screen.getByTestId('custom-quiz-frequency-min'), {
			target: { value: '440' }
		});
		await fireEvent.input(screen.getByTestId('custom-quiz-frequency-max'), {
			target: { value: '440' }
		});
		await fireEvent.click(screen.getByTestId('custom-quiz-perception-hear'));
		await fireEvent.click(screen.getByTestId('custom-quiz-production-name'));
		await fireEvent.click(screen.getByTestId('custom-quiz-format-identify'));
		await fireEvent.click(screen.getByTestId('custom-quiz-representation-keyboard'));
		await fireEvent.click(screen.getByTestId('custom-quiz-representation-staff'));
		await fireEvent.click(screen.getByTestId('custom-quiz-start'));

		await waitFor(() => expect(screen.getByTestId('custom-quiz-error')).toBeTruthy());
		expect(screen.getByTestId('custom-quiz-error').textContent).toMatch(/only 1/i);
	}, 20_000);
});

describe('CustomQuiz star lifecycle and preparation screen', () => {
	it('stars from the builder, opens on a preparation screen and clears the star when edited', async () => {
		const view = render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());

		await fireEvent.input(screen.getByTestId('custom-quiz-title'), {
			target: { value: 'Mes notes' }
		});
		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '2' } });
		await fireEvent.click(screen.getByTestId('custom-quiz-star'));

		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(1));
		const favorite = userDataStore.data?.favorites.customQuizzes[0];
		if (!favorite) throw new Error('expected starred Custom quiz');
		expect(favorite.config.title).toBe('Mes notes');
		expect(favorite.config.length).toBe(2);
		expect(favorite.stats).toEqual({ attempts: 0 });

		view.unmount();
		mockPage.url = new URL(`http://localhost/custom-quiz?quiz=${favorite.id}`);
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-preparation')).toBeTruthy());
		expect(screen.getByTestId('custom-quiz-heading').textContent).toContain('Mes notes');
		expect(screen.getByTestId('custom-quiz-summary-length').textContent).toBe('2');
		expect(screen.getByTestId('custom-quiz-stat-attempts').textContent).toBe('0');
		expect(screen.getByTestId('custom-quiz-launch')).toBeTruthy();
		expect(screen.getByTestId('custom-quiz-edit')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('custom-quiz-edit'));
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		expect(screen.getByTestId<HTMLInputElement>('custom-quiz-title').value).toBe('Mes notes');

		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '3' } });
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(0));
		expect(screen.getByTestId('custom-quiz-star').getAttribute('aria-pressed')).toBe('false');
	}, 20_000);

	it('clears the star when editing a starred builder configuration directly', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '2' } });
		await fireEvent.click(screen.getByTestId('custom-quiz-star'));
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(1));

		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '3' } });
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(0));
		expect(screen.getByTestId('custom-quiz-star').getAttribute('aria-pressed')).toBe('false');
	});

	it('exposes additional Generator constraints in the builder configuration', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('custom-quiz-note-letter-C'));
		await fireEvent.click(screen.getByTestId('custom-quiz-note-octave-4'));
		await fireEvent.click(screen.getByTestId('custom-quiz-generator-chord'));
		await fireEvent.click(screen.getByTestId('custom-quiz-chord-inversion-1'));
		await fireEvent.click(screen.getByTestId('custom-quiz-star'));
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(1));
		const config = userDataStore.data?.favorites.customQuizzes[0]?.config;
		expect(config?.generators).toEqual(
			expect.arrayContaining([
				{ kind: 'note', constraints: { letters: ['C'], octaves: [4] } },
				{ kind: 'chord', constraints: { inversions: [1] } }
			])
		);
	});

	it('configures a dictation generator with prompt representation, visual audio and memory timing', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('custom-quiz-generator-note'));
		await fireEvent.click(screen.getByTestId('custom-quiz-generator-tapped-rhythm-dictation'));
		expect(screen.getByTestId('custom-quiz-dictation-axes')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('custom-quiz-dictation-prompt-staff'));
		await fireEvent.click(screen.getByTestId('custom-quiz-dictation-prompt-audio-toggle'));
		await fireEvent.click(screen.getByTestId('custom-quiz-dictation-timing-memory'));
		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '1' } });
		await fireEvent.click(screen.getByTestId('custom-quiz-star'));
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(1));
		const config = userDataStore.data?.favorites.customQuizzes[0]?.config;
		expect(config?.generators).toEqual([{ kind: 'tapped-rhythm-dictation' }]);
		expect(config?.promptRepresentation).toBe('staff');
		expect(config?.promptAudio).toBe(true);
		expect(config?.timing).toBe('memory');
	}, 20_000);

	it('launches a session without a star, stars during execution and unstars to delete it', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '2' } });
		await fireEvent.click(screen.getByTestId('custom-quiz-start'));

		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(userDataStore.data?.favorites.customQuizzes).toEqual([]);
		expect(screen.getByTestId('custom-quiz-isolation-notice')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('custom-quiz-star'));
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(1));
		expect(userDataStore.data!.favorites.customQuizzes[0]?.config.length).toBe(2);

		await fireEvent.click(screen.getByTestId('custom-quiz-star'));
		await waitFor(() => expect(userDataStore.data?.favorites.customQuizzes).toHaveLength(0));
	}, 20_000);
});

describe('CustomQuiz reporting', () => {
	it('shows a prominent flag on question screens and prefills the report context', async () => {
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		await fireEvent.input(screen.getByTestId('custom-quiz-title'), {
			target: { value: 'Mes accords' }
		});
		await fireEvent.input(screen.getByTestId('custom-quiz-length'), { target: { value: '1' } });
		await fireEvent.click(screen.getByTestId('custom-quiz-start'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());

		const prompt = screen.getByTestId('quiz-prompt').textContent ?? '';
		await fireEvent.click(screen.getByTestId('custom-quiz-report-flag'));
		await waitFor(() => expect(screen.getByTestId('custom-quiz-report-flag-dialog')).toBeTruthy());
		const block = screen.getByTestId<HTMLTextAreaElement>('custom-quiz-report-flag-block').value;
		expect(block).toContain('- Topic: Mes accords');
		expect(block).toContain('- Activity: Quiz');
		expect(block).toContain(`- Question: ${prompt}`);
	});
});

describe('CustomQuiz isolation from Topic progress', () => {
	it('records shared SRS and stats without changing Topic progress, best scores or Awards', async () => {
		const config = discriminatedChordConfig();
		const base = createDefaultUserData('en');
		const topicProgress = {
			'note-names': {
				topicId: 'note-names',
				tutorial: {
					status: 'done' as const,
					steps: {},
					completedAtLeastOnce: true
				},
				quiz: {
					status: 'done' as const,
					attempts: 4,
					successes: 3,
					bestScore: 75,
					completedAtLeastOnce: true,
					recentSessions: []
				}
			}
		};
		const topicAwards = { 'note-names': { streak: 4, tier: 'bronze' as const } };
		const seeded: UserData = {
			...starCustomQuiz(base, config),
			topicProgress,
			topicAwards
		};
		userDataStore.data = seeded;
		const id = customQuizIdFor(config);
		mockPage.url = new URL(`http://localhost/custom-quiz?quiz=${id}`);

		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('custom-quiz-preparation')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('custom-quiz-launch'));
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());

		for (let index = 0; index < 2; index += 1) {
			await waitFor(() => {
				const active = userDataStore.data?.activeQuizSession;
				expect(active?.scope).toBe('custom');
				expect(active?.currentIndex).toBe(index);
			});
			const active = userDataStore.data?.activeQuizSession;
			if (!active) throw new Error('expected active Custom session');
			const expected = String(active.questions[active.currentIndex]?.expectedAnswer.value);
			await fireEvent.click(screen.getByTestId(`choice-${expected}`));
			await waitFor(() =>
				expect(screen.getByTestId<HTMLButtonElement>('custom-quiz-next').disabled).toBe(false)
			);
			await fireEvent.click(screen.getByTestId('custom-quiz-next'));
			await tick();
		}

		await waitFor(() => expect(screen.getByTestId('custom-quiz-result-score')).toBeTruthy());
		expect(screen.getByTestId('custom-quiz-result-score').textContent).toMatch(/10\s*\/\s*10/);
		expect(userDataStore.data?.topicProgress).toEqual(topicProgress);
		expect(userDataStore.data?.topicAwards).toEqual(topicAwards);
		expect(userDataStore.data?.sectionQuizProgress).toEqual(seeded.sectionQuizProgress);
		const favorite = userDataStore.data?.favorites.customQuizzes[0];
		expect(favorite?.stats.attempts).toBe(1);
		expect(favorite?.stats.bestScore).toBe(10);
		expect(favorite?.stats.lastSessionAt).toBeTruthy();
		expect(Object.keys(userDataStore.data?.questionSrs ?? {})).toHaveLength(2);
		expect(userDataStore.data?.reviewItems).toEqual([]);
	}, 20_000);
});

describe('CustomQuiz create route and active session', () => {
	it('opens a fresh builder in create mode while keeping the active session resumable', async () => {
		const base = createDefaultUserData('en');
		const config = defaultCustomQuizConfig();
		let data = base;
		let active = createCustomQuizSession(config, data, {
			seed: 11,
			now: '2026-12-26T12:00:00.000Z'
		});
		active = { ...active, currentIndex: 0 };
		data = setActiveQuizSession(data, active);
		userDataStore.data = data;
		mockPage.url = new URL('http://localhost/custom-quiz/create');

		const view = render(CustomQuiz, { create: true });
		await waitFor(() => expect(screen.getByTestId('custom-quiz-builder')).toBeTruthy());
		expect(screen.queryByTestId('question-card')).toBeNull();
		expect(screen.getByTestId('custom-quiz-resume').getAttribute('href')).toBe('/custom-quiz');
		expect(userDataStore.data?.activeQuizSession).not.toBeNull();

		view.unmount();
		mockPage.url = new URL('http://localhost/custom-quiz');
		render(CustomQuiz);
		await waitFor(() => expect(screen.getByTestId('question-card')).toBeTruthy());
		expect(screen.getByTestId('custom-quiz-new').getAttribute('href')).toBe('/custom-quiz/create');
	}, 20_000);
});
