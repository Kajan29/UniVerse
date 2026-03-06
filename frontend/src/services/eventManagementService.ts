import api from './api';
import type {
  EventDashboardStats,
  EventFunctionListItem,
  EventFunctionDetail,
  EventClubMember,
  EventMemberRequest,
  EventUserSearchItem,
  EventMemberSummary,
  CreateEventFunctionPayload,
  CreateEventMemberRequestPayload,
} from '../types/eventManagement';

const BASE_URL = '/event-management';

export const eventManagementService = {
  getDashboardStats: async (): Promise<EventDashboardStats> => {
    const response = await api.get(`${BASE_URL}/dashboard`);
    return response.data;
  },

  getFunctions: async (): Promise<EventFunctionListItem[]> => {
    const response = await api.get(`${BASE_URL}/functions`);
    return response.data;
  },

  getFunctionById: async (functionId: number): Promise<EventFunctionDetail> => {
    const response = await api.get(`${BASE_URL}/functions/${functionId}`);
    return response.data;
  },

  createFunction: async (payload: CreateEventFunctionPayload): Promise<EventFunctionDetail> => {
    const response = await api.post(`${BASE_URL}/functions`, payload);
    return response.data;
  },

  getMembers: async (): Promise<EventClubMember[]> => {
    const response = await api.get(`${BASE_URL}/members`);
    return response.data;
  },

  searchUsers: async (query: string): Promise<EventUserSearchItem[]> => {
    const response = await api.get(`${BASE_URL}/users/search`, { params: { q: query } });
    return response.data;
  },

  getPendingMemberRequests: async (): Promise<EventMemberRequest[]> => {
    const response = await api.get(`${BASE_URL}/member-requests`);
    return response.data;
  },

  createMemberRequest: async (payload: CreateEventMemberRequestPayload): Promise<EventMemberRequest> => {
    const response = await api.post(`${BASE_URL}/member-requests`, payload);
    return response.data;
  },

  reviewMemberRequest: async (requestId: number, approve: boolean): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/member-requests/${requestId}/review`, { approve });
    return response.data;
  },

  getMemberSummary: async (): Promise<EventMemberSummary> => {
    const response = await api.get(`${BASE_URL}/members/summary`);
    return response.data;
  },

  updateMemberPosition: async (membershipId: number, position: string): Promise<{ message: string; membership: EventClubMember }> => {
    const response = await api.put(`${BASE_URL}/members/${membershipId}/position`, { position });
    return response.data;
  },

  removeMember: async (membershipId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/members/${membershipId}`);
    return response.data;
  },
};

export default eventManagementService;
