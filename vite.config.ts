import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { svelteTesting } from '@testing-library/svelte/vite';
import tailwindcss from '@tailwindcss/vite';
import { withPwa } from '@vite-pwa/sveltekit';
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ command }) => ({
	plugins: [
		// Vitest replaces component CSS with empty modules, but Vite runs pre
		// plugins before it can, which makes Tailwind parse raw Svelte source.
		...(process.env.VITEST ? [] : [tailwindcss()]),
		withPwa(
			{
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				paths: { relative: false },
				adapter: adapter({ fallback: 'index.html' })
			},
			{
				strategies: 'generateSW',
				kit: {
					spa: { fallbackMapping: '/' },
					adapterFallback: 'index.html'
				},
				registerType: 'autoUpdate',
				injectRegister: false,
				manifest: {
					name: 'Music Theory Master',
					short_name: 'Music Theory',
					description:
						'Learn music in practice, from the physics of sound to harmony, offline and without an account.',
					lang: 'en',
					start_url: '/',
					scope: '/',
					display: 'standalone',
					background_color: '#f8fafc',
					theme_color: '#0f172a',
					icons: [
						{
							src: '/icons/icon-192.png',
							sizes: '192x192',
							type: 'image/png',
							purpose: 'any'
						},
						{
							src: '/icons/icon-512.png',
							sizes: '512x512',
							type: 'image/png',
							purpose: 'any'
						},
						{
							src: '/icons/icon-maskable-512.png',
							sizes: '512x512',
							type: 'image/png',
							purpose: 'maskable'
						}
					]
				},
				generateSW: {
					globPatterns: ['client/**/*.{js,css,html,ico,png,svg,webp,webmanifest,txt,ogg,m4a}'],
					globStrict: false,
					navigateFallback: '/',
					cleanupOutdatedCaches: true,
					clientsClaim: true,
					skipWaiting: true
				}
			}
		),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['localStorage', 'preferredLanguage', 'baseLocale'],
			emitTsDeclarations: true,
			// Dev and tests use locale-modules (17 files instead of 2022 per-message
			// modules); production builds keep message-modules for tree-shaking.
			outputStructure: command === 'build' ? 'message-modules' : 'locale-modules'
		}),
		svelteTesting()
	],
	// NO_HMR=1 pnpm dev stops auto-reloads; refresh the page to pick up changes.
	server: {
		hmr: process.env.NO_HMR ? false : undefined
	},
	test: {
		expect: { requireAssertions: true },
		// Keep one Vitest run from saturating a 4-vCPU machine when two worktrees test at once.
		maxWorkers: 2,
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'unit',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'components',
					environment: 'jsdom',
					setupFiles: ['./src/lib/testing/vitest-setup.ts', '@testing-library/svelte/vitest'],
					include: ['src/**/*.svelte.test.{js,ts}'],
					testTimeout: 10000
				}
			}
		]
	}
}));
