// Frontend Types for Sports Booking
export interface Facility {
  id: number;
  name: string;
  sportType: string;
  location: string;
  description: string;
  maxPlayers: number;
  maxBookingHours: number;
  advanceDaysLimit: number;
  maintenanceStartTime?: string;
  maintenanceEndTime?: string;
  isActive: boolean;
  rules: string;
  pricePerHour: number;
}

export interface Booking {
  id: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  facilityId: number;
  facilityName: string;
  sportType: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  numberOfPlayers: number;
  purpose: string;
  status: 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed';
  cancellationReason?: string;
  totalAmount: number;
  createdAt: string;
  approvedAt?: string;
  approvedByAdminName?: string;
}

export interface CreateBookingRequest {
  facilityId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  numberOfPlayers: number;
  purpose: string;
}

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface CancelBookingRequest {
  reason: string;
}

export interface ApproveBookingRequest {
  approve: boolean;
  remarks?: string;
}
