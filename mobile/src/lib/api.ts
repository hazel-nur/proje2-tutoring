// axios istemcisi: her isteğe access token ekler; 401 gelirse refresh token ile
// tek seferlik (single-flight) yenileme yapıp isteği tekrar dener.
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_URL } from './config';
import { KEYS, readItem, removeItem, saveItem } from './storage';
import type { AuthResponse } from './types';

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });

let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(fn: () => void) {
  onSessionExpired = fn;
}

export async function saveSession(r: AuthResponse) {
  await saveItem(KEYS.access, r.accessToken);
  await saveItem(KEYS.refresh, r.refreshToken);
  await saveItem(KEYS.user, JSON.stringify(r.user));
}

export async function clearSession() {
  await removeItem(KEYS.access);
  await removeItem(KEYS.refresh);
  await removeItem(KEYS.user);
}

api.interceptors.request.use(async (config) => {
  const token = await readItem(KEYS.access);
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshTokens(): Promise<string | null> {
  const refreshToken = await readItem(KEYS.refresh);
  if (!refreshToken) return null;
  try {
    // Döngüye girmemek için interceptor'suz çıplak axios kullanılır
    const { data } = await axios.post<AuthResponse>(`${API_URL}/auth/refresh`, { refreshToken }, { timeout: 15000 });
    await saveSession(data);
    return data.accessToken;
  } catch (e) {
    // Sadece sunucu "geçersiz" dediyse oturumu kapat; ağ hatasında (çevrimdışı) oturum korunur
    if (axios.isAxiosError(e) && e.response && e.response.status === 401) {
      await clearSession();
      onSessionExpired?.();
    }
    return null;
  }
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? '';
    if (error.response?.status === 401 && original && !original._retry && !url.includes('/auth/')) {
      original._retry = true;
      refreshing = refreshing ?? refreshTokens().finally(() => (refreshing = null));
      const yeni = await refreshing;
      if (yeni) {
        original.headers.set('Authorization', `Bearer ${yeni}`);
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

// Backend hata biçimi: { error, code }
export function hataMesaji(e: unknown): string {
  if (axios.isAxiosError(e)) {
    if (e.response?.data?.error) return String(e.response.data.error);
    if (!e.response) return 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.';
  }
  return e instanceof Error ? e.message : 'Bir hata oluştu.';
}

export function hataKodu(e: unknown): string | undefined {
  return axios.isAxiosError(e) ? e.response?.data?.code : undefined;
}
