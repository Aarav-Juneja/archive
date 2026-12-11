import { SESSION_COOKIE_TEACHER } from '$lib/server/edupointTeacher';
import { json } from '@sveltejs/kit';

export const POST = ({ cookies }) => {
	cookies.delete(SESSION_COOKIE_TEACHER, { path: '/' });
	return json({ ok: true });
};
