import {
	calculateCourseGradePercentageFromCategories,
	getHiddenAssignmentsFromCategories,
	type Category
} from '$lib/grades/assignments';
import { expect, test } from 'bun:test';

const categories: Category[] = [
	{
		name: 'Speaking',
		weightPercentage: 40,
		pointsEarned: 18,
		pointsPossible: 20,
		weightedPercentage: 36,
		gradeLetter: 'A'
	},
	{
		name: 'Interpretive Reading',
		weightPercentage: 60,
		pointsEarned: 40,
		pointsPossible: 50,
		weightedPercentage: 48,
		gradeLetter: 'A'
	}
];

test('reconciles a weighted category whose assignments are all hidden', () => {
	const pointsByCategory = {
		Speaking: { pointsEarned: 18, pointsPossible: 20 }
	};

	const hidden = getHiddenAssignmentsFromCategories(categories, pointsByCategory);

	expect(hidden).toHaveLength(1);
	expect(hidden[0]).toMatchObject({
		name: 'Hidden assignments in Interpretive Reading',
		category: 'Interpretive Reading',
		pointsEarned: 40,
		pointsPossible: 50
	});

	const calculated = calculateCourseGradePercentageFromCategories(
		{
			Speaking: pointsByCategory.Speaking,
			'Interpretive Reading': { pointsEarned: 40, pointsPossible: 50 }
		},
		categories
	);

	expect(calculated).toBe(84);
});

test('does not treat Edupoint TOTAL as an assignment category', () => {
	const categoriesWithTotal: Category[] = [
		...categories,
		{
			name: 'TOTAL',
			weightPercentage: 100,
			pointsEarned: 58,
			pointsPossible: 70,
			weightedPercentage: 84,
			gradeLetter: 'B'
		}
	];

	const hidden = getHiddenAssignmentsFromCategories(categoriesWithTotal, {
		Speaking: { pointsEarned: 18, pointsPossible: 20 },
		'Interpretive Reading': { pointsEarned: 40, pointsPossible: 50 }
	});

	expect(hidden).toEqual([]);
});

test('calculates Spanish-style weighted categories without TOTAL', () => {
	const spanishCategories: Category[] = [
		{
			name: 'Final',
			weightPercentage: 20,
			pointsEarned: 50,
			pointsPossible: 100,
			weightedPercentage: 10,
			gradeLetter: 'F'
		},
		{
			name: 'Assessments',
			weightPercentage: 65,
			pointsEarned: 80,
			pointsPossible: 100,
			weightedPercentage: 52,
			gradeLetter: 'B'
		},
		{
			name: 'Everything Else',
			weightPercentage: 15,
			pointsEarned: 90,
			pointsPossible: 100,
			weightedPercentage: 13.5,
			gradeLetter: 'A'
		}
	];

	const calculated = calculateCourseGradePercentageFromCategories(
		{
			Final: { pointsEarned: 50, pointsPossible: 100 },
			Assessments: { pointsEarned: 80, pointsPossible: 100 },
			'Everything Else': { pointsEarned: 90, pointsPossible: 100 }
		},
		spanishCategories
	);

	expect(calculated).toBe(75.5);
});
