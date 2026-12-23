// Throwaway UI prototype: three variants of quiz answer inputs,
// switchable via ?variant=A|B|C on /prototype/answer-types.

export type VariantKey = 'A' | 'B' | 'C';

export const VARIANTS = [
	{ key: 'A', name: 'Compact choice dock' },
	{ key: 'B', name: 'Direct manipulation' },
	{ key: 'C', name: 'Focused question flow' }
] as const satisfies readonly { key: VariantKey; name: string }[];

export function isVariantKey(value: string | null): value is VariantKey {
	return value === 'A' || value === 'B' || value === 'C';
}
