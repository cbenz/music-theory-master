export type AnswerButtonTone = 'default' | 'selected' | 'correct' | 'incorrect';

/** Single source of answer feedback tone classes shared by AnswerButton and quiz surfaces. */
export const ANSWER_BUTTON_TONE_CLASSES: Record<AnswerButtonTone, string> = {
	default: 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70',
	selected: 'relative z-10 border-primary bg-accent text-accent-foreground',
	correct:
		'relative z-10 border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100',
	incorrect:
		'relative z-10 border-red-600 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-100'
};

/** Overlapping borders keep every grouped button's border intact, including colored tones. */
export const ANSWER_BUTTON_GROUP_CLASS =
	'flex flex-wrap [&>*:not(:first-child)]:-ms-px [&>*:not(:first-child)]:border-s';

export function answerButtonToneClass(tone: AnswerButtonTone): string {
	return ANSWER_BUTTON_TONE_CLASSES[tone];
}

export type AnswerButtonToneInput = {
	selected?: boolean;
	/** Verdict for the selected option: true correct, false incorrect, undefined undecided. */
	correct?: boolean;
	/** Highlight the expected answer after a wrong quiz attempt. */
	showCorrect?: boolean;
	expected?: boolean;
};

/**
 * Shared AnswerButton tone cascade: selection verdict first, then the revealed
 * correct answer after a wrong quiz attempt, then the selected or default state.
 */
export function resolveAnswerButtonTone({
	selected = false,
	correct,
	showCorrect = false,
	expected = false
}: AnswerButtonToneInput): AnswerButtonTone {
	if (selected) {
		if (correct === true) return 'correct';
		if (correct === false) return 'incorrect';
		return 'selected';
	}
	if (showCorrect && expected) return 'correct';
	return 'default';
}

export function answerFeedbackTextClass(correct: boolean): string {
	return correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300';
}
