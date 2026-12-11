import { mobileGradebookToXml } from '$lib/mobileGradebook';
import { expect, test } from 'bun:test';

test('mobile gradebook preserves weighted category data in the app XML contract', () => {
	const xml = mobileGradebookToXml({
		traditionalGradebook: {
			reportingPeriods: [{ gradePeriod: 'Semester 1', index: 0 }],
			reportingPeriod: { gradePeriod: 'Semester 1', index: 0 },
			courses: [
				{
					courseName: 'Algebra',
					courseID: 42,
					marks: [
						{
							calculatedScoreString: 'A',
							calculatedScoreRaw: '93.5',
							gradeCalculationSummary: [
								{
									type: 'Tests',
									weight: '60',
									points: '186',
									pointsPossible: '200',
									weightedPct: '55.8',
									calculatedMark: 'A-'
								}
							],
							assignments: []
						}
					]
				}
			]
		}
	});

	expect(xml).toContain('Type="Tests"');
	expect(xml).toContain('Weight="60"');
	expect(xml).toContain('Points="186"');
	expect(xml).toContain('PointsPossible="200"');
	expect(xml).toContain('WeightedPct="55.8"');
	expect(xml).toContain('CalculatedMark="A-"');
});

test('mobile gradebook accepts singleton and missing optional arrays', () => {
	const xml = mobileGradebookToXml({
		traditionalGradebook: {
			reportingPeriod: { gradePeriod: 'Current Grades' },
			courses: {
				courseName: 'English',
				marks: { markName: 'B' }
			}
		}
	});

	expect(xml).toContain('CourseName="English"');
	expect(xml).toContain('MarkName="B"');
});

test('mobile gradebook rejects unsupported payloads so the web fallback can run', () => {
	expect(() => mobileGradebookToXml({ standardsGradebook: { subjects: [] } })).toThrow(
		'no traditional gradebook data'
	);
});
