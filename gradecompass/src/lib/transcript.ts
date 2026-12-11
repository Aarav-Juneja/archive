export const PLEASANTON_STUDENTVUE_DOMAIN = 'ca-pleas-psv.edupoint.com';

const gradePoints: Record<string, number> = {
	'A+': 4,
	A: 4,
	'A-': 4,
	'B+': 3.3,
	B: 3,
	'B-': 2.7,
	'C+': 2.3,
	C: 2,
	'C-': 1.7,
	'D+': 1.3,
	D: 1,
	'D-': 0.7,
	F: 0
};

export type TranscriptGrade = keyof typeof gradePoints;
export const transcriptGradeOptions = Object.keys(gradePoints) as TranscriptGrade[];

export interface TranscriptCourse {
	id: string;
	name: string;
	grade: TranscriptGrade;
	credits: number;
	schoolYear?: string;
	gradeLevel?: number;
	semester?: string;
	weighted?: boolean;
	raw: string;
}

export interface TranscriptGpa {
	label: string;
	gpa: number;
	unweightedGpa: number;
	weightedGpa: number;
	credits: number;
	courses: TranscriptCourse[];
}

export interface ReportedTranscriptGpa {
	unweighted?: number;
	weighted?: number;
}

export interface UcGpaCourse {
	grade: TranscriptGrade;
	credits: number;
	gradeLevel?: number;
	aG: boolean;
	ucHonors: boolean;
}

export interface UcGpaResult {
	unweighted: number;
	cappedWeighted: number;
	fullyWeighted: number;
	semesters: number;
	honorsPoints: number;
}

export function normalizeTranscriptGrade(value: string | undefined): TranscriptGrade | undefined {
	const grade = value?.trim().toUpperCase();
	return grade && grade in gradePoints ? (grade as TranscriptGrade) : undefined;
}

export function calculateUcGpa(courses: UcGpaCourse[]): UcGpaResult | undefined {
	const qualifyingCourses = courses.filter(
		(course) =>
			course.aG &&
			(course.gradeLevel === 10 || course.gradeLevel === 11) &&
			Number.isFinite(course.credits) &&
			course.credits > 0
	);
	const semesters = qualifyingCourses.reduce(
		(total, course) => total + semesterCount(course.credits),
		0
	);
	if (semesters === 0) return undefined;

	const basePoints = qualifyingCourses.reduce(
		(total, course) => total + ucGradePoints(course.grade) * semesterCount(course.credits),
		0
	);
	const honorsSemesters = new Map<number, number>();
	for (const course of qualifyingCourses) {
		if (!course.ucHonors || ucGradePoints(course.grade) < 2 || course.gradeLevel === undefined)
			continue;
		honorsSemesters.set(
			course.gradeLevel,
			(honorsSemesters.get(course.gradeLevel) ?? 0) + semesterCount(course.credits)
		);
	}

	const allHonorsPoints = [...honorsSemesters.values()].reduce(
		(total, points) => total + points,
		0
	);
	const honorsPoints =
		Math.min(honorsSemesters.get(10) ?? 0, 4) + Math.min(honorsSemesters.get(11) ?? 0, 4);
	return {
		unweighted: basePoints / semesters,
		cappedWeighted: (basePoints + honorsPoints) / semesters,
		fullyWeighted: (basePoints + allHonorsPoints) / semesters,
		semesters,
		honorsPoints
	};
}

export function parseTranscriptLines(lines: string[]) {
	let schoolYear: string | undefined;
	let gradeLevel: number | undefined;
	const courses: TranscriptCourse[] = [];

	for (const sourceLine of lines) {
		const line = sourceLine.replace(/\s+/g, ' ').trim();
		const year = line.match(/\b(20\d{2}\s*[-–/]\s*20\d{2})\b/)?.[1];
		if (year) schoolYear = year.replace(/\s+/g, '');
		const metadataCandidate = [
			...line.matchAll(
				/\bYr:\s*(20\d{2}\s*[-–/]\s*20\d{2})?\s*(?:-\s*)?Term:\s*(S?(?:1|2))(?:\s+Grade:\s*(\d{1,2}))?/gi
			)
		].at(-1);
		const inlineYear = metadataCandidate?.[1];
		const inlineGradeLevel = Number(metadataCandidate?.[3]);
		const inlineMetadata =
			inlineYear || Number.isInteger(inlineGradeLevel) ? metadataCandidate : undefined;
		if (inlineYear) schoolYear = inlineYear.replace(/\s+/g, '');
		const semester = inlineMetadata?.[2] ? formatTerm(inlineMetadata[2]) : undefined;
		const parsedGradeLevel = Number.isInteger(inlineGradeLevel)
			? inlineGradeLevel
			: extractGradeLevel(line);
		if (Number.isInteger(parsedGradeLevel) && parsedGradeLevel >= 1 && parsedGradeLevel <= 12) {
			gradeLevel = parsedGradeLevel;
		}
		if (/\bYr:/i.test(line) && !inlineMetadata) continue;
		const courseLine = line.replace(
			/\bYr:\s*(20\d{2}\s*[-–/]\s*20\d{2})?\s*(?:-\s*)?Term:\s*S?(?:1|2)(?:\s+Grade:\s*\d{1,2})?/gi,
			''
		);
		const weighted = /^\s*\+\s*(?:\*|\d)/.test(courseLine);

		const gradeMatches = [
			...courseLine.matchAll(/(?:^|\s)(A\+|A-|B\+|B-|C\+|C-|D\+|D-|A|B|C|D|F)(?=\s|$)/g)
		];
		const gradeMatch = gradeMatches.at(-1);
		if (!gradeMatch) continue;

		const grade = gradeMatch[1] as TranscriptGrade;
		const gradeIndex = gradeMatch.index ?? 0;
		const credits = findCredits(courseLine, gradeIndex);
		if (credits === undefined) continue;

		const name = courseLine
			.slice(0, gradeIndex)
			.replace(/^\s*[^\p{L}]*\d{3,}\s*/u, '')
			.replace(/\b\d+(?:\.\d+)?\b/g, '')
			.replace(/\s+\($/, '')
			.replace(/\s+/g, ' ')
			.trim();
		if (name.length < 2 || /(?:gpa|credits?|cumulative|class of|transcript)/i.test(name)) continue;

		courses.push({
			id: `${schoolYear ?? 'other'}:${courses.length}:${line}`,
			name,
			grade,
			credits,
			schoolYear,
			gradeLevel,
			semester,
			weighted,
			raw: line
		});
	}

	const duplicateCounts = new Map<string, number>();
	for (const course of courses) {
		const key = `${course.schoolYear ?? ''}\u0000${course.name}`;
		duplicateCounts.set(key, (duplicateCounts.get(key) ?? 0) + 1);
	}

	const duplicateIndexes = new Map<string, number>();
	return courses.map((course) => {
		if (course.semester) return course;
		const key = `${course.schoolYear ?? ''}\u0000${course.name}`;
		if ((duplicateCounts.get(key) ?? 0) < 2) return course;
		const index = (duplicateIndexes.get(key) ?? 0) + 1;
		duplicateIndexes.set(key, index);
		return { ...course, semester: `Semester ${index}` };
	});
}

export function parseReportedTranscriptGpa(lines: string[]): ReportedTranscriptGpa | undefined {
	const source = lines.join(' ');
	const unweighted = Number(source.match(/\bOverall GPA\s+(\d+(?:\.\d+)?)/i)?.[1]);
	const weighted = Number(source.match(/\bOverall Weighted\s+(\d+(?:\.\d+)?)/i)?.[1]);
	if (!Number.isFinite(unweighted) && !Number.isFinite(weighted)) return undefined;
	return {
		unweighted: Number.isFinite(unweighted) ? unweighted : undefined,
		weighted: Number.isFinite(weighted) ? weighted : undefined
	};
}

function formatTerm(term: string) {
	if (/^(?:S|SEM)?1$/i.test(term)) return 'Semester 1';
	if (/^(?:S|SEM)?2$/i.test(term)) return 'Semester 2';
	return `Term ${term}`;
}

function extractGradeLevel(line: string) {
	const labelMatch = line.match(
		/\b(?:grade(?:\s+level)?|gr)\s*[:.#-]?\s*(\d{1,2})(?:st|nd|rd|th)?\b/i
	);
	const ordinalMatch = line.match(/\b(\d{1,2})(?:st|nd|rd|th)\s+grade\b/i);
	return Number(labelMatch?.[1] ?? ordinalMatch?.[1]);
}

export function calculateTranscriptGpas(courses: TranscriptCourse[]): TranscriptGpa[] {
	const highSchoolCourses = courses.filter(
		(course) => course.gradeLevel !== undefined && course.gradeLevel >= 9
	);
	const groups = new Map<string, TranscriptCourse[]>();
	for (const course of highSchoolCourses) {
		const label = course.schoolYear ?? 'Other courses';
		groups.set(label, [...(groups.get(label) ?? []), course]);
	}

	const byYear = [...groups.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([label, entries]) => calculateGpa(label, entries));

	return [calculateGpa('Cumulative high school', highSchoolCourses), ...byYear].filter(
		(result): result is TranscriptGpa => result !== undefined
	);
}

function findCredits(line: string, gradeIndex: number) {
	const allMatches = [...line.matchAll(/\b\d+(?:\.\d+)?\b/g)]
		.map((match) => ({
			value: Number(match[0]),
			index: match.index ?? 0,
			decimal: match[0].includes('.')
		}))
		.filter(({ value }) => Number.isFinite(value) && value >= 0 && value <= 20);
	const decimalMatches = allMatches.filter(({ decimal }) => decimal);
	const matches = (decimalMatches.length > 0 ? decimalMatches : allMatches).sort(
		(a, b) => Math.abs(a.index - gradeIndex) - Math.abs(b.index - gradeIndex)
	);
	return matches[0]?.value;
}

function ucGradePoints(grade: TranscriptGrade) {
	return Math.floor(gradePoints[grade] ?? 0);
}

function semesterCount(credits: number) {
	return Math.max(1, Math.round(credits / 5));
}

function calculateGpa(label: string, courses: TranscriptCourse[]) {
	const credits = courses.reduce((total, course) => total + course.credits, 0);
	if (credits === 0) return undefined;

	const unweightedQualityPoints = courses.reduce(
		(total, course) => total + (gradePoints[course.grade] ?? 0) * course.credits,
		0
	);
	const weightedQualityPoints = courses.reduce((total, course) => {
		const gradePoint = gradePoints[course.grade] ?? 0;
		return total + (gradePoint + (course.weighted && gradePoint >= 2 ? 1 : 0)) * course.credits;
	}, 0);
	const unweightedGpa = unweightedQualityPoints / credits;
	return {
		label,
		gpa: unweightedGpa,
		unweightedGpa,
		weightedGpa: weightedQualityPoints / credits,
		credits,
		courses
	};
}
