import { useEffect, useState } from 'react';
import { Booking, CancelBookingRequest } from '../../types/booking';
import { bookingsApi } from '../../services/bookingService';
import { Calendar, Clock, MapPin, Users, DollarSign, X, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { Skeleton } from '../../components/ui/skeleton';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelModal, setCancelModal] = useState<{ show: boolean; bookingId: number | null }>({
    show: false,
    bookingId: null,
  });
  const [cancelReason, setCancelReason] = useState('');
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const data = await bookingsApi.getMyBookings();
      setBookings(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelModal.bookingId || !cancelReason.trim()) {
      alert('Please provide a cancellation reason');
      return;
    }

    try {
      const request: CancelBookingRequest = { reason: cancelReason };
      await bookingsApi.cancel(cancelModal.bookingId, request);
      setCancelModal({ show: false, bookingId: null });
      setCancelReason('');
      loadBookings();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'Pending':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'Cancelled':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const bookingDate = new Date(booking.bookingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (filter === 'upcoming') {
      return bookingDate >= today && booking.status !=='Cancelled';
    } else if (filter === 'past') {
      return bookingDate < today || booking.status === 'Cancelled' || booking.status === 'Completed';
    }
    return true;
  });

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <Skeleton className="h-9 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        {/* Filter tab skeletons */}
        <div className="mb-6 flex gap-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-28 rounded-lg" />)}
        </div>
        {/* Booking card skeletons */}
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl shadow-md p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-7 w-24 rounded-full" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {[1, 2, 3, 4].map((j) => <Skeleton key={j} className="h-5 w-full" />)}
              </div>
              <Skeleton className="h-9 w-36 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">My Bookings</h1>
        <p className="text-gray-600">Manage your sports facility bookings</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mb-6 flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All Bookings
        </button>
        <button
          onClick={() => setFilter('upcoming')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'upcoming'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Upcoming
        </button>
        <button
          onClick={() => setFilter('past')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'past'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Past
        </button>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {filteredBookings.map((booking) => (
          <div key={booking.id} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{booking.facilityName}</h3>
                <p className="text-sm text-gray-600">{booking.sportType}</p>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(booking.status)}
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusClass(booking.status)}`}>
                  {booking.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="w-4 h-4 mr-2" />
                {new Date(booking.bookingDate).toLocaleDateString()}
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Clock className="w-4 h-4 mr-2" />
                {booking.startTime} - {booking.endTime}
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Users className="w-4 h-4 mr-2" />
                {booking.numberOfPlayers} players
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <DollarSign className="w-4 h-4 mr-2" />
                ${booking.totalAmount.toFixed(2)}
              </div>
            </div>

            {booking.purpose && (
              <p className="text-sm text-gray-700 mb-4">
                <span className="font-semibold">Purpose:</span> {booking.purpose}
              </p>
            )}

            {booking.cancellationReason && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-red-700">
                  <span className="font-semibold">Cancellation Reason:</span> {booking.cancellationReason}
                </p>
              </div>
            )}

            {booking.status === 'Pending' && (
              <p className="text-sm text-yellow-700 mb-4 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                Waiting for admin approval
              </p>
            )}

            {booking.approvedAt && booking.approvedByAdminName && (
              <p className="text-sm text-green-700 mb-4">
                Approved by {booking.approvedByAdminName} on {new Date(booking.approvedAt).toLocaleString()}
              </p>
            )}

            {(booking.status === 'Pending' || booking.status === 'Confirmed') && new Date(booking.bookingDate) >= new Date() && (
              <button
                onClick={() => setCancelModal({ show: true, bookingId: booking.id })}
                className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Cancel Booking
              </button>
            )}
          </div>
        ))}
      </div>

      {filteredBookings.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl shadow-md">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No bookings found</p>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">Cancel Booking</h3>
              <button
                onClick={() => {
                  setCancelModal({ show: false, bookingId: null });
                  setCancelReason('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <p className="text-gray-600 mb-4">
              Please provide a reason for cancelling this booking:
            </p>

            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={4}
              placeholder="e.g., Change of plans, emergency, etc."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mb-4"
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setCancelModal({ show: false, bookingId: null });
                  setCancelReason('');
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancelBooking}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Cancel Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
