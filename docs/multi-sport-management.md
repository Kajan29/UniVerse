# Multi-Sport Management System

## 1) Database Schema (Dynamic, Sport-Agnostic)

### Core Tables

#### sports
- id (PK)
- name
- description
- created_at

#### teams
- id (PK)
- name
- sport_id (FK -> sports.id)
- is_approved
- approved_at

#### players
- id (PK)
- full_name
- role
- team_id (FK -> teams.id)
- points
- is_approved
- approved_at
- created_at
- updated_at

#### sportmatches
- id (PK)
- sport_id (FK -> sports.id)
- team_a_id (FK -> teams.id)
- team_b_id (FK -> teams.id)
- winner_team_id (FK -> teams.id, nullable)
- team_a_score (string)
- team_b_score (string)
- match_date
- venue

#### playerstats
- id (PK)
- match_id (FK -> sportmatches.id)
- player_id (FK -> players.id)
- stat_type (string)
- value (decimal)

Unique constraint:
- (match_id, player_id, stat_type)

This supports dynamic sport stats such as:
- Cricket: runs, wickets
- Football: goals, assists
- Basketball: points
- Volleyball: spikes, blocks
- Swimming: laps, best_time_seconds

## 2) Backend API Endpoints

Base path: `/api/sports-hub`

### Read APIs
- `GET /sports`
  - Sports listing cards (name, icon, total matches played)
- `GET /sports/{sportId}`
  - Sport detail summary (matches, teams, winners, top performers)
- `GET /sports/{sportId}/teams`
  - Teams for selected sport with wins/losses
- `GET /matches/{matchId}`
  - Match details with player performance stats
- `GET /teams/{teamId}`
  - Team details with members and aggregated stats
- `GET /players/{playerId}/performance`
  - Match-wise and aggregated player performance

### Manual Entry APIs (Bonus)
- `POST /sports`
- `POST /teams`
- `POST /players`
- `POST /matches`
- `POST /player-stats` (upsert style)

## 3) Frontend Component Structure

### Routes
- `/sports`
  - Sports listing page (clickable cards)
- `/sports/:sportId`
  - Sport details page
- `/sports/:sportId/teams`
  - Teams page for selected sport
- `/sports/matches/:matchId`
  - Match details page
- `/sports/teams/:teamId`
  - Team details page
- `/sports/players/:playerId`
  - Player performance page

### Key Components
- `pages/Sports.tsx`
  - Fetches and renders sports cards dynamically
- `pages/SportsHub/SportDetailsPage.tsx`
  - Displays matches, teams, top performers
- `pages/SportsHub/MatchDetailsPage.tsx`
  - Displays score summary + dynamic player stat blocks
- `pages/SportsHub/TeamsPage.tsx`
  - Lists teams for selected sport
- `pages/SportsHub/TeamDetailsPage.tsx`
  - Team members + aggregated stats
- `pages/SportsHub/PlayerPerformancePage.tsx`
  - Match-wise and total stats per player
- `components/SportsHub/StatsList.tsx`
  - Reusable dynamic stat renderer

## 4) Sample API Responses

### GET /api/sports-hub/sports
```json
[
  {
    "id": 1,
    "name": "Cricket",
    "icon": "🏏",
    "totalMatchesPlayed": 12
  },
  {
    "id": 2,
    "name": "Football",
    "icon": "⚽",
    "totalMatchesPlayed": 18
  }
]
```

### GET /api/sports-hub/sports/1
```json
{
  "sportId": 1,
  "sportName": "Cricket",
  "icon": "🏏",
  "totalMatchesPlayed": 12,
  "matches": [
    {
      "id": 101,
      "teamAName": "Cricket Titans",
      "teamBName": "Cricket Warriors",
      "teamAScore": "168/6",
      "teamBScore": "154/8",
      "matchDate": "2026-04-08T12:00:00Z",
      "winner": "Cricket Titans"
    }
  ],
  "teams": [
    {
      "teamId": 11,
      "teamName": "Cricket Titans",
      "matchesPlayed": 6,
      "wins": 4,
      "losses": 2
    }
  ],
  "topPerformers": [
    {
      "statType": "runs",
      "playerId": 301,
      "playerName": "Cricket Star A1",
      "value": 76
    },
    {
      "statType": "wickets",
      "playerId": 301,
      "playerName": "Cricket Star A1",
      "value": 3
    }
  ]
}
```

### GET /api/sports-hub/matches/101
```json
{
  "matchId": 101,
  "sportId": 1,
  "sportName": "Cricket",
  "teamAName": "Cricket Titans",
  "teamBName": "Cricket Warriors",
  "teamAScore": "168/6",
  "teamBScore": "154/8",
  "matchDate": "2026-04-08T12:00:00Z",
  "winner": "Cricket Titans",
  "playerPerformances": [
    {
      "playerId": 301,
      "playerName": "Cricket Star A1",
      "teamId": 11,
      "teamName": "Cricket Titans",
      "role": "Main",
      "stats": [
        { "statType": "runs", "value": 76 },
        { "statType": "wickets", "value": 3 }
      ]
    }
  ]
}
```

### GET /api/sports-hub/players/301/performance
```json
{
  "playerId": 301,
  "playerName": "Cricket Star A1",
  "teamId": 11,
  "teamName": "Cricket Titans",
  "sportId": 1,
  "sportName": "Cricket",
  "role": "Main",
  "aggregatedStats": [
    { "statType": "runs", "value": 420 },
    { "statType": "wickets", "value": 18 }
  ],
  "matchWisePerformance": [
    {
      "matchId": 101,
      "matchDate": "2026-04-08T12:00:00Z",
      "matchLabel": "Cricket Titans vs Cricket Warriors",
      "opponent": "Cricket Warriors",
      "stats": [
        { "statType": "runs", "value": 76 },
        { "statType": "wickets", "value": 3 }
      ]
    }
  ]
}
```
