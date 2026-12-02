import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/api';

// Used when the backend rejects an expired token: clear the cookie, then sign in again.
export function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL('/login', request.url));
  res.cookies.delete(TOKEN_COOKIE);
  return res;
}
