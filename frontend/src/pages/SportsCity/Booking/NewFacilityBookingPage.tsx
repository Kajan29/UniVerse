import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../services/api';
import { sportsCityBookingService } from '../../../services/sportsCityBookingService';
import { useAuth } from '../../../context/AuthContext';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';
import PointsSummaryCard from '../../../components/SportsCity/PointsSummaryCard';
import BookingModal from '../../../components/SportsCity/BookingModal';
import StudentBookingCard from '../../../components/SportsCity/StudentBookingCard';
import TodayBookingCard from '../../../components/SportsCity/TodayBookingCard';
import { BookingDto, ConnectedPlayer, Facility, StudentPoints, TodayBooking } from '../../../types';

const NewFacilityBookingPage: React.FC = () => {
  const { facilityId } = useParams<{ facilityId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [facility, setFacility] = useState<Facility | null>(null);
  const [studentPoints, setStudentPoints] = useState<StudentPoints | null>(null);
  const [studentBookings, setStudentBookings] = useState<BookingDto[]>([]);
  const [todayBookings, setTodayBookings] = useState<TodayBooking[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (facilityId && user) {
      fetchAllData();
    }
  }, [facilityId, user]);

  const facilityBookings = useMemo(
    () => studentBookings.filter((booking) => booking.facilityId === parseInt(facilityId || '0', 10)),
    [studentBookings, facilityId]
  );

  const fetchAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchFacility(), fetchStudentPoints(), fetchStudentBookings(), fetchTodayBookings()]);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFacility = async () => {
    const response = await api.get<Facility>(`/facilities/${facilityId}`);
    setFacility(response.data);
  };

  const fetchStudentPoints = async () => {
    if (!user?.id || !facilityId) return;
    const points = await sportsCityBookingService.getStudentPoints(user.id, parseInt(facilityId, 10));
    setStudentPoints({
      studentId: points.studentId,
      studentName: points.studentName,
      studentEmail: points.studentEmail,
      monthlyPoints: points.monthlyPoints ?? points.totalPoints ?? 10,
      usedPoints: points.usedPoints ?? points.pointsUsed ?? 0,
      remainingPoints: points.remainingPoints
    });
  };

  const fetchStudentBookings = async () => {
    if (!user?.id) return;
    const bookings = await sportsCityBookingService.getStudentBookings(user.id);
    const mappedBookings = bookings.map((booking) => ({
      id: booking.id,
      facilityId: booking.facilityId,
      facilityName: booking.facilityName,
      mainStudentId: booking.studentId,
      mainStudentName: booking.studentName,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status as 'Pending' | 'Cancelled' | 'Completed' | 'Approved' | 'Rejected',
      totalHours: calculateHours(booking.startTime, booking.endTime),
      pointsUsed: booking.pointsUsed,
      sportType: booking.sportType,
      connectedPlayers: booking.connectedPlayers.map((cp) => ({
        studentId: cp.playerId,
        studentName: cp.name,
        availablePoints: cp.availablePoints
      })),
      createdAt: booking.createdAt
    }));
    setStudentBookings(mappedBookings);
  };

  const fetchTodayBookings = async () => {
    const bookings = await sportsCityBookingService.getTodayBookings();
    setTodayBookings(bookings);
  };

  const calculateHours = (startTime: string, endTime: string): number => {
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    return (endMinutes - startMinutes) / 60;
  };

  const handleBookingSubmit = async (bookingData: {
    date: string;
    startTime: string;
    endTime: string;
    pointsUsed: number;
    connectedPlayers: ConnectedPlayer[];
    agreeToTerms: boolean;
  }) => {
    try {
      if (!user?.id || !facilityId) return;

      const start = bookingData.startTime.match(/^(\d{2}):(\d{2})$/);
      const end = bookingData.endTime.match(/^(\d{2}):(\d{2})$/);
      if (!start || !end) {
        alert('Invalid slot format. Please select a valid 1-hour slot.');
        return;
      }

      const startMinutes = Number(start[1]) * 60 + Number(start[2]);
      const endMinutes = Number(end[1]) * 60 + Number(end[2]);
      const isOneHour = endMinutes - startMinutes === 60;
      const isFullHourStart = start[2] === '00';
      const isFullHourEnd = end[2] === '00';

      if (!isOneHour || !isFullHourStart || !isFullHourEnd) {
        alert('Only 1-hour booking allowed (e.g., 08:00-09:00).');
        return;
      }

      const bookingDateISO = new Date(bookingData.date).toISOString();

      const createBookingDto = {
        studentId: user.id,
        facilityId: parseInt(facilityId, 10),
        bookingDate: bookingDateISO,
        startTime: bookingData.startTime,
        endTime: bookingData.endTime,
        pointsUsed: 1,
        connectedPlayerIds: bookingData.connectedPlayers.map((p) => p.studentId),
        agreeToTerms: bookingData.agreeToTerms
      };

      const result = await sportsCityBookingService.createBooking(createBookingDto);
      alert(result.message);
      setShowModal(false);
      await fetchAllData();
    } catch (err: any) {
      console.error('Error creating booking:', err);
      alert(err.response?.data?.message || 'Failed to create booking');
    }
  };

  const openBookingModal = () => setShowModal(true);

  const pendingCount = facilityBookings.filter((b) => b.status === 'Pending').length;
  const approvedCount = facilityBookings.filter((b) => b.status === 'Approved').length;

  const slotOptions = useMemo(() => {
    return Array.from({ length: 14 }, (_, index) => {
      const hour = 8 + index;
      const start = `${hour.toString().padStart(2, '0')}:00`;
      const end = `${(hour + 1).toString().padStart(2, '0')}:00`;
      return `${start}-${end}`;
    });
  }, []);

  const isSlotBooked = (slot: string) => {
    const [slotStart] = slot.split('-');
    return todayBookings.some((booking) => {
      const bookingStart = booking.timeSlot.split('-')[0]?.trim().slice(0, 5);
      return bookingStart === slotStart;
    });
  };

  const bookedOneHourSlots = useMemo(() => {
    return todayBookings
      .map((booking) => booking.timeSlot.replace(/\s+/g, ''))
      .filter((slot) => /^\d{2}:\d{2}-\d{2}:\d{2}$/.test(slot));
  }, [todayBookings]);

  if (loading) {
    return (
      <SportsCityLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading facility...</p>
          </div>
        </div>
      </SportsCityLayout>
    );
  }

  if (!facility) {
    return (
      <SportsCityLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 max-w-md w-full text-center">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">Facility Not Found</h2>
            <p className="text-gray-600 mb-8">Unable to load this facility. It may have been removed or doesn't exist.</p>
            <button
              onClick={() => navigate('/sports-manage/facilities')}
              className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors"
            >
              Back to Facilities
            </button>
          </div>
        </div>
      </SportsCityLayout>
    );
  }

  return (
    <SportsCityLayout>
      <div className="min-h-screen bg-gray-50">
        {/* Header Section */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => navigate('/sports-manage/facilities')}
                className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Facilities
              </button>
              <button
                onClick={openBookingModal}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm hover:shadow transition-all"
              >
                Create New Booking
              </button>
            </div>

            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">{facility.name}</h1>
              <p className="text-gray-600 text-lg max-w-3xl">
                {facility.description || 'Book your preferred time slot for this facility'}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg font-medium">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
                </svg>
                {facility.sportType}
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {facility.location}
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                08:00 AM - 10:00 PM
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 font-medium">Total Bookings</span>
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
              </div>
              <div className="text-4xl font-bold text-gray-900">{facilityBookings.length}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 font-medium">Pending</span>
                <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="text-4xl font-bold text-yellow-600">{pendingCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 font-medium">Approved</span>
                <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="text-4xl font-bold text-green-600">{approvedCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 font-medium">Today's Slots</span>
                <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <div className="text-4xl font-bold text-purple-600">{todayBookings.length}</div>
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content - 2/3 width */}
            <div className="lg:col-span-2 space-y-8">
              {/* Time Slots Selection */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Select Time Slot</h2>
                  <p className="text-gray-600">Choose an available 1-hour time slot for your booking</p>
                </div>
                <div className="p-8">
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-7 gap-3">
                    {slotOptions.map((slot) => {
                      const booked = isSlotBooked(slot);
                      const selected = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          onClick={() => !booked && setSelectedSlot(prev => prev === slot ? '' : slot)}
                          disabled={booked}
                          className={`relative group px-3 py-5 text-sm font-semibold rounded-xl border-2 transition-all ${
                            booked
                              ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
                              : selected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-lg transform scale-105'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-blue-500 hover:shadow-md'
                          }`}
                        >
                          <div className="text-center">
                            <div className="text-sm font-bold mb-1">{slot.split('-')[0]}</div>
                            {!booked && !selected && (
                              <div className="text-xs text-gray-500">Available</div>
                            )}
                            {selected && (
                              <div className="text-xs">Selected</div>
                            )}
                            {booked && (
                              <div className="text-xs">Booked</div>
                            )}
                          </div>
                          {booked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-full h-0.5 bg-gray-400 transform rotate-45"></div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedSlot && (
                    <div className="mt-8 p-6 bg-blue-50 border-2 border-blue-200 rounded-2xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                            <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div>
                            <div className="text-sm font-medium text-blue-700 mb-1">Selected Time</div>
                            <div className="text-2xl font-bold text-blue-900">{selectedSlot}</div>
                          </div>
                        </div>
                        <button
                          onClick={openBookingModal}
                          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all"
                        >
                          Proceed to Book
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Today's Schedule */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">Today's Schedule</h2>
                      <p className="text-gray-600">All bookings scheduled for today</p>
                    </div>
                    <span className="px-4 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg">
                      {todayBookings.length} Bookings
                    </span>
                  </div>
                </div>
                <div className="p-8">
                  {todayBookings.length > 0 ? (
                    <div className="space-y-4">
                      {todayBookings.map((booking) => (
                        <TodayBookingCard key={booking.id} booking={booking} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16">
                      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No Bookings Today</h3>
                      <p className="text-gray-600">There are no bookings scheduled for today</p>
                    </div>
                  )}
                </div>
              </div>

              {/* My Bookings */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">My Bookings</h2>
                      <p className="text-gray-600">Your booking history for this facility</p>
                    </div>
                    <span className="px-4 py-2 bg-gray-100 text-gray-700 font-semibold rounded-lg">
                      {facilityBookings.length} Total
                    </span>
                  </div>
                </div>
                <div className="p-8">
                  {facilityBookings.length > 0 ? (
                    <div className="space-y-4">
                      {facilityBookings.map((booking) => (
                        <StudentBookingCard key={booking.id} booking={booking} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16">
                      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No Bookings Yet</h3>
                      <p className="text-gray-600 mb-6">You haven't made any bookings for this facility</p>
                      <button
                        onClick={openBookingModal}
                        className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm hover:shadow transition-all"
                      >
                        Create Your First Booking
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar - 1/3 width */}
            <div className="space-y-8">
              {/* Points Card */}
              {studentPoints && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-gray-200 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 text-lg">Booking Points</h3>
                  </div>
                  <div className="p-6">
                    <PointsSummaryCard points={studentPoints} />
                  </div>
                </div>
              )}

              {/* Summary Card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
                <h3 className="font-semibold text-gray-900 text-lg mb-6">Quick Summary</h3>
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-5 border-b border-gray-200">
                    <span className="text-gray-600 font-medium">All Bookings</span>
                    <span className="text-3xl font-bold text-gray-900">{facilityBookings.length}</span>
                  </div>
                  <div className="flex items-center justify-between pb-5 border-b border-gray-200">
                    <span className="text-gray-600 font-medium">Pending</span>
                    <span className="text-3xl font-bold text-yellow-600">{pendingCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 font-medium">Approved</span>
                    <span className="text-3xl font-bold text-green-600">{approvedCount}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
                <button
                  onClick={openBookingModal}
                  className="w-full px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm hover:shadow-md transition-all"
                >
                  Create New Booking
                </button>
                <button
                  onClick={() => navigate('/sports-manage/facilities')}
                  className="w-full px-6 py-4 bg-white hover:bg-gray-50 text-gray-700 font-semibold rounded-xl border-2 border-gray-300 transition-all"
                >
                  View All Facilities
                </button>
              </div>
            </div>
          </div>
        </div>

        <BookingModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          facilityId={facility.id}
          facilityName={facility.name}
          oneHourSlots={slotOptions}
          bookedSlots={bookedOneHourSlots}
          initialSlot={selectedSlot}
          onSubmit={handleBookingSubmit}
        />
      </div>
    </SportsCityLayout>
  );
};

export default NewFacilityBookingPage;
