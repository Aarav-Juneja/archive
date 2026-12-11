#!/usr/bin/env bun

type FetchResult = {
	url: string;
	status: number;
	headers: Headers;
	body: string;
	redirects: string[];
};

const DEFAULT_BASE_URL = 'https://ca-pleas-psv.edupoint.com';

const command = process.argv[2] ?? 'help';
const baseUrl = normalizeBaseUrl(process.env.EDUPOINT_BASE_URL ?? DEFAULT_BASE_URL);
const cookie = process.env.EDUPOINT_COOKIE;
const json = process.argv.includes('--json');

if (!cookie && command !== 'help') {
	fail(
		'Missing EDUPOINT_COOKIE. Example: EDUPOINT_COOKIE="ASP.NET_SessionId=...; EESPSV=..." bun run edupoint status'
	);
}

switch (command) {
	case 'status':
		await status();
		break;
	case 'modules':
		await modules();
		break;
	case 'student-info':
		await studentInfo();
		break;
	case 'attendance':
		await attendance();
		break;
	case 'gradebook':
		await gradebook();
		break;
	case 'page':
		await page(process.argv[3]);
		break;
	case 'help':
	case '--help':
	case '-h':
		help();
		break;
	default:
		fail(`Unknown command: ${command}`);
}

async function status() {
	const res = await fetchPage('/Home_PXP2.aspx');
	const portal = matchText(res.body, /CURRENT_WEB_PORTAL\s*=\s*'([^']+)'/);
	const authenticated = !isLoginPage(res);
	const sessionTimeout = matchText(res.body, /PXP\.SessionTimeout\s*=\s*(\d+)/);
	const navigation = extractNavigation(res.body);

	write({
		authenticated,
		portal,
		status: res.status,
		finalUrl: res.url,
		redirects: res.redirects,
		sessionTimeoutSeconds: sessionTimeout ? Number(sessionTimeout) : undefined,
		moduleCount: navigation.length
	});
}

async function modules() {
	const res = await fetchPage('/Home_PXP2.aspx');
	const navigation = extractNavigation(res.body);
	write(navigation.map((item) => pick(item, ['description', 'url', 'activeClass'])));
}

async function studentInfo() {
	const res = await fetchPage('/PXP2_Student.aspx?AGU=0');
	ensureNotLogin(res);
	const values = parseLabelValueCells(res.body);
	write({
		status: res.status,
		finalUrl: res.url,
		values
	});
}

async function attendance() {
	const res = await fetchPage('/PXP2_Attendance.aspx?AGU=0');
	ensureNotLogin(res);
	const terms = parseAttendanceTerms(res.body);
	write({
		status: res.status,
		finalUrl: res.url,
		terms
	});
}

async function gradebook() {
	const res = await fetchPage('/PXP2_Gradebook.aspx?AGU=0');
	const redirectedHome = res.redirects.some((url) => url.endsWith('/Home_PXP2.aspx'));
	const available =
		!redirectedHome && /Gradebook|Grade Book|Assignments|Report Period/.test(res.body);
	write({
		available,
		status: res.status,
		finalUrl: res.url,
		redirects: res.redirects,
		note: available
			? 'Gradebook page appears available for this session.'
			: 'Gradebook route redirected or did not render gradebook data for this session.'
	});
}

async function page(pathArg: string | undefined) {
	if (!pathArg) fail('Usage: bun run edupoint page /PXP2_Attendance.aspx?AGU=0');
	const res = await fetchPage(pathArg);
	write({
		status: res.status,
		finalUrl: res.url,
		redirects: res.redirects,
		contentType: res.headers.get('content-type'),
		contentLength: res.body.length,
		title: stripTags(matchText(res.body, /<title[^>]*>([\s\S]*?)<\/title>/i) ?? '').trim(),
		loginPage: isLoginPage(res)
	});
}

async function fetchPage(pathOrUrl: string, maxRedirects = 5): Promise<FetchResult> {
	let url = pathOrUrl.startsWith('http')
		? pathOrUrl
		: `${baseUrl}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
	const redirects: string[] = [];

	for (let i = 0; i <= maxRedirects; i++) {
		const res = await fetch(url, {
			method: 'GET',
			redirect: 'manual',
			headers: {
				Cookie: cookie ?? '',
				'User-Agent': 'gradecompass-readonly-cli/0.1'
			}
		});

		if (res.status >= 300 && res.status < 400) {
			const location = res.headers.get('location');
			if (!location) break;
			url = new URL(location, url).toString();
			redirects.push(url);
			continue;
		}

		return {
			url,
			status: res.status,
			headers: res.headers,
			body: await res.text(),
			redirects
		};
	}

	fail(`Too many redirects while fetching ${pathOrUrl}`);
}

function extractNavigation(html: string): Record<string, unknown>[] {
	const marker = 'PXP.NavigationData =';
	const start = html.indexOf(marker);
	if (start === -1) return [];
	const braceStart = html.indexOf('[', start);
	if (braceStart === -1) return [];
	const raw = readBalanced(html, braceStart, '[', ']');
	if (!raw) return [];

	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

function parseLabelValueCells(html: string): Record<string, string> {
	const values: Record<string, string> = {};
	const cellRegex =
		/<td\b[^>]*>\s*<span class="tbl_label">([\s\S]*?)<\/span>\s*<br\s*\/?>\s*([\s\S]*?)<\/td>/gi;
	let match: RegExpExecArray | null;
	while ((match = cellRegex.exec(html))) {
		const label = clean(match[1]);
		const value = clean(match[2]);
		if (label) values[label] = value;
	}
	return values;
}

function parseAttendanceTerms(html: string) {
	const terms: Record<string, Array<Record<string, string>>> = {};
	const tbodyRegex = /<tbody\b[^>]*data-term-name="([^"]+)"[^>]*>([\s\S]*?)<\/tbody>/gi;
	let tbodyMatch: RegExpExecArray | null;

	while ((tbodyMatch = tbodyRegex.exec(html))) {
		const term = decodeHtml(tbodyMatch[1]);
		const rows = terms[term] ?? [];
		const body = tbodyMatch[2];
		const rowRegex = /<tr\b(?![^>]*\b(?:empty-row|att-course-details)\b)[^>]*>([\s\S]*?)<\/tr>/gi;
		let rowMatch: RegExpExecArray | null;

		while ((rowMatch = rowRegex.exec(body))) {
			const cells = [...rowMatch[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
				clean(cell[1])
			);
			if (cells.length >= 7) {
				rows.push({
					name: cells[1],
					present: cells[2],
					tardy: cells[3],
					absent: cells[4],
					excused: cells[5],
					unexcused: cells[6]
				});
			}
		}

		if (rows.length) terms[term] = rows;
	}

	return terms;
}

function ensureNotLogin(res: FetchResult) {
	if (isLoginPage(res)) {
		fail(`Session is not authenticated for ${res.url}`);
	}
}

function isLoginPage(res: FetchResult) {
	const pathname = new URL(res.url).pathname;
	return (
		/Login_PXP\.aspx|PXP2_Login/i.test(pathname) ||
		/ParentVUE and StudentVUE Access|ParentVUE Account Access|StudentVUE Account Access|Online Registration Account Access/.test(
			res.body
		)
	);
}

function readBalanced(source: string, start: number, open: string, close: string) {
	let depth = 0;
	let inString: '"' | null = null;
	let escaped = false;

	for (let i = start; i < source.length; i++) {
		const char = source[i];
		if (inString) {
			if (escaped) {
				escaped = false;
			} else if (char === '\\') {
				escaped = true;
			} else if (char === inString) {
				inString = null;
			}
			continue;
		}

		if (char === '"') inString = char;
		else if (char === open) depth++;
		else if (char === close) {
			depth--;
			if (depth === 0) return source.slice(start, i + 1);
		}
	}
}

function matchText(source: string, regex: RegExp) {
	return regex.exec(source)?.[1];
}

function clean(value: string | undefined) {
	return decodeHtml(
		stripTags(value ?? '')
			.replace(/\s+/g, ' ')
			.trim()
	);
}

function stripTags(value: string) {
	return value.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ');
}

function decodeHtml(value: string) {
	return value
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'");
}

function pick(source: Record<string, unknown>, keys: string[]) {
	const out: Record<string, unknown> = {};
	for (const key of keys) out[key] = source[key];
	return out;
}

function normalizeBaseUrl(url: string) {
	return url.replace(/\/+$/, '');
}

function write(value: unknown) {
	if (json || typeof value !== 'object') {
		console.log(JSON.stringify(value, null, 2));
		return;
	}
	console.log(JSON.stringify(value, null, 2));
}

function fail(message: string): never {
	console.error(message);
	process.exit(1);
}

function help() {
	console.log(`Read-only Edupoint CLI

Usage:
  EDUPOINT_COOKIE="ASP.NET_SessionId=...; EESPSV=..." bun run edupoint <command>

Commands:
  status          Check whether the cookie reaches an authenticated StudentVUE shell
  modules         List visible portal modules from Home_PXP2.aspx
  student-info    Extract the Student Info page's label/value table
  attendance      Extract attendance summary rows by term
  gradebook       Check whether the gradebook route renders or redirects
  page <path>     Fetch a page and print metadata only

Environment:
  EDUPOINT_BASE_URL  Defaults to ${DEFAULT_BASE_URL}
  EDUPOINT_COOKIE    Required for all network commands
`);
}
