import { loadRecord, LocalStorageKey, type RecordState } from '$lib';
import { acc } from '$lib/account.svelte';
import type { Documents } from '$lib/types/Documents';

export const documentsState: RecordState<Documents> = $state({ loaded: false });

export const loadDocuments = (forceRefresh = false) =>
	loadRecord(
		documentsState,
		() => acc.studentAccount!.documents(),
		LocalStorageKey.documents,
		15 * 60_000,
		forceRefresh
	);
