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
  currentBattingTeam?: string | null;
  currentBowlingTeam?: string | null;
  inningsPhase?: string | null;
  teams: CricketTeamScore[];
  sources: CricketMatchSource[];
}

export interface CricketInnings {
  inning: string;
  runs: number;
  wickets: number;
  overs: number;
}

export interface CricketBattingScore {
  teamName: string;
  batterName: string;
  dismissal: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
}

export interface CricketBowlingFigure {
  teamName: string;
  bowlerName: string;
  overs: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
}

export interface CricketMatchDetails extends CricketMatch {
  tossWinner?: string | null;
  tossChoice?: string | null;
  result?: string | null;
  playerOfTheMatch?: string | null;
  playerOfTheMatchTeam?: string | null;
  playerOfTheMatchSummary?: string | null;
  scorecard: CricketInnings[];
  battingScorecard: CricketBattingScore[];
  bowlingFigures: CricketBowlingFigure[];
}

export interface CricketMatchSource {
  type: string;
  id: string;
  name: string;
}

export interface CricketSourceOption {
  type: string;
  id: string;
  name: string;
  matchCount: number;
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

export interface CricketDashboardResponse {
  selectedSourceType?: string | null;
  selectedSourceId?: string | null;
  availableSources: CricketSourceOption[];
  liveMatches: CricketMatch[];
  upcomingMatches: CricketMatch[];
}
