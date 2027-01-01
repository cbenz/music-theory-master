import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	{ ignores: ['static/**', '.pi/**', 'prototype/**', 'src/lib/components/ui/**'] },
	js.configs.recommended,
	ts.configs.recommendedTypeChecked,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			parserOptions: { projectService: true },
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		// The domain core stays pure TypeScript and platform-independent (ADR 0002/0006).
		// Tonal is allowed inside the domain and hidden behind it; browser/UI adapters are not.
		files: ['src/lib/domain/**/*.ts'],
		ignores: ['src/lib/domain/**/*.test.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: [
								'svelte',
								'svelte/*',
								'@sveltejs/*',
								'$app/*',
								'$env/*',
								'$lib/components/*',
								'#lib/components/*',
								'vexflow',
								'smplr',
								'**/persistence/indexed-db*',
								'../persistence/*',
								'./indexed-db*'
							],
							message:
								'The domain core must stay platform-independent (ADR 0002/0006); keep browser and UI adapters out of src/lib/domain.'
						}
					]
				}
			],
			'no-restricted-globals': [
				'error',
				...[
					'window',
					'document',
					'indexedDB',
					'localStorage',
					'navigator',
					'AudioContext',
					'HTMLElement',
					'IDBDatabase',
					'IDBObjectStore'
				].map((name) => ({
					name,
					message:
						'The domain core must stay platform-independent (ADR 0002/0006); keep browser globals in adapters.'
				}))
			]
		}
	}
);
