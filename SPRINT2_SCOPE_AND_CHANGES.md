# Sprint 2 — Administration and Accommodation Discovery

Goal: Enable administrators to manage university information, announcements and accommodation listings while providing students with advanced accommodation discovery.

| Story | SP | Implementation |
|---|---:|---|
| US-06 | 5 | Admin accommodation CRUD, validation and role checks |
| US-07 | 3 | Database-backed faculty, campus and resource CRUD |
| US-08 | 3 | Admin announcement CRUD and student announcement page |
| US-09 | 2 | Dedicated hash-linked accommodation detail page |
| US-10 | 5 | Combined location and monthly price filters, reset and empty results |

Total: 18 SP. Favourites, inquiries and personal notifications were Sprint 3 scope at the time of writing; favourites (US-11) and notifications (US-12) have since shipped — see `SPRINT3_SCOPE_AND_CHANGES.md`. Inquiries remain unstarted.

## Setup
Use Node.js 22 LTS. In `server`, run `npm ci`, copy `.env.example` to `.env`, set a private JWT secret and optionally change the local demo administrator credentials, then `npm run seed` and `npm run dev`. In a second terminal, in `client`, run `npm ci` and `npm run dev`. Open the Vite URL (normally http://localhost:5173). Default local demo login: admin@outerheaven.local / Admin123! (not for production).

Existing local databases are migrated on startup; back up the database before upgrading. No account database is distributed in this archive. If the original database is tracked in Git, remove it from the index with `git rm --cached server/data/outerheaven.db` before committing, without deleting your local copy. Do not commit .env or database files. Existing Git history may still contain the original database; review access and rotate exposed credentials if necessary.

## Acceptance test checklist (manual; not claimed executed)
1. Sign in as administrator, create an accommodation with location, price, type, description and contact. Check student listing and detail; edit then delete it. Invalid or missing price must be rejected.
2. Add, edit and delete university information in a category; verify changes in University page. Check campus photos remain visible.
3. Create, edit and delete an announcement; verify student view and empty state.
4. Open a listing detail directly via hash URL, verify contact and back navigation; nonexistent ID shows an error.
5. Combine location and price filters, reset, test no matches and reversed range.
6. Register a student and confirm admin navigation is absent. Direct admin page and API mutations must be denied (403); unauthenticated admin API calls return 401.
7. Restart server and confirm saved data persists. Check registration, login, profile and mobile navigation regressions.

## Verification status
Backend JavaScript syntax checked. Dependency installation was unavailable in the preparation environment; runtime and browser checks remain to be executed by the team. Code review and Sprint Review are not yet completed.
