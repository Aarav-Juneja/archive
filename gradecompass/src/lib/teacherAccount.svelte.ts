import { TeacherLocalStorageKey } from '$lib/teacher';
import { DemoTeacherAccount } from '$lib/teacher/demoAccount';
import { TeacherAccount } from '$lib/teacher/synergy';

export const teacherAcc: { teacherAccount?: TeacherAccount } = $state({});

export const loadTeacherAccount = () => {
	if (localStorage.getItem(TeacherLocalStorageKey.demo) === 'true') {
		teacherAcc.teacherAccount = new DemoTeacherAccount();
		return;
	}

	const token = localStorage.getItem(TeacherLocalStorageKey.token);
	if (token === null) return;

	const {
		username,
		password,
		domain
	}: {
		username: string;
		password?: string;
		domain: string;
	} = JSON.parse(token);

	teacherAcc.teacherAccount = new TeacherAccount(
		domain,
		username,
		password ?? sessionStorage.getItem(TeacherLocalStorageKey.password) ?? ''
	);
};
