export interface User {
  id: number;
  email: string;
  username?: string;
  firstName: string;
  lastName: string;
  userType: 'User' | 'Admin';
  role: string; // NormalStudent, MediaClub, SportsClub, EventManagement, admin, superadmin
  isFirstLogin: boolean;
}

export interface Student extends User {
  studentId: string;
  username: string;
  departmentId: number;
  currentSemester: number;
  status: string;
}

export interface Faculty extends User {
  facultyId: string;
  departmentId: number;
  designation: string;
  specialization?: string;
}

export interface Admin extends User {
  department: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  userType: string;
  userId: number;
  email: string;
  username?: string;
  firstName: string;
  lastName: string;
  isFirstLogin: boolean;
  role: string;
}

export interface Club {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  memberCount: number;
  createdAt: string;
  members: ClubMember[];
}

export interface ClubMember {
  studentId: number;
  studentName: string;
  studentEmail: string;
  position: string;
  joinedAt: string;
}

export interface UserListItem {
  id: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  userType: string;
  role: string;
  department?: string;
  isActive: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalAdmins: number;
  normalStudentCount: number;
  mediaClubCount: number;
  sportsClubCount: number;
  eventManagementCount: number;
}

export interface BulkImportResult {
  totalRows: number;
  successCount: number;
  failedCount: number;
  errors: { row: number; email: string; reason: string }[];
}

export interface BulkImportPreview {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  rows: {
    row: number;
    email: string;
    firstName: string;
    lastName: string;
    departmentId: number;
    isValid: boolean;
    error?: string;
    isDuplicate: boolean;
  }[];
}

export interface ActivityLog {
  id: number;
  performedByUserId?: number;
  performedByUserType: string;
  action: string;
  entityType: string;
  entityId?: number;
  details?: string;
  createdAt: string;
}
