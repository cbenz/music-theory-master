import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';

const VISIBLE_ATTRIBUTES = new Set(['title', 'aria-label', 'placeholder', 'alt']);
// Unit and envelope abbreviations that are identical or acceptable symbols in both locales.
const ALLOWED_LITERALS = new Set(['Hz', 's', 'A', 'D', 'S', 'R']);

function svelteFiles(dir: string, files: string[] = []): string[] {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const filePath = path.join(dir, entry.name);
		if (entry.isDirectory()) svelteFiles(filePath, files);
		else if (filePath.endsWith('.svelte')) files.push(filePath);
	}
	return files;
}

function collectLiterals(filePath: string): { kind: string; value: string }[] {
	const found: { kind: string; value: string }[] = [];
	const source = fs.readFileSync(filePath, 'utf8');
	const ast = parse(source, { modern: true });

	function visit(node: unknown) {
		if (!node || typeof node !== 'object') return;
		const record = node as Record<string, unknown>;
		if (record.type === 'Text') {
			const value = typeof record.data === 'string' ? record.data.trim() : '';
			if (/\p{L}/u.test(value)) found.push({ kind: 'text', value });
			return;
		}
		if (
			(record.type === 'RegularElement' ||
				record.type === 'Component' ||
				record.type === 'SvelteElement' ||
				record.type === 'SlotElement') &&
			Array.isArray(record.attributes)
		) {
			for (const attribute of record.attributes as {
				type?: string;
				name?: string;
				value?: unknown;
			}[]) {
				if (attribute.type !== 'Attribute' || !attribute.name) continue;
				if (!VISIBLE_ATTRIBUTES.has(attribute.name)) continue;
				if (typeof attribute.value === 'string') {
					if (/\p{L}/u.test(attribute.value)) {
						found.push({ kind: `attr:${attribute.name}`, value: attribute.value });
					}
				} else if (Array.isArray(attribute.value)) {
					const value = attribute.value
						.map((part: { type?: string; data?: string }) =>
							part.type === 'Text' ? (part.data ?? '') : ''
						)
						.join('');
					if (/\p{L}/u.test(value)) found.push({ kind: `attr:${attribute.name}`, value });
				}
			}
		}
		for (const key of Object.keys(record)) {
			if (key === 'attributes' || key === 'metadata' || key === 'parent') continue;
			const child = record[key];
			if (Array.isArray(child)) child.forEach(visit);
			else if (child && typeof child === 'object') visit(child);
		}
	}

	visit(ast.fragment);
	return found;
}

describe('component localization source', () => {
	it('keeps visible text and accessible labels out of hardcoded literals', () => {
		const files = [
			...svelteFiles('src/lib/components').filter(
				(file) => !file.startsWith(path.join('src', 'lib', 'components', 'ui') + path.sep)
			),
			...svelteFiles('src/routes')
		];
		const offenders: string[] = [];
		for (const file of files) {
			for (const { kind, value } of collectLiterals(file)) {
				if (ALLOWED_LITERALS.has(value)) continue;
				offenders.push(`${file}: ${kind} ${JSON.stringify(value)}`);
			}
		}
		expect(offenders).toEqual([]);
	});
});
