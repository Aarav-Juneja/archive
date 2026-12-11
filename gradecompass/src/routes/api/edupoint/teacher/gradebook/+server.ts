import { openSession, soapEnvelopeResponse } from '$lib/server/edupoint';
import {
	fetchTeacherGradebook,
	SESSION_COOKIE_TEACHER,
	setTeacherScore
} from '$lib/server/edupointTeacher';
import { error, json } from '@sveltejs/kit';

export const GET = async ({ cookies }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session) throw error(401, 'Edupoint session expired. Please log in again.');

	try {
		const resultXml = await fetchTeacherGradebook(session);
		return soapEnvelopeResponse(resultXml);
	} catch (cause) {
		throw error(502, cause instanceof Error ? cause.message : 'Unable to load the gradebook.');
	}
};

export const POST = async ({ request, cookies }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session)
		return json({ error: 'Edupoint session expired. Please log in again.' }, { status: 401 });

	const body = (await request.json()) as {
		gradeBookID?: string;
		studentGU?: string;
		assignmentGU?: string;
		score?: string;
	};
	if (!body.gradeBookID || !body.studentGU || !body.assignmentGU || body.score === undefined) {
		return json(
			{ error: 'gradeBookID, studentGU, assignmentGU, and score are required.' },
			{ status: 400 }
		);
	}

	try {
		await setTeacherScore(session, {
			gradeBookID: body.gradeBookID,
			studentGU: body.studentGU,
			assignmentGU: body.assignmentGU,
			score: body.score
		});
		return json({ ok: true });
	} catch (cause) {
		return json(
			{ error: cause instanceof Error ? cause.message : 'Unable to save the score.' },
			{ status: 502 }
		);
	}
};
