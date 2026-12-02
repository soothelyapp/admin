'use client';

/**
 * A script that runs once during HTML parsing (before first paint) and is inert
 * when React renders it on the client — Next's "Preventing flash" pattern.
 * It must be a Client Component so the `type` differs between server and client.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
