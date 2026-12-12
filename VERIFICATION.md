# Final Sprint 3 verification

Base: supplied `UNIBZ_AGILE_PROJECT-main (2).zip`, commit `f08289dd447af51cde4d83cd56338c4818c1a2c1`. The original main already contained US-11 and US-14. This release adds US-12, US-13 and US-15 and the refined housing directory.

## Checks actually executed

- `node server/tools/verify-sqlite.mjs` from the project root: **62 assertions passed**. Uses Node 22's actual SQLite engine with a small compatibility wrapper and simulated Express dispatch/authentication; exercises the production route handlers and SQL, not the full HTTP stack. Checks seed idempotency, numeric prices/provenance, archiving demo listings, preservation of favourites and announcements, submission/validation, ownership, replies, follow-ups, state changes, duplicate prevention, automatic notification coalescing, direct sends and retraction, and access control.
- JavaScript/JSX syntax and transpilation check of **40 files**, using the TypeScript parser: zero reported syntax errors.
- Backend JS syntax via `node --check`.

## Not executed here

`npm ci` offline failed because packages were not cached; DNS for `registry.npmjs.org` is unavailable. The production dependency installation, full HTTP suite (`npm test`), Vite build (`npm run build`) and interactive browser acceptance tests remain to be run on a connected local computer. Remote image availability can change; official source links and photo credits are retained, and image failures have a fallback. Permission is required before public reuse of third-party photos.

## Local final acceptance

1. With the previous backend stopped, back up `server/data/outerheaven.db` before upgrading. Keep existing data if replacing source files. A clean extraction has no database; run seed to create it. Never commit SQLite data.
2. In `server`, run `npm install`, `npm run seed`, `npm test`, `npm run dev`. In `client`, run `npm install`, `npm run build`, `npm run dev`.
3. Test the student flow in a normal browser and the administrator in an incognito browser. Submit an inquiry; confirm it appears in My Inquiries and Admin > Inquiries. Reply as administrator, follow up as student, then resolve/reopen/resolve without reading the alert; verify only one unread inquiry alert, final state correct, read history retained and conversation accessible. Verify a separate direct notification still works.
4. Verify all seven sourced residence cards, price basis, filter/sort, mobile layout, official photo loading, favourites, details, and inquiry submission. Ferrari Tower numbers are historical references and HIGHFIVEBZ numbers are explicitly labelled budget estimates, not verified provider rents. No vacancy guarantee.
5. Run the existing full regression suite and team review before marking the stories Done.

## Final UI refinement verification

- Re-ran the isolated route/SQLite verification after the UI changes: **62 assertions passed**.
- Checked/transpiled all **42 JS/JSX/MJS files** using TypeScript: no syntax errors reported. This is not a dependency-resolved Vite build.
- New UI interactions still require browser acceptance testing: admin actions stay aligned across all record types and narrow screens; edit scrolls to the form; signed-in Home does not offer registration; student inquiry filters and thumbnails work; unread filtering and Mark all as read use the existing owner-scoped read API; guide and announcement search render correctly.
- No new database migration or user story was introduced in this refinement. Announcements retain the existing schema; search is included rather than introducing a new category model. No separate student/admin dashboard or interactive arrival checklist was added.

## Navigation and inquiry layout refinement

- Reordered the role-aware navigation. Student: Overview, The University, Student Guide, Accommodation, Favourites, My Inquiries, Notifications, Announcements. Admin retains the Admin entry and does not receive student-only inquiry or notification entries.
- Replaced separate account/profile and logout buttons with a compact account disclosure (outside click, Escape and navigation close it). The main navigation collapses below 1191 CSS pixels to avoid overflow. Removed redundant breadcrumbs from top-level pages; accommodation details retain a functional breadcrumb, and inquiry details retain a Back to My Inquiries action.
- My Inquiries uses a compact summary list, last-message previews, status tabs and search. Active includes all unresolved inquiries; Answered is a narrower view. The complete thread is shown only on its separate conversation route. Existing notification deep links and message/reply APIs are preserved. No schema or server routes were changed.
- Executed the isolated SQL/route harness again: **62 assertions passed**. Executed three navigation order/role assertions and syntax/transpilation checks of all **42 JS/JSX/MJS files**: passed. Full dependency-resolved build and interactive browser testing are still pending. Test the menu on desktop/mobile, profile and logout, back navigation, inquiry search/status tabs, notification deep links and follow-up messages locally.

## Final compact UI refinement

- Overview now has a shorter hero, one compact student-services section, and no repeated Quick access/CTA or decorative hero footer. Signed-in users retain their profile action and role-aware welcome; administrators can open Administration directly.
- Desktop navigation sits next to the account disclosure; small screens retain the existing collapsible menu. Page transitions return to the top without smooth-scroll delay. Added a keyboard skip link and reduced-motion styling.
- Reduced oversized page headings and content padding, and improved text containment in inquiry summaries, notifications and administration actions.
- No new user stories, API changes or database changes. Existing pages, account actions, inquiry threads, notifications, housing prices, and source credits remain available.
- Executed 62 isolated route/SQLite assertions, 42 JavaScript/JSX/MJS syntax/transpilation checks and CSS parsing: passed. Tested the representative static header and Overview markup in Chromium at 10 viewport widths (320–1920 CSS px); no horizontal document overflow and desktop navigation-to-account gap 20px. This is a layout fixture, not a running React application or interactive acceptance test. Full npm build, HTTP tests and interactive browser acceptance remain local release checks.

## Overview restoration

- Restored the original Home layout from the supplied `main (2)(1)` snapshot: hero, original illustration, statistics, intro feature cards and closing CTA. Kept the current session-aware actions (no registration prompt after login) and updated the housing description to match the real catalogue. No Quick access section was added.
- Kept the existing navbar and all other pages. No backend, schema, API or dependency changes. Full interactive acceptance remains a local check.
