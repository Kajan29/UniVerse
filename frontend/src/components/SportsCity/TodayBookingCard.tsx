import React from 'react';
import { Clock, MapPin, User, MoreVertical } from 'lucide-react';
import { TodayBooking } from '../../types';

interface TodayBookingCardProps {
  booking: TodayBooking;
}

const STATUS_THEMES: Record<string, { label: string; chip: string; dot: string }> = {
  approved: { label: 'Confirmed', chip: 'bg-emerald-50 text-emerald-700 border-emerald-100/50', dot: 'bg-emerald-500' },
  pending: { label: 'In Review', chip: 'bg-amber-50 text-amber-700 border-amber-100/50', dot: 'bg-amber-500' },
  rejected: { label: 'Declined', chip: 'bg-rose-50 text-rose-700 border-rose-100/50', dot: 'bg-rose-500' },
};

const TodayBookingCard: React.FC<TodayBookingCardProps> = ({ booking }) => {
  const theme = STATUS_THEMES[booking.status.toLowerCase()] || { 
    label: booking.status, 
    chip: 'bg-slate-50 text-slate-600 border-slate-100', 
    dot: 'bg-slate-400' 
  };

  return (
    <div className="group relative bg-white border border-slate-200/60 rounded-[1.5rem] p-5 transition-all duration-300 hover:shadow-[0_12px_30px_rgba(0,0,0,0.04)] hover:border-blue-200 hover:-translate-y-1">
      {/* Top Section: Student & Status */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center shadow-sm">
            <User className="w-5 h-5 text-slate-500" />
          </div>
          <div>
            <h4 className="text-[15px] font-bold text-slate-900 tracking-tight leading-none mb-1">
              {booking.studentName}
            </h4>
            <div className="flex items-center gap-1.5 text-slate-400">
              <MapPin className="w-3 h-3" />
              <span className="text-[10px] font-bold uppercase tracking-wider">{booking.facilityName}</span>
            </div>
          </div>
        </div>
        
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-heavy tracking-wide transition-colors ${theme.chip}`}>
          <span className={`w-1 h-1 rounded-full ${theme.dot} animate-pulse`} />
          {theme.label}
        </div>
      </div>

      {/* Bottom Section: Time Slot */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-50 border border-slate-100 p-3 group-hover:bg-blue-50/50 group-hover:border-blue-100 transition-colors">
        {/* Subtle Decorative Background Icon */}
        <Clock className="absolute -right-2 -bottom-2 w-12 h-12 text-slate-200/40 group-hover:text-blue-200/40 transition-colors" />
        
        <div className="relative flex items-center gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center">
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.05em] leading-none mb-1">Schedule</p>
            <p className="text-sm font-bold text-slate-700 tracking-tight">
              {booking.timeSlot}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Action (Visible on Hover) */}
      <button className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-1.5 hover:bg-slate-100 rounded-full transition-all">
        <MoreVertical className="w-4 h-4 text-slate-400" />
      </button>
    </div>
  );
};

export default TodayBookingCard;