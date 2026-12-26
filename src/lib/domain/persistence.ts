import { clone } from './shared';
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

export function createInMemoryAdapter(initial: unknown = null): InMemoryPersistenceAdapter {
	let stored: unknown = initial === null ? null : clone(initial);

	return {
		load() {
			return Promise.resolve(stored === null ? null : clone(stored));
		},
		save(document) {
			stored = clone(document);
			return Promise.resolve();
		},
		clear() {
			stored = null;
			return Promise.resolve();
		},
		snapshot() {
			return stored === null ? null : clone(stored);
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
	try {
		return migrateUserData(raw);
	} catch {
		// Development storage resets on schema or key changes instead of migrating.
		return createDefaultUserData(defaults.locale ?? 'en');
	}
}

export async function saveUserData(adapter: PersistenceAdapter, data: UserData): Promise<void> {
	const normalized = migrateUserData(data);
	await adapter.save(normalized);
}

export type UserDataImportErrorCode = 'invalid-json' | 'invalid-data' | 'unsupported-version';

export class UserDataImportError extends Error {
	readonly code: UserDataImportErrorCode;

	constructor(code: UserDataImportErrorCode, message: string) {
		super(message);
		this.name = 'UserDataImportError';
		this.code = code;
	}
}

export function exportUserData(data: UserData): string {
	return JSON.stringify(migrateUserData(data), null, 2);
}

export function importUserData(raw: string): UserData {
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		throw new UserDataImportError('invalid-json', 'Invalid user data file: not valid JSON');
	}
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
		throw new UserDataImportError('invalid-data', 'Invalid user data file: expected an object');
	}
	if ((parsed as Record<string, unknown>).version === undefined) {
		throw new UserDataImportError('invalid-data', 'Invalid user data file: missing schema version');
	}
	try {
		return migrateUserData(parsed);
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Invalid user data file';
		if (/unsupported user data version/i.test(message)) {
			throw new UserDataImportError('unsupported-version', message);
		}
		throw new UserDataImportError('invalid-data', message);
	}
}
