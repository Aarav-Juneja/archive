const missedReasonTypes = new Set([0, 1, 6, 8, 9]);

/** Counts full missed periods from the portal's AttGetCalendarDay response. */
export function countMissedPeriods(payload: unknown) {
	const data = object(payload);
	return arrays(object(data?.PeriodSummary)?.Schools)
		.flatMap((school) => arrays(object(school)?.Terms))
		.flatMap((term) => arrays(object(term)?.Rows))
		.filter((row) => arrays(object(row)?.Sections).some(isMissedSection)).length;
}

function isMissedSection(value: unknown) {
	const type = Number(object(value)?.ReasonType);
	return missedReasonTypes.has(type);
}

function object(value: unknown): Record<string, unknown> | undefined {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;
}

function arrays(value: unknown) {
	return Array.isArray(value) ? value : [];
}
