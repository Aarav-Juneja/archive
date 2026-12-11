import { openSession, soapEnvelopeResponse } from '$lib/server/edupoint';
import {
	fetchTeacherAttendance,
	SESSION_COOKIE_TEACHER,
	submitTeacherAttendance,
	type TeacherAttendanceEntry
} from '$lib/server/edupointTeacher';
import { error, json } from '@sveltejs/kit';

export const GET = async ({ cookies, url }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session) throw error(401, 'Edupoint session expired. Please log in again.');

	const sectionGU = url.searchParams.get('sectionGU');
	const date = url.searchParams.get('date');
	if (!sectionGU || !date) throw error(400, 'sectionGU and date are required.');

	try {
		const resultXml = await fetchTeacherAttendance(session, sectionGU, date);
		return soapEnvelopeResponse(resultXml);
	} catch (cause) {
		throw error(502, cause instanceof Error ? cause.message : 'Unable to load attendance.');
	}
};

export const POST = async ({ request, cookies }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session)
		return json({ error: 'Edupoint session expired. Please log in again.' }, { status: 401 });

	const body = (await request.json()) as {
		sectionGU?: string;
		date?: string;
		entries?: TeacherAttendanceEntry[];
	};
	if (!body.sectionGU || !body.date || !Array.isArray(body.entries)) {
		return json({ error: 'sectionGU, date, and entries are required.' }, { status: 400 });
	}

	try {
		await submitTeacherAttendance(session, body.sectionGU, body.date, body.entries);
		return json({ ok: true });
	} catch (cause) {
		return json(
			{ error: cause instanceof Error ? cause.message : 'Unable to save attendance.' },
			{ status: 502 }
		);
	}
};
