import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import SportsScoreRoundedIcon from '@mui/icons-material/SportsScoreRounded';
import { Facility } from '../../../types';
import api from '../../../services/api';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';

const palette = {
  pageBg: '#06172b',
  pageBgAlt: '#0a2340',
  surface: 'rgba(11, 30, 54, 0.72)',
  surfaceSoft: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.2)',
  borderHover: 'rgba(255, 255, 255, 0.34)',
  textPrimary: '#f8fbff',
  textMuted: 'rgba(225, 235, 250, 0.78)',
  primary: '#0e2746',
  primaryDark: '#081a30',
  heroDark: 'rgba(5, 16, 32, 0.85)',
  heroMid: 'rgba(8, 33, 63, 0.75)',
  heroLight: 'rgba(16, 58, 102, 0.52)',
  accent: '#ff7a00',
  accentDark: '#d96300'
};

const cardSx = {
  borderRadius: 3,
  border: `1px solid ${palette.border}`,
  boxShadow: '0 14px 34px rgba(3, 12, 25, 0.45)',
  backgroundColor: palette.surface,
  backdropFilter: 'blur(10px)',
  transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 18px 36px rgba(3, 12, 25, 0.55)',
    borderColor: palette.borderHover
  }
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    color: palette.textPrimary,
    backgroundColor: 'rgba(255,255,255,0.04)',
    '& fieldset': { borderColor: 'rgba(255,255,255,0.22)' },
    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.36)' },
    '&.Mui-focused fieldset': { borderColor: palette.accent }
  },
  '& .MuiInputLabel-root': {
    color: 'rgba(223,233,248,0.82)'
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: '#ffd3aa'
  },
  '& .MuiSvgIcon-root': {
    color: 'rgba(223,233,248,0.82)'
  }
};

const FacilityBookingPage: React.FC = () => {
  const { facilityId } = useParams<{ facilityId: string }>();
  const navigate = useNavigate();
  
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [studentName, setStudentName] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const duration = '1';
  const slotOptions = Array.from({ length: 14 }, (_, index) => {
    const hour = 8 + index;
    const start = `${hour.toString().padStart(2, '0')}:00`;
    const end = `${(hour + 1).toString().padStart(2, '0')}:00`;
    return `${start}-${end}`;
  });

  useEffect(() => {
    if (facilityId) {
      fetchFacility();
    }
  }, [facilityId]);

  const fetchFacility = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get<Facility>(`/facilities/${facilityId}`);
      setFacility(response.data);
    } catch (err: any) {
      console.error('Error fetching facility:', err);
      setError(err.response?.data?.message || 'Failed to load facility');
    } finally {
      setLoading(false);
    }
  };

  const getDefaultImage = (sportType: string): string => {
    const imageMap: { [key: string]: string } = {
      'Cricket': 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&h=400&fit=crop',
      'Football': 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&h=400&fit=crop',
      'Badminton': 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=400&fit=crop',
      'Basketball': 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&h=400&fit=crop',
      'Tennis': 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800&h=400&fit=crop',
      'Swimming': 'https://images.unsplash.com/photo-1576610616656-d3aa5d1f4534?w=800&h=400&fit=crop',
    };
    return imageMap[sportType] || 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&h=400&fit=crop';
  };

  if (loading) {
    return (
      <SportsCityLayout>
        <Box sx={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Stack spacing={2} alignItems="center">
            <CircularProgress size={44} sx={{ color: palette.accent }} />
            <Typography sx={{ color: palette.textMuted }}>Loading facility...</Typography>
          </Stack>
        </Box>
      </SportsCityLayout>
    );
  }

  if (error || !facility) {
    return (
      <SportsCityLayout>
        <Container maxWidth="sm" sx={{ py: 8 }}>
          <Alert
            severity="error"
            sx={{ bgcolor: '#2b1f24', color: '#ffd8dd', border: '1px solid #6e2a35' }}
            action={
              <Button color="inherit" size="small" onClick={() => navigate('/sports-manage/facilities')}>
                Back
              </Button>
            }
          >
            {error || 'Facility not found'}
          </Alert>
        </Container>
      </SportsCityLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!slotOptions.includes(timeSlot)) {
      alert('Only 1-hour booking allowed. Please select a valid slot.');
      return;
    }
    
    // TODO: Replace with actual API call
    console.log('Booking submitted:', {
      facilityId: facility.id,
      studentName,
      date,
      timeSlot,
      duration
    });

    alert(`Booking submitted for ${facility.name}!`);
    
    // Reset form
    setStudentName('');
    setDate('');
    setTimeSlot('');
  };

  const totalPrice = facility.pricePerHour * Number(duration);
  const imageUrl = facility.imageUrl || getDefaultImage(facility.sportType);

  return (
    <SportsCityLayout>
      <Box
        sx={{
          minHeight: '100vh',
          background: `radial-gradient(circle at 12% 18%, #16345d 0%, ${palette.pageBg} 48%), linear-gradient(180deg, ${palette.pageBgAlt} 0%, ${palette.pageBg} 100%)`,
          py: { xs: 2.5, md: 4 }
        }}
      >
        <Container maxWidth="xl">
          <Stack spacing={3}>
            <Button
              startIcon={<ArrowBackRoundedIcon />}
              variant="outlined"
              onClick={() => navigate('/sports-manage/facilities')}
              sx={{
                alignSelf: 'flex-start',
                borderColor: 'rgba(255,255,255,0.28)',
                color: '#fef3e8',
                textTransform: 'none',
                backdropFilter: 'blur(6px)',
                '&:hover': { borderColor: palette.accent, backgroundColor: 'rgba(255,255,255,0.05)' }
              }}
            >
              Back to Facilities
            </Button>

            <Card
              sx={{
                borderRadius: 3,
                border: `1px solid ${palette.primary}`,
                background: `linear-gradient(128deg, ${palette.heroDark} 0%, ${palette.heroMid} 42%, ${palette.heroLight} 100%), url(${imageUrl}) center / cover`,
                color: '#fff',
                boxShadow: '0 18px 40px rgba(3, 12, 24, 0.58)',
                overflow: 'hidden'
              }}
            >
              <CardContent sx={{ p: { xs: 2.25, md: 3 } }}>
                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.8)', letterSpacing: 1.3, fontWeight: 700 }}>
                      Facility Booking
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>
                      {facility.name}
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 1, color: 'rgba(255,255,255,0.9)', maxWidth: 760 }}>
                      {facility.description || 'Book this facility for your next session.'}
                    </Typography>
                    <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
                      <Chip
                        icon={<SportsScoreRoundedIcon sx={{ color: '#dbeafe !important' }} />}
                        label={facility.sportType}
                        sx={{ bgcolor: palette.surfaceSoft, color: '#eff6ff', border: '1px solid rgba(255,255,255,0.3)' }}
                      />
                      <Chip
                        icon={<LocationOnRoundedIcon sx={{ color: '#dbeafe !important' }} />}
                        label={facility.location}
                        sx={{ bgcolor: palette.surfaceSoft, color: '#eff6ff', border: '1px solid rgba(255,255,255,0.3)' }}
                      />
                      <Chip
                        icon={<AccessTimeRoundedIcon sx={{ color: '#dbeafe !important' }} />}
                        label="08:00 AM - 10:00 PM"
                        sx={{ bgcolor: palette.surfaceSoft, color: '#eff6ff', border: '1px solid rgba(255,255,255,0.3)' }}
                      />
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>₹{facility.pricePerHour}/hour</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>Standard student rate</Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, lg: 5 }}>
                <Card sx={cardSx}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: palette.textPrimary, mb: 1.5 }}>
                      Facility Preview
                    </Typography>
                    <Box
                      component="img"
                      src={imageUrl}
                      alt={facility.name}
                      sx={{ width: '100%', height: 280, objectFit: 'cover', borderRadius: 2, border: `1px solid ${palette.border}` }}
                    />
                    <Stack spacing={0.8} sx={{ mt: 1.5 }}>
                      <Typography variant="body2" sx={{ color: palette.textMuted }}>
                        Sport: <Box component="span" sx={{ color: palette.textPrimary, fontWeight: 700 }}>{facility.sportType}</Box>
                      </Typography>
                      <Typography variant="body2" sx={{ color: palette.textMuted }}>
                        Location: <Box component="span" sx={{ color: palette.textPrimary, fontWeight: 700 }}>{facility.location}</Box>
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, lg: 7 }}>
                <Card sx={cardSx}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: palette.textPrimary, mb: 1.5 }}>
                      Book This Facility
                    </Typography>
                    <Divider sx={{ mb: 2, borderColor: palette.border }} />
                    <Typography variant="body2" sx={{ color: palette.textMuted, mb: 2 }}>
                      Only 1-hour booking allowed.
                    </Typography>

                    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
                      <TextField
                        label="Student Name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        required
                        fullWidth
                        sx={fieldSx}
                      />

                      <TextField
                        label="Date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        inputProps={{ min: new Date().toISOString().split('T')[0] }}
                        required
                        fullWidth
                        sx={fieldSx}
                      />

                      <TextField
                        select
                        label="Time Slot"
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        required
                        fullWidth
                        sx={fieldSx}
                      >
                        <MenuItem value="">Select a time slot</MenuItem>
                        {slotOptions.map((slot) => (
                          <MenuItem key={slot} value={slot}>{slot}</MenuItem>
                        ))}
                      </TextField>

                      <TextField
                        select
                        label="Duration (hours)"
                        value={duration}
                        disabled
                        required
                        fullWidth
                        sx={fieldSx}
                      >
                        <MenuItem value="1">1 hour</MenuItem>
                      </TextField>

                      <Card sx={{ ...cardSx, boxShadow: 'none', borderStyle: 'dashed', backgroundColor: 'rgba(255,255,255,0.04)' }}>
                        <CardContent sx={{ py: 1.5 }}>
                          <Stack spacing={0.8}>
                            <Stack direction="row" justifyContent="space-between">
                              <Typography variant="body2" sx={{ color: palette.textMuted }}>Duration</Typography>
                              <Typography variant="body2" sx={{ color: palette.textPrimary, fontWeight: 700 }}>{duration} hour(s)</Typography>
                            </Stack>
                            <Stack direction="row" justifyContent="space-between">
                              <Typography variant="body2" sx={{ color: palette.textMuted }}>Rate</Typography>
                              <Typography variant="body2" sx={{ color: palette.textPrimary, fontWeight: 700 }}>₹{facility.pricePerHour}/hour</Typography>
                            </Stack>
                            <Divider sx={{ borderColor: palette.border }} />
                            <Stack direction="row" justifyContent="space-between">
                              <Typography variant="subtitle2" sx={{ color: palette.textPrimary, fontWeight: 800 }}>Total</Typography>
                              <Typography variant="subtitle2" sx={{ color: palette.accent, fontWeight: 800 }}>₹{totalPrice}</Typography>
                            </Stack>
                          </Stack>
                        </CardContent>
                      </Card>

                      <Button
                        type="submit"
                        variant="contained"
                        startIcon={<EventAvailableRoundedIcon />}
                        sx={{
                          bgcolor: palette.accent,
                          color: '#fff',
                          fontWeight: 800,
                          textTransform: 'none',
                          py: 1.2,
                          '&:hover': { bgcolor: palette.accentDark }
                        }}
                      >
                        Confirm Booking
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Stack>
        </Container>
      </Box>
    </SportsCityLayout>
  );
};

export default FacilityBookingPage;
