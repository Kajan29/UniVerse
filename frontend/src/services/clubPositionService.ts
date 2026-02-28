import api from './api';
import type {
  ClubType,
  PositionType,
  ClubSummary,
  UserClubInfo,
  PositionValidationResult,
  AvailablePositions,
  AssignPositionDto,
  ClubMembershipDto,
  PositionHolder,
  HighPositionHolder,
} from '../types/clubManagement';

const BASE_URL = '/admin/clubs';

export const clubPositionService = {
  // Get all available clubs
  getClubs: async (): Promise<ClubType[]> => {
    const response = await api.get(BASE_URL);
    return response.data;
  },

  // Get all available positions
  getPositions: async (): Promise<PositionType[]> => {
    const response = await api.get(`${BASE_URL}/positions`);
    return response.data;
  },

  // Get all club summaries with position holders
  getAllClubSummaries: async (): Promise<ClubSummary[]> => {
    const response = await api.get(`${BASE_URL}/summary`);
    return response.data;
  },

  // Get summary for a specific club
  getClubSummary: async (clubType: string): Promise<ClubSummary> => {
    const response = await api.get(`${BASE_URL}/summary/${clubType}`);
    return response.data;
  },

  // Get all members of a club
  getClubMembers: async (clubType: string): Promise<PositionHolder[]> => {
    const response = await api.get(`${BASE_URL}/${clubType}/members`);
    return response.data;
  },

  // Get all high position holders across clubs
  getAllHighPositionHolders: async (): Promise<HighPositionHolder[]> => {
    const response = await api.get(`${BASE_URL}/high-position-holders`);
    return response.data;
  },

  // Get available positions for a club (with current holders)
  getAvailablePositions: async (clubType: string): Promise<AvailablePositions> => {
    const response = await api.get(`${BASE_URL}/${clubType}/available-positions`);
    return response.data;
  },

  // Search users for club assignment
  searchUsers: async (query: string): Promise<UserClubInfo[]> => {
    const response = await api.get(`${BASE_URL}/users/search`, { params: { q: query } });
    return response.data;
  },

  // Get user club info
  getUserClubInfo: async (userId: number): Promise<UserClubInfo> => {
    const response = await api.get(`${BASE_URL}/users/${userId}`);
    return response.data;
  },

  // Validate position assignment before applying
  validateAssignment: async (dto: AssignPositionDto): Promise<PositionValidationResult> => {
    const response = await api.post(`${BASE_URL}/validate-assignment`, dto);
    return response.data;
  },

  // Assign a user to a club position
  assignPosition: async (dto: AssignPositionDto): Promise<{ message: string; membership: ClubMembershipDto }> => {
    const response = await api.post(`${BASE_URL}/assign`, dto);
    return response.data;
  },

  // Update a membership position
  updatePosition: async (membershipId: number, position: string, replaceExisting = false): Promise<{ message: string; membership: ClubMembershipDto }> => {
    const response = await api.put(`${BASE_URL}/memberships/${membershipId}/position`, { position, replaceExisting });
    return response.data;
  },

  // Remove a membership
  removeMembership: async (membershipId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/memberships/${membershipId}`);
    return response.data;
  },

  // Fix duplicate high positions in sample data
  fixDuplicateHighPositions: async (): Promise<{
    totalFixed: number;
    clubDuplicatesFixed: number;
    crossClubDuplicatesFixed: number;
    details: { description: string; action: string }[];
  }> => {
    const response = await api.post(`${BASE_URL}/fix-duplicates`);
    return response.data;
  },
};

export default clubPositionService;
