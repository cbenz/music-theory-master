import type { Perception, Production, Question, QuestionFormat } from './catalog';
import { isGeneratorKind, type GeneratorKind } from './object-generators';

function idPart(value: string | number): string {
	return String(value).replaceAll(' ', '_').replaceAll('|', '/');
}

/**
 * Builds a stable, semantic Question id that does not depend on the session
 * seed or the question's index: the same logical question always gets the same
 * id so Review items update across sessions.
 */
export function stableQuestionId(prefix: string, ...parts: Array<string | number>): string {
	const suffix = parts.map(idPart).join('-');
	return suffix.length > 0 ? `${prefix}-${suffix}` : prefix;
}

export function uniqueQuestionId(baseId: string, used: Set<string>, occurrence: number): string {
	let candidate = baseId;
	if (used.has(candidate)) {
		candidate = `${baseId}~${occurrence}`;
		let extra = 2;
		while (used.has(candidate)) {
			candidate = `${baseId}~${occurrence}-${extra}`;
			extra += 1;
		}
	}
	used.add(candidate);
	return candidate;
}

export type QuestionClassification = {
	object?: GeneratorKind;
	perception: Perception;
	production: Production;
	format: QuestionFormat;
};

export type QuestionType = {
	key: string;
	classification: QuestionClassification;
	question: Question;
	count: number;
};

function inferQuestionObjectKind(question: Question): GeneratorKind | undefined {
	if (question.typeLabel) {
		return isGeneratorKind(question.typeLabel.object) ? question.typeLabel.object : undefined;
	}
	if (question.generated) return question.generated.object.kind;
	const kind = question.parameters?.kind;
	if (
		kind === 'auditory-comparison' ||
		kind === 'visual-comparison' ||
		kind === 'note-construction'
	) {
		return 'note';
	}
	if (isGeneratorKind(kind)) return kind;
	switch (question.expectedAnswer.type) {
		case 'note':
			return 'note';
		case 'chord':
		case 'note-set':
			return 'chord';
		case 'interval':
			return 'interval';
		case 'number':
			return question.parameters?.unit === 's' ? 'duration' : 'frequency';
		case 'note-relation':
		case 'auditory-comparison':
			return 'note';
		case 'note-dictation':
			return 'note-dictation';
		case 'written-rhythm-dictation':
			return 'written-rhythm-dictation';
		case 'tapped-rhythm-dictation':
			return 'tapped-rhythm-dictation';
		case 'long-rhythm-dictation':
			return 'long-rhythm-dictation';
		default:
			return undefined;
	}
}

/** Question classification derived from typeLabel or from the Question fields themselves. */
export function getQuestionClassification(question: Question): QuestionClassification {
	if (question.typeLabel) {
		return {
			...(isGeneratorKind(question.typeLabel.object) ? { object: question.typeLabel.object } : {}),
			perception: question.typeLabel.perception,
			production: question.typeLabel.production,
			format: question.typeLabel.format
		};
	}
	const object = inferQuestionObjectKind(question);
	return {
		...(object ? { object } : {}),
		perception: question.perception,
		production: question.production,
		format: question.format
	};
}

/** Stable key identifying one Question type across locales and sessions. */
export function questionTypeKey(question: Question): string {
	const classification = getQuestionClassification(question);
	return [
		classification.object ?? 'object',
		classification.perception,
		classification.production,
		classification.format
	].join(':');
}

/** Distinct Question types present in a pool, in first-appearance order with counts. */
export function listQuestionTypes(questions: readonly Question[]): QuestionType[] {
	const byKey = new Map<string, QuestionType>();
	for (const question of questions) {
		const key = questionTypeKey(question);
		const existing = byKey.get(key);
		if (existing) {
			existing.count += 1;
			continue;
		}
		byKey.set(key, {
			key,
			classification: getQuestionClassification(question),
			question,
			count: 1
		});
	}
	return [...byKey.values()];
}

/** Filters a Question pool by Question type keys; an empty selection means all types. */
export function filterQuestionsByTypes(
	questions: readonly Question[],
	questionTypes?: readonly string[]
): Question[] {
	if (!questionTypes || questionTypes.length === 0) return [...questions];
	const selected = new Set(questionTypes);
	return questions.filter((question) => selected.has(questionTypeKey(question)));
}
