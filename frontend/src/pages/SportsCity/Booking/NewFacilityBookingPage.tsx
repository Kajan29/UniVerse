import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Facility, StudentPoints, BookingDto, TodayBooking, ConnectedPlayer } from '../../../types';
import api from '../../../services/api';
import { sportsCityBookingService } from '../../../services/sportsCityBookingService';
import { useAuth } from '../../../context/AuthContext';
import PointsSummaryCard from '../../../components/SportsCity/PointsSummaryCard';
import BookingModal from '../../../components/SportsCity/BookingModal';
import StudentBookingCard from '../../../components/SportsCity/StudentBookingCard';
import TodayBookingCard from '../../../components/SportsCity/TodayBookingCard';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';

const NewFacilityBookingPage: React.FC = () => {
  const { facilityId } = useParams<{ facilityId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // Real data from API
  const [studentPoints, setStudentPoints] = useState<StudentPoints | null>(null);
  const [studentBookings, setStudentBookings] = useState<BookingDto[]>([]);
  const [todayBookings, setTodayBookings] = useState<TodayBooking[]>([]);

  useEffect(() => {
    if (facilityId && user) {
      fetchAllData();
    }
  }, [facilityId, user]);

  // Get bookings for this specific facility only
  const facilityBookings = studentBookings.filter(
    booking => booking.facilityId === parseInt(facilityId || '0')
  );

  const fetchAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchFacility(),
        fetchStudentPoints(),
        fetchStudentBookings(),
        fetchTodayBookings()
      ]);
    } catch (err: any) {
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
    const points = await sportsCityBookingService.getStudentPoints(user.id, parseInt(facilityId));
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
    const mappedBookings = bookings.map(booking => ({
      id: booking.id,
      facilityId: booking.facilityId,
      facilityName: booking.facilityName,
      mainStudentId: booking.studentId,
      mainStudentName: booking.studentName,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status as "Pending" | "Cancelled" | "Completed" | "Approved" | "Rejected",
      totalHours: calculateHours(booking.startTime, booking.endTime),
      pointsUsed: booking.pointsUsed,
      sportType: booking.sportType,
      connectedPlayers: booking.connectedPlayers.map(cp => ({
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

  const handleBookingSubmit = async (bookingData: any) => {
    try {
      if (!user?.id || !facilityId) return;

      // Format date to ISO string (YYYY-MM-DD)
      const bookingDateISO = new Date(bookingData.date).toISOString();

      const createBookingDto = {
        studentId: user.id,
        facilityId: parseInt(facilityId),
        bookingDate: bookingDateISO,
        startTime: bookingData.startTime,
        endTime: bookingData.endTime,
        pointsUsed: bookingData.pointsUsed,
        connectedPlayerIds: bookingData.connectedPlayers.map((p: ConnectedPlayer) => p.studentId),
        agreeToTerms: bookingData.agreeToTerms
      };

      console.log('Submitting booking:', createBookingDto);

      const result = await sportsCityBookingService.createBooking(createBookingDto);
      alert(result.message);
      setShowModal(false);
      
      // Refresh all data
      await fetchAllData();
    } catch (err: any) {
      console.error('Error creating booking:', err);
      alert(err.response?.data?.message || 'Failed to create booking');
    }
  };

  if (loading) {
    return (
      <SportsCityLayout>
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-orange-500 mb-5"></div>
            <p className="text-2xl font-black text-gray-900 uppercase tracking-wide">Loading Facility...</p>
            <p className="text-sm text-gray-500 font-semibold mt-2">Preparing your booking experience</p>
          </div>
        </div>
      </SportsCityLayout>
    );
  }

  if (!facility) {
    return (
      <SportsCityLayout>
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center border-2 border-red-200">
            <div className="mb-6">
              <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 rounded-2xl mx-auto">
                <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <h2 className="text-3xl font-black text-gray-900 mb-3 uppercase tracking-wide">Facility Not Found</h2>
            <p className="text-gray-600 font-semibold mb-6">The requested facility could not be found or has been removed.</p>
            <button 
              onClick={() => navigate('/sports-manage/facilities')} 
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-black uppercase tracking-wide rounded-xl transition-all duration-300 shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Facilities
            </button>
          </div>
        </div>
      </SportsCityLayout>
    );
  }

  const currentDate = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  // Generate time slots for today (8 AM to 10 PM) in 1-hour intervals
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 8; hour <= 21; hour++) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`;
      const isBooked = todayBookings.some(booking => {
        // Parse timeSlot string (format: "08:00 - 09:00" or "08:00-09:00")
        const timeSlotParts = booking.timeSlot.split('-').map(t => t.trim());
        if (timeSlotParts.length >= 1) {
          const bookingStart = timeSlotParts[0].substring(0, 5);
          return bookingStart === startTime;
        }
        return false;
      });
      slots.push({ startTime, endTime, isBooked });
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();
  const availableSlots = timeSlots.filter(slot => !slot.isBooked).length;
  const bookedSlotsCount = timeSlots.length - availableSlots;
  const availabilityPercentage = Math.round((availableSlots / timeSlots.length) * 100);

  return (
    <SportsCityLayout>
      <div>
        {/* Modern Sports-Themed Header */}
        <div className="bg-white/90 backdrop-blur-md border-b border-orange-200/50 sticky top-0 z-50 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/sports-manage/facilities')} 
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gray-700 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all duration-200"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
                Facilities
              </button>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-orange-100 to-red-100 rounded-full">
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                <span className="text-xs font-bold text-orange-800 uppercase tracking-wide">Live Booking</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="font-semibold text-gray-800">{currentDate}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Dynamic Facility Hero Card */}
        <div className="relative overflow-hidden bg-white rounded-3xl shadow-2xl border-2 border-orange-200">
          <div className="flex flex-col lg:flex-row">
            {/* Facility Info Section */}
            <div className="flex-1 p-6 sm:p-8">
              <div className="space-y-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-green-500 rounded-full shadow-lg">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                    <span className="text-xs font-black text-white uppercase tracking-wide">Open Now</span>
                  </span>
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-orange-100 to-red-100 rounded-full border-2 border-orange-300">
                    <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span className="text-xs font-bold text-orange-800">{facility.sportType}</span>
                  </span>
                </div>

                <div>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-gray-900 mb-2 leading-tight">{facility.name}</h1>
                  <p className="text-gray-600 text-base sm:text-lg leading-relaxed max-w-2xl">{facility.description || 'Premium sports facility with state-of-the-art equipment for university students'}</p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-100 rounded-xl border border-gray-200">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm font-bold text-gray-800">{facility.location}</span>
                  </div>
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-100 rounded-xl border border-gray-200">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-bold text-gray-800">8:00 AM - 10:00 PM</span>
                  </div>
                </div>

                {/* Primary CTA */}
                <div className="pt-2">
                  <button 
                    className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-black text-lg rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
                    onClick={() => setShowModal(true)} 
                    disabled={!studentPoints || availableSlots === 0}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    Book Your Slot
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </button>
                </div>

                {/* Availability Progress Bar */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-gray-700">Today's Availability</span>
                    <span className="text-sm font-black text-orange-600">{availabilityPercentage}%</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-500 shadow-lg"
                      style={{width: `${availabilityPercentage}%`}}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Image & Stats Section */}
            <div className="lg:w-[400px] xl:w-[450px] bg-white p-6">
              <div className="space-y-4">
                {/* Facility Image */}
                <div className="relative h-64 bg-gray-100 rounded-2xl overflow-hidden border-2 border-gray-200">
                  <img 
                    src={`https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=600&fit=crop&q=80`}
                    alt={facility.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback to a generic sports image if the specific one fails
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1593786481097-ae6dec8c4c82?w=800&h=600&fit=crop&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-white text-sm font-bold">📸 Facility View</p>
                  </div>
                </div>

                {/* Live Stats Cards */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-5 border-2 border-green-200 shadow-xl">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex items-center justify-center w-14 h-14 bg-green-500 rounded-2xl shadow-lg mb-3">
                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <div className="text-4xl font-black text-green-900 mb-1">{availableSlots}</div>
                      <div className="text-xs font-bold text-green-700 uppercase tracking-wider">Available</div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-5 border-2 border-orange-200 shadow-xl">
                    <div className="flex flex-col items-center text-center">
                      <div className="flex items-center justify-center w-14 h-14 bg-orange-500 rounded-2xl shadow-lg mb-3">
                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="text-4xl font-black text-orange-900 mb-1">{bookedSlotsCount}</div>
                      <div className="text-xs font-bold text-orange-700 uppercase tracking-wider">Booked</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Widgets */}
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Left Sidebar - Points & Quick Stats */}
          <div className="space-y-5">
            {/* Points Card */}
            {studentPoints && (
              <div className="group bg-white rounded-2xl shadow-lg border-2 border-orange-200 hover:border-orange-400 overflow-hidden transition-all duration-300 hover:shadow-2xl">
                <div className="bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-12 h-12 bg-white/30 backdrop-blur-sm rounded-xl shadow-lg">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-white uppercase tracking-wide">Your Points</h3>
                      <p className="text-xs text-orange-100 font-semibold">Monthly Allocation</p>
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <PointsSummaryCard points={studentPoints} />
                </div>
              </div>
            )}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="group bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-4 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 hover:shadow-lg cursor-pointer">
                <div className="flex flex-col items-center text-center">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-500 rounded-xl shadow-lg mb-3 group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div className="text-3xl font-black text-blue-900 mb-1">{studentBookings.length}</div>
                  <div className="text-xs font-bold text-blue-700 uppercase tracking-wide">My Bookings</div>
                </div>
              </div>

              <div className="group bg-gradient-to-br from-green-50 to-emerald-100 rounded-2xl p-4 border-2 border-green-200 hover:border-green-400 transition-all duration-300 hover:shadow-lg cursor-pointer">
                <div className="flex flex-col items-center text-center">
                  <div className="flex items-center justify-center w-12 h-12 bg-green-500 rounded-xl shadow-lg mb-3 group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="text-3xl font-black text-green-900 mb-1">{todayBookings.length}</div>
                  <div className="text-xs font-bold text-green-700 uppercase tracking-wide">Active Today</div>
                </div>
              </div>
            </div>

            {/* Today's Bookings Widget */}
            <div className="bg-white rounded-2xl shadow-lg border-2 border-purple-200 hover:border-purple-400 overflow-hidden transition-all duration-300">
              <div className="bg-gradient-to-r from-purple-500 to-indigo-500 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-white/30 backdrop-blur-sm rounded-lg">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-black text-white uppercase tracking-wide">Today's Schedule</h3>
                  </div>
                  <span className="px-3 py-1 bg-white/30 backdrop-blur-sm rounded-full text-xs font-black text-white">{todayBookings.length}</span>
                </div>
              </div>
              
              {todayBookings.length > 0 ? (
                <div className="p-3 max-h-[400px] overflow-y-auto space-y-2">
                  {todayBookings.map(booking => (
                    <TodayBookingCard key={booking.id} booking={booking} />
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-2xl mb-3">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-sm font-bold text-gray-600">No bookings scheduled</p>
                  <p className="text-xs text-gray-500 mt-1">Book a slot to start!</p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Booking History Section */}
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border-2 border-orange-200 hover:border-orange-400 overflow-hidden transition-all duration-300">
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-12 h-12 bg-white/30 backdrop-blur-sm rounded-xl shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-wide">Booking History</h3>
                    <p className="text-orange-100 text-sm font-semibold">Your bookings for this facility</p>
                  </div>
                </div>
                <div className="px-4 py-2 bg-white/30 backdrop-blur-sm rounded-xl">
                  <span className="text-2xl font-black text-white">{facilityBookings.length}</span>
                  <span className="text-xs font-bold text-orange-100 ml-2 uppercase">Total</span>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              {/* Facility-Specific Bookings Grid */}
              {facilityBookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {facilityBookings.map(booking => (
                    <StudentBookingCard key={booking.id} booking={booking} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl border-2 border-orange-200 mb-6">
                    <svg className="w-12 h-12 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <h4 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-wide">No Bookings Yet</h4>
                  <p className="text-gray-600 font-semibold mb-6">You haven't booked this facility yet. Start your fitness journey today!</p>
                  <button 
                    onClick={() => setShowModal(true)}
                    className="group inline-flex items-center px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white text-base font-black uppercase tracking-wide rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
                  >
                    <svg className="w-6 h-6 mr-2 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    Book Your First Slot
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

      {/* Booking Modal */}
      <BookingModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        facilityId={facility.id}
        facilityName={facility.name}
        onSubmit={handleBookingSubmit}
      />
        </div>
      </div>
    </SportsCityLayout>
  );
};

export default NewFacilityBookingPage;
