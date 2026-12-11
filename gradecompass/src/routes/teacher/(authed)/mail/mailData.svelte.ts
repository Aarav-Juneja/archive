import type { RecordState } from '$lib';
import { teacherAcc } from '$lib/teacherAccount.svelte';
import type { PortalMail } from '$lib/types/PortalMail';

export const teacherMailDataState: RecordState<PortalMail> = $state({ loaded: false });

export const loadTeacherMailData = async (forceRefresh = false) => {
	if (teacherMailDataState.data !== undefined && !forceRefresh) return;
	if (!teacherAcc.teacherAccount) return;
	teacherMailDataState.loaded = false;
	teacherMailDataState.loading = true;
	teacherMailDataState.error = undefined;
	try {
		teacherMailDataState.data = await teacherAcc.teacherAccount.mailData();
		teacherMailDataState.lastRefresh = Date.now();
	} catch (error) {
		teacherMailDataState.error = error;
		console.error(error);
	} finally {
		teacherMailDataState.loaded = true;
		teacherMailDataState.loading = false;
	}
};
