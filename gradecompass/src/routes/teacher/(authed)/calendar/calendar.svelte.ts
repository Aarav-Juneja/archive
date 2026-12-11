import type { RecordState } from '$lib';
import { teacherAcc } from '$lib/teacherAccount.svelte';
import type { PortalCalendar } from '$lib/types/PortalCalendar';

export const teacherCalendarState: RecordState<PortalCalendar> = $state({ loaded: false });

export const loadTeacherCalendar = async (forceRefresh = false) => {
	if (teacherCalendarState.data !== undefined && !forceRefresh) return;
	if (!teacherAcc.teacherAccount) return;
	teacherCalendarState.loaded = false;
	teacherCalendarState.loading = true;
	teacherCalendarState.error = undefined;
	try {
		teacherCalendarState.data = await teacherAcc.teacherAccount.calendar();
		teacherCalendarState.lastRefresh = Date.now();
	} catch (error) {
		teacherCalendarState.error = error;
		console.error(error);
	} finally {
		teacherCalendarState.loaded = true;
		teacherCalendarState.loading = false;
	}
};
