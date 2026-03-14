import { useState } from 'react';
import type { MediaStats, ActivityItem, UploadTrend, CategoryBreakdown, MediaMember } from '@/types/media';

const MOCK_STATS: MediaStats = {
  totalImages: 1240,
  totalPosters: 86,
  pendingApprovals: 12,
  storageUsed: '4.2 GB',
  monthlyUploads: 156,
  activeMembers: 24,
};

const MOCK_ACTIVITY: ActivityItem[] = [
  { id: 1, type: 'upload', message: 'uploaded "Tech Fest 2025.jpg"', user: 'Jane Doe', time: '2 min ago', avatar: '' },
  { id: 2, type: 'poster', message: 'created AI poster "Sports Day"', user: 'Mark Silva', time: '15 min ago', avatar: '' },
  { id: 3, type: 'hero', message: 'updated hero image', user: 'Priya Raj', time: '1 hour ago', avatar: '' },
  { id: 4, type: 'approval', message: 'approved 5 gallery images', user: 'Alex Chen', time: '2 hours ago', avatar: '' },
  { id: 5, type: 'upload', message: 'uploaded "Campus Sunset.jpg"', user: 'Sam Wilson', time: '3 hours ago', avatar: '' },
  { id: 6, type: 'poster', message: 'created AI poster "Hackathon"', user: 'Jane Doe', time: '5 hours ago', avatar: '' },
];

const MOCK_TREND: UploadTrend[] = [
  { date: 'Mon', uploads: 12, posters: 3 },
  { date: 'Tue', uploads: 19, posters: 5 },
  { date: 'Wed', uploads: 8, posters: 2 },
  { date: 'Thu', uploads: 24, posters: 7 },
  { date: 'Fri', uploads: 16, posters: 4 },
  { date: 'Sat', uploads: 31, posters: 9 },
  { date: 'Sun', uploads: 22, posters: 6 },
];

const MOCK_CATEGORIES: CategoryBreakdown[] = [
  { name: 'Events', value: 420 },
  { name: 'Sports', value: 310 },
  { name: 'General', value: 280 },
  { name: 'Media Club', value: 150 },
  { name: 'Academic', value: 80 },
];

const MOCK_MEMBERS: MediaMember[] = [
  { id: 1, name: 'Jane Doe', avatar: '', role: 'Coordinator', uploadCount: 142, postersCreated: 28, lastActive: 'Today', joinedAt: '2024-01-15' },
  { id: 2, name: 'Mark Silva', avatar: '', role: 'Designer', uploadCount: 98, postersCreated: 35, lastActive: 'Yesterday', joinedAt: '2024-02-20' },
  { id: 3, name: 'Priya Raj', avatar: '', role: 'Photographer', uploadCount: 87, postersCreated: 12, lastActive: '3 days ago', joinedAt: '2024-03-10' },
  { id: 4, name: 'Alex Chen', avatar: '', role: 'Coordinator', uploadCount: 76, postersCreated: 19, lastActive: 'Today', joinedAt: '2024-01-05' },
  { id: 5, name: 'Sam Wilson', avatar: '', role: 'Member', uploadCount: 54, postersCreated: 8, lastActive: '1 week ago', joinedAt: '2024-04-18' },
  { id: 6, name: 'Lisa Park', avatar: '', role: 'Designer', uploadCount: 45, postersCreated: 22, lastActive: '2 days ago', joinedAt: '2024-05-01' },
  { id: 7, name: 'Ryan Kumar', avatar: '', role: 'Photographer', uploadCount: 38, postersCreated: 5, lastActive: 'Today', joinedAt: '2024-06-12' },
  { id: 8, name: 'Mia Thompson', avatar: '', role: 'Member', uploadCount: 29, postersCreated: 3, lastActive: '5 days ago', joinedAt: '2024-07-22' },
];

export const useMediaAnalytics = (_period?: 'week' | 'month' | 'year') => {
  const [loading] = useState(false);

  return {
    stats: MOCK_STATS,
    recentActivity: MOCK_ACTIVITY,
    uploadTrend: MOCK_TREND,
    categoryBreakdown: MOCK_CATEGORIES,
    topContributors: MOCK_MEMBERS.slice(0, 3),
    members: MOCK_MEMBERS,
    loading,
  };
};
