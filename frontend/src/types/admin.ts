export interface AdminUser {
  id: string | number;
  name: string;
  email: string;
  role: "Admin" | "Student" | "Staff" | "Faculty" | string;
  status: "Active" | "Inactive" | "Blocked" | "Pending";
  avatar: string;
  joinedDate: string;
  department?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
}

export interface StatCard {
  id: string;
  title: string;
  value: number;
  growth: number;
  icon: string;
  gradient: string;
}

export interface QuickAction {
  id: string;
  label: string;
  icon: string;
  gradient: string;
  description: string;
  path?: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: "info" | "warning" | "error" | "success";
}

// Alias Notification to AdminNotification for backwards compatibility
export type Notification = AdminNotification;
