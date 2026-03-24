import { useState, useEffect, useCallback } from 'react';
import type { MediaStats, ActivityItem, UploadTrend, CategoryBreakdown, MediaMember } from '@/types/media';
import { mediaAnalyticsService } from '@/services/mediaAnalyticsService';

interface UseMediaAnalyticsReturn {
  stats: MediaStats;
  recentActivity: ActivityItem[];
  uploadTrend: UploadTrend[];
  categoryBreakdown: CategoryBreakdown[];
  topContributors: MediaMember[];
  members: MediaMember[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const DEFAULT_STATS: MediaStats = {
  totalImages: 0,
  totalPosters: 0,
  pendingApprovals: 0,
  storageUsed: '0 B',
  monthlyUploads: 0,
  activeMembers: 0,
};

export const useMediaAnalytics = (period: 'week' | 'month' | 'year' = 'month'): UseMediaAnalyticsReturn => {
  const [stats, setStats] = useState<MediaStats>(DEFAULT_STATS);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [uploadTrend, setUploadTrend] = useState<UploadTrend[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [topContributors, setTopContributors] = useState<MediaMember[]>([]);
  const [members, setMembers] = useState<MediaMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await mediaAnalyticsService.getAnalytics(period);
      setStats(data.stats);
      setRecentActivity(data.recentActivity);
      setUploadTrend(data.uploadTrend);
      setCategoryBreakdown(data.categoryBreakdown);
      setTopContributors(data.topContributors);
      setMembers(data.members);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch analytics data';
      setError(errorMessage);
      console.error('Error fetching media analytics:', err);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    stats,
    recentActivity,
    uploadTrend,
    categoryBreakdown,
    topContributors,
    members,
    loading,
    error,
    refetch: fetchAnalytics,
  };
};
