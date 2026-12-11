import { openSession, soapEnvelopeResponse } from '$lib/server/edupoint';
import {
	fetchSeatingChart,
	saveSeatingChart,
	SESSION_COOKIE_TEACHER,
	type SeatingChartSeat
} from '$lib/server/edupointTeacher';
import { error, json } from '@sveltejs/kit';

export const GET = async ({ cookies, url }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session) throw error(401, 'Edupoint session expired. Please log in again.');

	const sectionGU = url.searchParams.get('sectionGU');
	if (!sectionGU) throw error(400, 'sectionGU is required.');

	const resultXml = await fetchSeatingChart(session, sectionGU);
	if (resultXml === undefined) return json({ chart: null });
	return soapEnvelopeResponse(resultXml);
};

export const POST = async ({ request, cookies }) => {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session)
		return json({ error: 'Edupoint session expired. Please log in again.' }, { status: 401 });

	const body = (await request.json()) as {
		sectionGU?: string;
		rows?: number;
		cols?: number;
		seats?: SeatingChartSeat[];
	};
	if (!body.sectionGU || !body.rows || !body.cols || !Array.isArray(body.seats)) {
		return json({ error: 'sectionGU, rows, cols, and seats are required.' }, { status: 400 });
	}

	try {
		await saveSeatingChart(session, body.sectionGU, body.rows, body.cols, body.seats);
		return json({ ok: true });
	} catch (cause) {
		return json(
			{ error: cause instanceof Error ? cause.message : 'Unable to save the seating chart.' },
			{ status: 502 }
		);
	}
};
