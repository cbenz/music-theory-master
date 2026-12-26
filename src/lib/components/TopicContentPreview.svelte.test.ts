import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { getTopicContentModule, type TopicContentModule } from '#lib/domain/index.ts';
import TopicContentPreview from './TopicContentPreview.svelte';

function noteNamesModule(): TopicContentModule {
	const module = getTopicContentModule('note-names');
	if (!module) throw new Error('missing note-names module');
	return module;
}

describe('TopicContentPreview', () => {
	it('renders a Topic Steps, Questions and quiz configuration from its module', () => {
		const module = noteNamesModule();
		render(TopicContentPreview, { module });

		expect(screen.getByTestId('topic-content-preview')).toBeTruthy();
		const stepItems = screen.getAllByTestId('content-preview-step');
		expect(stepItems).toHaveLength(module.steps.length);
		expect(stepItems.map((item) => item.getAttribute('data-step-id'))).toEqual(
			module.steps.map((step) => step.id)
		);

		const questionItems = screen.getAllByTestId('content-preview-question');
		expect(questionItems.length).toBe(
			module.quiz.kind === 'draft' ? module.quiz.questions.length : module.quiz.templates.length
		);

		const config = screen.getByTestId('content-preview-quiz-config');
		expect(config.getAttribute('data-quiz-length')).toBe(String(module.quiz.length));
		expect(config.getAttribute('data-quiz-difficulty')).toBe(module.quiz.difficulty);
		expect(config.getAttribute('data-quiz-source')).toBe(module.quiz.kind);
		expect(config.textContent).toContain('Length');
		expect(config.textContent).toContain('Difficulty');
	});

	it('renders generated Questions from a template module with a seed', () => {
		const templateModule: TopicContentModule = {
			id: 'preview-template-topic',
			parentId: 'preview-section',
			title: 'Preview topic',
			activity: {
				id: 'activity-preview-template',
				layer: 'cultural',
				requiresNotation: false
			},
			steps: [
				{
					id: 'preview-step',
					blocks: [{ kind: 'text', content: 'Name the note.' }],
					representations: ['keyboard']
				}
			],
			quiz: {
				length: 1,
				difficulty: 'easy',
				kind: 'templates',
				templates: [
					{
						id: 'preview-note-template',
						topicId: 'preview-template-topic',
						generator: {
							kind: 'note',
							constraints: { letters: ['C', 'D'], accidentals: [0], octaves: [4] }
						},
						format: 'identify',
						perception: 'read',
						production: 'name',
						difficulty: 'easy',
						representations: ['keyboard'],
						answerControls: ['note-selector']
					}
				]
			}
		};
		render(TopicContentPreview, { module: templateModule, seed: 4 });
		const config = screen.getByTestId('content-preview-quiz-config');
		expect(config.getAttribute('data-quiz-source')).toBe('templates');
		const questions = screen.getAllByTestId('content-preview-question');
		expect(questions).toHaveLength(1);
		expect(questions[0]?.textContent).toContain('Identify this Note');
		expect(questions[0]?.textContent).toContain('Note');
	});
});
