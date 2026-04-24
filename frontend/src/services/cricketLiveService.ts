import api from '@/services/api';
import type { CricketMatch, CricketMatchDetails, CricketSearchResponse } from '@/types/cricketLive';

export const cricketLiveService = {
  async getLiveMatches(): Promise<CricketMatch[]> {
    const response = await api.get('/cricket-live/live-matches');
    return response.data;
  },

  async getUpcomingMatches(): Promise<CricketMatch[]> {
    const response = await api.get('/cricket-live/upcoming-matches');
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
