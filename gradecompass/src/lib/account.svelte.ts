import { LocalStorageKey } from '$lib';
import { StudentAccount } from '$lib/synergy';
import { loadStoredStudentPassword } from './credentialVault';

export const acc: { studentAccount?: StudentAccount } = $state({});

export const loadStudentAccount = () => {
	const token = localStorage.getItem(LocalStorageKey.token);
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

	const account = new StudentAccount(domain, username, password ?? '');
	if (!password) account.setCredentialLoader(() => loadStoredStudentPassword(domain, username));
	acc.studentAccount = account;
};
