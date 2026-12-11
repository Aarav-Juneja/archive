#!/usr/bin/env bun

import { readFile } from 'node:fs/promises';
import {
	authenticate,
	fetchAttendance,
	fetchCalendar,
	fetchDaySchedule,
	fetchDocuments,
	fetchGradebook,
	fetchGradebookPage,
	fetchMail,
	openSession
} from '../src/lib/server/edupoint';

const domain = process.env.EDUPOINT_DOMAIN ?? 'ca-pleas-psv.edupoint.com';
const credentialDirectory = new URL('../mobile_apk/', import.meta.url);
const username = (await readFile(new URL('.user', credentialDirectory), 'utf8')).trim();
const password = (await readFile(new URL('.pass', credentialDirectory), 'utf8')).trim();

const sealed = await authenticate(domain, username, password);
const session = openSession(sealed);
if (!session) throw new Error('The web login did not create a readable session.');

const checks: Array<[string, () => Promise<unknown>]> = [
	['attendance', () => fetchAttendance(session)],
	['calendar', () => fetchCalendar(session)],
	['schedule', () => fetchDaySchedule(session, new Date().toISOString().slice(0, 10))],
	['documents', () => fetchDocuments(session)],
	['gradebook-page', () => fetchGradebookPage(session)],
	['gradebook', () => fetchGradebook(session)],
	['mail', () => fetchMail(session)]
];

let failed = false;
for (const [name, check] of checks) {
	try {
		await check();
		console.log(`${name}: ok`);
	} catch (error) {
		failed = true;
		console.log(`${name}: failed (${error instanceof Error ? error.message : String(error)})`);
	}
}

if (failed) process.exitCode = 1;
