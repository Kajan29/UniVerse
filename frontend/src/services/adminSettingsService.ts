import api from "./api";

export interface SystemSettings {
  // General
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  timezone: string;
  language: string;
  // Notifications
  emailNotifications: boolean;
  pushNotifications: boolean;
  weeklyReports: boolean;
  securityAlerts: boolean;
  // Security
  twoFactorAuth: boolean;
  sessionTimeout: string;
  passwordExpiry: string;
  // Appearance
  theme: string;
  compactMode: boolean;
  animationsEnabled: boolean;
  // System
  maintenanceMode: boolean;
  debugMode: boolean;
  cacheEnabled: boolean;
  useDefaultHeroImage: boolean;
  defaultHeroImageUrl: string;
}

export interface UpdateSystemSettings {
  // General
  siteName?: string;
  siteDescription?: string;
  contactEmail?: string;
  timezone?: string;
  language?: string;
  // Notifications
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  weeklyReports?: boolean;
  securityAlerts?: boolean;
  // Security
  twoFactorAuth?: boolean;
  sessionTimeout?: string;
  passwordExpiry?: string;
  // Appearance
  theme?: string;
  compactMode?: boolean;
  animationsEnabled?: boolean;
  // System
  maintenanceMode?: boolean;
  debugMode?: boolean;
  cacheEnabled?: boolean;
  useDefaultHeroImage?: boolean;
  defaultHeroImageUrl?: string;
}

export const adminSettingsService = {
  getSettings: async (): Promise<SystemSettings> => {
    const response = await api.get<SystemSettings>("/admin/settings");
    return response.data;
  },

  updateSettings: async (settings: UpdateSystemSettings): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>("/admin/settings", settings);
    return response.data;
  },

  resetSettings: async (): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>("/admin/settings/reset");
    return response.data;
  },
};
