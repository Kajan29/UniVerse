export interface SportCard {
  id: number;
  name: string;
  icon: string;
  totalMatchesPlayed: number;
}

export interface MatchParticipant {
  playerId: number;
  playerName: string;
  teamId: number;
  teamName: string;
  role: string;
}

export interface MatchListItem {
  id: number;
  teamAName: string;
  teamBName: string;
  teamACaptain: string;
  teamBCaptain: string;
  teamAScore: string;
  teamBScore: string;
  matchDate: string;
  venue?: string | null;
  winner?: string | null;
  durationLabel: string;
  hasDetails: boolean;
  participants: MatchParticipant[];
}

export interface TeamSummary {
  teamId: number;
  teamName: string;
  captainName: string;
  memberCount: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  members: TeamMemberPreview[];
}

export interface TeamMemberPreview {
  playerId: number;
  playerName: string;
  role: string;
}

export interface TopPerformer {
  statType: string;
  playerId: number;
  playerName: string;
  value: number;
}

export interface SportDetails {
  sportId: number;
  sportName: string;
  icon: string;
  totalMatchesPlayed: number;
  totalTeams: number;
  totalStudents: number;
  matches: MatchListItem[];
  teams: TeamSummary[];
  topPerformers: TopPerformer[];
}

export interface StatEntry {
  statType: string;
  value: number;
}

export interface PlayerPerformance {
  playerId: number;
  playerName: string;
  teamId: number;
  teamName: string;
  role: string;
  stats: StatEntry[];
}

export interface MatchDetails {
  matchId: number;
  sportId: number;
  sportName: string;
  teamAName: string;
  teamBName: string;
  teamACaptain: string;
  teamBCaptain: string;
  teamAScore: string;
  teamBScore: string;
  matchDate: string;
  venue?: string | null;
  winner?: string | null;
  durationLabel: string;
  playerPerformances: PlayerPerformance[];
}

export interface TeamMatchHistory {
  matchId: number;
  opponent: string;
  teamScore: string;
  opponentScore: string;
  matchDate: string;
  venue?: string | null;
  result: 'Win' | 'Loss' | 'Draw' | string;
  hasDetails: boolean;
}

export interface TeamPlayer {
  playerId: number;
  playerName: string;
  role: string;
  matchesPlayed: number;
  lastPlayedAt?: string | null;
  aggregatedStats: StatEntry[];
}

export interface TeamDetails {
  teamId: number;
  sportId: number;
  sportName: string;
  teamName: string;
  captainName: string;
  matchesPlayed: number;
  wins: number;
  losses: number;
  totalMembers: number;
  members: TeamPlayer[];
  matchHistory: TeamMatchHistory[];
}

export interface PlayerMatchPerformance {
  matchId: number;
  matchDate: string;
  matchLabel: string;
  opponent: string;
  stats: StatEntry[];
}

export interface PlayerPerformanceSummary {
  playerId: number;
  playerName: string;
  teamId: number;
  teamName: string;
  sportId: number;
  sportName: string;
  role: string;
  aggregatedStats: StatEntry[];
  matchWisePerformance: PlayerMatchPerformance[];
}
