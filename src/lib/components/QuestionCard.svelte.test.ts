import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import QuestionCard from './QuestionCard.svelte';
import type { Question, QuizQuestionState } from '#lib/domain/index.ts';
import {
	evaluateAnswer,
	generateQuestions,
	parseIntervalSelection,
	type GeneratorSpec
} from '#lib/domain/index.ts';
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

function stateFor(question: Question, answer: unknown): QuizQuestionState {
	const evaluation = evaluateAnswer(question, answer);
	return {
		questionId: question.id,
		answer,
		evaluation,
		hintUsed: false,
		attempts: evaluation.status === 'unanswered' ? 0 : 1,
		incorrectAttempts: evaluation.status === 'incorrect' ? 1 : 0
	};
}

function noteQuestion(overrides: Partial<Question> = {}): Question {
	return {
		id: 'q-note',
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name this note.' },
		expectedAnswer: { type: 'note', value: { name: 'F', accidental: 1 } },
		representations: ['keyboard'],
		parameters: {
			kind: 'note',
			allowAccidentals: true,
			allowNatural: true,
			accidentalDisplay: 'full'
		},
		hint: { text: 'The sharp sign raises the note.' },
		...overrides
	};
}

function chordQuestion(): Question {
	return {
		id: 'q-chord',
		topicId: 'chords',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'Identify this chord.' },
		expectedAnswer: { type: 'chord', value: { root: 'Bb', quality: 'major' } },
		representations: ['keyboard'],
		parameters: { kind: 'chord', allowAccidentals: true, allowNatural: true }
	};
}

function audioOnlyQuestion(): Question {
	return {
		id: 'q-audio',
		topicId: 'note-names',
		layer: 'cultural',
		perception: 'hear',
		production: 'name',
		format: 'identify',
		statement: { text: 'Name the notes you hear.' },
		expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
		representations: ['audio'],
		parameters: {
			kind: 'note',
			allowAccidentals: false,
			allowNatural: true,
			promptNotes: ['C4', 'E4']
		}
	};
}

function numberQuestion(): Question {
	return {
		id: 'q-number',
		topicId: 'intervals',
		layer: 'cultural',
		perception: 'read',
		production: 'name',
		format: 'identify',
		statement: { text: 'How many semitones?' },
		expectedAnswer: { type: 'number', value: 7 },
		representations: ['keyboard'],
		parameters: { kind: 'number', min: 0, max: 12 }
	};
}

function visualComparisonQuestion(surface: 'buttons' | 'keyboard' = 'buttons'): Question {
	const base: Question = {
		id: `q-visual-${surface}`,
		topicId: 'note-pitch',
		layer: 'cultural',
		perception: 'read',
		production: 'designate',
		format: 'discriminate',
		statement: { messageKey: 'notes_note_pitch_quiz_visual_higher_prompt' },
		expectedAnswer: { type: 'note-relation', value: 'higher' },
		representations: ['keyboard'],
		parameters: {
			kind: 'visual-comparison',
			referenceNoteId: 'C4',
			surface,
			showNoteNames: true
		}
	};
	if (surface === 'buttons') {
		return {
			...base,
			parameters: {
				...base.parameters,
				options: [
					{ id: 'C4', messageKey: 'content_opt_c4_aaa025b3' },
					{ id: 'A4', messageKey: 'content_opt_a4_de69a629' }
				]
			}
		};
	}
	return {
		...base,
		parameters: { ...base.parameters, octaves: [4, 5] }
	};
}

function constructionQuestion(): Question {
	return {
		id: 'q-construct',
		topicId: 'note-pitch',
		layer: 'cultural',
		perception: 'read',
		production: 'play',
		format: 'construct',
		statement: { messageKey: 'notes_note_pitch_quiz_construction_higher_prompt' },
		expectedAnswer: { type: 'note-relation', value: 'higher' },
		representations: ['piano-roll'],
		answerControl: 'note-builder',
		parameters: {
			kind: 'note-construction',
			referenceNoteId: 'C4',
			promptNotes: ['C4'],
			octaves: [3, 4]
		}
	};
}

function auditoryQuestion(expected: 'first' | 'second' | 'equal' = 'first'): Question {
	return {
		id: `q-auditory-${expected}`,
		topicId: 'note-pitch',
		layer: 'psychoacoustic',
		perception: 'hear',
		production: 'designate',
		format: 'discriminate',
		statement: { messageKey: 'notes_note_pitch_quiz_auditory_prompt' },
		expectedAnswer: { type: 'auditory-comparison', value: expected },
		representations: ['audio'],
		answerControl: 'choice-selector',
		parameters: {
			kind: 'auditory-comparison',
			firstNoteId: 'A4',
			secondNoteId: 'C4'
		}
	};
}

function generatedBuilderQuestion(kind: 'note' | 'interval' | 'chord'): Question {
	const generator: GeneratorSpec =
		kind === 'note'
			? {
					kind: 'note' as const,
					constraints: { letters: ['C'], accidentals: [0], octaves: [4] }
				}
			: kind === 'interval'
				? {
						kind: 'interval' as const,
						constraints: { roots: ['C4'], natures: ['major-third', 'perfect-fifth'] }
					}
				: {
						kind: 'chord' as const,
						constraints: { roots: ['C'], types: ['major'], inversions: [0] }
					};
	const [question] = generateQuestions(
		{
			id: `generated-${kind}-builder`,
			topicId: 'note-names',
			generator,
			format: 'construct',
			perception: 'read',
			production: 'play',
			difficulty: 'easy',
			representations: ['keyboard'],
			answerControls: [`${kind}-builder` as const]
		},
		{ seed: 3, count: 1 }
	);
	if (!question) throw new Error('expected generated builder question');
	return question;
}

describe('QuestionCard', () => {
	it('shows full accidental labels, keeps part scoring neutral and reports note answers', async () => {
		const question = noteQuestion();
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('accidental-note-flat').textContent).toBe('Flat');
		expect(screen.getByTestId('accidental-note-natural').textContent).toBe('Natural');
		expect(screen.getByTestId('accidental-note-sharp').textContent).toBe('Sharp');

		await fireEvent.click(screen.getByTestId('note-note-F'));
		expect(onAnswer).toHaveBeenLastCalledWith({ name: 'F' });

		await rerender({
			question,
			questionState: {
				...stateFor(question, { name: 'F', accidental: 0 }),
				hintUsed: true
			},
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('hint-penalty')).toBeTruthy();
		await fireEvent.click(screen.getByTestId('accidental-note-sharp'));
		expect(onAnswer).toHaveBeenLastCalledWith({ name: 'F', accidental: 1 });
	});

	it('uses symbol accidental labels and combines root and quality for chord answers', async () => {
		const question = chordQuestion();
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, { root: { name: 'B', accidental: 0 }, quality: 'minor' }),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('accidental-chord-root-flat').textContent).toBe('♭');
		expect(screen.getByTestId('accidental-chord-root-sharp').textContent).toBe('♯');
		await fireEvent.click(screen.getByTestId('chord-quality-major'));
		expect(onAnswer).toHaveBeenLastCalledWith({
			root: { name: 'B', accidental: 0 },
			quality: 'major'
		});
	});

	it('shows the readable type label and highlights the expected answer buttons after a wrong quiz attempt', () => {
		const question = {
			...noteQuestion(),
			typeLabel: {
				object: 'note' as const,
				perception: 'read' as const,
				production: 'name' as const,
				format: 'identify' as const
			}
		};
		render(QuestionCard, {
			question,
			questionState: stateFor(question, { name: 'G', accidental: 1 }),
			noteNaming: 'letters',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('question-type-label').textContent).toContain('Note');
		const feedback = screen.getByTestId('quiz-feedback');
		expect(feedback.getAttribute('data-correct')).toBe('false');
		expect(feedback.textContent).toContain('Not quite.');
		expect(feedback.textContent).not.toMatch(/try again/i);
		expect(screen.queryByTestId('quiz-feedback-expected')).toBeNull();
		expect(screen.getByTestId('note-note-F').className).toContain('border-emerald-600');
		expect(screen.getByTestId('note-note-G').className).toContain('border-red-600');
		expect(screen.getByTestId('accidental-note-sharp').className).toContain('border-emerald-600');
	});

	it('keeps the retry wording and expected answer in the tutorial mini-quiz', () => {
		const question = noteQuestion();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, { name: 'G', accidental: 1 }),
			noteNaming: 'letters',
			mode: 'mini-quiz',
			onAnswer: vi.fn()
		});

		expect(screen.getByTestId('quiz-feedback').textContent).toContain('try again');
		expect(screen.getByTestId('quiz-feedback-expected').textContent).toContain('F♯');
	});

	it('gates audio-only answers until playback completes and exposes per-note buttons plus replay-all', async () => {
		const question = audioOnlyQuestion();
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('prompt-audio-note-0')).toBeTruthy();
		expect(screen.getByTestId('prompt-audio-note-1')).toBeTruthy();
		expect(screen.getByTestId('prompt-audio-play')).toBeTruthy();
		expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(true);

		// Playing a single note alone does not unlock the answer.
		await fireEvent.click(screen.getByTestId('prompt-audio-note-0'));
		audio.completeLast();
		await Promise.resolve();
		expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(true);

		// Replay-all completes and unlocks the answer control.
		await fireEvent.click(screen.getByTestId('prompt-audio-play'));
		expect(audio.pendingPlaybacks.length).toBeGreaterThan(0);
		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('note-note-C').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('note-note-C'));
		expect(onAnswer).toHaveBeenCalledWith({ name: 'C', accidental: 0 });
	});

	it('uses the dedicated auditory comparison prompt and hides names until answered', async () => {
		const question: Question = {
			id: 'q-auditory-card',
			topicId: 'note-pitch',
			layer: 'cultural',
			perception: 'hear',
			production: 'designate',
			format: 'discriminate',
			statement: { messageKey: 'notes_note_pitch_quiz_auditory_prompt' },
			expectedAnswer: { type: 'auditory-comparison', value: 'first' },
			representations: ['audio'],
			parameters: {
				kind: 'auditory-comparison',
				firstNoteId: 'A4',
				secondNoteId: 'C4',
				options: [
					{ id: 'first', messageKey: 'quiz_answer_first' },
					{ id: 'second', messageKey: 'quiz_answer_second' },
					{ id: 'equal', messageKey: 'quiz_answer_equal' }
				]
			}
		};
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('auditory-comparison-prompt')).toBeTruthy();
		expect(screen.getByTestId('auditory-note-1').textContent).not.toContain('A4');
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();

		await rerender({
			question,
			questionState: stateFor(question, 'first'),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('auditory-note-1').textContent).toContain('A4');
		expect(screen.getByTestId('auditory-note-2').textContent).toContain('C4');
	});

	it('presents a shown note and higher options on note buttons, evaluating the choice', async () => {
		const question = visualComparisonQuestion('buttons');
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('visual-comparison-prompt')).toBeTruthy();
		expect(screen.getByTestId('visual-reference-note').textContent).toContain('C4');
		expect(screen.getByTestId('choice-C4')).toBeTruthy();
		expect(screen.getByTestId('choice-A4')).toBeTruthy();
		expect(screen.queryByTestId('synchronized-representations')).toBeNull();

		await fireEvent.click(screen.getByTestId('choice-A4'));
		expect(onAnswer).toHaveBeenLastCalledWith('A4');

		await rerender({
			question,
			questionState: stateFor(question, 'A4'),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
		expect(screen.getByTestId('choice-A4').className).toContain('border-emerald-600');

		await rerender({
			question,
			questionState: stateFor(question, 'C4'),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('false');
		expect(screen.getByTestId('choice-C4').className).toContain('border-red-600');
		expect(screen.getByTestId('choice-A4').className).toContain('border-emerald-600');
	});

	it('presents visual higher options on the piano keyboard and evaluates the selected key', async () => {
		const question = visualComparisonQuestion('keyboard');
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('visual-comparison-keyboard')).toBeTruthy();
		expect(screen.getByTestId('visual-reference-note').textContent).toContain('C4');
		expect(screen.getByTestId('visual-key-C4')).toBeTruthy();
		expect(screen.getByTestId('visual-key-A4')).toBeTruthy();

		await fireEvent.click(screen.getByTestId('visual-key-A4'));
		expect(onAnswer).toHaveBeenLastCalledWith('A4');

		await rerender({
			question,
			questionState: stateFor(question, 'A4'),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
		expect(screen.getByTestId('visual-comparison-keyboard').getAttribute('data-selectable')).toBe(
			'false'
		);
		onAnswer.mockClear();
		await fireEvent.click(screen.getByTestId('visual-key-B4'));
		expect(onAnswer).not.toHaveBeenCalled();
	});

	it('builds a higher note on the piano roll with NoteBuilder and validates the selection', async () => {
		const question = constructionQuestion();
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		expect(screen.getByTestId('note-construction-prompt')).toBeTruthy();
		expect(screen.getByTestId('visual-reference-note').textContent).toContain('C4');
		expect(screen.getByTestId('note-construction-builder-piano-roll')).toBeTruthy();
		expect(screen.queryByTestId('note-construction-builder-piano-roll-ruler')).toBeNull();
		expect(screen.getByTestId<HTMLButtonElement>('note-construction-validate').disabled).toBe(true);

		await fireEvent.click(screen.getByTestId('note-construction-builder-cell-D4'));
		expect(screen.getByTestId<HTMLButtonElement>('note-construction-validate').disabled).toBe(
			false
		);
		await fireEvent.click(screen.getByTestId('note-construction-validate'));
		expect(onAnswer).toHaveBeenLastCalledWith(['D4']);

		await rerender({
			question,
			questionState: stateFor(question, ['D4']),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
		expect(screen.getByTestId('note-construction-builder-cell-D4').hasAttribute('disabled')).toBe(
			true
		);

		await rerender({
			question,
			questionState: stateFor(question, ['C3']),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('false');
		await fireEvent.click(screen.getByTestId('note-construction-builder-cell-A4'));
		await fireEvent.click(screen.getByTestId('note-construction-validate'));
		expect(onAnswer).toHaveBeenLastCalledWith(['A4']);
	});

	it('evaluates an auditory comparison answer clicked through the QuestionCard prompt', async () => {
		const question = auditoryQuestion('first');
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId<HTMLButtonElement>('choice-first').disabled).toBe(true);
		await fireEvent.click(screen.getByTestId('auditory-play-both'));
		audio.completeLast();
		await waitFor(() =>
			expect(screen.getByTestId<HTMLButtonElement>('choice-first').disabled).toBe(false)
		);
		await fireEvent.click(screen.getByTestId('choice-first'));
		expect(onAnswer).toHaveBeenCalledWith('first');
	});

	it('does not unlock an auditory comparison answer when playback fails', async () => {
		audio.playPitchSequence = () => ({ played: false, completed: Promise.resolve(), stop() {} });
		const question = auditoryQuestion('first');
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});
		await fireEvent.click(screen.getByTestId('auditory-play-both'));
		await Promise.resolve();
		expect(screen.getByTestId<HTMLButtonElement>('choice-first').disabled).toBe(true);
		await fireEvent.click(screen.getByTestId('choice-first'));
		expect(onAnswer).not.toHaveBeenCalled();
	});

	it('dispatches generated interval identify questions on interval-selector before parameters.kind', async () => {
		const [question] = generateQuestions(
			{
				id: 'generated-interval-identify',
				topicId: 'intervals',
				generator: { kind: 'interval', constraints: { roots: ['C4'], numbers: [3, 5] } },
				format: 'identify',
				perception: 'hear',
				production: 'name',
				difficulty: 'easy',
				representations: ['keyboard'],
				answerControls: ['interval-selector']
			},
			{ seed: 2, count: 1 }
		);
		if (!question) throw new Error('expected interval question');
		expect(question.parameters?.kind).toBe('choice');
		const expected = parseIntervalSelection(question.expectedAnswer.value)!;
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('interval-selector-interval')).toBeTruthy();
		expect(screen.queryByTestId('choice-major-third')).toBeNull();
		await fireEvent.click(screen.getByTestId(`interval-number-${expected.number}`));
		expect(onAnswer).toHaveBeenLastCalledWith({ number: expected.number });
		await rerender({
			question,
			questionState: stateFor(question, { number: expected.number }),
			noteNaming: 'letters',
			onAnswer
		});
		await fireEvent.click(screen.getByTestId(`interval-quality-${expected.quality}`));
		expect(onAnswer).toHaveBeenLastCalledWith({
			number: expected.number,
			quality: expected.quality
		});
		await rerender({
			question,
			questionState: stateFor(question, { number: expected.number, quality: expected.quality }),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
	});

	it('renders generated discriminate interval questions as validated choice buttons', async () => {
		const [question] = generateQuestions(
			{
				id: 'generated-interval-discriminate',
				topicId: 'intervals',
				generator: { kind: 'interval', constraints: { roots: ['C4'], numbers: [2, 3, 4, 5] } },
				format: 'discriminate',
				perception: 'hear',
				production: 'designate',
				difficulty: 'easy',
				representations: ['keyboard'],
				answerControls: ['choice-selector'],
				discriminate: { candidateCount: 3, predicate: 'largest' }
			},
			{ seed: 2, count: 1 }
		);
		if (!question) throw new Error('expected interval discriminate question');
		const onAnswer = vi.fn();
		const { rerender } = render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});
		const expectedValue = String(question.expectedAnswer.value);
		await fireEvent.click(screen.getByTestId(`choice-${expectedValue}`));
		expect(onAnswer).toHaveBeenLastCalledWith(question.expectedAnswer.value);
		await rerender({
			question,
			questionState: stateFor(question, question.expectedAnswer.value),
			noteNaming: 'letters',
			onAnswer
		});
		expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
	});

	it.each(['note', 'interval', 'chord'] as const)(
		'wires the generated %s-builder control through NoteBuilder/IntervalBuilder/ChordBuilder',
		async (kind) => {
			const question = generatedBuilderQuestion(kind);
			const generated = question.generated?.object;
			const ids =
				generated?.kind === 'note'
					? [generated.note.id]
					: generated?.kind === 'interval'
						? [generated.root.id, generated.second.id]
						: generated?.kind === 'chord'
							? generated.chord.inversionNotes.map((note) => note.id)
							: [];
			const onAnswer = vi.fn();
			const { rerender } = render(QuestionCard, {
				question,
				questionState: stateFor(question, undefined),
				noteNaming: 'letters',
				onAnswer
			});
			expect(screen.getByTestId(`quiz-${kind}-builder-control`)).toBeTruthy();
			for (const id of ids) {
				await fireEvent.click(screen.getByTestId(`quiz-${kind}-builder-key-${id}`));
			}
			await fireEvent.click(screen.getByTestId('quiz-builder-validate'));
			expect(onAnswer).toHaveBeenLastCalledWith([...ids]);
			await rerender({
				question,
				questionState: stateFor(question, [...ids]),
				noteNaming: 'letters',
				onAnswer
			});
			expect(screen.getByTestId('quiz-feedback').getAttribute('data-correct')).toBe('true');
		}
	);

	it('keeps non-frank number validation inside the response card', async () => {
		const question = numberQuestion();
		const onAnswer = vi.fn();
		render(QuestionCard, {
			question,
			questionState: stateFor(question, undefined),
			noteNaming: 'letters',
			onAnswer
		});

		const responseCard = screen.getByTestId('response-card');
		expect(responseCard.querySelector('[data-testid="quiz-validate"]')).toBeTruthy();
		await fireEvent.input(screen.getByTestId('quiz-number-input'), { target: { value: '7' } });
		await fireEvent.click(screen.getByTestId('quiz-validate'));
		expect(onAnswer).toHaveBeenCalledWith(7);
	});
});
