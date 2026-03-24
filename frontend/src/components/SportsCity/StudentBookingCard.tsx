import React from 'react';
import { BookingDto } from '../../types';

interface StudentBookingCardProps {
  booking: BookingDto;
  onViewDetails?: (booking: BookingDto) => void;
  onCancel?: (booking: BookingDto) => void;
}

const StudentBookingCard: React.FC<StudentBookingCardProps> = ({
  booking,
  onViewDetails,
  onCancel
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' };
      case 'Pending': return { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' };
      case 'Rejected': return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' };
      case 'Completed': return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' };
      case 'Cancelled': return { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' };
      default: return { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' };
    }
  };

  const statusColor = getStatusColor(booking.status);
  const isActionable = booking.status === 'Approved' || booking.status === 'Pending';
  const bookingDate = new Date(booking.bookingDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isUpcoming = bookingDate >= today && booking.status === 'Approved';

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="group relative bg-white rounded-lg border border-gray-200 overflow-hidden transition-shadow hover:shadow-md">
      {/* Content */}
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold text-gray-900 mb-2 truncate">{booking.facilityName}</h3>
            <div className="flex flex-wrap gap-2">
              <span className={`${statusColor.bg} ${statusColor.text} px-3 py-1.5 rounded-md text-xs font-semibold`}>
                {booking.status}
              </span>
              {isUpcoming && (
                <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                  Upcoming
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Booking Details Grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* Date */}
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Date</div>
              <div className="text-sm font-semibold text-gray-900">{formatDate(bookingDate)}</div>
            </div>
          </div>

          {/* Time */}
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Time</div>
              <div className="text-sm font-semibold text-gray-900">{booking.startTime} – {booking.endTime}</div>
            </div>
          </div>

          {/* Points */}
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Points</div>
              <div className="text-sm font-semibold text-gray-900">{booking.pointsUsed} pts</div>
            </div>
          </div>

          {/* Team */}
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {booking.connectedPlayers && booking.connectedPlayers.length > 0 ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                )}
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {booking.connectedPlayers && booking.connectedPlayers.length > 0 ? 'Team' : 'Type'}
              </div>
              <div className="text-sm font-semibold text-gray-900">
                {booking.connectedPlayers && booking.connectedPlayers.length > 0
                  ? `${booking.connectedPlayers.length} Players`
                  : 'Solo'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      {isActionable && (onViewDetails || onCancel) && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <div className="flex gap-3">
            {onViewDetails && (
              <button
                onClick={() => onViewDetails(booking)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                View Details
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
            {onCancel && booking.status === 'Pending' && (
              <button
                onClick={() => onCancel(booking)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold rounded-lg border border-gray-300 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentBookingCard;
