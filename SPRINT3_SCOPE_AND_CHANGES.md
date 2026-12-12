# Sprint 3 — Accommodation communication and notifications

Sprint goal: complete the accommodation shortlist, inquiry management and notifications workflow. Original Product Backlog estimates retained; additional enhancements should be reviewed by the team.

| Story | SP | Implementation |
|---|---:|---|
| US-11 | 3 | Emmanuel's favourites: private, persistent shortlist |
| US-12 | 5 | Student inquiry submission, validation, private history, follow-up, prevention of duplicate open inquiries |
| US-13 | 5 | Admin inquiry list, search, status filters and counts, threaded replies, pending/in progress/answered/resolved (handled) |
| US-14 | 3 | Pedro's direct notification system (present in the supplied main snapshot): recipient filtering, read tracking, retraction, unread badge |
| US-15 | 3 | Automatic inquiry updates in the same notification inbox, linked to the conversation and coalesced per unread inquiry |
| Total | 19 | Implementation candidate; team review and testing required |

## Integration decisions

- This archive is based on the supplied main snapshot f08289dd447af51cde4d83cd56338c4818c1a2c1, which already includes favourites and Pedro’s direct notifications. The inquiry implementation builds on that snapshot. The notification table/API contract and direct-send behavior are retained. The admin UI is separated into `AdminNotifications` and `AdminInquiries`. There is one student Notifications page. Review the diff and run the test suites before committing.
- `notification_batches` and `notifications` are the shared live tables. Legacy `inquiry_notifications` rows are migrated once; no new writes use that legacy table. The status/reply transaction writes or refreshes one unread notification per inquiry; unchanged status does not create another. Read notifications stay as history. Direct notifications are unaffected by this deduplication.
- The original Pending/Handled acceptance criteria are preserved; Resolved (Handled) maps to `handled`. An administrator must send a reply to move to Answered. Resolved inquiries must be reopened before sending more messages. A student follow-up returns an open inquiry to Pending.
- The app communicates with platform administrators, not independent residence operators. No real booking, email or push delivery is implemented.
- Real accommodation directory: seven categories across five providers. Sources and photo credits are in `server/src/accommodationCatalog.js`. Photos are external URLs, not generated images; fallback links open the official gallery if loading fails. Do not assume permission for public reuse. All seeded options have a numeric price reference and source/basis. Ferrari Tower figures are historical (2024); HIGHFIVEBZ figures are explicitly illustrative planning budgets, not provider rates. University/provincial allocation rates are eligibility-dependent. Numeric filters exclude unknown prices only when a bound is set. No live vacancy claim.
- `npm run seed` inserts the directory once and archives known original demo rows while preserving their IDs and related history. No SQLite database is shipped. Existing user data and announcements are preserved by additive migrations. Back up local DB before upgrading; do not overwrite or reset it.

## Run locally

Node 22 LTS. In `server`, run `npm ci`, `npm run seed`, `npm run dev`. In a second terminal, `cd client`, `npm ci`, `npm run dev`. Open http://localhost:5173. Swagger: http://localhost:4000/api/docs. Local admin credentials in README.

## Acceptance checks

1. Sign in as student, browse a real residence, check the source/photo and send a valid inquiry. Confirm success; reject empty, invalid listing and duplicate open inquiry.
2. Open My Inquiries and verify Pending; another student cannot access the record.
3. As administrator, open Admin > Inquiries, search and filter, inspect student/listing/message, set In Progress and send a reply. Status becomes Answered.
4. As student, open Notifications, check one unread update, open the linked conversation, read and send follow-up. Status returns to Pending.
5. Admin: set Resolved (Handled), Pending, Resolved again without reading notifications. Exactly one unread inquiry alert remains, reflecting latest status. A same-status write produces no extra notice. A read alert is retained and a future event creates a new unread alert.
6. Admin: send a direct message to selected students; confirm it is separate from inquiry updates, recipients see it, nonrecipients do not, and retract works. Check unread count and refresh.
7. Verify student cannot use admin APIs, restart server and verify conversation, read status, favourites and announcements persist.
8. Check source photos, mobile layout, sorting, filters and pricing provenance in browser. Test full HTTP suite (`npm test`) and frontend (`npm run build`) before Done.

## Verification

See `VERIFICATION.md` for checks run in the preparation environment and limitations. Automated suites in `server/test/` cover favourites, direct notifications and inquiry workflows. Browser acceptance testing and team approval remain necessary.

## Final usability refinement (existing scope)

Following review of the student and administrator interfaces, the final revision standardises Edit/Delete/Retract actions, improves administration search and edit forms, adapts the home page to the signed-in role, simplifies saved accommodation, improves inquiry conversation layout and filtering, adds unread filtering and bulk read actions through the existing notification API, and expands the practical guide and announcement browsing experience. These are refinements of the existing MVP, not new numbered user stories. The original 15-story, 55-point baseline is unchanged. Final acceptance is subject to local browser tests and peer review.

### Final navigation and inquiry layout polish

The existing student and administrator navigation is reorganised without extending the backlog. A compact account menu contains My Profile and Logout. My Inquiries now shows one concise row per conversation with a last-message preview; the conversation route retains the complete history and follow-up controls. Search and status filters remain available on the list. The original 15 user stories and 55 story points are unchanged.
