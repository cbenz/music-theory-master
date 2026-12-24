import type {
	Activity,
	CanonicalRepresentation,
	LegacyRepresentation,
	Representation,
	RepresentationSpec
} from './types';

export const REPRESENTATIONS: readonly Representation[] = [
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

export const CANONICAL_REPRESENTATIONS: readonly CanonicalRepresentation[] = [
	'staff',
	'keyboard',
	'grid',
	'fretboard',
	'waveform',
	'spectrum',
	'chromatic-circle',
	'degrees',
	'solfege',
	'audio'
];

export const LEGACY_REPRESENTATION_ALIASES: Record<LegacyRepresentation, CanonicalRepresentation> =
	{
		'piano-roll': 'grid'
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
 * The legacy `piano-roll` id is an alias for `grid` and is resolved by
 * `getRepresentationDefinition`, so existing data keeps working while new
 * content uses `grid`.
 */
export const REPRESENTATION_REGISTRY: Record<CanonicalRepresentation, RepresentationDefinition> = {
	staff: { id: 'staff', kind: 'notation', showsPitch: true, messageKey: 'representation_staff' },
	keyboard: {
		id: 'keyboard',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_keyboard'
	},
	grid: {
		id: 'grid',
		kind: 'visual',
		showsPitch: true,
		messageKey: 'representation_grid'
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

export function getEffectiveAllowedRepresentations(
	spec: RepresentationSpec,
	options: RepresentationResolutionOptions = {}
): Representation[] {
	if (!options.hideStaff || options.requiresNotation) {
		return [...spec.allowed];
	}
	return spec.allowed.filter(isNonStaffRepresentation);
}

export function resolveRepresentation(
	spec: RepresentationSpec,
	options: RepresentationResolutionOptions = {}
): Representation {
	const effective = getEffectiveAllowedRepresentations(spec, options);
	if (options.preferred && effective.includes(options.preferred)) {
		return options.preferred;
	}
	if (effective.includes(spec.default)) {
		return spec.default;
	}
	return effective[0] ?? spec.default;
}

export type ActivityRepresentationOptions = {
	preferred?: Representation;
	hideStaff?: boolean;
};

type RepresentationActivity = Pick<Activity, 'representations' | 'requiresNotation'>;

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
