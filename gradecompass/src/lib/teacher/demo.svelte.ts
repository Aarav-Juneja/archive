import { browser } from '$app/environment';
import { goto } from '$app/navigation';
import { TeacherLocalStorageKey } from '$lib/teacher';
import { teacherAcc } from '$lib/teacherAccount.svelte';
import { DemoTeacherAccount } from './demoAccount';

export const teacherDemoState: { enabled: boolean } = $state({
	enabled: browser && localStorage.getItem(TeacherLocalStorageKey.demo) === 'true'
});

export function openTeacherDemo() {
	teacherDemoState.enabled = true;
	localStorage.setItem(TeacherLocalStorageKey.demo, 'true');
	localStorage.setItem(
		TeacherLocalStorageKey.token,
		JSON.stringify({ username: 'demo.teacher', domain: 'grades.aaravjuneja.com' })
	);

	teacherAcc.teacherAccount = new DemoTeacherAccount();

	void goto('/teacher/gradebook');
}

export function closeTeacherDemo() {
	teacherDemoState.enabled = false;
	localStorage.removeItem(TeacherLocalStorageKey.demo);
	localStorage.removeItem(TeacherLocalStorageKey.token);
	teacherAcc.teacherAccount = undefined;

	void goto('/teacher/login');
}
