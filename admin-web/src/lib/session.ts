// Cookie oturumu: access token (15 dk) ve refresh token (7 gün) httpOnly cookie'de tutulur.
// Tarayıcıdaki JavaScript token'ı göremez (XSS'e karşı); sadece sunucu tarafı okur.
import type { NextResponse } from 'next/server';

export const API_URL = process.env.API_URL || 'http://localhost:3000';
export const AT = 'tutoring_at';
export const RT = 'tutoring_rt';
export const USER = 'tutoring_user'; // sadece görüntüleme için (ad/email), gizli değil

const secure = process.env.COOKIE_SECURE === 'true';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  user?: { ad: string; email: string; role: string };
}

export function setSession(res: NextResponse, t: TokenPair) {
  const base = { sameSite: 'lax' as const, secure, path: '/' };
  res.cookies.set(AT, t.accessToken, { ...base, httpOnly: true, maxAge: 15 * 60 });
  res.cookies.set(RT, t.refreshToken, { ...base, httpOnly: true, maxAge: 7 * 24 * 3600 });
  if (t.user) {
    res.cookies.set(USER, encodeURIComponent(JSON.stringify({ ad: t.user.ad, email: t.user.email })), {
      ...base,
      httpOnly: false,
      maxAge: 7 * 24 * 3600,
    });
  }
}

export function clearSession(res: NextResponse) {
  for (const n of [AT, RT, USER]) res.cookies.set(n, '', { path: '/', maxAge: 0 });
}
