import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const SESSION_COOKIE = 'gradecompass_edupoint';
const SESSION_MAX_AGE = 60 * 60;
const sessionKey = randomBytes(32);

export type EdupointSession = {
	domain: string;
	cookie: string;
	// Credentials are sealed into the HttpOnly cookie, never persisted server-side.
	userID: string;
	password: string;
	// Set when a cookie-login form could not be found for this role (e.g. teacher
	// portals where the login page path is unconfirmed) and credentials were instead
	// validated with a bare SOAP call. Callers should not expect `cookie` to be usable.
	mode?: 'cookie' | 'soap';
};

export type CookieJar = Map<string, string>;

export { SESSION_COOKIE, SESSION_MAX_AGE };

/** Keeps teacher-service responses compatible with the existing XML consumers. */
export function soapEnvelopeResponse(resultXml: string) {
	const envelope = `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><ProcessWebServiceRequestResponse xmlns="http://edupoint.com/webservices/"><ProcessWebServiceRequestResult>${resultXml
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(
			/>/g,
			'&gt;'
		)}</ProcessWebServiceRequestResult></ProcessWebServiceRequestResponse></soap:Body></soap:Envelope>`;
	return new Response(envelope, {
		headers: { 'Content-Type': 'application/soap+xml; charset=utf-8', 'Cache-Control': 'no-store' }
	});
}

export function validateDomain(input: string) {
	const domain = input.trim().toLowerCase();
	if (
		!/^[a-z0-9.-]+$/.test(domain) ||
		(!domain.endsWith('.edupoint.com') && domain !== 'edupoint.com')
	) {
		throw new Error('Enter a valid Edupoint district domain, such as district-psv.edupoint.com.');
	}
	return domain;
}

export async function authenticate(domain: string, username: string, password: string) {
	return attemptCookieLogin(domain, username, password, [
		'/PXP2_Login_Student.aspx?regenerateSessionId=true'
	]);
}

/**
 * Tries each candidate login page path in order and submits the first login form found.
 * Used directly by the student flow (single known path) and by the teacher flow, which
 * has no confirmed login page and must probe a few candidates.
 */
export async function attemptCookieLogin(
	domain: string,
	username: string,
	password: string,
	loginPaths: string[]
) {
	const validatedDomain = validateDomain(domain);
	let lastError: unknown;

	for (const path of loginPaths) {
		try {
			const jar: CookieJar = new Map();
			const loginUrl = `https://${validatedDomain}${path}`;
			const loginPage = await requestWithCookies(loginUrl, jar);
			const form = extractLoginForm(loginPage.body, loginPage.url);

			form.values.set('ctl00$MainContent$username', username);
			form.values.set('ctl00$MainContent$password', password);
			form.values.set('ctl00$MainContent$Submit1', 'Login');

			const result = await requestWithCookies(form.action, jar, {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: form.values
			});

			if (isLoginPage(result.body, result.url)) {
				throw new Error(extractLoginError(result.body) ?? 'Edupoint rejected the login.');
			}

			return seal({
				domain: validatedDomain,
				cookie: serializeCookies(jar),
				userID: username,
				password,
				mode: 'cookie'
			});
		} catch (cause) {
			lastError = cause;
		}
	}

	throw lastError instanceof Error
		? lastError
		: new Error('Could not find an Edupoint login form.');
}

export function openSession(value: string | undefined) {
	if (!value) return undefined;
	try {
		return unseal(value);
	} catch {
		return undefined;
	}
}

export async function fetchAttendance(session: EdupointSession) {
	const url = `https://${validateDomain(session.domain)}/PXP2_Attendance.aspx?AGU=0`;
	const result = await requestWithCookies(url, parseCookies(session.cookie));
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');
	if (!result.body.includes('attendance'))
		throw new Error('Edupoint returned an unexpected attendance page.');

	return parseAttendance(result.body);
}

/**
 * Not every period meets every day (e.g. an A/B block rotation) — the attendance page's
 * own data has no per-day period breakdown, so the actual daily schedule has to come from
 * the DayContent web method the Class Schedule page uses internally.
 */
export async function fetchDaySchedule(session: EdupointSession, isoDate: string) {
	const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) throw new Error('Invalid date.');
	const [, year, month, day] = match;

	const url = `https://${validateDomain(session.domain)}/Service/PXP2WebCommonService.asmx/DayContent`;
	const result = await requestWithCookies(url, parseCookies(session.cookie), {
		method: 'POST',
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
		body: JSON.stringify({ date: `${month}/${day}/${year}` })
	});
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');

	let inner: any;
	try {
		inner = JSON.parse(JSON.parse(result.body).d);
	} catch {
		throw new Error('Edupoint returned an unreadable schedule response.');
	}

	// DayContent silently rolls forward to the next school day instead of returning zero
	// classes when the requested date has no school (weekends, holidays). Only trust the
	// class count when the response actually matches the date that was asked for.
	const returnedDate = new Date(String(inner?.date ?? ''));
	if (
		Number.isNaN(returnedDate.getTime()) ||
		returnedDate.getFullYear() !== Number(year) ||
		returnedDate.getMonth() + 1 !== Number(month) ||
		returnedDate.getDate() !== Number(day)
	) {
		return 0;
	}

	const classes = inner?.schools?.[0]?.classes;
	return Array.isArray(classes) ? classes.length : 0;
}

export async function fetchCalendar(session: EdupointSession) {
	const url = `https://${validateDomain(session.domain)}/PXP2_Calendar.aspx?AGU=0`;
	const result = await requestWithCookies(url, parseCookies(session.cookie));
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');

	const match = result.body.match(/PXP\.CalendarData\s*=\s*(\{[\s\S]*?\});/i);
	if (!match?.[1]) throw new Error('Edupoint returned an unexpected calendar page.');

	const payload = JSON.parse(match[1]);
	return {
		events: Array.isArray(payload.events)
			? payload.events.map((event: any) => ({
					id: String(event.eventGU ?? `${event.date}-${event.title}`),
					title: String(event.title ?? ''),
					description: event.description == null ? undefined : String(event.description),
					details: event.details == null ? undefined : String(event.details),
					date: String(event.date ?? ''),
					time: event.time == null ? undefined : String(event.time),
					classId: event.classGUID == null ? undefined : String(event.classGUID).toLowerCase(),
					eventType: typeof event.eventType === 'number' ? event.eventType : undefined
				}))
			: [],
		// "Section" filters double as the class list — the only place the portal names each
		// class alongside the classGUID that assignment/assessment events are tagged with.
		classes: Array.isArray(payload.filters)
			? payload.filters
					.filter((filter: any) => filter.filterType === 1 && typeof filter.classGUID === 'string')
					.map((filter: any) => ({
						id: String(filter.classGUID).toLowerCase(),
						name: String(filter.filterName ?? filter.classGUID)
					}))
			: []
	};
}

export async function fetchGradebookPage(session: EdupointSession) {
	const url = `https://${validateDomain(session.domain)}/PXP2_Gradebook.aspx?AGU=0`;
	const result = await requestWithCookies(url, parseCookies(session.cookie));
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');

	let reportPeriodCount = 0;
	const focusData = result.body.match(/PXP\.GBFocusData\s*=\s*(\{[\s\S]*?\});/i)?.[1];
	if (focusData) {
		try {
			const parsed = JSON.parse(focusData);
			reportPeriodCount = Array.isArray(parsed.GradingPeriods) ? parsed.GradingPeriods.length : 0;
		} catch {
			// The page can still be rendered when metadata is not valid JSON.
		}
	}

	return { empty: parseWebGradebookCourses(result.body).length === 0, reportPeriodCount };
}

export async function fetchGradebook(session: EdupointSession, reportPeriod?: number) {
	const url = `https://${validateDomain(session.domain)}/PXP2_Gradebook.aspx?AGU=0`;
	const result = await requestWithCookies(url, parseCookies(session.cookie));
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');

	const courses = parseWebGradebookCourses(result.body);
	if (courses.length === 0)
		throw new Error('Edupoint returned a gradebook page without any course rows.');
	const gradingPeriods = parseWebGradebookPeriods(result.body);
	const selectedPeriod = gradingPeriods[reportPeriod ?? 0];
	if (selectedPeriod) {
		for (const course of courses) {
			if (!course.focus) continue;
			course.focus = {
				...course.focus,
				parameters: {
					...course.focus.parameters,
					gradePeriodGU: selectedPeriod.gradePeriodGU,
					markPeriodGU: selectedPeriod.markPeriodGU
				}
			};
		}
	}

	const assignments = new Map<string, WebGradebookCourseData>();
	for (const course of courses) {
		if (!course.focus) continue;
		try {
			const data = await fetchWebGradebookAssignments(session, course.focus);
			assignments.set(course.id, data);
			if (data.mark) course.mark = data.mark;
			if (data.percentage !== undefined) course.percentage = data.percentage;
		} catch {
			// Keep the course mark if its assignment view is unavailable.
		}
	}

	return createGradebookXml(result.body, courses, reportPeriod, assignments);
}

type WebGradebookCourse = {
	id: string;
	name: string;
	period: string;
	room: string;
	teacher: string;
	mark: string;
	percentage: string;
	focus?: { control: string; parameters: Record<string, unknown> };
};

type WebGradebookAssignment = {
	id: string;
	title: string;
	type: string;
	date: string;
	dueDate: string;
	points: string;
	pointsPossible: string;
	hasScore: boolean;
	grade: string;
	notes: string;
};

type WebGradebookCategory = {
	name: string;
	weight: string;
	points: string;
	pointsPossible: string;
	mark: string;
};

type WebGradebookCourseData = {
	assignments: WebGradebookAssignment[];
	categories: WebGradebookCategory[];
	mark?: string;
	percentage?: string;
};

type WebGradebookPeriod = {
	name: string;
	index: number;
	gradePeriodGU: string;
	markPeriodGU: string;
};

/**
 * The current StudentVUE web portal renders the grade rows into HTML. Its old
 * Gradebook SOAP method now returns D5518-00, so keep the transport server-side
 * and adapt only the stable fields the existing grades UI consumes.
 */
function parseWebGradebookCourses(html: string): WebGradebookCourse[] {
	const headers = [...html.matchAll(/<div\b[^>]*\bgb-class-header\b[^>]*>/gi)];
	return headers.flatMap((header, index) => {
		const start = header.index ?? 0;
		const end = headers[index + 1]?.index ?? html.length;
		const block = html.slice(start, end);
		const id = readAttribute(header[0], 'data-guid');
		const title = clean(block.match(/class="[^"]*\bcourse-title\b[^"]*"[^>]*>([\s\S]*?)<\/button>/i)?.[1]);
		if (!id || !title) return [];

		// StudentVUE can use lettered schedule periods (for example, "C: mech")
		// as well as numeric periods.
		const periodMatch = title.match(/^([A-Za-z0-9]+)\s*:\s*(.*)$/);
		const name = (periodMatch?.[2] ?? title).trim();
		const mark = clean(block.match(/<span\s+class="mark"[^>]*>([\s\S]*?)<\/span>/i)?.[1]) || 'N/A';
		const score = clean(block.match(/<span\s+class="score"[^>]*>([\s\S]*?)<\/span>/i)?.[1]);
	const percentage = score.match(/-?\d+(?:\.\d+)?/)?.[0] ?? '';
		const teacher = clean(block.match(/class="pxp-contact-info"[^>]*>([\s\S]*?)<\/span>/i)?.[1]);
		const room = clean(block.match(/class="teacher-room[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1]).replace(/^Room:\s*/i, '');
		let focus: WebGradebookCourse['focus'];
		const titleButton = block.match(/<button\b[^>]*\bcourse-title\b[^>]*>/i)?.[0] ?? '';
		const focusValue = readAttribute(titleButton, 'data-focus');
		if (focusValue) {
			try {
				const parsed = JSON.parse(decode(focusValue));
				if (parsed.LoadParams?.ControlName && parsed.FocusArgs) {
					focus = { control: String(parsed.LoadParams.ControlName), parameters: parsed.FocusArgs };
				}
			} catch {
				// A malformed focus payload should not hide the course mark.
			}
		}

		return [{ id, name, period: periodMatch?.[1] ?? '', room, teacher, mark, percentage, focus }];
	});
}

async function fetchWebGradebookAssignments(
	session: EdupointSession,
	focus: NonNullable<WebGradebookCourse['focus']>
): Promise<WebGradebookCourseData> {
	const base = `https://${validateDomain(session.domain)}`;
	const jar = parseCookies(session.cookie);
	const headers = {
		'Content-Type': 'application/json; charset=UTF-8',
		CURRENT_WEB_PORTAL: 'StudentVUE',
		WINDOW_ID: ''
	};
	const loadControl = await requestWithCookies(`${base}/service/PXP2Communication.asmx/LoadControl`, jar, {
		method: 'POST',
		headers,
		body: JSON.stringify({ request: { control: focus.control, parameters: focus.parameters } })
	});
	if (loadControl.status !== 200) throw new Error('Edupoint rejected the gradebook class view.');

	const response = await requestWithCookies(`${base}/api/GB/ClientSideData/Transfer`, jar, {
		method: 'POST',
		headers,
		body: JSON.stringify({
			FriendlyName: 'pxp.course.content.items',
			Method: 'LoadWithOptions',
			Async: false,
			Parameters: JSON.stringify({
				loadOptions: {
					sort: [{ selector: 'due_date', desc: true }],
					group: [{ Selector: 'Week', desc: false }],
					requireTotalCount: true,
					userData: {}
				},
				clientState: {}
			})
		})
	});
	if (response.status !== 200) throw new Error('Edupoint returned no assignment data.');

	const payload = JSON.parse(response.body);
	const groups = payload.responseData?.data;
	const items = Array.isArray(groups)
		? groups.flatMap((group: any) => (Array.isArray(group.items) ? group.items : []))
		: [];
	const itemById = new Map(
		items.flatMap((item: any) =>
			[String(item.id ?? ''), String(item.itemID ?? '')]
				.filter(Boolean)
				.map((id) => [id, item] as const)
		)
	);

	const classDataResponse = await requestWithCookies(`${base}/api/GB/ClientSideData/Transfer`, jar, {
		method: 'POST',
		headers,
		body: JSON.stringify({
			FriendlyName: 'genericdata.classdata',
			Method: 'GetClassData',
			Async: false,
			Parameters: '{}'
		})
	});
	if (classDataResponse.status !== 200) throw new Error('Edupoint returned no class grade data.');

	const classData = JSON.parse(classDataResponse.body);
	const measureTypes = new Map<string, string>(
		(Array.isArray(classData.measureTypes) ? classData.measureTypes : []).map((measure: any) => [
			String(measure.id),
			String(measure.name ?? '')
		])
	);
	const gradesByMeasure = new Map<string, any>(
		(Array.isArray(classData.measureTypeGrades) ? classData.measureTypeGrades : []).map((grade: any) => [
			String(grade.measureTypeId),
			grade
		])
	);
	const assignments = (Array.isArray(classData.assignments) ? classData.assignments : []).map(
		(item: any) => {
			const content = itemById.get(String(item.gradeBookId)) ?? {};
			const hasScore = item.score !== null && item.score !== undefined && String(item.score) !== '';
			const categoryId = Number(item.gradeBookCategoryId);
			return {
				id: String(item.gradeBookId ?? item.resultID ?? ''),
				title: decode(String(content.title ?? item.title ?? '')),
				type: measureTypes.get(String(item.measureTypeId)) ?? decode(String(content.assignmentType ?? '')),
				date: String(content.date ?? item.dueDate ?? ''),
				dueDate: String(item.dueDate ?? content.due_date ?? ''),
				points: hasScore ? String(item.score) : '',
				pointsPossible: item.pointsPossible == null ? '' : String(item.pointsPossible),
				hasScore,
				grade: decode(String(content.gradeMark ?? '')),
				notes: `${categoryId === 3 ? '(Not For Grading) ' : ''}${decode(String(item.publicNote ?? content.publicNote ?? content.commentText ?? ''))}`
			};
		}
	);
	const categories = [...measureTypes.entries()].map(([measureId, name]) => {
		const grade = gradesByMeasure.get(measureId);
		return {
			name,
			weight: grade ? String(grade.measureTypeWeight ?? '') : '',
			points: grade ? String(grade.points ?? '') : '',
			pointsPossible: grade ? String(grade.pointsPossible ?? '') : '',
			mark: grade ? String(grade.calculatedMark ?? '') : ''
		};
	});
	const classGrade = Array.isArray(classData.classGrades) ? classData.classGrades[0] : undefined;

	return {
		assignments,
		categories,
		mark: classGrade?.calculatedMark ? String(classGrade.calculatedMark) : 'N/A',
		percentage:
			classGrade?.totalWeightedPercentage == null
				? ''
				: String(classGrade.totalWeightedPercentage)
	};
}

function xmlAttribute(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

function createGradebookXml(
	html: string,
	courses: WebGradebookCourse[],
	requestedIndex?: number,
	assignments = new Map<string, WebGradebookCourseData>()
) {
	let gradingPeriods = parseWebGradebookPeriods(html).map(({ name, index }) => ({ name, index }));
	if (gradingPeriods.length === 0) gradingPeriods = [{ name: 'Current Grades', index: 0 }];

	const activeIndex = Math.min(
		Math.max(requestedIndex ?? 0, 0),
		gradingPeriods.length - 1
	);
	const periods = gradingPeriods
		.map(
			(period) =>
				`<ReportPeriod GradePeriod="${xmlAttribute(period.name)}" Index="${period.index}" StartDate="" EndDate=""/>`
		)
		.join('');
	const courseXml = courses
		.map((course) => {
			const courseData = assignments.get(course.id) ?? { assignments: [], categories: [] };
			const assignmentXml = courseData.assignments
				.filter((assignment) => assignment.id && assignment.title)
				.map(
					(assignment) =>
						`<Assignment GradebookID="${xmlAttribute(assignment.id)}" Measure="${xmlAttribute(assignment.title)}" Type="${xmlAttribute(assignment.type)}" Date="${xmlAttribute(assignment.date)}" DueDate="${xmlAttribute(assignment.dueDate)}"${assignment.hasScore ? ` Score="${xmlAttribute(assignment.points)}" ScoreCalValue="${xmlAttribute(assignment.points)}"` : ''} ScoreMaxValue="${xmlAttribute(assignment.pointsPossible)}" DisplayScore="${xmlAttribute(assignment.hasScore ? assignment.grade || assignment.points : 'Not Graded')}" ScoreType="Raw Score" Points="${xmlAttribute(assignment.hasScore && assignment.pointsPossible ? `${assignment.points} / ${assignment.pointsPossible}` : assignment.pointsPossible ? `${assignment.pointsPossible} Points Possible` : 'Points Possible')}"${assignment.hasScore ? ` Point="${xmlAttribute(assignment.points)}"` : ''} PointPossible="${xmlAttribute(assignment.pointsPossible)}" Notes="${xmlAttribute(assignment.notes)}" TeacherID="" StudentID="" MeasureDescription="" HasDropBox="false" DropStartDate="" DropEndDate=""/>`
				)
				.join('');
			const categoryXml = courseData.categories
				.filter((category) => category.name)
				.map((category) => {
					const percentage = Number(category.pointsPossible)
						? (Number(category.points) / Number(category.pointsPossible)) * 100
						: 0;
					const weighted = (percentage * Number(category.weight)) / 100;
					return `<AssignmentGradeCalc Type="${xmlAttribute(category.name)}" Weight="${xmlAttribute(category.weight)}" Points="${xmlAttribute(category.points)}" PointsPossible="${xmlAttribute(category.pointsPossible)}" WeightedPct="${xmlAttribute(String(weighted))}" CalculatedMark="${xmlAttribute(category.mark)}"/>`;
				})
				.join('');
			return `<Course Period="${xmlAttribute(course.period)}" Title="${xmlAttribute(course.name)}" CourseName="${xmlAttribute(course.name)}" CourseID="${xmlAttribute(course.id)}" Room="${xmlAttribute(course.room)}" Staff="${xmlAttribute(course.teacher)}" StaffEMail="" StaffGU="" ImageType="" HighlightPercentageCutOffForProgressBar="0" UsesRichContent="false"><Marks><Mark MarkName="${xmlAttribute(course.mark)}" ShortMarkName="${xmlAttribute(course.mark)}" CalculatedScoreString="${xmlAttribute(course.mark)}" CalculatedScoreRaw="${xmlAttribute(course.percentage)}"><GradeCalculationSummary>${categoryXml}</GradeCalculationSummary><Assignments>${assignmentXml}</Assignments></Mark></Marks></Course>`;
		})
		.join('');
	const active = gradingPeriods[activeIndex] ?? { name: 'Current Grades', index: 0 };
	return `<Gradebook Type="" ErrorMessage="" HideStandardGraphInd="false" HideMarksColumnElementary="false" HidePointsColumnElementary="false" HidePercentSecondary="false" DisplayStandardsData="false" GBStandardsTabDefault="false"><ReportingPeriods>${periods}</ReportingPeriods><ReportingPeriod GradePeriod="${xmlAttribute(active.name)}" Index="${active.index}" StartDate="" EndDate=""/><Courses>${courseXml}</Courses></Gradebook>`;
}

function parseWebGradebookPeriods(html: string): WebGradebookPeriod[] {
	const raw = html.match(/PXP\.GBFocusData\s*=\s*(\{[\s\S]*?\});/i)?.[1];
	if (!raw) return [];

	try {
		const parsed = JSON.parse(raw);
		return (Array.isArray(parsed.GradingPeriods) ? parsed.GradingPeriods : []).map(
			(period: any, index: number) => ({
				name: String(period.Name ?? period.name ?? period.GradePeriod ?? `Report Period ${index}`),
				index,
				gradePeriodGU: String(period.GU ?? ''),
				markPeriodGU: String(period.MarkPeriods?.[0]?.GU ?? '')
			})
		);
	} catch {
		return [];
	}
}

/**
 * Calls the PXPWebServices methods still used by the TeacherVUE integration.
 * Student portal features use the authenticated web page/API adapters above.
 */
export async function soapCallWithRetry(
	session: EdupointSession,
	methodName: string,
	params: Record<string, unknown>,
	paramXmlOverride?: string
) {
	const domain = validateDomain(session.domain);
	const paths = [
		'/Service/PXPCommunication.asmx',
		'/RefreshTokenStreamber600/Service/PXPCommunication.asmx'
	];
	let lastError = `Edupoint did not return a response for ${methodName}.`;

	for (const path of paths) {
		for (const operation of OperationNames) {
			let result;
			try {
				result = await requestSoapWithCookies(
					`https://${domain}${path}`,
					parseCookies(session.cookie),
					operation,
					session,
					methodName,
					params,
					paramXmlOverride
				);
			} catch (cause) {
				lastError = cause instanceof Error ? cause.message : `Edupoint ${methodName} route failed.`;
				continue;
			}
			if (result.status !== 200) {
				lastError = `Edupoint ${methodName} route returned HTTP ${result.status}.`;
				continue;
			}

			const resultXml = extractSoapResult(result.body, operation);
			if (!resultXml) {
				lastError = `Edupoint returned an unreadable ${methodName} response.`;
				continue;
			}
			const error = resultXml.match(/<RT_ERROR\b[^>]*_ERROR_MESSAGE="([^"/]*)"/i)?.[1];
			if (error) {
				lastError = decode(error);
				continue;
			}
			return resultXml;
		}
	}

	throw new Error(lastError);
}

export async function fetchMail(session: EdupointSession, messageId?: string) {
	const endpoint = messageId ? 'GetMessage' : 'GetMessages';
	const params = messageId
		? { id: messageId, languageCode: '98', markAsRead: false, isSystemMessage: false }
		: {
				folderId: null,
				folderType: 0,
				languageCode: '98',
				showDeleted: false,
				filter: [],
				search: '',
				skip: 0,
				take: 50
			};
	const url = `https://${validateDomain(session.domain)}/st_api/ST.Messaging/${endpoint}?PORTAL=3`;
	const result = await requestWithCookies(url, parseCookies(session.cookie), {
		method: 'POST',
		headers: {
			Authorization: 'Bearer authorized',
			'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
		},
		body: new URLSearchParams({ data: JSON.stringify(params) })
	});
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');

	const payload = parsePortalJson(result.body);
	if (!payload?.Result) throw new Error('Edupoint returned an unexpected mail response.');
	if (messageId) return normalizeMessage(payload.Result);

	return {
		messages: Array.isArray(payload.Result.data) ? payload.Result.data.map(normalizeMessage) : [],
		totalCount: number(payload.Result.totalCount)
	};
}

export async function fetchDocuments(session: EdupointSession) {
	const url = `https://${validateDomain(session.domain)}/PXP2_Documents.aspx?AGU=0`;
	const result = await requestWithCookies(url, parseCookies(session.cookie));
	if (isLoginPage(result.body, result.url))
		throw new Error('The Edupoint session has expired. Please log in again.');

	// The page also contains lookup dataSource arrays. Anchor on the document
	// row shape so we parse the grid rows instead of a lookup definition.
	const source = result.body.match(
		/"dataSource":(\[\{"DocumentUploadDate"[\s\S]*?\]),"noDataText"/i
	)?.[1];
	if (!source) throw new Error('Edupoint returned an unexpected documents page.');

	const documents = JSON.parse(source).flatMap((entry: any) => {
		const titleHtml = String(entry.DocumentTitle ?? '');
		const token = titleHtml.match(/docToken=([^"&]+)/i)?.[1];
		if (!token) return [];
		return [
			{
				_DocumentGU: token,
				_DocumentFileName: clean(titleHtml),
				_DocumentDate: String(entry.DocumentUploadDate ?? ''),
				_DocumentType: String(entry.DocumentCategory ?? ''),
				_DocumentComment: clean(titleHtml)
			}
		];
	});

	return {
		StudentDocumentDatas: { StudentDocumentData: documents }
	};
}

export async function requestWithCookies(
	initialUrl: string,
	jar: CookieJar,
	init: RequestInit = {}
) {
	let url = initialUrl;
	const allowedHost = new URL(initialUrl).hostname;
	let method = init.method ?? 'GET';
	let body = init.body;

	for (let redirects = 0; redirects < 6; redirects++) {
		const headers = new Headers(init.headers);
		const cookie = serializeCookies(jar);
		if (cookie) headers.set('Cookie', cookie);

		const response = await fetch(url, { ...init, method, body, headers, redirect: 'manual' });
		for (const setCookie of getSetCookies(response.headers)) {
			const [pair] = setCookie.split(';', 1);
			if (!pair) continue;
			const separator = pair.indexOf('=');
			if (separator > 0) jar.set(pair.slice(0, separator), pair.slice(separator + 1));
		}

		if (response.status < 300 || response.status >= 400) {
			return {
				body: await response.text(),
				status: response.status,
				url
			};
		}

		const location = response.headers.get('location');
		if (!location) throw new Error('Edupoint returned a redirect without a location.');
		const nextUrl = new URL(location, url);
		if (nextUrl.hostname !== allowedHost)
			throw new Error('Edupoint redirected to an unexpected host.');
		if (nextUrl.protocol !== 'https:') nextUrl.protocol = 'https:';
		url = nextUrl.toString();
		if (method !== 'GET' && method !== 'HEAD' && [301, 302, 303].includes(response.status)) {
			method = 'GET';
			body = undefined;
		}
	}

	throw new Error('Edupoint returned too many redirects.');
}

export async function requestSoapWithCookies(
	url: string,
	jar: CookieJar,
	operation: (typeof OperationNames)[number],
	session: EdupointSession,
	methodName: string,
	params: Record<string, unknown>,
	paramXmlOverride?: string
) {
	const paramXml =
		paramXmlOverride ??
		Object.entries(params)
			.map(([key, value]) => `<${key}>${escapeXml(String(value))}</${key}>`)
			.join('');
	const body = `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><${operation} xmlns="http://edupoint.com/webservices/"><userID>${escapeXml(session.userID)}</userID><password>${escapeXml(session.password)}</password><skipLoginLog>true</skipLoginLog><parent>false</parent><webServiceHandleName>PXPWebServices</webServiceHandleName><methodName>${escapeXml(methodName)}</methodName><paramStr>&lt;Params&gt;${paramXml}&lt;/Params&gt;</paramStr></${operation}></soap12:Body></soap12:Envelope>`;
	return requestWithCookies(url, jar, {
		method: 'POST',
		headers: { 'Content-Type': 'application/soap+xml; charset=utf-8' },
		body
	});
}

export const OperationNames = [
	'ProcessWebServiceRequest',
	'ProcessWebServiceRequestMultiWeb'
] as const;

export function extractSoapResult(body: string, operation: (typeof OperationNames)[number]) {
	const result = body.match(
		new RegExp(`<${operation}Result>([\\s\\S]*?)</${operation}Result>`, 'i')
	)?.[1];
	return result ? decode(result) : undefined;
}

export function escapeXml(value: string) {
	return value.replace(
		/[<>&'\"]/g,
		(character) =>
			({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '\"': '&quot;' })[character]!
	);
}

export function extractLoginForm(html: string, pageUrl: string) {
	const formTag = html.match(/<form\b[^>]*action\s*=\s*(["'])(.*?)\1[^>]*>/i);
	if (!formTag?.[2]) throw new Error('Could not find the Edupoint login form.');

	const values = new URLSearchParams();
	for (const input of html.matchAll(/<input\b[^>]*>/gi)) {
		const tag = input[0];
		const type = readAttribute(tag, 'type');
		const name = readAttribute(tag, 'name');
		if (name && (!type || type.toLowerCase() === 'hidden')) {
			values.set(name, readAttribute(tag, 'value') ?? '');
		}
	}

	return { action: new URL(formTag[2], pageUrl).toString(), values };
}

export function parseAttendance(html: string) {
	const terms: Array<{
		name: string;
		courses: Array<{
			course: string;
			courseId: string;
			period?: number;
			present: number;
			tardy: number;
			absent: number;
			excused: number;
			unexcused: number;
		}>;
	}> = [];
	const calendar = parseAttendanceCalendar(html);
	const courseSection = html.match(
		/<div\b[^>]*id="attendance-by-course"[^>]*>([\s\S]*?)(?=<div\b[^>]*id="attendance-by-period")/i
	)?.[1];
	if (!courseSection) return { terms, calendar };

	// Course detail tables contain nested <tbody> elements. Split at the next
	// top-level term marker instead of stopping at the first nested closing tag.
	const tbodyRegex = /<tbody\b[^>]*data-term-name="([^"]+)"[^>]*>([\s\S]*?)(?=<tbody\b[^>]*data-term-name=|$)/gi;

	for (const match of courseSection.matchAll(tbodyRegex)) {
		const courses = [];
		const termName = match[1];
		const termBody = match[2];
		if (!termName || !termBody) continue;
		for (const row of termBody.matchAll(
			/<tr\b(?=[^>]*\bdata-guid\s*=)(?![^>]*\b(?:empty-row|att-course-details)\b)[^>]*>([\s\S]*?)<\/tr>/gi
		)) {
			if (!row[1]) continue;
			const courseId = row[0].match(/\bdata-guid="([^"]+)"/i)?.[1];
			const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
				clean(cell[1])
			);
			if (courseId && cells.length >= 7 && cells[1]) {
				courses.push({
					course: cells[1],
					courseId,
					present: number(cells[2]),
					tardy: number(cells[3]),
					absent: number(cells[4]),
					excused: number(cells[5]),
					unexcused: number(cells[6])
				});
			}
		}
		if (courses.length) terms.push({ name: decode(termName), courses });
	}

	return { terms, calendar };
}

function parseAttendanceCalendar(html: string) {
	const raw = html.match(
		/PXP\.StudentAttendanceData\s*=\s*(\{[\s\S]*?\});\s*PXP\.Translations/i
	)?.[1];
	if (!raw) return [];

	try {
		const calendar = JSON.parse(raw).attendanceData?.Calendar;
		const start = parsePortalDate(calendar?.startDate);
		if (!start || !Array.isArray(calendar?.attData)) return [];

		return calendar.attData.flatMap((entry: any, index: number) => {
			const date = new Date(start);
			date.setDate(start.getDate() + index);
			return [
				{
					date: date.toISOString().slice(0, 10),
					type: number(String(entry?.Type)),
					reason: entry?.Reason ? decode(String(entry.Reason)) : undefined,
					holiday: Boolean(entry?.HolType)
				}
			];
		});
	} catch {
		return [];
	}
}

function parsePortalDate(value: unknown) {
	if (typeof value !== 'string') return undefined;
	const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
	if (!match) return undefined;
	const [, month, day, year] = match;
	return new Date(Number(year), Number(month) - 1, Number(day));
}

// Mail message bodies are rich HTML (paragraphs, links, images), so the JSON payload
// embedded in the "json-result" div can itself contain "<div>"/"</div>" substrings (a
// message's own markup). A non-greedy <div ...>([\s\S]*?)<\/div> match would stop at the
// first such substring instead of the wrapper's real closing tag, and blindly stripping
// "<[^>]+>" from the match would corrupt that embedded HTML. The wrapper div is the last
// element in the document, so its closing tag is the *last* </div> — take everything
// between the two and hand the untouched slice straight to JSON.parse.
function parsePortalJson(html: string): any {
	const jsonStart = html.indexOf('{', html.search(/<div\b[^>]*id=["']json-result["'][^>]*>/i));
	const jsonEnd = html.lastIndexOf('</div>');
	if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart)
		throw new Error('Edupoint returned an unreadable mail response.');
	return JSON.parse(html.slice(jsonStart, jsonEnd));
}

function normalizeMessage(message: any) {
	return {
		id: String(message.messagePersonId ?? message.messageId ?? ''),
		subject: decode(String(message.subject ?? '')),
		body: typeof message.messageText === 'string' ? message.messageText : undefined,
		sentAt: String(message.sendDateTime ?? ''),
		sentAtLong: String(message.sendDateTimeFormattedLong ?? message.sendDateTime ?? ''),
		from: {
			name: decode(String(message.from?.contactDetails1 ?? '')),
			type: decode(String(message.from?.contactDetails2 ?? ''))
		},
		to: Array.isArray(message.to)
			? message.to.map((recipient: any) => ({
					name: decode(String(recipient.contactDetails1 ?? '')),
					type: decode(String(recipient.contactDetails2 ?? ''))
				}))
			: [],
		attachments: Array.isArray(message.attachments)
			? message.attachments.map((attachment: any) => ({
					id: String(attachment.smAttachmentGU ?? attachment._SmAttachmentGU ?? ''),
					name: decode(String(attachment.documentName ?? attachment._DocumentName ?? ''))
				}))
			: []
	};
}

export function extractLoginError(html: string) {
	const match = html.match(/id="ctl00_MainContent_LoginMessage"[^>]*>([\s\S]*?)<\/[^>]+>/i);
	return match?.[1] ? clean(match[1]) : undefined;
}

export function isLoginPage(html: string, url: string) {
	return /PXP2_Login|Login_PXP/i.test(new URL(url).pathname) || /id="LoginSVUE"/.test(html);
}

function readAttribute(tag: string, name: string) {
	const match = tag.match(new RegExp(`${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'));
	return match?.[2];
}

function getSetCookies(headers: Headers) {
	const headersWithSetCookie = headers as Headers & { getSetCookie?: () => string[] };
	if (headersWithSetCookie.getSetCookie) return headersWithSetCookie.getSetCookie();
	const combined = headers.get('set-cookie');
	return combined ? combined.split(/,(?=\s*[^;,=\s]+=[^;,]*)/) : [];
}

export function parseCookies(value: string) {
	const jar: CookieJar = new Map();
	for (const pair of value.split(';')) {
		const separator = pair.indexOf('=');
		if (separator > 0) jar.set(pair.slice(0, separator).trim(), pair.slice(separator + 1).trim());
	}
	return jar;
}

export function serializeCookies(jar: CookieJar) {
	return [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
}

export function seal(session: EdupointSession) {
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', sessionKey, iv);
	const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), 'utf8'), cipher.final()]);
	return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

export function unseal(value: string): EdupointSession {
	const input = Buffer.from(value, 'base64url');
	const decipher = createDecipheriv('aes-256-gcm', sessionKey, input.subarray(0, 12));
	decipher.setAuthTag(input.subarray(12, 28));
	return JSON.parse(
		Buffer.concat([decipher.update(input.subarray(28)), decipher.final()]).toString()
	) as EdupointSession;
}

export function clean(value: string | undefined) {
	return decode(
		(value ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim()
	);
}

function decodeOnce(value: string) {
	return value.replace(
		/&(?:nbsp|amp|lt|gt|quot|apos|#39|#x[0-9a-f]+|#[0-9]+);/gi,
		(entity) => {
			const normalized = entity.toLowerCase();
			if (normalized === '&nbsp;') return ' ';
			if (normalized === '&amp;') return '&';
			if (normalized === '&lt;') return '<';
			if (normalized === '&gt;') return '>';
			if (normalized === '&quot;') return '"';
			if (normalized === '&apos;' || normalized === '&#39;') return "'";
			const code = normalized.startsWith('&#x')
				? Number.parseInt(normalized.slice(3, -1), 16)
				: Number.parseInt(normalized.slice(2, -1), 10);
			return Number.isFinite(code) ? String.fromCodePoint(code) : entity;
		}
	);
}

// Some subjects arrive double-encoded (e.g. "&amp;#129389;", where the entity's own "&"
// got escaped again), so decoding "&amp;" alone leaves a literal "&#129389;" behind. Keep
// decoding until a pass makes no further change, capped so malformed input can't loop forever.
export function decode(value: string) {
	let current = value;
	for (let pass = 0; pass < 5; pass++) {
		const next = decodeOnce(current);
		if (next === current) break;
		current = next;
	}
	return current;
}

export function number(value: string | undefined) {
	const parsed = Number(value ?? 0);
	return Number.isFinite(parsed) ? parsed : 0;
}
