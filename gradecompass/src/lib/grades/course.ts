import type { Course } from '$lib/types/Gradebook';
import type { Category } from './assignments';
import { saveSeenAssignmentsToLocalStorage } from './seenAssignments';
import { seenAssignmentIDs } from './seenAssignments.svelte';

const getMark = (course: Course) => course.Marks?.Mark[0];

export function getCourseGrade(course: Course) {
	const mark = getMark(course);
	if (!mark) return;

	return {
		letter: mark._CalculatedScoreString,
		percentage: parseFiniteNumber(mark._CalculatedScoreRaw)
	};
}

export const getSynergyCourseAssignmentCategories = (course: Course): Category[] | undefined => {
	const value = getMark(course)?.GradeCalculationSummary?.AssignmentGradeCalc;
	if (!value) return undefined;

	const categories = Array.isArray(value) ? value : [value];
	return categories.map((category) => ({
		name: category._Type,
		weightPercentage: parseFiniteNumber(category._Weight),
		pointsEarned: parseFiniteNumber(category._Points) ?? 0,
		pointsPossible: parseFiniteNumber(category._PointsPossible) ?? 0,
		weightedPercentage: parseFiniteNumber(category._WeightedPct) ?? 0,
		gradeLetter: category._CalculatedMark
	}));
};

function parseFiniteNumber(value: string | undefined) {
	if (value === undefined || value.trim() === '') return undefined;
	const parsed = Number(value.trim().replace(/%$/, ''));
	return Number.isFinite(parsed) ? parsed : undefined;
}

export const getCourseUnseenAssignmentsCount = (course: Course) =>
	getMark(course)?.Assignments?.Assignment.filter(
		({ _GradebookID: id }) => !seenAssignmentIDs.has(id)
	).length ?? 0;

export function clearCourseUnseenAssignments(course: Course) {
	getMark(course)?.Assignments?.Assignment.forEach(({ _GradebookID: id }) =>
		seenAssignmentIDs.add(id)
	);
	saveSeenAssignmentsToLocalStorage(seenAssignmentIDs);
}
