import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configurePorts, resetPorts } from '#lib/audio/ports.ts';
import { createFakeAudioPort, createFakeClock } from '#lib/testing/ports.ts';
vi.mock('$app/paths', () => ({
	resolve: (path: string, params: Record<string, string> = {}) =>
		path.replace(/\[(\w+)\]/g, (_, key: string) => params[key] ?? '')
}));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/') }
}));
import {
	contentCatalog,
	createDefaultUserData,
	getTopic,
	type MixedActivity,
	type Question,
	type Step,
	type Topic
} from '#lib/domain/index.ts';
import { userDataStore } from '#lib/state/user-data.svelte.ts';
import Tutorial from './Tutorial.svelte';

const noteNamesTopic = getTopic(contentCatalog, 'note-names')!;
const checkpointId = 'note-names-explore-checkpoint';

function choiceQuestion(id: string, prompt: string): Question {
	return {
		id,
		topicId: 'tutorial-test-topic',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: prompt },
		expectedAnswer: { type: 'choice', value: 'yes' },
		representations: ['keyboard'],
		parameters: {
			kind: 'choice',
			options: [
				{ id: 'yes', text: 'Yes' },
				{ id: 'no', text: 'No' }
			]
		}
	};
}

function syntheticTopic(steps: Step[], pool: Question[] = []): Topic {
	const activity: MixedActivity = {
		id: 'activity-tutorial-test',
		topicId: 'tutorial-test-topic',
		layer: 'cultural',
		requiresNotation: false,
		tutorial: { steps },
		pool: { questions: pool }
	};
	return { id: 'tutorial-test-topic', parentId: 'notes', title: 'Tutorial test', activity };
}

beforeEach(() => {
	configurePorts({ audio: createFakeAudioPort(), clock: createFakeClock(0) });
	userDataStore.data = createDefaultUserData('en');
	userDataStore.ready = true;
	userDataStore.storageUnavailable = false;
});

afterEach(() => {
	vi.restoreAllMocks();
	resetPorts();
});

describe('Tutorial block flow', () => {
	it('renders a Step blocks in authored order', async () => {
		vi.spyOn(userDataStore, 'visitTutorialStep').mockResolvedValue();
		const topic = syntheticTopic([
			{
				id: 'ordered-step',
				blocks: [
					{ kind: 'text', content: 'First block' },
					{
						kind: 'note-playground',
						notes: ['C4', 'D4']
					},
					{ kind: 'text', content: 'Last block' }
				],
				representations: ['keyboard']
			}
		]);
		render(Tutorial, { topic });
		await waitFor(() => expect(screen.getAllByTestId('step-block')).toHaveLength(3));
		const blocks = screen.getAllByTestId('step-block');
		expect(blocks.map((block) => block.getAttribute('data-block-kind'))).toEqual([
			'text',
			'note-playground',
			'text'
		]);
		expect(blocks[0]?.textContent).toContain('First block');
		expect(blocks[2]?.textContent).toContain('Last block');
	});

	it('renders the Step authored checkpoint Question and never a pool Question', async () => {
		vi.spyOn(userDataStore, 'visitTutorialStep').mockResolvedValue();
		const checkpointQuestion = choiceQuestion('step-authored-checkpoint', 'Checkpoint prompt');
		const poolQuestion = choiceQuestion('pool-question', 'Pool prompt');
		const topic = syntheticTopic(
			[
				{
					id: 'checkpoint-step',
					blocks: [{ kind: 'text', content: 'Read this.' }],
					representations: ['keyboard'],
					checkpoint: { question: checkpointQuestion }
				}
			],
			[poolQuestion]
		);
		render(Tutorial, { topic });
		await waitFor(() =>
			expect(screen.getByTestId('step-checkpoint-question-step-authored-checkpoint')).toBeTruthy()
		);
		expect(screen.getByText('Checkpoint prompt')).toBeTruthy();
		expect(screen.queryByText('Pool prompt')).toBeNull();
	});

	it('prefills the report context with the current Step and selected answer', async () => {
		vi.spyOn(userDataStore, 'visitTutorialStep').mockResolvedValue();
		const checkpointQuestion = choiceQuestion('report-checkpoint', 'Which note is this?');
		const topic = syntheticTopic([
			{
				id: 'report-step',
				title: { text: 'Read the staff' },
				blocks: [{ kind: 'text', content: 'Read this.' }],
				representations: ['keyboard'],
				checkpoint: { question: checkpointQuestion }
			}
		]);
		render(Tutorial, { topic });
		await waitFor(() => expect(screen.getByTestId('tutorial-current-step')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('step-checkpoint-option-report-checkpoint-yes'));
		await waitFor(() =>
			expect(
				screen
					.getByTestId('step-checkpoint-option-report-checkpoint-yes')
					.getAttribute('aria-pressed')
			).toBe('true')
		);
		await fireEvent.click(screen.getByTestId('tutorial-report-flag'));
		await waitFor(() => expect(screen.getByTestId('tutorial-report-flag-dialog')).toBeTruthy());

		const block = screen.getByTestId<HTMLTextAreaElement>('tutorial-report-flag-block').value;
		expect(block).toContain('- URL: http://localhost/');
		expect(block).toContain('- Locale: en');
		expect(block).toContain('- Topic: Tutorial test');
		expect(block).toContain('- Step: Read the staff');
		expect(block).toContain('- Selected answer: Yes');
	});

	it('renders a link to another Tutorial when a Step has no relevant manipulation', async () => {
		vi.spyOn(userDataStore, 'visitTutorialStep').mockResolvedValue();
		const topic = syntheticTopic([
			{
				id: 'link-step',
				blocks: [{ kind: 'text', content: 'This notion is introduced elsewhere.' }],
				representations: ['keyboard'],
				tutorialLink: { topicId: 'note-names', text: 'Open the note names tutorial' }
			}
		]);
		render(Tutorial, { topic });
		await waitFor(() => expect(screen.getByTestId('tutorial-link')).toBeTruthy());
		const link = screen.getByTestId('tutorial-link');
		expect(link.getAttribute('href')).toBe('/topics/note-names/tutorial');
		expect(link.textContent).toContain('Open the note names tutorial');
	});
});

describe('Tutorial checkpoint, skip and revisit flow', () => {
	it('passes an action-gated Step with its selected answer and shows it again on revisit', async () => {
		render(Tutorial, { topic: noteNamesTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-explore'
			)
		);
		expect(screen.getByTestId('skip-button')).toBeTruthy();
		const next = screen.getByTestId<HTMLButtonElement>('tutorial-next');
		expect(next.disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('piano-key-C4'));
		await fireEvent.click(screen.getByTestId('piano-key-D4'));
		await waitFor(() =>
			expect(screen.getByTestId('step-checkpoint-card').getAttribute('data-revealed')).toBe('true')
		);

		await fireEvent.click(screen.getByTestId(`step-checkpoint-option-${checkpointId}-D`));
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-play'
			)
		);

		await fireEvent.click(screen.getByTestId('tutorial-previous'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-explore'
			)
		);
		const selected = screen.getByTestId<HTMLButtonElement>(
			`step-checkpoint-option-${checkpointId}-D`
		);
		expect(selected.getAttribute('aria-pressed')).toBe('true');
		expect(selected.disabled).toBe(true);
		expect(screen.getByTestId('step-checkpoint-status').textContent).toContain('Checkpoint passed');
		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false);
	});

	it('skips a gated Step, then revisits it with nothing selected, Next disabled and Skip available again', async () => {
		render(Tutorial, { topic: noteNamesTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-explore'
			)
		);
		await fireEvent.click(screen.getByTestId('skip-button'));
		await waitFor(() => expect(screen.getByTestId('confirm-skip')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('confirm-skip'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-play'
			)
		);

		await fireEvent.click(screen.getByTestId('tutorial-previous'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-explore'
			)
		);
		expect(
			screen.getByTestId(`step-checkpoint-option-${checkpointId}-D`).getAttribute('aria-pressed')
		).toBe('false');
		expect(screen.getByTestId('step-checkpoint-status').textContent).toContain('Step skipped');
		const disabledWrapper = screen.getByTestId('next-disabled-wrapper');
		expect(disabledWrapper).toBeTruthy();
		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(true);
		expect(screen.getByTestId('skip-button')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('skip-button'));
		await waitFor(() => expect(screen.getByTestId('confirm-skip')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('confirm-skip'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-play'
			)
		);
	});

	it('starts the next Tutorial at its first Step when the Topic changes after completion', async () => {
		vi.spyOn(userDataStore, 'visitTutorialStep').mockResolvedValue();
		vi.spyOn(userDataStore, 'completeTutorialStep').mockResolvedValue();
		const first = syntheticTopic([
			{
				id: 'first-step',
				blocks: [{ kind: 'text', content: 'First step' }],
				representations: ['keyboard']
			}
		]);
		const second = {
			...syntheticTopic([
				{
					id: 'second-step',
					blocks: [{ kind: 'text', content: 'Second step' }],
					representations: ['keyboard']
				}
			]),
			id: 'next-tutorial-topic'
		};
		const { rerender } = render(Tutorial, { topic: first });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'first-step'
			)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() => expect(screen.getByTestId('success-screen')).toBeTruthy());

		await rerender({ topic: second });

		await waitFor(() => expect(screen.queryByTestId('success-screen')).toBeNull());
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'second-step'
			)
		);
	});

	it('completes a Tutorial once every Step is reached, skipped Steps included, without touching SRS or quiz stats', async () => {
		render(Tutorial, { topic: noteNamesTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-explore'
			)
		);
		await fireEvent.click(screen.getByTestId('skip-button'));
		await waitFor(() => expect(screen.getByTestId('confirm-skip')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('confirm-skip'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-names-play'
			)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() => expect(screen.getByTestId('success-screen')).toBeTruthy());

		expect(userDataStore.data?.topicProgress['note-names']?.tutorial.completedAtLeastOnce).toBe(
			true
		);
		expect(userDataStore.data?.topicProgress['note-names']?.quiz.attempts).toBe(0);
		expect(userDataStore.data?.questionSrs).toEqual({});
		expect(userDataStore.data?.reviewItems).toEqual([]);
	}, 20_000);
});

describe('Note pitch Tutorial Step 1', () => {
	it('plays each pitch class and unlocks Next after visiting all 12', async () => {
		const notePitchTopic = getTopic(contentCatalog, 'note-pitch')!;
		render(Tutorial, { topic: notePitchTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-pitch-class-slider'
			)
		);
		const slider = screen.getByTestId('pitch-class-slider');
		const next = screen.getByTestId<HTMLButtonElement>('tutorial-next');
		expect(next.disabled).toBe(true);

		for (let index = 0; index < 12; index += 1) {
			await fireEvent.input(slider, { target: { value: String(index) } });
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		expect(screen.getByTestId('pitch-class-note').getAttribute('data-note-id')).toBe('B4');
	});
});

describe('Note pitch Tutorial Step 2', () => {
	it('unlocks Next only when the selectable slider matches the reference an octave above', async () => {
		const notePitchTopic = getTopic(contentCatalog, 'note-pitch')!;
		render(Tutorial, { topic: notePitchTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-pitch-class-slider'
			)
		);
		const firstSlider = screen.getByTestId('pitch-class-slider');
		for (let index = 0; index < 12; index += 1) {
			await fireEvent.input(firstSlider, { target: { value: String(index) } });
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-octave-match'
			)
		);

		const next = screen.getByTestId<HTMLButtonElement>('tutorial-next');
		expect(next.disabled).toBe(true);
		expect(screen.getByTestId('octave-match-reference-note').getAttribute('data-note-id')).toBe(
			'C4'
		);
		await fireEvent.click(screen.getByTestId('octave-match-reference-play'));

		const target = screen.getByTestId('octave-match-target-slider');
		await fireEvent.input(target, { target: { value: '14' } });
		await waitFor(() =>
			expect(screen.getByTestId('octave-match-target-note').getAttribute('data-note-id')).toBe('D5')
		);
		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(true);

		await fireEvent.input(target, { target: { value: '12' } });
		await waitFor(() =>
			expect(screen.getByTestId('octave-match-target-note').getAttribute('data-note-id')).toBe('C5')
		);
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
	});
});

describe('Note pitch Tutorial Step 3', () => {
	it('unlocks Next only after playing five distinct notes across at least two octaves', async () => {
		const notePitchTopic = getTopic(contentCatalog, 'note-pitch')!;
		render(Tutorial, { topic: notePitchTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-pitch-class-slider'
			)
		);
		const firstSlider = screen.getByTestId('pitch-class-slider');
		for (let index = 0; index < 12; index += 1) {
			await fireEvent.input(firstSlider, { target: { value: String(index) } });
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-octave-match'
			)
		);
		await fireEvent.click(screen.getByTestId('octave-match-reference-play'));
		await fireEvent.input(screen.getByTestId('octave-match-target-slider'), {
			target: { value: '12' }
		});
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-keyboard-playground'
			)
		);

		const next = screen.getByTestId<HTMLButtonElement>('tutorial-next');
		expect(next.disabled).toBe(true);
		expect(screen.getByTestId('keyboard-playground').getAttribute('data-octaves')).toBe('2');
		expect(screen.getByTestId('keyboard-playground').getAttribute('data-show-note-names')).toBe(
			'false'
		);
		for (const noteId of ['C4', 'D4', 'E4', 'F4', 'G4']) {
			await fireEvent.click(screen.getByTestId(`keyboard-playground-key-${noteId}`));
		}
		expect(screen.getByTestId('keyboard-playground-key-C4').textContent).not.toContain('C');
		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('keyboard-playground-key-C5'));
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
	});
});

describe('Note pitch Tutorial Step 4', () => {
	it('unlocks Next only after selecting five distinct notes across two octaves on the piano-roll playground', async () => {
		const notePitchTopic = getTopic(contentCatalog, 'note-pitch')!;
		render(Tutorial, { topic: notePitchTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-pitch-class-slider'
			)
		);
		const firstSlider = screen.getByTestId('pitch-class-slider');
		for (let index = 0; index < 12; index += 1) {
			await fireEvent.input(firstSlider, { target: { value: String(index) } });
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-octave-match'
			)
		);
		await fireEvent.click(screen.getByTestId('octave-match-reference-play'));
		await fireEvent.input(screen.getByTestId('octave-match-target-slider'), {
			target: { value: '12' }
		});
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-keyboard-playground'
			)
		);
		for (const noteId of ['C4', 'D4', 'E4', 'F4', 'C5']) {
			await fireEvent.click(screen.getByTestId(`keyboard-playground-key-${noteId}`));
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-piano-roll-playground'
			)
		);

		const next = screen.getByTestId<HTMLButtonElement>('tutorial-next');
		expect(next.disabled).toBe(true);
		expect(screen.getByTestId('piano-roll-playground-roll').getAttribute('data-timeline')).toBe(
			'false'
		);
		expect(screen.getByTestId('piano-roll-playground').getAttribute('data-octaves')).toBe('2');
		for (const noteId of ['C4', 'D4', 'E4', 'F4', 'G4']) {
			await fireEvent.click(screen.getByTestId(`piano-roll-playground-cell-${noteId}`));
		}
		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('piano-roll-playground-cell-C5'));
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
	});
});

describe('Note pitch Tutorial Step 5', () => {
	it('unlocks Next after moving the staff whole note at least a fifth and completes the five-step Tutorial', async () => {
		const notePitchTopic = getTopic(contentCatalog, 'note-pitch')!;
		expect(notePitchTopic.activity.tutorial.steps).toHaveLength(5);
		render(Tutorial, { topic: notePitchTopic });
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-pitch-class-slider'
			)
		);
		const firstSlider = screen.getByTestId('pitch-class-slider');
		for (let index = 0; index < 12; index += 1) {
			await fireEvent.input(firstSlider, { target: { value: String(index) } });
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-octave-match'
			)
		);
		await fireEvent.click(screen.getByTestId('octave-match-reference-play'));
		await fireEvent.input(screen.getByTestId('octave-match-target-slider'), {
			target: { value: '12' }
		});
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-keyboard-playground'
			)
		);
		for (const noteId of ['C4', 'D4', 'E4', 'F4', 'C5']) {
			await fireEvent.click(screen.getByTestId(`keyboard-playground-key-${noteId}`));
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-piano-roll-playground'
			)
		);
		for (const noteId of ['C4', 'D4', 'E4', 'F4', 'C5']) {
			await fireEvent.click(screen.getByTestId(`piano-roll-playground-cell-${noteId}`));
		}
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() =>
			expect(screen.getByTestId('tutorial-current-step').getAttribute('data-step-id')).toBe(
				'note-pitch-movable-staff-note'
			)
		);

		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(true);
		const staff = screen.getByTestId('movable-staff-note-staff');
		expect(staff.getAttribute('data-clef')).toBe('none');
		expect(staff.getAttribute('data-mode')).toBe('rhythm');
		expect(staff.querySelectorAll('.vf-stave path')).toHaveLength(1);
		expect(screen.getByTestId('movable-staff-note').getAttribute('data-note-id')).toBe('C4');

		for (let step = 0; step < 6; step += 1) {
			await fireEvent.click(screen.getByTestId('movable-staff-note-up'));
		}
		expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(true);
		expect(screen.getByTestId('manipulation-instruction').textContent).toContain('fifth');

		await fireEvent.click(screen.getByTestId('movable-staff-note-up'));
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('tutorial-next').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('tutorial-next'));
		await waitFor(() => expect(screen.getByTestId('success-screen')).toBeTruthy());
	});
});
