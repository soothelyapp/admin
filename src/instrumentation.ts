import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from './lib/sentry';

// Server side (pages, server actions, the API proxy): Sentry starts once per server instance.
// SENTRY_DSN empty = off. Rules for what is sent are in lib/sentry.ts.
export function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' || process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init(sentryOptions(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN));
  }
}

// Errors Next.js catches while rendering or running a server action.
export const onRequestError = Sentry.captureRequestError;
