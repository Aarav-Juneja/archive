import { countMissedPeriods } from '$lib/attendanceDetail';
import { expect, test } from 'bun:test';

test('counts full missed periods but not tardies, positive attendance, or activities', () => {
	expect(
		countMissedPeriods({
			PeriodSummary: {
				Schools: [
					{
						Terms: [
							{
								Rows: [
									{ Sections: [{ ReasonType: 1 }] },
									{ Sections: [{ ReasonType: 6 }] },
									{ Sections: [{ ReasonType: 3 }] },
									{ Sections: [{ ReasonType: 5 }] },
									{ Sections: [{ ReasonType: 7 }] }
								]
							}
						]
					}
				]
			}
		})
	).toBe(2);
});
