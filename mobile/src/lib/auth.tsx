import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, saveSession, setSessionExpiredHandler } from './api';
import { KEYS, readItem } from './storage';
import { registerPushToken, unregisterPushToken } from './push';
import type { AuthResponse, Role, User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, sifre: string) => Promise<void>;
  register: (ad: string, email: string, sifre: string, role: Exclude<Role, 'Admin'>) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const cikisYap = useCallback(async () => {
    await unregisterPushToken().catch(() => undefined);
    await api.post('/auth/logout').catch(() => undefined); // çevrimdışıysa sorun değil
    await clearSession();
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    (async () => {
      // Açılışta SecureStore'daki kullanıcı hemen gösterilir (çevrimdışı da açılır),
      // sonra sunucudan doğrulanır.
      const raw = await readItem(KEYS.user);
      const token = await readItem(KEYS.access);
      if (raw && token) {
        setUser(JSON.parse(raw));
        setLoading(false);
        try {
          const { data } = await api.get<User>('/auth/me');
          setUser(data);
          void registerPushToken();
        } catch {
          /* çevrimdışı: önbellekteki kullanıcı ile devam */
        }
      } else {
        setLoading(false);
      }
    })();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      login: async (email, sifre) => {
        const { data } = await api.post<AuthResponse>('/auth/login', { email, sifre });
        await saveSession(data);
        setUser(data.user);
        void registerPushToken();
      },
      register: async (ad, email, sifre, role) => {
        const { data } = await api.post<AuthResponse>('/auth/register', { ad, email, sifre, role });
        await saveSession(data);
        setUser(data.user);
        void registerPushToken();
      },
      logout: cikisYap,
    }),
    [user, loading, cikisYap],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return v;
}
