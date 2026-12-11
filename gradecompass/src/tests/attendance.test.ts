import { parseAttendance } from '$lib/server/edupoint';
import { expect, test } from 'bun:test';

test('attendance parser keeps course rows separate from period totals', () => {
	const html = `
		<script>PXP.StudentAttendanceData = {"attendanceData":{"Calendar":{"startDate":"08/13/2026","attData":[{"Type":11},{"Type":4,"Reason":"Holiday","HolType":"Hol"}]}}}; PXP.Translations = {};</script>
		<div id="attendance-by-course">
			<tbody data-term-name="All">
				<tr class="empty-row"><td>No Data to Display</td></tr>
				<tr data-guid="course-1"><td>+</td><td>AP Calculus BC (HP)</td><td>4</td><td>1</td><td>0</td><td>0</td><td>0</td></tr>
				<tr data-guid="course-1" class="att-course-details"><td colspan="100%"><table><tbody><tr class="empty-row"><td>No Data</td></tr></tbody></table></td></tr>
				<tr data-guid="course-2"><td>+</td><td>AP English (HP)</td><td>3</td><td>0</td><td>1</td><td>1</td><td>0</td></tr>
			</tbody>
		</div>
		<div id="attendance-by-period">
			<tbody data-term-name="All">
				<tr data-guid="period-1"><td>+</td><td>Period 1</td><td>8:30 AM</td><td>9:27 AM</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
			</tbody>
		</div>`;

		expect(parseAttendance(html)).toEqual({
		terms: [
			{
				name: 'All',
				courses: [
					{ course: 'AP Calculus BC (HP)', courseId: 'course-1', present: 4, tardy: 1, absent: 0, excused: 0, unexcused: 0 },
					{ course: 'AP English (HP)', courseId: 'course-2', present: 3, tardy: 0, absent: 1, excused: 1, unexcused: 0 }
				]
			}
		],
		calendar: [
			{ date: '2026-08-13', type: 11, reason: undefined, holiday: false },
			{ date: '2026-08-14', type: 4, reason: 'Holiday', holiday: true }
		]
	});
});
