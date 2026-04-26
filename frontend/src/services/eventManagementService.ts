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
  UpdateEventFunctionPayload,
  PublicEvent,
  HomePageRequestHighlight,
  EventRegistration,
  EventRegistrationRequest,
  EventRegistrationResponse,
  EventRegistrationStatusResponse,
  EventReviewPayload,
  EventActivity,
  CreateEventActivityPayload,
  UpdateEventActivityPayload,
  ActivityParticipant,
  ActivityParticipationStatusResponse,
  MyJoinRequestStatus,
  PublicVolunteerOpportunity,
  EventVolunteerService,
  EventVolunteerServiceDetail,
  CreateEventVolunteerServicePayload,
  ApplyForEventVolunteerServicePayload,
  ReviewEventVolunteerServiceApplicationPayload,
} from '../types/eventManagement';

const BASE_URL = '/event-management';

export const eventManagementService = {
  // Dashboard (Admin/Club)
  getDashboardStats: async (): Promise<EventDashboardStats> => {
    const response = await api.get(`${BASE_URL}/dashboard`);
    return response.data;
  },

  // Event Functions (Admin/Club)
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

  updateFunction: async (functionId: number, payload: UpdateEventFunctionPayload): Promise<EventFunctionDetail> => {
    const response = await api.put(`${BASE_URL}/functions/${functionId}`, payload);
    return response.data;
  },

  deleteFunction: async (functionId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/functions/${functionId}`);
    return response.data;
  },

  uploadEventImage: async (functionId: number, file: File): Promise<EventFunctionDetail> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`${BASE_URL}/functions/${functionId}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  deleteEventImage: async (functionId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/functions/${functionId}/image`);
    return response.data;
  },

  // Event Registrations (Admin/Club)
  getEventRegistrations: async (functionId: number): Promise<EventRegistration[]> => {
    const response = await api.get(`${BASE_URL}/functions/${functionId}/registrations`);
    return response.data;
  },

  getRegistrationRequests: async (): Promise<EventRegistrationRequest[]> => {
    const response = await api.get(`${BASE_URL}/registration-requests`);
    return response.data;
  },

  reviewRegistrationRequest: async (registrationId: number, payload: EventReviewPayload): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/registrations/${registrationId}/review`, payload);
    return response.data;
  },

  markAttendance: async (registrationId: number, attended: boolean): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/registrations/${registrationId}/attendance`, { attended });
    return response.data;
  },

  // Public Events (No Auth Required)
  getPublicEvents: async (category?: string, search?: string): Promise<PublicEvent[]> => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.append('category', category);
    if (search) params.append('search', search);
    const response = await api.get(`${BASE_URL}/public/events?${params.toString()}`);
    return response.data;
  },

  getPublicEventById: async (eventId: number): Promise<PublicEvent> => {
    const response = await api.get(`${BASE_URL}/public/events/${eventId}`);
    return response.data;
  },

  getPublicEventActivities: async (eventId: number): Promise<EventActivity[]> => {
    const response = await api.get(`${BASE_URL}/public/events/${eventId}/activities`);
    return response.data;
  },

  getFeaturedEvents: async (): Promise<PublicEvent[]> => {
    const response = await api.get(`${BASE_URL}/public/featured`);
    return response.data;
  },

  getHomePageEvents: async (): Promise<PublicEvent[]> => {
    const response = await api.get(`${BASE_URL}/public/homepage`);
    return response.data;
  },

  getHomePageRequests: async (): Promise<HomePageRequestHighlight[]> => {
    const response = await api.get(`${BASE_URL}/public/homepage-requests`);
    return response.data;
  },

  getPastEvents: async (count: number = 10): Promise<PublicEvent[]> => {
    const response = await api.get(`${BASE_URL}/public/past?count=${count}`);
    return response.data;
  },

  getCategories: async (): Promise<string[]> => {
    const response = await api.get(`${BASE_URL}/public/categories`);
    return response.data.categories;
  },

  // User Registration (Auth Required)
  registerForEvent: async (eventId: number, notes?: string): Promise<EventRegistrationResponse> => {
    const response = await api.post(`${BASE_URL}/events/${eventId}/register`, { notes });
    return response.data;
  },

  cancelRegistration: async (eventId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/events/${eventId}/register`);
    return response.data;
  },

  checkRegistrationStatus: async (eventId: number): Promise<EventRegistrationStatusResponse> => {
    const response = await api.get(`${BASE_URL}/events/${eventId}/registration-status`);
    return response.data;
  },

  getPublicVolunteerOpportunities: async (eventId: number): Promise<PublicVolunteerOpportunity[]> => {
    const response = await api.get(`${BASE_URL}/public/events/${eventId}/volunteer-opportunities`);
    return response.data;
  },

  // Members Management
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

  // Activity Management
  getActivities: async (functionId: number): Promise<EventActivity[]> => {
    const response = await api.get(`${BASE_URL}/functions/${functionId}/activities`);
    return response.data;
  },

  getActivityById: async (activityId: number): Promise<EventActivity> => {
    const response = await api.get(`${BASE_URL}/activities/${activityId}`);
    return response.data;
  },

  createActivity: async (functionId: number, payload: CreateEventActivityPayload): Promise<EventActivity> => {
    const response = await api.post(`${BASE_URL}/functions/${functionId}/activities`, payload);
    return response.data;
  },

  updateActivity: async (activityId: number, payload: UpdateEventActivityPayload): Promise<EventActivity> => {
    const response = await api.put(`${BASE_URL}/activities/${activityId}`, payload);
    return response.data;
  },

  deleteActivity: async (activityId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/activities/${activityId}`);
    return response.data;
  },

  // Activity Participation (for students)
  joinActivity: async (activityId: number, notes?: string): Promise<ActivityParticipant> => {
    const response = await api.post(`${BASE_URL}/activities/${activityId}/join`, { notes });
    return response.data;
  },

  leaveActivity: async (activityId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/activities/${activityId}/leave`);
    return response.data;
  },

  getActivityParticipants: async (activityId: number): Promise<ActivityParticipant[]> => {
    const response = await api.get(`${BASE_URL}/activities/${activityId}/participants`);
    return response.data;
  },

  checkActivityParticipation: async (activityId: number): Promise<ActivityParticipationStatusResponse> => {
    const response = await api.get(`${BASE_URL}/activities/${activityId}/participation-status`);
    return response.data;
  },

  reviewActivityParticipation: async (
    activityId: number,
    participantId: number,
    payload: EventReviewPayload
  ): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/activities/${activityId}/participants/${participantId}/review`, payload);
    return response.data;
  },

  // Volunteer Management
  getAllVolunteers: async (): Promise<any[]> => {
    const response = await api.get(`${BASE_URL}/volunteers`);
    return response.data;
  },

  addVolunteerOpportunity: async (
    activityId: number,
    payload: { roleName: string; notes: string; neededCount: number }
  ): Promise<any> => {
    const response = await api.post(`${BASE_URL}/activities/${activityId}/volunteer-opportunities`, payload);
    return response.data;
  },

  deleteVolunteerOpportunity: async (opportunityId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/volunteer-opportunities/${opportunityId}`);
    return response.data;
  },

  applyForVolunteer: async (opportunityId: number, notes?: string): Promise<any> => {
    const response = await api.post(`${BASE_URL}/volunteer-opportunities/${opportunityId}/apply`, { notes });
    return response.data;
  },

  reviewVolunteerApplication: async (applicationId: number, payload: EventReviewPayload): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/volunteer-applications/${applicationId}/review`, payload);
    return response.data;
  },

  // Event-level Volunteer Services
  getEventVolunteerServices: async (eventId: number): Promise<EventVolunteerServiceDetail[]> => {
    const response = await api.get(`${BASE_URL}/events/${eventId}/volunteer-services`);
    return response.data;
  },

  createEventVolunteerService: async (
    eventId: number,
    payload: CreateEventVolunteerServicePayload
  ): Promise<EventVolunteerServiceDetail> => {
    const response = await api.post(`${BASE_URL}/events/${eventId}/volunteer-services`, payload);
    return response.data;
  },

  deleteEventVolunteerService: async (serviceId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/volunteer-services/${serviceId}`);
    return response.data;
  },

  applyForEventVolunteerService: async (
    serviceId: number,
    payload: ApplyForEventVolunteerServicePayload
  ): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/volunteer-services/${serviceId}/apply`, payload);
    return response.data;
  },

  reviewEventVolunteerServiceApplication: async (
    applicationId: number,
    payload: ReviewEventVolunteerServiceApplicationPayload
  ): Promise<{ message: string }> => {
    const response = await api.post(`${BASE_URL}/volunteer-service-applications/${applicationId}/review`, payload);
    return response.data;
  },

  // Self Join Request (Student-facing)
  selfJoinRequest: async (reason: string): Promise<EventMemberRequest> => {
    const response = await api.post(`${BASE_URL}/self-join-request`, { reason });
    return response.data;
  },

  getMyJoinRequestStatus: async (): Promise<MyJoinRequestStatus> => {
    const response = await api.get(`${BASE_URL}/my-join-request`);
    return response.data;
  },
};

export default eventManagementService;
