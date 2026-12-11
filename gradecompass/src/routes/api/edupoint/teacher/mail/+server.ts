import { fetchMail, openSession } from '$lib/server/edupoint';
import { SESSION_COOKIE_TEACHER } from '$lib/server/edupointTeacher';
import { json } from '@sveltejs/kit';

export async function GET({ cookies, url }) {
	const session = openSession(cookies.get(SESSION_COOKIE_TEACHER));
	if (!session) return json({ error: 'Not authenticated.' }, { status: 401 });

	try {
		return json(await fetchMail(session, url.searchParams.get('messageId') ?? undefined));
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unable to load mail.';
		return json({ error: message }, { status: 502 });
	}
}
