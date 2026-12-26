import { describe, expect, it } from 'vitest';
import { createReportContext, formatReportBlock, REPORT_REPOSITORY_URL } from './index';

describe('problem reporting context', () => {
	it('prefills URL, Topic, activity, Step or Question, locale and selected answer', () => {
		const context = createReportContext({
			url: 'http://localhost/topics/note-names/quiz',
			locale: 'fr',
			topic: 'Nom des notes',
			activity: 'Quiz',
			question: 'Quel est le nom de cette note ?',
			selectedAnswer: 'Do'
		});

		expect(context).toEqual({
			url: 'http://localhost/topics/note-names/quiz',
			locale: 'fr',
			topic: 'Nom des notes',
			activity: 'Quiz',
			question: 'Quel est le nom de cette note ?',
			selectedAnswer: 'Do'
		});
	});

	it('keeps Step context and omits blank optional fields', () => {
		const context = createReportContext({
			url: 'http://localhost/topics/note-names/tutorial',
			locale: 'en',
			topic: 'Note names',
			activity: 'Tutorial',
			step: 'Read the staff',
			question: '   ',
			selectedAnswer: ''
		});

		expect(context).toEqual({
			url: 'http://localhost/topics/note-names/tutorial',
			locale: 'en',
			topic: 'Note names',
			activity: 'Tutorial',
			step: 'Read the staff'
		});
	});

	it('formats a GitHub-ready block with the prefilled context and a description placeholder', () => {
		const block = formatReportBlock({
			url: 'http://localhost/topics/note-names/tutorial',
			locale: 'en',
			topic: 'Note names',
			activity: 'Tutorial',
			step: 'Read the staff',
			selectedAnswer: 'E'
		});

		expect(block).toContain('### Problem report');
		expect(block).toContain('- URL: http://localhost/topics/note-names/tutorial');
		expect(block).toContain('- Locale: en');
		expect(block).toContain('- Topic: Note names');
		expect(block).toContain('- Activity: Tutorial');
		expect(block).toContain('- Step: Read the staff');
		expect(block).not.toContain('- Question:');
		expect(block).toContain('- Selected answer: E');
		expect(block).toContain('### What happened');
		expect(block).toContain('<!--');
	});

	it('points to the public GitHub repository', () => {
		expect(REPORT_REPOSITORY_URL).toBe('https://github.com/cbenz/music-theory-master');
	});
});
