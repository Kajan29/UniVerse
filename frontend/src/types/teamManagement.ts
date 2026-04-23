export type TeamRole = 'President' | 'Secretary' | 'Coach' | 'Captain' | 'Member' | 'NormalStudent';

export interface TeamInfo {
  id: number;
  name: string;
  sportType: string;
  captainUserId?: number;
  coachUserId?: number;
  captainName?: string;
  coachName?: string;
  memberCount?: number;
}

export interface TeamMember {
  userId: number;
  teamId?: number;
  teamName?: string;
  name: string;
  studentNumber?: string;
  phone?: string;
  role: TeamRole | string;
  points: number;
}

export interface TeamMatch {
  id: number;
  teamId: number;
  sportType: string;
  matchTitle: string;
  purpose: string;
  opponent: string;
  matchDate: string;
  notes?: string;
  status: string;
  bookingId?: number;
  createdByUserId: number;
}

export interface FacilityOption {
  id: number;
  name: string;
  sportType: string;
  location: string;
}

export interface TeamBooking {
  id: number;
  facilityId: number;
  facilityName: string;
  matchId?: number;
  matchTitle: string;
  requestedByUserId: number;
  role: TeamRole | string;
  sportType: string;
  requestedAt: string;
  approvedBy?: number;
  approvedAt?: string;
  rejectionReason?: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface BlockedSlot {
  startTime: string;
  endTime: string;
  status: string;
  blockReason: string;
}

export interface FacilityAvailability {
  facilityId: number;
  date: string;
  blockedSlots: BlockedSlot[];
}

export interface TeamAnnouncement {
  id: number;
  teamId: number;
  message: string;
  createdByUserId?: number;
  createdByName?: string;
  createdByRole?: string;
  createdAt: string;
}

export interface LeaderboardItem {
  userId: number;
  name: string;
  points: number;
  rank: number;
}

export interface JoinRequest {
  id: number;
  studentId: number;
  teamId: number;
  teamName: string;
  studentName: string;
  studentNumber: string;
  additionalInfo?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  createdAt: string;
  reviewedAt?: string;
}

export interface TeamNotification {
  id: number;
  userId: number;
  message: string;
  isRead: boolean;
  createdAt: string;
}
