import api from './api';
import type {
  JoinRequest,
  LeaderboardItem,
  FacilityOption,
  TeamAnnouncement,
  TeamBooking,
  FacilityAvailability,
  TeamInfo,
  TeamMatch,
  TeamMember,
  TeamNotification,
} from '../types/teamManagement';

export const teamManagementService = {
  getAllTeams: async (): Promise<TeamInfo[]> => {
    const res = await api.get('/team-management/teams/all');
    return res.data;
  },


  getTeamsForUser: async (actorUserId: number): Promise<TeamInfo[]> => {
    const res = await api.get('/team-management/teams', { params: { actorUserId } });
    return res.data;
  },

  getTeamById: async (teamId: number, actorUserId: number): Promise<TeamInfo> => {
    const res = await api.get(`/team-management/teams/${teamId}`, { params: { actorUserId } });
    return res.data;
  },

  getMembers: async (teamId: number, actorUserId: number): Promise<TeamMember[]> => {
    const res = await api.get(`/team-management/teams/${teamId}/members`, { params: { actorUserId } });
    return res.data;
  },

  removeTeamMember: async (teamId: number, userId: number, actorUserId: number) => {
    const res = await api.delete(`/team-management/teams/${teamId}/members/${userId}`, { params: { actorUserId } });
    return res.data;
  },

  assignCaptain: async (payload: { teamId: number; actorUserId: number; userId: number }) => {
    const res = await api.put(`/team-management/teams/${payload.teamId}/captain`, {
      actorUserId: payload.actorUserId,
      userId: payload.userId,
    });
    return res.data;
  },

  createMatch: async (payload: {
    actorUserId: number;
    teamId: number;
    matchTitle: string;
    purpose: string;
    opponent: string;
    matchDate: string;
    notes?: string;
  }): Promise<TeamMatch> => {
    const res = await api.post('/team-management/matches', payload);
    return res.data;
  },

  getMatches: async (teamId: number, actorUserId: number): Promise<TeamMatch[]> => {
    const res = await api.get(`/team-management/matches/team/${teamId}`, { params: { actorUserId } });
    return res.data;
  },

  createBookingRequest: async (payload: {
    actorUserId: number;
    teamId?: number;
    matchId?: number;
    facilityId: number;
    sportType?: string;
    date: string;
    startTime: string;
    endTime: string;
  }): Promise<TeamBooking> => {
    const res = await api.post('/facility/book', payload);
    return res.data;
  },

  changePendingBookingRequest: async (bookingId: number, payload: {
    actorUserId: number;
    facilityId: number;
    date: string;
    startTime: string;
    endTime: string;
  }): Promise<TeamBooking> => {
    const res = await api.put(`/facility/pending/${bookingId}/change`, payload);
    return res.data;
  },

  approveOrRejectBooking: async (payload: { actorUserId: number; bookingId: number; decision: 'Approved' | 'Rejected'; rejectionReason?: string }): Promise<TeamBooking> => {
    const res = await api.post('/facility/approve', payload);
    return res.data;
  },

  getFacilityAvailability: async (payload: { facilityId: number; date: string; actorUserId: number; teamId?: number }): Promise<FacilityAvailability> => {
    const res = await api.get('/facility/availability', { params: payload });
    return res.data;
  },

  getFacilityCatalog: async (sportType?: string): Promise<FacilityOption[]> => {
    const res = await api.get('/facility/facilities', { params: { sportType } });
    return res.data;
  },

  getMyFacilityBookings: async (actorUserId: number): Promise<TeamBooking[]> => {
    const res = await api.get('/facility/my-bookings', { params: { actorUserId } });
    return res.data;
  },

  getPendingBookingApprovals: async (teamId: number, actorUserId: number): Promise<TeamBooking[]> => {
    const res = await api.get('/facility/pending', { params: { teamId, actorUserId } });
    return res.data;
  },

  getBookings: async (teamId: number, actorUserId: number): Promise<TeamBooking[]> => {
    const res = await api.get(`/team-management/bookings/team/${teamId}`, { params: { actorUserId } });
    return res.data;
  },

  getCaptainFacilities: async (teamId: number, actorUserId: number): Promise<FacilityOption[]> => {
    const res = await api.get(`/team-management/bookings/team/${teamId}/facilities`, { params: { actorUserId } });
    return res.data;
  },

  createAnnouncement: async (payload: { actorUserId: number; teamId: number; message: string }): Promise<TeamAnnouncement> => {
    const res = await api.post('/team-management/announcements', payload);
    return res.data;
  },

  getAnnouncements: async (teamId: number, actorUserId: number): Promise<TeamAnnouncement[]> => {
    const res = await api.get(`/team-management/announcements/team/${teamId}`, { params: { actorUserId } });
    return res.data;
  },

  assignPoints: async (payload: { actorUserId: number; teamId: number; userId: number; points: number }) => {
    const res = await api.put('/team-management/points', payload);
    return res.data;
  },

  getLeaderboard: async (teamId: number, actorUserId: number): Promise<LeaderboardItem[]> => {
    const res = await api.get(`/team-management/points/leaderboard/${teamId}`, { params: { actorUserId } });
    return res.data;
  },

  updateProfile: async (payload: { userId: number; actorUserId: number; name: string; phone: string }) => {
    const res = await api.put(`/team-management/users/${payload.userId}/profile`, payload);
    return res.data;
  },

  getNotifications: async (userId: number): Promise<TeamNotification[]> => {
    const res = await api.get(`/team-management/notifications/user/${userId}`);
    return res.data;
  },

  markNotificationRead: async (id: number, actorUserId: number) => {
    const res = await api.put(`/team-management/notifications/${id}/read`, null, { params: { actorUserId } });
    return res.data;
  },

  createJoinRequest: async (payload: {
    name: string;
    phone: string;
    sportType: string;
    teamId: number;
    message?: string;
  }): Promise<JoinRequest> => {
    const res = await api.post('/join-requests', payload);
    return res.data;
  },

  getTeamJoinRequests: async (teamId: number, actorUserId: number): Promise<JoinRequest[]> => {
    const res = await api.get(`/join-requests/team/${teamId}`, { params: { actorUserId } });
    return res.data;
  },

  getMyJoinRequests: async (phone: string): Promise<JoinRequest[]> => {
    const res = await api.get('/join-requests/my', { params: { phone } });
    return res.data;
  },

  approveJoinRequest: async (id: number, actorUserId: number) => {
    const res = await api.put(`/join-requests/${id}/approve`, { actorUserId });
    return res.data;
  },

  rejectJoinRequest: async (id: number, actorUserId: number) => {
    const res = await api.put(`/join-requests/${id}/reject`, { actorUserId });
    return res.data;
  },
};
