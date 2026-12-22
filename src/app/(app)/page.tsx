import type { Metric, Trends } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { parseDays } from '@/lib/format';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { PageHeader, StatGroup, Section, Badge, Notice } from '@/components/ui';
import { BreakdownCard } from '@/components/charts';
import {
  filterPlannedMetrics,
  GettingStartedCard,
  RangeControl,
  TrendCard,
  TrendsNotice,
} from '@/components/trends';

export const metadata = { title: 'Overview' };

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const sp = await searchParams;
  const days = parseDays(sp.days);

  const [{ data, error }, trendsRes] = await Promise.all([
    load<{ metrics: Metric[] }>('/v1/admin/metrics'),
    load<Trends>(`/v1/admin/trends?days=${days}`),
  ]);

  const trends = trendsRes.data;
  const metrics = data?.metrics ?? [];
  const scalar = (key: string) => metrics.find((m): m is Extract<Metric, { kind: 'scalar' }> => m.kind === 'scalar' && m.key === key);
  const breakdown = (key: string) => metrics.find((m): m is Extract<Metric, { kind: 'breakdown' }> => m.kind === 'breakdown' && m.key === key);
  const planned = filterPlannedMetrics(
    metrics.filter((m): m is Extract<Metric, { kind: 'planned' }> => m.kind === 'planned'),
    Boolean(trends),
  );

  const n = (key: string) => scalar(key)?.value;
  const installs = n('installs');
  // Share of all app users, as a whole percent. Only real ratios: the backend has no previous period to compare against.
  const share = (v?: number) => (v != null && installs ? `${Math.round((v / installs) * 100)}%` : undefined);
  const totals = [
    { key: 'installs', label: 'App users', value: n('installs') ?? '-', badge: n('new7') ? `+${n('new7')}` : undefined, badgeIcon: ArrowUpRight, badgeTitle: 'New app users in the last 7 days', countUp: true },
    { key: 'onboarded', label: 'Finished onboarding', value: n('onboarded') ?? '-', badge: share(n('onboarded')), badgeTitle: 'Of all app users', countUp: true },
    { key: 'new7', label: 'New, last 7 days', value: n('new7') ?? '-', badge: share(n('new7')), badgeTitle: 'Of all app users', countUp: true },
    { key: 'active7', label: 'Opened, last 7 days', value: n('active7') ?? '-', badge: share(n('active7')), badgeTitle: 'Of all app users', countUp: true },
  ];
  const charts = ['goal', 'look', 'voice', 'appearance'].map(breakdown).filter(Boolean) as Extract<Metric, { kind: 'breakdown' }>[];

  const usageMax = trends
    ? trends.series.reduce((max, p) => Math.max(max, p.resets, p.walks, p.reads), 0)
    : 0;

  return (
    <>
      <PageHeader
        title="Overview"
        description="Usage totals and top preferences. Individual answers are never shown here."
        actions={<RangeControl days={days} basePath="/" />}
      />
      <div className="space-y-6">
        {error ? <Notice tone="bad">{error}</Notice> : null}
        {trendsRes.error && trendsRes.error !== error ? (
          <TrendsNotice error={trendsRes.error} status={trendsRes.status} />
        ) : null}

        <StatGroup items={totals} />

        {trends ? (
          <>
            <div className="space-y-3">
              <h2 className="text-[15px] font-semibold tracking-tight">People</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                <TrendCard title="Daily active people" trends={trends} seriesKey="active" variant="line" />
                <TrendCard title="New users" trends={trends} seriesKey="newUsers" variant="columns" />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight">What people use</h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  Finished per day. All three charts use the same scale, so you can compare them directly.
                </p>
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                <TrendCard title="Resets" trends={trends} seriesKey="resets" variant="columns" sharedMax={usageMax} />
                <TrendCard title="Walks" trends={trends} seriesKey="walks" variant="columns" sharedMax={usageMax} />
                <TrendCard title="Reads" trends={trends} seriesKey="reads" variant="columns" sharedMax={usageMax} />
              </div>
            </div>

            <GettingStartedCard funnel={trends.funnel} />
          </>
        ) : null}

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
                  {n(key) ?? '-'}
                  {share(n(key)) ? <span className="ml-2 text-[13px] text-muted">{share(n(key))} of app users</span> : null}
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
