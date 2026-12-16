import Link from 'next/link';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import type { Role } from '@/components/nav';
import type { WaitlistPageData } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { Notice, PageHeader } from '@/components/ui';
import { WaitlistView } from '@/components/WaitlistView';

export const metadata = { title: 'Early list' };

export default async function WaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; before?: string }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const before = typeof sp.before === 'string' ? sp.before.trim() : '';

  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (before) params.set('before', before);
  const qs = params.toString();

  const [{ data, error }, me] = await Promise.all([
    load<WaitlistPageData>(`/v1/admin/waitlist${qs ? `?${qs}` : ''}`),
    load<{ admin: { role: Role } }>('/v1/admin/me'),
  ]);

  const isAdmin = me.data?.admin.role === 'admin';
  const csvHref = q ? `/api/waitlist/csv?q=${encodeURIComponent(q)}` : '/api/waitlist/csv';
  const retryHref = qs ? `/waitlist?${qs}` : '/waitlist';

  return (
    <>
      <PageHeader
        title="Early list"
        description="People who joined from the website. They get one email when Soothely launches."
        crumbs={[{ href: '/website', label: 'Website' }]}
        actions={
          isAdmin && !error ? (
            <a href={csvHref} download="soothely-early-list.csv" className="btn">
              <DownloadSimple size={15} />
              Download CSV
            </a>
          ) : null
        }
      />

      <div className="space-y-6">
        {error || !data ? (
          <Notice tone="bad">
            <p>
              The early list couldn&apos;t load.{' '}
              <Link href={retryHref} className="link">
                Try again
              </Link>
              .
            </p>
            {error ? <p className="mt-1 text-[12.5px] text-muted">{error}</p> : null}
          </Notice>
        ) : (
          <WaitlistView
            items={data.items}
            total={data.total}
            next={data.next}
            q={q}
            before={before}
            isAdmin={isAdmin}
          />
        )}
      </div>
    </>
  );
}
