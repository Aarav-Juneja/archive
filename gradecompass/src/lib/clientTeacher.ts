import { PUBLIC_WISP_URL } from '$env/static/public';
import type { StudentInfoResult } from '$lib/types/StudentInfo';
import type { TeacherAttendanceResult } from '$lib/types/TeacherAttendance';
import type { TeacherGradebookResult } from '$lib/types/TeacherGradebook';
import type { SeatingChartResult } from '$lib/types/TeacherSeatingChart';
import { XMLParser } from 'fast-xml-parser';
import { SessionExpiredError } from './sessionExpiry';

type Session = {
	base_url: string;
	fetch(input: string, init?: RequestInit): Promise<Response>;
	close(): void;
};

type Libcurl = {
	load_wasm(url?: string): Promise<void>;
	set_websocket(url: string): void;
	HTTPSession: new (options?: { enable_cookies?: boolean }) => Session;
};

let libcurlReady: Promise<Libcurl> | undefined;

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
			return libcurl as Libcurl;
		});
	}
	return libcurlReady;
}

function validateDomain(input: string) {
	const domain = input.trim().toLowerCase();
	if (
		!/^[a-z0-9.-]+$/.test(domain) ||
		(!domain.endsWith('.edupoint.com') && domain !== 'edupoint.com')
	)
		throw new Error('Enter a valid Edupoint district domain, such as district-tvue.edupoint.com.');
	return domain;
}

function escapeXml(value: string) {
	return value.replace(
		/[<>&'"]/g,
		(character) =>
			({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[character]!
	);
}

function paramsXml(params: Record<string, unknown>, override?: string) {
	return (
		override ??
		Object.entries(params)
			.map(([key, value]) => `<${key}>${escapeXml(String(value))}</${key}>`)
			.join('')
	);
}

function soapEnvelope(
	operation: 'ProcessWebServiceRequest' | 'ProcessWebServiceRequestMultiWeb',
	account: TeacherSoapAccount,
	method: string,
	params: Record<string, unknown>,
	override?: string
) {
	return `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><${operation} xmlns="http://edupoint.com/webservices/"><userID>${escapeXml(account.userID)}</userID><password>${escapeXml(account.password)}</password><skipLoginLog>true</skipLoginLog><parent>false</parent><webServiceHandleName>PXPWebServices</webServiceHandleName><methodName>${escapeXml(method)}</methodName><paramStr>&lt;Params&gt;${paramsXml(params, override)}&lt;/Params&gt;</paramStr></${operation}></soap12:Body></soap12:Envelope>`;
}

const envelopeParser = new XMLParser({ ignoreDeclaration: true });
const resultParser = new XMLParser({
	ignoreAttributes: false,
	ignoreDeclaration: true,
	attributeNamePrefix: '_',
	attributeValueProcessor: (_name, value) =>
		value === 'true' ? true : value === 'false' ? false : value
});

function resultXml(body: string, operation: string) {
	const parsed = envelopeParser.parse(body);
	const envelope = parsed['soap:Envelope'] ?? parsed['soap12:Envelope'] ?? parsed['Envelope'];
	const bodyNode = envelope?.['soap:Body'] ?? envelope?.['soap12:Body'] ?? envelope?.Body;
	const result = bodyNode?.[`${operation}Response`]?.[`${operation}Result`];
	if (typeof result !== 'string') throw new Error('Edupoint returned an unreadable SOAP response.');
	return result;
}

function parseResult<T>(xml: string) {
	const result = resultParser.parse(xml);
	if (result.RT_ERROR)
		throw new Error(result.RT_ERROR._ERROR_MESSAGE ?? 'Edupoint rejected the request.');
	return result as T;
}

export class TeacherSoapAccount {
	readonly domain: string;
	readonly userID: string;
	readonly password: string;
	private session?: Session;
	private ready: Promise<void>;

	constructor(domain: string, userID: string, password: string) {
		this.domain = validateDomain(domain);
		this.userID = userID;
		this.password = password;
		this.ready = this.connect();
	}

	private async connect() {
		const libcurl = await getLibcurl();
		const session = new libcurl.HTTPSession({ enable_cookies: false });
		session.base_url = `https://${this.domain}`;
		this.session = session;
	}

	private async call<T>(method: string, params: Record<string, unknown> = {}, override?: string) {
		await this.ready;
		if (!this.password) throw new SessionExpiredError();
		if (!this.session) throw new Error('The browser SOAP session is unavailable.');
		let lastError: unknown;
		for (const path of [
			'/Service/PXPCommunication.asmx',
			'/RefreshTokenStreamber600/Service/PXPCommunication.asmx'
		]) {
			for (const operation of [
				'ProcessWebServiceRequest',
				'ProcessWebServiceRequestMultiWeb'
			] as const) {
				try {
					const response = await this.session.fetch(`https://${this.domain}${path}`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/soap+xml; charset=utf-8' },
						body: soapEnvelope(operation, this, method, params, override)
					});
					if (response.status === 401) throw new SessionExpiredError();
					if (!response.ok) throw new Error(`Edupoint returned HTTP ${response.status}.`);
					return parseResult<T>(resultXml(await response.text(), operation));
				} catch (error) {
					if (error instanceof SessionExpiredError) throw error;
					lastError = error;
				}
			}
		}
		throw lastError instanceof Error
			? lastError
			: new Error(`Edupoint did not return a response for ${method}.`);
	}

	async authenticate() {
		await this.call('GradeBookInitialData');
	}

	gradebook() {
		return this.call<TeacherGradebookResult>('GradeBookInitialData');
	}

	setScore(params: {
		gradeBookID: string;
		studentGU: string;
		assignmentGU: string;
		score: string;
	}) {
		return this.call('GradeBookSetScore', {
			GradeBookID: params.gradeBookID,
			StudentGU: params.studentGU,
			AssignmentGU: params.assignmentGU,
			Score: params.score
		});
	}

	attendance(sectionGU: string, date: string) {
		return this.call<TeacherAttendanceResult>('TakeAttendance', {
			SectionGU: sectionGU,
			AttendanceDate: date
		});
	}

	submitAttendance(
		sectionGU: string,
		date: string,
		entries: { studentGU: string; code: string }[]
	) {
		const students = entries
			.map(
				(entry) =>
					`<Student StudentGU="${escapeXml(entry.studentGU)}" AttendanceCode="${escapeXml(entry.code)}"/>`
			)
			.join('');
		return this.call(
			'TakeAttendance',
			{},
			`<SectionGU>${escapeXml(sectionGU)}</SectionGU><AttendanceDate>${escapeXml(date)}</AttendanceDate><Students>${students}</Students>`
		);
	}

	async seatingChart(sectionGU: string) {
		for (const method of ['GetClassInfoData', 'ClassInfoData', 'GetSeatingChartData']) {
			try {
				return await this.call<SeatingChartResult>(method, { SectionGU: sectionGU });
			} catch {
				// Districts differ; absence of a read method means an empty chart.
			}
		}
		return undefined;
	}

	saveSeatingChart(
		sectionGU: string,
		rows: number,
		cols: number,
		seats: { row: number; col: number; studentGU?: string }[]
	) {
		const seatXml = seats
			.filter((seat) => seat.studentGU)
			.map(
				(seat) =>
					`<Seat Row="${seat.row}" Col="${seat.col}" StudentGU="${escapeXml(seat.studentGU!)}"/>`
			)
			.join('');
		return this.call(
			'ClassInfoUpdateData',
			{},
			`<ClassData SectionGU="${escapeXml(sectionGU)}"><SeatingCharts><SeatingChartDefinition Rows="${rows}" Cols="${cols}"><Seats>${seatXml}</Seats></SeatingChartDefinition></SeatingCharts></ClassData>`
		);
	}

	studentInfo(studentGU: string) {
		return this.call<StudentInfoResult>('StudentInfo', { StudentGU: studentGU });
	}

	close() {
		this.session?.close();
		this.session = undefined;
	}
}
