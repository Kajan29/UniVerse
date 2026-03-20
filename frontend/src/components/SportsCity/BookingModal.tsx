import React, { useState } from 'react';
import PlayerSearch from './PlayerSearch';
import { ConnectedPlayer } from '../../types';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  facilityId: number;
  facilityName: string;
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
  onSubmit
}) => {
  const [date, setDate] = useState('');
  const [startHour, setStartHour] = useState('');
  const [startMinute, setStartMinute] = useState('');
  const [endHour, setEndHour] = useState('');
  const [endMinute, setEndMinute] = useState('');
  const [connectedPlayers, setConnectedPlayers] = useState<ConnectedPlayer[]>([]);
  const [agreed, setAgreed] = useState(false);

  if (!isOpen) return null;

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const startHourOptions = Array.from({ length: 14 }, (_, i) => (i + 8).toString().padStart(2, '0'));
  const endHourOptions = Array.from({ length: 15 }, (_, i) => (i + 8).toString().padStart(2, '0'));
  const minuteOptions = ['00', '30'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const startTime = `${startHour}:${startMinute}`;
    const endTime = `${endHour}:${endMinute}`;
    
    // Calculate points used (1 point per hour)
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    if (endMinutes <= startMinutes) {
      alert('End time must be after start time');
      return;
    }

    const durationHours = (endMinutes - startMinutes) / 60;
    const pointsUsed = Math.ceil(durationHours); // Round up to nearest hour
    
    onSubmit({ 
      date, 
      startTime, 
      endTime, 
      pointsUsed,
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden border-2 border-orange-200 transform transition-all duration-300 scale-100 hover:scale-[1.01]" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Header with Sports Theme */}
        <div className="sticky top-0 bg-gradient-to-r from-orange-500 via-red-500 to-pink-600 px-8 py-6 shadow-lg z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-14 h-14 bg-white/30 backdrop-blur-sm rounded-2xl shadow-lg">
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
        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[calc(92vh-120px)] custom-scrollbar">
          {/* Date Selection Card */}
          <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 border-2 border-orange-200 shadow-sm hover:border-orange-400 transition-all duration-300">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-orange-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <label htmlFor="bookingDate" className="block text-base font-black text-gray-900 uppercase tracking-wide">
                  Select Date
                </label>
                <p className="text-xs text-gray-600 font-semibold">Choose your booking date</p>
              </div>
            </div>
            <select
              id="bookingDate"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-5 py-4 border-2 border-orange-300 bg-white rounded-xl focus:ring-4 focus:ring-orange-200 focus:border-orange-500 transition-all duration-200 text-gray-900 font-bold text-base shadow-sm hover:border-orange-400 cursor-pointer"
            >
              <option value="">Choose a date...</option>
              <option value={today}>🗓️ Today ({new Date(today).toLocaleDateString()})</option>
              <option value={tomorrow}>📅 Tomorrow ({new Date(tomorrow).toLocaleDateString()})</option>
            </select>
          </div>

          {/* Time Selection Cards */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200 shadow-sm hover:border-green-400 transition-all duration-300">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-green-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="block text-base font-black text-gray-900 uppercase tracking-wide">Time Slot</h3>
                <p className="text-xs text-gray-600 font-semibold">Pick your start and end time</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="startTime" className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Start Time
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    id="startTime"
                    value={startHour}
                    onChange={(e) => setStartHour(e.target.value)}
                    required
                    className="w-full px-4 py-3 border-2 border-green-300 bg-white rounded-xl focus:ring-4 focus:ring-green-200 focus:border-green-500 transition-all duration-200 text-gray-900 font-bold shadow-sm hover:border-green-400 cursor-pointer"
                  >
                    <option value="">Hour</option>
                    {startHourOptions.map(hour => (
                      <option key={`start-hour-${hour}`} value={hour}>{hour}</option>
                    ))}
                  </select>
                  <select
                    value={startMinute}
                    onChange={(e) => setStartMinute(e.target.value)}
                    required
                    className="w-full px-4 py-3 border-2 border-green-300 bg-white rounded-xl focus:ring-4 focus:ring-green-200 focus:border-green-500 transition-all duration-200 text-gray-900 font-bold shadow-sm hover:border-green-400 cursor-pointer"
                  >
                    <option value="">Min</option>
                    {minuteOptions.map(minute => (
                      <option key={`start-minute-${minute}`} value={minute}>{minute}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="endTime" className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  End Time
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    id="endTime"
                    value={endHour}
                    onChange={(e) => setEndHour(e.target.value)}
                    required
                    className="w-full px-4 py-3 border-2 border-green-300 bg-white rounded-xl focus:ring-4 focus:ring-green-200 focus:border-green-500 transition-all duration-200 text-gray-900 font-bold shadow-sm hover:border-green-400 cursor-pointer"
                  >
                    <option value="">Hour</option>
                    {endHourOptions.map(hour => (
                      <option key={`end-hour-${hour}`} value={hour}>{hour}</option>
                    ))}
                  </select>
                  <select
                    value={endMinute}
                    onChange={(e) => setEndMinute(e.target.value)}
                    required
                    className="w-full px-4 py-3 border-2 border-green-300 bg-white rounded-xl focus:ring-4 focus:ring-green-200 focus:border-green-500 transition-all duration-200 text-gray-900 font-bold shadow-sm hover:border-green-400 cursor-pointer"
                  >
                    <option value="">Min</option>
                    {minuteOptions.map(minute => (
                      <option key={`end-minute-${minute}`} value={minute}>{minute}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Player Search Section */}
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-6 border-2 border-purple-200 shadow-sm hover:border-purple-400 transition-all duration-300">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-10 h-10 bg-purple-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h3 className="block text-base font-black text-gray-900 uppercase tracking-wide">Connect Players</h3>
                <p className="text-xs text-gray-600 font-semibold">Add teammates to your booking (optional)</p>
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
          <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border-2 border-yellow-300 rounded-2xl p-6 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-200 rounded-full opacity-20 -mr-16 -mt-16"></div>
            <div className="relative">
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-12 h-12 bg-yellow-500 rounded-xl shadow-lg flex-shrink-0 mt-1">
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
                    className="mt-1 w-6 h-6 text-orange-600 border-3 border-yellow-400 rounded-lg focus:ring-4 focus:ring-yellow-300 cursor-pointer"
                  />
                  <span className="ml-4 text-sm text-gray-800 leading-relaxed">
                    <span className="font-black text-gray-900 block mb-1">IMPORTANT: Points Deduction Policy</span>
                    I understand that <span className="font-black text-orange-600 bg-orange-100 px-2 py-0.5 rounded">1 hour = 1 point</span> will be deducted from my account and also from all connected players' accounts.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t-2 border-gray-200">
            <button 
              type="button" 
              onClick={onClose}
              className="group flex-1 inline-flex items-center justify-center gap-2 px-8 py-4 bg-white hover:bg-gray-50 text-gray-700 font-bold text-base rounded-xl transition-all duration-300 border-2 border-gray-300 hover:border-gray-400 shadow-md hover:shadow-lg active:scale-95"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={!agreed}
              className="group flex-1 inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-orange-500 via-red-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 text-white font-black text-base uppercase tracking-wide rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-xl disabled:hover:from-orange-500 disabled:hover:to-pink-600 hover:scale-105 active:scale-95 disabled:hover:scale-100"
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
