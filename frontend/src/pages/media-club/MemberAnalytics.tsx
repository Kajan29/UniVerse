import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Trophy, Medal, Award, Camera, Palette, Clock,
  Image, Users, HardDrive, TrendingUp, RefreshCw, AlertCircle,
  Loader2
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar,
} from 'recharts';
import { useMediaAnalytics } from '@/hooks/useMediaAnalytics';

const CHART_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
];

const ROLE_COLORS: Record<string, string> = {
  Coordinator: 'bg-blue-100 text-blue-600',
  Designer: 'bg-purple-100 text-purple-600',
  Photographer: 'bg-sky-100 text-sky-600',
  Member: 'bg-gray-100 text-gray-600',
};

const RANK_ICONS = [Trophy, Medal, Award];

const MemberAnalytics: React.FC = () => {
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [memberSearch, setMemberSearch] = useState('');
  const {
    stats,
    uploadTrend,
    categoryBreakdown,
    topContributors,
    members,
    loading,
    error,
    refetch
  } = useMediaAnalytics(period);

  const filteredMembers = members.filter((m) =>
    m.name.toLowerCase().includes(memberSearch.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <Skeleton className="h-10 w-36 rounded-lg" />
          </div>
        </div>
        {/* 4 stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-xl shadow border border-gray-200 p-5 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-12" />
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-200 space-y-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 space-y-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
        </div>
        {/* Members table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-9 w-48 rounded-lg" />
          </div>
          <div className="divide-y divide-gray-100">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="px-5 py-3.5 flex items-center gap-4">
                <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
                <Skeleton className="flex-1 h-4" />
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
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
        <p className="text-gray-900 font-medium">Failed to load analytics</p>
        <p className="text-gray-600 text-sm">{error}</p>
        <button
          onClick={refetch}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Media Analytics</h1>
          <p className="text-gray-600 mt-1">Track contributions, uploads, and team performance</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] items-center gap-3 w-full sm:w-auto">
          <button
            onClick={refetch}
            className="p-2.5 min-h-[44px] rounded-lg bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
            title="Refresh data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'week' | 'month' | 'year')}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-lg bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-50">
              <Image className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.totalImages}</p>
              <p className="text-sm text-gray-600">Total Images</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-green-50">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.monthlyUploads}</p>
              <p className="text-sm text-gray-600">Monthly Uploads</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-purple-50">
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.activeMembers}</p>
              <p className="text-sm text-gray-600">Active Members</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-50">
              <HardDrive className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.storageUsed}</p>
              <p className="text-sm text-gray-600">Storage Used</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Uploads Over Time */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <h3 className="font-semibold text-gray-900 mb-4">Uploads Over Time</h3>
          {uploadTrend.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={uploadTrend}>
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="uploads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex gap-4 mt-2 justify-center">
                <span className="flex items-center gap-1.5 text-xs text-gray-600">
                  <span className="w-3 h-3 rounded bg-blue-600 inline-block" /> Uploads
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-[240px] text-gray-500">
              No upload data available for this period
            </div>
          )}
        </motion.div>

        {/* Category Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <h3 className="font-semibold text-gray-900 mb-4">Content by Category</h3>
          {categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[240px] text-gray-500">
              No category data available
            </div>
          )}
        </motion.div>
      </div>

      {/* Top Contributors */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-xl shadow border border-gray-200"
      >
        <div className="px-5 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Top Contributors</h3>
        </div>
        {topContributors.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {topContributors.map((member, i) => {
              const RankIcon = RANK_ICONS[i] || Trophy;
              const rankColors = ['text-yellow-500', 'text-gray-400', 'text-orange-400'][i] || 'text-gray-400';
              return (
                <div key={member.id} className="px-5 py-4 flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4">
                  <RankIcon className={`w-5 h-5 ${rankColors}`} />
                  <div className="w-9 h-9 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 flex items-center justify-center text-sm font-bold text-white">
                    {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{member.name}</p>
                    <p className="text-xs text-gray-600">{member.role}</p>
                  </div>
                  <div className="w-full sm:w-auto flex gap-4 sm:gap-6 text-sm">
                    <span className="flex items-center gap-1.5 text-gray-600">
                      <Camera className="w-3.5 h-3.5" /> {member.uploadCount}
                    </span>
                    <span className="flex items-center gap-1.5 text-gray-600">
                      <Clock className="w-3.5 h-3.5" /> {member.lastActive}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-gray-500">
            No contributors yet. Upload some images to see top contributors!
          </div>
        )}
      </motion.div>

      {/* Members Table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="bg-white rounded-xl shadow border border-gray-200"
      >
        <div className="px-5 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-semibold text-gray-900">All Members ({members.length})</h3>
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search members..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full sm:w-auto pl-9 pr-4 py-2 min-h-[40px] rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        {filteredMembers.length > 0 ? (
          <>
            <div className="block md:hidden divide-y divide-gray-200">
              {filteredMembers.map((member) => (
                <div key={member.id} className="px-5 py-4 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 flex items-center justify-center text-xs font-bold text-white">
                      {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </div>
                    <span className="text-sm font-medium text-gray-900 truncate">{member.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className={`px-2.5 py-1 rounded-md font-medium ${ROLE_COLORS[member.role] || ROLE_COLORS.Member}`}>
                      {member.role}
                    </span>
                    <span className="text-gray-600">Uploads: <span className="font-medium text-gray-900">{member.uploadCount}</span></span>
                  </div>
                  <p className="text-xs text-gray-600">Last Active: {member.lastActive}</p>
                  <p className="text-xs text-gray-600">Joined: {member.joinedAt}</p>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[720px]">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Role</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Uploads</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Last Active</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 flex items-center justify-center text-xs font-bold text-white">
                          {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{member.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${ROLE_COLORS[member.role] || ROLE_COLORS.Member}`}>
                        {member.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm font-medium text-gray-900">{member.uploadCount}</span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">{member.lastActive}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">{member.joinedAt}</td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="px-5 py-8 text-center text-gray-500">
            {memberSearch ? 'No members match your search' : 'No members in the Media Club yet'}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default MemberAnalytics;
