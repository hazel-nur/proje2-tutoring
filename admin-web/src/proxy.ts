// Next.js 16 "proxy" (eski adıyla middleware): oturumsuz kullanıcıyı /login'e yollar.
import { NextRequest, NextResponse } from 'next/server';

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const oturumVar = req.cookies.has('tutoring_rt');

  if (pathname === '/login') {
    return oturumVar ? NextResponse.redirect(new URL('/', req.url)) : NextResponse.next();
  }
  if (!oturumVar) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  return NextResponse.next();
}

export const config = {
  // /api rotaları ve statik dosyalar hariç tüm sayfalar
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
