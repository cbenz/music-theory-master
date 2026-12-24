import { isChordType, type ChordType } from './chords';
import { isNoteName, type NoteName } from './notes';
import { createSeededRandom } from './question-generators';
import { deriveV2TopicCompletion } from './completion-v2';
import { recordQuestionSrsResult, upsertMissedQuestionReview } from './review';
import type { Question, UserData, TopicProgressState } from './types';
import {
	getV2Section,
	getV2SectionDescendantTopics,
	getV2Topic,
	HINT_SCORE_PENALTY,
	type MixedActivity,
	type V2ContentCatalog,
	type V2Question,
	type V2Topic
} from './v2';

/** Maximum points a single Question can earn before any Hint penalty. */
export const V2_QUESTION_POINTS = 100;

type NormalizedNote = { name: NoteName; accidental: number };
type PartialNote = { name: NoteName; accidental?: number };

export type V2AnswerPart = {
	id: string;
	correct: boolean;
};

export type V2AnswerStatus = 'unanswered' | 'correct' | 'incorrect';

export type V2AnswerEvaluation = {
	status: V2AnswerStatus;
	correct: boolean | null;
	parts: V2AnswerPart[];
};

export type V2QuizQuestionState = {
	questionId: string;
	answer: unknown;
	evaluation: V2AnswerEvaluation;
	hintUsed: boolean;
	attempts: number;
	incorrectAttempts: number;
};

export type V2QuizSessionScope = 'topic' | 'mixed' | 'section' | 'collection';

export type V2QuizSession = {
	scope: V2QuizSessionScope;
	topicId: string;
	/** Section owning a Section quiz session. */
	sectionId?: string;
	activityId: string;
	/** Topics contributing Questions to a Mixed or Section quiz session. */
	topicIds?: string[];
	seed: number;
	questions: V2Question[];
	currentIndex: number;
	states: Record<string, V2QuizQuestionState>;
	completed: boolean;
};

export type V2QuizQuestionScore = {
	questionId: string;
	question: V2Question;
	correct: boolean;
	answered: boolean;
	hintUsed: boolean;
	score: number;
	maxScore: number;
	evaluation: V2AnswerEvaluation;
};

export type V2QuizSessionScore = {
	score: number;
	maxScore: number;
	correct: number;
	total: number;
	answered: number;
};

export type V2QuizQuestionResult = {
	question: V2Question;
	correct: boolean;
	hintUsed?: boolean;
	hadIncorrectAttempt?: boolean;
};

export type V2QuizResultInput = {
	questionResults: V2QuizQuestionResult[];
	at?: string;
};

function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function unansweredEvaluation(): V2AnswerEvaluation {
	return { status: 'unanswered', correct: null, parts: [] };
}

function finishEvaluation(parts: V2AnswerPart[]): V2AnswerEvaluation {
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

function evaluateChoice(question: V2Question, answer: unknown, partId: string): V2AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	if (typeof answer !== 'string' && typeof answer !== 'number' && typeof answer !== 'boolean') {
		return unansweredEvaluation();
	}
	const correct = String(question.expectedAnswer.value) === String(answer);
	return finishEvaluation([{ id: partId, correct }]);
}

function evaluateNote(question: V2Question, answer: unknown): V2AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	const expected = parseExpectedNote(question.expectedAnswer.value);
	const parsed = parseAnswerNote(answer);
	if (!parsed || parsed.accidental === undefined) return unansweredEvaluation();
	return finishEvaluation([
		{ id: 'note-name', correct: parsed.name === expected.name },
		{ id: 'accidental', correct: parsed.accidental === expected.accidental }
	]);
}

function evaluateChord(question: V2Question, answer: unknown): V2AnswerEvaluation {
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

function evaluateNumber(question: V2Question, answer: unknown): V2AnswerEvaluation {
	if (answer === undefined || answer === null || answer === '') return unansweredEvaluation();
	if (typeof answer !== 'number' || !Number.isFinite(answer)) return unansweredEvaluation();
	const expected = question.expectedAnswer.value;
	return finishEvaluation([{ id: 'value', correct: answer === Number(expected) }]);
}

function evaluateNoteSet(question: V2Question, answer: unknown): V2AnswerEvaluation {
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
 * Evaluates one answer against a v2 Question, independently per answer part.
 * A missing or partial answer stays neutral (`unanswered`) instead of being
 * marked incorrect before the learner made a complete choice.
 */
export function evaluateV2Answer(question: V2Question, answer: unknown): V2AnswerEvaluation {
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

function shuffleQuestions(questions: V2Question[], seed: number): V2Question[] {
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

function emptyState(questionId: string): V2QuizQuestionState {
	return {
		questionId,
		answer: undefined,
		evaluation: unansweredEvaluation(),
		hintUsed: false,
		attempts: 0,
		incorrectAttempts: 0
	};
}

export function createV2QuizSession(
	activity: MixedActivity,
	options: { seed?: number; count?: number; questions?: V2Question[] } = {}
): V2QuizSession {
	const seed = options.seed ?? 0;
	const source = options.questions ?? activity.pool.questions;
	const shuffled = options.questions
		? source.map((question) => question)
		: shuffleQuestions(source, seed);
	const questions =
		options.count === undefined ? shuffled : shuffled.slice(0, Math.max(0, options.count));
	const states: Record<string, V2QuizQuestionState> = {};
	for (const question of questions) {
		states[question.id] = emptyState(question.id);
	}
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

export function getCurrentV2Question(session: V2QuizSession): V2Question | undefined {
	if (session.completed) return undefined;
	return session.questions[session.currentIndex];
}

function resolveQuestionId(session: V2QuizSession, questionId?: string): string | undefined {
	if (questionId !== undefined) {
		return session.questions.some((question) => question.id === questionId)
			? questionId
			: undefined;
	}
	return session.questions[session.currentIndex]?.id;
}

export function getV2QuestionState(
	session: V2QuizSession,
	questionId?: string
): V2QuizQuestionState | undefined {
	const id = resolveQuestionId(session, questionId);
	return id ? session.states[id] : undefined;
}

export function submitV2QuizAnswer(
	session: V2QuizSession,
	answer: unknown,
	questionId?: string
): V2QuizSession {
	const id = resolveQuestionId(session, questionId);
	if (!id) throw new Error('Quiz session has no current question');
	const question = session.questions.find((candidate) => candidate.id === id);
	if (!question) throw new Error(`Unknown quiz question: ${id}`);
	const current = session.states[id] ?? emptyState(id);
	if (current.evaluation.correct === true) return session;
	const evaluation = evaluateV2Answer(question, answer);
	const nextState: V2QuizQuestionState = {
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

export function useV2Hint(session: V2QuizSession, questionId?: string): V2QuizSession {
	const id = resolveQuestionId(session, questionId);
	if (!id) return session;
	const current = session.states[id] ?? emptyState(id);
	if (current.hintUsed) return session;
	return {
		...session,
		states: { ...session.states, [id]: { ...current, hintUsed: true } }
	};
}

export function canAdvanceV2Quiz(session: V2QuizSession): boolean {
	const state = getV2QuestionState(session);
	return state?.evaluation.correct === true;
}

export function goToNextV2Question(session: V2QuizSession): V2QuizSession {
	if (session.completed) return session;
	if (!canAdvanceV2Quiz(session)) {
		throw new Error('Current question must be answered correctly before advancing');
	}
	if (session.currentIndex >= session.questions.length - 1) {
		return { ...session, completed: true };
	}
	return { ...session, currentIndex: session.currentIndex + 1 };
}

export function goToPreviousV2Question(session: V2QuizSession): V2QuizSession {
	if (session.currentIndex <= 0) return session;
	return { ...session, completed: false, currentIndex: session.currentIndex - 1 };
}

function scoreForAnswer(correct: boolean, hintUsed: boolean): number {
	if (!correct) return 0;
	return V2_QUESTION_POINTS - (hintUsed ? HINT_SCORE_PENALTY : 0);
}

export function getV2QuestionScore(session: V2QuizSession, questionId?: string): number {
	const state = getV2QuestionState(session, questionId);
	if (!state) return 0;
	return scoreForAnswer(state.evaluation.correct === true, state.hintUsed);
}

export function getV2QuizSessionScore(session: V2QuizSession): V2QuizSessionScore {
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
		maxScore: session.questions.length * V2_QUESTION_POINTS,
		correct,
		total: session.questions.length,
		answered
	};
}

export function getV2QuizSessionResults(session: V2QuizSession): V2QuizQuestionScore[] {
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
			maxScore: V2_QUESTION_POINTS,
			evaluation: state.evaluation
		};
	});
}

export type V2QuizSessionResultInput = V2QuizResultInput;

export function toV2QuizResultInput(session: V2QuizSession): V2QuizResultInput {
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

export type V2QuestionSrsStatus = 'due' | 'fragile' | 'new' | 'scheduled';

/** Classifies a Question against the shared SRS state for practice ordering. */
export function getV2QuestionSrsStatus(
	data: UserData,
	questionId: string,
	now: string
): V2QuestionSrsStatus {
	const srs = data.questionSrs[questionId];
	if (!srs) return 'new';
	const nowTime = Date.parse(now);
	const dueTime = Date.parse(srs.dueAt);
	if (!Number.isNaN(nowTime) && !Number.isNaN(dueTime) && dueTime <= nowTime) return 'due';
	if (srs.lastResult === 'fail' || srs.intervalIndex <= 0) return 'fragile';
	return 'scheduled';
}

const SRS_STATUS_RANK: Record<V2QuestionSrsStatus, number> = {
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
export function orderV2QuestionsBySrs(
	questions: V2Question[],
	data: UserData,
	now: string
): V2Question[] {
	const ranked = questions.map((question, index) => {
		const srs = data.questionSrs[question.id];
		const status = getV2QuestionSrsStatus(data, question.id, now);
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

function isVirtualRepresentationTopic(catalog: V2ContentCatalog, topic: V2Topic): boolean {
	if (topic.id.startsWith('virtual-')) return true;
	let parentId = topic.parentId;
	const seen = new Set<string>();
	while (parentId && !seen.has(parentId)) {
		seen.add(parentId);
		if (parentId === 'representations') return true;
		parentId = getV2Section(catalog, parentId)?.parentId;
	}
	return false;
}

/** Topics whose Tutorial is done and which contribute Questions to the Mixed quiz. */
export function getV2MixedQuizTopics(catalog: V2ContentCatalog, data: UserData): V2Topic[] {
	return catalog.topics.filter(
		(topic) =>
			deriveV2TopicCompletion(data, topic.id).tutorialDone &&
			!isVirtualRepresentationTopic(catalog, topic)
	);
}

/** All Questions of done-Tutorial Topics, ordered by shared spaced repetition. */
export function getV2MixedQuizQuestions(
	catalog: V2ContentCatalog,
	data: UserData,
	now: string = new Date().toISOString()
): V2Question[] {
	const seen = new Set<string>();
	const questions: V2Question[] = [];
	for (const topic of getV2MixedQuizTopics(catalog, data)) {
		for (const question of topic.activity.pool.questions) {
			if (seen.has(question.id)) continue;
			seen.add(question.id);
			questions.push(question);
		}
	}
	return orderV2QuestionsBySrs(questions, data, now);
}

export function isV2MixedQuizAvailable(
	catalog: V2ContentCatalog,
	data: UserData,
	now: string = new Date().toISOString()
): boolean {
	return getV2MixedQuizQuestions(catalog, data, now).length > 0;
}

export const V2_MIXED_QUIZ_DEFAULT_COUNT = 10;

/** Creates a Mixed quiz session over all done-Tutorial Topics, ordered by SRS. */
export function createV2MixedQuizSession(
	catalog: V2ContentCatalog,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
): V2QuizSession {
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const ordered = getV2MixedQuizQuestions(catalog, data, now);
	const questions =
		options.count === undefined ? ordered : ordered.slice(0, Math.max(0, options.count));
	const states: Record<string, V2QuizQuestionState> = {};
	for (const question of questions) {
		states[question.id] = emptyState(question.id);
	}
	return {
		scope: 'mixed',
		topicId: '',
		activityId: 'v2-mixed-quiz',
		topicIds: [...new Set(questions.map((question) => question.topicId))],
		seed,
		questions,
		currentIndex: 0,
		states,
		completed: questions.length === 0
	};
}

/** Default number of Questions sampled into a Section quiz session. */
export const V2_SECTION_QUIZ_DEFAULT_COUNT = 10;

/**
 * Question pool of a Section quiz: the union of the Question pools of all
 * descendant Topics. Another Section quiz never contributes Questions.
 */
export function getV2SectionQuizQuestions(
	catalog: V2ContentCatalog,
	sectionId: string
): V2Question[] {
	const seen = new Set<string>();
	const questions: V2Question[] = [];
	for (const topic of getV2SectionDescendantTopics(catalog, sectionId)) {
		for (const question of topic.activity.pool.questions) {
			if (seen.has(question.id)) continue;
			seen.add(question.id);
			questions.push(question);
		}
	}
	return questions;
}

export function isV2SectionQuizAvailable(catalog: V2ContentCatalog, sectionId: string): boolean {
	return getV2SectionQuizQuestions(catalog, sectionId).length > 0;
}

/** Creates a Section quiz session sampled from descendant Topic pools, ordered by SRS. */
export function createV2SectionQuizSession(
	catalog: V2ContentCatalog,
	sectionId: string,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
): V2QuizSession {
	const section = getV2Section(catalog, sectionId);
	if (!section) {
		throw new Error(`Unknown section: ${sectionId}`);
	}
	if (!section.quiz) {
		throw new Error(`Section ${sectionId} has no Section quiz`);
	}
	const now = options.now ?? new Date().toISOString();
	const seed = options.seed ?? 0;
	const ordered = orderV2QuestionsBySrs(getV2SectionQuizQuestions(catalog, sectionId), data, now);
	const count = options.count ?? V2_SECTION_QUIZ_DEFAULT_COUNT;
	const questions = ordered.slice(0, Math.max(0, count));
	const states: Record<string, V2QuizQuestionState> = {};
	for (const question of questions) {
		states[question.id] = emptyState(question.id);
	}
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
export function createV2TopicQuizSession(
	topic: V2Topic,
	data: UserData,
	options: { seed?: number; count?: number; now?: string } = {}
): V2QuizSession {
	const now = options.now ?? new Date().toISOString();
	const ordered = orderV2QuestionsBySrs(topic.activity.pool.questions, data, now);
	const requested =
		options.count === undefined ? ordered : ordered.slice(0, Math.max(0, options.count));
	const session = createV2QuizSession(topic.activity, {
		seed: options.seed ?? 0,
		questions: requested
	});
	return session;
}

export function applyV2QuestionResults(
	data: UserData,
	results: V2QuizQuestionResult[],
	at: string
): UserData {
	let next = data;
	for (const item of results) {
		if (!item.correct || item.hadIncorrectAttempt) {
			next = upsertMissedQuestionReview(next, toQuestionSnapshot(item.question), at);
		} else if (item.correct) {
			next = recordQuestionSrsResult(next, item.question.id, 'pass', at);
		}
	}
	return next;
}

function emptyTutorialState(): TopicProgressState['tutorial'] {
	return { status: 'not-started', steps: {}, completedAtLeastOnce: false };
}

function emptyQuizState(): TopicProgressState['quiz'] {
	return {
		status: 'not-started',
		attempts: 0,
		successes: 0,
		recentSessions: [],
		completedAtLeastOnce: false
	};
}

/** Converts a v2 Question into the v1 snapshot shape stored in Review items. */
export function toQuestionSnapshot(question: V2Question): Question {
	return {
		id: question.id,
		topicId: question.topicId,
		layer: question.layer,
		...(question.tradition !== undefined ? { tradition: question.tradition } : {}),
		statement: {
			...(question.statement.text !== undefined ? { text: question.statement.text } : {}),
			...(question.statement.messageKey !== undefined
				? { messageKey: question.statement.messageKey }
				: {}),
			...(question.statement.payload !== undefined
				? { payload: clone(question.statement.payload) }
				: {})
		},
		expectedAnswer: {
			type: question.expectedAnswer.type,
			value: clone(question.expectedAnswer.value)
		},
		representations: {
			default: question.representations[0] ?? 'audio',
			allowed: [...question.representations]
		},
		...(question.parameters !== undefined ? { parameters: clone(question.parameters) } : {})
	};
}

export function recordV2QuizResult(
	catalog: V2ContentCatalog,
	data: UserData,
	topicId: string,
	result: V2QuizResultInput
): UserData {
	if (!getV2Topic(catalog, topicId)) {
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
	const maxScore = totalQuestions * V2_QUESTION_POINTS;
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

	return applyV2QuestionResults(next, result.questionResults, at);
}

export function recordV2QuizSession(
	catalog: V2ContentCatalog,
	data: UserData,
	session: V2QuizSession,
	now?: string
): UserData {
	if (session.scope === 'mixed') {
		return recordV2MixedQuizSession(catalog, data, session, now);
	}
	if (session.scope === 'section') {
		return recordV2SectionQuizSession(catalog, data, session, now);
	}
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	const result = toV2QuizResultInput(session);
	return recordV2QuizResult(catalog, data, session.topicId, {
		questionResults: result.questionResults,
		...(now !== undefined ? { at: now } : {})
	});
}

/**
 * Records a Section quiz session: updates the shared per-Question SRS state,
 * Review item snapshots and the Section quiz progress record, while leaving
 * per-Topic quiz stats untouched.
 */
export function recordV2SectionQuizSession(
	catalog: V2ContentCatalog,
	data: UserData,
	session: V2QuizSession,
	now?: string
): UserData {
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	if (session.scope !== 'section') {
		throw new Error('Cannot record a non-Section session as a Section quiz');
	}
	const section = session.sectionId ? getV2Section(catalog, session.sectionId) : undefined;
	if (!section?.quiz || section.quiz.id !== session.activityId) {
		throw new Error(`Unknown Section quiz: ${session.activityId}`);
	}
	const at = now ?? new Date().toISOString();
	const next = clone(data);
	const result = toV2QuizResultInput(session);
	const totalQuestions = result.questionResults.length;
	const correctCount = result.questionResults.filter((item) => item.correct).length;
	const score = result.questionResults.reduce(
		(sum, item) => sum + scoreForAnswer(item.correct, item.hintUsed === true),
		0
	);
	const maxScore = totalQuestions * V2_QUESTION_POINTS;
	const existing = next.progress[session.activityId];
	const recentSessions = [
		...(existing?.recentSessions ?? []),
		{ at, score, total: maxScore }
	].slice(-10);
	next.progress = {
		...next.progress,
		[session.activityId]: {
			...existing,
			activityId: session.activityId,
			status: 'done',
			attempts: (existing?.attempts ?? 0) + totalQuestions,
			successes: (existing?.successes ?? 0) + correctCount,
			lastPracticedAt: at,
			recentSessions
		}
	};
	return applyV2QuestionResults(next, result.questionResults, at);
}

/**
 * Records a Mixed quiz session: updates the shared per-Question SRS state and
 * Review item snapshots, while leaving per-Topic quiz stats and session history
 * untouched because the Mixed quiz is distinct from per-Topic and Section quizzes.
 */
export function recordV2MixedQuizSession(
	catalog: V2ContentCatalog,
	data: UserData,
	session: V2QuizSession,
	now?: string
): UserData {
	void catalog;
	if (!session.completed) {
		throw new Error('Cannot record a quiz session that is not completed');
	}
	if (session.scope !== 'mixed') {
		throw new Error('Cannot record a per-Topic session as a Mixed quiz');
	}
	const at = now ?? new Date().toISOString();
	const next = clone(data);
	const result = toV2QuizResultInput(session);
	return applyV2QuestionResults(next, result.questionResults, at);
}
