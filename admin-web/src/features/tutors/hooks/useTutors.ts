'use client';
import { useLoad } from '@/lib/useLoad';
import { tutorApi } from '../services/tutorApi';

export function useTutors(onayli: string) {
  return useLoad(() => tutorApi.list(onayli), [onayli]);
}
