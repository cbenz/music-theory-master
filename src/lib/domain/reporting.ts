import type { Locale } from './types';

/** Public repository where learners report content and interface problems. */
export const REPORT_REPOSITORY_URL = 'https://github.com/cbenz/music-theory-master';

export type ReportContextInput = {
	url: string;
	locale: Locale;
	topic?: string;
	activity?: string;
	step?: string;
	question?: string;
	selectedAnswer?: string;
};

export type ReportContext = ReportContextInput;

function clean(value: string | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

/** Builds the report context shown in the dialog and copied to GitHub. */
export function createReportContext(input: ReportContextInput): ReportContext {
	const context: ReportContext = {
		url: input.url.trim(),
		locale: input.locale
	};
	for (const field of ['topic', 'activity', 'step', 'question', 'selectedAnswer'] as const) {
		const value = clean(input[field]);
		if (value) context[field] = value;
	}
	return context;
}

/** Formats the prefilled context as a Markdown block ready to paste in a GitHub issue. */
export function formatReportBlock(context: ReportContext): string {
	const lines = ['### Problem report', '', `- URL: ${context.url}`, `- Locale: ${context.locale}`];
	if (context.topic) lines.push(`- Topic: ${context.topic}`);
	if (context.activity) lines.push(`- Activity: ${context.activity}`);
	if (context.step) lines.push(`- Step: ${context.step}`);
	if (context.question) lines.push(`- Question: ${context.question}`);
	if (context.selectedAnswer) lines.push(`- Selected answer: ${context.selectedAnswer}`);
	lines.push(
		'',
		'### What happened',
		'',
		'<!-- Describe the problem and what you expected instead. -->'
	);
	return lines.join('\n');
}
