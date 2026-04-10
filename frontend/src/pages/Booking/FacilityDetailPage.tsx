import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Facility, CreateBookingRequest, AvailableSlot } from '../../types/booking';
import { facilitiesApi, bookingsApi } from '../../services/bookingService';
import { ArrowLeft, MapPin, Users, Clock, DollarSign, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Skeleton } from '../../components/ui/skeleton';

export default function FacilityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [facility, setFacility] = useState<Facility | null>(null);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState<CreateBookingRequest>({
    facilityId: parseInt(id || '0'),
    bookingDate: '',
    startTime: '',
    endTime: '',
    numberOfPlayers: 1,
    purpose: '',
  });

  useEffect(() => {
    if (id) {
      loadFacility();
    }
  }, [id]);

  useEffect(() => {
    if (formData.bookingDate && facility) {
      loadAvailableSlots();
    }
  }, [formData.bookingDate]);

  const loadFacility = async () => {
    try {
      setLoading(true);
      const data = await facilitiesApi.getById(parseInt(id!));
      setFacility(data);
      setFormData(prev => ({ ...prev, facilityId: data.id }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load facility');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableSlots = async () => {
    try {
      const slots = await bookingsApi.getAvailableSlots(
        parseInt(id!),
        formData.bookingDate
      );
      setAvailableSlots(slots);
    } catch (err: any) {
      console.error('Failed to load available slots', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.bookingDate || !formData.startTime || !formData.endTime) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setSubmitting(true);
      const response = await bookingsApi.create(formData);
      setSuccess(response.message);
      setTimeout(() => {
        navigate('/booking/my-bookings');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !facility) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-5 w-36 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Facility details skeleton */}
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <div className="flex items-start justify-between mb-2">
              <Skeleton className="h-9 w-48" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <div className="space-y-3 mt-2">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-5 w-full" />)}
            </div>
            <Skeleton className="h-24 w-full rounded-lg mt-4" />
          </div>
          {/* Booking form skeleton */}
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <Skeleton className="h-8 w-44 mb-2" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  const calculateTotalAmount = () => {
    if (formData.startTime && formData.endTime) {
      const start = new Date(`2000-01-01T${formData.startTime}`);
      const end = new Date(`2000-01-01T${formData.endTime}`);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      return (hours * facility.pricePerHour).toFixed(2);
    }
    return '0.00';
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/booking/facilities')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back to Facilities
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Facility Details */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="mb-6">
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl font-bold text-gray-900">{facility.name}</h1>
              <span className="px-4 py-2 bg-blue-100 text-blue-700 text-sm font-semibold rounded-full">
                {facility.sportType}
              </span>
            </div>
            <p className="text-gray-600 mb-6">{facility.description}</p>
          </div>

          <div className="space-y-4 mb-6">
            <div className="flex items-center text-gray-700">
              <MapPin className="w-5 h-5 mr-3 text-blue-600" />
              <span className="font-medium">Location:</span>
              <span className="ml-2">{facility.location}</span>
            </div>
            <div className="flex items-center text-gray-700">
              <Users className="w-5 h-5 mr-3 text-blue-600" />
              <span className="font-medium">Max Players:</span>
              <span className="ml-2">{facility.maxPlayers}</span>
            </div>
            <div className="flex items-center text-gray-700">
              <Clock className="w-5 h-5 mr-3 text-blue-600" />
              <span className="font-medium">Max Booking Duration:</span>
              <span className="ml-2">{facility.maxBookingHours} hours</span>
            </div>
            <div className="flex items-center text-gray-700">
              <DollarSign className="w-5 h-5 mr-3 text-blue-600" />
              <span className="font-medium">Price:</span>
              <span className="ml-2">${facility.pricePerHour} per hour</span>
            </div>
          </div>

          {facility.maintenanceStartTime && facility.maintenanceEndTime && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-yellow-600 mr-2 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-yellow-800">Maintenance Schedule</p>
                  <p className="text-sm text-yellow-700">
                    Facility unavailable: {facility.maintenanceStartTime} - {facility.maintenanceEndTime}
                  </p>
                </div>
              </div>
            </div>
          )}

          {facility.rules && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-bold text-gray-900 mb-2">Rules & Regulations</h3>
              <p className="text-sm text-gray-700 whitespace-pre-line">{facility.rules}</p>
            </div>
          )}
        </div>

        {/* Booking Form */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Make a Booking</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 flex items-center">
              <CheckCircle2 className="w-5 h-5 mr-2" />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Booking Date *
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                max={
                  new Date(Date.now() + facility.advanceDaysLimit * 24 * 60 * 60 * 1000)
                    .toISOString()
                    .split('T')[0]
                }
                value={formData.bookingDate}
                onChange={(e) => setFormData({ ...formData, bookingDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Can book up to {facility.advanceDaysLimit} days in advance
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Time *
                </label>
                <input
                  type="time"
                  required
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Time *
                </label>
                <input
                  type="time"
                  required
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Players *
              </label>
              <input
                type="number"
                required
                min="1"
                max={facility.maxPlayers}
                value={formData.numberOfPlayers}
                onChange={(e) =>
                  setFormData({ ...formData, numberOfPlayers: parseInt(e.target.value) })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Purpose
              </label>
              <textarea
                rows={3}
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                placeholder="Brief description of your booking purpose..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {formData.startTime && formData.endTime && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-blue-900">Total Amount:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    ${calculateTotalAmount()}
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Booking Request'}
            </button>

            <p className="text-xs text-gray-500 text-center">
              Your booking will be pending until approved by an administrator
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
