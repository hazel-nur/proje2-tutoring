import { get, patch } from '@/lib/api';
import type { Tutor } from '../types/tutor.types';

export const tutorApi = {
  list: (onayli: string) => get<Tutor[]>(`/tutor-profiles${onayli ? `?onayli=${onayli}` : ''}`),
  approve: (id: string, onayli: boolean) => patch(`/tutor-profiles/${id}/approve`, { onayli }),
};
