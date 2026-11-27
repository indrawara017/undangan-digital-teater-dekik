import { NextResponse } from 'next/server';

/**
 * Proxy Next.js 16 untuk menambahkan header privasi/anti-indexing pada rute admin,
 * auth, pencarian & status pesanan, endpoint API, dan undangan personal tamu.
 */
export function proxy() {
  const response = NextResponse.next();
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return response;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/login',
    '/register',
    '/orders',
    '/orders/:path*',
    '/undangan/:path*',
    '/api/:path*',
  ],
};
