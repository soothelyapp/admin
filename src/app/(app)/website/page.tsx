import Link from 'next/link';
import type { SiteSections } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { PageHeader, Section, Notice } from '@/components/ui';
import { SITE_SECTIONS } from '@/lib/site-sections';

export const metadata = { title: 'Website' };

export default async function WebsitePage() {
  const { data, error } = await load<{ sections: SiteSections }>('/v1/admin/site');
  const sections = data?.sections ?? {};

  return (
    <>
      <PageHeader title="Website" description="Edit the marketing site’s content. Changes are live on its next load, with no redeploy." />
      <div className="space-y-6">
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <Notice tone="info">
          The site reads this from <code className="rounded bg-surface px-1 py-0.5 font-mono text-[12px]">/v1/site/content</code>, the same way the app reads its config. Edit a section, save, and it is live.
        </Notice>

        {SITE_SECTIONS.map((sec) => (
          <Section
            key={sec.key}
            title={sec.label}
            action={<Link href={`/website/${sec.key}`} className="btn btn-sm">Edit</Link>}
          >
            <dl className="divide-y divide-line">
              {sec.fields.map((f) => {
                const v = sections[sec.key]?.[f.key] ?? '';
                return (
                  <div key={f.key} className="flex gap-4 px-5 py-3 text-[13.5px]">
                    <dt className="w-44 shrink-0 text-muted">{f.label}</dt>
                    <dd className="min-w-0 flex-1 truncate">{v || <span className="text-muted">-</span>}</dd>
                  </div>
                );
              })}
            </dl>
          </Section>
        ))}
      </div>
    </>
  );
}
