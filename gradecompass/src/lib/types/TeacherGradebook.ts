/**
 * Best-effort shape for the `GradeBookInitialData` SOAP response, reconstructed from
 * strings in the decompiled TeacherVUE app (GradeBookID, TeacherGU, ClassLists/ClassList,
 * GradeBookCategoriesDataList, GradeBookMeasureDataList/GradeBookAssignmentData). This has
 * not been verified against a live response — see docs/teachervue_migration_notes.md.
 * Every field is optional and list fields should be read through `toArray` from
 * `$lib/teacher/synergy`, since it's unconfirmed whether single-item lists come back as
 * arrays or bare objects.
 */
export interface TeacherGradebookResult {
	GradeBookInitialData?: {
		TeacherGU?: string;
		ClassLists?: {
			ClassList?: TeacherClass | TeacherClass[];
		};
	};
}

export interface TeacherClass {
	_SectionGU?: string;
	_GradeBookID?: string;
	_CourseTitle?: string;
	_Period?: string;
	_Room?: string;
	GradeBookCategoriesDataList?: {
		GradeBookCategoryData?: TeacherCategory | TeacherCategory[];
	};
	GradeBookMeasureDataList?: {
		GradeBookAssignmentData?: TeacherAssignment | TeacherAssignment[];
	};
	StudentList?: {
		Student?: TeacherStudent | TeacherStudent[];
	};
}

export interface TeacherCategory {
	_GradeBookCategoryID?: string;
	_Name?: string;
}

export interface TeacherAssignment {
	_GradeBookAssignmentID?: string;
	_AssignmentGU?: string;
	_Name?: string;
	_GradeBookCategoryID?: string;
	_Points?: string;
	_Date?: string;
}

export interface TeacherStudent {
	_StudentGU?: string;
	_FirstName?: string;
	_LastName?: string;
	Scores?: {
		Score?: TeacherScore | TeacherScore[];
	};
}

export interface TeacherScore {
	_GradeBookAssignmentID?: string;
	_AssignmentGU?: string;
	_GradebookResultID?: string;
	_Score?: string;
	_Points?: string;
}
