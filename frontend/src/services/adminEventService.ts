import api from './api';

export interface AdminEventSummary {
  totalEvents: number;
  publicEvents: number;
  restrictedEvents: number;
  featuredEvents: number;
  homePageEvents: number;
  upcomingEvents: number;
  openRegistration: number;
  totalRegistrations: number;
}

export interface AdminEventListItem {
  id: number;
  name: string;
  description: string;
  eventDate: string;
  endDate?: string;
  venue: string;
  status: string;
  category: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  maxAttendees: number;
  currentAttendees: number;
  registrationRequired: boolean;
  registrationDeadline?: string;
  isFeatured: boolean;
  isPublic: boolean;
  showOnHomePage: boolean;
  createdAt: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface AdminEventRegistration {
  id: number;
  userId: number;
  userName: string;
  userEmail?: string;
  registeredAt: string;
  status: string;
  attendedAt?: string;
}

export interface AdminEventDetail extends AdminEventListItem {
  activitiesCount: number;
  registrations: AdminEventRegistration[];
}

export interface AdminEventFilters {
  status?: string;
  category?: string;
  isPublic?: boolean;
  search?: string;
}

// Activity Types
export interface AdminActivityListItem {
  id: number;
  eventFunctionId: number;
  eventName: string;
  eventDate?: string;
  name: string;
  category: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  activityType: string;
  maxParticipants: number;
  currentParticipants: number;
  volunteerRolesCount: number;
  totalVolunteersNeeded: number;
  totalVolunteersConfirmed: number;
}

export interface AdminActivityParticipant {
  id: number;
  userId: number;
  userName: string;
  userEmail?: string;
  studentId?: string;
  joinedAt: string;
  status: string;
  notes?: string;
}

export interface AdminActivityVolunteerRole {
  id: number;
  roleName: string;
  notes: string;
  neededCount: number;
  confirmedCount: number;
  status: string;
}

export interface AdminActivityDetail {
  id: number;
  eventFunctionId: number;
  eventName?: string;
  name: string;
  category: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  activityType: string;
  maxParticipants: number;
  currentParticipants: number;
  participants: AdminActivityParticipant[];
  volunteerOpportunities: AdminActivityVolunteerRole[];
}

// Volunteer Types
export interface AdminVolunteerOpportunity {
  id: number;
  eventActivityId: number;
  activityName: string;
  eventId: number;
  eventName: string;
  eventDate?: string;
  roleName: string;
  notes: string;
  neededCount: number;
  confirmedCount: number;
  status: string;
  createdAt: string;
  availableSlots: number;
}

export interface AdminVolunteerSummary {
  totalOpportunities: number;
  openOpportunities: number;
  totalNeeded: number;
  totalConfirmed: number;
  fillRate: number;
}

const BASE_URL = '/admin/events';

export const adminEventService = {
  // Events
  getSummary: async (): Promise<AdminEventSummary> => {
    const response = await api.get(`${BASE_URL}/summary`);
    return response.data;
  },

  getEvents: async (filters?: AdminEventFilters): Promise<AdminEventListItem[]> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.isPublic !== undefined) params.append('isPublic', String(filters.isPublic));
    if (filters?.search) params.append('search', filters.search);

    const response = await api.get(`${BASE_URL}?${params.toString()}`);
    return response.data;
  },

  getEventById: async (id: number): Promise<AdminEventDetail> => {
    const response = await api.get(`${BASE_URL}/${id}`);
    return response.data;
  },

  toggleVisibility: async (id: number, isPublic: boolean): Promise<{ message: string; id: number; isPublic: boolean }> => {
    const response = await api.patch(`${BASE_URL}/${id}/visibility`, { isPublic });
    return response.data;
  },

  toggleFeatured: async (id: number, isFeatured: boolean): Promise<{ message: string; id: number; isFeatured: boolean }> => {
    const response = await api.patch(`${BASE_URL}/${id}/featured`, { isFeatured });
    return response.data;
  },

  toggleHomePage: async (id: number, showOnHomePage: boolean): Promise<{ message: string; id: number; showOnHomePage: boolean }> => {
    const response = await api.patch(`${BASE_URL}/${id}/homepage`, { showOnHomePage });
    return response.data;
  },

  updateStatus: async (id: number, status: string): Promise<{ message: string; id: number; status: string }> => {
    const response = await api.patch(`${BASE_URL}/${id}/status`, { status });
    return response.data;
  },

  deleteEvent: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/${id}`);
    return response.data;
  },

  getStatuses: async (): Promise<string[]> => {
    const response = await api.get(`${BASE_URL}/statuses`);
    return response.data;
  },

  getCategories: async (): Promise<string[]> => {
    const response = await api.get(`${BASE_URL}/categories`);
    return response.data;
  },

  // Activities
  getActivities: async (eventId?: number, status?: string): Promise<AdminActivityListItem[]> => {
    const params = new URLSearchParams();
    if (eventId) params.append('eventId', String(eventId));
    if (status) params.append('status', status);

    const response = await api.get(`${BASE_URL}/activities?${params.toString()}`);
    return response.data;
  },

  getActivityById: async (id: number): Promise<AdminActivityDetail> => {
    const response = await api.get(`${BASE_URL}/activities/${id}`);
    return response.data;
  },

  updateActivityStatus: async (id: number, status: string): Promise<{ message: string }> => {
    const response = await api.patch(`${BASE_URL}/activities/${id}/status`, { status });
    return response.data;
  },

  deleteActivity: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/activities/${id}`);
    return response.data;
  },

  // Volunteers
  getVolunteerSummary: async (): Promise<AdminVolunteerSummary> => {
    const response = await api.get(`${BASE_URL}/volunteers/summary`);
    return response.data;
  },

  getVolunteerOpportunities: async (status?: string): Promise<AdminVolunteerOpportunity[]> => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);

    const response = await api.get(`${BASE_URL}/volunteers?${params.toString()}`);
    return response.data;
  },

  updateVolunteerStatus: async (id: number, status: string): Promise<{ message: string }> => {
    const response = await api.patch(`${BASE_URL}/volunteers/${id}/status`, { status });
    return response.data;
  },

  updateVolunteer: async (id: number, data: { neededCount?: number; confirmedCount?: number; status?: string }): Promise<{ message: string }> => {
    const response = await api.patch(`${BASE_URL}/volunteers/${id}`, data);
    return response.data;
  },

  deleteVolunteer: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`${BASE_URL}/volunteers/${id}`);
    return response.data;
  },
};

export default adminEventService;
