import axios from 'axios';
import {
  Facility,
  Booking,
  CreateBookingRequest,
  AvailableSlot,
  CancelBookingRequest,
  ApproveBookingRequest,
} from '../types/booking';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Facilities API
export const facilitiesApi = {
  getAll: async (includeInactive = false): Promise<Facility[]> => {
    const response = await axios.get(`${API_BASE_URL}/facilities`, {
      params: { includeInactive },
    });
    return response.data;
  },

  getById: async (id: number): Promise<Facility> => {
    const response = await axios.get(`${API_BASE_URL}/facilities/${id}`);
    return response.data;
  },

  getBySportType: async (sportType: string): Promise<Facility[]> => {
    const response = await axios.get(`${API_BASE_URL}/facilities/by-sport/${sportType}`);
    return response.data;
  },
};

// Bookings API
export const bookingsApi = {
  getMyBookings: async (): Promise<Booking[]> => {
    const response = await axios.get(`${API_BASE_URL}/bookings/my-bookings`);
    return response.data;
  },

  getUpcoming: async (): Promise<Booking[]> => {
    const response = await axios.get(`${API_BASE_URL}/bookings/upcoming`);
    return response.data;
  },

  getById: async (id: number): Promise<Booking> => {
    const response = await axios.get(`${API_BASE_URL}/bookings/${id}`);
    return response.data;
  },

  create: async (data: CreateBookingRequest): Promise<{ message: string; booking: Booking }> => {
    const response = await axios.post(`${API_BASE_URL}/bookings`, data);
    return response.data;
  },

  cancel: async (id: number, data: CancelBookingRequest): Promise<{ message: string }> => {
    const response = await axios.put(`${API_BASE_URL}/bookings/${id}/cancel`, data);
    return response.data;
  },

  getAvailableSlots: async (facilityId: number, date: string): Promise<AvailableSlot[]> => {
    const response = await axios.get(`${API_BASE_URL}/bookings/available-slots`, {
      params: { facilityId, date },
    });
    return response.data;
  },

  // Admin endpoints
  getAll: async (): Promise<Booking[]> => {
    const response = await axios.get(`${API_BASE_URL}/bookings/all`);
    return response.data;
  },

  getPending: async (): Promise<Booking[]> => {
    const response = await axios.get(`${API_BASE_URL}/bookings/pending`);
    return response.data;
  },

  approve: async (id: number, data: ApproveBookingRequest): Promise<{ message: string }> => {
    const response = await axios.put(`${API_BASE_URL}/bookings/${id}/approve`, data);
    return response.data;
  },
};
