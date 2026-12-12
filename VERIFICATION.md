# Sprint 3 — Verification

## Automated Testing

| Test | Result |
|---|---|
| Favourites integration test | Passed |
| Accommodation inquiry workflow integration test | Passed |
| Administrator notifications integration test | Passed |
| Backend automated test suite (`npm test`) | 3 passed, 0 failed |
| Frontend production build (`npm run build`) | Successful |

The automated tests cover authentication, role-based access control, data persistence, inquiry validation, conversation management, notification delivery and duplicate prevention.

## Manual Verification

The following functionalities were demonstrated through manual testing:

- Accommodation inquiry submission.
- Student inquiry tracking and status filtering.
- Administrator inquiry management and replies.
- Automatic inquiry notifications.
- Access to conversation history through notifications.

Screenshots are included in the Sprint 3 Pull Request as evidence of the implemented user stories.

## Regression Test Checklist

- Registration, login, logout and profile management.
- University information and announcements.
- Accommodation listings, search, filters and favourites.
- Administrator content management.
- Inquiry submission, replies, follow-up messages and status updates.
- Direct and automatic notifications.
- Responsive navigation and consistent page layouts.
- Data persistence and access permissions.

## Running the Tests

Backend:

```bash
cd server
npm ci
npm test
```

Frontend:

```bash
cd client
npm ci
npm run build
```

## Limitations

Accommodation prices may represent published rates, historical references or estimated budgets. Live availability and direct accommodation bookings are not supported. External photographs may depend on source availability.

## Final Verification Status

The backend automated tests and frontend production build have completed successfully. Full manual regression testing and peer review remain pending.

The original product scope remains unchanged at 15 user stories and 55 story points.