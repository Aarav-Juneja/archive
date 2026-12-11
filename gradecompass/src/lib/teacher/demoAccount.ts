import type { StudentInfoResult } from '$lib/types/StudentInfo';
import type { TeacherAttendanceResult } from '$lib/types/TeacherAttendance';
import type { TeacherGradebookResult, TeacherStudent } from '$lib/types/TeacherGradebook';
import type { SeatingChartResult } from '$lib/types/TeacherSeatingChart';
import {
	demoAttendanceBySection,
	demoCalendar,
	demoGradebook,
	demoMail,
	demoMailMessage,
	demoSeatingChartResult,
	demoSeatingChartsBySection,
	demoStudentInfoByGU
} from './demoData';
import { TeacherAccount, toArray } from './synergy';

const DEMO_DOMAIN = 'grades.aaravjuneja.com';

/** A small artificial delay so the demo doesn't feel like it's skipping loading states. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 250));

function findStudent(studentGU: string): TeacherStudent | undefined {
	for (const cls of toArray(demoGradebook.GradeBookInitialData?.ClassLists?.ClassList)) {
		const match = toArray(cls.StudentList?.Student).find((s) => s._StudentGU === studentGU);
		if (match) return match;
	}
	return undefined;
}

/**
 * Stands in for `TeacherAccount` in demo mode. Reads and mutates the in-memory data in
 * `./demoData` directly instead of hitting the network — the real account's calls all go
 * through server-side proxy routes that a browser-side mock can't intercept, so this
 * substitutes the whole account object rather than mocking a transport layer.
 */
export class DemoTeacherAccount extends TeacherAccount {
	constructor() {
		super(DEMO_DOMAIN, 'demo.teacher', '');
	}

	override async checkLogin() {
		await settle();
	}

	override async gradebook(): Promise<TeacherGradebookResult> {
		await settle();
		return structuredClone(demoGradebook);
	}

	override async setScore(params: {
		gradeBookID: string;
		studentGU: string;
		assignmentGU: string;
		score: string;
	}) {
		await settle();
		const student = findStudent(params.studentGU);
		if (!student) return;
		const scores = (student.Scores ??= { Score: [] });
		const list = (scores.Score = Array.isArray(scores.Score)
			? scores.Score
			: scores.Score
				? [scores.Score]
				: []);
		const existing = list.find((score) => score._AssignmentGU === params.assignmentGU);
		if (existing) {
			existing._Score = params.score;
			existing._Points = params.score;
		} else {
			list.push({
				_AssignmentGU: params.assignmentGU,
				_GradebookResultID: `${params.studentGU}:${params.assignmentGU}`,
				_Score: params.score,
				_Points: params.score
			});
		}
	}

	override async attendance(sectionGU: string): Promise<TeacherAttendanceResult> {
		await settle();
		return structuredClone(demoAttendanceBySection[sectionGU] ?? { AttendanceData: {} });
	}

	override async submitAttendance(
		sectionGU: string,
		_date: string,
		entries: { studentGU: string; code: string }[]
	) {
		await settle();
		const section = demoAttendanceBySection[sectionGU];
		if (!section?.AttendanceData?.Students) return;
		const students = Array.isArray(section.AttendanceData.Students.Student)
			? section.AttendanceData.Students.Student
			: section.AttendanceData.Students.Student
				? [section.AttendanceData.Students.Student]
				: [];
		for (const entry of entries) {
			const student = students.find((s) => s._StudentGU === entry.studentGU);
			if (student) student._AttendanceCodeID = entry.code;
		}
	}

	override async seatingChart(sectionGU: string): Promise<SeatingChartResult | undefined> {
		await settle();
		return demoSeatingChartResult(sectionGU);
	}

	override async saveSeatingChart(
		sectionGU: string,
		rows: number,
		cols: number,
		seats: { row: number; col: number; studentGU?: string }[]
	) {
		await settle();
		demoSeatingChartsBySection[sectionGU] = { rows, cols, seats };
	}

	override async studentInfo(studentGU: string): Promise<StudentInfoResult> {
		await settle();
		const info = demoStudentInfoByGU[studentGU];
		return { StudentInfo: info ?? demoStudentInfoByGU['demo-stu-1']! };
	}

	override async mailData() {
		await settle();
		return structuredClone(demoMail);
	}

	override async mailMessage(messageId: string) {
		await settle();
		return structuredClone(demoMailMessage(messageId));
	}

	override async calendar() {
		await settle();
		return structuredClone(demoCalendar);
	}
}
