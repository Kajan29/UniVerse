# Cricket Live Score Module

## Overview
This module adds a production-ready cricket live score experience to UniVerse with:
- ASP.NET Core (.NET 8) backend API integration layer
- React dashboard and match details pages
- In-memory caching and defensive API response validation
- Team/player search and optional local favorites

## Backend Endpoints
- `GET /api/cricket-live/live-matches`
- `GET /api/cricket-live/matches/{matchId}`
- `GET /api/cricket-live/upcoming-matches`
- `GET /api/cricket-live/search?query={text}`

## Environment Setup
Add these to `backend/.env`:
- `CRICKET_API_KEY=your_key`
- `CRICKET_API_BASE_URL=https://api.cricapi.com/v1/`

## Frontend Routes
- `/sports/cricket/live`
- `/sports/cricket/matches/:matchId`

## Demo Flow
1. Open `/sports` and click **Cricket Live Scores**.
2. Observe live/upcoming sections auto-refreshing every 30 seconds.
3. Use search for teams/players.
4. Mark favorites and view details page for any match.

## Deployment Notes
1. Set `CRICKET_API_KEY` in production secrets (never commit real keys).
2. Ensure backend outbound network access to the cricket API host.
3. Keep cache TTLs in `CricketApi` config to balance freshness and API quota.
4. Build checks:
   - Backend: `dotnet build`
   - Frontend: `npm run type-check`
