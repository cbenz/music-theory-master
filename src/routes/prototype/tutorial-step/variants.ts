export type VariantKey = 'A' | 'B' | 'C';

export const VARIANTS = [
	{ key: 'A', name: 'Stacked wizard' },
	{ key: 'B', name: 'Full-width workspace' },
	{ key: 'C', name: 'Immersive manipulation' }
] as const satisfies readonly { key: VariantKey; name: string }[];

export function isVariantKey(value: string | null): value is VariantKey {
	return value === 'A' || value === 'B' || value === 'C';
}
