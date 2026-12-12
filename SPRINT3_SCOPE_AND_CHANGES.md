# Sprint 3 — Accommodation Inquiries and Notifications

Goal: Enable students to save favourite accommodations, submit inquiries, communicate with administrators and receive notifications about their accommodation requests.

| Story | SP | Implementation |
|---|---:|---|
| US-11 | 3 | Personal accommodation shortlist with persistent favourites |
| US-12 | 5 | Accommodation inquiry submission, validation, conversation history and follow-up messages |
| US-13 | 5 | Admin inquiry management, search, status filtering and student replies |
| US-14 | 3 | Personal notification inbox, unread indicators and read status management |
| US-15 | 3 | Automatic inquiry notifications with direct access to the related conversation |

Total: 19 SP. Additional improvements include consistent navigation, updated accommodation listings with photographs and referenced prices, improved student and administrator interfaces, responsive layouts and updated API documentation.

The original product scope of 15 user stories and 55 story points remains unchanged.

## Setup

Use Node.js 22 LTS. In `server`, run `npm ci`, copy `.env.example` to `.env`, set a private JWT secret, then run `npm run seed` and `npm run dev`. In a second terminal, in `client`, run `npm ci` and `npm run dev`.

Open the Vite URL (normally http://localhost:5173). Swagger API documentation is available at http://localhost:4000/api/docs.

Existing local databases are migrated on startup. Back up the database before upgrading. Do not commit `.env` or database files.

Accommodation inquiries are handled by platform administrators. Direct bookings and live accommodation availability are not supported. Historical and estimated accommodation prices are identified accordingly.

## Acceptance test checklist

1. Sign in as a student, add and remove favourite accommodations, and verify that favourites remain saved after signing in again.
2. Open an accommodation detail page and submit an inquiry. Verify input validation, submission confirmation and prevention of duplicate open inquiries.
3. Open My Inquiries and verify inquiry details, status, search, filtering and conversation history.
4. Sign in as administrator, review incoming inquiries, search and filter records, change their status and send replies.
5. Sign in as a student and verify that administrator replies and status updates generate automatic notifications. Open the related conversation directly from the notification.
6. Send a follow-up message and verify that the conversation history and inquiry status are updated correctly.
7. Verify notification read status, unread indicators, bulk read actions and prevention of redundant inquiry notifications.
8. Verify role-based access control, data persistence after restarting the server and responsive layouts.

## Verification status

Backend automated tests completed successfully: 3 tests passed, 0 failed. The frontend production build completed successfully.

Manual testing demonstrated inquiry submission, student inquiry tracking, administrator status management, administrator replies, automatic notifications and conversation history.

Full manual acceptance testing and peer review remain pending.