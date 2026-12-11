# TeacherVUE Migration Notes

Written 2026-08-05, based on decompiling `teacher_apk/TeacherVUE_5.11.13_apkcube.apk`
(`classes.dex`, strings extracted with `strings -n 6`). There is no live TeacherVUE
account available, so none of this has been confirmed against a real district — it's the
starting point for the next debugging pass, not a verified contract.

## What the decompiled app actually does

TeacherVUE authenticates purely over SOAP (`ksoap2-android`), the same legacy transport
documented as broken against modern Edupoint portal deployments in
`edupoint_migration_notes.md`:

```text
POST /Service/PXPCommunication.asmx
SOAP operation: ProcessWebServiceRequest / ProcessWebServiceRequestMultiWeb2
webServiceHandleName: PXPWebServices
methodName: <business method>
paramStr: <XML parameters>
```

Unlike StudentVUE, the decompiled app contains **no evidence of a teacher-role cookie
login page** — only a single stray `PXP2_Login_Student.aspx` string (likely a "visit our
website" fallback link, not the actual auth flow). Districts running the modern PXP2 web
portal most likely still expose _some_ teacher-role login page, but its exact path is
unconfirmed.

## Method names evidenced in strings

| Feature                     | Method name(s) found                                                                                    | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gradebook                   | `GradeBookInitialData`                                                                                  | Also contains `TeacherGU`, `GradeBookID`/`GBGradeBookID`, `GradeBookCategoriesDataList`, `GradeBookMeasureDataList`/`GradeBookAssignmentData`, `ClassLists`/`ClassList`, `PeriodClassList`. The class list and roster appear to be nested inside this single response, mirroring how the student `Gradebook` method nests `Courses.Course`.                                                                                                                                                                                                                                                                                                                                                                                                    |
| Set a score                 | `GradeBookSetScore`                                                                                     | Params unconfirmed; assumed `GradeBookID`, `StudentGU`, `AssignmentGU`, `Score`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Attendance                  | `TakeAttendance`, plus `TakeAttendanceUnassisted_*` variants (camera/kiosk mode — not implemented here) | `AttendanceCode`, `AttendanceTaken(AM/PM)` fields evidenced; exact request/response XML shape unconfirmed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Seating chart               | `ClassInfoUpdateData` (save only)                                                                       | `<ClassInfoUpdateData><ClassData><SeatingCharts><SeatingChartDefinition><Seats>...` is evidenced as a save/echo shape. No read-only getter method name was found in strings — reads are best-effort against a few guessed candidates and degrade to "no chart yet" rather than erroring.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Student notification badges | (same read as seating chart)                                                                            | `S/Z.java` SAX-parses a `<ClassData><Students><Student>` roster alongside the seating chart, each with up to four `<StudentNotification Icon="..." Message="...">` badges. Two are synthesized by the app itself rather than sent as plain notifications: a non-empty `MTSSActivePlanInfosForStudent` adds an "MTSS Plan" badge, a non-empty `CICOActiveStudentList` adds a "CICO Plan" badge (both prepended, MTSS first). No gifted/GATE/talent indicator exists anywhere in the app. Modeled in `src/lib/types/TeacherSeatingChart.ts` (`studentNotifications()`) and rendered as badges under each occupied seat on the seating chart page — arrives for free whenever the seating-chart read call succeeds, since it's the same response. |
| Roster / student detail     | `StudentInfo`                                                                                           | Same identifier as the student-side self-lookup; assumed to accept a `StudentGU` param for teacher use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Mail                        | `SynergyMail*` family only (no `ST.Messaging`)                                                          | Reused the student side's `fetchMail`/`GetMessages` proxy as-is, since it's generic to any authenticated PXP2 session, not student-specific.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## What this repo does about it

Following the precedent already set by the student-side migration:

- `src/lib/server/edupoint.ts` was generalized (not duplicated) so its cookie/session
  plumbing, redirect handling, and SOAP retry logic (`soapCallWithRetry`, formerly
  hardcoded to `Gradebook`) work for any method name and any role.
- `src/lib/server/edupointTeacher.ts` tries a couple of candidate teacher login page paths
  (`PXP2_Login_Teacher.aspx`, `PXP2_Login_Staff.aspx`) first; if neither resolves to a
  login form, it falls back to validating credentials with a bare SOAP call (matching what
  the native app actually does) and proceeds in `mode: 'soap'` — no cookie jar, credentials
  replayed per request the same way the gradebook SOAP fallback already works for
  students.
- Every teacher SOAP call retries across both known dispatcher paths and both known SOAP
  operations, same as `fetchGradebook` already did.
- Method names that are genuinely uncertain (seating chart reads) are tried against a
  short list of candidates and degrade gracefully instead of hard-failing.

## Next steps once a live district is available

1. Confirm (or correct) the teacher login page path — capture the real login page HTML if
   the two candidates in `authenticateTeacher` don't resolve.
2. Confirm `GradeBookInitialData`'s actual XML shape and adjust
   `src/lib/types/TeacherGradebook.ts` and the gradebook grid page accordingly — it's
   currently a best-effort guess with defensive optional fields.
3. Confirm the `TakeAttendance` request/response shape (read and write) — currently
   guessed from evidenced field names only.
4. Find (or confirm the absence of) a seating-chart read method; if none exists, the
   current app already handles that by starting from a blank chart.
5. Confirm `GradeBookSetScore`'s parameter names before relying on grade entry in
   production.
