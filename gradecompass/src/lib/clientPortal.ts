import { PUBLIC_WISP_URL } from '$env/static/public';
import type { DocumentsResult } from '$lib/types/Documents';
import type { PortalAttendance } from '$lib/types/PortalAttendance';
import type { PortalCalendar } from '$lib/types/PortalCalendar';
import type { PortalGradebookPage } from '$lib/types/PortalGradebookPage';
import type { PortalMail, PortalMessage } from '$lib/types/PortalMail';
import type { StudentInfo } from '$lib/types/StudentInfo';
import { countMissedPeriods } from './attendanceDetail';
import { normalizeMobileCalendar } from './mobileCalendar';
import { normalizeMobileDocumentContent, normalizeMobileDocuments } from './mobileDocuments';
import { mobileGradebookToXml } from './mobileGradebook';
import { expireSession, SessionExpiredError } from './sessionExpiry';

type LibcurlSession = {
	base_url: string;
	fetch(input: string, init?: RequestInit): Promise<Response>;
	close(): void;
};

type LibcurlApi = {
	load_wasm(url?: string): Promise<void>;
	set_websocket(url: string): void;
	HTTPSession: new (options?: { enable_cookies?: boolean }) => LibcurlSession;
};

type MobileGradebookContext = {
	childIntID: number;
	orgYearGU: string;
	studentGU?: string;
	ssyGU?: string;
	languageCode: string;
};

let libcurlReady: Promise<LibcurlApi> | undefined;

const MOBILE_REQUEST_ATTEMPTS = 3;
const RETRYABLE_STATUS_CODES = new Set([408, 425, 429, 500, 502, 503, 504]);
let requestSequence = 0;

type RequestLogContext = {
	service: 'mobile' | 'web';
	operation: string;
	attempt?: number;
};

function sanitizedRoute(input: string) {
	try {
		const url = new URL(input, 'https://edupoint.invalid');
		const queryKeys = [...new Set(url.searchParams.keys())].sort();
		return `${url.pathname}${queryKeys.length ? `?${queryKeys.map((key) => `${key}=<redacted>`).join('&')}` : ''}`;
	} catch {
		return '<invalid-url>';
	}
}

function errorDetails(error: unknown) {
	return error instanceof Error
		? { name: error.name, message: error.message }
		: { name: 'UnknownError', message: String(error) };
}

async function loggedFetch(
	session: LibcurlSession,
	input: string,
	init: RequestInit | undefined,
	context: RequestLogContext
) {
	const requestId = ++requestSequence;
	const method = init?.method?.toUpperCase() ?? 'GET';
	const route = sanitizedRoute(input);
	const startedAt = performance.now();
	console.info('[GradeCompass Edupoint] request', {
		requestId,
		...context,
		method,
		route
	});

	try {
		const response = await session.fetch(input, init);
		console.info('[GradeCompass Edupoint] response', {
			requestId,
			...context,
			method,
			route,
			status: response.status,
			ok: response.ok,
			finalRoute: sanitizedRoute(response.url || input),
			redirectRoute: response.headers.get('location')
				? sanitizedRoute(
						new URL(response.headers.get('location')!, response.url || input).toString()
					)
				: undefined,
			contentType: response.headers.get('content-type'),
			contentLength: response.headers.get('content-length'),
			durationMs: Math.round(performance.now() - startedAt)
		});
		return response;
	} catch (error) {
		console.error('[GradeCompass Edupoint] transport-error', {
			requestId,
			...context,
			method,
			route,
			durationMs: Math.round(performance.now() - startedAt),
			error: errorDetails(error)
		});
		throw error;
	}
}

export class EdupointApiError extends Error {
	constructor(
		message: string,
		readonly service: 'mobile' | 'web',
		readonly operation: string,
		readonly retryable = false,
		options?: ErrorOptions
	) {
		super(message, options);
		this.name = 'EdupointApiError';
	}
}

const wait = (milliseconds: number) =>
	new Promise<void>((resolve) => globalThis.setTimeout(resolve, milliseconds));

async function getLibcurl() {
	if (!libcurlReady) {
		libcurlReady = import('libcurl.js/bundled').then(async ({ libcurl }) => {
			const websocket = (
				PUBLIC_WISP_URL || globalThis.__GRADECOMPASS_CONFIG__?.PUBLIC_WISP_URL
			)?.trim();
			if (!websocket) throw new Error('PUBLIC_WISP_URL is required for private browser transport.');
			if (!/^wss?:\/\//i.test(websocket))
				throw new Error('PUBLIC_WISP_URL must be a ws:// or wss:// URL.');
			libcurl.set_websocket(websocket.endsWith('/') ? websocket : `${websocket}/`);
			await libcurl.load_wasm();
			return libcurl as LibcurlApi;
		});
	}
	return libcurlReady;
}

function validateDomain(value: string) {
	const domain = value.trim().toLowerCase();
	if (
		!/^[a-z0-9.-]+$/.test(domain) ||
		(!domain.endsWith('.edupoint.com') && domain !== 'edupoint.com')
	) {
		throw new Error('Enter a valid Edupoint district domain, such as district-psv.edupoint.com.');
	}
	return domain;
}

function attr(tag: string, name: string) {
	return tag.match(new RegExp(`${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'))?.[2];
}

function decode(value: string) {
	return value.replace(/&(?:nbsp|amp|lt|gt|quot|apos|#39|#x[0-9a-f]+|#[0-9]+);/gi, (entity) => {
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
	});
}

function clean(value: string | undefined) {
	return decode(
		(value ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim()
	);
}

function numeric(value: unknown) {
	const parsed = Number(value ?? 0);
	return Number.isFinite(parsed) ? parsed : 0;
}

function isLoginPage(body: string, url: string) {
	return /PXP2_Login|Login_PXP/i.test(new URL(url).pathname) || /id="LoginSVUE"/.test(body);
}

function extractLoginForm(html: string, pageUrl: string) {
	const tag = html.match(/<form\b[^>]*action\s*=\s*(["'])(.*?)\1[^>]*>/i);
	if (!tag?.[2]) throw new Error('Could not find the Edupoint login form.');
	const values = new URLSearchParams();
	for (const input of html.matchAll(/<input\b[^>]*>/gi)) {
		const name = attr(input[0], 'name');
		const type = attr(input[0], 'type');
		if (name && (!type || type.toLowerCase() === 'hidden'))
			values.set(name, attr(input[0], 'value') ?? '');
	}
	return { action: new URL(tag[2], pageUrl).toString(), values };
}

function storeCookies(response: Response, jar: Map<string, string>) {
	const raw = (response as Response & { raw_headers?: [string, string][] }).raw_headers ?? [];
	for (const [name, value] of raw) {
		if (name.toLowerCase() !== 'set-cookie') continue;
		const pair = value.split(';', 1)[0];
		const separator = pair?.indexOf('=') ?? -1;
		if (pair && separator > 0) jar.set(pair.slice(0, separator), pair.slice(separator + 1));
	}
}

function withCookies(
	init: RequestInit | undefined,
	jar: Map<string, string>
): RequestInit | undefined {
	if (!jar.size) return init;
	const headers = new Headers(init?.headers);
	headers.set('Cookie', [...jar].map(([name, value]) => `${name}=${value}`).join('; '));
	return { ...init, headers };
}

class BrowserPortalSession {
	readonly domain: string;
	readonly userID: string;
	readonly password: string;
	private session?: LibcurlSession;
	private cookies = new Map<string, string>();
	private ready: Promise<void>;

	constructor(
		domain: string,
		userID: string,
		password: string,
		loginPath = '/PXP2_Login_Student.aspx?regenerateSessionId=true'
	) {
		this.domain = validateDomain(domain);
		this.userID = userID;
		this.password = password;
		this.ready = this.login(loginPath);
	}

	private async login(loginPath: string) {
		console.info('[GradeCompass Edupoint] login-start', { service: 'web', domain: this.domain });
		const libcurl = await getLibcurl();
		const session = new libcurl.HTTPSession({ enable_cookies: true });
		session.base_url = `https://${this.domain}`;
		this.session = session;
		const loginUrl = `https://${this.domain}${loginPath}`;
		const page = await loggedFetch(session, loginUrl, undefined, {
			service: 'web',
			operation: 'login-page'
		});
		const html = await page.text();
		storeCookies(page, this.cookies);
		if (!page.ok)
			throw new EdupointApiError(
				`Edupoint login page returned HTTP ${page.status}.`,
				'web',
				'login-page',
				RETRYABLE_STATUS_CODES.has(page.status)
			);
		const form = extractLoginForm(html, page.url || loginUrl);
		form.values.set('ctl00$MainContent$username', this.userID);
		form.values.set('ctl00$MainContent$password', this.password);
		form.values.set('ctl00$MainContent$Submit1', 'Login');
		let result = await loggedFetch(
			session,
			form.action,
			withCookies(
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
					body: form.values,
					redirect: 'manual'
				},
				this.cookies
			),
			{ service: 'web', operation: 'login-submit' }
		);
		for (let redirects = 0; result.status >= 300 && result.status < 400; redirects++) {
			if (redirects === 6) throw new Error('Edupoint returned too many login redirects.');
			const location = result.headers.get('location');
			if (!location) throw new Error('Edupoint returned a redirect without a location.');
			const next = new URL(location, result.url || form.action);
			if (next.hostname !== this.domain)
				throw new Error('Edupoint redirected login outside the selected district.');
			next.protocol = 'https:';
			await result.arrayBuffer(); // Finish the request so libcurl commits its cookies.
			storeCookies(result, this.cookies);
			console.info('[GradeCompass Edupoint] cookies-updated', {
				service: 'web',
				operation: 'login',
				cookieNames: [...this.cookies.keys()].sort()
			});
			result = await loggedFetch(
				session,
				next.toString(),
				withCookies({ redirect: 'manual' }, this.cookies),
				{ service: 'web', operation: `login-redirect-${redirects + 1}` }
			);
		}
		storeCookies(result, this.cookies);
		const resultBody = await result.text();
		const resultUrl = result.url || form.action;
		const rejected = isLoginPage(resultBody, resultUrl);
		const message = resultBody.match(
			/id="ctl00_MainContent_LoginMessage"[^>]*>([\s\S]*?)<\//i
		)?.[1];
		if (rejected || result.status === 401) expireSession();
		if (!result.ok || rejected)
			throw new EdupointApiError(
				clean(message) ||
					(!result.ok
						? `Edupoint rejected the login with HTTP ${result.status}.`
						: 'Edupoint rejected the login.'),
				'web',
				'login-submit',
				RETRYABLE_STATUS_CODES.has(result.status)
			);
		console.info('[GradeCompass Edupoint] login-success', { service: 'web', domain: this.domain });
	}

	async fetch(path: string, init?: RequestInit) {
		await this.ready;
		if (!this.session) throw new Error('The browser portal session is unavailable.');
		const response = await loggedFetch(this.session, path, withCookies(init, this.cookies), {
			service: 'web',
			operation: sanitizedRoute(path).split('?')[0] ?? '<unknown-route>'
		});
		storeCookies(response, this.cookies);
		if (
			response.status === 401 ||
			isLoginPage(await response.clone().text(), response.url || path)
		) {
			throw new SessionExpiredError();
		}
		return response;
	}

	async authenticate() {
		await this.ready;
	}

	close() {
		this.session?.close();
		this.session = undefined;
		this.cookies.clear();
	}
}

/**
 * Small, read-only client for the current StudentVUE JSON service. It is kept
 * separate from BrowserPortalSession because the two transports have different
 * authentication/session models.
 */
class MobileStudentSession {
	readonly domain: string;
	readonly userID: string;
	readonly password: string;
	private accessToken?: string;
	private refreshToken?: string;
	private context?: MobileGradebookContext;
	private session?: LibcurlSession;
	private ready: Promise<void>;

	constructor(domain: string, userID: string, password: string) {
		this.domain = validateDomain(domain);
		this.userID = userID;
		this.password = password;
		this.ready = this.login();
	}

	private apiUrl(method: string, includeDistrictName = true) {
		const url = new URL(`https://${this.domain}/api/v1/mobile/PXPWebServices/${method}`);
		if (includeDistrictName) {
			const districtName = this.domain.replace(/\.edupoint\.com$/i, '').replace(/-psv$/i, '');
			if (districtName) url.searchParams.set('DN', districtName);
		}
		return url.toString();
	}

	private async callOnce(method: string, request: Record<string, unknown>, authorization: string) {
		if (!this.session) throw new Error('StudentVUE mobile session is unavailable.');
		const requestBody = { arguments: { request: JSON.stringify(request) } };
		console.info('[GradeCompass Edupoint] mobile-request-payload', {
			service: 'mobile',
			operation: method,
			authorizationScheme: authorization.split(' ', 1)[0] ?? 'unknown',
			request,
			bodyLength: JSON.stringify(requestBody).length
		});
		const response = await loggedFetch(
			this.session,
			this.apiUrl(method),
			{
				method: 'POST',
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json',
					Authorization: authorization
				},
				body: JSON.stringify(requestBody)
			},
			{ service: 'mobile', operation: method }
		);
		const text = await response.text();
		let payload: unknown;
		try {
			payload = JSON.parse(text);
		} catch (cause) {
			console.error('[GradeCompass Edupoint] response-parse-error', {
				service: 'mobile',
				operation: method,
				status: response.status,
				bodyLength: text.length,
				bodyPreview: text.slice(0, 240),
				error: errorDetails(cause)
			});
			return { response, payload: undefined, bodyText: text };
		}
		return { response, payload };
	}

	private async call(method: string, request: Record<string, unknown>, authorization: string) {
		let lastError: unknown;
		for (let attempt = 0; attempt < MOBILE_REQUEST_ATTEMPTS; attempt++) {
			try {
				console.info('[GradeCompass Edupoint] mobile-attempt', {
					service: 'mobile',
					operation: method,
					attempt: attempt + 1,
					maxAttempts: MOBILE_REQUEST_ATTEMPTS
				});
				const result = await this.callOnce(method, request, authorization);
				// Let authorizedCall inspect 401s and renew the bearer token instead of
				// retrying the same expired token three times here.
				if (result.response.status === 401) return result;
				if (!RETRYABLE_STATUS_CODES.has(result.response.status)) return result;
				lastError = new EdupointApiError(
					`StudentVUE mobile API returned HTTP ${result.response.status} from ${method}${result.bodyText ? `: ${result.bodyText.slice(0, 160)}` : '.'}`,
					'mobile',
					method,
					true
				);
			} catch (cause) {
				lastError = cause;
				console.error('[GradeCompass Edupoint] mobile-attempt-failed', {
					service: 'mobile',
					operation: method,
					attempt: attempt + 1,
					error: errorDetails(cause)
				});
				if (cause instanceof EdupointApiError && !cause.retryable) throw cause;
			}
			if (attempt + 1 < MOBILE_REQUEST_ATTEMPTS) await wait(150 * 2 ** attempt);
		}
		throw lastError instanceof Error
			? lastError
			: new EdupointApiError('StudentVUE mobile request failed.', 'mobile', method, true);
	}

	private async login() {
		const libcurl = await getLibcurl();
		this.session = new libcurl.HTTPSession({ enable_cookies: true });
		this.session.base_url = `https://${this.domain}`;
		const clientData = `POST:/api/v1/mobile/PXPWebServices/AttemptLogin:${Date.now()}`;
		const basic = `Basic ${btoa(`${this.userID}:${this.password}`)}`;
		const { response, payload } = await this.call(
			'AttemptLogin',
			{
				userID: null,
				password: null,
				userType: 'Student',
				LoginClientData: clientData,
				DeviceModel: 'SynergyPlus (web)'
			},
			basic
		);
		if (response.status === 401) expireSession();
		if (!response.ok || (payload as any)?.error || !(payload as any)?.access_token)
			throw new EdupointApiError(
				(payload as any)?.error?.message ?? 'StudentVUE mobile login failed.',
				'mobile',
				'AttemptLogin'
			);

		this.accessToken = String((payload as any).access_token);
		this.refreshToken = (payload as any).refresh_token
			? String((payload as any).refresh_token)
			: undefined;
		const childResult = await this.call(
			'GetChildListData',
			{
				childIntID: 0,
				mobileAppLastSyncDateTime: '',
				languageCode: 'en',
				legacyAppRequest: false,
				secondaryLogin: false
			},
			`Bearer ${this.accessToken}`
		);
		if (!childResult.response.ok || (childResult.payload as any)?.error)
			throw new Error(
				(childResult.payload as any)?.error?.message ?? 'StudentVUE student bootstrap failed.'
			);

		const childPayload = childResult.payload as any;
		const children = childPayload?.data?.children ?? childPayload?.data ?? {};
		const student = children.childrenList?.[0] ?? children.childList?.[0];
		if (!student) throw new Error('StudentVUE mobile API returned no active student.');
		this.context = {
			childIntID: Number(student.childIntID ?? student.ChildIntID ?? 0),
			orgYearGU: String(student.orgYearGU ?? student.OrgYearGU ?? ''),
			studentGU: student.studentGU == null ? undefined : String(student.studentGU),
			ssyGU: student.studentSSY == null ? undefined : String(student.studentSSY),
			languageCode: 'en'
		};
	}

	private async authorizedCall(method: string, request: Record<string, unknown>) {
		await this.ready;
		if (!this.accessToken) throw new Error('StudentVUE mobile session is unavailable.');
		let result = await this.call(method, request, `Bearer ${this.accessToken}`);
		if (result.response.status === 401 && this.refreshToken) {
			console.warn('[GradeCompass Edupoint] mobile-token-renewal-start', {
				service: 'mobile',
				operation: method,
				reason: 'HTTP 401',
				hasRefreshToken: true
			});
			const refreshed = await this.call('RefreshToken', {}, `Bearer ${this.refreshToken}`);
			const refreshPayload = (refreshed.payload ?? {}) as Record<string, any>;
			const refreshedData = (refreshPayload.data ?? {}) as Record<string, any>;
			const nextAccessToken = refreshPayload.access_token ?? refreshedData.access_token;
			if (typeof nextAccessToken === 'string' && nextAccessToken) {
				this.accessToken = nextAccessToken;
				const nextRefreshToken = refreshPayload.refresh_token ?? refreshedData.refresh_token;
				if (typeof nextRefreshToken === 'string' && nextRefreshToken)
					this.refreshToken = nextRefreshToken;
				console.info('[GradeCompass Edupoint] mobile-token-renewal-success', {
					service: 'mobile',
					operation: method,
					accessTokenPresent: true,
					refreshTokenPresent: Boolean(this.refreshToken)
				});
				result = await this.call(method, request, `Bearer ${this.accessToken}`);
			} else {
				console.warn('[GradeCompass Edupoint] mobile-token-renewal-rejected', {
					service: 'mobile',
					operation: method,
					status: refreshed.response.status,
					bodyPreview: refreshed.bodyText?.slice(0, 240) ?? null
				});
			}
		} else if (result.response.status === 401) {
			console.warn('[GradeCompass Edupoint] mobile-token-renewal-unavailable', {
				service: 'mobile',
				operation: method,
				reason: 'HTTP 401 without refresh token'
			});
		}
		if (result.response.status === 401) throw new SessionExpiredError();
		const payload = (result.payload ?? {}) as { error?: { message?: string }; data?: unknown };
		if (!result.response.ok || payload.error)
			throw new EdupointApiError(
				payload.error?.message ?? `StudentVUE mobile ${method} failed.`,
				'mobile',
				method,
				result.response.status >= 500
			);
		return payload.data ?? payload;
	}

	private async contextRequest(extra: Record<string, unknown> = {}) {
		await this.ready;
		if (!this.context) throw new Error('StudentVUE mobile context is unavailable.');
		console.info('[GradeCompass Edupoint] mobile-context-ready', {
			service: 'mobile',
			childIntIDPresent: this.context.childIntID > 0,
			orgYearPresent: Boolean(this.context.orgYearGU)
		});
		return {
			childIntID: this.context.childIntID,
			languageCode: this.context.languageCode,
			orgYearGU: this.context.orgYearGU,
			...extra
		};
	}

	async gradebook(reportPeriod?: number) {
		await this.ready;
		if (!this.context) throw new Error('StudentVUE mobile session is unavailable.');
		const request = {
			childIntID: this.context.childIntID,
			languageCode: this.context.languageCode
		};
		// StudentVUE omits reportPeriod and sends an empty school-year value on
		// the initial request; the service chooses the current period and returns
		// reportingPeriods[]. Explicit period switches include the school year.
		if (reportPeriod !== undefined) {
			Object.assign(request, {
				reportPeriod,
				concurrentSchOrgYearGU: this.context.orgYearGU
			});
		}
		return mobileGradebookToXml(await this.authorizedCall('Gradebook', request));
	}

	async calendar(): Promise<PortalCalendar> {
		await this.ready;
		const today = new Date().toISOString().slice(0, 10);
		return normalizeMobileCalendar(
			await this.authorizedCall(
				'GetCalendarData',
				await this.contextRequest({ date: today, startDate: today, endDate: today })
			)
		);
	}

	async studentInfo(): Promise<StudentInfo> {
		await this.ready;
		const payload = (await this.authorizedCall(
			'GetStudentInfoData',
			await this.contextRequest()
		)) as {
			studentInfoXML?: Record<string, unknown>;
		};
		const info = payload.studentInfoXML;
		if (!info) throw new Error('StudentVUE mobile API returned no student information.');
		return {
			FormattedName: String(info.formattedName ?? ''),
			PermID: Number(info.permID ?? 0),
			Gender: String(info.gender ?? ''),
			Grade: Number(info.grade ?? 0),
			Photo: String(info.photo ?? ''),
			'_xmlns:xsd': '',
			'_xmlns:xsi': '',
			_Type: String(info.type ?? ''),
			_ShowPhysicianAndDentistInfo: String(Boolean(info.showPhysicianAndDentistInfo))
		};
	}

	async documents() {
		await this.ready;
		return normalizeMobileDocuments(
			await this.authorizedCall('GetStudentDocuments', await this.contextRequest())
		);
	}

	async document(documentGU: string) {
		await this.ready;
		return normalizeMobileDocumentContent(
			await this.authorizedCall(
				'GetStudentDocumentContent',
				await this.contextRequest({ documentGU })
			)
		);
	}

	close() {
		this.session?.close();
		this.session = undefined;
		this.accessToken = undefined;
		this.refreshToken = undefined;
		this.context = undefined;
	}
}

export function createMobileStudentSession(domain: string, userID: string, password: string) {
	return new MobileStudentSession(domain, userID, password);
}

export function createBrowserPortalSession(
	domain: string,
	userID: string,
	password: string,
	loginPath = '/PXP2_Login_Student.aspx?regenerateSessionId=true'
) {
	return new BrowserPortalSession(domain, userID, password, loginPath);
}

export type BrowserPortal = BrowserPortalSession;

export async function readAttendance(portal: BrowserPortal): Promise<PortalAttendance> {
	const response = await portal.fetch('/PXP2_Attendance.aspx?AGU=0');
	const html = await response.text();
	const terms: PortalAttendance['terms'] = [];
	const calendar: PortalAttendance['calendar'] = [];
	const raw = html.match(
		/PXP\.StudentAttendanceData\s*=\s*(\{[\s\S]*?\});\s*PXP\.Translations/i
	)?.[1];
	if (raw) {
		try {
			const data = JSON.parse(raw).attendanceData?.Calendar;
			const startMatch = String(data?.startDate ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
			if (startMatch && Array.isArray(data?.attData)) {
				const start = new Date(
					Number(startMatch[3]),
					Number(startMatch[1]) - 1,
					Number(startMatch[2])
				);
				calendar.push(
					...data.attData.map((entry: any, index: number) => {
						const date = new Date(start);
						date.setDate(start.getDate() + index);
						return {
							date: date.toISOString().slice(0, 10),
							type: numeric(entry?.Type),
							reason: entry?.Reason ? decode(String(entry.Reason)) : undefined,
							holiday: Boolean(entry?.HolType)
						};
					})
				);
			}
		} catch {
			// Keep the course attendance even when calendar metadata is malformed.
		}
	}
	const section = html.match(
		/<div\b[^>]*id="attendance-by-course"[^>]*>([\s\S]*?)(?=<div\b[^>]*id="attendance-by-period")/i
	)?.[1];
	if (!section) return { terms, calendar };
	for (const term of section.matchAll(
		/<tbody\b[^>]*data-term-name="([^"]+)"[^>]*>([\s\S]*?)(?=<tbody\b[^>]*data-term-name=|$)/gi
	)) {
		const courses: PortalAttendance['terms'][number]['courses'] = [];
		for (const row of (term[2] ?? '').matchAll(
			/<tr\b(?=[^>]*\bdata-guid\s*=)(?![^>]*\b(?:empty-row|att-course-details)\b)[^>]*>([\s\S]*?)<\/tr>/gi
		)) {
			const cells = [...(row[1] ?? '').matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
				clean(cell[1])
			);
			const courseId = row[0].match(/\bdata-guid="([^"]+)"/i)?.[1];
			if (courseId && cells.length >= 7 && cells[1])
				courses.push({
					course: cells[1],
					courseId,
					present: numeric(cells[2]),
					tardy: numeric(cells[3]),
					absent: numeric(cells[4]),
					excused: numeric(cells[5]),
					unexcused: numeric(cells[6])
				});
		}
		if (courses.length) terms.push({ name: decode(term[1] ?? ''), courses });
	}
	return { terms, calendar };
}

export async function readCalendar(portal: BrowserPortal): Promise<PortalCalendar> {
	const response = await portal.fetch('/PXP2_Calendar.aspx?AGU=0');
	const html = await response.text();
	const payload = JSON.parse(html.match(/PXP\.CalendarData\s*=\s*(\{[\s\S]*?\});/i)?.[1] ?? '{}');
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

export async function readDocuments(
	portal: BrowserPortal
): Promise<DocumentsResult['StudentDocuments']> {
	const response = await portal.fetch('/PXP2_Documents.aspx?AGU=0');
	const html = await response.text();
	const source = html.match(/"dataSource":(\[\{"DocumentUploadDate"[\s\S]*?\]),"noDataText"/i)?.[1];
	if (!source) throw new Error('Edupoint returned an unexpected documents page.');
	return {
		StudentDocumentDatas: {
			StudentDocumentData: JSON.parse(source).flatMap((entry: any) => {
				const title = String(entry.DocumentTitle ?? '');
				const token = title.match(/docToken=([^"&]+)/i)?.[1];
				return token
					? [
							{
								_DocumentGU: token,
								_DocumentFileName: clean(title),
								_DocumentDate: String(entry.DocumentUploadDate ?? ''),
								_DocumentType: String(entry.DocumentCategory ?? ''),
								_DocumentComment: clean(title)
							}
						]
					: [];
			})
		}
	} as DocumentsResult['StudentDocuments'];
}

function parseMailBody(html: string) {
	const start = html.indexOf('{', html.search(/<div\b[^>]*id=["']json-result["'][^>]*>/i));
	const end = html.lastIndexOf('</div>');
	if (start < 0 || end <= start) throw new Error('Edupoint returned an unreadable mail response.');
	return JSON.parse(html.slice(start, end));
}

function normalizeMessage(message: any): PortalMessage {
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

export async function readMail(
	portal: BrowserPortal,
	messageId?: string
): Promise<PortalMail | PortalMessage> {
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
	const response = await portal.fetch(`/st_api/ST.Messaging/${endpoint}?PORTAL=3`, {
		method: 'POST',
		headers: {
			Authorization: 'Bearer authorized',
			'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
		},
		body: new URLSearchParams({ data: JSON.stringify(params) })
	});
	const payload = parseMailBody(await response.text());
	if (!payload?.Result) throw new Error('Edupoint returned an unexpected mail response.');
	return messageId
		? normalizeMessage(payload.Result)
		: {
				messages: Array.isArray(payload.Result.data)
					? payload.Result.data.map(normalizeMessage)
					: [],
				totalCount: numeric(payload.Result.totalCount)
			};
}

export async function readDocument(portal: BrowserPortal, token: string) {
	if (!/^[A-Za-z0-9+/=_-]+$/.test(token)) throw new Error('Invalid document token.');
	const response = await portal.fetch(
		`/PXP_ShowDocument.aspx?AGU=0&docToken=${encodeURIComponent(token)}`
	);
	return {
		bytes: await response.arrayBuffer(),
		contentType: response.headers.get('content-type') ?? 'application/pdf'
	};
}

export async function readScheduledPeriods(portal: BrowserPortal, dates: string[]) {
	const result: Record<string, number> = {};
	let next = 0;
	const worker = async () => {
		while (next < dates.length) {
			const isoDate = dates[next++];
			if (!isoDate) continue;
			const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
			if (!match) continue;
			const response = await portal.fetch('/Service/PXP2WebCommonService.asmx/DayContent', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json; charset=utf-8' },
				body: JSON.stringify({ date: `${match[2]}/${match[3]}/${match[1]}` })
			});
			try {
				const inner = JSON.parse(JSON.parse(await response.text()).d);
				const returned = new Date(String(inner?.date ?? ''));
				result[isoDate] =
					returned.getFullYear() === Number(match[1]) &&
					returned.getMonth() + 1 === Number(match[2]) &&
					returned.getDate() === Number(match[3]) &&
					Array.isArray(inner?.schools?.[0]?.classes)
						? inner.schools[0].classes.length
						: 0;
			} catch {
				result[isoDate] = 0;
			}
		}
	};
	await Promise.all(Array.from({ length: Math.min(6, dates.length) }, worker));
	return result;
}

/** Full missed periods for one date, using the portal calendar's detail method. */
export async function readMissedPeriods(portal: BrowserPortal, isoDate: string) {
	const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) throw new Error('Invalid attendance date.');
	const response = await portal.fetch('/service/PXP2Communication.asmx/AttGetCalendarDay', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json; charset=utf-8', AGU: '0' },
		body: JSON.stringify({ agu: 0, date: `${match[2]}/${match[3]}/${match[1]}` })
	});
	const payload = JSON.parse(await response.text());
	if (payload?.d?.Error?.Message) throw new Error(String(payload.d.Error.Message));
	return countMissedPeriods(payload?.d?.Data);
}

export async function readGradebookPage(portal: BrowserPortal): Promise<PortalGradebookPage> {
	const response = await portal.fetch('/PXP2_Gradebook.aspx?AGU=0');
	const html = await response.text();
	const periods = JSON.parse(
		html.match(/PXP\.GBFocusData\s*=\s*(\{[\s\S]*?\});/i)?.[1] ?? '{}'
	).GradingPeriods;
	return {
		empty: !html.includes('gb-class-header'),
		reportPeriodCount: Array.isArray(periods) ? periods.length : 0
	};
}

type GradeCourse = {
	id: string;
	name: string;
	period: string;
	room: string;
	teacher: string;
	mark: string;
	percentage: string;
	focus?: { control: string; parameters: Record<string, unknown> };
};

function xml(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

function parseGradeCourses(html: string): GradeCourse[] {
	const headers = [...html.matchAll(/<div\b[^>]*\bgb-class-header\b[^>]*>/gi)];
	return headers.flatMap((header, index) => {
		const block = html.slice(header.index ?? 0, headers[index + 1]?.index ?? html.length);
		const id = attr(header[0], 'data-guid');
		const title = clean(
			block.match(/class="[^"]*\bcourse-title\b[^"]*"[^>]*>([\s\S]*?)<\/button>/i)?.[1]
		);
		if (!id || !title) return [];
		const periodMatch = title.match(/^([A-Za-z0-9]+)\s*:\s*(.*)$/);
		const titleButton = block.match(/<button\b[^>]*\bcourse-title\b[^>]*>/i)?.[0] ?? '';
		let focus: GradeCourse['focus'];
		try {
			const parsed = JSON.parse(decode(attr(titleButton, 'data-focus') ?? ''));
			if (parsed.LoadParams?.ControlName && parsed.FocusArgs)
				focus = { control: String(parsed.LoadParams.ControlName), parameters: parsed.FocusArgs };
		} catch {
			// The visible mark remains useful when a focus payload is malformed.
		}
		const score = clean(block.match(/<span\s+class="score"[^>]*>([\s\S]*?)<\/span>/i)?.[1]);
		return [
			{
				id,
				name: (periodMatch?.[2] ?? title).trim(),
				period: periodMatch?.[1] ?? '',
				room: clean(block.match(/class="teacher-room[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1]).replace(
					/^Room:\s*/i,
					''
				),
				teacher: clean(block.match(/class="pxp-contact-info"[^>]*>([\s\S]*?)<\/span>/i)?.[1]),
				mark: clean(block.match(/<span\s+class="mark"[^>]*>([\s\S]*?)<\/span>/i)?.[1]) || 'N/A',
				percentage: score.match(/-?\d+(?:\.\d+)?/)?.[0] ?? '',
				focus
			}
		];
	});
}

function parseGradePeriods(html: string) {
	try {
		const periods = JSON.parse(
			html.match(/PXP\.GBFocusData\s*=\s*(\{[\s\S]*?\});/i)?.[1] ?? '{}'
		).GradingPeriods;
		return (Array.isArray(periods) ? periods : []).map((period: any, index: number) => ({
			name: String(period.Name ?? period.name ?? period.GradePeriod ?? `Report Period ${index}`),
			index,
			gradePeriodGU: String(period.GU ?? ''),
			markPeriodGU: String(period.MarkPeriods?.[0]?.GU ?? '')
		}));
	} catch {
		return [];
	}
}

async function gradeCourseData(
	portal: BrowserPortal,
	course: GradeCourse,
	period?: { gradePeriodGU: string; markPeriodGU: string }
) {
	if (!course.focus)
		return {
			assignments: [],
			categories: [] as Array<{
				name: string;
				weight: string;
				points: string;
				pointsPossible: string;
				mark: string;
			}>
		};
	const parameters = {
		...course.focus.parameters,
		...(period ? { gradePeriodGU: period.gradePeriodGU, markPeriodGU: period.markPeriodGU } : {})
	};
	const headers = {
		'Content-Type': 'application/json; charset=UTF-8',
		CURRENT_WEB_PORTAL: 'StudentVUE',
		WINDOW_ID: ''
	};
	await portal.fetch('/service/PXP2Communication.asmx/LoadControl', {
		method: 'POST',
		headers,
		body: JSON.stringify({ request: { control: course.focus.control, parameters } })
	});
	const itemsResponse = await portal.fetch('/api/GB/ClientSideData/Transfer', {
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
	const groups = JSON.parse(await itemsResponse.text()).responseData?.data;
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
	const classResponse = await portal.fetch('/api/GB/ClientSideData/Transfer', {
		method: 'POST',
		headers,
		body: JSON.stringify({
			FriendlyName: 'genericdata.classdata',
			Method: 'GetClassData',
			Async: false,
			Parameters: '{}'
		})
	});
	const classData = JSON.parse(await classResponse.text());
	const measureTypes = new Map<string, string>(
		(Array.isArray(classData.measureTypes) ? classData.measureTypes : []).map((measure: any) => [
			String(measure.id),
			String(measure.name ?? '')
		])
	);
	const gradesByMeasure = new Map<string, any>(
		(Array.isArray(classData.measureTypeGrades) ? classData.measureTypeGrades : []).map(
			(grade: any) => [String(grade.measureTypeId), grade]
		)
	);
	const assignments = (Array.isArray(classData.assignments) ? classData.assignments : []).map(
		(item: any) => {
			const content = itemById.get(String(item.gradeBookId)) ?? {};
			const hasScore = item.score !== null && item.score !== undefined && String(item.score) !== '';
			const categoryId = Number(item.gradeBookCategoryId);
			return {
				id: String(item.gradeBookId ?? item.resultID ?? ''),
				title: decode(String(content.title ?? item.title ?? '')),
				type:
					measureTypes.get(String(item.measureTypeId)) ??
					decode(String(content.assignmentType ?? '')),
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
	const categories = [...measureTypes.entries()].map(([id, name]) => {
		const grade = gradesByMeasure.get(id);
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
		mark: classGrade?.calculatedMark ? String(classGrade.calculatedMark) : course.mark,
		percentage:
			classGrade?.totalWeightedPercentage == null
				? course.percentage
				: String(classGrade.totalWeightedPercentage)
	};
}

export async function readGradebook(portal: BrowserPortal, requestedIndex?: number) {
	const page = await portal.fetch('/PXP2_Gradebook.aspx?AGU=0');
	const html = await page.text();
	const courses = parseGradeCourses(html);
	if (!courses.length)
		throw new Error('Edupoint returned a gradebook page without any course rows.');
	const periods = parseGradePeriods(html);
	const activeIndex = Math.min(Math.max(requestedIndex ?? 0, 0), Math.max(periods.length - 1, 0));
	const active = periods[activeIndex] ?? { name: 'Current Grades', index: 0 };
	const courseXml = (
		await Promise.all(
			courses.map(async (course) => {
				let data: any = { assignments: [], categories: [] };
				try {
					data = await gradeCourseData(portal, course, periods[activeIndex]);
				} catch {
					/* Keep the visible course row when detail APIs are unavailable. */
				}
				const assignments = data.assignments
					.filter((item: any) => item.id && item.title)
					.map(
						(item: any) =>
							`<Assignment GradebookID="${xml(item.id)}" Measure="${xml(item.title)}" Type="${xml(item.type)}" Date="${xml(item.date)}" DueDate="${xml(item.dueDate)}"${item.hasScore ? ` Score="${xml(item.points)}" ScoreCalValue="${xml(item.points)}"` : ''} ScoreMaxValue="${xml(item.pointsPossible)}" DisplayScore="${xml(item.hasScore ? item.grade || item.points : 'Not Graded')}" ScoreType="Raw Score" Points="${xml(item.hasScore && item.pointsPossible ? `${item.points} / ${item.pointsPossible}` : item.pointsPossible ? `${item.pointsPossible} Points Possible` : 'Points Possible')}"${item.hasScore ? ` Point="${xml(item.points)}"` : ''} PointPossible="${xml(item.pointsPossible)}" Notes="${xml(item.notes)}" TeacherID="" StudentID="" MeasureDescription="" HasDropBox="false" DropStartDate="" DropEndDate=""/>`
					)
					.join('');
				const categories = data.categories
					.filter((category: any) => category.name)
					.map(
						(category: any) =>
							`<AssignmentGradeCalc Type="${xml(category.name)}" Weight="${xml(category.weight)}" Points="${xml(category.points)}" PointsPossible="${xml(category.pointsPossible)}" WeightedPct="" CalculatedMark="${xml(category.mark)}"/>`
					)
					.join('');
				console.info('[GradeCompass Edupoint] gradebook-categories', {
					source: 'web-fallback',
					periodIndex: requestedIndex ?? 0,
					course: course.name,
					categories: data.categories
				});
				return `<Course Period="${xml(course.period)}" Title="${xml(course.name)}" CourseName="${xml(course.name)}" CourseID="${xml(course.id)}" Room="${xml(course.room)}" Staff="${xml(course.teacher)}" StaffEMail="" StaffGU="" ImageType="" HighlightPercentageCutOffForProgressBar="0" UsesRichContent="false"><Marks><Mark MarkName="${xml(data.mark ?? course.mark)}" ShortMarkName="${xml(data.mark ?? course.mark)}" CalculatedScoreString="${xml(data.mark ?? course.mark)}" CalculatedScoreRaw="${xml(data.percentage ?? course.percentage)}"><GradeCalculationSummary>${categories}</GradeCalculationSummary><Assignments>${assignments}</Assignments></Mark></Marks></Course>`;
			})
		)
	).join('');
	const reporting = (periods.length ? periods : [{ name: 'Current Grades', index: 0 }])
		.map(
			(period) =>
				`<ReportPeriod GradePeriod="${xml(period.name)}" Index="${period.index}" StartDate="" EndDate=""/>`
		)
		.join('');
	const body = `<Gradebook Type="" ErrorMessage="" HideStandardGraphInd="false" HideMarksColumnElementary="false" HidePointsColumnElementary="false" HidePercentSecondary="false" DisplayStandardsData="false" GBStandardsTabDefault="false"><ReportingPeriods>${reporting}</ReportingPeriods><ReportingPeriod GradePeriod="${xml(active.name)}" Index="${active.index}" StartDate="" EndDate=""/><Courses>${courseXml}</Courses></Gradebook>`;
	return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
