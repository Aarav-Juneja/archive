import { loadRecord, LocalStorageKey, type RecordState } from '$lib';
import { acc } from '$lib/account.svelte';
import type { PortalAttendance } from '$lib/types/PortalAttendance';

export const attendanceState = $state({ loaded: false, error: undefined }) as RecordState<PortalAttendance> & {
	error?: unknown;
};

export const loadAttendance = async (forceRefresh = false) => {
	attendanceState.error = undefined;
	return loadRecord(
		attendanceState,
		async () => {
			try {
				return await acc.studentAccount!.attendance();
			} catch (error) {
				attendanceState.error = error;
				throw error;
			}
		},
		LocalStorageKey.attendance,
		5 * 60_000,
		forceRefresh
	);
};

export const periodsScheduledByDate: Record<string, number> = $state({});
export const missedPeriodsByDate: Record<string, number> = $state({});
const pendingScheduleDates = new Set<string>();
const pendingMissedDates = new Set<string>();
let scheduleCacheLoaded = false;
let missedCacheLoaded = false;

function loadScheduleCache() {
	if (scheduleCacheLoaded) return;
	scheduleCacheLoaded = true;
	try {
		Object.assign(
			periodsScheduledByDate,
			JSON.parse(localStorage.getItem(LocalStorageKey.attendanceSchedule) ?? '{}')
		);
	} catch {
		localStorage.removeItem(LocalStorageKey.attendanceSchedule);
	}
}

function loadMissedCache() {
	if (missedCacheLoaded) return;
	missedCacheLoaded = true;
	try {
		Object.assign(
			missedPeriodsByDate,
			JSON.parse(localStorage.getItem(LocalStorageKey.attendanceDetails) ?? '{}')
		);
	} catch {
		localStorage.removeItem(LocalStorageKey.attendanceDetails);
	}
}

export const loadPeriodsScheduled = async (dates: string[]) => {
	const { studentAccount } = acc;
	if (!studentAccount) return;
	loadScheduleCache();

	const toFetch = dates.filter(
		(date) => periodsScheduledByDate[date] === undefined && !pendingScheduleDates.has(date)
	);
	if (toFetch.length === 0) return;
	for (const date of toFetch) pendingScheduleDates.add(date);

	try {
		const result = await studentAccount.periodsScheduled(toFetch);
		Object.assign(periodsScheduledByDate, result);
		localStorage.setItem(LocalStorageKey.attendanceSchedule, JSON.stringify(periodsScheduledByDate));
	} catch (error) {
		console.error('Error loading daily schedule:', error);
	} finally {
		for (const date of toFetch) pendingScheduleDates.delete(date);
	}
};

export const loadMissedPeriods = async (dates: string[]) => {
	const { studentAccount } = acc;
	if (!studentAccount) return;
	loadMissedCache();
	const toFetch = dates.filter(
		(date) => missedPeriodsByDate[date] === undefined && !pendingMissedDates.has(date)
	);
	if (!toFetch.length) return;
	for (const date of toFetch) pendingMissedDates.add(date);
	try {
		const worker = async () => {
			while (toFetch.length) {
				const date = toFetch.pop();
				if (date) missedPeriodsByDate[date] = await studentAccount.missedPeriods(date);
			}
		};
		await Promise.all(Array.from({ length: Math.min(3, toFetch.length) }, worker));
		localStorage.setItem(LocalStorageKey.attendanceDetails, JSON.stringify(missedPeriodsByDate));
	} catch (error) {
		console.error('Error loading daily attendance details:', error);
	} finally {
		for (const date of dates) pendingMissedDates.delete(date);
	}
};
