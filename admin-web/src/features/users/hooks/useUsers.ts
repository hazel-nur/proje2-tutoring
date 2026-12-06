'use client';
import { useLoad } from '@/lib/useLoad';
import { userApi } from '../services/userApi';

export function useUsers(q: string, rol: string) {
  return useLoad(() => userApi.list(q, rol), [q, rol]);
}
