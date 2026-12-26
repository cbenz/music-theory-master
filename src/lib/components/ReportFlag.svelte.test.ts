import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	createReportContext,
	formatReportBlock,
	REPORT_REPOSITORY_URL
} from '#lib/domain/index.ts';
import ReportFlag from './ReportFlag.svelte';

const context = createReportContext({
	url: 'http://localhost/topics/note-names/quiz',
	locale: 'en',
	topic: 'Note names',
	activity: 'Quiz',
	question: 'What is the name of the note?',
	selectedAnswer: 'C'
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('ReportFlag', () => {
	it('opens a dialog with the prefilled context, free-software note and copyable block', async () => {
		render(ReportFlag, { reportContext: context, prominent: true });

		const trigger = screen.getByTestId('report-flag');
		expect(trigger.getAttribute('aria-label')).toBe('Report a problem');
		await fireEvent.click(trigger);

		await waitFor(() => expect(screen.getByTestId('report-flag-dialog')).toBeTruthy());
		const dialogText = screen.getByTestId('report-flag-dialog').textContent ?? '';
		expect(dialogText).toContain('Note names');
		expect(dialogText).toContain('Quiz');
		expect(dialogText).toContain('What is the name of the note?');
		expect(dialogText).toContain('C');
		expect(dialogText).toContain('http://localhost/topics/note-names/quiz');
		expect(dialogText).toContain('free software');
		expect(dialogText).toContain('public on GitHub');
		expect(dialogText).toContain('contributions are welcome');

		const githubLink = screen.getByTestId('report-flag-github-link');
		expect(githubLink.getAttribute('href')).toBe(REPORT_REPOSITORY_URL);
		expect(githubLink.getAttribute('rel')).toContain('noopener');

		const block = screen.getByTestId<HTMLTextAreaElement>('report-flag-block');
		expect(block.value).toBe(formatReportBlock(context));
	});

	it('copies the GitHub-ready block to the clipboard and confirms it', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText },
			configurable: true
		});
		render(ReportFlag, { reportContext: context, prominent: true });

		await fireEvent.click(screen.getByTestId('report-flag'));
		await waitFor(() => expect(screen.getByTestId('report-flag-copy')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('report-flag-copy'));

		await waitFor(() => expect(writeText).toHaveBeenCalledWith(formatReportBlock(context)));
		await waitFor(() =>
			expect(screen.getByTestId('report-flag-copy').textContent).toContain('Copied')
		);
	});

	it('reports a failed copy without throwing', async () => {
		const writeText = vi.fn(() => Promise.reject(new Error('denied')));
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText },
			configurable: true
		});
		render(ReportFlag, { reportContext: context, prominent: true });

		await fireEvent.click(screen.getByTestId('report-flag'));
		await waitFor(() => expect(screen.getByTestId('report-flag-copy')).toBeTruthy());
		await fireEvent.click(screen.getByTestId('report-flag-copy'));

		await waitFor(() =>
			expect(screen.getByTestId('report-flag-copy-error').textContent).toContain(
				'select the block manually'
			)
		);
	});
});
