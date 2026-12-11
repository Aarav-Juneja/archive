import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import {
	createBrowserPortalSession,
	createMobileStudentSession,
	readAttendance,
	readCalendar,
	readDocument,
	readDocuments,
	readGradebook,
	readGradebookPage,
	readMail,
	readMissedPeriods,
	readScheduledPeriods,
	type BrowserPortal
} from './clientPortal';
import { SessionExpiredError } from './sessionExpiry';
import type { GradebookResult } from './types/Gradebook';
import type { PortalAttendance } from './types/PortalAttendance';
import type { PortalCalendar } from './types/PortalCalendar';
import type { PortalGradebookPage } from './types/PortalGradebookPage';
import type { PortalMail, PortalMessage } from './types/PortalMail';
import type { StudentInfo } from './types/StudentInfo';

export const Operation = {
	Request: 'ProcessWebServiceRequest',
	RequestMultiWeb: 'ProcessWebServiceRequestMultiWeb'
} as const;

export type Operation = (typeof Operation)[keyof typeof Operation];

const alwaysArray = [
	'Gradebook.Courses.Course',
	'Gradebook.Courses.Course.Marks.Mark',
	'Gradebook.Courses.Course.Marks.Mark.Assignments.Assignment',
	'Gradebook.Courses.Course.Marks.Mark.Assignments.Assignment.Resources.Resource',
	'Gradebook.ReportingPeriods.ReportPeriod',
	'Attendance.Absences.Absence'
];

const envelopeParser = new XMLParser({ ignoreDeclaration: true });

const resultParser = new XMLParser({
	ignoreAttributes: false,
	ignoreDeclaration: true,
	attributeNamePrefix: '_',
	isArray: (_name, jpath) => typeof jpath === 'string' && alwaysArray.includes(jpath),
	attributeValueProcessor: (_name, value) =>
		value === 'true' ? true : value === 'false' ? false : value
});

/** For use only with output of xml parser; applies only to non-attributes */
function convertEmptyElementToNull<T>(obj: T): T {
	if (typeof obj !== 'object' || obj === null) return obj;

	if (Array.isArray(obj)) return obj.map(convertEmptyElementToNull) as T;

	const newObj: any = {};
	for (const [key, val] of Object.entries(obj)) {
		if (val === '' && !key.startsWith('_')) {
			newObj[key] = null;
		} else {
			newObj[key] = convertEmptyElementToNull(val);
		}
	}
	return newObj;
}

const builder = new XMLBuilder({ ignoreAttributes: false, attributeNamePrefix: '_' });

export const unwrapEnvelope = (envelopeStr: string, operation: Operation): string =>
	envelopeParser.parse(envelopeStr)['soap:Envelope']['soap:Body'][`${operation}Response`][
		`${operation}Result`
	];

export const wrapEnvelope = (body: string, operation: Operation): string =>
	builder.build({
		'?xml': { _version: '1.0', _encoding: 'utf-8' },
		'soap:Envelope': {
			'_xmlns:soap': 'http://www.w3.org/2003/05/soap-envelope',
			'_xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
			'_xmlns:xsd': 'http://www.w3.org/2001/XMLSchema',
			'soap:Body': {
				[`${operation}Response`]: {
					_xmlns: 'http://edupoint.com/webservices/',
					[`${operation}Result`]: body
				}
			}
		}
	});

export function parseResult<T>(resultStr: string): T {
	const result = resultParser.parse(resultStr);

	if (result.RT_ERROR) throw new Error(result.RT_ERROR._ERROR_MESSAGE);

	return result;
}

export const parseGradebookXML = (resultStr: string) =>
	convertEmptyElementToNull(parseResult<GradebookResult>(resultStr).Gradebook);

export class StudentAccount {
	domain: string;
	userID: string;
	password: string;
	private credentialReady: Promise<void> = Promise.resolve();
	private portal?: BrowserPortal;
	private mobilePortal?: ReturnType<typeof createMobileStudentSession>;
	private operationSequence = 0;

	constructor(domain: string, userID: string, password: string) {
		this.domain = domain;
		this.userID = userID;
		this.password = password;
	}

	setCredentialLoader(loader: () => Promise<string | undefined>) {
		this.credentialReady = loader()
			.then((password) => {
				if (password) this.password = password;
			})
			.catch(() => undefined);
	}

	private async runOperation<T>(operation: string, callback: () => Promise<T>): Promise<T> {
		const operationId = ++this.operationSequence;
		const startedAt = performance.now();
		console.info('[GradeCompass Edupoint] operation-start', {
			operationId,
			operation,
			domain: this.domain
		});
		try {
			await this.credentialReady;
			if (!this.password) throw new SessionExpiredError();
			const result = await callback();
			console.info('[GradeCompass Edupoint] operation-success', {
				operationId,
				operation,
				durationMs: Math.round(performance.now() - startedAt)
			});
			return result;
		} catch (error) {
			console.error('[GradeCompass Edupoint] operation-failed', {
				operationId,
				operation,
				durationMs: Math.round(performance.now() - startedAt),
				error:
					error instanceof Error
						? { name: error.name, message: error.message }
						: { name: 'UnknownError', message: String(error) }
			});
			throw error;
		}
	}

	async checkLogin() {
		await this.runOperation('login', () => this.getPortal().authenticate());
	}

	private getPortal() {
		if (!this.portal)
			this.portal = createBrowserPortalSession(this.domain, this.userID, this.password);
		return this.portal;
	}

	async gradebook(reportPeriod?: number) {
		return this.runOperation('gradebook', async () => {
			await this.credentialReady;
			let mobileError: unknown;
			try {
				return new Response(await this.getMobilePortal().gradebook(reportPeriod), {
					headers: { 'Content-Type': 'application/xml; charset=utf-8' }
				});
			} catch (error) {
				mobileError = error;
				console.warn('[GradeCompass Edupoint] fallback', {
					operation: 'gradebook',
					from: 'mobile',
					to: 'web',
					reason:
						error instanceof Error
							? { name: error.name, message: error.message }
							: { name: 'UnknownError', message: String(error) }
				});
			}

			try {
				return await readGradebook(this.getPortal(), reportPeriod);
			} catch (webError) {
				throw new AggregateError(
					[mobileError, webError],
					'Gradebook is unavailable from both StudentVUE mobile and web services.'
				);
			}
		});
	}

	private getMobilePortal() {
		if (!this.mobilePortal)
			this.mobilePortal = createMobileStudentSession(this.domain, this.userID, this.password);
		return this.mobilePortal;
	}

	async gradebookPage(): Promise<PortalGradebookPage> {
		return this.runOperation('gradebook-page', () => readGradebookPage(this.getPortal()));
	}

	async attendance(): Promise<PortalAttendance> {
		return this.runOperation('attendance', () => readAttendance(this.getPortal()));
	}

	async calendar(): Promise<PortalCalendar> {
		return this.runOperation('calendar', async () => {
			await this.credentialReady;
			try {
				return await this.getMobilePortal().calendar();
			} catch (error) {
				console.warn('[GradeCompass Edupoint] fallback', {
					operation: 'calendar',
					from: 'mobile',
					to: 'web',
					reason: error instanceof Error ? error.message : String(error)
				});
				return readCalendar(this.getPortal());
			}
		});
	}

	async studentInfo(): Promise<StudentInfo> {
		return this.runOperation('student-info', async () => {
			await this.credentialReady;
			return this.getMobilePortal().studentInfo();
		});
	}

	/** Periods actually scheduled per date (YYYY-MM-DD) — not every period meets every day. */
	async periodsScheduled(dates: string[]): Promise<Record<string, number>> {
		return this.runOperation('scheduled-periods', () =>
			readScheduledPeriods(this.getPortal(), dates)
		);
	}

	async missedPeriods(date: string) {
		return this.runOperation('missed-periods', () => readMissedPeriods(this.getPortal(), date));
	}

	async documents() {
		return this.runOperation('documents', async () => {
			await this.credentialReady;
			try {
				return await this.getMobilePortal().documents();
			} catch (error) {
				console.warn('[GradeCompass Edupoint] fallback', {
					operation: 'documents',
					from: 'mobile',
					to: 'web',
					reason: error instanceof Error ? error.message : String(error)
				});
				return readDocuments(this.getPortal());
			}
		});
	}

	async mailData() {
		return this.runOperation('mail-list', () => readMail(this.getPortal()) as Promise<PortalMail>);
	}

	async mailMessage(messageId: string): Promise<PortalMessage> {
		return this.runOperation(
			'mail-message',
			() => readMail(this.getPortal(), messageId) as Promise<PortalMessage>
		);
	}

	async document(token: string) {
		return this.runOperation('document-download', async () => {
			await this.credentialReady;
			return token.startsWith('mobile:')
				? this.getMobilePortal().document(token.slice('mobile:'.length))
				: readDocument(this.getPortal(), token);
		});
	}

	close() {
		this.portal?.close();
		this.portal = undefined;
		this.mobilePortal?.close();
		this.mobilePortal = undefined;
	}
}
