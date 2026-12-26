import { isChordType, type ChordType } from './chords';
import { isNoteName, type NoteName } from './notes';
import { createSeededRandom } from './random';
import { deriveTopicCompletion } from './completion';
import { recordQuestionSrsResult, upsertMissedQuestionReview } from './review';
import { clone, emptyQuizState, emptyTutorialState } from './shared';
import type { UserData } from './types';
import {
	getSection,
	getSectionDescendantTopics,
	getTopic,
	isVirtualRepresentationTopic,
	HINT_SCORE_PENALTY,
	type MixedActivity,
	type ContentCatalog,
	type Question,
	type Topic
} from './catalog';

/** Maximum points a single Question can earn before any Hint penalty. */
export const _QUESTION_POINTS = 100;

type NormalizedNote = { name: NoteName; accidental: number };
type PartialNote = { name: NoteName; accidental?: number };

export type AnswerPart = {
	id: string;
	correct: boolean;
};

export type AnswerStatus = 'unanswered' | 'correct' | 'incorrect';

export type AnswerEvaluation = {
	status: AnswerStatus;
	correct: boolean | null;
	parts: AnswerPart[];
};

export type QuizQuestionState = {
	questionId: string;
	answer: unknown;
	evaluation: AnswerEvaluation;
	hintUsed: boolean;
	attempts: number;
	incorrectAttempts: number;
};

export type QuizSessionScope = 'topic' | 'mixed' | 'section' | 'collection';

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

function normalizeAccidental(value: unknown): number | null {
	if (typeof value === 'number') {
		return Number.isInteger(value) ? value : null;
	}
	if (value === undefined || value === null || value === '') return 0;
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	if (trimmed === 'natural' || trimmed === '♮') return 0;
	if (trimmed === 'flat' || trimmed === 'b' || trimmed === '♭') return -1;
	if (trimmed === 'sharp' || trimmed === '#' || trimmed === '♯') return 1;
	const match = /^(#+|b+)$/.exec(trimmed);
	if (!match) return null;
	return trimmed.startsWith('#') ? trimmed.length : -trimmed.length;
}

function parseNoteValue(value: unknown): NormalizedNote | undefined {
	if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
		const record = value as Record<string, unknown>;
		const name = record.name;
		if (typeof name !== 'string' || !isNoteName(name)) return undefined;
		if (record.accidental === undefined || record.accidental === null) return undefined;
		const accidental = normalizeAccidental(record.accidental);
		if (accidental === null) return undefined;
		return { name, accidental };
	}
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	const match = /^([A-G])(#*|b*|♯*|♭*)?$/.exec(trimmed);
	if (!match) return undefined;
	const name = match[1];
	if (!isNoteName(name)) return undefined;
	const suffix = match[2] ?? '';
	const accidental = normalizeAccidental(suffix === '' ? 0 : suffix);
	if (accidental === null) return undefined;
	return { name, accidental };
}

function parseAnswerNote(value: unknown): PartialNote | undefined {
	if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
		const record = value as Record<string, unknown>;
		const name = record.name;
		if (typeof name !== 'string' || !isNoteName(name)) return undefined;
		if (record.accidental === undefined || record.accidental === null) {
			return { name };
		}
		const accidental = normalizeAccidental(record.accidental);
		if (accidental === null) return undefined;
		return { name, accidental };
	}
	return parseNoteValue(value);
}

function parseExpectedChord(value: unknown): { root: NormalizedNote; quality: ChordType } {
	if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
		const record = value as Record<string, unknown>;
		const root = parseNoteValue(record.root);
		const quality = record.quality;
		if (root && typeof quality === 'string' && isChordType(quality)) {
			return { root, quality };
		}
	}
	throw new Error(`Unsupported chord expected answer: ${JSON.stringify(value)}`);
}

function parseExpectedNote(value: unknown): NormalizedNote {
	const note = typeof value === 'string' ? parseNoteValue(value) : parseNoteValue(value);
	if (!note) {
		throw new Error(`Unsupported note expected answer: ${JSON.stringify(value)}`);
	}
	return note;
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
	const expected = parseExpectedNote(question.expectedAnswer.value);
	const parsed = parseAnswerNote(answer);
	if (!parsed || parsed.accidental === undefined) return unansweredEvaluation();
	return finishEvaluation([
		{ id: 'note-name', correct: parsed.name === expected.name },
		{ id: 'accidental', correct: parsed.accidental === expected.accidental }
	]);
}

function evaluateChord(question: Question, answer: unknown): AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	const expected = parseExpectedChord(question.expectedAnswer.value);
	if (typeof answer !== 'object' || answer === null || Array.isArray(answer)) {
		return unansweredEvaluation();
	}
	const record = answer as Record<string, unknown>;
	const root = parseAnswerNote(record.root);
	const quality = record.quality;
	if (!root || root.accidental === undefined) return unansweredEvaluation();
	if (typeof quality !== 'string' || quality.length === 0) return unansweredEvaluation();
	return finishEvaluation([
		{ id: 'root-note', correct: root.name === expected.root.name },
		{ id: 'root-accidental', correct: root.accidental === expected.root.accidental },
		{ id: 'quality', correct: quality === expected.quality }
	]);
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
			return evaluateChoice(question, answer, 'interval');
		case 'choice':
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
		hintUsed: false,
		attempts: 0,
		incorrectAttempts: 0
	};
}

export function createEmptyQuizStates(questions: Question[]): Record<string, QuizQuestionState> {
	const states: Record<string, QuizQuestionState> = {};
	for (const question of questions) {
		states[question.id] = emptyState(question.id);
	}
	return states;
}

export function createQuizSession(
	activity: MixedActivity,
	options: { seed?: number; count?: number; questions?: Question[] } = {}
): QuizSession {
	const seed = options.seed ?? 0;
	const source = options.questions ?? activity.pool.questions;
	const shuffled = options.questions
		? source.map((question) => question)
		: shuffleQuestions(source, seed);
	const questions =
		options.count === undefined ? shuffled : shuffled.slice(0, Math.max(0, options.count));
	const states = createEmptyQuizStates(questions);
	return {
		scope: 'topic',
		topicId: activity.topicId,
		activityId: activity.id,
		seed,
		questions,
		currentIndex: 0,
		states,
		completed: questions.length === 0
	};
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
	if (current.evaluation.correct === true) return session;
	const evaluation = evaluateAnswer(question, answer);
	const nextState: QuizQuestionState = {
		...current,
		answer: clone(answer),
		evaluation,
		attempts: current.attempts + (evaluation.status === 'unanswered' ? 0 : 1),
		incorrectAttempts: current.incorrectAttempts + (evaluation.status === 'incorrect' ? 1 : 0)
	};
	return {
		...session,
		completed: session.completed && evaluation.correct === true,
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
	return state?.evaluation.correct === true;
}

export function goToNextQuestion(session: QuizSession): QuizSession {
	if (session.completed) return session;
	if (!canAdvanceQuiz(session)) {
		throw new Error('Current question must be answered correctly before advancing');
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

function scoreForAnswer(correct: boolean, hintUsed: boolean): number {
	if (!correct) return 0;
	return _QUESTION_POINTS - (hintUsed ? HINT_SCORE_PENALTY : 0);
}

export function getQuestionScore(session: QuizSession, questionId?: string): number {
	const state = getQuestionState(session, questionId);
	if (!state) return 0;
	return scoreForAnswer(state.evaluation.correct === true, state.hintUsed);
}

export function getQuizSessionScore(session: QuizSession): QuizSessionScore {
	let score = 0;
	let correct = 0;
	let answered = 0;
	for (const question of session.questions) {
		const state = session.states[question.id] ?? emptyState(question.id);
		const isCorrect = state.evaluation.correct === true;
		if (isCorrect) correct += 1;
		if (state.attempts > 0) answered += 1;
		score += scoreForAnswer(isCorrect, state.hintUsed);
	}
	return {
		score,
		maxScore: session.questions.length * _QUESTION_POINTS,
		correct,
		total: session.questions.length,
		answered
	};
}

export function getQuizSessionResults(session: QuizSession): QuizQuestionScore[] {
	return session.questions.map((question) => {
		const state = session.states[question.id] ?? emptyState(question.id);
		const correct = state.evaluation.correct === true;
		return {
			questionId: question.id,
			question,
			correct,
			answered: state.attempts > 0,
			hintUsed: state.hintUsed,
			score: scoreForAnswer(correct, state.hintUsed),
			maxScore: _QUESTION_POINTS,
			evaluation: state.evaluation
		};
	});
}

export type QuizSessionResultInput = QuizResultInput;

export function toQuizResultInput(session: QuizSession): QuizResultInput {
	return {
		questionResults: session.questions.map((question) => {
			const state = session.states[question.id] ?? emptyState(question.id);
			return {
				question,
				correct: state.evaluation.correct === true,
				hintUsed: state.hintUsed,
				hadIncorrectAttempt: state.incorrectAttempts > 0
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
	const seen = new Set<string>();
	const questions: Question[] = [];
	for (const topic of getMixedQuizTopics(catalog, data)) {
		for (const question of topic.activity.pool.questions) {
			if (seen.has(question.id)) continue;
			seen.add(question.id);
			questions.push(question);
		}
	}
	return orderQuestionsBySrs(questions, data, now);
}

export function isMixedQuizAvailable(
	catalog: ContentCatalog,
	data: UserData,
	now: string = new Date().toISOString()
): boolean {
	return getMixedQuizQuestions(catalog, data, now).length > 0;
}

export const _MIXED_QUIZ_DEFAULT_COUNT = 10;

/** Creates a Mixed quiz session over all done-Tutorial Topics, ordered by SRS. */
export function createMixedQuizSession(
	catalog: ContentCatalog,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
): QuizSession {
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const ordered = getMixedQuizQuestions(catalog, data, now);
	const questions =
		options.count === undefined ? ordered : ordered.slice(0, Math.max(0, options.count));
	const states = createEmptyQuizStates(questions);
	return {
		scope: 'mixed',
		topicId: '',
		activityId: 'mixed-quiz',
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed,
		questions,
		currentIndex: 0,
		states,
		completed: questions.length === 0
	};
}

/** Default number of Questions sampled into a Section quiz session. */
export const _SECTION_QUIZ_DEFAULT_COUNT = 10;

/**
 * Question pool of a Section quiz: the union of the Question pools of all
 * descendant Topics. Another Section quiz never contributes Questions.
 */
export function getSectionQuizQuestions(catalog: ContentCatalog, sectionId: string): Question[] {
	const seen = new Set<string>();
	const questions: Question[] = [];
	for (const topic of getSectionDescendantTopics(catalog, sectionId)) {
		for (const question of topic.activity.pool.questions) {
			if (seen.has(question.id)) continue;
			seen.add(question.id);
			questions.push(question);
		}
	}
	return questions;
}

export function isSectionQuizAvailable(catalog: ContentCatalog, sectionId: string): boolean {
	return getSectionQuizQuestions(catalog, sectionId).length > 0;
}

/** Creates a Section quiz session sampled from descendant Topic pools, ordered by SRS. */
export function createSectionQuizSession(
	catalog: ContentCatalog,
	sectionId: string,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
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
	const ordered = orderQuestionsBySrs(getSectionQuizQuestions(catalog, sectionId), data, now);
	const count = options.count ?? _SECTION_QUIZ_DEFAULT_COUNT;
	const questions = ordered.slice(0, Math.max(0, count));
	const states = createEmptyQuizStates(questions);
	return {
		scope: 'section',
		topicId: '',
		sectionId,
		activityId: section.quiz.id,
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed,
		questions,
		currentIndex: 0,
		states,
		completed: questions.length === 0
	};
}

/** Creates a per-Topic Quiz session, drawing due and fragile Questions first. */
export function createTopicQuizSession(
	topic: Topic,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
): QuizSession {
	const now = options.now ?? new Date().toISOString();
	const ordered = orderQuestionsBySrs(topic.activity.pool.questions, data, now);
	const requested =
		options.count === undefined ? ordered : ordered.slice(0, Math.max(0, options.count));
	const session = createQuizSession(topic.activity, {
		seed: options.seed ?? 0,
		questions: requested
	});
	return session;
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
		(sum, item) => sum + scoreForAnswer(item.correct, item.hintUsed === true),
		0
	);
	const maxScore = totalQuestions * _QUESTION_POINTS;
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

	return applyQuestionResults(next, result.questionResults, at);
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
		(sum, item) => sum + scoreForAnswer(item.correct, item.hintUsed === true),
		0
	);
	const maxScore = totalQuestions * _QUESTION_POINTS;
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
