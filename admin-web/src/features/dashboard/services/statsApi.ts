import { get } from '@/lib/api';
import type { Stats } from '../types/stats.types';

export const statsApi = {
  get: () => get<Stats>('/stats'),
};
