import React, { useEffect, useState } from 'react';
import PlayerSearch from './PlayerSearch';
import { ConnectedPlayer } from '../../types';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  facilityId: number;
  facilityName: string;
  oneHourSlots: string[];
  bookedSlots?: string[];
  initialSlot?: string;
  onSubmit: (bookingData: {
    date: string;
    startTime: string;
    endTime: string;
    pointsUsed: number;
    connectedPlayers: ConnectedPlayer[];
    agreeToTerms: boolean;
  }) => void;
}

const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  facilityId,
  facilityName,
  oneHourSlots,
  bookedSlots = [],
  initialSlot,
  onSubmit
}) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState(initialSlot || '');
  const [connectedPlayers, setConnectedPlayers] = useState<ConnectedPlayer[]>([]);
  const [agreed, setAgreed] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const sectionBase =
    'rounded-2xl p-6 border shadow-sm transition-all duration-300';
  const sectionTitle = 'block text-base font-extrabold text-slate-900 uppercase tracking-wide';
  const sectionHint = 'text-xs text-slate-600 font-medium';

  useEffect(() => {
    if (isOpen) {
      setDate(today);
      setSelectedSlot(initialSlot || '');
    }
  }, [isOpen, initialSlot, today]);

  useEffect(() => {
    const isCurrentDay = date === today;
    const normalized = bookedSlots.map((slot) => slot.replace(/\s+/g, ''));
    const selectedIsBooked = isCurrentDay && normalized.includes(selectedSlot.replace(/\s+/g, ''));

    if (selectedSlot && selectedIsBooked) {
      setSelectedSlot('');
    }
  }, [selectedSlot, date, today, bookedSlots]);

  if (!isOpen) return null;

  const isToday = date === today;
  const normalizedBooked = bookedSlots.map((slot) => slot.replace(/\s+/g, ''));
  const slotIsBooked = (slot: string) => isToday && normalizedBooked.includes(slot.replace(/\s+/g, ''));
  const availableSlots = oneHourSlots.filter((slot) => !slotIsBooked(slot));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSlot) {
      alert('Please select a 1-hour slot');
      return;
    }

    if (slotIsBooked(selectedSlot)) {
      alert('This slot is already booked. Please select another slot.');
      return;
    }

    const [startTime, endTime] = selectedSlot.split('-');
    if (!startTime || !endTime) {
      alert('Invalid slot selection.');
      return;
    }
    
    onSubmit({ 
      date, 
      startTime, 
      endTime, 
      pointsUsed: 1,
      connectedPlayers,
      agreeToTerms: agreed
    });
  };

  const handleAddPlayer = (player: ConnectedPlayer) => {
    setConnectedPlayers([...connectedPlayers, player]);
  };

  const handleRemovePlayer = (studentId: number) => {
    setConnectedPlayers(connectedPlayers.filter(p => p.studentId !== studentId));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden border border-orange-200 transform transition-all duration-300 scale-100 hover:scale-[1.005]" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Header with Sports Theme */}
        <div className="sticky top-0 bg-gradient-to-r from-[#0f1f3a] via-[#132746] to-[#1a3257] border-b border-orange-300 px-8 py-6 shadow-lg z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-14 h-14 bg-white/25 border border-white/40 rounded-2xl shadow-lg">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <h2 className="text-3xl font-black text-white uppercase tracking-wide">New Booking</h2>
                <p className="text-orange-100 text-sm font-semibold mt-1 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {facilityName}
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="group flex items-center justify-center w-10 h-10 text-white hover:bg-white/20 rounded-xl transition-all duration-200 hover:scale-110 active:scale-95"
              type="button"
            >
              <svg className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Form Body with Enhanced Styling */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[calc(92vh-120px)] custom-scrollbar bg-white">
          {/* Date Selection Card */}
          <div className={`${sectionBase} bg-white border-orange-200 hover:border-orange-400`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-orange-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <label htmlFor="bookingDate" className={sectionTitle}>
                  Select Date
                </label>
                <p className={sectionHint}>Choose your booking date</p>
              </div>
            </div>
            <select
              id="bookingDate"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-5 py-4 border border-orange-300 bg-white rounded-xl focus:ring-2 focus:ring-orange-300/40 focus:border-orange-500 transition-all duration-200 text-slate-800 font-bold text-base shadow-sm hover:border-orange-400 cursor-pointer"
            >
              <option value="">Choose a date...</option>
              <option value={today}>🗓️ Today ({new Date(today).toLocaleDateString()})</option>
              <option value={tomorrow}>📅 Tomorrow ({new Date(tomorrow).toLocaleDateString()})</option>
            </select>
          </div>

          {/* Time Selection Cards */}
          <div className={`${sectionBase} bg-white border-orange-200 hover:border-orange-400`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-orange-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className={sectionTitle}>Time Slot</h3>
                <p className={sectionHint}>Only 1-hour booking allowed</p>
              </div>
            </div>
            <div className="mb-3 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-[#0f1f3a]">
              Only 1-hour booking allowed. Example: 08:00-09:00
            </div>

            {availableSlots.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {availableSlots.map((slot) => {
                  const selected = selectedSlot === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-3 py-2 rounded-lg border text-sm font-semibold transition-all ${
                        selected
                          ? 'border-orange-600 bg-orange-600 text-white shadow-md'
                          : 'border-orange-300 bg-white text-[#0f1f3a] hover:border-orange-500 hover:bg-orange-50'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm font-semibold text-slate-600">
                No available 1-hour slots for the selected date.
              </p>
            )}

            {selectedSlot && (
              <p className="mt-3 text-sm font-semibold text-[#0f1f3a]">
                Selected slot: <span className="text-orange-600">{selectedSlot}</span>
              </p>
            )}

            {isToday && bookedSlots.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                Showing only available slots for today.
              </p>
            )}
          </div>

          {/* Player Search Section */}
          <div className={`${sectionBase} bg-white border-orange-200 hover:border-orange-400`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-orange-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h3 className={sectionTitle}>Connect Players</h3>
                <p className={sectionHint}>Add teammates to your booking (optional)</p>
              </div>
            </div>
            <PlayerSearch
              facilityId={facilityId}
              selectedPlayers={connectedPlayers}
              onAddPlayer={handleAddPlayer}
              onRemovePlayer={handleRemovePlayer}
            />
          </div>

          {/* Terms Agreement Card */}
          <div className="bg-gradient-to-br from-orange-50 to-white border border-orange-300 rounded-2xl p-6 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-200 rounded-full opacity-25 -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-12 h-12 bg-orange-500 rounded-xl shadow-lg flex-shrink-0 mt-1">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <label className="flex items-start cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    id="termsCheckbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    required
                    className="mt-1 w-6 h-6 text-orange-600 border-2 border-orange-400 rounded-lg focus:ring-4 focus:ring-orange-300 cursor-pointer"
                  />
                  <span className="ml-4 text-sm text-slate-700 leading-relaxed">
                    <span className="font-black text-slate-900 block mb-1">IMPORTANT: Points Deduction Policy</span>
                    I understand that <span className="font-black text-orange-600 bg-orange-100 px-2 py-0.5 rounded">1 hour = 1 point</span> will be deducted from my account and also from all connected players' accounts.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t border-gray-200">
            <button 
              type="button" 
              onClick={onClose}
              className="group flex-1 inline-flex items-center justify-center gap-2 px-8 py-4 bg-white hover:bg-gray-50 text-gray-700 font-bold text-base rounded-xl transition-all duration-300 border border-gray-300 hover:border-gray-400 shadow-md hover:shadow-lg active:scale-95"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={!agreed}
              className="group flex-1 inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-black text-base uppercase tracking-wide rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-xl disabled:hover:from-orange-500 disabled:hover:to-orange-600 hover:scale-105 active:scale-95 disabled:hover:scale-100"
            >
              <svg className="w-6 h-6 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              Confirm Booking
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;
