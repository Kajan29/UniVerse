# Playwright E2E and API Tests

This folder contains Playwright tests for the UniVerse project. Most of the suite is API-based, with one UI smoke test for the landing page.

## Install

From the repository root:

```powershell
npm --prefix test install
npm --prefix test run install:browsers
```

## Run all tests

From the repository root:

```powershell
npm --prefix test run test
```

From inside the `test` folder:

```powershell
npm run test
```

## Important command note

If you are already inside `UniVerse\test`, do not use `--prefix test`.

Correct inside `test`:

```powershell
npm run test:homepage
```

Correct from the repo root:

```powershell
npm --prefix test run test:homepage
```

## Run each test file

From the repository root:

```powershell
npm --prefix test run test:homepage
npm --prefix test run test:auth
npm --prefix test run test:study-area
npm --prefix test run test:sports-courts
npm --prefix test run test:media-gallery
npm --prefix test run test:event-management
npm --prefix test run test:support-tickets
```

From inside the `test` folder:

```powershell
npm run test:homepage
npm run test:auth
npm run test:study-area
npm run test:sports-courts
npm run test:media-gallery
npm run test:event-management
npm run test:support-tickets
```

Exact per-file script names:

```powershell
npm run test:auth-user-management
npm run test:study-area-booking
npm run test:sports-courts-booking
npm run test:media-gallery-ai-poster
npm run test:event-management
npm run test:support-tickets
```

Direct Playwright commands:

```powershell
npm --prefix test exec playwright test tests/homepage.spec.js
npm --prefix test exec playwright test tests/auth-user-management.spec.js
npm --prefix test exec playwright test tests/study-area-booking.spec.js
npm --prefix test exec playwright test tests/sports-courts-booking.spec.js
npm --prefix test exec playwright test tests/media-gallery-ai-poster.spec.js
npm --prefix test exec playwright test tests/event-management.spec.js
npm --prefix test exec playwright test tests/support-tickets.spec.js
```

Useful variants:

```powershell
npm --prefix test run test:ui
npm --prefix test run test:headed
npm --prefix test run test:debug
```

## Test Coverage

- `tests/homepage.spec.js`
  - Landing page load check
  - Primary CTA navigation check

- `tests/auth-user-management.spec.js`
  - User registration and login
  - Invalid login rejection
  - Forgot-password invalid OTP validation
  - Admin user creation, search, and cleanup delete
  - Admin club listing, membership add, membership lookup, and membership removal

- `tests/study-area-booking.spec.js`
  - Admin study room creation and public room listing
  - Student study area booking and cancellation flow
  - Overlapping booking prevention
  - Admin booking confirmation flow
  - Report endpoint validation for non-active bookings
  - Admin study-area summary and report screens

- `tests/media-gallery-ai-poster.spec.js`
  - Student media club join request and admin approval
  - Admin member search, onboarding, role update, and member removal flows
  - Media member directory access and dashboard search tools
  - Media gallery seed, public/admin listing, and analytics
  - Media member upload submissions, approval, edit, and delete workflows
  - Hero layout create, duplicate, publish, unpublish, and delete
  - AI poster save, fetch, history, publish, unpublish, and delete
  - Poster publish settings and featured poster slot/card management

- `tests/sports-courts-booking.spec.js`
  - Sports court booking creation and retrieval
  - Booking overlap protection
  - Booking authorization guard for student ID misuse
  - Sports Hub sport, team, player, match, and stat dashboard coverage
  - Team management team creation
  - Join request approval flow
  - Team points assignment and leaderboard checks

- `tests/event-management.spec.js`
  - Event dashboard loading and event creation
  - Event homepage display toggle and public event visibility
  - Student registration request approval and attendance marking
  - Registration rejection, resubmission, and cancellation flow
  - Activity create, update, participant listing, duplicate-join guard, leave, and delete
  - Volunteer opportunity creation, duplicate-role guard, apply, reject, reapply, approve, and closure
  - Admin member search, dashboard member request approval, position update, and member removal
  - Event management self-join request rejection and approval status coverage

- `tests/support-tickets.spec.js`
  - FAQ suggestion endpoint
  - Student support ticket creation
  - Student personal ticket listing
  - Student active-ticket message access and disabled chat guard
  - Admin ticket summary and analytics
  - Admin ticket open and filter workflows
  - Admin ticket assignment and resolution
  - Linked follow-up ticket creation for resolved issues
  - Student resolution acknowledgement and closure

## Environment variables

- `PLAYWRIGHT_API_BASE_URL`
  - Default: `http://127.0.0.1:5001`
- `PLAYWRIGHT_ADMIN_IDENTIFIER` or `PLAYWRIGHT_ADMIN_EMAIL`
  - Used for admin login in admin-only test flows
- `PLAYWRIGHT_ADMIN_PASSWORD`
  - Used for admin login in admin-only test flows
- `PLAYWRIGHT_BASE_URL`
  - Overrides the frontend URL used by the homepage UI test

## Notes

- Tests auto-start the backend API on `http://127.0.0.1:5001` and the frontend on `http://127.0.0.1:4173` using the Playwright `webServer` setting.
- If the backend API is not reachable, API-based tests are skipped with a clear message.
- If admin credentials are not valid, admin-only feature tests are skipped with a clear message.
