import { describe, expect, it } from 'vitest';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	exportUserData,
	getTopic,
	importUserData,
	migrateUserData,
	recordExploreVisit,
	recordQuizResult,
	setHideStaff,
	UserDataImportError,
	type UserData,
	type Question
} from './index';

function shippedQuestion(): Question {
	const topic = getTopic(contentCatalog, 'frequency');
	const found = topic?.activity.pool.questions.find(
		(question) => question.expectedAnswer.type === 'choice'
	);
	if (!found) throw new Error('expected frequency question');
	return found;
}

function buildRichUserData(): UserData {
	let data = createDefaultUserData('fr');
	data = setHideStaff(data, true);
	data = recordExploreVisit(data, 'explore-frequency');
	data = recordQuizResult(contentCatalog, data, 'frequency', {
		at: '2026-12-21T10:00:00.000Z',
		questionResults: [{ question: shippedQuestion(), correct: false }]
	});
	return data;
}

describe('local data export', () => {
	it('exports every collection as valid JSON carrying the schema version', () => {
		const data = buildRichUserData();
		const exported = exportUserData(data);
		const parsed = JSON.parse(exported) as Record<string, unknown>;

		expect(parsed.version).toBe(CURRENT_USER_DATA_VERSION);
		expect(parsed.locale).toBe('fr');
		expect(parsed.settings).toEqual({
			hideStaff: true,
			noteNaming: 'solfege',
			keyboardNoteNames: true
		});
		expect(Object.keys(parsed.topicProgress as Record<string, unknown>)).toContain('frequency');
		expect(Object.keys(parsed.exploreVisits as Record<string, unknown>)).toEqual([
			'explore-frequency'
		]);
		expect(parsed).not.toHaveProperty('progress');
		expect(parsed.reviewItems).toHaveLength(1);
		expect(parsed).not.toHaveProperty('pinnedQuestions');
	});

	it('round-trips an exported document back through import faithfully', () => {
		const data = buildRichUserData();
		const imported = importUserData(exportUserData(data));
		expect(imported).toEqual(data);
	});
});

describe('local data import', () => {
	it('rejects malformed JSON with a clear error', () => {
		expect(() => importUserData('{ not json')).toThrow(UserDataImportError);
		try {
			importUserData('{ not json');
		} catch (error) {
			expect((error as UserDataImportError).code).toBe('invalid-json');
			expect((error as Error).message).toMatch(/valid json/i);
		}
	});

	it('rejects unknown documents without a schema version', () => {
		expect(() => importUserData('{"hello":"world"}')).toThrow(/schema version/i);
		expect(() => importUserData('[]')).toThrow(/expected an object/i);
		expect(() => importUserData('"text"')).toThrow(/expected an object/i);
	});

	it('rejects future schema versions as unsupported', () => {
		const exported = JSON.stringify({
			...createDefaultUserData(),
			version: CURRENT_USER_DATA_VERSION + 1
		});
		try {
			importUserData(exported);
			throw new Error('expected import to fail');
		} catch (error) {
			expect(error).toBeInstanceOf(UserDataImportError);
			expect((error as UserDataImportError).code).toBe('unsupported-version');
			expect((error as Error).message).toMatch(/unsupported user data version/i);
		}
	});

	it('rejects invalid collections and leaves existing data untouched', () => {
		const existing = buildRichUserData();
		const before = JSON.stringify(existing);
		const base = createDefaultUserData();
		const malformed = [
			{ ...base, locale: 'de' },
			{ ...base, settings: { hideStaff: 'yes' } },
			{ ...base, reviewItems: [{ id: 'broken' }] },
			{
				...base,
				reviewItems: [
					{
						id: 'broken-snapshot',
						question: { id: 'q', topicId: 'frequency', layer: 'cultural' },
						intervalIndex: 0,
						dueAt: '2026-12-22T10:00:00.000Z'
					}
				]
			}
		];

		for (const candidate of malformed) {
			expect(() => importUserData(JSON.stringify(candidate))).toThrow(UserDataImportError);
		}
		expect(JSON.stringify(existing)).toBe(before);
	});
});

describe('user data schema reset', () => {
	it('rejects a previous-version export instead of migrating it', () => {
		const legacyExport = JSON.stringify({
			version: 2,
			locale: 'en',
			settings: { hideStaff: true },
			progress: {},
			reviewItems: []
		});
		try {
			importUserData(legacyExport);
			throw new Error('expected import to fail');
		} catch (error) {
			expect(error).toBeInstanceOf(UserDataImportError);
			expect((error as UserDataImportError).code).toBe('unsupported-version');
		}
	});
});
