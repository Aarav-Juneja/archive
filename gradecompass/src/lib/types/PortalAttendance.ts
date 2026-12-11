export interface PortalAttendance {
	terms: PortalAttendanceTerm[];
	calendar: PortalAttendanceCalendarDay[];
}

export interface PortalAttendanceTerm {
	name: string;
	courses: PortalAttendanceCourse[];
}

export interface PortalAttendanceCourse {
	course: string;
	/** Edupoint attendance course identifier, used to join against StudentClassList. */
	courseId: string;
	/** Actual schedule period when supplied by the schedule service. */
	period?: number;
	present: number;
	tardy: number;
	absent: number;
	excused: number;
	unexcused: number;
}

export interface PortalAttendanceCalendarDay {
	date: string;
	type: number;
	reason?: string;
	holiday: boolean;
}
