# Playwright E2E Tests

This folder contains end-to-end tests for the UniVerse frontend using Playwright.

## Install

From the repository root:

```powershell
npm --prefix test install
npm --prefix test run install:browsers
```

## Run tests

From the repository root:

```powershell
npm --prefix test run test
```

Useful variants:

```powershell
npm --prefix test run test:ui
npm --prefix test run test:headed
npm --prefix test run test:debug
```

## Notes

- Tests auto-start the frontend on http://127.0.0.1:4173 using the Playwright webServer setting.
- Override base URL by setting PLAYWRIGHT_BASE_URL when needed.

## API E2E Coverage

- `tests/auth-user-management.spec.js` covers:
	- User authentication flows (register + login + invalid login)
	- Admin user-management flow (create user + query user list + cleanup delete)
- `tests/study-area-booking.spec.js` covers:
	- Student study-area booking flow (availability -> booking -> my bookings -> cancel)
	- Overlapping booking prevention
	- Admin booking confirmation flow and student visibility
- `tests/sports-courts-booking.spec.js` covers:
	- Sports courts booking create/get flow for students
	- Overlapping booking prevention for the same student/slot
	- Authorization guard (student cannot create booking for another student ID)
- `tests/media-gallery-ai-poster.spec.js` covers:
	- Media gallery admin flow (seed sample data, list, includeAll access, analytics)
	- AI poster lifecycle (save design, fetch by id, history, publish, unpublish, delete)

Environment variables for API/auth tests:

- `PLAYWRIGHT_API_BASE_URL` (default: `http://127.0.0.1:5001`)
- `PLAYWRIGHT_ADMIN_IDENTIFIER` or `PLAYWRIGHT_ADMIN_EMAIL` (used for admin login test)
- `PLAYWRIGHT_ADMIN_PASSWORD` (used for admin login test)

If the backend API is not reachable, or admin credentials are not valid, the API tests are skipped with a clear message.
