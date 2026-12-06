import { del, get, patch } from '@/lib/api';
import type { Booking } from '../types/booking.types';

export const bookingApi = {
  list: (durum: string) => get<Booking[]>(`/bookings${durum ? `?durum=${durum}` : ''}`),
  setStatus: (id: string, durum: string) => patch(`/bookings/${id}/status`, { durum }),
  remove: (id: string) => del(`/bookings/${id}`),
};
