import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Sparkles, Image, CheckCircle, Camera, Palette, Clock, HardDrive, ArrowRight, Loader2, AlertCircle, RefreshCw, Database, Users, MonitorPlay } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import { useMediaAnalytics } from '@/hooks/useMediaAnalytics';
import { mediaAnalyticsService } from '@/services/mediaAnalyticsService';
import type { ActivityItem } from '@/types/media';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
};

const statConfig = [
  { key: 'totalImages', label: 'Total Images', icon: Camera, colorClass: 'bg-gradient-to-r from-indigo-500 to-purple-600' },
  { key: 'totalPosters', label: 'AI Posters', icon: Palette, colorClass: 'bg-gradient-to-r from-purple-500 to-pink-600' },
  { key: 'pendingApprovals', label: 'Pending Reviews', icon: Clock, colorClass: 'bg-gradient-to-r from-orange-500 to-amber-600' },
  { key: 'storageUsed', label: 'Storage Used', icon: HardDrive, colorClass: 'bg-gradient-to-r from-green-500 to-emerald-600' },
] as const;

const activityIcon = (type: ActivityItem['type']) => {
  switch (type) {
    case 'upload': return <Upload className="w-4 h-4" />;
    case 'poster': return <Sparkles className="w-4 h-4" />;
    case 'hero': return <Image className="w-4 h-4" />;
    case 'approval': return <CheckCircle className="w-4 h-4" />;
  }
};

const activityColor = (type: ActivityItem['type']) => {
  switch (type) {
    case 'upload': return 'bg-indigo-100 text-indigo-600';
    case 'poster': return 'bg-purple-100 text-purple-600';
    case 'hero': return 'bg-cyan-100 text-cyan-600';
    case 'approval': return 'bg-green-100 text-green-600';
  }
};

const MediaDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { stats, recentActivity, loading, error, refetch } = useMediaAnalytics();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const handleSeedData = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const result = await mediaAnalyticsService.seedSampleData(true);
      setSeedMessage(result.message);
      // Refresh data after seeding
      setTimeout(() => {
        refetch();
        setSeedMessage(null);
      }, 2000);
    } catch (err) {
      setSeedMessage('Failed to seed data. Make sure you are logged in as an admin.');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-auto">
            <Skeleton className="h-10 w-full sm:w-28 rounded-lg" />
            <Skeleton className="h-10 w-full sm:w-32 rounded-lg" />
          </div>
        </div>
        {/* 4 stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 space-y-3">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-7 w-16" />
                </div>
                <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
              </div>
            </div>
          ))}
        </div>
        {/* Main content: activity + quick nav */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-200">
              <Skeleton className="h-5 w-32" />
            </div>
            <div className="divide-y divide-gray-200">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="px-5 py-3.5 flex items-center gap-4">
                  <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 space-y-3">
              <Skeleton className="h-5 w-28" />
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="p-4 rounded-full bg-red-50">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        <p className="text-gray-900 font-medium">Failed to load dashboard</p>
        <p className="text-gray-600 text-sm">{error}</p>
        <button
          onClick={refetch}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 overflow-x-hidden">
      {/* Header */}
      <motion.div {...fadeIn} className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
            Media Club Dashboard
          </h1>
          <p className="text-gray-600 mt-1">Welcome back! Here's what's happening.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto">
          <button
            onClick={() => navigate('/media/gallery')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white shadow-sm border border-gray-200 text-sm font-medium text-gray-700 hover:shadow-md hover:border-indigo-300 transition-all"
          >
            <Upload className="w-4 h-4" /> Upload
          </button>
          <button
            onClick={() => navigate('/media/ai-poster')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium hover:opacity-90 transition-all shadow-lg shadow-indigo-500/20"
          >
            <Sparkles className="w-4 h-4" /> New Poster
          </button>
        </div>
      </motion.div>

      {/* Empty State - Seed Sample Data */}
      {stats.totalImages === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="p-3 rounded-xl bg-white shadow-sm">
              <Database className="w-8 h-8 text-indigo-600" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h3 className="font-semibold text-gray-900">No Images Yet</h3>
              <p className="text-sm text-gray-600 mt-1">
                Your gallery is empty. Add sample university images to get started with analytics.
              </p>
              {seedMessage && (
                <p className={`text-sm mt-2 ${seedMessage.includes('Failed') ? 'text-red-600' : 'text-green-600'}`}>
                  {seedMessage}
                </p>
              )}
            </div>
            <button
              onClick={handleSeedData}
              disabled={seeding}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/20"
            >
              {seeding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Seeding...
                </>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  Add Sample Data
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statConfig.map(({ key, label, icon: Icon, colorClass }, i) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            className="bg-white rounded-2xl p-5 shadow-sm border-2 border-transparent hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 transition-all group"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600">{label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {stats?.[key]?.toLocaleString?.() ?? stats?.[key] ?? 0}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${colorClass} flex items-center justify-center text-white shadow-lg`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-200"
        >
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Activity</h2>
            <button
              onClick={refetch}
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          {recentActivity.length > 0 ? (
            <div className="divide-y divide-gray-200">
              {recentActivity.map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-start gap-3 sm:items-center sm:gap-4 hover:bg-gray-50 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activityColor(item.type)}`}>
                    {activityIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-900">
                      <span className="font-medium">{item.user}</span>{' '}
                      <span className="text-gray-600 break-words">{item.message}</span>
                    </p>
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">{item.time}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center text-gray-500">
              <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p>No recent activity</p>
              <p className="text-sm mt-1">Upload images to see activity here</p>
            </div>
          )}
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-200"
        >
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 className="font-semibold text-slate-900">Quick Actions</h2>
          </div>
          <div className="p-4 space-y-2">
            {[
              { icon: Upload, label: 'Upload Image', to: '/media/gallery', color: 'text-indigo-600' },
              { icon: Sparkles, label: 'Generate Poster', to: '/media/ai-poster', color: 'text-purple-600' },
              { icon: Image, label: 'Change Hero Image', to: '/media/hero', color: 'text-cyan-600' },
              { icon: MonitorPlay, label: 'Hero Management', to: '/media/hero-management', color: 'text-blue-600' },
              { icon: Users, label: 'Manage Members', to: '/media/members', color: 'text-green-600' },
              { icon: CheckCircle, label: `Review Approvals (${stats?.pendingApprovals ?? 0})`, to: '/media/review-approvals', color: 'text-orange-600' },
            ].map(({ icon: Icon, label, to, color }) => (
              <button
                key={label}
                onClick={() => navigate(to)}
                className="w-full flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors group"
              >
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="flex-1 text-left">{label}</span>
                <ArrowRight className="w-4 h-4 text-gray-400 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MediaDashboard;
