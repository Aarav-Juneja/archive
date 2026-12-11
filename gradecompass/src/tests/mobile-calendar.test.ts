import { normalizeMobileCalendar } from '$lib/mobileCalendar';
import { expect, test } from 'bun:test';

test('normalizes mobile calendar events without inventing optional values', () => {
	const result = normalizeMobileCalendar({
		calendarListingData: {
			eventLists: [
				{ DGU: 'event-1', date: '8/25/2026', title: 'Test', startTime: '9:00 AM' },
				{ AGU: 'assignment-2', date: '8/26/2026', title: 'Assignment', evtDescription: 'Read' }
			]
		}
	});

	expect(result.events).toEqual([
		{ id: 'event-1', date: '8/25/2026', title: 'Test', time: '9:00 AM' },
		{ id: 'assignment-2', date: '8/26/2026', title: 'Assignment', description: 'Read' }
	]);
});

test('treats missing or malformed event lists as empty', () => {
	expect(normalizeMobileCalendar(undefined)).toEqual({ events: [] });
	expect(normalizeMobileCalendar({ calendarListingData: { eventLists: 'invalid' } })).toEqual({
		events: []
	});
});
