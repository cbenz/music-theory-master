import type {
	CanonicalRepresentation,
	LegacyRepresentation,
	Representation,
	RepresentationSpec
} from './types';

export const CANONICAL_REPRESENTATIONS: readonly CanonicalRepresentation[] = [
	'staff',
	'keyboard',
	'piano-roll',
	'fretboard',
	'waveform',
	'spectrum',
	'chromatic-circle',
	'degrees',
	'solfege',
	'audio'
];

/** Canonical Representation ids. The legacy `grid` id is normalised to `piano-roll`. */
export const REPRESENTATIONS: readonly Representation[] = CANONICAL_REPRESENTATIONS;

export const LEGACY_REPRESENTATION_ALIASES: Record<LegacyRepresentation, CanonicalRepresentation> =
	{
		grid: 'piano-roll'
	};

export function normalizeRepresentation(representation: Representation): CanonicalRepresentation {
	if (representation in LEGACY_REPRESENTATION_ALIASES) {
		return LEGACY_REPRESENTATION_ALIASES[representation as LegacyRepresentation];
	}
	return representation as CanonicalRepresentation;
}

export function isLegacyRepresentation(value: unknown): value is LegacyRepresentation {
	return typeof value === 'string' && value in LEGACY_REPRESENTATION_ALIASES;
}

export function isCanonicalRepresentation(value: unknown): value is CanonicalRepresentation {
	return (
		typeof value === 'string' && (CANONICAL_REPRESENTATIONS as readonly string[]).includes(value)
	);
}

export function isRepresentation(value: unknown): value is Representation {
	if (typeof value !== 'string') return false;
	return (
		(CANONICAL_REPRESENTATIONS as readonly string[]).includes(value) ||
		isLegacyRepresentation(value)
	);
}

export function isNonStaffRepresentation(representation: Representation): boolean {
	return normalizeRepresentation(representation) !== 'staff';
}

export type RepresentationKind = 'notation' | 'visual' | 'audio';

export type RepresentationDefinition = {
	id: CanonicalRepresentation;
	kind: RepresentationKind;
	showsPitch: boolean;
	messageKey: string;
};

/**
 * Central description of every canonical Representation known to the domain.
 * The legacy `grid` id is an alias for `piano-roll` and is resolved by
 * `getRepresentationDefinition`, so existing data keeps working while new
 * content uses `piano-roll`.
 */
export const REPRESENTATION_REGISTRY: Record<CanonicalRepresentation, RepresentationDefinition> = {
	staff: { id: 'staff', kind: 'notation', showsPitch: true, messageKey: 'representation_staff' },
	keyboard: {
		id: 'keyboard',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_keyboard'
	},
	'piano-roll': {
		id: 'piano-roll',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_piano_roll'
	},
	fretboard: {
		id: 'fretboard',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_fretboard'
	},
	waveform: {
		id: 'waveform',
		kind: 'visual',
		showsPitch: false,
		messageKey: 'representation_waveform'
	},
	spectrum: {
		id: 'spectrum',
		kind: 'visual',
		showsPitch: false,
		messageKey: 'representation_spectrum'
	},
	'chromatic-circle': {
		id: 'chromatic-circle',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_chromatic_circle'
	},
	degrees: {
		id: 'degrees',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_degrees'
	},
	solfege: {
		id: 'solfege',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_solfege'
	},
	audio: { id: 'audio', kind: 'audio', showsPitch: false, messageKey: 'representation_audio' }
};

export function getRepresentationDefinition(
	representation: Representation
): RepresentationDefinition {
	return REPRESENTATION_REGISTRY[normalizeRepresentation(representation)];
}

export type RepresentationResolutionOptions = {
	preferred?: Representation;
	hideStaff?: boolean;
	requiresNotation?: boolean;
};

export function normalizeRepresentationList(
	representations: readonly Representation[]
): CanonicalRepresentation[] {
	const result: CanonicalRepresentation[] = [];
	for (const representation of representations) {
		if (!isRepresentation(representation)) continue;
		const normalized = normalizeRepresentation(representation);
		if (!result.includes(normalized)) result.push(normalized);
	}
	return result;
}

export function getEffectiveAllowedRepresentations(
	spec: RepresentationSpec,
	options: RepresentationResolutionOptions = {}
): CanonicalRepresentation[] {
	const allowed = normalizeRepresentationList(spec.allowed);
	if (!options.hideStaff || options.requiresNotation) {
		return allowed;
	}
	return allowed.filter(isNonStaffRepresentation);
}

export function resolveRepresentation(
	spec: RepresentationSpec,
	options: RepresentationResolutionOptions = {}
): CanonicalRepresentation {
	const effective = getEffectiveAllowedRepresentations(spec, options);
	const preferred = options.preferred ? normalizeRepresentation(options.preferred) : undefined;
	if (preferred && effective.includes(preferred)) {
		return preferred;
	}
	const defaultRepresentation = normalizeRepresentation(spec.default);
	if (effective.includes(defaultRepresentation)) {
		return defaultRepresentation;
	}
	return effective[0] ?? defaultRepresentation;
}

export type RepresentationSetInput = RepresentationSpec | readonly Representation[];

export function getEffectiveRepresentations(
	input: RepresentationSetInput,
	options: Omit<RepresentationResolutionOptions, 'preferred'> = {}
): CanonicalRepresentation[] {
	const list = Array.isArray(input)
		? normalizeRepresentationList(input)
		: normalizeRepresentationList((input as RepresentationSpec).allowed);
	if (!options.hideStaff || options.requiresNotation) {
		return list;
	}
	return list.filter(isNonStaffRepresentation);
}

/**
 * Resolves a content-declared set of Representations shown together and
 * synchronized. The content order is kept; only hidden optional staff is
 * removed and legacy ids are normalised.
 */
export const resolveRepresentations = getEffectiveRepresentations;

export type ActivityRepresentationOptions = {
	preferred?: Representation;
	hideStaff?: boolean;
};

type RepresentationActivity = {
	representations: RepresentationSpec;
	requiresNotation: boolean;
};

export function getEffectiveAllowedRepresentationsForActivity(
	activity: RepresentationActivity,
	options: { hideStaff?: boolean } = {}
): Representation[] {
	return getEffectiveAllowedRepresentations(activity.representations, {
		hideStaff: options.hideStaff,
		requiresNotation: activity.requiresNotation
	});
}

export function resolveActivityRepresentation(
	activity: RepresentationActivity,
	options: ActivityRepresentationOptions = {}
): Representation {
	return resolveRepresentation(activity.representations, {
		preferred: options.preferred,
		hideStaff: options.hideStaff,
		requiresNotation: activity.requiresNotation
	});
}
