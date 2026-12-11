type TextItem = { text: string; x: number; y: number };

/**
 * Extract transcript text in reading order. The transcript has two course
 * columns; grouping the whole page by y merges unrelated rows from each
 * column and corrupts Yr/Term/Grade metadata.
 */
export function textItemsToLines(items: unknown[]) {
	const textItems = items.flatMap((item): TextItem[] => {
		if (
			typeof item !== 'object' ||
			item === null ||
			!('str' in item) ||
			!('transform' in item) ||
			typeof item.str !== 'string' ||
			!Array.isArray(item.transform)
		)
			return [];
		return [{ text: item.str, x: Number(item.transform[4]), y: Number(item.transform[5]) }];
	});

	// PUSD's one-page transcript places the two course columns at roughly x=50
	// and x=230, while the graduation-summary table starts around x=400.
	const courseColumns = [
		textItems.filter((item) => item.x >= 40 && item.x < 200),
		textItems.filter((item) => item.x >= 200 && item.x < 390)
	];

	return courseColumns.flatMap((column) => {
		column.sort((a, b) => b.y - a.y || a.x - b.x);
		const lines: { y: number; items: TextItem[] }[] = [];
		for (const item of column) {
			const line = lines.find((candidate) => Math.abs(candidate.y - item.y) < 2);
			if (line) line.items.push(item);
			else lines.push({ y: item.y, items: [item] });
		}
		return lines.map((line) =>
			line.items
				.toSorted((a, b) => a.x - b.x)
				.map((item) => item.text)
				.join(' ')
		);
	});
}
