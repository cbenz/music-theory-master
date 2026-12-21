import type { Activity, Representation, RepresentationSpec } from './types';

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

export function isRepresentation(value: unknown): value is Representation {
	return typeof value === 'string' && (REPRESENTATIONS as readonly string[]).includes(value);
}

export function isNonStaffRepresentation(representation: Representation): boolean {
	return representation !== 'staff';
}

export type RepresentationKind = 'notation' | 'visual' | 'audio';

export type RepresentationDefinition = {
	id: Representation;
	kind: RepresentationKind;
	showsPitch: boolean;
	messageKey: string;
};

/**
 * Central description of every Representation known to the domain. Later slices
 * (#9 hideStaff/nudge, #10 intervals, #12 chords) extend the registry and their
 * adapters without changing the Activity or Question contracts.
 */
export const REPRESENTATION_REGISTRY: Record<Representation, RepresentationDefinition> = {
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
	return REPRESENTATION_REGISTRY[representation];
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
