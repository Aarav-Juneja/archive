import { openSession, soapEnvelopeResponse } from '$lib/server/edupoint';
import { fetchTeacherStudentInfo, SESSION_COOKIE_TEACHER } from '$lib/server/edupointTeacher';
import { error } from '@sveltejs/kit';

export const GET = async ({ cookies, url }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session) throw error(401, 'Edupoint session expired. Please log in again.');

	const studentGU = url.searchParams.get('studentGU');
	if (!studentGU) throw error(400, 'studentGU is required.');

	try {
		const resultXml = await fetchTeacherStudentInfo(session, studentGU);
		return soapEnvelopeResponse(resultXml);
	} catch (cause) {
		throw error(502, cause instanceof Error ? cause.message : 'Unable to load student info.');
	}
};
