/**
 * Best-effort shape for the `TakeAttendance` SOAP response, reconstructed from strings
 * in the decompiled TeacherVUE app (AttendanceCode, AttendanceTaken, StudentGU-style
 * roster entries). Unverified against a live response — see
 * docs/teachervue_migration_notes.md.
 */
export interface TeacherAttendanceResult {
	AttendanceData?: {
		AttendanceCodes?: {
			AttendanceCode?: TeacherAttendanceCode | TeacherAttendanceCode[];
		};
		Students?: {
			Student?: TeacherAttendanceStudent | TeacherAttendanceStudent[];
		};
	};
}

export interface TeacherAttendanceCode {
	_AttendanceCodeID?: string;
	_Description?: string;
}

export interface TeacherAttendanceStudent {
	_StudentGU?: string;
	_FirstName?: string;
	_LastName?: string;
	_AttendanceCodeID?: string;
}
