import { useEffect, useState } from 'react';
import { Booking, ApproveBookingRequest } from '../../types/booking';
import { bookingsApi } from '../../services/bookingService';
import { Calendar, Clock, Users, DollarSign, CheckCircle, XCircle, User, Mail } from 'lucide-react';
import { Skeleton } from '../../components/ui/skeleton';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'all'>('pending');
  const [approveModal, setApproveModal] = useState<{
    show: boolean;
    bookingId: number | null;
    approve: boolean;
  }>({ show: false, bookingId: null, approve: true });
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (activeTab === 'pending') {
      loadPendingBookings();
    } else {
      loadAllBookings();
    }
  }, [activeTab]);

  const loadPendingBookings = async () => {
    try {
      setLoading(true);
      const data = await bookingsApi.getPending();
      setPendingBookings(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load pending bookings');
    } finally {
      setLoading(false);
    }
  };

  const loadAllBookings = async () => {
    try {
      setLoading(true);
      const data = await bookingsApi.getAll();
      setBookings(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load all bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReject = async () => {
    if (!approveModal.bookingId) return;

    try {
      const request: ApproveBookingRequest = {
        approve: approveModal.approve,
        remarks: remarks || undefined,
      };
      await bookingsApi.approve(approveModal.bookingId, request);
      setApproveModal({ show: false, bookingId: null, approve: true });
      setRemarks('');
      if (activeTab === 'pending') {
        loadPendingBookings();
      } else {
        loadAllBookings();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to process booking');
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
      case 'Completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const displayBookings = activeTab === 'pending' ? pendingBookings : bookings;

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        {/* Title */}
        <div className="space-y-2">
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
        {/* Tab strip */}
        <div className="flex gap-2">
          <Skeleton className="h-11 w-44 rounded-lg" />
          <Skeleton className="h-11 w-36 rounded-lg" />
        </div>
        {/* Table */}
        <div className="rounded-xl border overflow-hidden">
          <div className="bg-gray-50 grid grid-cols-6 gap-4 px-4 py-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-4" />
            ))}
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="grid grid-cols-6 gap-4 px-4 py-4 border-t">
              <Skeleton className="h-4" />
              <Skeleton className="h-4" />
              <Skeleton className="h-4" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-4" />
              <div className="flex gap-2">
                <Skeleton className="h-8 w-16 rounded-md" />
                <Skeleton className="h-8 w-16 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Bookings</h1>
        <p className="text-gray-600">Review and approve facility bookings</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex gap-2">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            activeTab === 'pending'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Pending Approval ({pendingBookings.length})
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All Bookings
        </button>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {displayBookings.map((booking) => (
          <div key={booking.id} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{booking.facilityName}</h3>
                <p className="text-sm text-gray-600">{booking.sportType}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusClass(booking.status)}`}>
                {booking.status}
              </span>
            </div>

            {/* Student Info */}
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-gray-900 mb-2">Student Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center text-sm text-gray-600">
                  <User className="w-4 h-4 mr-2" />
                  {booking.studentName}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="w-4 h-4 mr-2" />
                  {booking.studentEmail}
                </div>
              </div>
            </div>

            {/* Booking Details */}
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

            {booking.approvedAt && booking.approvedByAdminName && (
              <p className="text-sm text-green-700 mb-4">
                Approved by {booking.approvedByAdminName} on {new Date(booking.approvedAt).toLocaleString()}
              </p>
            )}

            {/* Action Buttons */}
            {booking.status === 'Pending' && (
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setApproveModal({ show: true, bookingId: booking.id, approve: true })}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Approve
                </button>
                <button
                  onClick={() => setApproveModal({ show: true, bookingId: booking.id, approve: false })}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
                >
                  <XCircle className="w-5 h-5 mr-2" />
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {displayBookings.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl shadow-md">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">
            {activeTab === 'pending' ? 'No pending bookings' : 'No bookings found'}
          </p>
        </div>
      )}

      {/* Approve/Reject Modal */}
      {approveModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {approveModal.approve ? 'Approve Booking' : 'Reject Booking'}
            </h3>

            <p className="text-gray-600 mb-4">
              {approveModal.approve
                ? 'Are you sure you want to approve this booking?'
                : 'Please provide a reason for rejecting this booking:'}
            </p>

            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder={approveModal.approve ? 'Optional remarks...' : 'Rejection reason...'}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mb-4"
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setApproveModal({ show: false, bookingId: null, approve: true });
                  setRemarks('');
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApproveReject}
                className={`flex-1 font-medium py-2 px-4 rounded-lg transition-colors text-white ${
                  approveModal.approve
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {approveModal.approve ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
