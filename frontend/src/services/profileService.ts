import type { AxiosProgressEvent } from 'axios';
import api from './api';

export interface UserProfile {
  id: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  department?: string;
  studentId?: string;
  bio?: string;
  profileImageUrl?: string;
  role: string;
  userType: string;
  createdAt: string;
  lastLoginAt?: string;
  clubMemberships: ClubMembershipDetail[];
}

export interface ClubMembershipDetail {
  clubId: number;
  clubName: string;
  clubType: string;
  position: string;
  positionDisplayName: string;
  isLeadership: boolean;
  joinedAt: string;
}

export interface UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  department?: string;
  bio?: string;
}

export interface ProfileDashboardSummary {
  totalClubMemberships: number;
  totalAchievements: number;
  totalParticipations: number;
  totalBookings: number;
  openTickets: number;
  recentActivities: RecentActivity[];
}

export interface RecentActivity {
  type: string;
  description: string;
  timestamp: string;
  icon?: string;
}

export interface BookingHistory {
  id: number;
  bookingType: string;
  facilityName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: string;
  seatNumber?: string;
  notes?: string;
}

const normalizeBookingHistory = (item: any): BookingHistory => ({
  id: Number(item?.id ?? item?.Id ?? 0),
  bookingType: String(item?.bookingType ?? item?.BookingType ?? ''),
  facilityName: String(item?.facilityName ?? item?.FacilityName ?? ''),
  bookingDate: String(item?.bookingDate ?? item?.BookingDate ?? ''),
  startTime: String(item?.startTime ?? item?.StartTime ?? ''),
  endTime: String(item?.endTime ?? item?.EndTime ?? ''),
  status: String(item?.status ?? item?.Status ?? 'Pending'),
  seatNumber: item?.seatNumber ?? item?.SeatNumber ?? undefined,
  notes: item?.notes ?? item?.Notes ?? undefined,
});

export interface UserAchievement {
  id: number;
  title: string;
  description?: string;
  type: string;
  clubName?: string;
  achievedAt: string;
  badgeIcon?: string;
}

export interface UserParticipation {
  id: number;
  eventName: string;
  eventType: string;
  clubName?: string;
  role: string;
  eventDate: string;
  status: string;
}

export const profileService = {
  getProfile: async (): Promise<UserProfile> => {
    const response = await api.get('/profile');
    return response.data;
  },

  updateProfile: async (data: UpdateProfileDto): Promise<{ message: string; data: UserProfile }> => {
    const response = await api.put('/profile', data);
    return response.data;
  },

  uploadProfileImage: async (
    file: File,
    onProgress?: (percentage: number) => void
  ): Promise<{ imageUrl: string; message: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/profile/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (!onProgress || !progressEvent.total) return;
        const percentage = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(Math.min(percentage, 100));
      },
    });
    return response.data;
  },

  deleteProfileImage: async (): Promise<{ message: string }> => {
    const response = await api.delete('/profile/image');
    return response.data;
  },

  getDashboardSummary: async (): Promise<ProfileDashboardSummary> => {
    const response = await api.get('/profile/dashboard');
    return response.data;
  },

  getBookingHistory: async (type?: string): Promise<BookingHistory[]> => {
    const params = type ? { type } : {};
    const response = await api.get('/profile/bookings', { params });
    const payload = response.data;
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
      ? payload.data
      : [];

    return rows.map(normalizeBookingHistory);
  },

  getAchievements: async (): Promise<UserAchievement[]> => {
    const response = await api.get('/profile/achievements');
    return response.data;
  },

  getParticipations: async (): Promise<UserParticipation[]> => {
    const response = await api.get('/profile/participations');
    return response.data;
  },
};

export default profileService;
