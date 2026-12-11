let redirecting = false;

/** Only call for an authentication failure, never for transport or server errors. */
export function expireSession() {
	if (typeof window === 'undefined' || redirecting) return;
	const teacher = window.location.pathname.startsWith('/teacher/');
	const loginPath = teacher ? '/teacher/login' : '/login';
	if (window.location.pathname === loginPath) return;
	redirecting = true;
	// A full navigation also discards account objects and private data held in memory.
	if (teacher) {
		localStorage.removeItem('teacherToken');
		localStorage.removeItem('teacherDemo');
		sessionStorage.removeItem('teacherPassword');
	} else {
		for (const key of [
			'token',
			'gradebook4',
			'seenAssignmentIDs',
			'attendance',
			'attendanceSchedule',
			'attendanceDetails',
			'calendar',
			'documents',
			'mailData',
			'studentInfo'
		])
			localStorage.removeItem(key);
	}
	window.location.replace(`${loginPath}?reason=session-expired`);
}

export class SessionExpiredError extends Error {
	constructor() {
		super('Your session has expired. Please log in again.');
		this.name = 'SessionExpiredError';
		expireSession();
	}
}
