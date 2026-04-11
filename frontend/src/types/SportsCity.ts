export interface Player {
  id: number;
  fullName: string;
  role: string;
  teamId: number;
  points: number;
  isApproved: boolean;
  approvedAt?: string;
}

export interface Team {
  id: number;
  name: string;
  sportId: number;
  isApproved: boolean;
  approvedAt?: string;
  totalPoints: number;
  players: Player[];
}

export interface Facility {
  id: number;
  name: string;
  sportType: string;
  location: string;
  description?: string;
  imageUrl?: string;
  capacity: number;
  pricePerHour: number;
  maintenanceStartTime?: string;
  maintenanceEndTime?: string;
  openingTime?: string;
  closingTime?: string;
  minBookingDuration: number;
  maxBookingDuration: number;
  advanceBookingDaysLimit: number;
  cancellationDeadlineHours: number;
  isActive: boolean;
  rules?: string;
  amenities?: string;
  contactInfo?: string;
  maxConsecutiveBookingsPerDay: number;
  requiresApproval: boolean;
}

export interface StudentPoints {
  studentId: number;
  studentName: string;
  studentEmail: string;
  monthlyPoints: number;
  usedPoints: number;
  remainingPoints: number;
}

export interface ConnectedPlayer {
  studentId: number;
  studentName: string;
  availablePoints: number;
  playerId?: number;
  inviteStatus?: string;
  inviteExpiresAt?: string;
  respondedAt?: string;
}

export interface CreateBookingDto {
  facilityId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  connectedStudentIds: number[];
}

export interface BookingDto {
  id: number;
  facilityId: number;
  facilityName: string;
  facilityLocation?: string;
  mainStudentId: number;
  mainStudentName: string;
  studentId?: number;
  studentName?: string;
  studentEmail?: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed' | 'Cancelled';
  totalHours: number;
  pointsUsed: number;
  sportType: string;
  connectedPlayers: ConnectedPlayer[];
  rejectionReason?: string;
  inviteExpiresAt?: string;
  createdAt: string;
}

export interface TodayBooking {
  id: number;
  studentName: string;
  facilityName: string;
  timeSlot: string;
  status: string;
}
