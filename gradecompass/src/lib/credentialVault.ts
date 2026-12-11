const databaseName = 'gradecompass-credential-vault';
const storeName = 'credentials';
const recordKey = 'student';

type CredentialRecord = {
	id: string;
	domain: string;
	username: string;
	key: CryptoKey;
	iv: Uint8Array;
	ciphertext: ArrayBuffer;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function saveStoredStudentPassword(domain: string, username: string, password: string) {
	const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
		'encrypt',
		'decrypt'
	]);
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const ciphertext = await crypto.subtle.encrypt(
		{ name: 'AES-GCM', iv },
		key,
		encoder.encode(password)
	);
	await putRecord({ id: recordKey, domain, username, key, iv, ciphertext });
}

export async function loadStoredStudentPassword(domain: string, username: string) {
	const record = await getRecord();
	if (!record || record.domain !== domain || record.username !== username) return undefined;

	try {
		const plaintext = await crypto.subtle.decrypt(
			{ name: 'AES-GCM', iv: record.iv as unknown as BufferSource },
			record.key,
			record.ciphertext
		);
		return decoder.decode(plaintext);
	} catch {
		await clearStoredStudentPassword();
		return undefined;
	}
}

export async function clearStoredStudentPassword() {
	const database = await openDatabase();
	await transaction(database, 'readwrite', (store) => store.delete(recordKey));
}

function openDatabase(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(databaseName, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('Could not open browser credential storage.'));
	});
}

function getRecord(): Promise<CredentialRecord | undefined> {
	return openDatabase().then((database) =>
		transaction<CredentialRecord | undefined>(database, 'readonly', (store) => store.get(recordKey))
	);
}

function putRecord(record: CredentialRecord) {
	return openDatabase().then((database) =>
		transaction(database, 'readwrite', (store) => store.put(record))
	);
}

function transaction<T = IDBValidKey>(
	database: IDBDatabase,
	mode: IDBTransactionMode,
	operation: (store: IDBObjectStore) => IDBRequest<T>
) {
	return new Promise<T>((resolve, reject) => {
		const request = operation(database.transaction(storeName, mode).objectStore(storeName));
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('Browser credential storage failed.'));
	});
}
