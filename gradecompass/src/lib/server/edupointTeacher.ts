import {
	attemptCookieLogin,
	escapeXml,
	seal,
	soapCallWithRetry,
	validateDomain,
	type EdupointSession
} from './edupoint';

export const SESSION_COOKIE_TEACHER = 'gradecompass_edupoint_teacher';

/**
 * The decompiled TeacherVUE app authenticates with plain SOAP credentials (no cookie
 * login page at all — see docs/teachervue_migration_notes.md). Districts running the
 * modern PXP2 web portal likely still expose a teacher-role cookie login page, but its
 * exact path is unconfirmed, so a couple of plausible candidates are tried first. If none
 * of them resolve to a login form, credentials are instead validated with a bare SOAP
 * call, matching what the native app actually does.
 */
export async function authenticateTeacher(domain: string, username: string, password: string) {
	try {
		return await attemptCookieLogin(domain, username, password, [
			'/PXP2_Login_Teacher.aspx?regenerateSessionId=true',
			'/PXP2_Login_Staff.aspx?regenerateSessionId=true'
		]);
	} catch (cookieError) {
		const validatedDomain = validateDomain(domain);
		const soapSession: EdupointSession = {
			domain: validatedDomain,
			cookie: '',
			userID: username,
			password,
			mode: 'soap'
		};

		try {
			await soapCallWithRetry(soapSession, 'GradeBookInitialData', {});
		} catch (soapError) {
			throw new Error(
				soapError instanceof Error
					? soapError.message
					: cookieError instanceof Error
						? cookieError.message
						: 'Could not log in to the teacher portal.'
			);
		}

		return seal(soapSession);
	}
}

/** Tries each candidate method name in turn, since the correct one is unconfirmed. */
async function soapCallAnyMethod(
	session: EdupointSession,
	methodNames: string[],
	params: Record<string, unknown> = {},
	paramXmlOverride?: string
) {
	let lastError = `Edupoint did not recognize any of: ${methodNames.join(', ')}.`;

	for (const methodName of methodNames) {
		try {
			return await soapCallWithRetry(session, methodName, params, paramXmlOverride);
		} catch (cause) {
			lastError = cause instanceof Error ? cause.message : lastError;
		}
	}

	throw new Error(lastError);
}

export async function fetchTeacherGradebook(session: EdupointSession) {
	return soapCallAnyMethod(session, ['GradeBookInitialData']);
}

export async function setTeacherScore(
	session: EdupointSession,
	params: {
		gradeBookID: string;
		studentGU: string;
		assignmentGU: string;
		score: string;
	}
) {
	return soapCallAnyMethod(session, ['GradeBookSetScore'], {
		GradeBookID: params.gradeBookID,
		StudentGU: params.studentGU,
		AssignmentGU: params.assignmentGU,
		Score: params.score
	});
}

export async function fetchTeacherAttendance(
	session: EdupointSession,
	sectionGU: string,
	date: string
) {
	return soapCallAnyMethod(session, ['TakeAttendance'], {
		SectionGU: sectionGU,
		AttendanceDate: date
	});
}

export interface TeacherAttendanceEntry {
	studentGU: string;
	code: string;
}

export async function submitTeacherAttendance(
	session: EdupointSession,
	sectionGU: string,
	date: string,
	entries: TeacherAttendanceEntry[]
) {
	const studentsXml = entries
		.map(
			(entry) =>
				`<Student StudentGU="${escapeXml(entry.studentGU)}" AttendanceCode="${escapeXml(entry.code)}"/>`
		)
		.join('');
	const paramXml = `<SectionGU>${escapeXml(sectionGU)}</SectionGU><AttendanceDate>${escapeXml(date)}</AttendanceDate><Students>${studentsXml}</Students>`;

	return soapCallAnyMethod(session, ['TakeAttendance'], {}, paramXml);
}

export interface SeatingChartSeat {
	row: number;
	col: number;
	studentGU?: string;
}

/**
 * No confirmed read method exists for seating charts in the decompiled app — only the
 * save/update shape is evidenced (`ClassInfoUpdateData`). A failed read is treated as "no
 * chart saved yet" rather than a hard error, so the teacher can still build one from
 * scratch.
 */
export async function fetchSeatingChart(session: EdupointSession, sectionGU: string) {
	try {
		return await soapCallAnyMethod(
			session,
			['GetClassInfoData', 'ClassInfoData', 'GetSeatingChartData'],
			{ SectionGU: sectionGU }
		);
	} catch {
		return undefined;
	}
}

export async function saveSeatingChart(
	session: EdupointSession,
	sectionGU: string,
	rows: number,
	cols: number,
	seats: SeatingChartSeat[]
) {
	const seatsXml = seats
		.filter((seat) => seat.studentGU !== undefined)
		.map(
			(seat) =>
				`<Seat Row="${seat.row}" Col="${seat.col}" StudentGU="${escapeXml(seat.studentGU!)}"/>`
		)
		.join('');
	const paramXml = `<ClassData SectionGU="${escapeXml(sectionGU)}"><SeatingCharts><SeatingChartDefinition Rows="${rows}" Cols="${cols}"><Seats>${seatsXml}</Seats></SeatingChartDefinition></SeatingCharts></ClassData>`;

	return soapCallAnyMethod(session, ['ClassInfoUpdateData'], {}, paramXml);
}

export async function fetchTeacherStudentInfo(session: EdupointSession, studentGU: string) {
	return soapCallAnyMethod(session, ['StudentInfo'], { StudentGU: studentGU });
}
