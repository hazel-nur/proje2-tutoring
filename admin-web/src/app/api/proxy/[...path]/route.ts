// Tarayıcı -> Next (cookie) -> Backend (Bearer). Token süresi dolmuşsa refresh ile yenilenir.
import { NextRequest, NextResponse } from 'next/server';
import { API_URL, AT, RT, TokenPair, clearSession, setSession } from '@/lib/session';

async function refresh(rt: string): Promise<TokenPair | null> {
  const r = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: rt }),
    cache: 'no-store',
  }).catch(() => null);
  if (!r || !r.ok) return null;
  return (await r.json()) as TokenPair;
}

async function forward(req: NextRequest, path: string[], token: string | undefined, body: string | undefined) {
  const url = `${API_URL}/${path.join('/')}${req.nextUrl.search}`;
  const headers: Record<string, string> = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return fetch(url, { method: req.method, headers, body, cache: 'no-store' });
}

async function handler(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const body = ['GET', 'HEAD', 'DELETE'].includes(req.method) ? undefined : await req.text();
  let at = req.cookies.get(AT)?.value;
  const rt = req.cookies.get(RT)?.value;
  let renewed: TokenPair | null = null;

  // access token çerezi süresi dolup silinmişse önce yenile
  if (!at && rt) {
    renewed = await refresh(rt);
    at = renewed?.accessToken;
  }

  let r: Response;
  try {
    r = await forward(req, path, at, body);
    if (r.status === 401 && rt && !renewed) {
      renewed = await refresh(rt);
      if (renewed) r = await forward(req, path, renewed.accessToken, body);
    }
  } catch {
    return NextResponse.json({ error: 'Backend\'e ulaşılamadı.', code: 'BACKEND_DOWN' }, { status: 502 });
  }

  const text = await r.text();
  const res = new NextResponse(text || null, {
    status: r.status,
    headers: { 'Content-Type': r.headers.get('content-type') || 'application/json' },
  });
  if (renewed) setSession(res, renewed);
  else if (r.status === 401) clearSession(res);
  return res;
}

export { handler as GET, handler as POST, handler as PATCH, handler as PUT, handler as DELETE };
