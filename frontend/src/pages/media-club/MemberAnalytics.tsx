import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Trophy, Medal, Award, Camera, Palette, Clock } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useMediaAnalytics } from '@/hooks/useMediaAnalytics';

const CHART_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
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
  const { uploadTrend, categoryBreakdown, topContributors, members } = useMediaAnalytics(period);

  const filteredMembers = members.filter((m) =>
    m.name.toLowerCase().includes(memberSearch.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Member Analytics</h1>
          <p className="text-gray-600 mt-1">Track contributions and engagement</p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as 'week' | 'month' | 'year')}
          className="px-4 py-2.5 rounded-lg bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Uploads Over Time */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <h3 className="font-semibold text-gray-900 mb-4">Uploads Over Time</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={uploadTrend}>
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
              <Line type="monotone" dataKey="uploads" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="posters" stroke="#a855f7" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 justify-center">
            <span className="flex items-center gap-1.5 text-xs text-gray-600">
              <span className="w-3 h-0.5 rounded bg-blue-600 inline-block" /> Uploads
            </span>
            <span className="flex items-center gap-1.5 text-xs text-gray-600">
              <span className="w-3 h-0.5 rounded bg-purple-600 inline-block" /> Posters
            </span>
          </div>
        </motion.div>

        {/* Category Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow border border-gray-200 p-5"
        >
          <h3 className="font-semibold text-gray-900 mb-4">Content by Category</h3>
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
        </motion.div>
      </div>

      {/* Top Contributors */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-xl shadow border border-gray-200"
      >
        <div className="px-5 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Top Contributors</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {topContributors.map((member, i) => {
            const RankIcon = RANK_ICONS[i] || Trophy;
            const rankColors = ['text-yellow-500', 'text-gray-600', 'text-orange-500'][i] || 'text-gray-600';
            return (
              <div key={member.id} className="px-5 py-4 flex items-center gap-4">
                <RankIcon className={`w-5 h-5 ${rankColors}`} />
                <div className="w-9 h-9 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 flex items-center justify-center text-sm font-bold text-white">
                  {member.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{member.name}</p>
                  <p className="text-xs text-gray-600">{member.role}</p>
                </div>
                <div className="flex gap-6 text-sm">
                  <span className="flex items-center gap-1.5 text-gray-600">
                    <Camera className="w-3.5 h-3.5" /> {member.uploadCount}
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-600">
                    <Palette className="w-3.5 h-3.5" /> {member.postersCreated}
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-600">
                    <Clock className="w-3.5 h-3.5" /> {member.lastActive}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Members Table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-xl shadow border border-gray-200"
      >
        <div className="px-5 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-semibold text-gray-900">All Members</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
            <input
              type="text"
              placeholder="Search members..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Name</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Role</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Uploads</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Posters</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 flex items-center justify-center text-xs font-bold text-white">
                        {member.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <span className="text-sm font-medium text-gray-900">{member.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${ROLE_COLORS[member.role]}`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-gray-900">{member.uploadCount}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-900">{member.postersCreated}</td>
                  <td className="px-5 py-3.5 text-sm text-gray-600">{member.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default MemberAnalytics;
