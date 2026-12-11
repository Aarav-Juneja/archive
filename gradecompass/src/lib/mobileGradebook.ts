type MobileRecord = Record<string, unknown>;

function asRecord(value: unknown): MobileRecord | undefined {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as MobileRecord)
		: undefined;
}

function asArray(value: unknown): MobileRecord[] {
	const values = Array.isArray(value)
		? value
		: value === null || value === undefined
			? []
			: [value];
	return values.flatMap((item) => {
		const record = asRecord(item);
		return record ? [record] : [];
	});
}

function text(value: unknown, fallback = '') {
	return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
		? String(value)
		: fallback;
}

export function mobileGradebookToXml(payload: unknown) {
	const gradebook = asRecord(asRecord(payload)?.traditionalGradebook);
	if (!gradebook) {
		throw new Error('StudentVUE mobile API returned no traditional gradebook data.');
	}
	const reportingPeriods = asArray(gradebook.reportingPeriods);
	const activePeriod = asRecord(gradebook.reportingPeriod) ?? {};
	const categoryDebug = asArray(gradebook.courses).map((course) => {
		const mark = asArray(course.marks)[0] ?? {};
		return {
			course: text(course.courseName ?? course.name),
			categories: asArray(mark.gradeCalculationSummary).map((category) => ({
				name: text(category.type),
				weight: text(category.weight),
				points: text(category.points),
				pointsPossible: text(category.pointsPossible),
				weightedPct: text(category.weightedPct),
				calculatedMark: text(category.calculatedMark)
			}))
		};
	});
	console.info('[GradeCompass gradebook categories]', {
		source: 'mobile',
		periodIndex: text(activePeriod.index),
		periodName: text(activePeriod.gradePeriod),
		courses: categoryDebug
	});
	const periodXml = reportingPeriods
		.map(
			(period, index) =>
				`<ReportPeriod GradePeriod="${xmlAttribute(text(period.gradePeriod, 'Report Period'))}" Index="${xmlAttribute(text(period.index, String(index)))}" StartDate="${xmlAttribute(text(period.startDate))}" EndDate="${xmlAttribute(text(period.endDate))}"/>`
		)
		.join('');
	const coursesXml = asArray(gradebook.courses)
		.map((course) => {
			const mark = asArray(course.marks)[0] ?? {};
			const categories = asArray(mark.gradeCalculationSummary)
				.map(
					(category) =>
						`<AssignmentGradeCalc Type="${xmlAttribute(text(category.type))}" Weight="${xmlAttribute(text(category.weight))}" Points="${xmlAttribute(text(category.points))}" PointsPossible="${xmlAttribute(text(category.pointsPossible))}" WeightedPct="${xmlAttribute(text(category.weightedPct))}" CalculatedMark="${xmlAttribute(text(category.calculatedMark))}"/>`
				)
				.join('');
			const assignments = asArray(mark.assignments)
				.map(
					(assignment) =>
						`<Assignment GradebookID="${xmlAttribute(text(assignment.gradebookID))}" Measure="${xmlAttribute(text(assignment.measure))}" Type="${xmlAttribute(text(assignment.type))}" Date="${xmlAttribute(text(assignment.date))}" DueDate="${xmlAttribute(text(assignment.dueDate))}"${assignment.score !== null && assignment.score !== undefined ? ` Score="${xmlAttribute(text(assignment.score))}"` : ''} ScoreCalValue="${xmlAttribute(text(assignment.scoreCalValue))}" ScoreMaxValue="${xmlAttribute(text(assignment.scoreMaxValue))}" DisplayScore="${xmlAttribute(text(assignment.displayScore))}" ScoreType="${xmlAttribute(text(assignment.scoreType, 'Raw Score'))}" Points="${xmlAttribute(text(assignment.points))}" Point="${xmlAttribute(text(assignment.point))}" PointPossible="${xmlAttribute(text(assignment.pointPossible))}" Notes="${xmlAttribute(text(assignment.notes))}" TeacherID="${xmlAttribute(text(assignment.teacherID))}" StudentID="${xmlAttribute(text(assignment.studentID))}" MeasureDescription="${xmlAttribute(text(assignment.measureDescription))}" HasDropBox="${String(Boolean(assignment.hasDropBox))}" DropStartDate="${xmlAttribute(text(assignment.dropStartDate))}" DropEndDate="${xmlAttribute(text(assignment.dropEndDate))}"/>`
				)
				.join('');
			const courseName = text(course.courseName ?? course.name);
			return `<Course Period="${xmlAttribute(text(course.period))}" Title="${xmlAttribute(courseName)}" CourseName="${xmlAttribute(courseName)}" CourseID="${xmlAttribute(text(course.courseID ?? course.courseId))}" Room="${xmlAttribute(text(course.room))}" Staff="${xmlAttribute(text(course.staff ?? course.teacher))}" StaffEMail="${xmlAttribute(text(course.staffEMail))}" StaffGU="${xmlAttribute(text(course.staffGU))}" ImageType="${xmlAttribute(text(course.imageType))}" HighlightPercentageCutOffForProgressBar="${xmlAttribute(text(course.highlightPercentageCutOffForProgressBar, '0'))}" UsesRichContent="${String(Boolean(course.usesRichContent))}"><Marks><Mark MarkName="${xmlAttribute(text(mark.markName))}" ShortMarkName="${xmlAttribute(text(mark.shortMarkName))}" CalculatedScoreString="${xmlAttribute(text(mark.calculatedScoreString))}" CalculatedScoreRaw="${xmlAttribute(text(mark.calculatedScoreRaw))}"><GradeCalculationSummary>${categories}</GradeCalculationSummary><Assignments>${assignments}</Assignments></Mark></Marks></Course>`;
		})
		.join('');
	const currentIndex = text(activePeriod.index, '0');
	const currentName = text(activePeriod.gradePeriod, 'Current Grades');
	return `<Gradebook Type="" ErrorMessage="" HideStandardGraphInd="${String(Boolean(gradebook.hideStandardGraphInd))}" HideMarksColumnElementary="${String(Boolean(gradebook.hideMarksColumnElementary))}" HidePointsColumnElementary="${String(Boolean(gradebook.hidePointsColumnElementary))}" HidePercentSecondary="${String(Boolean(gradebook.hidePercentSecondary))}" DisplayStandardsData="${String(Boolean(gradebook.displayStandardsData))}" GBStandardsTabDefault="${String(Boolean(gradebook.gbStandardsTabDefault))}"><ReportingPeriods>${periodXml}</ReportingPeriods><ReportingPeriod GradePeriod="${xmlAttribute(currentName)}" Index="${xmlAttribute(currentIndex)}" StartDate="${xmlAttribute(text(activePeriod.startDate))}" EndDate="${xmlAttribute(text(activePeriod.endDate))}"/><Courses>${coursesXml}</Courses></Gradebook>`;
}

function xmlAttribute(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}
