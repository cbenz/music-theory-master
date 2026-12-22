import { describe, expect, it } from 'vitest';
import {
	REPRESENTATIONS,
	contentCatalog,
	createDefaultUserData,
	createQuizSession,
	deriveTopicLayers,
	generateQuizQuestions,
	getActivity,
	getTopicScopeActivities,
	isNoteReadingComplete,
	isNotationNudgeVisible,
	isStepUnlocked,
	isTutorialComplete,
	listPinnedQuestions,
	migrateUserData,
	pinQuestion,
	recordQuizSession,
	validateCatalog,
	type Activity,
	type QuizActivity,
	type TutorialActivity
} from './index';

function getQuiz(id: string): QuizActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'quiz') throw new Error(`expected quiz ${id}`);
	return activity;
}

function getTutorial(id: string): TutorialActivity {
	const activity = getActivity(contentCatalog, id);
	if (!activity || activity.kind !== 'tutorial') throw new Error(`expected tutorial ${id}`);
	return activity;
}

describe('stable Question identity', () => {
	it('updates one Review item when the same logical note question is missed in another seeded session', () => {
		const quiz = getQuiz('quiz-note-names-identify-1');
		const firstQuestions = generateQuizQuestions(quiz, { seed: 11, count: 7 });
		const secondQuestions = generateQuizQuestions(quiz, { seed: 29, count: 7 });
		const secondIds = new Set(secondQuestions.map((question) => question.id));
		const shared = firstQuestions.find((question) => secondIds.has(question.id));
		if (!shared) throw new Error('expected a logical note question shared across seeds');
		// Same logical question, different session seed: the id must not embed the seed.
		expect(shared.id).toContain('note-names-identify-1-');
		expect(shared.id).not.toContain('-11-');
		const matchingSecond = secondQuestions.find((question) => question.id === shared.id)!;
		expect(matchingSecond.statement.payload).toEqual(shared.statement.payload);

		const first = recordQuizSession(contentCatalog, createDefaultUserData(), quiz.id, {
			score: 0,
			total: 1,
			at: '2026-12-21T10:00:00.000Z',
			missedQuestions: [shared]
		});
		expect(first.reviewItems).toHaveLength(1);
		const advanced = {
			...first,
			reviewItems: [
				{ ...first.reviewItems[0], intervalIndex: 2, dueAt: '2027-01-01T10:00:00.000Z' }
			]
		};
		const second = recordQuizSession(contentCatalog, advanced, quiz.id, {
			score: 0,
			total: 1,
			at: '2027-01-05T08:30:00.000Z',
			missedQuestions: [matchingSecond]
		});
		expect(second.reviewItems).toHaveLength(1);
		expect(second.reviewItems[0]).toMatchObject({
			id: first.reviewItems[0].id,
			intervalIndex: 0,
			dueAt: '2027-01-06T08:30:00.000Z',
			question: { id: shared.id }
		});
	});

	it('deduplicates a pinned question pinned again from another seeded session', () => {
		const quiz = getQuiz('quiz-note-names-construct-1');
		const firstQuestions = generateQuizQuestions(quiz, { seed: 3, count: 7 });
		const secondQuestions = generateQuizQuestions(quiz, { seed: 19, count: 7 });
		const secondIds = new Set(secondQuestions.map((question) => question.id));
		const shared = firstQuestions.find((question) => secondIds.has(question.id));
		if (!shared) throw new Error('expected a logical construct question shared across seeds');
		const matchingSecond = secondQuestions.find((question) => question.id === shared.id)!;
		matchingSecond.statement = { ...matchingSecond.statement, text: 'Refreshed snapshot' };

		const once = pinQuestion(createDefaultUserData(), shared, '2026-12-21T10:00:00.000Z');
		const twice = pinQuestion(once, matchingSecond, '2026-12-22T11:00:00.000Z');
		const pinned = listPinnedQuestions(twice);
		expect(pinned).toHaveLength(1);
		expect(pinned[0]).toMatchObject({
			id: shared.id,
			pinnedAt: '2026-12-22T11:00:00.000Z',
			question: { statement: { text: 'Refreshed snapshot' } }
		});
		expect(once.pinnedQuestions[0].question.statement.text).not.toBe('Refreshed snapshot');
	});

	it('keeps snapshots frozen after generation and returns deterministic questions for a seed', () => {
		const quiz = getQuiz('quiz-chords-construct-1');
		const a = generateQuizQuestions(quiz, { seed: 5, count: 4 });
		const b = generateQuizQuestions(quiz, { seed: 5, count: 4 });
		expect(a).toEqual(b);
		expect(new Set(a.map((question) => question.id)).size).toBe(a.length);
		for (const question of a) {
			expect(question.id).not.toMatch(new RegExp(`-${5}-\\d+$`));
		}
	});
});

describe('Topic recap mixes every Skill at the UI question count', () => {
	function skillsForTopic(topicId: string): string[] {
		return [
			...new Set(
				getTopicScopeActivities(contentCatalog, topicId)
					.filter(
						(activity): activity is QuizActivity =>
							activity.kind === 'quiz' && activity.recap !== true && activity.skill !== undefined
					)
					.map((activity) => String(activity.skill))
			)
		].sort();
	}

	it.each([
		['quiz-sound-acoustics-recap', 'sound-acoustics'],
		['quiz-intervals-recap', 'intervals'],
		['quiz-chords-recap', 'chords']
	])('%s covers all Skills of %s across seeds at count 4', (recapId, topicId) => {
		const recap = getQuiz(recapId);
		const requiredSkills = skillsForTopic(topicId);
		expect(requiredSkills.length).toBeGreaterThanOrEqual(2);
		expect(requiredSkills.length).toBeLessThanOrEqual(4);
		for (let seed = 0; seed < 30; seed += 1) {
			const questions = generateQuizQuestions(recap, { seed, count: 4 });
			expect(questions).toHaveLength(4);
			expect(new Set(questions.map((question) => question.id)).size).toBe(4);
			const skills = new Set(questions.map((question) => String(question.skill)));
			for (const skill of requiredSkills) {
				expect(skills.has(skill)).toBe(true);
			}
		}
	});

	it('is deterministic for the same seed while covering the same Skills', () => {
		const recap = getQuiz('quiz-chords-recap');
		const first = generateQuizQuestions(recap, { seed: 42, count: 4 });
		expect(generateQuizQuestions(recap, { seed: 42, count: 4 })).toEqual(first);
		expect(new Set(first.map((question) => question.skill))).toEqual(
			new Set(['identify', 'construct', 'fix'])
		);
		const session = createQuizSession(recap, { seed: 42, count: 4 });
		expect(session.questions).toEqual(first);
	});
});

describe('Sound & acoustics and Notes & notation v1 content scope', () => {
	it('ships amplitude/timbre, harmonics and interference content with real waveform/spectrum representations', () => {
		const tutorial = getTutorial('tutorial-sound-colour');
		const labBlocks = tutorial.steps
			.flatMap((step) => step.blocks)
			.filter((block) => block.kind === 'sound-lab');
		expect(labBlocks.map((block) => (block.kind === 'sound-lab' ? block.mode : ''))).toEqual(
			expect.arrayContaining(['timbre', 'harmonics', 'interference'])
		);
		expect(tutorial.representations.allowed).toEqual(
			expect.arrayContaining(['waveform', 'spectrum', 'audio'])
		);

		const interference = getActivity(contentCatalog, 'explore-interference');
		expect(interference).toMatchObject({
			kind: 'explore',
			topicId: 'sound-acoustics',
			toolId: 'interference',
			layer: 'physical',
			representations: { default: 'waveform', allowed: ['waveform', 'spectrum', 'audio'] }
		});
		const timbre = getActivity(contentCatalog, 'explore-timbre');
		expect(timbre).toMatchObject({
			kind: 'explore',
			topicId: 'sound-acoustics',
			toolId: 'timbre',
			layer: 'physical'
		});

		const soundQuiz = getQuiz('quiz-sound-acoustics-identify-1');
		const questions = generateQuizQuestions(soundQuiz, { seed: 3, count: 6 });
		expect(new Set(questions.map((question) => question.expectedAnswer.type))).toEqual(
			new Set(['choice'])
		);
		for (const question of questions) {
			expect(question.layer).toBe('physical');
			expect(question.skill).toBe('identify');
			expect(question.topicId).toBe('sound-acoustics');
		}
	});

	it('ships a required replayable Notes & notation Topic quiz for note-names quizzes', () => {
		const recap = getQuiz('quiz-notes-notation-recap');
		expect(recap).toMatchObject({
			topicId: 'notes-notation',
			recap: true,
			requiresNotation: false
		});
		expect(recap.skill).toBeUndefined();
		expect(recap.level).toBeUndefined();
		const topics = getTopicScopeActivities(contentCatalog, 'notes-notation');
		const regularQuizzes = topics.filter(
			(activity): activity is QuizActivity => activity.kind === 'quiz' && activity.recap !== true
		);
		expect(regularQuizzes.length).toBeGreaterThanOrEqual(3);
		const skills = new Set(regularQuizzes.map((activity) => activity.skill));
		expect(skills).toEqual(new Set(['identify', 'construct']));
		for (let seed = 0; seed < 20; seed += 1) {
			const questions = generateQuizQuestions(recap, { seed, count: 4 });
			expect(questions).toHaveLength(4);
			expect(new Set(questions.map((question) => question.skill))).toEqual(skills);
		}
	});

	it('extends Notes & notation with clefs/ledger lines, accidentals and note values', () => {
		const tutorial = getTutorial('tutorial-staff-reading');
		expect(tutorial).toMatchObject({
			topicId: 'note-names',
			level: 2,
			layer: 'cultural',
			tradition: 'western-common-practice',
			requiresNotation: false
		});
		expect(tutorial.representations.allowed).toEqual(
			expect.arrayContaining(['staff', 'keyboard', 'piano-roll', 'fretboard', 'degrees'])
		);
		const messageKeys = tutorial.steps
			.flatMap((step) => step.blocks)
			.filter((block) => block.kind === 'text')
			.map((block) => (block.kind === 'text' ? block.messageKey : undefined));
		expect(messageKeys).toEqual([
			'tutorial_staff_reading_step_clefs_text',
			'tutorial_staff_reading_step_accidentals_text',
			'tutorial_staff_reading_step_note_values_text'
		]);
		expect(tutorial.steps.every((step) => step.miniQuiz?.questions.length === 1)).toBe(true);
		// Existing note-reading completion ignores the recap and extended tutorial as before.
		expect(isNoteReadingComplete(contentCatalog, createDefaultUserData())).toBe(false);
	});

	it('stores i18n message keys on every topic and activity', () => {
		for (const topic of contentCatalog.topics) {
			expect(topic.titleKey, `topic ${topic.id} titleKey`).toBeTruthy();
		}
		for (const activity of contentCatalog.activities) {
			expect(activity.titleKey, `activity ${activity.id} titleKey`).toBeTruthy();
			expect(activity.descriptionKey, `activity ${activity.id} descriptionKey`).toBeTruthy();
		}
	});

	it('keeps the shipped catalog valid and every Representation used by at least one activity', () => {
		expect(validateCatalog(contentCatalog)).toEqual([]);
		for (const representation of REPRESENTATIONS) {
			const used = contentCatalog.activities.some(
				(activity) =>
					activity.representations.default === representation ||
					activity.representations.allowed.includes(representation)
			);
			expect(used, `representation ${representation} should not be registry-only`).toBe(true);
		}
	});
});

describe('Layer mixing in Intervals and Chords', () => {
	it.each(['intervals', 'chords'])(
		'%s mixes physical, psychoacoustic and cultural activities',
		(topicId) => {
			expect(deriveTopicLayers(contentCatalog, topicId)).toEqual([
				'physical',
				'psychoacoustic',
				'cultural'
			]);
			const activities: Activity[] = getTopicScopeActivities(contentCatalog, topicId);
			const byLayer = (layer: Activity['layer']) =>
				activities.filter((activity) => activity.layer === layer);
			expect(byLayer('physical').length).toBeGreaterThan(0);
			expect(byLayer('psychoacoustic').length).toBeGreaterThan(0);
			expect(byLayer('cultural').length).toBeGreaterThan(0);
		}
	);

	it('generates physical and psychoacoustic Questions with their own primary Layer', () => {
		const intervalRatio = generateQuizQuestions(getQuiz('quiz-intervals-ratio-1'), {
			seed: 4,
			count: 4
		});
		const intervalConsonance = generateQuizQuestions(getQuiz('quiz-intervals-consonance-1'), {
			seed: 4,
			count: 4
		});
		const chordRatio = generateQuizQuestions(getQuiz('quiz-chords-ratio-1'), { seed: 4, count: 4 });
		const chordConsonance = generateQuizQuestions(getQuiz('quiz-chords-consonance-1'), {
			seed: 4,
			count: 4
		});
		for (const question of intervalRatio) {
			expect(question).toMatchObject({
				topicId: 'intervals',
				layer: 'physical',
				skill: 'identify'
			});
		}
		for (const question of intervalConsonance) {
			expect(question).toMatchObject({
				topicId: 'intervals',
				layer: 'psychoacoustic',
				skill: 'compare'
			});
		}
		for (const question of chordRatio) {
			expect(question).toMatchObject({ topicId: 'chords', layer: 'physical', skill: 'identify' });
		}
		for (const question of chordConsonance) {
			expect(question).toMatchObject({
				topicId: 'chords',
				layer: 'psychoacoustic',
				skill: 'identify'
			});
		}
	});
});

describe('Notation nudge does not self-link', () => {
	it('hides the nudge on the note-reading tutorial, its quizzes and its explorer', () => {
		const empty = createDefaultUserData();
		for (const activityId of [
			'tutorial-note-names',
			'tutorial-staff-reading',
			'quiz-note-names-identify-1',
			'quiz-note-names-identify-2',
			'quiz-note-names-construct-1',
			'explore-note-names'
		]) {
			expect(isNotationNudgeVisible(contentCatalog, empty, 'staff', activityId)).toBe(false);
		}
	});

	it('keeps the nudge on other staff-using activities before note-reading completion', () => {
		const empty = createDefaultUserData();
		expect(isNotationNudgeVisible(contentCatalog, empty, 'staff', 'tutorial-chords')).toBe(true);
		expect(
			isNotationNudgeVisible(contentCatalog, empty, 'staff', 'quiz-intervals-identify-2')
		).toBe(true);
		expect(isNotationNudgeVisible(contentCatalog, empty, 'keyboard', 'tutorial-chords')).toBe(
			false
		);
	});
});

describe('Migration v2 -> v3 done legacy tutorial consistency', () => {
	it('treats a migrated done legacy tutorial as complete with every step unlocked', () => {
		const migrated = migrateUserData({
			version: 2,
			locale: 'en',
			settings: { hideStaff: false },
			progress: {
				'tutorial-vibration-to-pitch': {
					activityId: 'tutorial-vibration-to-pitch',
					status: 'done',
					attempts: 0,
					successes: 0,
					recentSessions: [],
					tutorialStepId: 'vibration'
				}
			},
			reviewItems: [],
			pinnedQuestions: []
		});
		const tutorial = getTutorial('tutorial-vibration-to-pitch');
		expect(migrated.progress[tutorial.id]?.status).toBe('done');
		expect(isTutorialComplete(tutorial, migrated)).toBe(true);
		for (const step of tutorial.steps) {
			expect(isStepUnlocked(tutorial, migrated, step.id)).toBe(true);
		}
	});
});
