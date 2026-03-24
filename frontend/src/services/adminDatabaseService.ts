import api from "./api";

export interface AdminDatabaseSettings {
  provider: string;
  providerName: string;
  canConnect: boolean;
  retrieveSpeedMs: number | null;
  connectionStringMasked: string;
  checkedAtUtc: string;
  checkError: string | null;
}

export const adminDatabaseService = {
  getDatabaseSettings: async (): Promise<AdminDatabaseSettings> => {
    const response = await api.get<AdminDatabaseSettings>("/admin/database/settings");
    return response.data;
  },
};
