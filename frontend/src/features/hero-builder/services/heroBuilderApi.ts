/**
 * Hero Builder API Service
 *
 * Handles all communication with the backend for saving and loading
 * hero image layouts. Uses axios for HTTP requests.
 */

import axios from 'axios';
import {
  HeroLayoutState,
  HeroLayoutResponse,
  LayoutListResponse,
  SaveLayoutRequest,
  ReviewHeroLayoutRequest,
  HeroNotificationListResponse,
  HeroDisplayConfig,
} from '../types';

// API base URL - adjust based on your environment
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * API client instance with default configuration
 */
const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/hero-layouts`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Include cookies for authentication
});

/**
 * Add auth token to requests if available
 */
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * HeroLayoutApi - API methods for hero layout CRUD operations
 */
export const HeroLayoutApi = {
  /**
   * Save a new layout or update existing one
   */
  async saveLayout(layout: HeroLayoutState): Promise<HeroLayoutResponse> {
    const request: SaveLayoutRequest = {
      name: layout.name,
      layoutJson: JSON.stringify(layout),
    };

    if (layout.id) {
      // Update existing layout
      const response = await apiClient.put<HeroLayoutResponse>(`/${layout.id}`, request);
      return response.data;
    } else {
      // Create new layout
      const response = await apiClient.post<HeroLayoutResponse>('/', request);
      return response.data;
    }
  },

  /**
   * Get a specific layout by ID
   */
  async getLayout(id: number): Promise<HeroLayoutState> {
    const response = await this.getLayoutRecord(id);
    const layout = JSON.parse(response.layoutJson) as HeroLayoutState;
    layout.id = response.id;
    layout.createdAt = response.createdAt;
    layout.updatedAt = response.updatedAt;
    return layout;
  },

  /**
   * Get a specific layout metadata record by ID.
   */
  async getLayoutRecord(id: number): Promise<HeroLayoutResponse> {
    const response = await apiClient.get<HeroLayoutResponse>(`/${id}`);
    return response.data;
  },

  /**
   * Get all layouts with optional pagination
   */
  async getAllLayouts(page = 1, pageSize = 20): Promise<LayoutListResponse> {
    const response = await apiClient.get<LayoutListResponse>('/', {
      params: { page, pageSize },
    });
    return response.data;
  },

  /**
   * Delete a layout by ID
   */
  async deleteLayout(id: number): Promise<void> {
    await apiClient.delete(`/${id}`);
  },

  /**
   * Duplicate a layout
   */
  async duplicateLayout(id: number, newName?: string): Promise<HeroLayoutResponse> {
    const response = await apiClient.post<HeroLayoutResponse>(`/${id}/duplicate`, {
      name: newName,
    });
    return response.data;
  },

  /**
   * Submit a layout for admin approval and homepage publishing.
   */
  async submitForApproval(id: number): Promise<HeroLayoutResponse> {
    const response = await apiClient.post<{ data: HeroLayoutResponse }>(`/${id}/submit-for-approval`);
    return response.data?.data ?? (response.data as unknown as HeroLayoutResponse);
  },

  /**
   * Approve a pending layout.
   */
  async approveLayout(id: number, request: ReviewHeroLayoutRequest): Promise<HeroLayoutResponse> {
    const response = await apiClient.post<{ data: HeroLayoutResponse }>(`/${id}/approve`, request);
    return response.data?.data ?? (response.data as unknown as HeroLayoutResponse);
  },

  /**
   * Reject a pending layout.
   */
  async rejectLayout(id: number, request: ReviewHeroLayoutRequest): Promise<HeroLayoutResponse> {
    const response = await apiClient.post<{ data: HeroLayoutResponse }>(`/${id}/reject`, request);
    return response.data?.data ?? (response.data as unknown as HeroLayoutResponse);
  },

  /**
   * Publish a layout (make it active)
   */
  async publishLayout(id: number): Promise<void> {
    await apiClient.post(`/${id}/publish`);
  },

  /**
   * Unpublish a layout
   */
  async unpublishLayout(id: number): Promise<void> {
    await apiClient.post(`/${id}/unpublish`);
  },

  /**
   * Get the currently published/active layout
   */
  async getActiveLayout(): Promise<HeroLayoutState | null> {
    try {
      const response = await apiClient.get<HeroLayoutResponse>('/active');
      if (!response.data) return null;
      const layout = JSON.parse(response.data.layoutJson) as HeroLayoutState;
      layout.id = response.data.id;
      layout.createdAt = response.data.createdAt;
      layout.updatedAt = response.data.updatedAt;
      return layout;
    } catch {
      return null;
    }
  },

  /**
   * Get public hero display settings used by the homepage.
   */
  async getDisplayConfig(): Promise<HeroDisplayConfig> {
    const response = await apiClient.get<HeroDisplayConfig>('/display-config');
    return response.data;
  },

  /**
   * Get hero-related notifications for the current actor.
   */
  async getNotifications(): Promise<HeroNotificationListResponse> {
    const response = await apiClient.get<HeroNotificationListResponse>('/notifications');
    return response.data;
  },
};

/**
 * Parse layout JSON safely
 */
export function parseLayoutJson(json: string): HeroLayoutState | null {
  try {
    return JSON.parse(json) as HeroLayoutState;
  } catch {
    console.error('Failed to parse layout JSON');
    return null;
  }
}

/**
 * Export layout as downloadable JSON file
 */
export function downloadLayoutAsJson(layout: HeroLayoutState): void {
  const json = JSON.stringify(layout, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${layout.name.replace(/\s+/g, '-').toLowerCase()}-layout.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Import layout from file
 */
export function importLayoutFromFile(): Promise<HeroLayoutState | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        resolve(null);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const json = event.target?.result as string;
          const layout = JSON.parse(json) as HeroLayoutState;
          // Remove ID to treat as new layout
          delete layout.id;
          resolve(layout);
        } catch {
          console.error('Failed to parse imported file');
          resolve(null);
        }
      };
      reader.readAsText(file);
    };

    input.click();
  });
}

export default HeroLayoutApi;
