export interface CricketTeamScore {
  name: string;
  shortName: string;
  logoUrl?: string | null;
  scoreText: string;
  inning?: string | null;
  overs?: string | null;
}

export interface CricketMatch {
  matchId: string;
  name: string;
  matchType?: string | null;
  venue?: string | null;
  dateTimeGmt?: string | null;
  status: string;
  seriesName?: string | null;
  matchStarted: boolean;
  matchEnded: boolean;
  teams: CricketTeamScore[];
}

export interface CricketInnings {
  inning: string;
  runs: number;
  wickets: number;
  overs: number;
}

export interface CricketMatchDetails extends CricketMatch {
  tossWinner?: string | null;
  tossChoice?: string | null;
  result?: string | null;
  scorecard: CricketInnings[];
}

export interface CricketTeamSearchResult {
  teamId: string;
  name: string;
  shortName: string;
  logoUrl?: string | null;
}

export interface CricketPlayerSearchResult {
  playerId: string;
  name: string;
  teamName?: string | null;
  role?: string | null;
  imageUrl?: string | null;
}

export interface CricketSearchResponse {
  query: string;
  teams: CricketTeamSearchResult[];
  players: CricketPlayerSearchResult[];
}
