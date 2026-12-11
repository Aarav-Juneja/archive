import {
	calculateTranscriptGpas,
	calculateUcGpa,
	parseReportedTranscriptGpa,
	parseTranscriptLines
} from '$lib/transcript';
import { textItemsToLines } from '$lib/transcriptPdf';
import { expect, test } from 'bun:test';

test('parses transcript rows and calculates credit-weighted GPAs', () => {
	const courses = parseTranscriptLines([
		'2024 - 2025 Grade 11',
		'+ * 1010 AP ENGLISH LANGUAGE 5.00 A',
		'+ * 2020 AP CALCULUS BC 5.00 B+',
		'3030 PHYSICAL EDUCATION 5.00 A-'
	]);

	expect(courses).toEqual([
		expect.objectContaining({ name: 'AP ENGLISH LANGUAGE', grade: 'A', credits: 5 }),
		expect.objectContaining({ name: 'AP CALCULUS BC', grade: 'B+', credits: 5 }),
		expect.objectContaining({ name: 'PHYSICAL EDUCATION', grade: 'A-', credits: 5 })
	]);

	const [cumulative, byYear] = calculateTranscriptGpas(courses);
	expect(cumulative).toMatchObject({
		label: 'Cumulative high school',
		credits: 15,
		unweightedGpa: 3.7666666666666666,
		weightedGpa: 4.433333333333334
	});
	expect(byYear).toMatchObject({
		label: '2024-2025',
		credits: 15,
		unweightedGpa: 3.7666666666666666,
		weightedGpa: 4.433333333333334
	});
});

test('treats A-plus and A-minus as an A', () => {
	const courses = parseTranscriptLines([
		'2024 - 2025 Grade: 11',
		'1000 HISTORY 5.00 A+',
		'1010 ENGLISH 5.00 A-',
		'2020 MATH 5.00 A'
	]);

	expect(courses.map((course) => course.gradeLevel)).toEqual([11, 11, 11]);
	expect(calculateTranscriptGpas(courses)[0]).toMatchObject({ credits: 15, gpa: 4 });
});

test('recognizes transcript grade-level heading variants', () => {
	const courses = parseTranscriptLines([
		'2022 - 2023 Gr: 9',
		'1010 ENGLISH 5.00 A',
		'2023 - 2024 Grade Level: 10',
		'2020 MATH 5.00 A',
		'2024 - 2025 11th Grade',
		'3030 SCIENCE 5.00 A'
	]);

	expect(courses.map((course) => course.gradeLevel)).toEqual([9, 10, 11]);
});

test('uses the transcript plus marker instead of the course title for weighting', () => {
	const courses = parseTranscriptLines([
		'2024 - 2025 Grade: 11th',
		'+ * 1010 AP ENGLISH LANGUAGE 5.00 A',
		'+ * 2020 Hon Pre-Calculus (HP) 5.00 B',
		'3030 PHYSICAL EDUCATION 5.00 A',
		'4040 IB PHYSICS 5.00 D'
	]);

	expect(courses.map((course) => course.weighted)).toEqual([true, true, false, false]);

	expect(calculateTranscriptGpas(courses)[0]).toMatchObject({
		unweightedGpa: 3,
		weightedGpa: 3.5
	});
});

test('hand calculation: one B and three weighted A classes', () => {
	const courses = parseTranscriptLines([
		'2025 - 2026 Grade 9',
		'+ * 1000 PRECALCULUS 5.00 A',
		'+ * 1010 WORLD HISTORY 5.00 A',
		'+ * 1020 COMPUTER SCIENCE 5.00 A',
		'1030 ENGLISH 5.00 B',
		'1040 SCIENCE 5.00 A',
		'1050 ART 5.00 A',
		'1060 MUSIC 5.00 A',
		'1070 PE 5.00 A',
		'1080 SPANISH 5.00 A',
		'1090 HEALTH 5.00 A'
	]);

	expect(calculateTranscriptGpas(courses)[0]).toMatchObject({
		unweightedGpa: 3.9,
		weightedGpa: 4.2
	});
});

test('keeps duplicate course rows as separate transcript semesters', () => {
	const courses = parseTranscriptLines([
		'2024 - 2025 Grade 11',
		'+ * 697120 Hon Pre-Calculus (HP) A 5.00',
		'+ * 697120 Hon Pre-Calculus (HP) A 5.00'
	]);

	expect(courses).toHaveLength(2);
	expect(courses[0]?.id).not.toBe(courses[1]?.id);
	expect(courses.map((course) => course.semester)).toEqual(['Semester 1', 'Semester 2']);
	expect(calculateTranscriptGpas(courses)[0]).toMatchObject({
		label: 'Cumulative high school',
		credits: 10,
		gpa: 4
	});
});

test('parses inline Yr and Term metadata without adding it to the course name', () => {
	const courses = parseTranscriptLines([
		'2024 - 2025 Grade 11',
		'+ * 697120 Hon Pre-Calculus (HP) Yr: 2024-2025 - Term: 1 A 5.00',
		'+ * 697120 Hon Pre-Calculus (HP) Yr: 2024-2025 - Term: 2 A 5.00'
	]);

	expect(courses).toEqual([
		expect.objectContaining({
			name: 'Hon Pre-Calculus (HP)',
			schoolYear: '2024-2025',
			semester: 'Semester 1',
			weighted: true
		}),
		expect.objectContaining({
			name: 'Hon Pre-Calculus (HP)',
			schoolYear: '2024-2025',
			semester: 'Semester 2'
		})
	]);
	expect(calculateTranscriptGpas(courses)[0]).toMatchObject({ credits: 10, gpa: 4 });
});

test('parses PUSD year, term, and grade metadata while ignoring incomplete rows', () => {
	const courses = parseTranscriptLines([
		'Yr: 2024-2025 Term: S1 Grade: 09 + * 697370 AP Computer Science A (P) A+ 5.00',
		'Yr: 2024-2025 Term: S2 Grade: 09 + * 697370 AP Computer Science A (P) A 5.00',
		'Yr: - Term: S2 Grade: * Spanish II (P) A 5.00'
	]);

	expect(courses).toEqual([
		expect.objectContaining({
			name: 'AP Computer Science A (P)',
			schoolYear: '2024-2025',
			semester: 'Semester 1',
			gradeLevel: 9
		}),
		expect.objectContaining({
			name: 'AP Computer Science A (P)',
			schoolYear: '2024-2025',
			semester: 'Semester 2',
			weighted: true,
			gradeLevel: 9
		})
	]);
});

test('reads the regular and weighted GPA reported by a PUSD transcript', () => {
	expect(
		parseReportedTranscriptGpa([
			'Mark Regular AP Overall GPA 3.96 Spring semester ending May 2020',
			'Overall Weighted 4.29'
		])
	).toEqual({ unweighted: 3.96, weighted: 4.29 });
});

test('keeps same-height rows in separate PDF transcript columns', () => {
	const lines = textItemsToLines([
		{ str: 'Yr:', transform: [1, 0, 0, 1, 50, 500] },
		{ str: '2022-2023', transform: [1, 0, 0, 1, 70, 500] },
		{ str: 'Grade:', transform: [1, 0, 0, 1, 120, 500] },
		{ str: '07', transform: [1, 0, 0, 1, 150, 500] },
		{ str: 'Yr:', transform: [1, 0, 0, 1, 230, 500] },
		{ str: '2025-2026', transform: [1, 0, 0, 1, 250, 500] },
		{ str: 'Grade:', transform: [1, 0, 0, 1, 300, 500] },
		{ str: '10', transform: [1, 0, 0, 1, 330, 500] },
		{ str: '381060 Math 8 / Algebra I A 0.00', transform: [1, 0, 0, 1, 50, 480] },
		{ str: '+ * 697370 AP Computer Science A ( A+ 5.00', transform: [1, 0, 0, 1, 230, 480] }
	]);

	expect(lines).toEqual([
		'Yr: 2022-2023 Grade: 07',
		'381060 Math 8 / Algebra I A 0.00',
		'Yr: 2025-2026 Grade: 10',
		'+ * 697370 AP Computer Science A ( A+ 5.00'
	]);
	const courses = parseTranscriptLines(lines);
	expect(courses).toEqual([
		expect.objectContaining({ name: 'Math / Algebra I', gradeLevel: 7, credits: 0 }),
		expect.objectContaining({ name: 'AP Computer Science A', gradeLevel: 10, weighted: true })
	]);
});

test('excludes middle-school credits from high-school GPA', () => {
	const courses = parseTranscriptLines([
		'2022 - 2023 Grade 8',
		'1010 ALGEBRA 1 5.00 A',
		'2023 - 2024 Grade 9',
		'2010 ENGLISH 9 5.00 B'
	]);

	expect(courses.map((course) => course.gradeLevel)).toEqual([8, 9]);
	expect(calculateTranscriptGpas(courses)).toEqual([
		expect.objectContaining({ label: 'Cumulative high school', credits: 5, gpa: 3 }),
		expect.objectContaining({ label: '2023-2024', credits: 5, gpa: 3 })
	]);
});

test('includes projected current classes as the next high-school year', () => {
	const completedCourses = parseTranscriptLines([
		'2024 - 2025 Grade 11',
		'1010 ENGLISH 11 10.00 A'
	]);
	const projectedCourses = [
		{
			id: 'current:english',
			name: 'ENGLISH 12',
			grade: 'B' as const,
			credits: 10,
			schoolYear: '2025-2026',
			gradeLevel: 12,
			raw: 'ENGLISH 12'
		}
	];

	expect(calculateTranscriptGpas([...completedCourses, ...projectedCourses])).toEqual([
		expect.objectContaining({ label: 'Cumulative high school', credits: 20, gpa: 3.5 }),
		expect.objectContaining({ label: '2024-2025', credits: 10, gpa: 4 }),
		expect.objectContaining({ label: '2025-2026', credits: 10, gpa: 3 })
	]);
});

test('calculates UC unweighted, capped weighted, and fully weighted GPA', () => {
	const result = calculateUcGpa([
		{ grade: 'A-', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'B+', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'A', credits: 10, gradeLevel: 11, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 9, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 11, aG: false, ucHonors: false }
	]);

	expect(result).toEqual({
		unweighted: 3.75,
		cappedWeighted: 4.75,
		fullyWeighted: 4.75,
		semesters: 4,
		honorsPoints: 4
	});
});

test('caps UC honors points at four per grade level and eight overall', () => {
	const result = calculateUcGpa([
		{ grade: 'A', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 10, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 11, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 11, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 11, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 11, aG: true, ucHonors: true },
		{ grade: 'A', credits: 5, gradeLevel: 11, aG: true, ucHonors: true }
	]);

	expect(result).toEqual({
		unweighted: 4,
		cappedWeighted: 4.8,
		fullyWeighted: 5,
		semesters: 10,
		honorsPoints: 8
	});
});
