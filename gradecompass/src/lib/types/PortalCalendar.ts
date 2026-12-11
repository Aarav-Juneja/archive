export interface PortalCalendar {
	events: PortalCalendarEvent[];
	/** Section/class filters the portal reports, keyed by lowercased classGUID. */
	classes?: PortalCalendarClass[];
}

export interface PortalCalendarClass {
	id: string;
	name: string;
}

export interface PortalCalendarEvent {
	id: string;
	title: string;
	description?: string;
	details?: string;
	date: string;
	time?: string;
	/** Lowercased classGUID, present on assignment/assessment events tied to a section. */
	classId?: string;
	/** Edupoint's event category: 0 Holiday/Non-School Day, 1 School Event, 2 Assignment/Assessment. */
	eventType?: number;
}
