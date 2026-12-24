import { describe, expect, it } from 'vitest';
import { contentCatalogV2, getV2Topic, type V2Question } from '#lib/domain/index.ts';
import { quizAnswerLabel, v2OptionText, v2QuestionText } from './labels';

function topicQuestion(topicId: string): V2Question {
	const topic = getV2Topic(contentCatalogV2, topicId);
	const found = topic?.activity.pool.questions[0];
	if (!found) throw new Error(`expected question for ${topicId}`);
	return found;
}

describe('note naming in displayed labels', () => {
	it('shows solfège note options and answers when solfège is selected', () => {
		const question: V2Question = {
			...topicQuestion('note-names'),
			parameters: {
				kind: 'choice',
				noteNameOptions: true,
				options: [{ id: 'C', text: 'C' }]
			}
		};
		const option = { id: 'C', text: 'C' };

		expect(v2OptionText(option, { question })).toBe('C');
		expect(v2OptionText(option, { question, noteNaming: 'solfege' })).toBe('Do');
		expect(quizAnswerLabel('C', { noteNaming: 'solfege' })).toBe('Do');
		expect(quizAnswerLabel('F#4', { noteNaming: 'solfege' })).toBe('Fa♯4');
	});

	it('localises statement text through message keys', () => {
		const world = topicQuestion('note-names-world');
		expect(v2QuestionText(world)).toBeTruthy();
		expect(v2QuestionText(world)).not.toBe(world.id);
	});

	it('keeps chord answers in international letters even when solfège is selected', () => {
		const chordQuestion = topicQuestion('chords');
		const answer = quizAnswerLabel(chordQuestion.expectedAnswer.value, { noteNaming: 'solfege' });
		expect(answer).not.toContain('Do');
	});
});
