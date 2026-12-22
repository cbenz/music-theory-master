import { describe, expect, it } from 'vitest';
import {
	INTERVAL_NATURES,
	contentCatalog,
	constructInterval,
	createDefaultUserData,
	createNote,
	createSpelledNote,
	getActivity,
	getProgress,
	getTopicActivities,
	identifyInterval,
	invertInterval,
	intervalNatureFromId,
	intervalNatureId,
	intervalNatureLabel,
	intervalSemitones,
	recordExploreVisit,
	recordTutorialStep,
	skipMiniQuiz,
	spelledNoteFromId,
	validateCatalog,
	type ExploreActivity,
	type TutorialActivity
} from './index';

describe('spelled notes and interval natures', () => {
	it('creates and parses spelled notes with accidentals and octaves', () => {
		const eFlat = createSpelledNote('E', -1, 4);
		expect(eFlat).toMatchObject({
			id: 'Eb4',
			name: 'Eb',
			letter: 'E',
			accidental: -1,
			octave: 4,
			pitchClass: 3,
			midi: 63,
			degree: 3,
			solfege: 'mi'
		});
		expect(eFlat.frequencyHz).toBeCloseTo(311.13, 1);
		expect(createSpelledNote('C', 1, 4)).toMatchObject({
			id: 'C#4',
			name: 'C#',
			midi: 61,
			pitchClass: 1
		});
		expect(createSpelledNote('F', 2, 5).id).toBe('F##5');
		expect(spelledNoteFromId('Eb4')).toMatchObject({ letter: 'E', accidental: -1, octave: 4 });
		expect(spelledNoteFromId('F##5')).toMatchObject({
			letter: 'F',
			accidental: 2,
			octave: 5
		});
		expect(spelledNoteFromId('H4')).toBeUndefined();
	});

	it('round-trips standard interval natures and computes semitones', () => {
		expect(INTERVAL_NATURES).toHaveLength(14);
		for (const nature of INTERVAL_NATURES) {
			const id = intervalNatureId(nature);
			expect(intervalNatureFromId(id)).toEqual(nature);
			expect(intervalNatureLabel(nature).length).toBeGreaterThan(0);
			expect(intervalSemitones(nature)).toBeGreaterThanOrEqual(0);
		}
		expect(intervalNatureId({ number: 3, quality: 'major' })).toBe('major-third');
		expect(intervalNatureId({ number: 5, quality: 'perfect' })).toBe('perfect-fifth');
		expect(intervalSemitones({ number: 7, quality: 'minor' })).toBe(10);
		expect(intervalSemitones({ number: 8, quality: 'perfect' })).toBe(12);
		expect(intervalSemitones({ number: 4, quality: 'augmented' })).toBe(6);
		expect(intervalSemitones({ number: 5, quality: 'diminished' })).toBe(6);
		expect(intervalNatureFromId('not-an-interval')).toBeUndefined();
	});
});

describe('identifying intervals between two notes', () => {
	it('identifies common simple intervals from natural notes', () => {
		const c4 = createNote('C', 4);
		const e4 = createNote('E', 4);
		const g4 = createNote('G', 4);
		const b4 = createNote('B', 4);
		expect(identifyInterval(c4, e4)).toEqual({ number: 3, quality: 'major' });
		expect(identifyInterval(c4, g4)).toEqual({ number: 5, quality: 'perfect' });
		expect(identifyInterval(c4, b4)).toEqual({ number: 7, quality: 'major' });
		expect(identifyInterval(e4, g4)).toEqual({ number: 3, quality: 'minor' });
		expect(identifyInterval(c4, c4)).toEqual({ number: 1, quality: 'perfect' });
		expect(identifyInterval(g4, createNote('C', 5))).toEqual({ number: 4, quality: 'perfect' });
	});

	it('is independent of click order and reports ascending intervals', () => {
		const c4 = createNote('C', 4);
		const e4 = createNote('E', 4);
		expect(identifyInterval(e4, c4)).toEqual({ number: 3, quality: 'major' });
		expect(identifyInterval(createNote('G', 4), c4)).toEqual({
			number: 5,
			quality: 'perfect'
		});
	});

	it('is spelling-aware for accidentals and diminished/augmented intervals', () => {
		const c4 = createSpelledNote('C', 0, 4);
		expect(identifyInterval(c4, createSpelledNote('E', -1, 4))).toEqual({
			number: 3,
			quality: 'minor'
		});
		expect(identifyInterval(c4, createSpelledNote('F', 1, 4))).toEqual({
			number: 4,
			quality: 'augmented'
		});
		expect(identifyInterval(c4, createSpelledNote('G', -1, 4))).toEqual({
			number: 5,
			quality: 'diminished'
		});
		expect(identifyInterval(c4, createSpelledNote('E', 1, 4))).toEqual({
			number: 3,
			quality: 'augmented'
		});
		expect(identifyInterval(c4, createSpelledNote('C', 1, 4))).toEqual({
			number: 1,
			quality: 'augmented'
		});
		expect(identifyInterval(createSpelledNote('C', 1, 4), createSpelledNote('D', -1, 4))).toEqual({
			number: 2,
			quality: 'diminished'
		});
		expect(identifyInterval(c4, createSpelledNote('C', 0, 5))).toEqual({
			number: 8,
			quality: 'perfect'
		});
	});

	it('returns undefined for compound intervals beyond an octave', () => {
		expect(
			identifyInterval(createSpelledNote('C', 0, 4), createSpelledNote('E', 0, 5))
		).toBeUndefined();
	});

	it('inverts interval natures cleanly', () => {
		expect(invertInterval({ number: 3, quality: 'major' })).toEqual({
			number: 6,
			quality: 'minor'
		});
		expect(invertInterval({ number: 6, quality: 'minor' })).toEqual({
			number: 3,
			quality: 'major'
		});
		expect(invertInterval({ number: 5, quality: 'perfect' })).toEqual({
			number: 4,
			quality: 'perfect'
		});
		expect(invertInterval({ number: 1, quality: 'perfect' })).toEqual({
			number: 8,
			quality: 'perfect'
		});
		expect(invertInterval({ number: 4, quality: 'augmented' })).toEqual({
			number: 5,
			quality: 'diminished'
		});
		expect(invertInterval({ number: 7, quality: 'minor' })).toEqual({
			number: 2,
			quality: 'major'
		});
	});
});

describe('constructing intervals from a nature and a starting note', () => {
	it('builds standard intervals from C4 with correct spelling', () => {
		const c4 = createNote('C', 4);
		expect(constructInterval(c4, { number: 1, quality: 'perfect' })).toMatchObject({
			id: 'C4',
			midi: 60
		});
		expect(constructInterval(c4, { number: 2, quality: 'minor' })).toMatchObject({
			id: 'Db4',
			midi: 61
		});
		expect(constructInterval(c4, { number: 2, quality: 'major' })).toMatchObject({
			id: 'D4',
			midi: 62
		});
		expect(constructInterval(c4, { number: 3, quality: 'minor' })).toMatchObject({
			id: 'Eb4',
			midi: 63
		});
		expect(constructInterval(c4, { number: 3, quality: 'major' })).toMatchObject({
			id: 'E4',
			midi: 64
		});
		expect(constructInterval(c4, { number: 4, quality: 'perfect' })).toMatchObject({
			id: 'F4',
			midi: 65
		});
		expect(constructInterval(c4, { number: 4, quality: 'augmented' })).toMatchObject({
			id: 'F#4',
			midi: 66
		});
		expect(constructInterval(c4, { number: 5, quality: 'diminished' })).toMatchObject({
			id: 'Gb4',
			midi: 66
		});
		expect(constructInterval(c4, { number: 5, quality: 'perfect' })).toMatchObject({
			id: 'G4',
			midi: 67
		});
		expect(constructInterval(c4, { number: 6, quality: 'minor' })).toMatchObject({
			id: 'Ab4',
			midi: 68
		});
		expect(constructInterval(c4, { number: 6, quality: 'major' })).toMatchObject({
			id: 'A4',
			midi: 69
		});
		expect(constructInterval(c4, { number: 7, quality: 'minor' })).toMatchObject({
			id: 'Bb4',
			midi: 70
		});
		expect(constructInterval(c4, { number: 7, quality: 'major' })).toMatchObject({
			id: 'B4',
			midi: 71
		});
		expect(constructInterval(c4, { number: 8, quality: 'perfect' })).toMatchObject({
			id: 'C5',
			midi: 72
		});
	});

	it('spells double accidentals and octave wraparound correctly', () => {
		expect(
			constructInterval(createSpelledNote('G', 1, 4), {
				number: 7,
				quality: 'major'
			})
		).toMatchObject({ id: 'F##5', midi: 79 });
		expect(
			constructInterval(createSpelledNote('E', -1, 4), {
				number: 3,
				quality: 'major'
			})
		).toMatchObject({ id: 'G4', midi: 67 });
		expect(
			constructInterval(createSpelledNote('B', 0, 4), {
				number: 2,
				quality: 'minor'
			})
		).toMatchObject({ id: 'C5', midi: 72 });
	});

	it('round-trips construct then identify for every standard nature', () => {
		for (const root of [
			createSpelledNote('C', 0, 4),
			createSpelledNote('D', 1, 4),
			createSpelledNote('B', -1, 3)
		]) {
			for (const nature of INTERVAL_NATURES) {
				const target = constructInterval(root, nature);
				expect(identifyInterval(root, target)).toEqual(nature);
			}
		}
	});
});

describe('Intervals catalog slice', () => {
	function getTutorial(id: string): TutorialActivity {
		const activity = getActivity(contentCatalog, id);
		if (!activity || activity.kind !== 'tutorial') throw new Error(`expected tutorial ${id}`);
		return activity;
	}

	function getExplore(id: string): ExploreActivity {
		const activity = getActivity(contentCatalog, id);
		if (!activity || activity.kind !== 'explore') throw new Error(`expected explore ${id}`);
		return activity;
	}

	it('ships the Intervals tutorial and Explore activities under the intervals topic', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		const activities = getTopicActivities(contentCatalog, 'intervals');
		expect(activities.length).toBeGreaterThanOrEqual(3);
		for (const activity of activities) {
			expect(activity.topicId).toBe('intervals');
			expect(activity.requiresNotation).toBe(false);
			expect(
				activity.representations.allowed.some((representation) => representation !== 'staff')
			).toBe(true);
		}
		const tutorial = getTutorial('tutorial-intervals');
		expect(tutorial).toMatchObject({
			kind: 'tutorial',
			topicId: 'intervals',
			level: 1,
			layer: 'cultural'
		});
		expect(tutorial.representations.allowed).toEqual(
			expect.arrayContaining(['keyboard', 'staff', 'degrees', 'chromatic-circle'])
		);
		expect(tutorial.steps.length).toBeGreaterThanOrEqual(2);
		expect(
			tutorial.steps.flatMap((step) => step.blocks).some((block) => block.kind === 'interval')
		).toBe(true);
		expect(
			tutorial.steps.flatMap((step) => step.blocks).some((block) => block.kind === 'text')
		).toBe(true);

		const identification = getExplore('explore-interval-identification');
		expect(identification).toMatchObject({
			topicId: 'intervals',
			toolId: 'interval-identification',
			requiresNotation: false
		});
		const construction = getExplore('explore-interval-construction');
		expect(construction).toMatchObject({
			topicId: 'intervals',
			toolId: 'interval-construction',
			requiresNotation: false
		});
		expect(identification.representations.allowed).toEqual(
			expect.arrayContaining(['keyboard', 'staff', 'degrees', 'chromatic-circle'])
		);
	});

	it('tracks Intervals tutorial steps and Explore visits like other activities', () => {
		const tutorial = getTutorial('tutorial-intervals');
		let data = createDefaultUserData();
		data = recordTutorialStep(contentCatalog, data, tutorial.id, tutorial.steps[0].id);
		if (tutorial.steps[0].miniQuiz) {
			expect(getProgress(data, tutorial.id)?.status).toBe('in-progress');
			data = skipMiniQuiz(contentCatalog, data, tutorial.id, tutorial.steps[0].id);
		}
		for (const step of tutorial.steps.slice(1)) {
			data = recordTutorialStep(contentCatalog, data, tutorial.id, step.id);
			if (step.miniQuiz) data = skipMiniQuiz(contentCatalog, data, tutorial.id, step.id);
		}
		expect(getProgress(data, tutorial.id)?.status).toBe('done');

		const explore = recordExploreVisit(contentCatalog, data, 'explore-interval-identification');
		expect(getProgress(explore, 'explore-interval-identification')?.visited).toBe(true);
	});
});
