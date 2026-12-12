# Sprint 3 — Personal Accommodation and Direct Communication

Goal: Give each student a private layer over the shared content — a shortlist of accommodation they chose to keep, and messages an administrator addressed to them personally.

| Story | SP | Implementation |
|---|---:|---|
| US-11 | 5 | Accommodation favourites: authenticated per-user shortlist, heart control on listings and detail, Favourites page |
| US-12 | 5 | Direct notifications: administrator sends a title and description to a filtered set of students; student notifications page with unread count |

Total: 10 SP. Accommodation inquiries remain out of scope.

US-11 was merged in `f0896a5` before this document existed and is recorded here retroactively; the Sprint 1 and Sprint 2 documents still list favourites and notifications as future scope and have been amended to point here.

## Out of scope, deliberately

- **Replies.** Notifications are one-way, administrator to student. There is no thread and no student-to-administrator channel.
- **Accommodation inquiries** — the remaining Sprint 3 candidate, not started.
- **Email or push delivery.** Notifications exist inside the application only.
- **Editing a sent notification.** A send can be retracted whole, not reworded.
- **Retracting one recipient's copy** out of a send.
- **Scheduling, drafts, templates, attachments and priority levels.**
- **Notifying administrators.** Only students receive.

## Setup
Unchanged from Sprint 2. Use Node.js 22 LTS. In `server`, run `npm ci`, copy `.env.example` to `.env`, set a private JWT secret, then `npm run seed` and `npm run dev`. In a second terminal, in `client`, run `npm ci` and `npm run dev`. Existing local databases migrate on startup: Sprint 3 adds the `favourites`, `notification_batches` and `notifications` tables with `CREATE TABLE IF NOT EXISTS`, so no existing row is touched. Back up the database before upgrading. Do not commit `.env` or database files.

## Automated tests
Sprint 3 introduces the project's first automated tests. From `server`, `npm test` runs `node --test` over `server/test/`, which spawns the real server against a throwaway database and drives it over HTTP:

- `favourites.test.js` — authentication, per-user isolation, removal, persistence across a restart.
- `notifications.test.js` — administrator-only access, the student directory, validation, de-duplication, transactional sends, per-copy read state, cross-student 404s, a deleted sender, persistence across a restart, and retraction cascading to every copy.

Both suites pass. They do not cover the client, which has no test setup.

## Acceptance test checklist (manual; browser checks not yet executed by the team)
1. As a student, save and unsave accommodation from both the listing card and the detail page; confirm the Favourites page matches and survives sign-out and sign-in.
2. As a signed-out visitor, click a heart: the sign-in modal opens and, after signing in, returns to the page you were on.
3. As an administrator, open Administration → Notifications. Filter by programme, campus and name/email; confirm the count and the listed names change together, and that an empty filter means every student.
4. Send a notification to a filtered group; confirm the count in the confirmation dialog matches the number of students listed.
5. As a recipient, confirm the navigation badge shows the unread count, that opening a message reveals the description and the sender's name, and that the badge drops by one.
6. As a student who was not a recipient, confirm the notification is absent.
7. Retract the send as an administrator; confirm it disappears for every recipient, including one who had already read it.
8. Confirm a student cannot reach the administration page or the admin API (403), and that an unauthenticated notification read returns 401.
9. Restart the server and confirm favourites and notifications persist.

## Verification status
Backend automated tests pass (`npm test`, 2/2). The client builds (`npm run build`). The notification API was additionally smoke-tested end to end against the development database. Browser checks of the two new screens, code review and Sprint Review remain to be completed by the team.
