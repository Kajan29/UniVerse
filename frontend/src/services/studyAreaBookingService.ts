import api from './api';
import { isAxiosError } from 'axios';

export type ChairStatus = 'available' | 'booked' | 'in-use';

export interface StudyAreaFurnitureItem {
  id: string;
  type: string;
  length: number;
  width: number;
  x: number;
  y: number;
  rotation: number;
  tableNumber: number;
  hasPlug: boolean;
  label: string;
}

export interface StudyAreaChair {
  chairId: string;
  label: string;
  tableNumber: number;
  x: number;
  y: number;
  rotation: number;
}

export interface StudyAreaRoom {
  id: number;
  name: string;
  width: number;
  height: number;
  shape: string;
  color: string;
  entranceSide: string;
  availableFromMinutes: number;
  availableToMinutes: number;
  tableCount: number;
  chairCount: number;
  furniture: StudyAreaFurnitureItem[];
  chairs: StudyAreaChair[];
}

const normalizeWindow = (fromRaw: number | undefined, toRaw: number | undefined): { from: number; to: number } => {
  const fromCandidate = Number.isFinite(fromRaw as number) ? Number(fromRaw) : 540;
  const toCandidate = Number.isFinite(toRaw as number) ? Number(toRaw) : 1020;

  const from = Math.max(0, Math.min(1439, Math.floor(fromCandidate)));
  const to = Math.max(1, Math.min(1440, Math.floor(toCandidate)));

  if (to <= from) {
    return { from: 540, to: 1020 };
  }

  return { from, to };
};

const normalizeRoom = (room: StudyAreaRoom): StudyAreaRoom => {
  const normalizedWindow = normalizeWindow(room.availableFromMinutes, room.availableToMinutes);
  return {
    ...room,
    availableFromMinutes: normalizedWindow.from,
    availableToMinutes: normalizedWindow.to,
    furniture: room.furniture ?? [],
    chairs: room.chairs ?? [],
  };
};

export interface StudyAreaChairAvailability extends StudyAreaChair {
  bookingId?: number;
  status: ChairStatus;
  statusText: string;
  bookedFromUtc?: string;
  bookedToUtc?: string;
  bookedByName?: string;
}

export type StudySeatReportReason = 'user-not-present' | 'user-disruptive' | 'other-booking-issue';

export interface StudySeatBookingReport {
  id: number;
  bookingId: number;
  reportedByUserId: number;
  reportedByName: string;
  reportedUserId: number;
  reportedUserName: string;
  roomId: number;
  roomName: string;
  chairId: string;
  chairLabel: string;
  reason: StudySeatReportReason;
  details?: string;
  status: string;
  adminAction?: string;
  adminNotes?: string;
  reviewedByAdminId?: number;
  reviewedAtUtc?: string;
  createdAtUtc: string;
}

export interface StudyAreaAvailabilityResponse {
  roomId: number;
  slotStartUtc: string;
  slotEndUtc: string;
  chairs: StudyAreaChairAvailability[];
}

export interface StudySeatBooking {
  id: number;
  roomId: number;
  roomName: string;
  chairId: string;
  chairLabel: string;
  bookedByUserId: number;
  bookedByName: string;
  startTimeUtc: string;
  endTimeUtc: string;
  status: string;
  createdAtUtc: string;
}

export interface StudyAreaAdminBookingSummary {
  totalBookings: number;
  upcomingBookings: number;
  activeNowBookings: number;
  cancelledBookings: number;
  pendingReportsCount: number;
}

export type StudySeatBookingReportStatus = 'pending' | 'reviewed';
export type StudySeatBookingReviewAction = 'dismissed' | 'user-restricted';

export interface RestrictedStudyAreaUser {
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  restrictionReason?: string;
  restrictedUntilUtc?: string;
  restrictionUpdatedAtUtc?: string;
}

export interface ReviewStudySeatBookingReportPayload {
  action: StudySeatBookingReviewAction;
  adminNotes?: string;
  restrictHours?: number;
}

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<{ message?: string }>(error)) {
    const apiMessage = error.response?.data?.message;
    if (apiMessage) {
      return apiMessage;
    }

    if (error.response?.status === 500) {
      return 'Cannot reach the study area API. Make sure the backend is running on http://localhost:5001.';
    }

    return error.message ?? fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

export const studyAreaBookingService = {
  async getRooms(): Promise<StudyAreaRoom[]> {
    try {
      const response = await api.get<StudyAreaRoom[]>('/study-area/rooms');
      return (response.data ?? []).map(normalizeRoom);
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load study rooms.'));
    }
  },

  async getAvailability(roomId: number, slotStartUtc: string, slotEndUtc: string): Promise<StudyAreaAvailabilityResponse> {
    try {
      const response = await api.get<StudyAreaAvailabilityResponse>(`/study-area/rooms/${roomId}/availability`, {
        params: {
          slotStartUtc,
          slotEndUtc,
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load chair availability.'));
    }
  },

  async createBooking(payload: { roomId: number; chairId: string; startTimeUtc: string; endTimeUtc: string }): Promise<StudySeatBooking> {
    try {
      const response = await api.post<StudySeatBooking>('/study-area/bookings', payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to create booking.'));
    }
  },

  async getMyBookings(): Promise<StudySeatBooking[]> {
    try {
      const response = await api.get<StudySeatBooking[]>('/study-area/my-bookings');
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load your bookings.'));
    }
  },

  async cancelMyBooking(bookingId: number): Promise<StudySeatBooking> {
    try {
      const response = await api.delete<StudySeatBooking>(`/study-area/bookings/${bookingId}`);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to cancel booking.'));
    }
  },

  async reportBooking(bookingId: number, payload: { reason: StudySeatReportReason; details?: string }): Promise<StudySeatBookingReport> {
    try {
      const response = await api.post<StudySeatBookingReport>(`/study-area/bookings/${bookingId}/reports`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to submit booking report.'));
    }
  },

  async getAdminSummary(): Promise<StudyAreaAdminBookingSummary> {
    try {
      const response = await api.get<StudyAreaAdminBookingSummary>('/admin/study-area-bookings/summary');
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load booking summary.'));
    }
  },

  async getAdminBookings(): Promise<StudySeatBooking[]> {
    try {
      const response = await api.get<StudySeatBooking[]>('/admin/study-area-bookings');
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load bookings.'));
    }
  },

  async updateBookingStatus(bookingId: number, status: 'confirmed' | 'cancelled'): Promise<StudySeatBooking> {
    try {
      const response = await api.patch<StudySeatBooking>(`/admin/study-area-bookings/${bookingId}/status`, { status });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to update booking status.'));
    }
  },

  async getAdminReports(status?: StudySeatBookingReportStatus): Promise<StudySeatBookingReport[]> {
    try {
      const response = await api.get<StudySeatBookingReport[]>('/admin/study-area-bookings/reports', {
        params: status ? { status } : undefined,
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load booking reports.'));
    }
  },

  async reviewAdminReport(reportId: number, payload: ReviewStudySeatBookingReportPayload): Promise<StudySeatBookingReport> {
    try {
      const response = await api.patch<StudySeatBookingReport>(`/admin/study-area-bookings/reports/${reportId}/review`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to review report.'));
    }
  },

  async getRestrictedUsers(): Promise<RestrictedStudyAreaUser[]> {
    try {
      const response = await api.get<RestrictedStudyAreaUser[]>('/admin/study-area-bookings/restricted-users');
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to load restricted users.'));
    }
  },

  async unrestrictUser(userId: number, adminNotes?: string): Promise<void> {
    try {
      await api.patch(`/admin/study-area-bookings/restricted-users/${userId}/unrestrict`, { adminNotes });
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Failed to unrestrict user.'));
    }
  },
};

export default studyAreaBookingService;
