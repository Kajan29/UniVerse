import api from './api';

export interface DashboardSummary {
  totalBookings: number;
  pendingApprovals: number;
  activeMembers: number;
  totalRevenue: number;
}

export interface CouncilTask {
  id: number;
  title: string;
  description?: string;
  assignedTo: number;
  assignedToName: string;
  deadline: string;
  status: 'Pending' | 'In Progress' | 'Completed';
}

export interface CreateCouncilTaskRequest {
  title: string;
  description?: string;
  assignedTo: number;
  deadline: string;
}

export interface AttendanceItem {
  id: number;
  userId: number;
  userName: string;
  date: string;
  status: 'ON_TIME' | 'LATE' | 'ABSENT';
  pointsImpact: number;
}

export interface LeaderboardItem {
  userId: number;
  name: string;
  role: string;
  points: number;
}

export interface PointsLogItem {
  id: number;
  userId: number;
  userName: string;
  points: number;
  reason: string;
  createdBy: number;
  createdAt: string;
}

export interface UserPointsResponse {
  userId: number;
  userName: string;
  totalPoints: number;
  logs: PointsLogItem[];
}

export interface CouncilBookingItem {
  id: number;
  date: string;
  sport: string;
  requester: string;
  venue: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Confirmed' | 'Cancelled';
  bookedHours: number;
  amount: number;
  description: string;
}

export interface ActivityLogItem {
  id: number;
  userId?: number;
  action: string;
  description: string;
  timestamp: string;
}

export interface BookingTrendPoint {
  month: string;
  futsal: number;
  badminton: number;
  basketball: number;
}

export interface CouncilReportsResponse {
  bookingTrends: BookingTrendPoint[];
}

export interface CouncilTeamItem {
  id: number;
  team: string;
  captain: string;
  players: number;
  teamPoints: number;
}

export interface CouncilEventItem {
  id: number;
  name: string;
  date: string;
  location: string;
  participants: number;
}

export interface CouncilUserItem {
  id: number;
  name: string;
  email: string;
  role: string;
}

export const sportsCouncilService = {
  async getUsers(): Promise<CouncilUserItem[]> {
    const response = await api.get('/users');
    return response.data;
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const response = await api.get('/dashboard-summary');
    return response.data;
  },

  async getTasks(): Promise<CouncilTask[]> {
    const response = await api.get('/tasks');
    return response.data;
  },

  async createTask(payload: CreateCouncilTaskRequest): Promise<CouncilTask> {
    const response = await api.post('/tasks', payload);
    return response.data;
  },

  async updateTaskStatus(taskId: number, status: CouncilTask['status']): Promise<CouncilTask> {
    const response = await api.put(`/tasks/${taskId}/status`, { status });
    return response.data;
  },

  async getPointsByUser(userId: number): Promise<UserPointsResponse> {
    const response = await api.get(`/points/${userId}`);
    return response.data;
  },

  async getLeaderboard(): Promise<LeaderboardItem[]> {
    const response = await api.get('/leaderboard');
    return response.data;
  },

  async getAttendanceByUser(userId: number): Promise<AttendanceItem[]> {
    const response = await api.get(`/attendance/${userId}`);
    return response.data;
  },

  async getBookings(): Promise<CouncilBookingItem[]> {
    const response = await api.get('/bookings');
    return response.data;
  },

  async reviewBooking(bookingId: number, approve: boolean, remarks?: string): Promise<{ message: string }> {
    const response = await api.put(`/bookings/${bookingId}/approve`, { approve, remarks });
    return response.data;
  },

  async getReports(): Promise<CouncilReportsResponse> {
    const response = await api.get('/reports');
    return response.data;
  },

  async getActivityLogs(count = 100): Promise<ActivityLogItem[]> {
    const response = await api.get('/activity-log', { params: { count } });
    return response.data;
  },

  async getTeams(): Promise<CouncilTeamItem[]> {
    const response = await api.get('/council/teams');
    return response.data;
  },

  async getEvents(): Promise<CouncilEventItem[]> {
    const response = await api.get('/council/events');
    return response.data;
  },
};

export default sportsCouncilService;
