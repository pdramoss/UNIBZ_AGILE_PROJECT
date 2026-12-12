# OuterHeaven — unibz Student Hub

A web application developed by **OuterHeaven Consulting Services** for the Agile Processes and Practices course. The platform helps prospective and international students discover the Free University of Bozen-Bolzano (unibz), access student information, explore accommodation options and communicate with platform administrators.

## Project overview

The project is organised into three sprints covering 15 user stories and a total of 55 story points.

| Sprint | Focus | User Stories | Story Points |
|---|---|---|---:|
| Sprint 1 | Authentication, navigation and student information | US-01–US-05 | 18 |
| Sprint 2 | Administration and accommodation discovery | US-06–US-10 | 18 |
| Sprint 3 | Accommodation inquiries and notifications | US-11–US-15 | 19 |
| **Total** | | **15** | **55** |

## Sprint 1 — Core Platform and Student Information

| Story | Implementation |
|---|---|
| US-01 — Registration and Login | Student registration, login and logout, hashed passwords, input validation, password visibility controls and separate student/admin roles. |
| US-02 — Platform Navigation | Responsive navigation, active-page indicators, account-aware actions, hash-based routing, breadcrumbs and a custom 404 page. |
| US-03 — Student Profile | View and edit personal information, study programme, preferred campus and biography, with validation and account-level access control. |
| US-04 — University Information | Information about five faculties, four campuses, student services, languages and useful official resources. |
| US-05 — Accommodation Listings | Database-backed accommodation cards displaying location, monthly price, accommodation type and description. |

## Sprint 2 — Administration and Accommodation Discovery

| Story | Implementation |
|---|---|
| US-06 | Administrator accommodation creation, viewing, editing and deletion, with validation and role checks. |
| US-07 | Administrator management of faculty, campus and university resource information. |
| US-08 | Administrator announcement management and a student-facing announcements page. |
| US-09 | Dedicated accommodation detail page with direct hash-based navigation. |
| US-10 | Combined accommodation location and monthly price filters, reset controls and empty-result handling. |

## Sprint 3 — Accommodation Inquiries and Notifications

| Story | Implementation |
|---|---|
| US-11 — Save Favourite Accommodation | Save and remove accommodation listings from a private, persistent shortlist. |
| US-12 — Send Accommodation Inquiry | Submit validated accommodation inquiries, view personal inquiry history and send follow-up messages. Duplicate open inquiries are prevented. |
| US-13 — Manage Accommodation Inquiries | Administrators can review, search and filter inquiries, send replies and manage inquiry statuses. |
| US-14 — View Notifications | Personal notification inbox, read/unread tracking, unread indicators and administrator notifications targeted to selected students. |
| US-15 — Receive Inquiry Notifications | Automatic notifications for inquiry updates and replies, with direct access to the related conversation and prevention of redundant unread inquiry alerts. |

### Additional improvements

- Consistent student and administrator interfaces, responsive layouts and shared page styles.
- Account menu with My Profile and Logout.
- Updated accommodation directory with residence information, photographs, price references and source links.
- Compact My Inquiries list with search, status filters and a separate conversation view.
- Improved notification filtering, bulk read actions and administrative controls.
- Updated OpenAPI documentation and automated integration tests.

These refinements do not introduce new numbered user stories or change the original 55-story-point scope.

## Technology stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript and CSS |
| Backend | Node.js, Express |
| Database | SQLite |
| Authentication | JWT and hashed passwords |
| API documentation | OpenAPI / Swagger UI |
| Testing | Node.js built-in test runner |

## Requirements

- Node.js 22 LTS (recommended)
- npm
- Git (if cloning the repository)

## Run locally

The application requires two terminals. Run the following commands from the repository root using PowerShell (or equivalent shell commands on macOS/Linux).

### 1. Backend

```powershell
cd server
npm ci
```

If `server/.env` does not already exist, create it from the supplied example:

```powershell
Copy-Item .env.example .env
```

Set a private JWT secret in `.env` and optionally configure local demo account credentials before running the seed script. Do not overwrite an existing `.env` file.

```powershell
npm run seed
npm run dev
```

The API runs at http://localhost:4000.

### 2. Frontend

Open a second terminal in the repository root:

```powershell
cd client
npm ci
npm run dev
```

Open http://localhost:5173 (or the URL displayed by Vite). Keep both terminals running while using the application.

### API documentation

- Swagger UI: http://localhost:4000/api/docs
- OpenAPI JSON: http://localhost:4000/api/openapi.json

The OpenAPI specification can also be imported into Postman or Insomnia.

## Demo accounts

The following credentials are intended for local coursework demonstrations only.

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@outerheaven.local` | `Admin123!` |
| Student | `outerheaven_student_001@yopmail.com` | `Goku123!` |

Run `npm run seed` in the `server` directory before the first login. The seed script creates missing demo accounts without overwriting existing account passwords. Student demo credentials can be overridden with `DEMO_STUDENT_EMAIL` and `DEMO_STUDENT_PASSWORD` in `server/.env`. New students can also register through the application. Public registration cannot create administrator accounts.

## Accommodation inquiry workflow

1. A student opens an accommodation detail page and submits an inquiry.
2. The inquiry appears in My Inquiries with Pending status.
3. An administrator reviews the inquiry, changes its status or sends a reply.
4. The student receives an automatic notification and can open the related conversation.
5. The student can send a follow-up message while the inquiry is open.
6. The administrator can resolve the inquiry.

Supported statuses are **Pending**, **In Progress**, **Answered** and **Resolved (Handled)**. An administrator reply sets the inquiry to Answered; a student follow-up returns an open inquiry to Pending. Resolved inquiries must be reopened before further messages can be sent.

Automatic inquiry notifications and direct administrator notifications share the same student inbox. Repeated updates to an unread inquiry notification are consolidated; direct notifications remain separate from inquiry conversations.

## Testing

### Backend automated tests

From the repository root:

```powershell
cd server
npm ci
npm test
```

### Frontend production build

From the repository root:

```powershell
cd client
npm ci
npm run build
```

### Verification status

The recorded Sprint 3 local test run produced the following results:

| Verification | Result |
|---|---|
| Favourites integration test | Passed |
| Accommodation inquiry workflow integration test | Passed |
| Administrator notifications integration test | Passed |
| Backend automated test summary | 3 passed, 0 failed |
| Frontend production build | Successful |
| Full manual acceptance testing and peer review | Pending |

Manual demonstration screenshots cover inquiry submission and tracking, administrator replies and status management, student notifications and conversation access. The recorded test results refer to the tested revision; rerun the checks after subsequent code changes.

### Manual acceptance test guide

| Story | Verification |
|---|---|
| US-01 | Register, sign in and sign out; reject invalid credentials, invalid fields and duplicate email addresses. |
| US-02 | Navigate through the main sections on desktop and mobile; check active links, account actions and invalid routes. |
| US-03 | Edit and save a profile, refresh and check that another student cannot access the private record. |
| US-04 | Check faculty, campus, language and student information. |
| US-05 | Verify accommodation cards, required listing information and empty-state handling. |
| US-06 | Create, edit and delete an accommodation as administrator; reject invalid input and unauthorised access. |
| US-07 | Create, edit and delete university information and verify the student-facing page. |
| US-08 | Create, edit and delete announcements and verify student visibility. |
| US-09 | Open accommodation details directly, check back navigation and test an invalid listing ID. |
| US-10 | Combine location and price filters, reset them and test empty results and invalid price ranges. |
| US-11 | Save and remove favourites from listing cards and details; verify account isolation and persistence. |
| US-12 | Submit a valid inquiry, reject invalid input and duplicate open inquiries, and verify personal history and follow-up messages. |
| US-13 | Review inquiries as administrator, search and filter, send replies, change status and verify role permissions. |
| US-14 | Send a direct notification to selected students; verify recipient isolation, unread count, read tracking and retraction. |
| US-15 | Update an inquiry or send a reply; verify automatic notification, conversation access and duplicate notification prevention. |

Also verify that data persists after restarting the backend and that students cannot access administrator-only API endpoints.

## Definition of Done

- [ ] All relevant user story acceptance criteria have been verified.
- [ ] Automated tests and the frontend production build pass on the final revision.
- [ ] Authentication, permissions, data persistence and responsive layouts have been checked.
- [ ] Implementation has been reviewed by another team member and integrated into the shared repository.
- [ ] No known critical defects remain.
- [ ] Project documentation is up to date and the increment can be demonstrated.

## Database and security

The application uses a local SQLite database. Existing databases are migrated on startup. Back up the database before upgrading; do not reset it during a normal update.

Do not commit `.env`, local database files or SQLite WAL/SHM files. Check whether `server/data/outerheaven.db` is already tracked in Git. If it is, coordinate its removal from the index with the team (`git rm --cached server/data/outerheaven.db`), keeping the local copy. Removing a tracked file does not erase it from Git history; review previous exposure and rotate affected credentials if necessary.

### Reset the local development database (optional)

Only perform this operation if existing local accounts, profiles, favourites, announcements, inquiries and notifications are no longer needed. Back up the database first and stop the backend. Delete `server/data/outerheaven.db` and its `-wal` and `-shm` files, if present. From `server`, run:

```powershell
npm run seed
npm run dev
```

Before any public deployment, configure a strong private JWT secret, restrict CORS, enable HTTPS, remove demo credentials and protect or disable the API documentation endpoints. Review data protection and security requirements.

## Scope and limitations

- This is an independent student-support prototype, not an official unibz website or an integration with university systems.
- University information is a student-facing summary; confirm current requirements and programme information with official university sources.
- Accommodation listings are informational. Published, historical and illustrative price references are distinguished in the directory; they do not guarantee current prices, eligibility or availability.
- Accommodation inquiries are handled by platform administrators rather than independent residence providers. Direct booking, live availability, email delivery and push notifications are not supported.
- Accommodation photographs may depend on external sources. Review image usage permissions before public release. Campus assets are stored locally under `client/public/assets/campuses/`.

## Sprint documentation

- [Sprint 1 — Scope and Changes](SPRINT1_SCOPE_AND_CHANGES.md)
- [Sprint 2 — Scope and Changes](SPRINT2_SCOPE_AND_CHANGES.md)
- [Sprint 3 — Scope and Changes](SPRINT3_SCOPE_AND_CHANGES.md)

## Official university references

- [Free University of Bozen-Bolzano](https://www.unibz.it/en/)
- [International applicants](https://www.unibz.it/en/applicants/international/)
- [unibz Fact Sheet 2025/2026](https://www.unibz.it/assets/Documents/2026-02-17-Fact-Sheet-unibz_25_26.pdf)
- [International Students Guide](https://www.unibz.it/assets/Documents/2026-01-22-International-Students-Guide-2025.pdf)

Accommodation references and photo credits are maintained in `server/src/accommodationCatalog.js`.
