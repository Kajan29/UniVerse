import React from 'react';
import { BookingDto } from '../../types';

interface StudentBookingCardProps {
  booking: BookingDto;
}

const StudentBookingCard: React.FC<StudentBookingCardProps> = ({ booking }) => {
  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'Approved': 
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Pending': 
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Rejected': 
        return 'bg-red-100 text-red-800 border-red-200';
      case 'Completed': 
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Cancelled': 
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default: 
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200 hover:border-blue-300">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <h4 className="text-lg font-bold text-gray-800 flex-1">{booking.facilityName}</h4>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusStyles(booking.status)}`}>
            {booking.status}
          </span>
        </div>
        
        {/* Booking Details */}
        <div className="space-y-3">
          <div className="flex items-center text-gray-600">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="text-sm font-medium">{new Date(booking.bookingDate).toLocaleDateString('en-US', { 
              weekday: 'short',
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            })}</span>
          </div>

          <div className="flex items-center text-gray-600">
            <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm font-medium">{booking.startTime} - {booking.endTime}</span>
          </div>

          <div className="flex items-center text-gray-600">
            <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm font-medium">{booking.pointsUsed} points used</span>
          </div>

          {booking.connectedPlayers && booking.connectedPlayers.length > 0 && (
            <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-200">
              <div className="flex items-center text-gray-600">
                <svg className="w-5 h-5 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Connected Players</span>
              </div>
              <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-bold">
                {booking.connectedPlayers.length}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentBookingCard;
