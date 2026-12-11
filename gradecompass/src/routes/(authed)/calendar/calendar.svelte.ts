import { loadRecord, LocalStorageKey, type RecordState } from '$lib';
import { acc } from '$lib/account.svelte';
import type { PortalCalendar } from '$lib/types/PortalCalendar';

export const calendarState: RecordState<PortalCalendar> = $state({ loaded: false });

export const loadCalendar = (forceRefresh = false) =>
	loadRecord(
		calendarState,
		() => acc.studentAccount!.calendar(),
		LocalStorageKey.calendar,
		5 * 60_000,
		forceRefresh
	);
