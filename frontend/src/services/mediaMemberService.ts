import api from './api';
import type {
  MediaClubMember,
  MediaMemberRequest,
  MediaUserSearchItem,
  MediaMemberSummary,
  CreateMediaMemberRequestPayload,
  MediaMembershipStatus,
} from '../types/media';

const BASE_URL = '/media';

export const mediaMemberService = {
  getMembers: async (): Promise<MediaClubMember[]> => {
    const response = await api.get(`${BASE_URL}/members`);
    return response.data;
  },

  searchUsers: async (query: string): Promise<MediaUserSearchItem[]> => {
    const response = await api.get(`${BASE_URL}/users/search`, { params: { q: query } });
    return response.data;
  },

  getPendingMemberRequests: async (): Promise<MediaMemberRequest[]> => {
    const response = await api.get(`${BASE_URL}/member-requests`);
    return response.data;
  },

  createMemberRequest: async (payload: CreateMediaMemberRequestPayload): Promise<MediaMemberRequest> => {
    const response = await api.post(`${BASE_URL}/member-requests`, payload);
    return response.data;
  },

  reviewMemberRequest: async (requestId: number, approve: boolean): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/member-requests/${requestId}/review`, { approve });
    return response.data;
  },

  getMemberSummary: async (): Promise<MediaMemberSummary> => {
    const response = await api.get(`${BASE_URL}/members/summary`);
    return response.data;
  },

  updateMemberPosition: async (membershipId: number, position: string): Promise<{ message: string; membership: MediaClubMember }> => {
    const response = await api.put(`${BASE_URL}/members/${membershipId}/position`, { position });
    return response.data;
  },

  removeMember: async (membershipId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/members/${membershipId}`);
    return response.data;
  },

  // Student self-service
  requestToJoin: async (reason: string): Promise<{ message: string; data: MediaMemberRequest }> => {
    const response = await api.post(`${BASE_URL}/join-request`, { reason });
    return response.data;
  },

  getMembershipStatus: async (): Promise<MediaMembershipStatus> => {
    const response = await api.get(`${BASE_URL}/membership-status`);
    return response.data;
  },
};
