import {
	createBrowserPortalSession,
	readCalendar,
	readMail,
	type BrowserPortal
} from '$lib/clientPortal';
import { TeacherSoapAccount } from '$lib/clientTeacher';
import type { PortalMail, PortalMessage } from '$lib/types/PortalMail';

/**
 * Coerces a possibly-singular fast-xml-parser node into an array. The teacher XML shapes
 * are reconstructed from decompiled strings rather than a live response, so it's not
 * confirmed which list fields fast-xml-parser will treat as arrays; callers should always
 * read list fields through this instead of assuming `Array.isArray`.
 */
export function toArray<T>(value: T | T[] | undefined | null): T[] {
	if (value === undefined || value === null) return [];
	return Array.isArray(value) ? value : [value];
}

export class TeacherAccount {
	domain: string;
	userID: string;
	password: string;
	private soap: TeacherSoapAccount;
	private webPortal?: BrowserPortal;

	constructor(domain: string, userID: string, password: string) {
		this.domain = domain;
		this.userID = userID;
		this.password = password;
		this.soap = new TeacherSoapAccount(domain, userID, password);
	}

	private getWebPortal() {
		if (!this.webPortal)
			this.webPortal = createBrowserPortalSession(
				this.domain,
				this.userID,
				this.soap.password,
				'/PXP2_Login_Teacher.aspx?regenerateSessionId=true'
			);
		return this.webPortal;
	}

	async checkLogin() {
		await this.soap.authenticate();
	}

	async gradebook() {
		return this.soap.gradebook();
	}

	async setScore(params: {
		gradeBookID: string;
		studentGU: string;
		assignmentGU: string;
		score: string;
	}) {
		await this.soap.setScore(params);
	}

	async attendance(sectionGU: string, date: string) {
		return this.soap.attendance(sectionGU, date);
	}

	async submitAttendance(
		sectionGU: string,
		date: string,
		entries: { studentGU: string; code: string }[]
	) {
		await this.soap.submitAttendance(sectionGU, date, entries);
	}

	/** Returns `undefined` if the district has no working read method for seating charts. */
	async seatingChart(sectionGU: string) {
		return this.soap.seatingChart(sectionGU);
	}

	async saveSeatingChart(
		sectionGU: string,
		rows: number,
		cols: number,
		seats: { row: number; col: number; studentGU?: string }[]
	) {
		await this.soap.saveSeatingChart(sectionGU, rows, cols, seats);
	}

	async studentInfo(studentGU: string) {
		return this.soap.studentInfo(studentGU);
	}

	async mailData() {
		return (await readMail(this.getWebPortal())) as PortalMail;
	}

	async mailMessage(messageId: string) {
		return (await readMail(this.getWebPortal(), messageId)) as PortalMessage | undefined;
	}

	async calendar() {
		return await readCalendar(this.getWebPortal());
	}
}
