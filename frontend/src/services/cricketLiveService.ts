import api from '@/services/api';
import type {
  CricketDashboardResponse,
  CricketMatch,
  CricketMatchDetails,
  CricketSearchResponse,
} from '@/types/cricketLive';

type SourceFilter = {
  sourceType?: string | null;
  sourceId?: string | null;
};

export const cricketLiveService = {
  async getLiveMatches(filter: SourceFilter = {}): Promise<CricketMatch[]> {
    const response = await api.get('/cricket-live/live-matches', {
      params: filter,
    });
    return response.data;
  },

  async getUpcomingMatches(filter: SourceFilter = {}): Promise<CricketMatch[]> {
    const response = await api.get('/cricket-live/upcoming-matches', {
      params: filter,
    });
    return response.data;
  },

  async getDashboard(filter: SourceFilter = {}): Promise<CricketDashboardResponse> {
    const response = await api.get('/cricket-live/dashboard', {
      params: filter,
    });

    return response.data;
  },

  async getMatchDetails(matchId: string): Promise<CricketMatchDetails> {
    const response = await api.get(`/cricket-live/matches/${matchId}`);
    return response.data;
  },

  async search(query: string): Promise<CricketSearchResponse> {
    const response = await api.get('/cricket-live/search', {
      params: { query },
    });

    return response.data;
  },
};
