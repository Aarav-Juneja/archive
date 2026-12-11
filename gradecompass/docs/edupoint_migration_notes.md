# Edupoint Migration Notes

Observed against `ca-pleas-psv.edupoint.com` on 2026-08-05.

## Current repository behavior

GradeCompass currently uses `src/lib/synergy.ts` as its Synergy data layer. That code calls:

```text
POST /Service/PXPCommunication.asmx
```

with SOAP operations such as `ProcessWebServiceRequest` and methods such as `Gradebook`, `Attendance`, `StudentInfo`, `GetStudentDocumentInitialData`, and `SynergyMailGetData`.

The app stores a domain, username, and password in local storage, creates a `StudentAccount`, and parses XML responses into the existing gradebook/attendance/document/mail model. The login UI is now intentionally disabled in `src/routes/login/+page.svelte`, and `README.md` states the app is obsolete.

## What changed on the portal

The current StudentVUE browser session is centered around authenticated ASP.NET pages and JavaScript bundles:

```text
GET /Home_PXP2.aspx
GET /PXP2_Student.aspx?AGU=0
GET /PXP2_Attendance.aspx?AGU=0
POST /api/v1/components/{namespace}/{component}/{class}/{method}
```

The public bundle transport posts JSON to `/api/v1/components/...` with `WINDOW_ID` and `FOCUS_KEY` headers. The browser session also exposes `window.security`, `CURRENT_WEB_PORTAL`, `PXP.NavigationData`, and server-rendered HTML modules.

For the provided StudentVUE session:

- `Home_PXP2.aspx` returns an authenticated StudentVUE shell.
- `PXP2_Student.aspx?AGU=0` returns server-rendered student info.
- `PXP2_Attendance.aspx?AGU=0` returns server-rendered attendance summaries.
- `PXP2_Gradebook.aspx?AGU=0` redirects to `Home_PXP2.aspx`, so the old gradebook workflow has no direct page replacement for this session.

## Migration challenges

- The old app expects XML objects with stable names such as `Gradebook.Courses.Course.Marks.Mark.Assignments.Assignment`. The current browser pages are HTML modules and JSON component calls, not a drop-in XML replacement.
- Cookie/session auth is different from the old username/password SOAP flow. A maintained integration would need either an official API or a browser-session import path.
- Gradebook is the hardest gap. The current session did not expose the gradebook route, and the bundle APIs found so far do not provide a simple StudentVUE gradebook endpoint equivalent to the old SOAP `Gradebook` method.
- Attendance and student info can be scraped read-only from server-rendered HTML, but that is brittle: labels, table layout, and module availability can change by district/version.

## Current client transport

The student application is exported as a static site and uses `libcurl.js` over a separately deployed WISP WebSocket. The browser submits the login form, owns the upstream cookie jar, fetches the authenticated pages, and parses the responses locally. The SvelteKit host has no student login, session, or data proxy endpoints.

`PUBLIC_WISP_URL` must point to a trusted `wss://` WISP endpoint. The relay transports encrypted TLS bytes and should not terminate the district HTTPS connection. Teacher routes in this repository are a separate legacy server-side integration and are not part of the student static flow.
- The modern component API is broad and mostly app-internal. Some calls are read-like, but they require the right session context and may not be stable enough for a public client.

## Practical path

Keep any replacement as a local, cookie-driven read-only CLI unless an official Edupoint API is available. Treat HTML scraping as best-effort diagnostics, not as a durable backend for a hosted app.
