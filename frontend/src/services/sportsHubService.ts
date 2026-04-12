import api from './api';
import type {
  MatchDetails,
  PlayerPerformanceSummary,
  SportCard,
  SportDetails,
  TeamDetails,
  TeamSummary,
} from '@/types/sportsHub';

export const sportsHubService = {
  getSports: async (): Promise<SportCard[]> => {
    const res = await api.get('/sports-hub/sports');
    return res.data;
  },

  getSportDetails: async (sportId: number): Promise<SportDetails> => {
    const res = await api.get(`/sports-hub/sports/${sportId}`);
    return res.data;
  },

  getTeamsBySport: async (sportId: number): Promise<TeamSummary[]> => {
    const res = await api.get(`/sports-hub/sports/${sportId}/teams`);
    return res.data;
  },

  getMatchDetails: async (matchId: number): Promise<MatchDetails> => {
    const res = await api.get(`/sports-hub/matches/${matchId}`);
    return res.data;
  },

  getTeamDetails: async (teamId: number): Promise<TeamDetails> => {
    const res = await api.get(`/sports-hub/teams/${teamId}`);
    return res.data;
  },

  getPlayerPerformance: async (playerId: number): Promise<PlayerPerformanceSummary> => {
    const res = await api.get(`/sports-hub/players/${playerId}/performance`);
    return res.data;
  },
};
