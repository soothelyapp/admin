import type { Breadcrumb, ErrorEvent } from '@sentry/nextjs';

/*
  F44 error tracking for the admin panel (Sentry), shared by the server and browser set-up.
  Same rules as the API (backend/src/lib/monitoring.ts): errors only, and no personal data:
  no user, no IP, no headers or cookies (the admin session), no request bodies or query
  strings, and emails, tokens and 6-digit codes blanked out of messages.
*/

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const BEARER = /Bearer\s+[\w.-]+/gi;
const CODE = /\b\d{6}\b/g;

export const scrubText = (s: string) =>
  s.replace(JWT, '[token]').replace(BEARER, 'Bearer [token]').replace(EMAIL, '[email]').replace(CODE, '[code]');

const withoutQuery = (url: string) => url.split('?')[0].split('#')[0];

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.extra;
  if (event.request) event.request = { method: event.request.method, url: event.request.url && withoutQuery(event.request.url) };
  if (event.message) event.message = scrubText(event.message);
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = scrubText(ex.value);
    for (const frame of ex.stacktrace?.frames ?? []) delete frame.vars;
  }
  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map(scrubBreadcrumb).filter((b): b is Breadcrumb => b !== null);
  return event;
}

export function scrubBreadcrumb(b: Breadcrumb): Breadcrumb | null {
  if (b.category === 'console') return null;
  const out: Breadcrumb = { ...b, message: b.message && scrubText(b.message) };
  if (b.data) {
    out.data = {};
    for (const key of ['method', 'status_code', 'url', 'from', 'to']) {
      const v = b.data[key];
      if (v !== undefined) out.data[key] = (key === 'url' || key === 'from' || key === 'to') && typeof v === 'string' ? withoutQuery(v) : v;
    }
  }
  return out;
}

/** Options shared by every runtime. DSN empty = Sentry off. */
export const sentryOptions = (dsn: string | undefined) => ({
  dsn,
  enabled: !!dsn && process.env.NODE_ENV === 'production',
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.VERCEL_ENV || 'production',
  // Sentry 11 dropped sendDefaultPii and collects by default, the visitor's IP included; all of it is off here.
  dataCollection: {
    userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false,
    databaseQueryData: false, stackFrameVariables: false,
  },
  tracesSampleRate: 0,
  maxBreadcrumbs: 40,
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
});
