export interface ClubMembershipInfo {
  clubType: string;
  clubDisplayName: string;
  position: string;
  positionDisplayName: string;
  isLeadership: boolean;
}

export interface User {
  id: number;
  email: string;
  username?: string;
  firstName: string;
  lastName: string;
  userType: 'User' | 'Admin';
  role: string; // NormalStudent, ClubMember, admin, superadmin
  isFirstLogin: boolean;
  phoneNumber?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  department?: string;
  studentId?: string;
  bio?: string;
  profileImageUrl?: string;
  createdAt?: string;
  lastLoginAt?: string;
  clubMemberships?: ClubMembershipInfo[];
  teamId?: number;
  teamRole?: 'President' | 'Secretary' | 'Coach' | 'Captain' | 'Member' | 'NormalStudent';
  teamName?: string;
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
  phoneNumber?: string;
  profileImageUrl?: string;
  isFirstLogin: boolean;
  role: string;
  clubMemberships?: ClubMembershipInfo[];
  teamId?: number;
  teamRole?: 'President' | 'Secretary' | 'Coach' | 'Captain' | 'Member' | 'NormalStudent';
  teamName?: string;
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
