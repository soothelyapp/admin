import type { Metric } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { PageHeader, Section, Badge, Notice } from '@/components/ui';
import { BreakdownCard } from '@/components/charts';

export const metadata = { title: 'Analytics' };

export default async function AnalyticsPage() {
  const { data, error } = await load<{ metrics: Metric[] }>('/v1/admin/metrics');
  const metrics = data?.metrics ?? [];
  const breakdowns = metrics.filter((m): m is Extract<Metric, { kind: 'breakdown' }> => m.kind === 'breakdown');
  const planned = metrics.filter((m): m is Extract<Metric, { kind: 'planned' }> => m.kind === 'planned');
  const groups = [...new Set(breakdowns.map((b) => b.group))];

  return (
    <>
      <PageHeader title="Analytics" description="Everything here is read from existing profile data — no extra tracking needed." />
      <div className="space-y-6">
        {error ? <Notice tone="bad">{error}</Notice> : null}

        {groups.map((group) => (
          <div key={group} className="space-y-3">
            <h2 className="text-[16px] font-semibold tracking-tight">{group}</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {breakdowns.filter((b) => b.group === group).map((b, i) => (
                <BreakdownCard key={b.key} title={b.label} rows={b.rows} variant={i % 2 === 0 ? 'bars' : 'dots'} />
              ))}
            </div>
          </div>
        ))}

        {planned.length ? (
          <Section title="Engagement" description="Needs a small events signal from the app." action={<Badge>Coming</Badge>}>
            <ul className="divide-y divide-line">
              {planned.map((p) => (
                <li key={p.key} className="px-5 py-3">
                  <p className="text-[13.5px] font-medium">{p.label}</p>
                  <p className="text-[13px] text-muted">{p.note}</p>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </div>
    </>
  );
}
