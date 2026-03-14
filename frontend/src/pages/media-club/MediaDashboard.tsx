import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Sparkles, Image, CheckCircle, Camera, Palette, Clock, HardDrive, TrendingUp, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMediaAnalytics } from '@/hooks/useMediaAnalytics';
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
  const { stats, recentActivity } = useMediaAnalytics();

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div {...fadeIn} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
            Media Club Dashboard
          </h1>
          <p className="text-gray-600 mt-1">Welcome back! Here's what's happening.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/media/gallery')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white shadow-sm border border-gray-200 text-sm font-medium text-gray-700 hover:shadow-md hover:border-indigo-300 transition-all"
          >
            <Upload className="w-4 h-4" /> Upload
          </button>
          <button
            onClick={() => navigate('/media/ai-poster')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium hover:opacity-90 transition-all shadow-lg shadow-indigo-500/20"
          >
            <Sparkles className="w-4 h-4" /> New Poster
          </button>
        </div>
      </motion.div>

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
                  {stats?.[key]?.toLocaleString?.() ?? stats?.[key]}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${colorClass} flex items-center justify-center text-white shadow-lg`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
            {key === 'storageUsed' ? null : (
              <div className="mt-3 flex items-center gap-1 text-xs text-green-600">
                <TrendingUp className="w-3 h-3" />
                <span>+{12 + i * 3}% this month</span>
              </div>
            )}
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
            <span className="text-xs text-gray-500">Last 24 hours</span>
          </div>
          <div className="divide-y divide-gray-200">
            {recentActivity.map((item) => (
              <div key={item.id} className="px-5 py-3.5 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activityColor(item.type)}`}>
                  {activityIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-900">
                    <span className="font-medium">{item.user}</span>{' '}
                    <span className="text-gray-600">{item.message}</span>
                  </p>
                </div>
                <span className="text-xs text-gray-500 whitespace-nowrap">{item.time}</span>
              </div>
            ))}
          </div>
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
              { icon: CheckCircle, label: `Review Approvals (${stats?.pendingApprovals})`, to: '/media/gallery', color: 'text-orange-600' },
            ].map(({ icon: Icon, label, to, color }) => (
              <button
                key={label}
                onClick={() => navigate(to)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors group"
              >
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="flex-1 text-left">{label}</span>
                <ArrowRight className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MediaDashboard;
