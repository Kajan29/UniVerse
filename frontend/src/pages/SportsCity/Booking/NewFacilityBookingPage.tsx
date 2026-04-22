import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Clock, 
  Calendar, 
  MapPin, 
  Dumbbell, 
  ArrowLeft,
  History,
  LayoutDashboard,
  Zap,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Plus,
  Info
} from 'lucide-react';

// Services & Hooks
import api from '../../../services/api';
import { PendingBookingInviteDto, sportsCityBookingService } from '../../../services/sportsCityBookingService';
import { useAuth } from '../../../context/AuthContext';

// Components
import PointsSummaryCard from '../../../components/SportsCity/PointsSummaryCard';
import BookingModal from '../../../components/SportsCity/BookingModal';
import StudentBookingCard from '../../../components/SportsCity/StudentBookingCard';
import TodayBookingCard from '../../../components/SportsCity/TodayBookingCard';
import Navbar from '../../../components/landing/Navbar';

// Types
import { Facility, StudentPoints, TodayBooking } from '../../../types';

const NewFacilityBookingPage: React.FC = () => {
  const { facilityId } = useParams<{ facilityId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [facility, setFacility] = useState<Facility | null>(null);
  const [studentPoints, setStudentPoints] = useState<StudentPoints | null>(null);
  const [studentBookings, setStudentBookings] = useState<any[]>([]);
  const [facilityBookings, setFacilityBookings] = useState<any[]>([]);
  const [myPastMonthSportBookings, setMyPastMonthSportBookings] = useState<any[]>([]);
  const [todayBookings, setTodayBookings] = useState<TodayBooking[]>([]);
  const [blockedSlotsByDate, setBlockedSlotsByDate] = useState<Record<string, Array<{ startTime: string; endTime: string; status: string; blockReason: string }>>>({});
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<PendingBookingInviteDto[]>([]);
  const [respondingInviteId, setRespondingInviteId] = useState<number | null>(null);

  useEffect(() => {
    if (facilityId && user) fetchAllData();
  }, [facilityId, user]);

  const todayMyBookings = useMemo(
    () => {
      const today = new Date();
      return studentBookings
        .filter((b) => b.facilityId === parseInt(facilityId || '0', 10))
        .filter((b) => new Date(b.bookingDate).toDateString() === today.toDateString())
        .map((b) => ({
          id: b.id,
          studentName: b.studentName || b.mainStudentName || 'You',
          facilityName: b.facilityName,
          timeSlot: `${b.startTime} - ${b.endTime}`,
          status: b.status,
        }));
    },
    [studentBookings, facilityId]
  );

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const loadedFacility = await fetchFacility();
      await Promise.all([
        fetchStudentPoints(),
        fetchStudentBookings(),
        fetchPendingInvites(),
        fetchFacilityBookings(loadedFacility?.sportType),
        fetchMyPastMonthBookings(loadedFacility?.sportType),
        fetchBlockedSlots(loadedFacility?.id),
      ]);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  const fetchFacility = async () => {
    const response = await api.get<Facility>(`/facilities/${facilityId}`);
    setFacility(response.data);
    return response.data;
  };

  const fetchStudentPoints = async () => {
    if (!user?.id || !facilityId) return;
    const points = await sportsCityBookingService.getStudentPoints(user.id, parseInt(facilityId, 10));
    setStudentPoints(points as StudentPoints);
  };

  const fetchStudentBookings = async () => {
    if (!user?.id) return;
    const bookings = await sportsCityBookingService.getStudentBookings(user.id);
    setStudentBookings(bookings as any[]);
  };

  const fetchPendingInvites = async () => {
    if (!user?.id) return;
    const invites = await sportsCityBookingService.getPendingInvites(user.id);
    setPendingInvites(invites);
  };

  const fetchFacilityBookings = async (resolvedSportType?: string) => {
    if (!resolvedSportType) return;
    const bookings = await sportsCityBookingService.getBookingHistory({ sportType: resolvedSportType });
    const now = Date.now();
    const getTimeRange = (booking: any) => {
      const dateText = typeof booking.bookingDate === 'string'
        ? booking.bookingDate.slice(0, 10)
        : new Date(booking.bookingDate).toISOString().slice(0, 10);
      const start = new Date(`${dateText}T${booking.startTime}:00`).getTime();
      const end = new Date(`${dateText}T${booking.endTime}:00`).getTime();
      return { start, end };
    };

    const upcoming = (bookings as any[])
      .filter((b) => {
        const { end } = getTimeRange(b);
        // Show both upcoming and currently running slots.
        return Number.isFinite(end) && end > now;
      })
      .sort((a, b) => {
        const { start: aStart } = getTimeRange(a);
        const { start: bStart } = getTimeRange(b);
        return aStart - bStart;
      });

    setFacilityBookings(upcoming.slice(0, 12));
  };

  const fetchMyPastMonthBookings = async (resolvedSportType?: string) => {
    if (!user?.id || !resolvedSportType) return;

    const bookings = await sportsCityBookingService.getBookingHistory({
      studentId: user.id,
      sportType: resolvedSportType,
    });

    const now = Date.now();
    const oneMonthAgo = now - 30 * 24 * 60 * 60 * 1000;
    const getTimeRange = (booking: any) => {
      const dateText = typeof booking.bookingDate === 'string'
        ? booking.bookingDate.slice(0, 10)
        : new Date(booking.bookingDate).toISOString().slice(0, 10);
      const start = new Date(`${dateText}T${booking.startTime}:00`).getTime();
      const end = new Date(`${dateText}T${booking.endTime}:00`).getTime();
      return { start, end };
    };

    const pastMonth = (bookings as any[])
      .filter((b) => {
        const { end } = getTimeRange(b);
        return Number.isFinite(end) && end < now && end >= oneMonthAgo;
      })
      .sort((a, b) => {
        const { end: aEnd } = getTimeRange(a);
        const { end: bEnd } = getTimeRange(b);
        return bEnd - aEnd;
      });

    setMyPastMonthSportBookings(pastMonth);
  };

  const fetchBlockedSlots = async (resolvedFacilityId?: number) => {
    if (!user?.id) return;

    const parsedFacilityId = resolvedFacilityId ?? parseInt(facilityId || '0', 10);
    if (!parsedFacilityId) return;

    const toIsoDate = (date: Date) => date.toISOString().slice(0, 10);
    const todayDate = new Date();
    const tomorrowDate = new Date(Date.now() + 86400000);
    const today = toIsoDate(todayDate);
    const tomorrow = toIsoDate(tomorrowDate);
    const allowedDates = new Set([today, tomorrow]);

    const bookings = await sportsCityBookingService.getBookingHistory({ facilityId: parsedFacilityId });
    const nextState: Record<string, Array<{ startTime: string; endTime: string; status: string; blockReason: string }>> = {
      [today]: [],
      [tomorrow]: [],
    };

    (bookings as any[])
      .filter((b) => (b.status || '').toLowerCase() !== 'rejected')
      .forEach((b) => {
        const dateText = typeof b.bookingDate === 'string'
          ? b.bookingDate.slice(0, 10)
          : toIsoDate(new Date(b.bookingDate));

        if (!allowedDates.has(dateText)) return;

        nextState[dateText].push({
          startTime: b.startTime,
          endTime: b.endTime,
          status: b.status,
          blockReason: (b.status || '').toLowerCase() === 'pending'
            ? 'Unavailable due to pending invite confirmation'
            : 'Unavailable due to existing booking',
        });
      });

    setBlockedSlotsByDate(nextState);
  };

  const handleBookingSubmit = async (bookingData: any) => {
    if (!user?.id) {
      alert('User session not found. Please log in again.');
      return;
    }

    try {
      const result = await sportsCityBookingService.createBooking({
        studentId: user.id,
        facilityId: parseInt(facilityId!, 10),
        bookingDate: bookingData.date,
        startTime: bookingData.startTime,
        endTime: bookingData.endTime,
        pointsUsed: bookingData.pointsUsed ?? 1,
        connectedPlayerIds: bookingData.connectedPlayerIds || [],
        agreeToTerms: bookingData.agreeToTerms === true,
      });
      alert(result.message);
      setShowModal(false);
      await fetchAllData();
    } catch (err: any) {
      const data = err?.response?.data;
      const modelStateErrors = data && typeof data === 'object'
        ? Object.values(data)
            .filter((value) => Array.isArray(value))
            .flat() as string[]
        : [];

      const message = data?.message
        || (modelStateErrors.length ? modelStateErrors[0] : null)
        || 'Reservation failed';

      alert(message);
    }
  };

  const handleRespondInvite = async (bookingId: number, response: 'Accept' | 'Reject') => {
    if (!user?.id) return;

    try {
      setRespondingInviteId(bookingId);
      const result = await sportsCityBookingService.respondToInvite({ bookingId, response });
      alert(result.message);
      await fetchAllData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to respond to invite');
    } finally {
      setRespondingInviteId(null);
    }
  };

  const getTimeLeftLabel = (expiresAt: string) => {
    const remainingMs = new Date(expiresAt).getTime() - Date.now();
    if (remainingMs <= 0) return 'Expired';
    const totalSec = Math.floor(remainingMs / 1000);
    const minutes = Math.floor(totalSec / 60);
    const seconds = totalSec % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')} left`;
  };

  const slotOptions = useMemo(() => {
    return Array.from({ length: 14 }, (_, index) => {
      const hour = 8 + index;
      return `${hour.toString().padStart(2, '0')}:00-${(hour + 1).toString().padStart(2, '0')}:00`;
    });
  }, []);

  const getSlotAvailability = (slot: string) => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const blockedSlots = blockedSlotsByDate[today] || [];
    const [slotStart] = slot.split('-');
    const [slotHour, slotMinute] = slotStart.split(':').map(Number);
    const slotStartTime = new Date(now);
    slotStartTime.setHours(slotHour, slotMinute, 0, 0);

    if (slotStartTime <= now) {
      return {
        isBlocked: true,
        reason: 'Past time slots are unavailable',
      };
    }

    const blocked = blockedSlots.find((b) => b.startTime.slice(0, 5) === slotStart);
    if (!blocked) {
      return { isBlocked: false, reason: '' };
    }

    return {
      isBlocked: true,
      reason: blocked.blockReason || 'Not available',
    };
  };

  useEffect(() => {
    setTodayBookings(todayMyBookings);
  }, [todayMyBookings]);

  if (loading) return <SkeletonLoader />;

  if (!facility) return <div className="p-20 text-center font-semibold text-slate-400">Facility data unavailable.</div>;

  const pageContent = (
    <div className="min-h-screen bg-slate-50/50 text-slate-950 font-sans selection:bg-orange-100">
      
      {/* HEADER AREA */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm font-medium text-slate-500">
            <button
              type="button"
              onClick={() => navigate('/sports-manage/facilities')}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft size={14} />
              Back
            </button>
            <span className="text-slate-300">|</span>
            <span className="hover:text-slate-900 cursor-pointer" onClick={() => navigate('/sports-manage/facilities')}>Facilities</span>
            <ChevronRight size={14} />
            <span className="text-slate-900">Facility Detail</span>
          </div>
          <div className="flex items-center gap-4">
            <ShieldCheck size={18} className="text-emerald-600" />
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Verified System</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* PROFESSIONAL HERO SECTION */}
        <section className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-12">
          <div className="flex flex-col lg:flex-row gap-10 items-start">
            <div className="flex-1 space-y-6">
              <div className="flex items-center gap-3">
                 <div className="h-12 w-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 border border-orange-100">
                    <Dumbbell size={24} />
                 </div>
                 <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">{facility.name}</h1>
                    <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                      <span className="flex items-center gap-1.5"><MapPin size={14} /> {facility.location}</span>
                      <span className="flex items-center gap-1.5"><Zap size={14} /> {facility.sportType}</span>
                    </div>
                 </div>
              </div>
              <p className="text-slate-600 leading-relaxed max-w-2xl">
                {facility.description || "Premium athletic facility managed under the core organizational standards."}
              </p>
            </div>

            <div className="w-full lg:w-auto flex flex-col gap-3 min-w-[280px]">
              <button 
                onClick={() => setShowModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition-all active:scale-[0.98] shadow-sm shadow-orange-200"
              >
                <Plus size={18} />
                {selectedSlot ? `Confirm ${selectedSlot}` : 'Create Reservation'}
              </button>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <Info size={16} className="text-slate-400" />
                <span className="text-xs font-medium text-slate-500">Subject to point availability and existing booking conflicts.</span>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT TRACK */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* ANALYTICS HUD */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <CompactStat label="My Bookings" value={studentBookings.filter((b) => b.facilityId === parseInt(facilityId || '0', 10)).length} icon={<History />} />
              <CompactStat label="Facility Traffic" value={facilityBookings.length} icon={<TrendingUp />} />
              <CompactStat label="Status" value="Active" icon={<ShieldCheck />} />
              <CompactStat label="Booking Flow" value="Direct" icon={<Zap />} />
            </div>

            {/* MODERN SLOT GRID */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                  <Clock size={16} className="text-orange-500" />
                  Available Windows
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
                  {slotOptions.map((slot) => {
                    const availability = getSlotAvailability(slot);
                    const booked = availability.isBlocked;
                    const selected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        disabled={booked}
                        title={booked ? availability.reason : 'Available'}
                        onClick={() => {
                          const nextSlot = selectedSlot === slot ? '' : slot;
                          setSelectedSlot(nextSlot);
                          if (nextSlot) {
                            setShowModal(true);
                          }
                        }}
                        className={`
                          py-3 px-3 rounded-lg text-xs font-bold transition-all border
                          ${booked ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed' : 
                            selected ? 'bg-orange-600 text-white border-orange-600 ring-4 ring-orange-50 shadow-sm' : 
                            'bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:bg-slate-50'}
                        `}
                      >
                        {slot.replace(':00', '')}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 text-xs text-slate-500 space-y-1">
                  <p>Unavailable slots are blocked by active bookings in the selected facility.</p>
                  <p>If teammates are invited, booking stays pending until they accept.</p>
                </div>
              </div>
            </div>

            {/* ACTIVITY LOGS */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                <LayoutDashboard size={16} className="text-orange-500" />
                Reservation History (Upcoming - Same Sport)
              </h3>
              {facilityBookings.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {facilityBookings.slice(0, 6).map((booking) => (
                    <StudentBookingCard key={booking.id} booking={booking} />
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-xl">
                  <p className="text-slate-400 text-sm font-medium">No activity recorded for this period.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="lg:col-span-4 space-y-6">

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pending Invites</h3>
                <span className="text-[10px] font-bold text-slate-500 px-2 py-0.5 bg-slate-50 rounded-full">{pendingInvites.length} active</span>
              </div>

              {pendingInvites.length > 0 ? (
                <div className="space-y-3">
                  {pendingInvites.map((invite) => (
                    <div key={invite.bookingId} className="border border-orange-100 rounded-xl p-3 bg-orange-50/40">
                      <p className="text-sm font-bold text-slate-900">{invite.facilityName}</p>
                      <p className="text-xs text-slate-500">{invite.bookingDate.slice(0, 10)} | {invite.startTime} - {invite.endTime}</p>
                      <p className="text-xs text-slate-600 mt-1">Invited by {invite.invitedByName}</p>
                      <p className="text-[11px] font-bold text-rose-600 mt-2">{getTimeLeftLabel(invite.inviteExpiresAt)}</p>

                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => handleRespondInvite(invite.bookingId, 'Accept')}
                          disabled={respondingInviteId === invite.bookingId}
                          className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleRespondInvite(invite.bookingId, 'Reject')}
                          disabled={respondingInviteId === invite.bookingId}
                          className="flex-1 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 text-xs italic">No pending invites right now.</p>
              )}
            </div>
            
            {/* POINT SUMMARY - CLEAN PROFESSIONAL CARD */}
            {studentPoints && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm border-l-4 border-l-orange-500">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Available Points</h3>
                  <TrendingUp size={16} className="text-orange-500" />
                </div>
                <PointsSummaryCard points={studentPoints} />
              </div>
            )}

            {/* LIVE SCHEDULE */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live Schedule</h3>
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-orange-600 px-2 py-0.5 bg-orange-50 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                  LIVE
                </span>
              </div>
              <div className="space-y-3">
                {todayBookings.length > 0 ? (
                  todayBookings.map((booking) => <TodayBookingCard key={booking.id} booking={booking} />)
                ) : (
                  <p className="text-slate-400 text-xs italic">You have no bookings for today.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">My Past 1 Month ({facility?.sportType})</h3>
                <span className="text-[10px] font-bold text-slate-500 px-2 py-0.5 bg-slate-50 rounded-full">{myPastMonthSportBookings.length} items</span>
              </div>
              <div className="space-y-3">
                {myPastMonthSportBookings.length > 0 ? (
                  myPastMonthSportBookings.slice(0, 5).map((booking) => (
                    <StudentBookingCard key={`past-${booking.id}`} booking={booking} />
                  ))
                ) : (
                  <p className="text-slate-400 text-xs italic">No past month bookings for this sport.</p>
                )}
              </div>
            </div>

            {/* SUPPORT ACTION */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-white shadow-lg shadow-slate-200">
              <h4 className="font-bold text-sm mb-1">Administrative Support</h4>
              <p className="text-slate-400 text-xs mb-6">Encountering technical issues or need to cancel? Reach out to the manager.</p>
              <button className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-xs transition-all active:scale-[0.98] shadow-md shadow-orange-900/20">
                Contact Support
              </button>
            </div>

          </aside>
        </div>
      </main>

      <BookingModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        facilityId={facility.id}
        facilityName={facility.name}
        oneHourSlots={slotOptions}
        blockedSlotsByDate={Object.fromEntries(
          Object.entries(blockedSlotsByDate).map(([date, slots]) => [
            date,
            slots.map((b) => `${b.startTime.slice(0, 5)}-${b.endTime.slice(0, 5)}`),
          ])
        )}
        blockedReasonsByDate={Object.fromEntries(
          Object.entries(blockedSlotsByDate).map(([date, slots]) => [
            date,
            Object.fromEntries(slots.map((b) => [`${b.startTime.slice(0, 5)}-${b.endTime.slice(0, 5)}`, b.blockReason || 'Not available'])),
          ])
        )}
        initialSlot={selectedSlot}
        onSubmit={handleBookingSubmit}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="pt-20">
        {pageContent}
      </div>
    </div>
  );
};

// --- ELITE SUB-COMPONENTS ---

const CompactStat = ({ label, value, icon }: any) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
    <div className="text-slate-400">{icon}</div>
    <div>
      <p className="text-lg font-bold text-slate-900 tracking-tight">{value}</p>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
  </div>
);

const SkeletonLoader = () => (
  <div className="min-h-screen bg-white p-8 animate-pulse space-y-8">
    <div className="h-64 bg-slate-50 rounded-2xl w-full" />
    <div className="grid grid-cols-12 gap-8">
      <div className="col-span-8 space-y-6">
        <div className="h-20 bg-slate-50 rounded-xl w-full" />
        <div className="h-96 bg-slate-50 rounded-xl w-full" />
      </div>
      <div className="col-span-4 h-96 bg-slate-50 rounded-xl w-full" />
    </div>
  </div>
);

export default NewFacilityBookingPage;
