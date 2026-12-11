import type { PortalCalendar } from './types/PortalCalendar';

export function normalizeMobileCalendar(payload: unknown): PortalCalendar {
	const listing = record(record(payload)?.calendarListingData);
	const values = Array.isArray(listing?.eventLists) ? listing.eventLists : [];
	return {
		events: values.flatMap((value, index) => {
			const event = record(value);
			if (!event) return [];
			return [
				{
					id: text(event.DGU ?? event.AGU, `${text(event.date)}-${index}`),
					title: text(event.title),
					description: optionalText(event.evtDescription),
					date: text(event.date),
					time: optionalText(event.startTime)
				}
			];
		})
	};
}

function record(value: unknown) {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;
}

function text(value: unknown, fallback = '') {
	return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
}

function optionalText(value: unknown) {
	return typeof value === 'string' && value !== '' ? value : undefined;
}
