export type CouncilRole =
  | 'President'
  | 'Vice President'
  | 'Secretary'
  | 'Treasurer'
  | 'Committee Member'
  | 'Team Captain';

export type CouncilPermission =
  | 'dashboard:view'
  | 'bookings:view'
  | 'bookings:approve'
  | 'bookings:reject'
  | 'tasks:view'
  | 'tasks:create'
  | 'tasks:assign'
  | 'points:view'
  | 'points:assign'
  | 'points:override'
  | 'points:reset'
  | 'attendance:view'
  | 'attendance:record'
  | 'teams:view'
  | 'teams:manage'
  | 'teams:feedback'
  | 'events:view'
  | 'events:manage'
  | 'payments:view'
  | 'payments:manage'
  | 'notifications:view'
  | 'notifications:manage'
  | 'reports:view'
  | 'activity:view';

export interface SummaryMetric {
  label: string;
  value: string;
  delta: string;
  tone: 'blue' | 'green' | 'amber' | 'rose';
}

export interface CouncilTask {
  id: number;
  title: string;
  assignee: string;
  deadline: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  linkedPoints: number;
}

export interface PointsLogEntry {
  id: number;
  member: string;
  reason: string;
  points: number;
  type: 'Credit' | 'Debit';
  timestamp: string;
  changedBy: string;
}

export interface AttendanceEntry {
  id: number;
  member: string;
  role: CouncilRole;
  meeting: string;
  status: 'On Time' | 'Late' | 'Absent';
  pointsImpact: number;
}

export interface ActivityLogEntry {
  id: number;
  user: string;
  action: string;
  reason: string;
  timestamp: string;
  module: string;
}

export interface TeamPerformanceEntry {
  id: number;
  team: string;
  captain: string;
  players: number;
  teamPoints: number;
  winRate: string;
}

export interface BookingApprovalEntry {
  id: number;
  date: string;
  sport: string;
  requester: string;
  venue: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface EventEntry {
  id: number;
  title: string;
  date: string;
  participants: number;
  status: 'Planning' | 'Registration Open' | 'Scheduled';
}

export interface PaymentEntry {
  id: number;
  member: string;
  amount: string;
  description: string;
  status: 'Paid' | 'Pending';
}

export interface NotificationItem {
  id: number;
  type: 'Task' | 'Booking' | 'Event';
  message: string;
  target: string;
  sentAt: string;
}
