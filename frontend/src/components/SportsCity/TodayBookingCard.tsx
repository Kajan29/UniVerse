import React from 'react';
import { TodayBooking } from '../../types';

interface TodayBookingCardProps {
  booking: TodayBooking;
  onViewDetails?: (booking: TodayBooking) => void;
}

const TodayBookingCard: React.FC<TodayBookingCardProps> = ({ booking, onViewDetails }) => {
  const getStatusColor = (status: string) => {
    const normalized = status.toLowerCase();
    switch (normalized) {
      case 'approved': return { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500' };
      case 'pending': return { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500' };
      case 'rejected': return { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' };
      case 'completed': return { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500' };
      default: return { bg: 'bg-gray-50', text: 'text-gray-700', dot: 'bg-gray-500' };
    }
  };

  const statusColor = getStatusColor(booking.status);
  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div
      className={`group relative bg-white rounded-lg border border-gray-200 overflow-hidden transition-shadow hover:shadow-md ${onViewDetails ? 'cursor-pointer' : ''}`}
      onClick={() => onViewDetails?.(booking)}
    >
      {/* Content */}
      <div className="p-6">
        {/* Student Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm">
              {getInitials(booking.studentName)}
            </div>
            <div className={`absolute -bottom-1 -right-1 w-4 h-4 ${statusColor.dot} rounded-full border-2 border-white`} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 text-base truncate">{booking.studentName}</h4>
            <p className="text-sm text-gray-500 mt-0.5">Student Booking</p>
          </div>
          <span className={`${statusColor.bg} ${statusColor.text} px-3 py-1.5 rounded-md text-xs font-semibold`}>
            {booking.status}
          </span>
        </div>

        {/* Booking Info */}
        <div className="space-y-4">
          {/* Facility */}
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Facility</div>
              <div className="text-sm font-semibold text-gray-900 truncate">{booking.facilityName}</div>
            </div>
          </div>

          {/* Time */}
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Time Slot</div>
                <div className="text-sm font-semibold text-gray-900">{booking.timeSlot}</div>
              </div>
              <span className="ml-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-semibold">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                Today
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      {onViewDetails && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(booking);
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            View Booking Details
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default TodayBookingCard;
