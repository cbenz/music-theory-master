export type VariantKey = 'A' | 'B' | 'C';
export type Surface = 'path' | 'tree';

export type VariantMeta = {
	key: VariantKey;
	name: string;
	defaultSurface: Surface;
};

export const variants: VariantMeta[] = [
	{ key: 'A', name: 'Parcours d’abord', defaultSurface: 'path' },
	{ key: 'B', name: 'Sujets d’abord', defaultSurface: 'tree' },
	{ key: 'C', name: 'Deux portes', defaultSurface: 'tree' }
];

export function normalizeVariant(raw: string | null): VariantKey {
	if (raw === 'A' || raw === 'B' || raw === 'C') return raw;
	return 'A';
}

export function variantMeta(key: VariantKey): VariantMeta {
	return variants.find((variant) => variant.key === key) ?? variants[0];
}
