import React from 'react';
import { StudentPoints } from '../../types';

interface PointsSummaryCardProps {
  points: StudentPoints;
}

const PointsSummaryCard: React.FC<PointsSummaryCardProps> = ({ points }) => {
  const percentage = Math.min((points.remainingPoints / points.monthlyPoints) * 100, 100);
  const isLow      = percentage < 40;
  const isCritical = points.remainingPoints <= 2;

  /* Progress bar color */
  const barColor = percentage >= 70 ? '#22c55e' : percentage >= 40 ? '#f59e0b' : '#ef4444';

  /* Status label */
  const statusLabel  = percentage >= 70 ? 'Good standing' : percentage >= 40 ? 'Running low' : 'Low — use wisely';
  const statusColor  = percentage >= 70 ? 'text-green-600' : percentage >= 40 ? 'text-amber-600' : 'text-red-500';
  const statusBg     = percentage >= 70 ? 'bg-green-50 border-green-100' : percentage >= 40 ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100';

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">

      {/* ── Header ── */}
      <div className="px-5 pt-5 pb-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* Coin icon */}
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-4.5 h-4.5 text-blue-600 w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 leading-tight">Monthly Points</p>
              <p className="text-xs text-gray-400">Resets every month</p>
            </div>
          </div>

          {/* Status badge */}
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusBg} ${statusColor}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: barColor }} />
            {statusLabel}
          </span>
        </div>
      </div>

      {/* ── Stat rows ── */}
      <div className="px-5 py-4 space-y-2">

        {/* Total */}
        <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-gray-50 border border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-3.5 h-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm text-gray-600 font-medium">Total Points</span>
          </div>
          <span className="text-base font-bold text-gray-900">{points.monthlyPoints}</span>
        </div>

        {/* Used */}
        <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-gray-50 border border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-3.5 h-3.5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </div>
            <span className="text-sm text-gray-600 font-medium">Used</span>
          </div>
          <span className="text-base font-bold text-orange-500">{points.usedPoints}</span>
        </div>

        {/* Remaining */}
        <div className={`flex items-center justify-between py-2.5 px-3 rounded-xl border ${isLow ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${isLow ? 'bg-red-100' : 'bg-green-100'}`}>
              <svg className={`w-3.5 h-3.5 ${isLow ? 'text-red-500' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className={`text-sm font-medium ${isLow ? 'text-red-700' : 'text-green-700'}`}>Remaining</span>
          </div>
          <span className={`text-base font-bold ${isLow ? 'text-red-600' : 'text-green-600'}`}>
            {points.remainingPoints}
          </span>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="px-5 pb-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-gray-500">Usage progress</span>
          <span className="text-xs font-bold text-gray-700">{Math.round(percentage)}% remaining</span>
        </div>

        {/* Track */}
        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{ width: `${percentage}%`, background: barColor }}
          />
        </div>

        {/* Scale labels */}
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-gray-300">0</span>
          <span className="text-[10px] text-gray-300">{points.monthlyPoints}</span>
        </div>
      </div>

      {/* ── Low points warning ── */}
      {isCritical && (
        <div className="mx-5 mb-5 flex items-start gap-3 p-3 bg-red-50 border border-red-100 rounded-xl">
          <div className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
            <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-red-700">Low points alert</p>
            <p className="text-xs text-red-500 mt-0.5 leading-relaxed">
              Only <strong>{points.remainingPoints}</strong> points left this month. Book wisely!
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PointsSummaryCard;