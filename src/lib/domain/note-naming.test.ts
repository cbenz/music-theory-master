import { describe, expect, it } from 'vitest';
import {
	createDefaultUserData,
	defaultNoteNaming,
	formatNoteName,
	noteNameParts,
	resolveKeyboardNoteNames,
	resolveNoteNaming,
	setNoteNaming,
	setUserDataLocale
} from './index';

describe('note naming', () => {
	it('defaults French to solfège and English to letters', () => {
		expect(defaultNoteNaming('fr')).toBe('solfege');
		expect(defaultNoteNaming('en')).toBe('letters');
		expect(createDefaultUserData('fr').settings.noteNaming).toBe('solfege');
		expect(createDefaultUserData('en').settings.noteNaming).toBe('letters');
	});

	it('resolves the stored note naming or falls back to the locale default', () => {
		expect(resolveNoteNaming(null, 'fr')).toBe('solfege');
		expect(resolveNoteNaming(null, 'en')).toBe('letters');
		expect(resolveNoteNaming({ settings: { noteNaming: 'letters' } }, 'fr')).toBe('letters');
		expect(resolveNoteNaming({ settings: {} }, 'en')).toBe('letters');
	});

	it('formats displayed note names with accidentals and octaves in both conventions', () => {
		expect(formatNoteName('C', 'letters')).toBe('C');
		expect(formatNoteName('C4', 'letters')).toBe('C4');
		expect(formatNoteName('F#4', 'letters')).toBe('F♯4');
		expect(formatNoteName('Bb3', 'letters')).toBe('B♭3');
		expect(formatNoteName('C4', 'solfege')).toBe('Do4');
		expect(formatNoteName('D', 'solfege')).toBe('Ré');
		expect(formatNoteName('E', 'solfege')).toBe('Mi');
		expect(formatNoteName('F', 'solfege')).toBe('Fa');
		expect(formatNoteName('G', 'solfege')).toBe('Sol');
		expect(formatNoteName('A', 'solfege')).toBe('La');
		expect(formatNoteName('B', 'solfege')).toBe('Si');
		expect(formatNoteName('C#4', 'solfege')).toBe('Do♯4');
		expect(formatNoteName('Eb3', 'solfege')).toBe('Mi♭3');
	});

	it('splits a note name into display parts without inserting text spaces', () => {
		expect(noteNameParts('C#4', 'letters')).toEqual({
			base: 'C',
			accidental: '♯',
			octave: '4'
		});
		expect(noteNameParts('C#4', 'solfege')).toEqual({
			base: 'Do',
			accidental: '♯',
			octave: '4'
		});
		expect(noteNameParts('Eb3', 'solfege')).toEqual({
			base: 'Mi',
			accidental: '♭',
			octave: '3'
		});
		expect(noteNameParts('E♭3', 'letters')).toEqual({
			base: 'E',
			accidental: '♭',
			octave: '3'
		});
		expect(noteNameParts('C', 'letters')).toEqual({ base: 'C', accidental: '', octave: '' });
		expect(noteNameParts('higher', 'solfege')).toEqual({
			base: 'higher',
			accidental: '',
			octave: ''
		});
	});

	it('leaves text that is not a note name unchanged', () => {
		expect(formatNoteName('C4/E4', 'solfege')).toBe('C4/E4');
		expect(formatNoteName('higher', 'solfege')).toBe('higher');
		expect(formatNoteName('', 'solfege')).toBe('');
	});

	it('follows the locale default on locale switch unless the learner chose another naming', () => {
		const fr = createDefaultUserData('fr');
		const switchedToEn = setUserDataLocale(fr, 'en');
		expect(switchedToEn.locale).toBe('en');
		expect(switchedToEn.settings.noteNaming).toBe('letters');

		const custom = setNoteNaming(createDefaultUserData('fr'), 'letters');
		expect(setUserDataLocale(custom, 'en').settings.noteNaming).toBe('letters');
		expect(setUserDataLocale(custom, 'fr').settings.noteNaming).toBe('letters');
	});
});

describe('keyboard note-name precedence', () => {
	it('resolves local toggle over activity override over global default', () => {
		expect(resolveKeyboardNoteNames({ globalDefault: true })).toBe(true);
		expect(resolveKeyboardNoteNames({ globalDefault: false })).toBe(false);
		expect(resolveKeyboardNoteNames({ globalDefault: true, activityOverride: false })).toBe(false);
		expect(resolveKeyboardNoteNames({ globalDefault: false, activityOverride: true })).toBe(true);
		expect(
			resolveKeyboardNoteNames({
				globalDefault: true,
				activityOverride: false,
				localToggle: true
			})
		).toBe(true);
		expect(
			resolveKeyboardNoteNames({
				globalDefault: false,
				activityOverride: true,
				localToggle: false
			})
		).toBe(false);
		expect(
			resolveKeyboardNoteNames({
				globalDefault: true,
				activityOverride: false,
				localToggle: null
			})
		).toBe(false);
	});
});
