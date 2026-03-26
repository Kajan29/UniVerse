import React from 'react';
import { Calendar, Clock, Zap, Users, ArrowRight, MapPin, MoreHorizontal } from 'lucide-react';
import { BookingDto } from '../../types';

interface StudentBookingCardProps {
  booking: BookingDto;
}

const STATUS_THEMES: Record<string, { label: string; chip: string; dot: string }> = {
  Approved: { label: 'Confirmed', chip: 'bg-emerald-50 text-emerald-700 border-emerald-100/50', dot: 'bg-emerald-500' },
  Pending: { label: 'In Review', chip: 'bg-amber-50 text-amber-700 border-amber-100/50', dot: 'bg-amber-500' },
  Rejected: { label: 'Declined', chip: 'bg-rose-50 text-rose-700 border-rose-100/50', dot: 'bg-rose-500' },
  Completed: { label: 'Past', chip: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  Cancelled: { label: 'Void', chip: 'bg-gray-50 text-gray-500 border-gray-100', dot: 'bg-gray-400' },
};

const StudentBookingCard: React.FC<StudentBookingCardProps> = ({ booking }) => {
  const theme = STATUS_THEMES[booking.status] || STATUS_THEMES.Cancelled;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    
    return isToday ? 'Today' : d.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="group relative transition-all duration-500 ease-out">
      {/* Background Glow Effect (Hover) */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-[2rem] opacity-0 group-hover:opacity-15 blur-xl transition duration-500" />
      
      <div className="relative bg-white border border-slate-200/60 rounded-[1.75rem] overflow-hidden hover:border-blue-200 transition-colors duration-300 shadow-sm hover:shadow-md">
        
        {/* Top Header Section */}
        <div className="p-6 pb-0">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-[0.15em]">On-Campus Facility</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight leading-tight">
                {booking.facilityName}
              </h3>
            </div>
            <button className="p-2 hover:bg-slate-50 rounded-full transition-colors">
              <MoreHorizontal className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          {/* Status Badge */}
          <div className={`mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-heavy tracking-wide ${theme.chip}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${theme.dot} shadow-sm animate-pulse`} />
            {theme.label}
          </div>
        </div>

        {/* Info Grid */}
        <div className="px-6 py-6 grid grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-1 w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100/50">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Date</p>
              <p className="text-sm font-bold text-slate-700">{formatDate(booking.bookingDate)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="mt-1 w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100/50">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Slot</p>
              <p className="text-sm font-bold text-slate-700">{booking.startTime}</p>
            </div>
          </div>
        </div>

        {/* Footer / Connected Students */}
        <div className="mx-6 mb-6 p-4 rounded-2xl bg-slate-50/50 border border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-7 h-7 rounded-full border-2 border-white bg-slate-200 overflow-hidden ring-1 ring-slate-100">
                  <div className="w-full h-full bg-gradient-to-br from-slate-300 to-slate-400" />
                </div>
              ))}
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-500 tracking-wide">
                {(booking.connectedPlayers?.length || 0) > 0 ? `${booking.connectedPlayers.length} Joined` : 'Booked Solo'}
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[220px]">
                By {(booking as any).studentName || booking.mainStudentName || 'Student'}
                {booking.connectedPlayers?.length
                  ? ` | Joined: ${booking.connectedPlayers.slice(0, 2).map((p: any) => p.name || p.studentName || 'Player').join(', ')}${booking.connectedPlayers.length > 2 ? ` +${booking.connectedPlayers.length - 2}` : ''}`
                  : ''}
              </p>
            </div>
          </div>
          
          <button className="flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-700 transition-all group/btn">
            Detail
            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Point/Credit Indicator (Sits at the bottom) */}
        <div className="h-1.5 w-full bg-slate-100 flex">
            <div 
              className="h-full bg-blue-500 transition-all duration-1000" 
              style={{ width: `${Math.min((booking.pointsUsed / 100) * 100, 100)}%` }}
            />
        </div>
      </div>
    </div>
  );
};

export default StudentBookingCard;