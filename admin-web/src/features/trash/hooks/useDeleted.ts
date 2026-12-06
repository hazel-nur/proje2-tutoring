'use client';
import { useLoad } from '@/lib/useLoad';
import { trashApi } from '../services/trashApi';

export function useDeleted(yol: string) {
  return useLoad(() => trashApi.deleted(yol), [yol]);
}
