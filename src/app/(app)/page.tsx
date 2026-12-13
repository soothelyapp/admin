import type { Metric } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { ArrowUpRight, DownloadSimple, Pulse, UserCheck, UserPlus } from '@phosphor-icons/react/dist/ssr';
import { PageHeader, KpiCard, Section, Badge, Notice } from '@/components/ui';
import { BreakdownCard } from '@/components/charts';

export const metadata = { title: 'Overview' };

export default async function OverviewPage() {
  const { data, error } = await load<{ metrics: Metric[] }>('/v1/admin/metrics');
  const metrics = data?.metrics ?? [];
  const scalar = (key: string) => metrics.find((m): m is Extract<Metric, { kind: 'scalar' }> => m.kind === 'scalar' && m.key === key);
  const breakdown = (key: string) => metrics.find((m): m is Extract<Metric, { kind: 'breakdown' }> => m.kind === 'breakdown' && m.key === key);
  const planned = metrics.filter((m): m is Extract<Metric, { kind: 'planned' }> => m.kind === 'planned');

  const n = (key: string) => scalar(key)?.value;
  const installs = n('installs');
  // Share of all installs, as a whole percent. Only real ratios: the backend has no previous period to compare against.
  const share = (v?: number) => (v != null && installs ? `${Math.round((v / installs) * 100)}%` : undefined);
  const totals = [
    { key: 'installs', label: 'App installs', icon: DownloadSimple, badge: n('new7') ? `+${n('new7')}` : undefined, badgeIcon: ArrowUpRight, badgeTitle: 'New installs in the last 7 days' },
    { key: 'onboarded', label: 'Finished onboarding', icon: UserCheck, badge: share(n('onboarded')), badgeTitle: 'Of all installs' },
    { key: 'new7', label: 'New, last 7 days', icon: UserPlus, badge: share(n('new7')), badgeTitle: 'Of all installs' },
    { key: 'active7', label: 'Opened, last 7 days', icon: Pulse, badge: share(n('active7')), badgeTitle: 'Of all installs' },
  ];
  const charts = ['goal', 'look', 'voice', 'appearance'].map(breakdown).filter(Boolean) as Extract<Metric, { kind: 'breakdown' }>[];

  return (
    <>
      <PageHeader title="Overview" description="Usage totals and top preferences. Individual answers are never shown here." />
      <div className="space-y-5">
        {error ? <Notice tone="bad">{error}</Notice> : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {totals.map(({ key, ...t }) => (
            <KpiCard key={key} {...t} value={n(key) ?? '—'} />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {charts.map((b, i) => (
            // Checkerboard in the 2-column grid: bars, dots / dots, bars.
            <BreakdownCard key={b.key} title={b.label} rows={b.rows} variant={i % 4 === 0 || i % 4 === 3 ? 'bars' : 'dots'} />
          ))}
        </div>

        <Section
          title="Consent"
          description="How many people said yes to each optional use of their data. Counts only: who said yes is never shown. Research datasets may only include people counted here."
        >
          <ul className="divide-y divide-line">
            {[
              ['consent_research', 'Said yes to research'],
              ['consent_analytics', 'Said yes to usage stats'],
            ].map(([key, label]) => (
              <li key={key} className="flex items-center justify-between px-5 py-3">
                <p className="text-[13.5px] font-medium">{label}</p>
                <p className="text-[13.5px] tabular-nums">
                  {n(key) ?? '—'}
                  {share(n(key)) ? <span className="ml-2 text-[13px] text-muted">{share(n(key))} of installs</span> : null}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        {planned.length ? (
          <Section
            title="Engagement"
            description="These need a small events signal from the app. The slots are defined, so switching them on later is a one-line change."
            action={<Badge>Coming</Badge>}
          >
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
