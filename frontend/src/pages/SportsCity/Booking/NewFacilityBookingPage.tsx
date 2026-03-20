import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  Stack,
  Typography
} from '@mui/material';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import SportsScoreRoundedIcon from '@mui/icons-material/SportsScoreRounded';
import api from '../../../services/api';
import { sportsCityBookingService } from '../../../services/sportsCityBookingService';
import { useAuth } from '../../../context/AuthContext';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';
import PointsSummaryCard from '../../../components/SportsCity/PointsSummaryCard';
import BookingModal from '../../../components/SportsCity/BookingModal';
import StudentBookingCard from '../../../components/SportsCity/StudentBookingCard';
import TodayBookingCard from '../../../components/SportsCity/TodayBookingCard';
import { BookingDto, ConnectedPlayer, Facility, StudentPoints, TodayBooking } from '../../../types';

const palette = {
  pageBg: '#f5f7fb',
  surface: '#ffffff',
  surfaceMuted: '#f3f4f6',
  border: '#e5e7eb',
  borderHover: '#d1d5db',
  textPrimary: '#0f1f3a',
  textMuted: '#6b7280',
  primary: '#102a4c',
  primaryDark: '#0b1d36',
  primarySoft: '#eaf1fb',
  heroDark: '#102a4c',
  heroMid: '#163660',
  heroLight: '#1f4678',
  accent: '#ff7a00',
  accentDark: '#e66f00'
};

const cardSx = {
  borderRadius: 3,
  border: `1px solid ${palette.border}`,
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)',
  backgroundColor: palette.surface,
  color: palette.textPrimary,
  transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
    borderColor: palette.borderHover
  }
};

const headingTextSx = { fontWeight: 800, color: palette.textPrimary, letterSpacing: 0.2 };
const subTextSx = { color: palette.textMuted };
const sectionHeaderSx = { ...headingTextSx, fontSize: '1rem' };
const heroChipSx = {
  bgcolor: 'rgba(255,255,255,0.16)',
  color: '#eff6ff',
  border: '1px solid rgba(255,255,255,0.26)'
};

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

  const availabilityLabel = `${todayBookings.length} scheduled today`;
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
        <Box sx={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Stack spacing={2} alignItems="center">
            <CircularProgress size={46} />
            <Typography variant="body1" color="text.secondary">
              Loading facility dashboard...
            </Typography>
          </Stack>
        </Box>
      </SportsCityLayout>
    );
  }

  if (!facility) {
    return (
      <SportsCityLayout>
        <Container maxWidth="sm" sx={{ py: 8 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => navigate('/sports-manage/facilities')}>
                Back
              </Button>
            }
          >
            Facility not found
          </Alert>
        </Container>
      </SportsCityLayout>
    );
  }

  return (
    <SportsCityLayout>
      <Box sx={{ minHeight: '100vh', backgroundColor: palette.pageBg, py: { xs: 2.5, md: 4 } }}>
      <Container maxWidth="xl">
        <Stack spacing={3}>
          <Card
            sx={{
              borderRadius: 3,
              border: `1px solid ${palette.primary}`,
              background: `linear-gradient(135deg, ${palette.heroDark} 0%, ${palette.heroMid} 60%, ${palette.heroLight} 100%)`,
              color: '#fff',
              boxShadow: '0 8px 24px rgba(30, 64, 175, 0.28)'
            }}
          >
            <CardContent sx={{ p: { xs: 2.25, md: 3 } }}>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, md: 8 }}>
                  <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.8)', letterSpacing: 1.3, fontWeight: 700 }}>
                    Facility Dashboard
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>
                    {facility.name}
                  </Typography>
                  <Typography variant="body1" sx={{ mt: 1, color: 'rgba(255,255,255,0.9)', maxWidth: 760 }}>
                    {facility.description || 'Book this facility for your next practice session.'}
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
                    <Chip
                      icon={<SportsScoreRoundedIcon sx={{ color: '#dbeafe !important' }} />}
                      label={facility.sportType}
                      sx={heroChipSx}
                    />
                    <Chip
                      icon={<LocationOnRoundedIcon sx={{ color: '#dbeafe !important' }} />}
                      label={facility.location}
                      sx={heroChipSx}
                    />
                    <Chip
                      icon={<AccessTimeRoundedIcon sx={{ color: '#dbeafe !important' }} />}
                      label="08:00 AM - 10:00 PM"
                      sx={heroChipSx}
                    />
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Stack spacing={1.2}>
                    <Button
                      variant="contained"
                      onClick={openBookingModal}
                      startIcon={<EventAvailableRoundedIcon />}
                      sx={{
                        bgcolor: palette.accent,
                        color: '#fff',
                        fontWeight: 800,
                        py: 1,
                        textTransform: 'none',
                        '&:hover': { bgcolor: palette.accentDark }
                      }}
                    >
                      {selectedSlot ? `Book ${selectedSlot}` : 'Book A Slot'}
                    </Button>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                      {availabilityLabel}
                    </Typography>
                    {selectedSlot && (
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                        Selected slot: {selectedSlot}
                      </Typography>
                    )}
                  </Stack>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Card sx={cardSx}>
                <CardContent>
                  <Typography variant="caption" sx={subTextSx}>My Bookings</Typography>
                  <Typography variant="h4" sx={{ ...headingTextSx, mt: 0.5 }}>{facilityBookings.length}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Card sx={cardSx}>
                <CardContent>
                  <Typography variant="caption" sx={subTextSx}>Pending</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5, color: palette.accent }}>{pendingCount}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Card sx={cardSx}>
                <CardContent>
                  <Typography variant="caption" sx={subTextSx}>Approved</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5, color: palette.textPrimary }}>{approvedCount}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Card sx={cardSx}>
                <CardContent>
                  <Typography variant="caption" sx={subTextSx}>Today</Typography>
                  <Typography variant="h4" sx={{ ...headingTextSx, mt: 0.5 }}>{todayBookings.length}</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <Stack spacing={2.5}>
                <Card sx={cardSx}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                      <Typography variant="subtitle1" sx={sectionHeaderSx}>
                        Choose Time Slot
                      </Typography>
                      <Typography variant="caption" sx={subTextSx}>
                        Only 1-hour booking allowed
                      </Typography>
                    </Stack>
                    <Divider sx={{ mb: 2, borderColor: palette.border }} />
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {slotOptions.map((slot) => {
                        const booked = isSlotBooked(slot);
                        const selected = selectedSlot === slot;

                        return (
                          <Chip
                            key={slot}
                            label={slot}
                            clickable={!booked}
                            onClick={() => {
                              if (!booked) {
                                setSelectedSlot((prev) => (prev === slot ? '' : slot));
                              }
                            }}
                            variant={selected ? 'filled' : 'outlined'}
                            sx={{
                              fontWeight: 600,
                              borderColor: booked ? palette.border : selected ? palette.primary : palette.borderHover,
                              color: booked ? palette.textMuted : selected ? '#ffffff' : palette.textPrimary,
                              bgcolor: booked ? palette.surfaceMuted : selected ? palette.primary : '#ffffff',
                              textDecoration: booked ? 'line-through' : 'none',
                              cursor: booked ? 'not-allowed' : 'pointer',
                              '&:hover': booked
                                ? { bgcolor: palette.surfaceMuted }
                                : {
                                    bgcolor: selected ? palette.primaryDark : palette.primarySoft,
                                    borderColor: selected ? palette.primaryDark : palette.primary
                                  }
                            }}
                          />
                        );
                      })}
                    </Box>
                  </CardContent>
                </Card>

                <Card sx={cardSx}>
                  <CardContent>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                      <EventBusyRoundedIcon color="primary" fontSize="small" />
                      <Typography variant="subtitle1" sx={sectionHeaderSx}>
                        Today&apos;s Schedule
                      </Typography>
                    </Stack>
                    <Divider sx={{ mb: 2, borderColor: palette.border }} />
                    <Stack spacing={1.25}>
                      {todayBookings.length > 0 ? (
                        todayBookings.map((booking) => <TodayBookingCard key={booking.id} booking={booking} />)
                      ) : (
                        <Typography variant="body2" sx={subTextSx}>
                          No bookings scheduled for today.
                        </Typography>
                      )}
                    </Stack>
                  </CardContent>
                </Card>

                <Card sx={cardSx}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                      <Typography variant="subtitle1" sx={sectionHeaderSx}>
                        Booking History
                      </Typography>
                      <Chip
                        label={`${facilityBookings.length} total`}
                        size="small"
                        variant="outlined"
                        sx={{ color: palette.primary, borderColor: palette.primary, bgcolor: palette.primarySoft }}
                      />
                    </Stack>
                    <Divider sx={{ mb: 2, borderColor: palette.border }} />

                    {facilityBookings.length > 0 ? (
                      <Grid container spacing={1.5}>
                        {facilityBookings.map((booking) => (
                          <Grid size={{ xs: 12 }} key={booking.id}>
                            <StudentBookingCard booking={booking} />
                          </Grid>
                        ))}
                      </Grid>
                    ) : (
                      <Stack spacing={1.5} alignItems="flex-start">
                        <Typography variant="body2" sx={subTextSx}>
                          You have no bookings for this facility yet.
                        </Typography>
                        <Button
                          variant="outlined"
                          onClick={openBookingModal}
                          sx={{ borderColor: palette.primary, color: palette.primary, '&:hover': { borderColor: palette.primaryDark, bgcolor: palette.primarySoft } }}
                        >
                          Create First Booking
                        </Button>
                      </Stack>
                    )}
                  </CardContent>
                </Card>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
              <Stack spacing={2.5}>
                <Card sx={cardSx}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ ...sectionHeaderSx, mb: 1.5 }}>
                      Overview
                    </Typography>
                    <Stack spacing={1.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" sx={subTextSx}>My Bookings</Typography>
                        <Typography variant="h6" fontWeight={800} color={palette.textPrimary}>{facilityBookings.length}</Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" sx={subTextSx}>Pending</Typography>
                        <Typography variant="h6" fontWeight={800} color={palette.accent}>{pendingCount}</Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" sx={subTextSx}>Approved</Typography>
                        <Typography variant="h6" fontWeight={800} color={palette.textPrimary}>{approvedCount}</Typography>
                      </Stack>
                      <Divider sx={{ borderColor: palette.border }} />
                      <Typography variant="body2" sx={subTextSx}>
                        {availabilityLabel}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>

                {studentPoints && (
                  <Card sx={cardSx}>
                    <CardContent>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                        <FitnessCenterRoundedIcon color="primary" fontSize="small" />
                        <Typography variant="subtitle1" sx={sectionHeaderSx}>
                          Points Overview
                        </Typography>
                      </Stack>
                      <PointsSummaryCard points={studentPoints} />
                    </CardContent>
                  </Card>
                )}

                <Card sx={cardSx}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ ...sectionHeaderSx, mb: 1.5 }}>
                      Quick Actions
                    </Typography>
                    <Stack spacing={1.25}>
                      <Button
                        variant="contained"
                        fullWidth
                        onClick={openBookingModal}
                        startIcon={<EventAvailableRoundedIcon />}
                        sx={{
                          bgcolor: palette.primary,
                          color: '#ffffff',
                          fontWeight: 800,
                          textTransform: 'none',
                          '&:hover': { bgcolor: palette.primaryDark }
                        }}
                      >
                        Book New Slot
                      </Button>
                      <Button
                        variant="outlined"
                        fullWidth
                        onClick={() => navigate('/sports-manage/facilities')}
                        sx={{
                          borderColor: palette.borderHover,
                          color: palette.textPrimary,
                          textTransform: 'none',
                          '&:hover': { borderColor: palette.primary, bgcolor: palette.primarySoft }
                        }}
                      >
                        View Facilities
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Stack>
            </Grid>
          </Grid>
        </Stack>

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
      </Container>
      </Box>
    </SportsCityLayout>
  );
};

export default NewFacilityBookingPage;
