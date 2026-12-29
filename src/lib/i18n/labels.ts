import { m } from '#lib/paraglide/messages.js';
import {
	accidentalSuffix,
	formatNoteName,
	getQuestionClassification,
	intervalNatureFromId,
	intervalNatureId,
	intervalNatureLabel as fallbackIntervalNatureLabel,
	normalizeRepresentation,
	parseChordAnswerKey,
	rhythmValueId,
	rhythmValueMessageKey,
	type AwardTier,
	type Block,
	type ChordNote,
	type ChordType,
	type ChoiceOption,
	type IntervalNature,
	type Layer,
	type GeneratorKind,
	type NoteInfo,
	type NoteNaming,
	type Perception,
	type Production,
	type ProgressStatus,
	type Question,
	type QuestionDifficulty,
	type QuestionFormat,
	type Representation,
	type RhythmValueSpec,
	type Statement
} from '#lib/domain/index.ts';

export function messageTextWith(
	key: string | undefined,
	params?: Record<string, unknown>
): string | undefined {
	if (!key) return undefined;
	const messages = m as unknown as Record<
		string,
		((params?: Record<string, unknown>) => string) | string | undefined
	>;
	const value = messages[key];
	if (typeof value === 'function') return value(params);
	if (typeof value === 'string') return value;
	return undefined;
}

function keySuffix(value: string): string {
	return value.toLowerCase().replaceAll('-', '_');
}

export function representationLabel(representation: Representation): string {
	const canonical = normalizeRepresentation(representation);
	return messageTextWith(`representation_${canonical.replaceAll('-', '_')}`) ?? canonical;
}

export function layerLabel(layer: Layer): string {
	return messageTextWith(`layer_${layer}`) ?? layer;
}

export function traditionLabel(tradition: string): string {
	return messageTextWith(`tradition_${tradition.replaceAll('-', '_')}`) ?? tradition;
}

export function textBlockContent(block: Extract<Block, { kind: 'text' }>): string {
	return messageTextWith(block.messageKey) ?? block.content;
}

export function progressStatusLabel(status: ProgressStatus): string {
	return messageTextWith(`tutorial_status_${status.replaceAll('-', '_')}`) ?? status;
}

export function noteDisplayName(note: NoteInfo, naming: NoteNaming): string {
	if (naming === 'solfege') {
		return note.solfege.charAt(0).toUpperCase() + note.solfege.slice(1);
	}
	return note.name;
}

export function chordTypeLabel(type: ChordType): string {
	return messageTextWith(`chord_type_${keySuffix(type)}`) ?? type;
}

const INVERSION_KEYS = ['root', 'first', 'second', 'third'] as const;

export function chordInversionLabel(inversion: number): string {
	const key = INVERSION_KEYS[inversion];
	return key ? (messageTextWith(`chord_inversion_${key}`) ?? String(inversion)) : String(inversion);
}

export function chordNoteLabel(note: Pick<ChordNote, 'spelling' | 'octave'>): string {
	return `${note.spelling}${note.octave}`;
}

export function chordAnswerLabel(key: string): string {
	const parsed = parseChordAnswerKey(key);
	if (!parsed) return key;
	const root = parsed.root.replaceAll('#', '♯').replaceAll('b', '♭');
	return `${root} ${chordTypeLabel(parsed.type)}, ${chordInversionLabel(parsed.inversion)}`;
}

export function intervalNatureLabel(nature: IntervalNature): string {
	const id = intervalNatureId(nature);
	return messageTextWith(`interval_label_${keySuffix(id)}`) ?? fallbackIntervalNatureLabel(nature);
}

function statementValue(statement: Statement | undefined): string | undefined {
	if (!statement) return undefined;
	return messageTextWith(statement.messageKey) ?? statement.text;
}

export function sectionTitle(section: { title?: string; titleKey?: string; id?: string }): string {
	return messageTextWith(section.titleKey) ?? section.title ?? section.id ?? '';
}

export function topicTitle(topic: { title?: string; titleKey?: string; id?: string }): string {
	return messageTextWith(topic.titleKey) ?? topic.title ?? topic.id ?? '';
}

export function activityTitle(activity: { id: string; titleKey?: string }): string {
	return messageTextWith(activity.titleKey) ?? activity.id;
}

export function activityDescription(activity: { descriptionKey?: string }): string {
	return messageTextWith(activity.descriptionKey) ?? '';
}

const COLLECTION_TITLE_KEYS: Record<string, string> = {
	'virtual-sheet-music': 'collection_sheet_music',
	'virtual-keyboard': 'collection_piano_keyboard',
	'virtual-piano-roll': 'collection_piano_roll'
};

export function representationCollectionTitle(collection: {
	id: string;
	title?: string;
	titleKey?: string;
}): string {
	return (
		messageTextWith(collection.titleKey ?? COLLECTION_TITLE_KEYS[collection.id]) ??
		collection.title ??
		collection.id
	);
}

export function statementText(statement: Statement | undefined): string {
	return statementValue(statement) ?? '';
}

export function musicalObjectKindLabel(kind: GeneratorKind): string {
	return messageTextWith(`question_object_${kind.replaceAll('-', '_')}`) ?? kind;
}

export function perceptionLabel(perception: Perception): string {
	return messageTextWith(`perception_${perception}`) ?? perception;
}

export function productionLabel(production: Production): string {
	return messageTextWith(`production_${production}`) ?? production;
}

export function questionFormatLabel(format: QuestionFormat): string {
	return messageTextWith(`question_format_${format}`) ?? format;
}

export function difficultyLabel(difficulty: QuestionDifficulty): string {
	return messageTextWith(`difficulty_${difficulty}`) ?? difficulty;
}

export function discriminatePredicateLabel(predicate: string): string {
	return messageTextWith(`question_predicate_${predicate}`) ?? predicate;
}

/** Readable label of a Question derived from object, Perception, Production and format. */
export function questionTypeLabel(question: Question): string {
	const classification = getQuestionClassification(question);
	const object = classification.object
		? musicalObjectKindLabel(classification.object)
		: (messageTextWith('question_object_unknown') ?? 'Object');
	return (
		messageTextWith('question_type_label', {
			object,
			perception: perceptionLabel(classification.perception),
			production: productionLabel(classification.production),
			format: questionFormatLabel(classification.format)
		}) ?? ''
	);
}

function generatedQuestionText(question: Question): string | undefined {
	if (!question.generated) return undefined;
	const object = musicalObjectKindLabel(question.generated.object.kind);
	const defaultKey = `generated_prompt_${question.format}`;
	const key =
		question.statement.messageKey && question.statement.messageKey !== defaultKey
			? question.statement.messageKey
			: defaultKey;
	return messageTextWith(key, { object });
}

export function questionText(question: Question): string {
	const generatedText = generatedQuestionText(question);
	if (generatedText) return generatedText;
	const params = question.parameters?.messageParams;
	return (
		messageTextWith(
			question.statement.messageKey,
			params && typeof params === 'object' ? (params as Record<string, unknown>) : undefined
		) ??
		question.statement.text ??
		question.id
	);
}

export function questionOptions(question: Question): ChoiceOption[] {
	const payload = question.statement.payload as { options?: unknown } | undefined;
	if (Array.isArray(payload?.options)) {
		const choices = payload.options.filter(
			(option): option is ChoiceOption =>
				typeof option === 'object' &&
				option !== null &&
				typeof (option as ChoiceOption).id === 'string' &&
				(typeof (option as ChoiceOption).text === 'string' ||
					typeof (option as ChoiceOption).messageKey === 'string')
		);
		if (choices.length === payload.options.length) return choices;
	}
	const parameters = question.parameters as { options?: ChoiceOption[] } | undefined;
	return Array.isArray(parameters?.options) ? parameters.options : [];
}

export function optionText(
	option: ChoiceOption,
	options: { noteNaming?: NoteNaming; question?: Question } = {}
): string {
	if (options.question?.parameters?.noteNameOptions === true) {
		return formatNoteName(option.id, options.noteNaming ?? 'letters');
	}
	return messageTextWith(option.messageKey) ?? option.text ?? option.id;
}

export function hintText(hint: { text?: string; messageKey?: string } | undefined): string {
	if (!hint) return '';
	return messageTextWith(hint.messageKey) ?? hint.text ?? '';
}

export function exploreLabel(explore: { toolId: string; titleKey?: string }): string {
	return messageTextWith(explore.titleKey) ?? explore.toolId;
}

export function exploreDescription(explore: { descriptionKey?: string }): string {
	return messageTextWith(explore.descriptionKey) ?? '';
}

export function rhythmValueLabel(spec: RhythmValueSpec): string {
	return messageTextWith(rhythmValueMessageKey(spec)) ?? rhythmValueId(spec);
}

export function statusLabel(status: ProgressStatus): string {
	return messageTextWith(`status_${status.replaceAll('-', '_')}`) ?? status;
}

export function awardTierLabel(tier: AwardTier): string {
	return messageTextWith(`award_tier_${tier}`) ?? tier;
}

/** Formats a score on 10 without a trailing zero. */
export function formatScoreOn10(score: number): string {
	return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export function quizAnswerLabel(value: unknown, options: { noteNaming?: NoteNaming } = {}): string {
	const noteNaming = options.noteNaming ?? 'letters';
	if (typeof value === 'string') {
		const answerText = messageTextWith(`quiz_answer_${keySuffix(value)}`);
		if (answerText) return answerText;
		if (parseChordAnswerKey(value)) return chordAnswerLabel(value);
		const intervalNature = intervalNatureFromId(value);
		if (intervalNature) return intervalNatureLabel(intervalNature);
		const noteMatch = /^([A-G])(#{1,2}|b{1,2})?(-?\d+)?$/.exec(value);
		if (noteMatch) {
			return formatNoteName(value, noteNaming);
		}
		return value;
	}
	if (Array.isArray(value)) {
		return value.map((item) => quizAnswerLabel(item, options)).join(' – ');
	}
	if (typeof value === 'number' || typeof value === 'boolean') {
		return String(value);
	}
	return '';
}

function answerNoteLabel(
	value: { name?: unknown; accidental?: unknown },
	options: { noteNaming?: NoteNaming }
): string | undefined {
	if (typeof value.name !== 'string') return undefined;
	const accidental = typeof value.accidental === 'number' ? value.accidental : 0;
	return formatNoteName(
		`${value.name}${accidentalSuffix(accidental)}`,
		options.noteNaming ?? 'letters'
	);
}

/** Formats a learner's or expected answer for correction and recap display. */
export function questionAnswerLabel(
	question: Question,
	value: unknown,
	options: { noteNaming?: NoteNaming } = {}
): string {
	if (value === undefined || value === null || value === '') return '';
	if (
		question.expectedAnswer.type === 'note-relation' &&
		typeof value === 'string' &&
		(value === 'higher' || value === 'lower')
	) {
		const referenceId =
			typeof question.parameters?.referenceNoteId === 'string'
				? question.parameters.referenceNoteId
				: '';
		const note = referenceId
			? formatNoteName(referenceId, options.noteNaming ?? 'letters')
			: referenceId;
		if (value === 'higher') {
			return m.notes_note_pitch_answer_higher_than({ note });
		}
		if (value === 'lower') {
			return m.notes_note_pitch_answer_lower_than({ note });
		}
	}
	if (question.expectedAnswer.type === 'written-rhythm-dictation' && Array.isArray(value)) {
		return value
			.map((item) => {
				if (!item || typeof item !== 'object' || Array.isArray(item)) return '';
				const duration = (item as Record<string, unknown>).duration;
				if (duration === 1) return rhythmValueLabel({ value: 'quarter' });
				if (duration === 2) return rhythmValueLabel({ value: 'half' });
				return '';
			})
			.filter(Boolean)
			.join(' · ');
	}
	if (Array.isArray(value)) {
		return value
			.map((item) => questionAnswerLabel(question, item, options))
			.filter(Boolean)
			.join(' · ');
	}
	if (typeof value === 'object') {
		const record = value as Record<string, unknown>;
		if ('name' in record && 'quality' in record) {
			const root = answerNoteLabel(record, options) ?? '';
			const quality =
				typeof record.quality === 'string' ? chordTypeLabel(record.quality as ChordType) : '';
			return [root, quality].filter(Boolean).join(' ');
		}
		if (typeof record.name === 'string') {
			return answerNoteLabel(record, options) ?? record.name;
		}
		if (typeof record.root === 'string' && typeof record.quality === 'string') {
			return `${formatNoteName(record.root, options.noteNaming ?? 'letters')} ${chordTypeLabel(record.quality as ChordType)}`;
		}
		if (typeof record.root === 'object' && record.root !== null) {
			const root = answerNoteLabel(record.root, options) ?? '';
			const quality =
				typeof record.quality === 'string' ? chordTypeLabel(record.quality as ChordType) : '';
			return [root, quality].filter(Boolean).join(' ');
		}
	}
	if (typeof value === 'string') {
		const choice = questionOptions(question).find((option) => option.id === value);
		if (choice) return optionText(choice, { ...options, question });
		if (question.expectedAnswer.type === 'note') {
			return formatNoteName(value, options.noteNaming ?? 'letters');
		}
		return quizAnswerLabel(value, options);
	}
	return quizAnswerLabel(value, options);
}
