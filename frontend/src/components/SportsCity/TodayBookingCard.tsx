import React from 'react';
import { TodayBooking } from '../../types';

interface TodayBookingCardProps {
  booking: TodayBooking;
}

const TodayBookingCard: React.FC<TodayBookingCardProps> = ({ booking }) => {
  const getStatusStyles = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved': 
        return 'bg-green-100 text-green-700 border-green-300';
      case 'pending': 
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'rejected': 
        return 'bg-red-100 text-red-700 border-red-300';
      default: 
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 p-4 border border-gray-200">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h4 className="text-base font-bold text-gray-800 mb-1">{booking.studentName}</h4>
          <p className="text-sm text-gray-600 flex items-center">
            <svg className="w-4 h-4 mr-1 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            {booking.facilityName}
          </p>
        </div>
        <span className={`px-2 py-1 rounded-lg text-xs font-semibold border ${getStatusStyles(booking.status)}`}>
          {booking.status}
        </span>
      </div>
      
      <div className="flex items-center text-gray-600 bg-blue-50 rounded-lg px-3 py-2">
        <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm font-semibold text-gray-700">{booking.timeSlot}</span>
      </div>
    </div>
  );
};

export default TodayBookingCard;
