import React, { useEffect, useState, useMemo } from 'react';
import PlayerSearch from './PlayerSearch';
import { ConnectedPlayer } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  facilityName: string;
  facilityId: number;
  oneHourSlots: string[];
  blockedSlotsByDate?: Record<string, string[]>;
  blockedReasonsByDate?: Record<string, Record<string, string>>;
  initialSlot?: string;
  onSubmit: (data: any) => void;
}

const BookingModal: React.FC<Props> = ({
  isOpen, onClose, facilityName, facilityId, 
  oneHourSlots, blockedSlotsByDate = {}, blockedReasonsByDate = {}, initialSlot, onSubmit 
}) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlots, setSelectedSlots] = useState<string[]>(initialSlot ? [initialSlot] : []);
  const [players, setPlayers] = useState<ConnectedPlayer[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [selectionError, setSelectionError] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const availableSlots = useMemo(() => {
    const normalizedBooked = (blockedSlotsByDate[date] || []).map(s => s.replace(/\s/g, ''));
    const reasonMap = blockedReasonsByDate[date] || {};
    const nowPlusOneHour = new Date(Date.now() + 60 * 60 * 1000);
    const selectedDate = new Date(`${date}T00:00:00`);
    const isToday = selectedDate.toDateString() === new Date().toDateString();

    return oneHourSlots.map(slot => ({
      time: slot,
      isTaken: (() => {
        const [startTime] = slot.split('-');
        const slotStart = new Date(`${date}T${startTime}:00`);
        const blockedByLeadTime = isToday && slotStart < nowPlusOneHour;
        return normalizedBooked.includes(slot.replace(/\s/g, '')) || blockedByLeadTime;
      })(),
      reason: (() => {
        const [startTime] = slot.split('-');
        const slotStart = new Date(`${date}T${startTime}:00`);
        if (isToday && slotStart < nowPlusOneHour) {
          return 'Must be booked at least 1 hour in advance';
        }
        return reasonMap[slot] || 'Not available';
      })(),
    }));
  }, [date, blockedSlotsByDate, blockedReasonsByDate, oneHourSlots]);

  const getSlotStartHour = (slot: string) => Number(slot.slice(0, 2));

  const areContiguous = (slots: string[]) => {
    if (slots.length <= 1) return true;
    const sortedHours = slots.map(getSlotStartHour).sort((a, b) => a - b);
    for (let i = 1; i < sortedHours.length; i++) {
      if (sortedHours[i] - sortedHours[i - 1] !== 1) return false;
    }
    return true;
  };

  useEffect(() => {
    if (!selectedSlots.length) return;

    const takenSlots = new Set((blockedSlotsByDate[date] || []).map(s => s.replace(/\s/g, '')));
    const next = selectedSlots.filter((slot) => !takenSlots.has(slot.replace(/\s/g, '')));
    if (next.length !== selectedSlots.length) {
      setSelectedSlots(next);
    }
  }, [date, blockedSlotsByDate, selectedSlots]);

  useEffect(() => {
    setSelectedSlots([]);
    setSelectionError('');
  }, [date]);

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedSlots(initialSlot ? [initialSlot] : []);
    setSelectionError('');
  }, [isOpen, initialSlot]);

  if (!isOpen) return null;

  const handleBook = () => {
    if (!selectedSlots.length) return;
    setIsProcessing(true);
    setTimeout(() => {
      const sortedSlots = [...selectedSlots].sort((a, b) => getSlotStartHour(a) - getSlotStartHour(b));
      const [start] = sortedSlots[0].split('-');
      const [, end] = sortedSlots[sortedSlots.length - 1].split('-');
      onSubmit({ 
        date, 
        startTime: start, 
        endTime: end, 
        pointsUsed: sortedSlots.length,
        connectedPlayerIds: players.map((p) => p.studentId),
        agreeToTerms: agreedToTerms 
      });
      setIsProcessing(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-orange-950/20 backdrop-blur-md animate-in fade-in duration-300">
      
      {/* Main Container - Sporty Premium Orange Aesthetic */}
      <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-[0_25px_60px_-15px_rgba(234,88,12,0.2)] border border-orange-100 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header - Clean with Orange Accents */}
        <div className="px-8 pt-10 pb-6 bg-white relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 via-orange-600 to-orange-400" />
          
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
                <span className="text-orange-600 text-[10px] font-black uppercase tracking-[0.3em]">Live Booking</span>
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">{facilityName}</h2>
              <p className="text-slate-400 text-[11px] font-bold uppercase tracking-[0.2em]">Select Session Details</p>
            </div>
            
            <button 
              onClick={onClose}
              className="p-3 rounded-2xl bg-orange-50 text-orange-600 hover:bg-orange-100 transition-all active:scale-90"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="px-8 py-4 overflow-y-auto space-y-10 custom-scrollbar">
          
          {/* Section: Date */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Choose Date</h3>
            <div className="flex gap-3">
              {[ {v: today, l: 'Today'}, {v: tomorrow, l: 'Tomorrow'} ].map(d => (
                <button 
                  key={d.v}
                  onClick={() => setDate(d.v)}
                  className={`flex-1 py-4 px-4 rounded-2xl font-bold transition-all border-2 ${
                    date === d.v 
                    ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-200' 
                    : 'bg-white border-slate-100 text-slate-500 hover:border-orange-200 hover:text-orange-600'
                  }`}
                >
                  <span className="block text-[10px] uppercase opacity-80 mb-0.5">{d.l}</span>
                  <span className="text-base tracking-tight">
                    {new Date(d.v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Section: Slots */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Select Time</h3>
            <p className="text-[11px] text-slate-500 px-1">Multiple contiguous slots select செய்யலாம்.</p>
            <p className="text-[11px] text-slate-500 px-1">Start time must be at least 1 hour from now.</p>
            <div className="grid grid-cols-3 gap-2">
              {availableSlots.map(({time, isTaken, reason}) => (
                <button
                  key={time}
                  disabled={isTaken}
                  title={isTaken ? reason : 'Available'}
                  onClick={() => {
                    if (isTaken) return;

                    setSelectionError('');
                    const exists = selectedSlots.includes(time);
                    if (exists) {
                      setSelectedSlots(selectedSlots.filter((s) => s !== time));
                      return;
                    }

                    const next = [...selectedSlots, time];
                    if (!areContiguous(next)) {
                      setSelectionError('Contiguous (continue) time slots மட்டும் select செய்யலாம்.');
                      return;
                    }

                    setSelectedSlots(next);
                  }}
                  className={`py-3 rounded-xl text-xs font-black transition-all border-2 ${
                    selectedSlots.includes(time)
                      ? 'bg-orange-50 border-orange-500 text-orange-700' 
                      : isTaken 
                      ? 'bg-slate-50 border-transparent text-slate-300 cursor-not-allowed' 
                      : 'bg-white border-slate-100 text-slate-600 hover:border-orange-400'
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
            {selectionError && <p className="text-xs text-rose-600 px-1">{selectionError}</p>}
          </div>

          {/* Section: Squad */}
          <div className="space-y-4 pt-2">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Add Connected Students</h3>
              <div className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 text-[9px] font-black uppercase">Optional</div>
            </div>
            <div className="bg-orange-50/30 border-2 border-dashed border-orange-100 rounded-[2rem] p-2">
              <PlayerSearch
                facilityId={facilityId}
                selectedPlayers={players}
                onAddPlayer={(p) => setPlayers([...players, p])}
                onRemovePlayer={(id) => setPlayers(players.filter(x => x.studentId !== id))}
              />
            </div>
          </div>

          {/* Section: Terms & Conditions */}
          <div className="pt-4 pb-2">
            <label className={`flex items-start gap-3 p-4 rounded-2xl border-2 transition-all cursor-pointer ${agreedToTerms ? 'border-orange-500 bg-orange-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}>
              <div className="pt-0.5">
                <input 
                  type="checkbox" 
                  className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                />
              </div>
              <div className="space-y-1">
                <h4 className={`text-[10px] font-black uppercase tracking-widest ${agreedToTerms ? 'text-orange-600' : 'text-slate-400'}`}>Terms & Conditions</h4>
                <p className={`text-xs font-medium leading-relaxed ${agreedToTerms ? 'text-orange-800' : 'text-slate-500'}`}>
                  I understand that connecting with another student will deduct <strong className="font-bold">1 point per hour</strong>. If connected students are invited, the booking stays pending and is approved only after they accept within 5 minutes.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 bg-white border-t border-slate-50">
          <div className="flex justify-between items-center mb-6">
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Total Cost</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-slate-900">{selectedSlots.length || 0}.0</span>
                <span className="text-sm font-bold text-orange-600 uppercase">Credits</span>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-tighter">
                Secure Process
              </span>
            </div>
          </div>
          
          <button
            disabled={!selectedSlots.length || !agreedToTerms || isProcessing}
            onClick={handleBook}
            className="w-full py-5 bg-gradient-to-r from-orange-500 to-orange-600 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none text-white font-black text-sm uppercase tracking-[0.25em] rounded-2xl transition-all shadow-xl shadow-orange-200 hover:shadow-orange-300 hover:scale-[1.01] active:scale-[0.98] flex items-center justify-center gap-3"
          >
            {isProcessing ? (
              <div className="h-5 w-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>{players.length > 0 ? 'Send Invite Request' : 'Confirm Session'}</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;