import React from 'react';
import { StudentPoints } from '../../types';

interface PointsSummaryCardProps {
  points: StudentPoints;
}

const PointsSummaryCard: React.FC<PointsSummaryCardProps> = ({ points }) => {
  const percentage = (points.remainingPoints / points.monthlyPoints) * 100;
  
  const getProgressColor = () => {
    if (percentage >= 70) return 'bg-green-500';
    if (percentage >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getProgressGradient = () => {
    if (percentage >= 70) return 'from-green-400 to-green-600';
    if (percentage >= 40) return 'from-yellow-400 to-yellow-600';
    return 'from-red-400 to-red-600';
  };

  return (
    <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-lg p-6 border border-blue-100">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-gray-800 flex items-center">
          <svg className="w-7 h-7 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Monthly Points
        </h3>
        <div className={`px-4 py-2 rounded-full bg-gradient-to-r ${getProgressGradient()} text-white font-bold text-lg shadow-md`}>
          {points.remainingPoints}/{points.monthlyPoints}
        </div>
      </div>
      
      <div className="space-y-4 mb-6">
        <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mr-3">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-gray-700 font-medium">Total Points</span>
          </div>
          <span className="text-2xl font-bold text-gray-800">{points.monthlyPoints}</span>
        </div>

        <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center mr-3">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </div>
            <span className="text-gray-700 font-medium">Used Points</span>
          </div>
          <span className="text-2xl font-bold text-orange-600">{points.usedPoints}</span>
        </div>

        <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className={`w-10 h-10 rounded-full ${percentage >= 40 ? 'bg-green-100' : 'bg-red-100'} flex items-center justify-center mr-3`}>
              <svg className={`w-6 h-6 ${percentage >= 40 ? 'text-green-600' : 'text-red-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-gray-700 font-medium">Remaining Points</span>
          </div>
          <span className={`text-2xl font-bold ${percentage >= 40 ? 'text-green-600' : 'text-red-600'}`}>
            {points.remainingPoints}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-600">Usage Progress</span>
          <span className="text-sm font-bold text-gray-800">{percentage.toFixed(0)}% Remaining</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
          <div 
            className={`h-full bg-gradient-to-r ${getProgressGradient()} transition-all duration-500 ease-out rounded-full shadow-md`}
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
      </div>

      {/* Warning Message */}
      {points.remainingPoints <= 2 && (
        <div className="flex items-center p-4 bg-red-50 border-l-4 border-red-500 rounded-lg">
          <svg className="w-6 h-6 text-red-500 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-red-800">Low Points Alert!</p>
            <p className="text-xs text-red-700 mt-1">You have limited points remaining this month.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PointsSummaryCard;
