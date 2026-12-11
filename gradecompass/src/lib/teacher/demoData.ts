import type { PortalCalendar } from '$lib/types/PortalCalendar';
import type { PortalMail, PortalMessage } from '$lib/types/PortalMail';
import type { StudentInfo } from '$lib/types/StudentInfo';
import type { TeacherAttendanceResult } from '$lib/types/TeacherAttendance';
import type { TeacherGradebookResult, TeacherStudent } from '$lib/types/TeacherGradebook';
import type { SeatingChartResult, SeatingChartSeat } from '$lib/types/TeacherSeatingChart';
import { toArray } from './synergy';

/**
 * Self-contained demo data for the teacher portal. Unlike the old MSW-based student demo,
 * this never touches the network — the demo login swaps in a `DemoTeacherAccount` (see
 * `./demoAccount`) that reads and mutates this module's state directly, since gradebook,
 * attendance, and mail now go through server-side proxy routes that a browser-side mock
 * can't intercept.
 */

const roster = [
	{ gu: 'demo-stu-1', first: 'Ava', last: 'Thompson', grade: 10, gender: 'F', permId: 100001 },
	{ gu: 'demo-stu-2', first: 'Liam', last: 'Chen', grade: 10, gender: 'M', permId: 100002 },
	{ gu: 'demo-stu-3', first: 'Sophia', last: 'Patel', grade: 10, gender: 'F', permId: 100003 },
	{ gu: 'demo-stu-4', first: 'Noah', last: 'Martinez', grade: 10, gender: 'M', permId: 100004 },
	{ gu: 'demo-stu-5', first: 'Isabella', last: 'Kim', grade: 11, gender: 'F', permId: 100005 },
	{ gu: 'demo-stu-6', first: 'Mason', last: 'Johnson', grade: 11, gender: 'M', permId: 100006 },
	{ gu: 'demo-stu-7', first: 'Mia', last: 'Rodriguez', grade: 12, gender: 'F', permId: 100007 },
	{ gu: 'demo-stu-8', first: 'Ethan', last: 'Davis', grade: 12, gender: 'M', permId: 100008 }
];

export const demoStudentInfoByGU: Record<string, StudentInfo> = Object.fromEntries(
	roster.map((student) => [
		student.gu,
		{
			FormattedName: `${student.last}, ${student.first}`,
			PermID: student.permId,
			Gender: student.gender,
			Grade: student.grade,
			Photo: '',
			'_xmlns:xsd': 'http://www.w3.org/2001/XMLSchema',
			'_xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
			_Type: 'Student',
			_ShowPhysicianAndDentistInfo: 'false'
		}
	])
);

function studentsFor(guIndexes: number[], scores: Record<string, string>[]) {
	return guIndexes.map((studentIndex, index): TeacherStudent => {
		const student = roster[studentIndex]!;
		return {
			_StudentGU: student.gu,
			_FirstName: student.first,
			_LastName: student.last,
			Scores: {
				Score: Object.entries(scores[index] ?? {}).map(([assignmentGU, score]) => ({
					_AssignmentGU: assignmentGU,
					_GradebookResultID: `${student.gu}:${assignmentGU}`,
					_Score: score,
					_Points: score
				}))
			}
		};
	});
}

export const demoGradebook: TeacherGradebookResult = {
	GradeBookInitialData: {
		TeacherGU: 'demo-teacher',
		ClassLists: {
			ClassList: [
				{
					_SectionGU: 'demo-sec-algebra1',
					_GradeBookID: 'demo-gb-algebra1',
					_CourseTitle: 'Algebra I (P)',
					_Period: '2',
					_Room: '204',
					GradeBookCategoriesDataList: {
						GradeBookCategoryData: [
							{ _GradeBookCategoryID: 'cat-hw', _Name: 'Homework' },
							{ _GradeBookCategoryID: 'cat-quiz', _Name: 'Quizzes' },
							{ _GradeBookCategoryID: 'cat-test', _Name: 'Tests' }
						]
					},
					GradeBookMeasureDataList: {
						GradeBookAssignmentData: [
							{
								_AssignmentGU: 'a-alg-hw1',
								_Name: 'HW 1 - Linear Equations',
								_GradeBookCategoryID: 'cat-hw',
								_Points: '20'
							},
							{
								_AssignmentGU: 'a-alg-hw2',
								_Name: 'HW 2 - Systems of Equations',
								_GradeBookCategoryID: 'cat-hw',
								_Points: '20'
							},
							{
								_AssignmentGU: 'a-alg-quiz1',
								_Name: 'Quiz 1 - Graphing',
								_GradeBookCategoryID: 'cat-quiz',
								_Points: '25'
							},
							{
								_AssignmentGU: 'a-alg-test1',
								_Name: 'Test 1 - Unit 1 Exam',
								_GradeBookCategoryID: 'cat-test',
								_Points: '100'
							}
						]
					},
					StudentList: {
						Student: studentsFor(
							[0, 1, 2, 3, 4, 5],
							[
								{ 'a-alg-hw1': '20', 'a-alg-hw2': '18', 'a-alg-quiz1': '23', 'a-alg-test1': '92' },
								{ 'a-alg-hw1': '17', 'a-alg-hw2': '20', 'a-alg-quiz1': '25', 'a-alg-test1': '98' },
								{ 'a-alg-hw1': '15', 'a-alg-hw2': '14', 'a-alg-quiz1': '19', 'a-alg-test1': '78' },
								{ 'a-alg-hw1': '20', 'a-alg-hw2': '16', 'a-alg-quiz1': '21' },
								{ 'a-alg-hw1': '18', 'a-alg-hw2': '19', 'a-alg-quiz1': '24', 'a-alg-test1': '88' },
								{ 'a-alg-hw1': '12', 'a-alg-hw2': '10', 'a-alg-quiz1': '15', 'a-alg-test1': '61' }
							]
						)
					}
				},
				{
					_SectionGU: 'demo-sec-geometry',
					_GradeBookID: 'demo-gb-geometry',
					_CourseTitle: 'Geometry Honors (P)',
					_Period: '4',
					_Room: '210',
					GradeBookCategoriesDataList: {
						GradeBookCategoryData: [
							{ _GradeBookCategoryID: 'cat-hw', _Name: 'Homework' },
							{ _GradeBookCategoryID: 'cat-quiz', _Name: 'Quizzes' },
							{ _GradeBookCategoryID: 'cat-test', _Name: 'Tests' }
						]
					},
					GradeBookMeasureDataList: {
						GradeBookAssignmentData: [
							{
								_AssignmentGU: 'a-geo-hw1',
								_Name: 'HW 1 - Angle Relationships',
								_GradeBookCategoryID: 'cat-hw',
								_Points: '15'
							},
							{
								_AssignmentGU: 'a-geo-quiz1',
								_Name: 'Quiz 1 - Triangle Congruence',
								_GradeBookCategoryID: 'cat-quiz',
								_Points: '30'
							},
							{
								_AssignmentGU: 'a-geo-test1',
								_Name: 'Test 1 - Proofs Exam',
								_GradeBookCategoryID: 'cat-test',
								_Points: '100'
							}
						]
					},
					StudentList: {
						Student: studentsFor(
							[1, 3, 4, 6, 7],
							[
								{ 'a-geo-hw1': '15', 'a-geo-quiz1': '27', 'a-geo-test1': '95' },
								{ 'a-geo-hw1': '13', 'a-geo-quiz1': '22' },
								{ 'a-geo-hw1': '14', 'a-geo-quiz1': '29', 'a-geo-test1': '91' },
								{ 'a-geo-hw1': '15', 'a-geo-quiz1': '25', 'a-geo-test1': '84' },
								{ 'a-geo-hw1': '11', 'a-geo-quiz1': '18', 'a-geo-test1': '70' }
							]
						)
					}
				},
				{
					_SectionGU: 'demo-sec-calcbc',
					_GradeBookID: 'demo-gb-calcbc',
					_CourseTitle: 'AP Calculus BC (P)',
					_Period: '6',
					_Room: '108',
					GradeBookCategoriesDataList: {
						GradeBookCategoryData: [
							{ _GradeBookCategoryID: 'cat-hw', _Name: 'Homework' },
							{ _GradeBookCategoryID: 'cat-quiz', _Name: 'Quizzes' },
							{ _GradeBookCategoryID: 'cat-test', _Name: 'Tests' }
						]
					},
					GradeBookMeasureDataList: {
						GradeBookAssignmentData: [
							{
								_AssignmentGU: 'a-calc-hw1',
								_Name: 'HW 1 - Limits',
								_GradeBookCategoryID: 'cat-hw',
								_Points: '20'
							},
							{
								_AssignmentGU: 'a-calc-quiz1',
								_Name: 'Quiz 1 - Derivatives',
								_GradeBookCategoryID: 'cat-quiz',
								_Points: '25'
							},
							{
								_AssignmentGU: 'a-calc-test1',
								_Name: 'Test 1 - Unit 1 Exam',
								_GradeBookCategoryID: 'cat-test',
								_Points: '100'
							}
						]
					},
					StudentList: {
						Student: studentsFor(
							[0, 2, 4, 5, 6, 7],
							[
								{ 'a-calc-hw1': '19', 'a-calc-quiz1': '24', 'a-calc-test1': '96' },
								{ 'a-calc-hw1': '20', 'a-calc-quiz1': '25', 'a-calc-test1': '99' },
								{ 'a-calc-hw1': '18', 'a-calc-quiz1': '22' },
								{ 'a-calc-hw1': '14', 'a-calc-quiz1': '17', 'a-calc-test1': '73' },
								{ 'a-calc-hw1': '20', 'a-calc-quiz1': '23', 'a-calc-test1': '90' },
								{ 'a-calc-hw1': '16', 'a-calc-quiz1': '19', 'a-calc-test1': '81' }
							]
						)
					}
				}
			]
		}
	}
};

export const demoAttendanceCodes = [
	{ _AttendanceCodeID: 'A', _Description: 'Absent' },
	{ _AttendanceCodeID: 'T', _Description: 'Tardy' },
	{ _AttendanceCodeID: 'E', _Description: 'Excused Absence' }
];

export const demoAttendanceBySection: Record<string, TeacherAttendanceResult> = {};
for (const cls of toArray(demoGradebook.GradeBookInitialData?.ClassLists?.ClassList)) {
	if (!cls._SectionGU) continue;
	const students = toArray(cls.StudentList?.Student);
	demoAttendanceBySection[cls._SectionGU] = {
		AttendanceData: {
			AttendanceCodes: { AttendanceCode: demoAttendanceCodes },
			Students: {
				Student: students.map((student, index) => ({
					_StudentGU: student._StudentGU,
					_FirstName: student._FirstName,
					_LastName: student._LastName,
					_AttendanceCodeID: index === 0 ? 'A' : index === 1 ? 'T' : ''
				}))
			}
		}
	};
}

export const demoSeatingChartsBySection: Record<
	string,
	{ rows: number; cols: number; seats: SeatingChartSeat[] }
> = {
	'demo-sec-algebra1': {
		rows: 3,
		cols: 4,
		seats: [
			{ row: 0, col: 0, studentGU: 'demo-stu-1' },
			{ row: 0, col: 1, studentGU: 'demo-stu-2' },
			{ row: 0, col: 2, studentGU: 'demo-stu-3' },
			{ row: 1, col: 0, studentGU: 'demo-stu-4' },
			{ row: 1, col: 1, studentGU: 'demo-stu-5' },
			{ row: 1, col: 3, studentGU: 'demo-stu-6' }
		]
	}
};

export function demoSeatingChartResult(sectionGU: string): SeatingChartResult | undefined {
	const chart = demoSeatingChartsBySection[sectionGU];
	if (!chart) return undefined;
	return {
		ClassData: {
			SeatingCharts: {
				SeatingChartDefinition: {
					_Rows: String(chart.rows),
					_Cols: String(chart.cols),
					Seats: {
						Seat: chart.seats.map((seat) => ({
							_Row: String(seat.row),
							_Col: String(seat.col),
							_StudentGU: seat.studentGU
						}))
					}
				}
			}
		}
	};
}

const demoMessages: PortalMessage[] = [
	{
		id: 'demo-msg-1',
		subject: 'Grades due Friday',
		body: '<p>Reminder that first quarter grades are due by end of day Friday. Thanks for your hard work this term!</p>',
		sentAt: '2026-08-03T09:00:00',
		sentAtLong: 'Monday, August 3, 2026 9:00 AM',
		from: { name: 'Principal Alvarez', type: 'Staff' },
		to: [{ name: 'You', type: 'Teacher' }],
		attachments: []
	},
	{
		id: 'demo-msg-2',
		subject: "Question about Ava's missed test",
		body: '<p>Hi, Ava was out sick last week and missed the Unit 1 exam. When would be a good time for her to make it up?</p>',
		sentAt: '2026-08-02T14:30:00',
		sentAtLong: 'Sunday, August 2, 2026 2:30 PM',
		from: { name: 'Thompson, Robert', type: 'Parent' },
		to: [{ name: 'You', type: 'Teacher' }],
		attachments: []
	},
	{
		id: 'demo-msg-3',
		subject: 'PD Day - Monday, August 10th',
		body: '<p>Just a reminder that next Monday is a professional development day. No students. Sessions begin at 8am in the library.</p>',
		sentAt: '2026-07-30T16:00:00',
		sentAtLong: 'Thursday, July 30, 2026 4:00 PM',
		from: { name: 'District Office', type: 'Staff' },
		to: [{ name: 'All Staff', type: 'Group' }],
		attachments: []
	},
	{
		id: 'demo-msg-4',
		subject: 'Field trip permission forms',
		body: '<p>Please remind your homeroom students to turn in the science museum field trip permission forms by Wednesday.</p>',
		sentAt: '2026-07-28T11:15:00',
		sentAtLong: 'Tuesday, July 28, 2026 11:15 AM',
		from: { name: 'Front Office', type: 'Staff' },
		to: [{ name: 'You', type: 'Teacher' }],
		attachments: []
	}
];

export const demoMail: PortalMail = {
	messages: demoMessages,
	totalCount: demoMessages.length
};

export function demoMailMessage(id: string) {
	return demoMessages.find((message) => message.id === id) ?? demoMessages[0];
}

export const demoCalendar: PortalCalendar = {
	events: [
		{
			id: 'demo-evt-1',
			title: 'Staff Meeting',
			description: 'Weekly staff meeting in the library.',
			date: '2026-08-06',
			time: '3:30 PM'
		},
		{
			id: 'demo-evt-2',
			title: 'Progress Reports Due',
			description: 'Submit progress reports for all sections.',
			date: '2026-08-08'
		},
		{
			id: 'demo-evt-3',
			title: 'Parent-Teacher Conferences',
			description: 'Sign-up sheet posted in the main office.',
			date: '2026-08-14',
			time: '4:00 PM - 7:00 PM'
		},
		{
			id: 'demo-evt-4',
			title: 'Professional Development Day',
			description: 'No students. Sessions begin at 8am.',
			date: '2026-08-10'
		}
	]
};
