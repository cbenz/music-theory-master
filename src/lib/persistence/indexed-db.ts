import type { PersistenceAdapter } from '../domain/persistence';
import type { UserData } from '../domain/types';

export const INDEXED_DB_NAME = 'music-theory-master-v3';
export const INDEXED_DB_STORE = 'documents';
export const INDEXED_DB_DOCUMENT_KEY = 'user-data-v3';

export function createIndexedDbAdapter(databaseName: string = INDEXED_DB_NAME): PersistenceAdapter {
	let databasePromise: Promise<IDBDatabase> | undefined;

	function openDatabase(): Promise<IDBDatabase> {
		if (!databasePromise) {
			databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
				if (typeof indexedDB === 'undefined') {
					reject(new Error('IndexedDB is unavailable in this environment'));
					return;
				}
				const request = indexedDB.open(databaseName, 1);
				request.onupgradeneeded = () => {
					const database = request.result;
					if (!database.objectStoreNames.contains(INDEXED_DB_STORE)) {
						database.createObjectStore(INDEXED_DB_STORE);
					}
				};
				request.onsuccess = () => resolve(request.result);
				request.onerror = () =>
					reject(request.error ?? new Error('Failed to open the local database'));
				request.onblocked = () => reject(new Error('Opening the local database was blocked'));
			});
		}
		return databasePromise;
	}

	async function withStore<T>(
		mode: IDBTransactionMode,
		run: (store: IDBObjectStore) => IDBRequest<T>
	): Promise<T> {
		const database = await openDatabase();
		return new Promise<T>((resolve, reject) => {
			const transaction = database.transaction(INDEXED_DB_STORE, mode);
			const request = run(transaction.objectStore(INDEXED_DB_STORE));
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error ?? new Error('Local database request failed'));
			transaction.onerror = () =>
				reject(transaction.error ?? new Error('Local database transaction failed'));
			transaction.onabort = () =>
				reject(transaction.error ?? new Error('Local database transaction aborted'));
		});
	}

	return {
		async load() {
			const result = await withStore<unknown>('readonly', (store) =>
				store.get(INDEXED_DB_DOCUMENT_KEY)
			);
			return result ?? null;
		},
		async save(document: UserData) {
			const database = await openDatabase();
			await new Promise<void>((resolve, reject) => {
				const transaction = database.transaction(INDEXED_DB_STORE, 'readwrite');
				transaction
					.objectStore(INDEXED_DB_STORE)
					.put(structuredClone(document), INDEXED_DB_DOCUMENT_KEY);
				transaction.oncomplete = () => resolve();
				transaction.onerror = () =>
					reject(transaction.error ?? new Error('Local database transaction failed'));
				transaction.onabort = () =>
					reject(transaction.error ?? new Error('Local database transaction aborted'));
			});
		},
		async clear() {
			await withStore('readwrite', (store) => store.delete(INDEXED_DB_DOCUMENT_KEY));
		}
	};
}
