'use client';

import Link from 'next/link';
import { useActionState, useSyncExternalStore } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { removeWaitlistEntry, type FormState } from '@/app/actions';
import type { WaitlistItem } from '@/lib/api';
import { Empty, Notice, Section } from '@/components/ui';

const emptySub = () => () => {};

/** Formats ISO timestamps in the viewer's local timezone after hydration without SSR mismatch. */
function LocalDateTime({ iso }: { iso: string }) {
  const hydrated = useSyncExternalStore(emptySub, () => true, () => false);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return <span>{iso}</span>;
  const formatted = d.toLocaleString(
    undefined,
    hydrated
      ? { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' },
  );
  return (
    <time dateTime={iso} title={iso}>
      {formatted}
    </time>
  );
}

function listHref(q: string, before?: string) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (before) params.set('before', before);
  const qs = params.toString();
  return qs ? `/waitlist?${qs}` : '/waitlist';
}

export function WaitlistView({
  items,
  total,
  next,
  q,
  before,
  isAdmin,
}: {
  items: WaitlistItem[];
  total: number;
  next: string | null;
  q: string;
  before: string;
  isAdmin: boolean;
}) {
  const [removeState, removeAction, removing] = useActionState<FormState, FormData>(removeWaitlistEntry, {});
  const countLabel = `${total} ${total === 1 ? 'person' : 'people'}`;

  return (
    <Section title="Sign-ups" description={countLabel}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <form method="GET" action="/waitlist" className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-sm">
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              key={q}
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search by email…"
              aria-label="Search by email"
              className="input pl-8"
            />
          </div>
          <button type="submit" className="btn">Search</button>
          {q ? (
            <Link href="/waitlist" className="btn btn-ghost">Clear</Link>
          ) : null}
        </form>

        {before ? (
          <Link href={listHref(q)} className="btn btn-sm btn-ghost">
            Back to newest
          </Link>
        ) : null}
      </div>

      {removeState.error ? (
        <div className="border-b border-line px-5 py-3">
          <Notice tone="bad">{removeState.error}</Notice>
        </div>
      ) : null}

      {items.length === 0 ? (
        q ? (
          <Empty title={`No matches for “${q}”.`}>
            Try a different email or <Link href="/waitlist" className="link">clear the search</Link>.
          </Empty>
        ) : before ? (
          <Empty title="No more sign-ups.">
            <Link href="/waitlist" className="link">Back to newest</Link>
          </Empty>
        ) : (
          <Empty title="No one has joined yet.">Sign-ups from soothely.app show up here.</Empty>
        )
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-left text-[12.5px] text-muted">
                  <th className="px-5 py-2.5 font-medium">Email</th>
                  <th className="px-5 py-2.5 font-medium">Source</th>
                  <th className="px-5 py-2.5 font-medium">Joined</th>
                  {isAdmin ? <th className="px-5 py-2.5"><span className="sr-only">Actions</span></th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-surface-2/60">
                    <td className="px-5 py-3 font-medium">{item.email}</td>
                    <td className="px-5 py-3 text-muted">{item.source || '—'}</td>
                    <td className="num whitespace-nowrap px-5 py-3 text-muted">
                      <LocalDateTime iso={item.createdAt} />
                    </td>
                    {isAdmin ? (
                      <td className="px-5 py-3 text-right">
                        <form action={removeAction}>
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            disabled={removing}
                            onClick={(e) => {
                              if (!confirm(`Remove ${item.email} from the early list?`)) e.preventDefault();
                            }}
                            className="btn btn-sm btn-danger"
                          >
                            Remove
                          </button>
                        </form>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {next ? (
            <div className="flex justify-center border-t border-line px-5 py-3.5">
              <Link href={listHref(q, next)} className="btn btn-sm">
                Load more
              </Link>
            </div>
          ) : null}
        </>
      )}
    </Section>
  );
}
