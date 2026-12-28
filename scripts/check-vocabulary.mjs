import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const files = execFileSync(
	'git',
	['ls-files', '--cached', '--others', '--exclude-standard', 'src', 'messages'],
	{ encoding: 'utf8' }
)
	.split('\n')
	.filter(Boolean);

const ALLOWED_FILES = new Set([
	'src/lib/components/tutorial/NotePlayground.svelte',
	'src/lib/components/tutorial/NotePlayground.svelte.test.ts'
]);

const ALLOWED_TOKENS = [
	/NotePlayground/g,
	/note-playground/g,
	/tutorial_playground_/g,
	/Note playground block/g,
	/free playground/g
];

const violations = [];

for (const file of files) {
	if (/playground/i.test(file) && !ALLOWED_FILES.has(file)) {
		violations.push(`${file}: file name uses the avoided term "Playground"`);
	}
	const lines = readFileSync(file, 'utf8').split('\n');
	lines.forEach((line, index) => {
		if (!/playground/i.test(line)) return;
		let stripped = line;
		for (const token of ALLOWED_TOKENS) stripped = stripped.replace(token, '');
		if (/playground/i.test(stripped)) {
			violations.push(`${file}:${index + 1}: ${line.trim()}`);
		}
	});
}

if (violations.length > 0) {
	console.error('Avoided vocabulary found (GLOSSARY.md bans Playground for Interactive blocks):');
	for (const violation of violations) console.error(`  ${violation}`);
	process.exit(1);
}
