import { describe, expect, it } from 'vitest';
import {
	ANSWER_CONTROL_IDS,
	getAnswerControlDefinition,
	getCompatibleAnswerControls,
	getCompatibleRepresentations,
	isAnswerControlCompatible,
	isAnswerControlId,
	resolveAnswerControlRepresentation,
	validateAnswerControlPair,
	type Question
} from './index';

describe('Answer control capability matrix', () => {
	it('exposes the supported Answer controls with their selection mode', () => {
		expect(ANSWER_CONTROL_IDS).toEqual(['note-selector', 'chord-selector']);
		expect(getAnswerControlDefinition('note-selector').selection).toBe('single');
		expect(getAnswerControlDefinition('chord-selector').selection).toBe('multi');
		expect(isAnswerControlId('note-selector')).toBe(true);
		expect(isAnswerControlId('piano-roll-picker')).toBe(false);
	});

	it('keeps the note picker off the piano roll and audio off the output controls', () => {
		expect(isAnswerControlCompatible('note-selector', 'keyboard')).toBe(true);
		expect(isAnswerControlCompatible('note-selector', 'staff')).toBe(true);
		expect(isAnswerControlCompatible('note-selector', 'piano-roll')).toBe(false);
		expect(isAnswerControlCompatible('chord-selector', 'keyboard')).toBe(true);
		expect(isAnswerControlCompatible('chord-selector', 'staff')).toBe(true);
		expect(isAnswerControlCompatible('chord-selector', 'audio')).toBe(false);
	});

	it('derives compatible controls and representations from the same matrix', () => {
		expect(getCompatibleAnswerControls('keyboard')).toEqual(['note-selector', 'chord-selector']);
		expect(getCompatibleAnswerControls('piano-roll')).toEqual(['chord-selector']);
		expect(getCompatibleRepresentations('note-selector')).toContain('keyboard');
		expect(getCompatibleRepresentations('note-selector')).not.toContain('piano-roll');
		expect(resolveAnswerControlRepresentation('chord-selector', ['audio', 'staff'])).toBe('staff');
		expect(resolveAnswerControlRepresentation('note-selector', ['piano-roll', 'audio'])).toBe(
			'audio'
		);
		expect(resolveAnswerControlRepresentation('note-selector', ['piano-roll'])).toBeUndefined();
	});

	it('reports incompatible Answer control and Representation pairs', () => {
		expect(validateAnswerControlPair('note-selector', 'piano-roll')).toHaveLength(1);
		expect(validateAnswerControlPair('note-selector', 'keyboard')).toEqual([]);
		const issues = validateAnswerControlPair('chord-selector', 'audio');
		expect(issues).toHaveLength(1);
		expect(issues[0]?.code).toBe('incompatible-answer-control-representation');
	});
});

describe('Question Answer control validation', () => {
	function noteQuestion(overrides: Partial<Question> = {}): Question {
		return {
			id: 'q-note',
			topicId: 'note-names',
			layer: 'cultural',
			perception: 'read',
			production: 'name',
			format: 'identify',
			statement: { text: 'Name this note' },
			expectedAnswer: { type: 'note', value: { name: 'C', accidental: 0 } },
			representations: ['keyboard'],
			...overrides
		};
	}

	async function catalogWithQuestion(question: Question) {
		const { contentCatalog } = await import('./index');
		return {
			...contentCatalog,
			topics: contentCatalog.topics.map((topic) =>
				topic.id === 'note-names'
					? {
							...topic,
							activity: {
								...topic.activity,
								pool: {
									...topic.activity.pool,
									questions: [question, ...topic.activity.pool.questions]
								}
							}
						}
					: topic
			)
		};
	}

	it('accepts a compatible Answer control declaration', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(noteQuestion({ answerControl: 'note-selector' }));
		expect(validateCatalog(catalog)).toEqual([]);
	});

	it('rejects a Question whose representations do not support its Answer control', async () => {
		const { validateCatalog } = await import('./index');
		const catalog = await catalogWithQuestion(
			noteQuestion({ representations: ['piano-roll'], answerControl: 'note-selector' })
		);
		const codes = validateCatalog(catalog).map((issue) => issue.code);
		expect(codes).toContain('incompatible-answer-control-representation');
	});
});
