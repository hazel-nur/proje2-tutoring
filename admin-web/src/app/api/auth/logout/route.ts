import { NextRequest, NextResponse } from 'next/server';
import { API_URL, AT, clearSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  const at = req.cookies.get(AT)?.value;
  if (at) {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${at}` },
    }).catch(() => undefined);
  }
  const res = NextResponse.json({ ok: true });
  clearSession(res);
  return res;
}
