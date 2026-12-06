'use client';
import { useLoad } from '@/lib/useLoad';
import { bookingApi } from '../services/bookingApi';

export function useBookings(durum: string) {
  return useLoad(() => bookingApi.list(durum), [durum]);
}
