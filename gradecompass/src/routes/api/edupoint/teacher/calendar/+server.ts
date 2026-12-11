import { fetchCalendar, openSession } from '$lib/server/edupoint';
import { SESSION_COOKIE_TEACHER } from '$lib/server/edupointTeacher';
import { json } from '@sveltejs/kit';

export async function GET({ cookies }) {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session) return json({ error: 'Not authenticated.' }, { status: 401 });

	try {
		return json(await fetchCalendar(session));
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unable to load calendar.';
		return json({ error: message }, { status: 502 });
	}
}
