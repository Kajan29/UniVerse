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
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden border border-gray-200 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 px-8 py-6 border-b border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Create New Booking</h2>
              <p className="text-blue-100 text-sm flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                {facilityName}
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex items-center justify-center w-10 h-10 text-white hover:bg-white/20 rounded-lg transition-colors"
              type="button"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Date Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">
              Booking Date <span className="text-red-500">*</span>
            </label>
            <select
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all cursor-pointer"
            >
              <option value="">Select a date</option>
              <option value={today}>Today ({new Date(today).toLocaleDateString()})</option>
              <option value={tomorrow}>Tomorrow ({new Date(tomorrow).toLocaleDateString()})</option>
            </select>
          </div>

          {/* Time Slot Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-gray-900">
                Time Slot <span className="text-red-500">*</span>
              </label>
              <span className="text-xs text-gray-500">1-hour slots only</span>
            </div>

            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-700 font-medium">
                ℹ️ Only 1-hour bookings are allowed (e.g., 08:00-09:00)
              </p>
            </div>

            {availableSlots.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {availableSlots.map((slot) => {
                  const selected = selectedSlot === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-3 py-3 rounded-lg border-2 text-sm font-semibold transition-all ${
                        selected
                          ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-blue-500 hover:bg-blue-50'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 border border-gray-200 rounded-lg">
                <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium text-gray-600">
                  No available slots for the selected date
                </p>
              </div>
            )}

            {selectedSlot && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-700 font-semibold">
                  ✓ Selected: <span className="font-bold">{selectedSlot}</span>
                </p>
              </div>
            )}
          </div>

          {/* Player Search */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">
              Connect Players (Optional)
            </label>
            <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg">
              <PlayerSearch
                facilityId={facilityId}
                selectedPlayers={connectedPlayers}
                onAddPlayer={handleAddPlayer}
                onRemovePlayer={handleRemovePlayer}
              />
            </div>
          </div>

          {/* Terms Agreement */}
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6">
            <label className="flex items-start cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                className="mt-1 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
              />
              <span className="ml-3 text-sm text-gray-700 leading-relaxed">
                <span className="font-semibold text-gray-900 block mb-1">
                  Agreement Required
                </span>
                I understand that <span className="font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded">1 hour = 1 point</span> will be deducted from my account and from all connected players' accounts upon booking confirmation.
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-white hover:bg-gray-50 text-gray-700 font-semibold rounded-lg border-2 border-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!agreed || !selectedSlot}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 shadow-md hover:shadow-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;
