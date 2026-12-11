import type { RecordState } from '$lib';
import { teacherAcc } from '$lib/teacherAccount.svelte';
import type { TeacherGradebookResult } from '$lib/types/TeacherGradebook';

export const teacherGradebookState: RecordState<TeacherGradebookResult> = $state({ loaded: false });

export const loadTeacherGradebook = async (forceRefresh = false) => {
	if (teacherGradebookState.data !== undefined && !forceRefresh) return;
	if (!teacherAcc.teacherAccount) return;
	teacherGradebookState.loaded = false;
	teacherGradebookState.loading = true;
	teacherGradebookState.error = undefined;
	try {
		teacherGradebookState.data = await teacherAcc.teacherAccount.gradebook();
		teacherGradebookState.lastRefresh = Date.now();
	} catch (error) {
		teacherGradebookState.error = error;
		console.error(error);
	} finally {
		teacherGradebookState.loaded = true;
		teacherGradebookState.loading = false;
	}
};
