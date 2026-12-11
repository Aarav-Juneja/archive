/**
 * Best-effort shape for a seating chart, reconstructed from the `ClassInfoUpdateData` /
 * `SeatingCharts` / `SeatingChartDefinition` / `Seats` strings in the decompiled
 * TeacherVUE app. There is no confirmed *read* method for seating charts (only the
 * save/update shape is evidenced), so this is also used as the client-side editor model
 * independent of whatever a real read response turns out to look like. Unverified — see
 * docs/teachervue_migration_notes.md.
 */
export interface SeatingChartResult {
	ClassData?: {
		Students?: {
			Student?: TeacherSeatingStudentXml | TeacherSeatingStudentXml[];
		};
		SeatingCharts?: {
			SeatingChartDefinition?: SeatingChartDefinition;
		};
	};
}

/**
 * Per-student roster entry, reconstructed from `S/Z.java` (the seating-chart roster SAX
 * handler) in the decompiled TeacherVUE app. Alongside each `<Student>` the server can
 * send up to four `<StudentNotification>` badges (icon name is district-configured), plus
 * two specific plan indicators the app synthesizes into notification-shaped badges: an
 * `MTSSActivePlanInfosForStudent` record adds an "MTSS Plan" badge, and a
 * `CICOActiveStudentList` record adds a "CICO Plan" badge. Neither is evidence of gifted
 * status — no such indicator exists in this app. Unverified — see
 * docs/teachervue_migration_notes.md.
 */
export interface TeacherSeatingStudentXml {
	_StudentGU?: string;
	Notifications?: {
		StudentNotification?: TeacherSeatingNotificationXml | TeacherSeatingNotificationXml[];
	};
	MTSSActivePlanInfosForStudent?: {
		MTSSActivePlanInfoStu?: unknown | unknown[];
	};
	CICOActiveStudentList?: {
		CICOActiveStudent?: unknown | unknown[];
	};
}

export interface TeacherSeatingNotificationXml {
	_Icon?: string;
	_Message?: string;
	_Comment?: string;
}

export interface TeacherSeatingNotification {
	icon: string;
	message: string;
}

/**
 * Mirrors `S/Z.java`'s `endElement`/`startElement` handling for a `<Student>`: server
 * notifications are deduped by icon (repeat icons append their message to the existing
 * badge rather than creating a new one), then an MTSS Plan badge and a CICO Plan badge are
 * each prepended when the corresponding plan list is non-empty.
 */
export function studentNotifications(
	student: TeacherSeatingStudentXml | undefined,
	toArray: <T>(value: T | T[] | undefined | null) => T[]
): TeacherSeatingNotification[] {
	if (!student) return [];

	const notifications: TeacherSeatingNotification[] = [];
	for (const raw of toArray(student.Notifications?.StudentNotification)) {
		const icon = raw._Icon;
		const message = raw._Message ?? raw._Comment ?? '';
		if (!icon) continue;

		const existing = notifications.find((notification) => notification.icon === icon);
		if (existing) {
			if (message)
				existing.message = existing.message ? `${existing.message}\n\n${message}` : message;
		} else {
			notifications.push({ icon, message });
		}
	}

	if (toArray(student.CICOActiveStudentList?.CICOActiveStudent).length > 0) {
		notifications.unshift({ icon: 'sis_notification_cico', message: 'CICO Plan' });
	}
	if (toArray(student.MTSSActivePlanInfosForStudent?.MTSSActivePlanInfoStu).length > 0) {
		notifications.unshift({ icon: 'sis_notification_mtss', message: 'MTSS Plan' });
	}

	return notifications;
}

export interface SeatingChartDefinition {
	_Rows?: string;
	_Cols?: string;
	Seats?: {
		Seat?: SeatingChartSeatXml | SeatingChartSeatXml[];
	};
}

export interface SeatingChartSeatXml {
	_Row?: string;
	_Col?: string;
	_StudentGU?: string;
}

export interface SeatingChartSeat {
	row: number;
	col: number;
	studentGU?: string;
}
