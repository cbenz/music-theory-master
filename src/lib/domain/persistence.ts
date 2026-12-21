import type { Locale, UserData } from './types';
import { createDefaultUserData, migrateUserData } from './user-data';

export interface PersistenceAdapter {
	load(): Promise<unknown>;
	save(document: UserData): Promise<void>;
	clear?(): Promise<void>;
}

export type InMemoryPersistenceAdapter = PersistenceAdapter & {
	snapshot(): unknown;
};

function cloneDocument<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

export function createInMemoryAdapter(initial: unknown = null): InMemoryPersistenceAdapter {
	let stored: unknown = initial === null ? null : cloneDocument(initial);

	return {
		load() {
			return Promise.resolve(stored === null ? null : cloneDocument(stored));
		},
		save(document) {
			stored = cloneDocument(document);
			return Promise.resolve();
		},
		clear() {
			stored = null;
			return Promise.resolve();
		},
		snapshot() {
			return stored === null ? null : cloneDocument(stored);
		}
	};
}

export async function loadUserData(
	adapter: PersistenceAdapter,
	defaults: { locale?: Locale } = {}
): Promise<UserData> {
	const raw = await adapter.load();
	if (raw === null || raw === undefined) {
		return createDefaultUserData(defaults.locale ?? 'en');
	}
	return migrateUserData(raw);
}

export async function saveUserData(adapter: PersistenceAdapter, data: UserData): Promise<void> {
	const normalized = migrateUserData(data);
	await adapter.save(normalized);
}
