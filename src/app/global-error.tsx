'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import './globals.css';

// Last-resort page when the root layout itself fails. Reports the crash to Sentry
// (scrubbed, see lib/sentry.ts) and offers a retry.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" data-theme="light">
      <body className="min-h-full">
        <main className="mx-auto mt-24 max-w-md px-6">
          <h1 className="text-xl font-semibold">The admin hit a problem</h1>
          <p className="mt-2 text-sm opacity-75">
            It has been reported. Try again, and if it keeps happening, check that the Soothely API is up.
          </p>
          <button type="button" onClick={() => retry()} className="mt-6 rounded-md border px-4 py-2 text-sm font-medium">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
