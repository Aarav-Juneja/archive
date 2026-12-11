import { SESSION_MAX_AGE } from '$lib/server/edupoint';
import { authenticateTeacher, SESSION_COOKIE_TEACHER } from '$lib/server/edupointTeacher';
import { json } from '@sveltejs/kit';

export const POST = async ({ request, cookies, url }) => {
	try {
		const body = (await request.json()) as {
			domain?: string;
			username?: string;
			password?: string;
		};
		if (!body.domain || !body.username || !body.password) {
			return json({ error: 'Domain, username, and password are required.' }, { status: 400 });
		}

		const session = await authenticateTeacher(body.domain, body.username, body.password);
		cookies.set(SESSION_COOKIE_TEACHER, session, {
			httpOnly: true,
			secure: url.protocol === 'https:',
			sameSite: 'lax',
			path: '/',
			maxAge: SESSION_MAX_AGE
		});
		return json({ ok: true });
	} catch (error) {
		return json(
			{ error: error instanceof Error ? error.message : 'Edupoint login failed.' },
			{ status: 401 }
		);
	}
};
