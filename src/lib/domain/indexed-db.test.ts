import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createIndexedDbAdapter } from '#lib/persistence/indexed-db.ts';
import {
	CURRENT_USER_DATA_VERSION,
	contentCatalog,
	createDefaultUserData,
	loadUserData,
	recordExploreVisit,
	saveUserData
} from './index';

describe('IndexedDB persistence adapter', () => {
	it('round-trips the versioned document through IndexedDB', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const data = recordExploreVisit(
			contentCatalog,
			createDefaultUserData('en'),
			'explore-frequency',
			'2026-12-21T10:00:00.000Z'
		);

		await saveUserData(adapter, data);
		const loaded = await loadUserData(adapter);

		expect(loaded).toEqual(data);
		expect(loaded.version).toBe(CURRENT_USER_DATA_VERSION);
	});

	it('loads defaults when IndexedDB has no document yet', async () => {
		const adapter = createIndexedDbAdapter(`test-db-${crypto.randomUUID()}`);
		const loaded = await loadUserData(adapter);
		expect(loaded).toEqual(createDefaultUserData('en'));
	});
});
