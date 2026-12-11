#!/usr/bin/env bun

import { readFile, writeFile } from 'node:fs/promises';

type LiveMethod = {
	requestFields: string[];
	status: number;
	error: { code?: string; message?: string } | null;
	outputSchema: unknown;
};

const live = JSON.parse(await readFile('mobile_apk/daybreak/api_schema_catalog.json', 'utf8')) as {
	metadata: { capturedAt: string; base: string };
	methods: Record<string, LiveMethod>;
};

const decisions: Record<string, { feature?: string; role: string }> = {
	AttemptLogin: { feature: 'authentication', role: 'mobile authentication' },
	GetChildListData: { feature: 'account context', role: 'required mobile bootstrap' },
	Gradebook: { feature: 'grades', role: 'preferred' },
	StudentClassList: { feature: 'schedule', role: 'preferred' },
	GetCalendarData: { feature: 'calendar', role: 'preferred' },
	GetStudentAttendanceList: {
		feature: 'attendance',
		role: 'candidate; web has richer course totals'
	},
	GetStudentDocuments: { feature: 'documents', role: 'preferred' },
	GetStudentDocumentContent: { feature: 'document download', role: 'preferred with mobile list' },
	GetStudentInfoData: { feature: 'student information', role: 'preferred' },
	GetSynergyMailMessage: { feature: 'mail', role: 'candidate; normalization incomplete' }
};

const mobile = Object.entries(live.methods)
	.filter(([, method]) => method.status === 200 && method.error === null)
	.map(([method, observation]) => ({
		id: `mobile.${method}`,
		transport: 'mobile-json',
		method: 'POST',
		path: `/api/v1/mobile/PXPWebServices/${method}`,
		authentication: method === 'AttemptLogin' ? 'Basic credentials' : 'Bearer access token',
		input: observation.requestFields,
		response: observation.outputSchema,
		live: { district: 'ca-pleas-psv.edupoint.com', capturedAt: live.metadata.capturedAt },
		application: decisions[method] ?? { role: 'proven but currently unused' }
	}));

mobile.unshift({
	id: 'mobile.AttemptLogin',
	transport: 'mobile-json',
	method: 'POST',
	path: '/api/v1/mobile/PXPWebServices/AttemptLogin',
	authentication: 'Basic credentials',
	input: ['userID=null', 'password=null', 'userType', 'LoginClientData', 'DeviceModel'],
	response: { access_token: 'string', refresh_token: 'string' },
	live: { district: 'ca-pleas-psv.edupoint.com', capturedAt: live.metadata.capturedAt },
	application: decisions.AttemptLogin
});

const web = [
	['login.page', 'GET', '/PXP2_Login_Student.aspx', ['regenerateSessionId'], 'HTML login form'],
	[
		'login.submit',
		'POST',
		'{form action}',
		['hidden form fields', 'username', 'password'],
		'302 plus session cookies'
	],
	[
		'attendance.page',
		'GET',
		'/PXP2_Attendance.aspx',
		['AGU'],
		'HTML term/course totals and calendar data'
	],
	['calendar.page', 'GET', '/PXP2_Calendar.aspx', ['AGU'], 'HTML containing PXP.CalendarData'],
	['documents.page', 'GET', '/PXP2_Documents.aspx', ['AGU'], 'HTML document grid'],
	['document.download', 'GET', '/PXP_ShowDocument.aspx', ['AGU', 'docToken'], 'binary document'],
	[
		'mail.list',
		'POST',
		'/st_api/ST.Messaging/GetMessages',
		['folderId', 'folderType', 'languageCode', 'showDeleted', 'filter', 'search', 'skip', 'take'],
		'message list and totalCount'
	],
	[
		'mail.detail',
		'POST',
		'/st_api/ST.Messaging/GetMessage',
		['id', 'languageCode', 'markAsRead', 'isSystemMessage'],
		'one message'
	],
	[
		'schedule.day',
		'POST',
		'/Service/PXP2WebCommonService.asmx/DayContent',
		['date'],
		'JSON daily class schedule'
	],
	[
		'attendance.day-detail',
		'POST',
		'/service/PXP2Communication.asmx/AttGetCalendarDay',
		['agu', 'date (MM/DD/YYYY)', 'AGU request header'],
		'JSON period schedule and per-period attendance reasons'
	],
	[
		'gradebook.page',
		'GET',
		'/PXP2_Gradebook.aspx',
		['AGU'],
		'HTML course rows and report-period context'
	],
	[
		'gradebook.control',
		'POST',
		'/service/PXP2Communication.asmx/LoadControl',
		['control', 'parameters'],
		'JSON control HTML/context'
	],
	[
		'gradebook.items',
		'POST',
		'/api/GB/ClientSideData/Transfer',
		[
			'FriendlyName=pxp.course.content.items',
			'Method=LoadWithOptions',
			'loadOptions',
			'clientState'
		],
		'grouped assignment content'
	],
	[
		'gradebook.class-data',
		'POST',
		'/api/GB/ClientSideData/Transfer',
		['FriendlyName=genericdata.classdata', 'Method=GetClassData'],
		'assignments, grades, categories, calculations'
	]
].map(([id, method, path, input, response]) => ({
	id: `web.${id}`,
	transport: 'web-session',
	method,
	path,
	authentication: id.startsWith('login.') ? 'public/login flow' : 'portal cookies',
	input,
	response,
	live: { district: 'ca-pleas-psv.edupoint.com', verified: '2026-08-24' }
}));

const routeDecisions = [
	{
		route: '/login',
		primary: 'web.login.*',
		fallback: null,
		reason:
			'Creates the cookie session required by attendance, documents, and mail; also validates credentials before navigation.'
	},
	{
		route: '/grades',
		primary: 'mobile.Gradebook',
		fallback: 'web.gradebook.*',
		reason:
			'One structured response is faster and more complete than an HTML page plus three per-course dispatches.'
	},
	{
		route: '/attendance',
		primary: 'web.attendance.page',
		fallback: null,
		reason:
			'The web page contains per-course term totals required by the UI; mobile attendance exposes period/daily totals but not an equivalent course model.'
	},
	{
		route: '/attendance schedule enrichment',
		primary: 'web.schedule.day',
		fallback: null,
		reason:
			'The UI requests arbitrary historical dates. Calls run with bounded concurrency because StudentClassList only supplies the current-day schedule.'
	},
	{
		route: '/attendance missed-period enrichment',
		primary: 'web.attendance.day-detail',
		fallback: null,
		reason:
			'Only exception-coded days are requested. The response provides period-level reasons used to calculate exact full missed periods; normal Type=11 days are known to be 0 missed.'
	},
	{
		route: '/calendar',
		primary: 'mobile.GetCalendarData',
		fallback: 'web.calendar.page',
		reason:
			'Mobile returns the complete event list as compact JSON; web remains a compatibility fallback and can provide class filter metadata.'
	},
	{
		route: '/documents',
		primary: 'mobile.GetStudentDocuments',
		fallback: 'web.documents.page',
		reason:
			'Mobile returns compact structured metadata. Identifiers are namespaced so a mobile GUID can never be mixed with a web token.'
	},
	{
		route: '/documents/document',
		primary:
			'mobile.GetStudentDocumentContent or web.document.download according to identifier namespace',
		fallback: null,
		reason:
			'Each list remains paired with its compatible content API; mobile Base64 is decoded locally and web preserves the binary response.'
	},
	{
		route: '/mail',
		primary: 'web.mail.list + web.mail.detail',
		fallback: null,
		reason:
			'Current mobile probes do not yet prove the body and attachment operations required by the UI; the web pair is complete and live-verified.'
	},
	{
		route: '/studentinfo',
		primary: 'mobile.GetStudentInfoData',
		fallback: null,
		reason:
			'Direct structured response exactly matches the page and has no equivalent current web route.'
	},
	{ route: '/feedback', primary: null, fallback: null, reason: 'No Edupoint data dependency.' }
];

await writeFile(
	'api_info/student_apis.json',
	JSON.stringify(
		{
			schemaVersion: 1,
			scope: 'Student-facing, read-only APIs proven by live observation',
			generatedAt: live.metadata.capturedAt,
			mobile,
			web,
			routeDecisions
		},
		null,
		2
	) + '\n'
);
