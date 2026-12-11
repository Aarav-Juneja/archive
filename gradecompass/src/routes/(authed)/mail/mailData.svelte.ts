import { loadRecord, LocalStorageKey, type RecordState } from '$lib';
import { acc } from '$lib/account.svelte';
import type { PortalMail } from '$lib/types/PortalMail';

export const mailDataState: RecordState<PortalMail> = $state({ loaded: false });

export const loadMailData = (forceRefresh = false) =>
	loadRecord(
		mailDataState,
		() => acc.studentAccount!.mailData(),
		LocalStorageKey.mailData,
		2 * 60_000,
		forceRefresh
	);
