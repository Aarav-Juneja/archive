import { loadRecord, LocalStorageKey, type RecordState } from '$lib';
import { acc } from '$lib/account.svelte';
import type { StudentInfo } from '$lib/types/StudentInfo';

export const studentInfoState: RecordState<StudentInfo> = $state({ loaded: false });

export const loadStudentInfo = (forceRefresh = false) =>
	loadRecord(
		studentInfoState,
		() => acc.studentAccount!.studentInfo(),
		LocalStorageKey.studentInfo,
		60 * 60_000,
		forceRefresh
	);
