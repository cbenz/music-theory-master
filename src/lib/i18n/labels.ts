import { m } from '#lib/paraglide/messages.js';
import {
	formatNoteName,
	intervalNatureFromId,
	intervalNatureId,
	intervalNatureLabel as fallbackIntervalNatureLabel,
	normalizeRepresentation,
	parseChordAnswerKey,
	parseQuestionPayload,
	rhythmValueId,
	rhythmValueMessageKey
} from '#lib/domain/index.ts';
import type {
	Activity,
	ActivityKind,
	ActivityStatus,
	Block,
	ChordNote,
	ChordType,
	ChoiceOption,
	IntervalNature,
	Layer,
	NoteInfo,
	NoteNaming,
	ProgressStatus,
	Question,
	Representation,
	RhythmValueSpec,
	Topic,
	Explore,
	Hint,
	MixedActivity,
	Section,
	V2Question,
	V2RepresentationCollection,
	V2Statement,
	V2Topic
} from '#lib/domain/index.ts';

function messageTextWith(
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

function messageText(key: string | undefined): string | undefined {
	return messageTextWith(key);
}

function keySuffix(value: string): string {
	return value.toLowerCase().replaceAll('-', '_');
}

export function topicTitle(topic: Topic): string {
	return messageText(topic.titleKey) ?? topic.title;
}

export function activityDescription(activity: Activity): string {
	return messageText(activity.descriptionKey) ?? '';
}

export function activityTitle(activity: Activity): string {
	return messageText(activity.titleKey) ?? activity.id;
}

export function activityKindLabel(kind: ActivityKind): string {
	return messageText(`activity_kind_${kind}`) ?? kind;
}

export function representationLabel(representation: Representation): string {
	const canonical = normalizeRepresentation(representation);
	return messageText(`representation_${canonical.replaceAll('-', '_')}`) ?? canonical;
}

export function layerLabel(layer: Layer): string {
	return messageText(`layer_${layer}`) ?? layer;
}

export function traditionLabel(tradition: string): string {
	return messageText(`tradition_${tradition.replaceAll('-', '_')}`) ?? tradition;
}

export function textBlockContent(block: Extract<Block, { kind: 'text' }>): string {
	return messageText(block.messageKey) ?? block.content;
}

export function progressStatusLabel(status: ProgressStatus): string {
	return messageText(`tutorial_status_${status.replaceAll('-', '_')}`) ?? status;
}

export function activityStatusLabel(activity: Activity, status: ActivityStatus): string {
	if (activity.kind === 'explore' && status === 'not-started') {
		return m.activity_status_not_visited();
	}
	return messageText(`activity_status_${status.replaceAll('-', '_')}`) ?? status;
}

export type NoteDisplayOptions = {
	noteNaming?: NoteNaming;
};

function namingOf(options: NoteDisplayOptions = {}): NoteNaming {
	return options.noteNaming ?? 'letters';
}

export function questionText(question: Question, options: NoteDisplayOptions = {}): string {
	const noteNaming = namingOf(options);
	const explicit = messageText(question.statement.messageKey);
	if (explicit) return explicit;

	const payload = parseQuestionPayload(question);
	if (payload) {
		switch (payload.kind) {
			case 'compare-pitch':
				return m.quiz_prompt_compare();
			case 'identify-note':
				return m.quiz_prompt_identify_note();
			case 'construct-note':
				return m.quiz_prompt_construct_note({
					note: noteLabel(payload.target, { noteNaming })
				});
			case 'identify-chord':
				return m.quiz_prompt_identify_chord();
			case 'construct-chord':
				return m.quiz_prompt_construct_chord({
					symbol: payload.target.symbol,
					inversion: chordInversionLabel(payload.target.inversion)
				});
			case 'fix-chord':
				return m.quiz_prompt_fix_chord({
					symbol: payload.target.symbol,
					inversion: chordInversionLabel(payload.target.inversion)
				});
			case 'identify-interval':
				return m.quiz_prompt_identify_interval();
			case 'construct-interval': {
				const nature = intervalNatureFromId(payload.natureId);
				return m.quiz_prompt_construct_interval({
					nature: nature ? intervalNatureLabel(nature) : payload.natureId,
					root: formatNoteName(payload.root.id, noteNaming)
				});
			}
			case 'compare-interval':
				return m.quiz_prompt_compare_intervals();
			case 'concept-choice':
				return messageText(payload.promptKey) ?? question.statement.text ?? question.id;
		}
	}

	const legacy = messageText(`mini_quiz_${question.id.replaceAll('-', '_')}`);
	if (legacy) return legacy;
	return question.statement.text ?? question.id;
}

export function questionOptions(question: Question): ChoiceOption[] {
	const payload = parseQuestionPayload(question);
	if (payload) {
		switch (payload.kind) {
			case 'compare-pitch':
				return [
					{ id: 'higher', text: 'Higher' },
					{ id: 'lower', text: 'Lower' },
					{ id: 'equal', text: 'Equal' }
				];
			case 'identify-note':
			case 'identify-chord':
			case 'identify-interval':
			case 'compare-interval':
			case 'concept-choice':
				return payload.options;
			case 'construct-interval':
				return payload.choices.map((note) => ({ id: note.id, text: note.id }));
			case 'construct-note':
				return payload.choices.map((note) => ({ id: note.id, text: note.id }));
			default:
				return [];
		}
	}
	const legacy = question.statement.payload as { options?: ChoiceOption[] } | undefined;
	return Array.isArray(legacy?.options) ? legacy.options : [];
}

export function optionText(
	question: Question,
	option: ChoiceOption,
	options: NoteDisplayOptions = {}
): string {
	const noteNaming = namingOf(options);
	const payload = parseQuestionPayload(question);
	const isNoteOption =
		payload?.kind === 'identify-note' ||
		payload?.kind === 'construct-note' ||
		payload?.kind === 'construct-interval' ||
		question.topicId === 'note-names';
	let text: string;
	const explicit = messageText(option.messageKey);
	if (explicit) {
		text = explicit;
	} else {
		const legacy = messageText(
			`mini_quiz_${question.id.replaceAll('-', '_')}_${keySuffix(option.id)}`
		);
		if (legacy) {
			text = legacy;
		} else if (parseChordAnswerKey(option.id)) {
			return chordAnswerLabel(option.id);
		} else if (intervalNatureFromId(option.id)) {
			return intervalNatureLabel(intervalNatureFromId(option.id)!);
		} else {
			const answerText = messageText(`quiz_answer_${keySuffix(option.id)}`);
			text = answerText ?? option.text;
		}
	}
	return isNoteOption ? formatNoteName(text, noteNaming) : text;
}

export function quizAnswerLabel(value: unknown, options: NoteDisplayOptions = {}): string {
	const noteNaming = namingOf(options);
	if (typeof value === 'string') {
		const answerText = messageText(`quiz_answer_${keySuffix(value)}`);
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

export function noteLabel(
	note: NoteInfo,
	options: { octave?: boolean } & NoteDisplayOptions = {}
): string {
	const base = options.octave === false ? note.name : `${note.name}${note.octave}`;
	return formatNoteName(base, namingOf(options));
}

export function chordTypeLabel(type: ChordType): string {
	return messageText(`chord_type_${keySuffix(type)}`) ?? type;
}

const INVERSION_KEYS = ['root', 'first', 'second', 'third'] as const;

export function chordInversionLabel(inversion: number): string {
	const key = INVERSION_KEYS[inversion];
	return key ? (messageText(`chord_inversion_${key}`) ?? String(inversion)) : String(inversion);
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
	return messageText(`interval_label_${keySuffix(id)}`) ?? fallbackIntervalNatureLabel(nature);
}

export function noteDisplayName(note: NoteInfo, naming: NoteNaming): string {
	if (naming === 'solfege') {
		return note.solfege.charAt(0).toUpperCase() + note.solfege.slice(1);
	}
	return note.name;
}

function v2StatementValue(statement: V2Statement | undefined): string | undefined {
	if (!statement) return undefined;
	return messageText(statement.messageKey) ?? statement.text;
}

export function v2SectionTitle(section: Section): string {
	return messageText(section.titleKey) ?? section.title;
}

export function v2TopicTitle(topic: V2Topic): string {
	return messageText(topic.titleKey) ?? topic.title;
}

export function v2ActivityTitle(activity: MixedActivity): string {
	return messageText(activity.titleKey) ?? activity.id;
}

export function v2ActivityDescription(activity: MixedActivity): string {
	return messageText(activity.descriptionKey) ?? '';
}

const COLLECTION_TITLE_KEYS: Record<string, string> = {
	'virtual-sheet-music': 'v2_collection_sheet_music',
	'virtual-keyboard': 'v2_collection_piano_keyboard',
	'virtual-note-grid': 'v2_collection_note_grid'
};

export function v2RepresentationCollectionTitle(collection: V2RepresentationCollection): string {
	return messageText(COLLECTION_TITLE_KEYS[collection.id]) ?? collection.title;
}

export function v2StatementText(statement: V2Statement | undefined): string {
	return v2StatementValue(statement) ?? '';
}

export function v2QuestionText(question: V2Question): string {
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

export function v2QuestionOptions(question: V2Question): ChoiceOption[] {
	const payload = question.statement.payload as { options?: ChoiceOption[] } | undefined;
	if (Array.isArray(payload?.options)) return payload.options;
	const parameters = question.parameters as { options?: ChoiceOption[] } | undefined;
	return Array.isArray(parameters?.options) ? parameters.options : [];
}

export function v2OptionText(
	option: ChoiceOption,
	options: NoteDisplayOptions & { question?: V2Question } = {}
): string {
	if (options.question?.parameters?.noteNameOptions === true) {
		return formatNoteName(option.id, namingOf(options));
	}
	return messageText(option.messageKey) ?? option.text;
}

export function v2HintText(hint: Hint | undefined): string {
	if (!hint) return '';
	return messageText(hint.messageKey) ?? hint.text ?? '';
}

export function v2ExploreLabel(explore: Explore): string {
	return messageText(explore.titleKey) ?? explore.toolId;
}

export function v2ExploreDescription(explore: Explore): string {
	return messageText(explore.descriptionKey) ?? '';
}

export function rhythmValueLabel(spec: RhythmValueSpec): string {
	return messageText(rhythmValueMessageKey(spec)) ?? rhythmValueId(spec);
}

export function v2StatusLabel(status: ProgressStatus): string {
	return messageText(`v2_status_${status.replaceAll('-', '_')}`) ?? status;
}
