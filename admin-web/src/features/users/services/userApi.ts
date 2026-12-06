import { del, get, patch } from '@/lib/api';
import type { User } from '../types/user.types';

export const userApi = {
  list: (q: string, rol: string) => get<User[]>(`/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(rol ? { role: rol } : {}) })}`),
  setRole: (id: string, role: string) => patch(`/users/${id}/role`, { role }),
  remove: (id: string) => del(`/users/${id}`),
};
