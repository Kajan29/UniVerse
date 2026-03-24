import React from 'react';
import { StudentPoints } from '../../types';

interface PointsSummaryCardProps {
  points: StudentPoints;
}

const PointsSummaryCard: React.FC<PointsSummaryCardProps> = ({ points }) => {
  const percentage = Math.round((points.remainingPoints / points.monthlyPoints) * 100);
  const isLow = points.remainingPoints <= 5;

  const progressColor =
    percentage >= 70 ? 'bg-green-500' :
    percentage >= 40 ? 'bg-amber-500' :
    'bg-red-500';

  const valueColor =
    percentage >= 70 ? 'text-green-600' :
    percentage >= 40 ? 'text-amber-600' :
    'text-red-600';

  const badgeBg =
    percentage >= 70 ? 'bg-green-50 text-green-700 border-green-200' :
    percentage >= 40 ? 'bg-amber-50 text-amber-700 border-amber-200' :
    'bg-red-50 text-red-700 border-red-200';

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">

      {/* ── Header ── */}
      <div className="px-6 py-5 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Monthly Points</p>
            <p className="text-xs text-gray-400">Your allowance for this month</p>
          </div>
        </div>

        {/* Remaining badge */}
        <div className={`px-3 py-1 rounded-full border text-xs font-semibold ${badgeBg}`}>
          {points.remainingPoints} left
        </div>
      </div>

      {/* ── Progress ── */}
      <div className="px-6 py-5 space-y-2 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500">Usage this month</span>
          <span className="text-xs font-semibold text-gray-700">{percentage}% remaining</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${progressColor} rounded-full transition-all duration-700`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 divide-x divide-gray-100">
        {[
          { label: 'Total', value: points.monthlyPoints, sub: 'allocated', color: 'text-gray-800' },
          { label: 'Used',  value: points.usedPoints,    sub: 'this month', color: 'text-amber-600' },
          { label: 'Left',  value: points.remainingPoints, sub: 'remaining', color: valueColor },
        ].map(stat => (
          <div key={stat.label} className="py-4 text-center">
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide mb-1">{stat.label}</p>
            <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Low points alert ── */}
      {isLow && (
        <div className="mx-5 mb-5 mt-1 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-xs font-semibold text-red-800">Points running low</p>
            <p className="text-xs text-red-600 mt-0.5 leading-relaxed">
              Only {points.remainingPoints} points left. Contact admin to request more.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PointsSummaryCard;