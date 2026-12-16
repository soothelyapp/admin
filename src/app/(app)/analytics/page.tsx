import type { Metric, Trends } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { FEATURES } from '@/lib/features';
import { parseDays } from '@/lib/format';
import { PageHeader, Section, Badge, Notice } from '@/components/ui';
import { BreakdownCard } from '@/components/charts';
import {
  filterPlannedMetrics,
  RangeControl,
  TrendCard,
  TrendsNotice,
} from '@/components/trends';

export const metadata = { title: 'Analytics' };

export default async function AnalyticsPage({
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
  const breakdowns = metrics.filter((m): m is Extract<Metric, { kind: 'breakdown' }> => m.kind === 'breakdown');
  const planned = filterPlannedMetrics(
    metrics.filter((m): m is Extract<Metric, { kind: 'planned' }> => m.kind === 'planned'),
    Boolean(trends),
  );
  const groups = [...new Set(breakdowns.map((b) => b.group))];

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Totals only. Nobody’s name, email or individual answers are shown here."
        actions={<RangeControl days={days} basePath="/analytics" />}
      />
      <div className="space-y-6">
        {error ? <Notice tone="bad">{error}</Notice> : null}
        {trendsRes.error && trendsRes.error !== error ? (
          <TrendsNotice error={trendsRes.error} status={trendsRes.status} />
        ) : null}

        {trends ? (
          <>
            <div className="space-y-3">
              <h2 className="text-[15px] font-semibold tracking-tight">Messages</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {FEATURES.pushCampaigns ? (
                  <TrendCard title="Automatic pushes" trends={trends} seriesKey="pushes" variant="columns" />
                ) : null}
                <TrendCard title="Automatic emails" trends={trends} seriesKey="winbackEmails" variant="columns" />
                <TrendCard
                  title="Campaign emails sent"
                  trends={trends}
                  seriesKey="campaignEmail"
                  variant="columns"
                  failedCount={trends.totals.campaignEmailFailed}
                />
                {FEATURES.pushCampaigns ? (
                  <TrendCard
                    title="Campaign pushes sent"
                    trends={trends}
                    seriesKey="campaignPush"
                    variant="columns"
                    failedCount={trends.totals.campaignPushFailed}
                  />
                ) : null}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-[15px] font-semibold tracking-tight">Early list</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <TrendCard title="Sign-ups per day" trends={trends} seriesKey="waitlist" variant="columns" />
              </div>
            </div>
          </>
        ) : null}

        {groups.map((group) => (
          <div key={group} className="space-y-3">
            <h2 className="text-[15px] font-semibold tracking-tight">{group}</h2>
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
