import { NextRequest, NextResponse } from 'next/server';
import { API_URL, setSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  let r: Response;
  try {
    r = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: body.email, sifre: body.sifre }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: 'Backend\'e ulaşılamadı.', code: 'BACKEND_DOWN' }, { status: 502 });
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return NextResponse.json(data, { status: r.status });

  // Bu panel sadece Admin içindir: başka rolle girildiyse oturumu hemen kapat
  if (data.user?.role !== 'Admin') {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${data.accessToken}` },
    }).catch(() => undefined);
    return NextResponse.json({ error: 'Bu panel sadece Admin rolü içindir.', code: 'FORBIDDEN' }, { status: 403 });
  }

  const res = NextResponse.json({ user: data.user });
  setSession(res, data);
  return res;
}
