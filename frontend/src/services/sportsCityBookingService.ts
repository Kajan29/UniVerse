import api from './api';

export interface StudentPointsDto {
  id?: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  sportType?: string;
  year: number;
  month: number;
  totalPoints?: number;
  monthlyPoints?: number;
  pointsUsed?: number;
  usedPoints?: number;
  remainingPoints: number;
}

export interface ConnectedPlayerDto {
  playerId: number;
  name: string;
  email: string;
  studentId: string;
  availablePoints: number;
  inviteStatus: string;
  inviteExpiresAt?: string;
  respondedAt?: string;
}

export interface PendingBookingInviteDto {
  bookingId: number;
  facilityId: number;
  facilityName: string;
  facilityLocation: string;
  sportType: string;
  invitedByStudentId: number;
  invitedByName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  inviteExpiresAt: string;
  inviteSentAt: string;
}

export interface RespondBookingInviteDto {
  bookingId: number;
  response: 'Accept' | 'Reject';
}

export interface CreateBookingDto {
  studentId: number;
  facilityId: number;
  bookingDate: string; // ISO date string
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
  pointsUsed: number;
  connectedPlayerIds: number[];
  agreeToTerms: boolean;
}

export interface BookingDto {
  id: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  facilityId: number;
  facilityName: string;
  facilityLocation: string;
  sportType: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  pointsUsed: number;
  status: string;
  rejectionReason?: string;
  inviteExpiresAt?: string;
  createdAt: string;
  connectedPlayers: ConnectedPlayerDto[];
}

export interface TodayBookingDto {
  id: number;
  studentName: string;
  facilityName: string;
  timeSlot: string;
  status: string;
}

export const sportsCityBookingService = {
  // Create a new booking
  async createBooking(data: CreateBookingDto): Promise<{ message: string; booking: BookingDto }> {
    const response = await api.post('/sportsbooking/create', data);
    return response.data;
  },

  // Get all bookings for a student
  async getStudentBookings(studentId: number): Promise<BookingDto[]> {
    const response = await api.get(`/sportsbooking/student/${studentId}`);
    return response.data;
  },

  // Get pending invites for a student
  async getPendingInvites(studentId: number): Promise<PendingBookingInviteDto[]> {
    const response = await api.get(`/sportsbooking/invites/pending/${studentId}`);
    return response.data;
  },

  // Respond to a pending invite
  async respondToInvite(data: RespondBookingInviteDto): Promise<{ message: string; booking: BookingDto }> {
    const response = await api.post('/sportsbooking/invites/respond', data);
    return response.data;
  },

  // Get today's bookings
  async getTodayBookings(): Promise<TodayBookingDto[]> {
    const response = await api.get('/sportsbooking/today');
    return response.data;
  },

  // Get a specific booking by ID
  async getBooking(bookingId: number): Promise<BookingDto> {
    const response = await api.get(`/sportsbooking/${bookingId}`);
    return response.data;
  },

  // Get booking history with optional filters
  async getBookingHistory(params?: { studentId?: number; facilityId?: number; sportType?: string }): Promise<BookingDto[]> {
    const response = await api.get('/sportsbooking/history', { params });
    return response.data;
  },

  // Search for players
  async searchPlayers(searchTerm: string, facilityId?: number): Promise<ConnectedPlayerDto[]> {
    const response = await api.get('/sportsbooking/search-players', {
      params: { searchTerm, facilityId },
    });
    return response.data;
  },

  // Get student's points for the selected facility's sport bucket
  async getStudentPoints(studentId: number, facilityId: number): Promise<StudentPointsDto> {
    const response = await api.get(`/sportsbooking/points/${studentId}/facility/${facilityId}`);
    return response.data;
  },

  // Get student's points for a specific sport and month
  async getStudentPointsByMonth(
    studentId: number,
    sportType: string,
    year: number,
    month: number
  ): Promise<StudentPointsDto> {
    const response = await api.get(`/sportsbooking/points/${studentId}/sport/${encodeURIComponent(sportType)}/${year}/${month}`);
    return response.data;
  },
};
