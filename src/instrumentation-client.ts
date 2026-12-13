import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from './lib/sentry';

// Browser side: errors in the admin pages. NEXT_PUBLIC_SENTRY_DSN empty = off.
// No replay, no tracing; rules for what is sent are in lib/sentry.ts.
Sentry.init(sentryOptions(process.env.NEXT_PUBLIC_SENTRY_DSN));
