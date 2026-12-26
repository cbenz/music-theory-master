import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { contentSections, topicContentModules } from '#lib/content/index.ts';
import fr from '../../../messages/fr.json';
import { contentCatalog, type Question } from '#lib/domain/index.ts';
import { questionOptions } from './labels.ts';
import { promptAudio, promptNotes } from './question-labels.ts';

function allQuestions(): Question[] {
	return contentCatalog.topics.flatMap((topic) => [
		...topic.activity.pool.questions,
		...topic.activity.tutorial.steps.flatMap((step) =>
			step.checkpoint?.question ? [step.checkpoint.question] : []
		)
	]);
}

function findQuestion(id: string): Question {
	const found = allQuestions().find((question) => question.id === id);
	if (!found) throw new Error(`question not found: ${id}`);
	return found;
}

function messagesFor(key: string): { en: string; fr: string } {
	const enValue = (en as Record<string, string>)[key];
	const frValue = (fr as Record<string, string>)[key];
	expect(enValue, `missing en key ${key}`).toBeTruthy();
	expect(frValue, `missing fr key ${key}`).toBeTruthy();
	return { en: enValue, fr: frValue };
}

describe('FR/EN message catalogs', () => {
	it('have the same keys with non-empty values', () => {
		const enEntries = en as Record<string, string>;
		const frEntries = fr as Record<string, string>;
		const enKeys = Object.keys(enEntries).filter((key) => key !== '$schema');
		const frKeys = Object.keys(frEntries).filter((key) => key !== '$schema');
		expect([...frKeys].sort()).toEqual([...enKeys].sort());
		for (const key of enKeys) {
			expect(enEntries[key], `empty en key ${key}`).toBeTruthy();
			expect(frEntries[key], `empty fr key ${key}`).toBeTruthy();
		}
	});
});

describe('shipped content localization', () => {
	it('routes every statement, hint and text option through FR/EN message keys', () => {
		const missing: string[] = [];
		for (const question of allQuestions()) {
			if (!question.statement.messageKey) missing.push(`${question.id}:statement`);
			else messagesFor(question.statement.messageKey);
			if (question.hint) {
				if (!question.hint.messageKey) missing.push(`${question.id}:hint`);
				else messagesFor(question.hint.messageKey);
			}
			for (const option of questionOptions(question)) {
				if (!option.messageKey) missing.push(`${question.id}:option:${option.id}`);
				else messagesFor(option.messageKey);
			}
		}
		expect(missing).toEqual([]);
	});

	it('translates sound, interval and chord prompts and hints into French', () => {
		for (const id of [
			'sound-properties-q1',
			'intervals-identify-1-C4-major-third',
			'chords-identify-1-C/major/0',
			'chords-fix-1-C/major/0-C#4'
		]) {
			const question = findQuestion(id);
			const key = question.statement.messageKey ?? '';
			const { en: enText, fr: frText } = messagesFor(key);
			expect(frText).not.toBe(enText);
			expect(frText.length).toBeGreaterThan(4);
		}
		const interval = findQuestion('intervals-identify-1-C4-major-third');
		const option = questionOptions(interval)[0];
		if (!option?.messageKey) throw new Error('expected option message key');
		expect(messagesFor(option.messageKey).fr).not.toBe(messagesFor(option.messageKey).en);
	});
});

describe('question prompt figures derive notes and audio from payloads', () => {
	it('derives interval and chord notes for migrated questions without params.promptNotes', () => {
		expect(promptNotes(findQuestion('intervals-identify-1-C4-major-third'))).toEqual(['C4', 'E4']);
		expect(promptNotes(findQuestion('intervals-compare-1-F4-minor-third-B4-major-third'))).toEqual([
			'F4',
			'Ab4',
			'B4',
			'D#5'
		]);
		expect(promptNotes(findQuestion('chords-fix-1-C/major/0-C#4'))).toHaveLength(3);
		const chord = promptNotes(findQuestion('chords-construct-1-C/major/0'));
		expect(chord[0]).toMatch(/^C\d$/);
	});

	it('derives audio prompts for compare-pitch and frequency-to-note questions', () => {
		expect(promptAudio(findQuestion('compare-pitch-196-392'))).toEqual({
			kind: 'compare',
			firstFrequencyHz: 196,
			secondFrequencyHz: 392
		});
		expect(promptAudio(findQuestion('frequency-to-note-A4'))).toEqual({
			kind: 'single',
			frequencyHz: 440
		});
	});
});

describe('content localization source', () => {
	it('keeps no literal text beside message keys in shipped content modules and Sections', () => {
		const offenders: string[] = [];
		function inspect(value: unknown, path: string) {
			if (Array.isArray(value)) {
				value.forEach((entry, index) => inspect(entry, `${path}[${index}]`));
				return;
			}
			if (!value || typeof value !== 'object') return;
			const record = value as Record<string, unknown>;
			const hasMessageKey = typeof record.messageKey === 'string';
			const hasTitleKey = typeof record.titleKey === 'string';
			if (hasMessageKey) {
				for (const field of ['text', 'content'] as const) {
					if (typeof record[field] === 'string') {
						offenders.push(`${path}.${field} beside ${String(record.messageKey)}`);
					}
				}
			}
			if (hasTitleKey && typeof record.title === 'string') {
				offenders.push(`${path}.title beside ${String(record.titleKey)}`);
			}
			for (const [key, entry] of Object.entries(record)) inspect(entry, `${path}.${key}`);
		}
		inspect(topicContentModules, 'topics');
		inspect(contentSections, 'sections');
		expect(offenders).toEqual([]);
	});
});
