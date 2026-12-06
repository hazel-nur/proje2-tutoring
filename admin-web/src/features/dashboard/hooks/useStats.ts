'use client';
import { useLoad } from '@/lib/useLoad';
import { statsApi } from '../services/statsApi';

export function useStats() {
  return useLoad(() => statsApi.get());
}
