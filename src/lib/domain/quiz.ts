import { isBuilderAnswerControl } from './answer-controls';
import { spelledNoteFromId } from './intervals';
import { evaluateBuilderQuestionAnswer } from './builders';
import {
	evaluateLongRhythmDictation,
	evaluateNoteDictation,
	evaluateTappedRhythmDictation,
	evaluateWrittenRhythmDictation
} from './dictation';
import {
	getNoteRelationTarget,
	isAuditoryComparisonAnswer,
	noteRelationSatisfied
} from './note-pitch';
import {
	getRequestedSelectorComponents,
	parseChordSelection,
	parseExpectedChordSelection,
	parseIntervalSelection,
	parseNoteSelection
} from './selector-answers';
import { createSeededRandom } from './random';
import { recordTopicAwardResults } from './awards';
import { deriveTopicCompletion } from './completion';
import { recordQuestionSrsResult, upsertMissedQuestionReview } from './review';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import type { UserData } from './types';
import {
	matchesQuestionDifficulty,
	getSection,
	getSectionDescendantTopics,
	getTopic,
	isVirtualRepresentationTopic,
	HINT_SCORE_PENALTY,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type QuestionDifficulty,
	type Topic
} from './catalog';

/** Maximum points a single Question can earn before any Hint penalty. */
export const QUESTION_POINTS = 100;

export type AnswerPart = {
	id: string;
	correct: boolean;
};

export type AnswerStatus = 'unanswered' | 'correct' | 'incorrect';

export type AnswerEvaluation = {
	status: AnswerStatus;
	correct: boolean | null;
	parts: AnswerPart[];
	/** Optional first-attempt partial credit as a fraction of QUESTION_POINTS. */
	partialScore?: number;
};

export type QuizQuestionState = {
	questionId: string;
	/** Latest selected answer (may be a retry after a wrong first attempt). */
	answer: unknown;
	/** Latest evaluation. */
	evaluation: AnswerEvaluation;
	/** Authoritative first completed attempt, when one exists. */
	firstAnswer?: unknown;
	firstEvaluation?: AnswerEvaluation;
	hintUsed: boolean;
	attempts: number;
	incorrectAttempts: number;
};

export type QuizDifficultyOption = QuestionDifficulty | 'all';

export type QuizSettings = {
	length: number;
	difficulty: QuizDifficultyOption;
};

export class QuizSessionDrawError extends Error {
	readonly code = 'insufficient-pool';
	readonly requested: number;
	readonly available: number;

	constructor(requested: number, available: number) {
		super(`Cannot draw ${requested} Questions: pool has only ${available} available`);
		this.name = 'QuizSessionDrawError';
		this.requested = requested;
		this.available = available;
	}
}

export type QuizSessionScope = 'topic' | 'mixed' | 'section' | 'collection' | 'custom';

export type QuizSession = {
	scope: QuizSessionScope;
	topicId: string;
	/** Section owning a Section quiz session. */
	sectionId?: string;
	activityId: string;
	/** Topics contributing Questions to a Mixed or Section quiz session. */
	topicIds?: string[];
	seed: number;
	questions: Question[];
	currentIndex: number;
	states: Record<string, QuizQuestionState>;
	completed: boolean;
	/** Settings used to draw the session. */
	settings?: QuizSettings;
	/** Stable id of the Custom quiz configuration, when this is a Custom quiz. */
	customQuizId?: string;
	/** Snapshot of the Custom quiz configuration, when this is a Custom quiz. */
	customConfig?: import('./custom-quiz').CustomQuizConfig;
};

export type QuizQuestionScore = {
	questionId: string;
	question: Question;
	correct: boolean;
	answered: boolean;
	hintUsed: boolean;
	score: number;
	maxScore: number;
	evaluation: AnswerEvaluation;
	selectedAnswer: unknown;
	latestAnswer: unknown;
	expectedAnswer: Question['expectedAnswer'];
};

export type QuizSessionScore = {
	score: number;
	maxScore: number;
	correct: number;
	total: number;
	answered: number;
};

export type QuizQuestionResult = {
	question: Question;
	correct: boolean;
	hintUsed?: boolean;
	hadIncorrectAttempt?: boolean;
	partialScore?: number;
};

export type QuizResultInput = {
	questionResults: QuizQuestionResult[];
	at?: string;
};

function unansweredEvaluation(): AnswerEvaluation {
	return { status: 'unanswered', correct: null, parts: [] };
}

function finishEvaluation(parts: AnswerPart[]): AnswerEvaluation {
	const correct = parts.every((part) => part.correct);
	return { status: correct ? 'correct' : 'incorrect', correct, parts };
}

function requestedComponents(
	question: Question,
	control: 'note-selector' | 'interval-selector' | 'chord-selector',
	available: string[]
): string[] {
	return getRequestedSelectorComponents(control, question.parameters) ?? available;
}

function evaluateChoice(question: Question, answer: unknown, partId: string): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	if (typeof answer !== 'string' && typeof answer !== 'number' && typeof answer !== 'boolean') {
		return unansweredEvaluation();
	}
	const correct = String(question.expectedAnswer.value) === String(answer);
	return finishEvaluation([{ id: partId, correct }]);
}

function evaluateNote(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	const expected = parseNoteSelection(question.expectedAnswer.value);
	if (!expected) {
		throw new Error(
			`Unsupported note expected answer: ${JSON.stringify(question.expectedAnswer.value)}`
		);
	}
	const parsed = parseNoteSelection(answer);
	if (!parsed) return unansweredEvaluation();
	const available = [
		...(expected.name !== undefined ? ['letter'] : []),
		...(expected.accidental !== undefined ? ['accidental'] : [])
	];
	const requested = requestedComponents(question, 'note-selector', available);
	if (
		(requested.includes('letter') && parsed.name === undefined) ||
		(requested.includes('accidental') && parsed.accidental === undefined)
	) {
		return unansweredEvaluation();
	}
	const parts: AnswerPart[] = [];
	if (requested.includes('letter')) {
		parts.push({ id: 'note-name', correct: parsed.name === expected.name });
	}
	if (requested.includes('accidental')) {
		parts.push({ id: 'accidental', correct: parsed.accidental === expected.accidental });
	}
	if (parts.length === 0) return unansweredEvaluation();
	return finishEvaluation(parts);
}

function evaluateChord(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	const expected = parseExpectedChordSelection(question.expectedAnswer.value);
	if (!expected) {
		throw new Error(
			`Unsupported chord expected answer: ${JSON.stringify(question.expectedAnswer.value)}`
		);
	}
	const parsed = parseChordSelection(answer);
	if (!parsed) return unansweredEvaluation();
	const available = [
		...(expected.root !== undefined ? ['root'] : []),
		...(expected.quality !== undefined ? ['quality'] : [])
	];
	const requested = requestedComponents(question, 'chord-selector', available);
	if (
		(requested.includes('root') &&
			(parsed.root?.name === undefined || parsed.root.accidental === undefined)) ||
		(requested.includes('quality') && parsed.quality === undefined)
	) {
		return unansweredEvaluation();
	}
	const parts: AnswerPart[] = [];
	if (requested.includes('root')) {
		parts.push({ id: 'root-note', correct: parsed.root?.name === expected.root?.name });
		parts.push({
			id: 'root-accidental',
			correct: parsed.root?.accidental === expected.root?.accidental
		});
	}
	if (requested.includes('quality')) {
		parts.push({ id: 'quality', correct: parsed.quality === expected.quality });
	}
	if (parts.length === 0) return unansweredEvaluation();
	return finishEvaluation(parts);
}

function evaluateIntervalSelector(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	const expected = parseIntervalSelection(question.expectedAnswer.value);
	if (!expected) return unansweredEvaluation();
	const parsed = parseIntervalSelection(answer);
	if (!parsed) return unansweredEvaluation();
	const available = [
		...(expected.number !== undefined ? ['number'] : []),
		...(expected.quality !== undefined ? ['quality'] : [])
	];
	const requested = requestedComponents(question, 'interval-selector', available);
	if (
		(requested.includes('number') && parsed.number === undefined) ||
		(requested.includes('quality') && parsed.quality === undefined)
	) {
		return unansweredEvaluation();
	}
	const parts: AnswerPart[] = [];
	if (requested.includes('number')) {
		parts.push({ id: 'interval-number', correct: parsed.number === expected.number });
	}
	if (requested.includes('quality')) {
		parts.push({ id: 'interval-quality', correct: parsed.quality === expected.quality });
	}
	if (parts.length === 0) return unansweredEvaluation();
	return finishEvaluation(parts);
}

function evaluateAuditoryComparison(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	if (typeof answer !== 'string') return unansweredEvaluation();
	const correct =
		isAuditoryComparisonAnswer(answer) && answer === String(question.expectedAnswer.value);
	return finishEvaluation([{ id: 'comparison', correct }]);
}

function evaluateNoteRelation(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	let noteId: string | undefined;
	if (typeof answer === 'string') {
		noteId = answer;
	} else if (Array.isArray(answer) && answer.length === 1 && typeof answer[0] === 'string') {
		noteId = answer[0];
	}
	if (!noteId) return unansweredEvaluation();
	const candidate = spelledNoteFromId(noteId);
	if (!candidate) return unansweredEvaluation();
	const target = getNoteRelationTarget(question);
	if (!target) return unansweredEvaluation();
	const correct = noteRelationSatisfied(target.reference, candidate, target.relation);
	return finishEvaluation([{ id: 'note-relation', correct }]);
}

function evaluateNumber(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	if (typeof answer !== 'number' || !Number.isFinite(answer)) return unansweredEvaluation();
	const expected = question.expectedAnswer.value;
	return finishEvaluation([{ id: 'value', correct: answer === Number(expected) }]);
}

function evaluateNoteSet(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null) return unansweredEvaluation();
	if (!Array.isArray(answer) || answer.length === 0) return unansweredEvaluation();
	const expected = Array.isArray(question.expectedAnswer.value)
		? question.expectedAnswer.value.map(String)
		: [String(question.expectedAnswer.value)];
	const actual = answer.map(String);
	const expectedSet = new Set(expected);
	const actualSet = new Set(actual);
	const sameSize = expectedSet.size === actualSet.size && actualSet.size === actual.length;
	const allPresent = sameSize && [...expectedSet].every((id) => actualSet.has(id));
	return finishEvaluation([{ id: 'notes', correct: allPresent }]);
}

/**
 * Evaluates one answer against a Question, independently per answer part.
 * A missing or partial answer stays neutral (`unanswered`) instead of being
 * marked incorrect before the learner made a complete choice.
 */
export function evaluateAnswer(question: Question, answer: unknown): AnswerEvaluation {
	if (
		question.answerControl === 'long-rhythm-dictation' ||
		question.expectedAnswer.type === 'long-rhythm-dictation'
	) {
		return evaluateLongRhythmDictation(question, answer);
	}
	if (
		question.answerControl === 'tapped-rhythm-dictation' ||
		question.expectedAnswer.type === 'tapped-rhythm-dictation'
	) {
		return evaluateTappedRhythmDictation(question, answer);
	}
	if (
		question.answerControl === 'written-rhythm-dictation' ||
		question.expectedAnswer.type === 'written-rhythm-dictation'
	) {
		return evaluateWrittenRhythmDictation(question, answer);
	}
	if (
		question.answerControl === 'note-dictation' ||
		question.expectedAnswer.type === 'note-dictation'
	) {
		return evaluateNoteDictation(question, answer);
	}
	if (question.answerControl && isBuilderAnswerControl(question.answerControl)) {
		const builderEvaluation = evaluateBuilderQuestionAnswer(question, answer);
		if (builderEvaluation) return builderEvaluation;
	}
	if (question.answerControl === 'interval-selector') {
		return evaluateIntervalSelector(question, answer);
	}
	switch (question.expectedAnswer.type) {
		case 'note':
			return evaluateNote(question, answer);
		case 'chord':
			return evaluateChord(question, answer);
		case 'number':
			return evaluateNumber(question, answer);
		case 'note-set':
			return evaluateNoteSet(question, answer);
		case 'interval':
			if (answer !== null && typeof answer === 'object' && !Array.isArray(answer)) {
				return evaluateIntervalSelector(question, answer);
			}
			return evaluateChoice(question, answer, 'interval');
		case 'auditory-comparison':
			return evaluateAuditoryComparison(question, answer);
		case 'note-relation':
			return evaluateNoteRelation(question, answer);
		case 'choice':
			if (
				answer !== null &&
				typeof answer === 'object' &&
				!Array.isArray(answer) &&
				typeof question.expectedAnswer.value === 'string'
			) {
				return evaluateIntervalSelector(question, answer);
			}
			return evaluateChoice(question, answer, 'choice');
		case 'pitch-comparison':
		default:
			return evaluateChoice(question, answer, 'choice');
	}
}

function shuffleQuestions(questions: Question[], seed: number): Question[] {
	const random = createSeededRandom(seed);
	const copy = questions.map((question) => question);
	for (let index = copy.length - 1; index > 0; index -= 1) {
		const swapIndex = Math.floor(random() * (index + 1));
		const current = copy[index];
		copy[index] = copy[swapIndex];
		copy[swapIndex] = current;
	}
	return copy;
}

function emptyState(questionId: string): QuizQuestionState {
	return {
		questionId,
		answer: undefined,
		evaluation: unansweredEvaluation(),
		firstAnswer: undefined,
		firstEvaluation: undefined,
		hintUsed: false,
		attempts: 0,
		incorrectAttempts: 0
	};
}

function firstEvaluationOf(state: QuizQuestionState | undefined): AnswerEvaluation | undefined {
	if (!state) return undefined;
	if (state.firstEvaluation) return state.firstEvaluation;
	// Fallback for sessions stored before first-attempt tracking existed.
	if (state.attempts > 0 && state.evaluation.status !== 'unanswered') return state.evaluation;
	return undefined;
}

export function createEmptyQuizStates(questions: Question[]): Record<string, QuizQuestionState> {
	const states: Record<string, QuizQuestionState> = {};
	for (const question of questions) {
		states[question.id] = emptyState(question.id);
	}
	return states;
}

export function uniqueQuestionsById(questions: readonly Question[]): Question[] {
	const seen = new Set<string>();
	const unique: Question[] = [];
	for (const question of questions) {
		if (seen.has(question.id)) continue;
		seen.add(question.id);
		unique.push(question);
	}
	return unique;
}

function matchesDifficulty(question: Question, difficulty: QuizDifficultyOption): boolean {
	return matchesQuestionDifficulty(question, difficulty);
}

/** Number of distinct Questions available for the requested difficulty. */
export function countAvailableQuestions(
	questions: readonly Question[],
	difficulty: QuizDifficultyOption = 'all'
): number {
	return uniqueQuestionsById(
		questions.filter((question) => matchesDifficulty(question, difficulty))
	).length;
}

/** Authored Quiz settings of an Activity, falling back to its full pool. */
export function getActivityQuizSettings(activity: MixedActivity): QuizSettings {
	return {
		length: activity.quizConfig?.length ?? countAvailableQuestions(activity.pool.questions),
		difficulty: activity.quizConfig?.difficulty ?? 'all'
	};
}

export type DrawQuizQuestionsOptions = {
	seed?: number;
	count?: number;
	difficulty?: QuizDifficultyOption;
	/** Keep the supplied order instead of shuffling (Mixed, Section and collection sessions). */
	ordered?: boolean;
};

export function drawQuizQuestions(
	questions: readonly Question[],
	options: DrawQuizQuestionsOptions = {}
): Question[] {
	const difficulty = options.difficulty ?? 'all';
	const pool = uniqueQuestionsById(
		questions.filter((question) => matchesDifficulty(question, difficulty))
	);
	const requested = options.count ?? pool.length;
	if (!Number.isInteger(requested) || requested < 0) {
		throw new Error('Quiz question count must be a non-negative integer');
	}
	if (requested > pool.length) {
		throw new QuizSessionDrawError(requested, pool.length);
	}
	const ordered = options.ordered === true ? pool : shuffleQuestions(pool, options.seed ?? 0);
	return ordered.slice(0, requested);
}

type BuildQuizSessionParams = {
	scope: QuizSessionScope;
	topicId: string;
	activityId: string;
	sectionId?: string;
	topicIds?: string[];
	seed: number;
	questions: Question[];
	settings?: QuizSettings;
	customQuizId?: string;
	customConfig?: QuizSession['customConfig'];
};

/** Single constructor for the persisted Quiz session shape across every scope. */
export function buildQuizSession(params: BuildQuizSessionParams): QuizSession {
	const questions = params.questions;
	return {
		scope: params.scope,
		topicId: params.topicId,
		...(params.sectionId !== undefined ? { sectionId: params.sectionId } : {}),
		activityId: params.activityId,
		...(params.topicIds !== undefined ? { topicIds: params.topicIds } : {}),
		seed: params.seed,
		questions,
		currentIndex: 0,
		states: createEmptyQuizStates(questions),
		completed: questions.length === 0,
		...(params.settings !== undefined ? { settings: params.settings } : {}),
		...(params.customQuizId !== undefined ? { customQuizId: params.customQuizId } : {}),
		...(params.customConfig !== undefined ? { customConfig: params.customConfig } : {})
	};
}

export function createQuizSession(
	activity: MixedActivity,
	options: {
		seed?: number;
		count?: number;
		difficulty?: QuizDifficultyOption;
		questions?: Question[];
	} = {}
): QuizSession {
	const seed = options.seed ?? 0;
	const difficulty = options.difficulty ?? 'all';
	let questions: Question[];
	if (options.questions) {
		const unique = uniqueQuestionsById(options.questions);
		questions = options.count === undefined ? unique : unique.slice(0, Math.max(0, options.count));
	} else {
		const count = options.count ?? getActivityQuizSettings(activity).length;
		questions = drawQuizQuestions(activity.pool.questions, {
			seed,
			count,
			difficulty
		});
	}
	return buildQuizSession({
		scope: 'topic',
		topicId: activity.topicId,
		activityId: activity.id,
		seed,
		questions,
		settings: { length: questions.length, difficulty }
	});
}

export function getCurrentQuestion(session: QuizSession): Question | undefined {
	if (session.completed) return undefined;
	return session.questions[session.currentIndex];
}

function resolveQuestionId(session: QuizSession, questionId?: string): string | undefined {
	if (questionId !== undefined) {
		return session.questions.some((question) => question.id === questionId)
			? questionId
			: undefined;
	}
	return session.questions[session.currentIndex]?.id;
}

export function getQuestionState(
	session: QuizSession,
	questionId?: string
): QuizQuestionState | undefined {
	const id = resolveQuestionId(session, questionId);
	return id ? session.states[id] : undefined;
}

export function submitQuizAnswer(
	session: QuizSession,
	answer: unknown,
	questionId?: string
): QuizSession {
	const id = resolveQuestionId(session, questionId);
	if (!id) throw new Error('Quiz session has no current question');
	const question = session.questions.find((candidate) => candidate.id === id);
	if (!question) throw new Error(`Unknown quiz question: ${id}`);
	const current = session.states[id] ?? emptyState(id);
	const firstEvaluation = firstEvaluationOf(current);
	if (firstEvaluation && firstEvaluation.correct === true) return session;
	const evaluation = evaluateAnswer(question, answer);
	if (evaluation.status === 'unanswered') {
		return {
			...session,
			states: {
				...session.states,
				[id]: { ...current, answer: clone(answer), evaluation }
			}
		};
	}
	const isFirstAttempt = firstEvaluation === undefined;
	const nextState: QuizQuestionState = {
		...current,
		answer: clone(answer),
		evaluation,
		...(isFirstAttempt
			? {
					firstAnswer: clone(answer),
					firstEvaluation: evaluation
				}
			: {}),
		attempts: current.attempts + 1,
		incorrectAttempts: current.incorrectAttempts + (evaluation.status === 'incorrect' ? 1 : 0)
	};
	return {
		...session,
		states: { ...session.states, [id]: nextState }
	};
}

export function useHint(session: QuizSession, questionId?: string): QuizSession {
	const id = resolveQuestionId(session, questionId);
	if (!id) return session;
	const current = session.states[id] ?? emptyState(id);
	if (current.hintUsed) return session;
	return {
		...session,
		states: { ...session.states, [id]: { ...current, hintUsed: true } }
	};
}

export function canAdvanceQuiz(session: QuizSession): boolean {
	const state = getQuestionState(session);
	return firstEvaluationOf(state) !== undefined;
}

export function goToNextQuestion(session: QuizSession): QuizSession {
	if (session.completed) return session;
	if (!canAdvanceQuiz(session)) {
		throw new Error('Current question must be answered before advancing');
	}
	if (session.currentIndex >= session.questions.length - 1) {
		return { ...session, completed: true };
	}
	return { ...session, currentIndex: session.currentIndex + 1 };
}

export function goToPreviousQuestion(session: QuizSession): QuizSession {
	if (session.currentIndex <= 0) return session;
	return { ...session, completed: false, currentIndex: session.currentIndex - 1 };
}

function scoreForAnswer(correct: boolean, hintUsed: boolean, partialScore?: number): number {
	let base: number;
	if (typeof partialScore === 'number' && Number.isFinite(partialScore)) {
		const fraction = Math.min(1, Math.max(0, partialScore));
		base = fraction * QUESTION_POINTS;
	} else {
		if (!correct) return 0;
		base = QUESTION_POINTS;
	}
	if (base <= 0) return 0;
	return base * (hintUsed ? (QUESTION_POINTS - HINT_SCORE_PENALTY) / QUESTION_POINTS : 1);
}

export function getQuestionScore(session: QuizSession, questionId?: string): number {
	const state = getQuestionState(session, questionId);
	if (!state) return 0;
	const evaluation = firstEvaluationOf(state);
	if (!evaluation) return 0;
	return scoreForAnswer(evaluation.correct === true, state.hintUsed, evaluation.partialScore);
}

/** Session score displayed on 10, based on the authoritative first attempts. */
export function getQuizSessionScore(session: QuizSession): QuizSessionScore {
	let rawScore = 0;
	let correct = 0;
	let answered = 0;
	for (const question of session.questions) {
		const state = session.states[question.id] ?? emptyState(question.id);
		const evaluation = firstEvaluationOf(state);
		const isCorrect = evaluation?.correct === true;
		if (isCorrect) correct += 1;
		if (evaluation !== undefined) answered += 1;
		rawScore += scoreForAnswer(isCorrect, state.hintUsed, evaluation?.partialScore);
	}
	const rawMaxScore = session.questions.length * QUESTION_POINTS;
	const scoreOn10 = rawMaxScore > 0 ? Math.round((rawScore / rawMaxScore) * 100) / 10 : 0;
	return {
		score: scoreOn10,
		maxScore: 10,
		correct,
		total: session.questions.length,
		answered
	};
}

export function getQuizSessionResults(session: QuizSession): QuizQuestionScore[] {
	return session.questions.map((question) => {
		const state = session.states[question.id] ?? emptyState(question.id);
		const firstEvaluation = firstEvaluationOf(state) ?? state.evaluation;
		const correct = firstEvaluation.correct === true;
		return {
			questionId: question.id,
			question,
			correct,
			answered: firstEvaluationOf(state) !== undefined,
			hintUsed: state.hintUsed,
			score: scoreForAnswer(correct, state.hintUsed, firstEvaluation.partialScore),
			maxScore: QUESTION_POINTS,
			evaluation: firstEvaluation,
			selectedAnswer: state.firstAnswer ?? state.answer,
			latestAnswer: state.answer,
			expectedAnswer: question.expectedAnswer
		};
	});
}

export type QuizSessionResultInput = QuizResultInput;

export function toQuizResultInput(session: QuizSession): QuizResultInput {
	return {
		questionResults: session.questions.map((question) => {
			const state = session.states[question.id] ?? emptyState(question.id);
			const firstEvaluation = firstEvaluationOf(state);
			return {
				question,
				correct: firstEvaluation?.correct === true,
				hintUsed: state.hintUsed,
				hadIncorrectAttempt: state.incorrectAttempts > 0 || firstEvaluation?.correct === false,
				...(firstEvaluation?.partialScore !== undefined
					? { partialScore: firstEvaluation.partialScore }
					: {})
			};
		})
	};
}

export type QuestionSrsStatus = 'due' | 'fragile' | 'new' | 'scheduled';

/** Classifies a Question against the shared SRS state for practice ordering. */
export function getQuestionSrsStatus(
	data: UserData,
	questionId: string,
	now: string
): QuestionSrsStatus {
	const srs = data.questionSrs[questionId];
	if (!srs) return 'new';
	const nowTime = Date.parse(now);
	const dueTime = Date.parse(srs.dueAt);
	if (!Number.isNaN(nowTime) && !Number.isNaN(dueTime) && dueTime <= nowTime) return 'due';
	if (srs.lastResult === 'fail' || srs.intervalIndex <= 0) return 'fragile';
	return 'scheduled';
}

const SRS_STATUS_RANK: Record<QuestionSrsStatus, number> = {
	due: 0,
	fragile: 1,
	new: 2,
	scheduled: 3
};

/**
 * Orders Questions for practice: due first (oldest due first), then fragile
 * (failed or still at the first interval), then new, then healthy scheduled
 * Questions by lowest interval. The input order breaks ties.
 */
export function orderQuestionsBySrs(
	questions: Question[],
	data: UserData,
	now: string
): Question[] {
	const ranked = questions.map((question, index) => {
		const srs = data.questionSrs[question.id];
		const status = getQuestionSrsStatus(data, question.id, now);
		const dueTime = srs ? Date.parse(srs.dueAt) : Number.NaN;
		return { question, index, status, srs, dueTime };
	});
	ranked.sort((left, right) => {
		const rank =
			SRS_STATUS_RANK[left.status] - SRS_STATUS_RANK[right.status] ||
			(left.status === 'due' ? left.dueTime - right.dueTime : 0) ||
			(left.srs?.intervalIndex ?? -1) - (right.srs?.intervalIndex ?? -1) ||
			(left.status === 'scheduled' ? left.dueTime - right.dueTime : 0) ||
			left.index - right.index;
		return Number.isNaN(rank) ? left.index - right.index : rank;
	});
	return ranked.map((entry) => entry.question);
}

/** Topics whose Tutorial is done and which contribute Questions to the Mixed quiz. */
export function getMixedQuizTopics(catalog: ContentCatalog, data: UserData): Topic[] {
	return catalog.topics.filter(
		(topic) =>
			deriveTopicCompletion(data, topic.id).tutorialDone &&
			!isVirtualRepresentationTopic(catalog, topic)
	);
}

/** All Questions of done-Tutorial Topics, ordered by shared spaced repetition. */
export function getMixedQuizQuestions(
	catalog: ContentCatalog,
	data: UserData,
	now: string = new Date().toISOString()
): Question[] {
	const questions = uniqueQuestionsById(
		getMixedQuizTopics(catalog, data).flatMap((topic) => topic.activity.pool.questions)
	);
	return orderQuestionsBySrs(questions, data, now);
}

export function isMixedQuizAvailable(
	catalog: ContentCatalog,
	data: UserData,
	now: string = new Date().toISOString()
): boolean {
	return getMixedQuizQuestions(catalog, data, now).length > 0;
}

export const MIXED_QUIZ_DEFAULT_COUNT = 10;

/** Creates a Mixed quiz session over all done-Tutorial Topics, ordered by SRS. */
export function createMixedQuizSession(
	catalog: ContentCatalog,
	data: UserData,
	options: {
		seed?: number;
		count?: number;
		difficulty?: QuizDifficultyOption;
		now?: string;
	} = {}
): QuizSession {
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const difficulty = options.difficulty ?? 'all';
	const ordered = getMixedQuizQuestions(catalog, data, now);
	const questions = drawQuizQuestions(ordered, {
		count: options.count ?? countAvailableQuestions(ordered, difficulty),
		difficulty,
		ordered: true
	});
	return buildQuizSession({
		scope: 'mixed',
		topicId: '',
		activityId: 'mixed-quiz',
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed,
		questions,
		settings: { length: questions.length, difficulty }
	});
}

/** Default number of Questions sampled into a Section quiz session. */
export const SECTION_QUIZ_DEFAULT_COUNT = 10;

/**
 * Question pool of a Section quiz: the union of the Question pools of all
 * descendant Topics. Another Section quiz never contributes Questions.
 */
export function getSectionQuizQuestions(catalog: ContentCatalog, sectionId: string): Question[] {
	return uniqueQuestionsById(
		getSectionDescendantTopics(catalog, sectionId).flatMap((topic) => topic.activity.pool.questions)
	);
}

export function isSectionQuizAvailable(catalog: ContentCatalog, sectionId: string): boolean {
	return getSectionQuizQuestions(catalog, sectionId).length > 0;
}

/** Creates a Section quiz session sampled from descendant Topic pools, ordered by SRS. */
export function createSectionQuizSession(
	catalog: ContentCatalog,
	sectionId: string,
	data: UserData,
	options: {
		seed?: number;
		count?: number;
		difficulty?: QuizDifficultyOption;
		now?: string;
	} = {}
): QuizSession {
	const section = getSection(catalog, sectionId);
	if (!section) {
		throw new Error(`Unknown section: ${sectionId}`);
	}
	if (!section.quiz) {
		throw new Error(`Section ${sectionId} has no Section quiz`);
	}
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const difficulty = options.difficulty ?? 'all';
	const ordered = orderQuestionsBySrs(getSectionQuizQuestions(catalog, sectionId), data, now);
	const available = countAvailableQuestions(ordered, difficulty);
	const count = options.count ?? Math.min(SECTION_QUIZ_DEFAULT_COUNT, available);
	const questions = drawQuizQuestions(ordered, { count, difficulty, ordered: true });
	return buildQuizSession({
		scope: 'section',
		topicId: '',
		sectionId,
		activityId: section.quiz.id,
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed,
		questions,
		settings: { length: questions.length, difficulty }
	});
}

/**
 * Creates a fixed per-Topic Quiz session with its authored length and
 * difficulty. Edited settings belong to a Custom quiz
 * (`createTopicCustomQuizSession`) and never alter the fixed Topic Quiz.
 */
export function createTopicQuizSession(
	topic: Topic,
	data: UserData,
	options: {
		seed?: number;
		now?: string;
	} = {}
): QuizSession {
	const now = options.now ?? new Date().toISOString();
	const authored = getActivityQuizSettings(topic.activity);
	const count = authored.length;
	const difficulty = authored.difficulty;
	const seed = options.seed ?? 0;
	const ordered = orderQuestionsBySrs(topic.activity.pool.questions, data, now);
	const questions = drawQuizQuestions(ordered, {
		seed,
		count,
		difficulty,
		ordered: true
	});
	return buildQuizSession({
		scope: 'topic',
		topicId: topic.activity.topicId,
		activityId: topic.activity.id,
		seed,
		questions,
		settings: { length: questions.length, difficulty }
	});
}

export function applyQuestionResults(
	data: UserData,
	results: QuizQuestionResult[],
	at: string
): UserData {
	let next = data;
	for (const item of results) {
		if (!item.correct || item.hadIncorrectAttempt) {
			next = upsertMissedQuestionReview(next, item.question, at);
		} else if (item.correct) {
			next = recordQuestionSrsResult(next, item.question.id, 'pass', at);
		}
	}
	return next;
}

export function recordQuizResult(
	catalog: ContentCatalog,
	data: UserData,
	topicId: string,
	result: QuizResultInput
): UserData {
	if (!getTopic(catalog, topicId)) {
		throw new Error(`Unknown topic: ${topicId}`);
	}
	if (!Array.isArray(result.questionResults) || result.questionResults.length === 0) {
		throw new Error('Cannot record a quiz session without answered questions');
	}
	const at = result.at ?? new Date().toISOString();
	const next = clone(data);
	const existing = next.topicProgress[topicId];
	const tutorial = existing?.tutorial ? clone(existing.tutorial) : emptyTutorialState();
	const quiz = existing?.quiz ? clone(existing.quiz) : emptyQuizState();

	const totalQuestions = result.questionResults.length;
	const correctCount = result.questionResults.filter((item) => item.correct).length;
	const score = result.questionResults.reduce(
		(sum, item) => sum + scoreForAnswer(item.correct, item.hintUsed === true, item.partialScore),
		0
	);
	const maxScore = totalQuestions * QUESTION_POINTS;
	const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

	quiz.status = 'done';
	quiz.attempts += totalQuestions;
	quiz.successes += correctCount;
	quiz.lastPracticedAt = at;
	quiz.recentSessions = [...quiz.recentSessions, { at, score, total: maxScore }].slice(-10);
	quiz.bestScore = Math.max(quiz.bestScore ?? 0, percentage);
	quiz.completedAtLeastOnce = true;

	next.topicProgress = {
		...next.topicProgress,
		[topicId]: {
			...(existing ?? { topicId }),
			topicId,
			...(existing?.status !== undefined ? { status: existing.status } : {}),
			tutorial,
			quiz
		}
	};

	const withSrs = applyQuestionResults(next, result.questionResults, at);
	return recordTopicAwardResults(
		withSrs,
		topicId,
		result.questionResults.map((item) => item.correct)
	);
}

function recordCustomScopeSession(data: UserData, session: QuizSession, now?: string): UserData {
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	const at = now ?? new Date().toISOString();
	const result = toQuizResultInput(session);
	let next = applyQuestionResults(clone(data), result.questionResults, at);
	const id = session.customQuizId ?? '';
	if (id && next.favorites.customQuizzes.some((quiz) => quiz.id === id)) {
		const score = getQuizSessionScore(session).score;
		next = {
			...next,
			favorites: {
				...next.favorites,
				customQuizzes: next.favorites.customQuizzes.map((quiz) =>
					quiz.id === id
						? {
								...quiz,
								stats: {
									attempts: quiz.stats.attempts + 1,
									bestScore: Math.max(quiz.stats.bestScore ?? 0, score),
									lastSessionAt: at
								}
							}
						: quiz
				)
			}
		};
	}
	return next;
}

export function recordQuizSession(
	catalog: ContentCatalog,
	data: UserData,
	session: QuizSession,
	now?: string
): UserData {
	if (session.scope === 'mixed') {
		return recordMixedQuizSession(data, session, now);
	}
	if (session.scope === 'section') {
		return recordSectionQuizSession(catalog, data, session, now);
	}
	if (session.scope === 'custom') {
		return recordCustomScopeSession(data, session, now);
	}
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	const result = toQuizResultInput(session);
	return recordQuizResult(catalog, data, session.topicId, {
		questionResults: result.questionResults,
		...(now !== undefined ? { at: now } : {})
	});
}

/**
 * Records a Section quiz session: updates the shared per-Question SRS state,
 * Review item snapshots and the Section quiz progress record, while leaving
 * per-Topic quiz stats untouched.
 */
export function recordSectionQuizSession(
	catalog: ContentCatalog,
	data: UserData,
	session: QuizSession,
	now?: string
): UserData {
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	if (session.scope !== 'section') {
		throw new Error('Cannot record a non-Section session as a Section quiz');
	}
	const section = session.sectionId ? getSection(catalog, session.sectionId) : undefined;
	if (!section?.quiz || section.quiz.id !== session.activityId) {
		throw new Error(`Unknown Section quiz: ${session.activityId}`);
	}
	const at = now ?? new Date().toISOString();
	const next = clone(data);
	const result = toQuizResultInput(session);
	const totalQuestions = result.questionResults.length;
	const correctCount = result.questionResults.filter((item) => item.correct).length;
	const score = result.questionResults.reduce(
		(sum, item) => sum + scoreForAnswer(item.correct, item.hintUsed === true, item.partialScore),
		0
	);
	const maxScore = totalQuestions * QUESTION_POINTS;
	const existing = next.sectionQuizProgress[session.activityId];
	const recentSessions = [
		...(existing?.recentSessions ?? []),
		{ at, score, total: maxScore }
	].slice(-10);
	const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
	next.sectionQuizProgress = {
		...next.sectionQuizProgress,
		[session.activityId]: {
			status: 'done',
			attempts: (existing?.attempts ?? 0) + totalQuestions,
			successes: (existing?.successes ?? 0) + correctCount,
			lastPracticedAt: at,
			recentSessions,
			bestScore: Math.max(existing?.bestScore ?? 0, percentage),
			completedAtLeastOnce: true
		}
	};
	return applyQuestionResults(next, result.questionResults, at);
}

/**
 * Records a Mixed quiz session: updates the shared per-Question SRS state and
 * Review item snapshots, while leaving per-Topic quiz stats and session history
 * untouched because the Mixed quiz is distinct from per-Topic and Section quizzes.
 */
export function recordMixedQuizSession(
	data: UserData,
	session: QuizSession,
	now?: string
): UserData {
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	if (session.scope !== 'mixed') {
		throw new Error('Cannot record a per-Topic session as a Mixed quiz');
	}
	const at = now ?? new Date().toISOString();
	const next = clone(data);
	const result = toQuizResultInput(session);
	return applyQuestionResults(next, result.questionResults, at);
}

/** Returns the active Quiz session persisted in UserData, if any. */
export function getActiveQuizSession(data: UserData): QuizSession | null {
	return data.activeQuizSession ? clone(data.activeQuizSession) : null;
}

export function setActiveQuizSession(data: UserData, session: QuizSession): UserData {
	const next = clone(data);
	next.activeQuizSession = clone(session);
	return next;
}

export function clearActiveQuizSession(data: UserData): UserData {
	const next = clone(data);
	next.activeQuizSession = null;
	return next;
}
