import { useEffect, useState } from 'react';
import { profileService, BookingHistory } from '@/services/profileService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  Dumbbell,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Timer,
  Armchair
} from 'lucide-react';

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  confirmed: {
    label: 'Confirmed',
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  Confirmed: {
    label: 'Confirmed',
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  pending: {
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: <Timer className="h-4 w-4" />,
  },
  Pending: {
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: <Timer className="h-4 w-4" />,
  },
  cancelled: {
    label: 'Cancelled',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: <XCircle className="h-4 w-4" />,
  },
  Cancelled: {
    label: 'Cancelled',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: <XCircle className="h-4 w-4" />,
  },
  Completed: {
    label: 'Completed',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  Approved: {
    label: 'Approved',
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  Rejected: {
    label: 'Rejected',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: <XCircle className="h-4 w-4" />,
  },
};

const formatTime = (time: string | { hours: number; minutes: number; seconds: number }): string => {
  if (!time) return '';
  
  let hours: number;
  let minutes: string;
  
  // Handle TimeSpan object
  if (typeof time === 'object') {
    hours = time.hours;
    minutes = String(time.minutes).padStart(2, '0');
  } else {
    // Handle string formats: "HH:mm:ss", "HH:mm:ss.fff", or "HH:mm"
    const timeParts = time.split(':');
    hours = parseInt(timeParts[0], 10);
    minutes = timeParts[1] || '00';
  }
  
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

export default function ProfileBookings() {
  const [bookings, setBookings] = useState<BookingHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<string>('all');

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const data = await profileService.getBookingHistory();
        setBookings(data);
        setLoadError(null);
      } catch (error) {
        console.error('Failed to fetch bookings:', error);
        setLoadError('Failed to load booking history. Please refresh and try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const filterBookings = (type?: string) => {
    return bookings.filter((booking) => {
      const matchesType = !type || type === 'all' || booking.bookingType.toLowerCase().includes(type);
      const matchesSearch = booking.facilityName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || booking.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesType && matchesSearch && matchesStatus;
    });
  };

  // Get filtered bookings for stats
  const filteredStudyBookings = filterBookings('study');
  const filteredSportsBookings = filterBookings('sports');
  const filteredAllBookings = filterBookings();

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        {/* Page title */}
        <div className="space-y-1.5">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        {/* 3 stat cards */}
        <div className="grid grid-cols-3 gap-4">
          {['blue', 'orange', 'green'].map((c) => (
            <div key={c} className="rounded-xl border bg-card p-4 text-center space-y-2">
              <Skeleton className="h-8 w-8 rounded-full mx-auto" />
              <Skeleton className="h-7 w-10 mx-auto" />
              <Skeleton className="h-3 w-24 mx-auto" />
            </div>
          ))}
        </div>
        {/* Filter bar */}
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Skeleton className="flex-1 h-10 rounded-md" />
            <Skeleton className="w-full sm:w-48 h-10 rounded-md" />
          </div>
        </div>
        {/* Tab strip */}
        <Skeleton className="h-10 w-full rounded-lg" />
        {/* Booking card grid */}
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border bg-card overflow-hidden">
              <div className="h-1 w-full bg-muted rounded-t-xl" />
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Skeleton className="w-9 h-9 rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full flex-shrink-0" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const BookingCard = ({ booking }: { booking: BookingHistory }) => {
    const status = statusConfig[booking.status] || {
      label: booking.status,
      color: 'bg-gray-100 text-gray-800',
      icon: <Clock className="h-4 w-4" />,
    };

    const isStudy = booking.bookingType === 'Study Area';

    return (
      <Card className="overflow-hidden hover:shadow-md transition-shadow">
        <div className={`h-1 ${isStudy ? 'bg-blue-500' : 'bg-orange-500'}`} />
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${isStudy ? 'bg-blue-100' : 'bg-orange-100'}`}>
                {isStudy ? (
                  <BookOpen className={`h-5 w-5 text-blue-600`} />
                ) : (
                  <Dumbbell className={`h-5 w-5 text-orange-600`} />
                )}
              </div>
              <div>
                <h3 className="font-semibold">{booking.facilityName}</h3>
                <Badge variant="outline" className="mt-1">
                  {booking.bookingType}
                </Badge>
              </div>
            </div>
            <Badge className={status.color}>
              {status.icon}
              <span className="ml-1">{status.label}</span>
            </Badge>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              {new Date(booking.bookingDate).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              {formatTime(booking.startTime)} - {formatTime(booking.endTime)}
            </div>
          </div>

          {booking.seatNumber && (
            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Armchair className="h-4 w-4" />
              Seat: {booking.seatNumber}
            </div>
          )}

          {booking.notes && (
            <p className="mt-3 text-sm text-muted-foreground line-clamp-2">
              {booking.notes}
            </p>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Booking History</h1>
        <p className="text-muted-foreground">
          View your study area and sports facility booking history
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4 text-center">
            <BookOpen className="h-8 w-8 mx-auto text-blue-600 mb-2" />
            <p className="text-2xl font-bold text-blue-600">{filteredStudyBookings.length}</p>
            <p className="text-sm text-blue-600/80">Study Bookings</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4 text-center">
            <Dumbbell className="h-8 w-8 mx-auto text-orange-600 mb-2" />
            <p className="text-2xl font-bold text-orange-600">{filteredSportsBookings.length}</p>
            <p className="text-sm text-orange-600/80">Sports Bookings</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4 text-center">
            <CheckCircle2 className="h-8 w-8 mx-auto text-green-600 mb-2" />
            <p className="text-2xl font-bold text-green-600">{filteredAllBookings.length}</p>
            <p className="text-sm text-green-600/80">Total Bookings</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by facility name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bookings List */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all" className="gap-2">
            <Calendar className="h-4 w-4" />
            All ({filteredAllBookings.length})
          </TabsTrigger>
          <TabsTrigger value="study" className="gap-2">
            <BookOpen className="h-4 w-4" />
            Study ({filteredStudyBookings.length})
          </TabsTrigger>
          <TabsTrigger value="sports" className="gap-2">
            <Dumbbell className="h-4 w-4" />
            Sports ({filteredSportsBookings.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          {loadError ? (
            <Card>
              <CardContent className="py-10 text-center text-red-600">
                <p className="font-medium">{loadError}</p>
              </CardContent>
            </Card>
          ) : filterBookings().length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {filterBookings().map((booking) => (
                <BookingCard key={`${booking.bookingType}-${booking.id}`} booking={booking} />
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </TabsContent>

        <TabsContent value="study" className="mt-6">
          {filterBookings('study').length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {filterBookings('study').map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))}
            </div>
          ) : (
            <EmptyState type="study" />
          )}
        </TabsContent>

        <TabsContent value="sports" className="mt-6">
          {filterBookings('sports').length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {filterBookings('sports').map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))}
            </div>
          ) : (
            <EmptyState type="sports" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ type }: { type?: string }) {
  const icon = type === 'study' ? (
    <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
  ) : type === 'sports' ? (
    <Dumbbell className="h-12 w-12 mx-auto mb-4 opacity-50" />
  ) : (
    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
  );

  return (
    <Card>
      <CardContent className="py-12 text-center text-muted-foreground">
        {icon}
        <p className="font-medium">No bookings found</p>
        <p className="text-sm mt-1">
          {type === 'study'
            ? 'Book a study seat to start your learning journey'
            : type === 'sports'
            ? 'Book a sports facility to stay active'
            : 'Your booking history will appear here'}
        </p>
      </CardContent>
    </Card>
  );
}
