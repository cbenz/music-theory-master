import { m } from '#lib/paraglide/messages.js';
import {
	formatNoteName,
	intervalNatureFromId,
	intervalNatureId,
	intervalNatureLabel as fallbackIntervalNatureLabel,
	normalizeRepresentation,
	parseChordAnswerKey,
	rhythmValueId,
	rhythmValueMessageKey,
	type Block,
	type ChordNote,
	type ChordType,
	type ChoiceOption,
	type IntervalNature,
	type Layer,
	type NoteInfo,
	type NoteNaming,
	type ProgressStatus,
	type Representation,
	type RhythmValueSpec,
	type V2Question,
	type V2Statement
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

function v2StatementValue(statement: V2Statement | undefined): string | undefined {
	if (!statement) return undefined;
	return messageTextWith(statement.messageKey) ?? statement.text;
}

export function v2SectionTitle(section: { title: string; titleKey?: string }): string {
	return messageTextWith(section.titleKey) ?? section.title;
}

export function v2TopicTitle(topic: { title: string; titleKey?: string }): string {
	return messageTextWith(topic.titleKey) ?? topic.title;
}

export function v2ActivityTitle(activity: { id: string; titleKey?: string }): string {
	return messageTextWith(activity.titleKey) ?? activity.id;
}

export function v2ActivityDescription(activity: { descriptionKey?: string }): string {
	return messageTextWith(activity.descriptionKey) ?? '';
}

const COLLECTION_TITLE_KEYS: Record<string, string> = {
	'virtual-sheet-music': 'v2_collection_sheet_music',
	'virtual-keyboard': 'v2_collection_piano_keyboard',
	'virtual-note-grid': 'v2_collection_note_grid'
};

export function v2RepresentationCollectionTitle(collection: { id: string; title: string }): string {
	return messageTextWith(COLLECTION_TITLE_KEYS[collection.id]) ?? collection.title;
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
	const payload = question.statement.payload as { options?: unknown } | undefined;
	if (Array.isArray(payload?.options)) {
		const choices = payload.options.filter(
			(option): option is ChoiceOption =>
				typeof option === 'object' &&
				option !== null &&
				typeof (option as ChoiceOption).id === 'string' &&
				typeof (option as ChoiceOption).text === 'string'
		);
		if (choices.length === payload.options.length) return choices;
	}
	const parameters = question.parameters as { options?: ChoiceOption[] } | undefined;
	return Array.isArray(parameters?.options) ? parameters.options : [];
}

export function v2OptionText(
	option: ChoiceOption,
	options: { noteNaming?: NoteNaming; question?: V2Question } = {}
): string {
	if (options.question?.parameters?.noteNameOptions === true) {
		return formatNoteName(option.id, options.noteNaming ?? 'letters');
	}
	return messageTextWith(option.messageKey) ?? option.text;
}

export function v2HintText(hint: { text?: string; messageKey?: string } | undefined): string {
	if (!hint) return '';
	return messageTextWith(hint.messageKey) ?? hint.text ?? '';
}

export function v2ExploreLabel(explore: { toolId: string; titleKey?: string }): string {
	return messageTextWith(explore.titleKey) ?? explore.toolId;
}

export function v2ExploreDescription(explore: { descriptionKey?: string }): string {
	return messageTextWith(explore.descriptionKey) ?? '';
}

export function rhythmValueLabel(spec: RhythmValueSpec): string {
	return messageTextWith(rhythmValueMessageKey(spec)) ?? rhythmValueId(spec);
}

export function v2StatusLabel(status: ProgressStatus): string {
	return messageTextWith(`v2_status_${status.replaceAll('-', '_')}`) ?? status;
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
