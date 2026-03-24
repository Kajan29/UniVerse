import api from './api';
import type {
  MediaStats,
  ActivityItem,
  UploadTrend,
  CategoryBreakdown,
  MediaMember,
} from '@/types/media';

export interface MediaAnalyticsResponse {
  stats: MediaStats;
  uploadTrend: UploadTrend[];
  categoryBreakdown: CategoryBreakdown[];
  topContributors: MediaMember[];
  members: MediaMember[];
  recentActivity: ActivityItem[];
}

export const mediaAnalyticsService = {
  async getAnalytics(period: 'week' | 'month' | 'year' = 'month'): Promise<MediaAnalyticsResponse> {
    const response = await api.get('/media/gallery/analytics', {
      params: { period },
    });

    const data = response.data?.data ?? response.data;

    // Map backend response to frontend types
    return {
      stats: {
        totalImages: data.stats?.totalImages ?? 0,
        totalPosters: data.stats?.totalPosters ?? 0,
        pendingApprovals: data.stats?.pendingApprovals ?? 0,
        storageUsed: data.stats?.storageUsed ?? '0 B',
        monthlyUploads: data.stats?.monthlyUploads ?? 0,
        activeMembers: data.stats?.activeMembers ?? 0,
      },
      uploadTrend: (data.uploadTrend ?? []).map((item: { date: string; uploads: number; posters: number }) => ({
        date: item.date,
        uploads: item.uploads,
        posters: item.posters,
      })),
      categoryBreakdown: (data.categoryBreakdown ?? []).map((item: { name: string; value: number }) => ({
        name: item.name,
        value: item.value,
      })),
      topContributors: mapMembers(data.topContributors ?? []),
      members: mapMembers(data.members ?? []),
      recentActivity: (data.recentActivity ?? []).map((item: {
        id: number;
        type: string;
        message: string;
        user: string;
        time: string;
        avatar: string;
      }) => ({
        id: item.id,
        type: item.type as 'upload' | 'poster' | 'hero' | 'approval',
        message: item.message,
        user: item.user,
        time: item.time,
        avatar: item.avatar ?? '',
      })),
    };
  },

  async seedSampleData(force: boolean = false): Promise<{ message: string; totalImages?: number }> {
    const response = await api.post('/media/gallery/seed-sample-data', null, {
      params: { force },
    });
    return response.data;
  },
};

function mapMembers(members: Array<{
  id: number;
  name: string;
  avatar?: string;
  role: string;
  uploadCount: number;
  postersCreated: number;
  lastActive: string;
  joinedAt: string;
}>): MediaMember[] {
  return members.map((m) => ({
    id: m.id,
    name: m.name,
    avatar: m.avatar ?? '',
    role: m.role as 'Coordinator' | 'Photographer' | 'Designer' | 'Member',
    uploadCount: m.uploadCount,
    postersCreated: m.postersCreated,
    lastActive: m.lastActive,
    joinedAt: m.joinedAt,
  }));
}
