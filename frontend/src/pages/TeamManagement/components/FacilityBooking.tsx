import { useEffect, useMemo, useState } from 'react';
import { 
  Clock, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  History, 
  Plus, 
  Info,
  ChevronRight,
  ArrowRight,
  Zap
} from 'lucide-react';
import type { FacilityOption, TeamBooking, TeamMatch } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';
import PanelCard from './ui/PanelCard';
import PrimaryButton from './ui/PrimaryButton';

interface Props {
  teamId: number;
  userId: number;
  sportType: string;
  matches: TeamMatch[];
  facilities: FacilityOption[];
  bookings: TeamBooking[];
  selectedMatchId?: number;
  onBooked: () => void;
}

export default function FacilityBooking({ teamId, userId, sportType, matches, facilities, bookings, selectedMatchId, onBooked }: Props) {
  const pendingMatches = useMemo(() => matches.filter((m) => m.status === 'Pending Booking' && m.createdByUserId === userId), [matches, userId]);
  const pendingBookings = useMemo(() => bookings.filter((b) => b.status === 'Pending'), [bookings]);
  const approvedBookings = useMemo(() => bookings.filter((b) => b.status === 'Approved'), [bookings]);
  const rejectedBookings = useMemo(() => bookings.filter((b) => b.status === 'Rejected'), [bookings]);
  
  const slotOptions = useMemo(() => {
    return Array.from({ length: 14 }, (_, index) => {
      const hour = 8 + index;
      return `${hour.toString().padStart(2, '0')}:00-${(hour + 1).toString().padStart(2, '0')}:00`;
    });
  }, []);

  const [payload, setPayload] = useState({
    matchId: selectedMatchId || 0,
    facilityId: 0,
    date: '',
  });
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [blockedReasonBySlot, setBlockedReasonBySlot] = useState<Record<string, string>>({});
  const [editingBookingId, setEditingBookingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const toDateInputValue = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
  };

  const blockedSet = useMemo(() => new Set(Object.keys(blockedReasonBySlot)), [blockedReasonBySlot]);
  const getSlotStartHour = (slot: string) => Number(slot.slice(0, 2));

  const areContiguous = (slots: string[]) => {
    if (slots.length <= 1) return true;
    const sortedHours = slots.map(getSlotStartHour).sort((a, b) => a - b);
    for (let i = 1; i < sortedHours.length; i++) {
      if (sortedHours[i] - sortedHours[i - 1] !== 1) return false;
    }
    return true;
  };

  const buildSlotsFromRange = (startTime: string, endTime: string) => {
    const startHour = Number(startTime.slice(0, 2));
    const endHour = Number(endTime.slice(0, 2));
    if (Number.isNaN(startHour) || Number.isNaN(endHour) || endHour <= startHour) return [];
    const slots: string[] = [];
    for (let hour = startHour; hour < endHour; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00-${(hour + 1).toString().padStart(2, '0')}:00`);
    }
    return slots;
  };

  useEffect(() => {
    const loadAvailability = async () => {
      if (!payload.facilityId || !payload.date) {
        setBlockedReasonBySlot({});
        return;
      }
      try {
        const data = await teamManagementService.getFacilityAvailability({
          facilityId: payload.facilityId,
          date: payload.date,
          actorUserId: userId,
          teamId,
        });
        const reasonMap: Record<string, string> = {};
        data.blockedSlots.forEach((slot) => {
          const key = `${slot.startTime.slice(0, 5)}-${slot.endTime.slice(0, 5)}`;
          reasonMap[key] = slot.blockReason;
        });
        setBlockedReasonBySlot(reasonMap);
      } catch {
        setBlockedReasonBySlot({});
      }
    };
    loadAvailability();
  }, [payload.facilityId, payload.date, userId, teamId]);

  return (
    <div className="space-y-8 pb-10">
      <PanelCard 
        title="Reservation Desk" 
        subtitle="Configure team facility access and time windows"
        rightAction={
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-amber-50 rounded-full border border-amber-100">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Live System</span>
          </div>
        }
      >
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Sport Discipline</label>
            <div className="relative">
              <input className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 text-slate-900 font-bold text-sm" value={sportType} disabled />
              <Zap size={14} className="absolute right-4 top-3.5 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Linked Match</label>
            <select 
              className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white text-slate-900 font-bold text-sm focus:ring-2 focus:ring-amber-500/20 outline-none transition-all" 
              value={payload.matchId} 
              onChange={(e) => setPayload({ ...payload, matchId: Number(e.target.value) })}
            >
              <option value={0}>Select Match Event</option>
              {pendingMatches.map((m) => (
                <option key={m.id} value={m.id}>{m.matchTitle}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Venue</label>
            <select 
              className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white text-slate-900 font-bold text-sm focus:ring-2 focus:ring-amber-500/20 outline-none transition-all" 
              value={payload.facilityId} 
              onChange={(e) => setPayload({ ...payload, facilityId: Number(e.target.value) })}
            >
              <option value={0}>Select Facility</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Event Date</label>
            <input 
              className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-white text-slate-900 font-bold text-sm focus:ring-2 focus:ring-amber-500/20 outline-none transition-all" 
              type="date" 
              value={payload.date} 
              onChange={(e) => setPayload({ ...payload, date: e.target.value })} 
            />
          </div>
        </div>

        {/* TIME SLOT SELECTOR */}
        <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
              <Clock size={16} className="text-amber-500" />
              Available Time Windows
            </h3>
            <span className="text-[10px] font-bold text-slate-400">Max 4 Contiguous Hours</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {slotOptions.map((slot) => {
              const isBlocked = blockedSet.has(slot);
              const isSelected = selectedSlots.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => {
                    if (isBlocked) return;
                    setError('');
                    const exists = selectedSlots.includes(slot);
                    if (exists) {
                      setSelectedSlots(selectedSlots.filter((s) => s !== slot));
                      return;
                    }
                    const next = [...selectedSlots, slot];
                    if (!areContiguous(next)) {
                      setError('Please select sequential time slots.');
                      return;
                    }
                    if (next.length > 4) {
                      setError('Exceeds 4-hour limit.');
                      return;
                    }
                    setSelectedSlots(next);
                  }}
                  className={`py-3 px-2 rounded-xl text-[11px] font-bold border-2 transition-all ${
                    isSelected
                      ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-200'
                      : isBlocked
                      ? 'bg-slate-100 border-transparent text-slate-300 cursor-not-allowed italic'
                      : 'bg-white border-slate-100 text-slate-600 hover:border-amber-500 hover:text-amber-600'
                  }`}
                >
                  {slot.replace(':00', '')}
                </button>
              );
            })}
          </div>
          
          <div className="mt-4 flex items-center justify-between px-1">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Selected: {selectedSlots.length}hr</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-slate-200" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Unavailable</span>
              </div>
            </div>
            {error && <p className="text-[10px] font-black text-rose-600 uppercase italic animate-pulse">{error}</p>}
          </div>
        </div>

        <div className="flex justify-between items-center pt-2">
          <div className="flex items-center gap-2 text-amber-600">
             {success && <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 text-emerald-700 text-xs font-bold">
               <CheckCircle2 size={14} /> {success}
             </div>}
          </div>
          <div className="flex items-center gap-3">
            {editingBookingId && (
              <button
                className="px-6 py-2.5 rounded-xl text-xs font-bold border-2 border-slate-100 text-slate-500 hover:bg-slate-50 transition-all"
                onClick={() => {
                  setEditingBookingId(null);
                  setPayload({ matchId: 0, facilityId: 0, date: '' });
                  setSelectedSlots([]);
                  setError('');
                  setSuccess('');
                }}
              >
                Cancel Edit
              </button>
            )}
            <PrimaryButton
              variant="orange"
              className="px-8 py-3 rounded-xl"
              onClick={async () => {
                if (!payload.matchId || !payload.facilityId || !payload.date) {
                  setError('Incomplete form: Select match, venue, and date.');
                  return;
                }
                if (!selectedSlots.length) {
                  setError('Select at least one time window.');
                  return;
                }
                setError('');
                setSuccess('');
                try {
                  const sortedSlots = [...selectedSlots].sort((a, b) => getSlotStartHour(a) - getSlotStartHour(b));
                  const startTime = sortedSlots[0].split('-')[0] + ':00';
                  const endTime = sortedSlots[sortedSlots.length - 1].split('-')[1] + ':00';

                  if (editingBookingId) {
                    await teamManagementService.changePendingBookingRequest(editingBookingId, {
                      actorUserId: userId,
                      facilityId: payload.facilityId,
                      date: payload.date,
                      startTime,
                      endTime,
                    });
                    setSuccess('Reservation updated.');
                    setEditingBookingId(null);
                  } else {
                    await teamManagementService.createBookingRequest({
                      actorUserId: userId,
                      teamId,
                      matchId: payload.matchId,
                      facilityId: payload.facilityId,
                      date: payload.date,
                      startTime,
                      endTime,
                    });
                    setSuccess('Request Sent. Awaiting Approval.');
                  }
                  setSelectedSlots([]);
                  onBooked();
                } catch (err: any) {
                  setError(err?.response?.data?.message || 'Transaction failed.');
                }
              }}
            >
              {editingBookingId ? 'Commit Changes' : 'Confirm Reservation'}
            </PrimaryButton>
          </div>
        </div>
      </PanelCard>

      {/* STATUS GRIDS */}
      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* PENDING SECTION */}
        <div className="space-y-4">
          <SectionHeader title="Pending Approval" icon={<Clock className="text-amber-500" />} count={pendingBookings.length} />
          <div className="space-y-3">
            {pendingBookings.map((b) => (
              <BookingStatusCard 
                key={b.id} 
                booking={b} 
                variant="pending" 
                onAction={() => {
                  setEditingBookingId(b.id);
                  setPayload({ matchId: b.matchId || 0, facilityId: b.facilityId, date: toDateInputValue(b.date) });
                  setSelectedSlots(buildSlotsFromRange(b.startTime, b.endTime));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
            {pendingBookings.length === 0 && <EmptyState text="No active requests" />}
          </div>
        </div>

        {/* APPROVED SECTION */}
        <div className="space-y-4">
          <SectionHeader title="Approved Sessions" icon={<CheckCircle2 className="text-emerald-500" />} count={approvedBookings.length} />
          <div className="space-y-3">
            {approvedBookings.map((b) => (
              <BookingStatusCard key={b.id} booking={b} variant="approved" />
            ))}
            {approvedBookings.length === 0 && <EmptyState text="No confirmed sessions" />}
          </div>
        </div>

        {/* REJECTED SECTION */}
        <div className="space-y-4">
          <SectionHeader title="Declined History" icon={<XCircle className="text-rose-500" />} count={rejectedBookings.length} />
          <div className="space-y-3">
            {rejectedBookings.map((b) => (
              <BookingStatusCard key={b.id} booking={b} variant="rejected" />
            ))}
            {rejectedBookings.length === 0 && <EmptyState text="No declined records" />}
          </div>
        </div>

      </div>
    </div>
  );
}

// --- SUB-COMPONENTS FOR CLEANER UI ---

const SectionHeader = ({ title, icon, count }: { title: string, icon: any, count: number }) => (
  <div className="flex items-center justify-between px-1">
    <div className="flex items-center gap-2">
      {icon}
      <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.15em]">{title}</h3>
    </div>
    <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{count}</span>
  </div>
);

const BookingStatusCard = ({ booking, variant, onAction }: { booking: TeamBooking, variant: 'pending' | 'approved' | 'rejected', onAction?: () => void }) => {
  const styles = {
    pending: "border-amber-100 bg-white hover:border-amber-300",
    approved: "border-emerald-100 bg-emerald-50/20",
    rejected: "border-rose-100 bg-white opacity-80"
  };

  return (
    <div className={`border rounded-2xl p-4 transition-all ${styles[variant]} group`}>
      <div className="flex justify-between items-start mb-2">
        <p className="text-sm font-bold text-slate-900 leading-tight">{booking.facilityName}</p>
        {variant === 'pending' && (
          <button onClick={onAction} className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:bg-orange-500 hover:text-white transition-all">
            <ArrowRight size={14} />
          </button>
        )}
      </div>
      <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-3">
         <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(booking.date).toLocaleDateString()}</span>
         <span className="flex items-center gap-1"><Clock size={12} /> {booking.startTime.slice(0, 5)}-{booking.endTime.slice(0, 5)}</span>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-slate-50">
        <span className="text-[10px] font-bold text-slate-500 truncate max-w-[140px] italic">{booking.matchTitle}</span>
        {booking.rejectionReason && variant === 'rejected' && (
           <div className="flex items-center gap-1 text-[9px] text-rose-600 font-bold uppercase">
             <AlertCircle size={10} /> Rejected
           </div>
        )}
      </div>
    </div>
  );
};

const EmptyState = ({ text }: { text: string }) => (
  <div className="py-10 text-center border-2 border-dashed border-slate-100 rounded-2xl">
    <p className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">{text}</p>
  </div>
);