import { render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
import About from './About.svelte';

describe('About page', () => {
	it('presents the project goal, maintainer, origin, Western scope and uncovered traditions', () => {
		render(About);
		const page = screen.getByTestId('about-page');
		const text = page.textContent ?? '';

		expect(
			screen.getByRole('heading', { level: 1, name: /About Music Theory Master/i })
		).toBeTruthy();
		expect(text).toContain('free, local-first app');
		expect(text).toContain(
			'from the physics of sound through ear, voice, notation, chords and harmony'
		);
		expect(text).toContain('Christophe Benz and contributors');
		expect(text).toContain('created to learn music theory in practice');
		expect(text).toContain('different systems and difficulties');
		expect(text).toContain('currently covers Western music only');
		expect(text).toContain(
			'Arabic music, Middle Eastern music, traditional Chinese music and traditional Japanese music'
		);

		const wikipediaLink = screen.getByRole('link', { name: 'Western music on Wikipedia' });
		expect(wikipediaLink.getAttribute('href')).toBe('https://en.wikipedia.org/wiki/Western_music');
		expect(wikipediaLink.getAttribute('target')).toBe('_blank');
		expect(wikipediaLink.getAttribute('rel')).toContain('noopener');

		expect(screen.getByTestId('about-back').getAttribute('href')).toBe('/');
	});
});
