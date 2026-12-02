import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const TOKEN_COOKIE = 'soothely_admin';

// Optimistic check only: sends signed-out visitors to /login. The backend still
// verifies the token on every request, so a forged cookie gets nothing.
export function proxy(request: NextRequest) {
  const signedIn = request.cookies.has(TOKEN_COOKIE);
  const onLogin = request.nextUrl.pathname === '/login';
  if (!signedIn && !onLogin) return NextResponse.redirect(new URL('/login', request.url));
  if (signedIn && onLogin) return NextResponse.redirect(new URL('/', request.url));
  return NextResponse.next();
}

export const config = {
  // Skip Next internals, the logout route, and any static file with an extension
  // (images, icons) — otherwise the auth redirect would swallow /turtle.png etc.
  matcher: ['/((?!_next/|logout|.*\\.[\\w]+$).*)'],
};
