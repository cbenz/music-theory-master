import { describe, expect, it } from 'vitest';
import {
	getEffectiveAllowedRepresentations,
	getEffectiveAllowedRepresentationsForActivity,
	resolveActivityRepresentation,
	resolveRepresentation,
	type RepresentationSpec
} from './index';

describe('effective representation resolution', () => {
	const spec: RepresentationSpec = {
		default: 'staff',
		allowed: ['staff', 'keyboard', 'degrees']
	};

	it('offers every allowed representation when staff is not hidden', () => {
		expect(getEffectiveAllowedRepresentations(spec)).toEqual(['staff', 'keyboard', 'degrees']);
		expect(getEffectiveAllowedRepresentations(spec, { hideStaff: false })).toEqual([
			'staff',
			'keyboard',
			'degrees'
		]);
		expect(resolveRepresentation(spec)).toBe('staff');
		expect(resolveRepresentation(spec, { preferred: 'degrees' })).toBe('degrees');
	});

	it('removes staff from effective allowed representations when staff is hidden', () => {
		expect(getEffectiveAllowedRepresentations(spec, { hideStaff: true })).toEqual([
			'keyboard',
			'degrees'
		]);
		expect(resolveRepresentation(spec, { hideStaff: true })).toBe('keyboard');
		expect(resolveRepresentation(spec, { hideStaff: true, preferred: 'staff' })).toBe('keyboard');
	});

	it('keeps staff for notation-dependent activities even when staff is hidden', () => {
		expect(
			getEffectiveAllowedRepresentations(spec, { hideStaff: true, requiresNotation: true })
		).toEqual(['staff', 'keyboard', 'degrees']);
		expect(resolveRepresentation(spec, { hideStaff: true, requiresNotation: true })).toBe('staff');
		expect(
			resolveRepresentation(spec, {
				hideStaff: true,
				requiresNotation: true,
				preferred: 'staff'
			})
		).toBe('staff');
	});

	it('resolves activities centrally using requiresNotation and hideStaff', () => {
		const optional: { representations: RepresentationSpec; requiresNotation: boolean } = {
			representations: {
				default: 'staff',
				allowed: ['staff', 'keyboard', 'degrees', 'piano-roll']
			},
			requiresNotation: false
		};
		const notationDependent: { representations: RepresentationSpec; requiresNotation: boolean } = {
			representations: { default: 'staff', allowed: ['staff'] },
			requiresNotation: true
		};

		expect(getEffectiveAllowedRepresentationsForActivity(optional)).toEqual([
			'staff',
			'keyboard',
			'degrees',
			'piano-roll'
		]);
		expect(getEffectiveAllowedRepresentationsForActivity(optional, { hideStaff: true })).toEqual([
			'keyboard',
			'degrees',
			'piano-roll'
		]);
		expect(resolveActivityRepresentation(optional, { hideStaff: true })).toBe('keyboard');
		expect(resolveActivityRepresentation(optional, { hideStaff: true, preferred: 'degrees' })).toBe(
			'degrees'
		);

		expect(
			getEffectiveAllowedRepresentationsForActivity(notationDependent, { hideStaff: true })
		).toEqual(['staff']);
		expect(resolveActivityRepresentation(notationDependent, { hideStaff: true })).toBe('staff');
	});
});
