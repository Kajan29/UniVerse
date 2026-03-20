import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Facility } from '../../../types';
import api from '../../../services/api';
import '../../../styles/SportsCity/FacilityBookingPage.css';

const FacilityBookingPage: React.FC = () => {
  const { facilityId } = useParams<{ facilityId: string }>();
  const navigate = useNavigate();
  
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [studentName, setStudentName] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [duration, setDuration] = useState('1');
  const [customStartHour, setCustomStartHour] = useState('08');
  const [customStartMinute, setCustomStartMinute] = useState('00');
  const [customEndHour, setCustomEndHour] = useState('09');
  const [customEndMinute, setCustomEndMinute] = useState('00');

  const hourOptions = Array.from({ length: 15 }, (_, i) => (i + 8).toString().padStart(2, '0'));
  const minuteOptions = ['00', '30'];

  const customTimeSlot = `${customStartHour}:${customStartMinute}-${customEndHour}:${customEndMinute}`;
  const selectedTimeSlot = timeSlot === 'custom' ? customTimeSlot : timeSlot;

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
      <div className="facility-booking-page">
        <div className="facilities-loading">
          <div className="spinner"></div>
          <p>Loading facility...</p>
        </div>
      </div>
    );
  }

  if (error || !facility) {
    return (
      <div className="facility-booking-page">
        <div className="facility-not-found">
          <h2>{error || 'Facility not found'}</h2>
          <button onClick={() => navigate('/sports-manage/facilities')} className="btn-back">
            Back to Facilities
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // TODO: Replace with actual API call
    console.log('Booking submitted:', {
      facilityId: facility.id,
      studentName,
      date,
      timeSlot: selectedTimeSlot,
      duration
    });

    alert(`Booking submitted for ${facility.name}!`);
    
    // Reset form
    setStudentName('');
    setDate('');
    setTimeSlot('');
    setDuration('1');
    setCustomStartHour('08');
    setCustomStartMinute('00');
    setCustomEndHour('09');
    setCustomEndMinute('00');
  };

  const totalPrice = facility.pricePerHour * Number(duration);
  const imageUrl = facility.imageUrl || getDefaultImage(facility.sportType);

  return (
    <div className="facility-booking-page">
      <button onClick={() => navigate('/sports-manage/facilities')} className="btn-back-simple">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Facilities
      </button>

      <div className="facility-booking-container">
        <div className="facility-booking-info">
          <img src={imageUrl} alt={facility.name} className="facility-booking-image" />
          <div className="facility-booking-details">
            <h1 className="facility-booking-title">{facility.name}</h1>
            <p className="facility-booking-description">{facility.description}</p>
            <div className="facility-booking-price">
              <span className="price-label">Price:</span>
              <span className="price-value">₹{facility.pricePerHour}/hour</span>
            </div>
          </div>
        </div>

        <div className="facility-booking-form-wrapper">
          <h2 className="form-title">Book This Facility</h2>
          <form onSubmit={handleSubmit} className="facility-booking-form">
            <div className="form-group">
              <label htmlFor="studentName">Student Name</label>
              <input
                type="text"
                id="studentName"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="date">Date</label>
              <input
                type="date"
                id="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="timeSlot">Time Slot</label>
              <select
                id="timeSlot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                <option value="">Select a time slot</option>
                <option value="06:00-08:00">06:00 AM - 08:00 AM</option>
                <option value="08:00-10:00">08:00 AM - 10:00 AM</option>
                <option value="10:00-12:00">10:00 AM - 12:00 PM</option>
                <option value="12:00-14:00">12:00 PM - 02:00 PM</option>
                <option value="14:00-16:00">02:00 PM - 04:00 PM</option>
                <option value="16:00-18:00">04:00 PM - 06:00 PM</option>
                <option value="18:00-20:00">06:00 PM - 08:00 PM</option>
                <option value="custom">Custom Time (00 or 30 minutes)</option>
              </select>
            </div>

            {timeSlot === 'custom' && (
              <div className="form-group">
                <label>Custom Time (only :00 or :30)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '8px', alignItems: 'center' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <select value={customStartHour} onChange={(e) => setCustomStartHour(e.target.value)}>
                      {hourOptions.map(hour => (
                        <option key={`start-hour-${hour}`} value={hour}>{hour}</option>
                      ))}
                    </select>
                    <select value={customStartMinute} onChange={(e) => setCustomStartMinute(e.target.value)}>
                      {minuteOptions.map(minute => (
                        <option key={`start-minute-${minute}`} value={minute}>{minute}</option>
                      ))}
                    </select>
                  </div>
                  <span>to</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <select value={customEndHour} onChange={(e) => setCustomEndHour(e.target.value)}>
                      {hourOptions.map(hour => (
                        <option key={`end-hour-${hour}`} value={hour}>{hour}</option>
                      ))}
                    </select>
                    <select value={customEndMinute} onChange={(e) => setCustomEndMinute(e.target.value)}>
                      {minuteOptions.map(minute => (
                        <option key={`end-minute-${minute}`} value={minute}>{minute}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <small style={{ color: '#555' }}>Selected: {customTimeSlot}</small>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="duration">Duration (hours)</label>
              <select
                id="duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
              >
                <option value="1">1 hour</option>
                <option value="2">2 hours</option>
                <option value="3">3 hours</option>
                <option value="4">4 hours</option>
              </select>
            </div>

            <div className="booking-summary">
              <div className="summary-row">
                <span>Duration:</span>
                <span>{duration} hour(s)</span>
              </div>
              <div className="summary-row">
                <span>Rate:</span>
                <span>₹{facility.pricePerHour}/hour</span>
              </div>
              <div className="summary-row total">
                <span>Total:</span>
                <span>₹{totalPrice}</span>
              </div>
            </div>

            <button type="submit" className="btn-submit-booking">
              Confirm Booking
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FacilityBookingPage;
