import Link from 'next/link';
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';
import type { Metric, TrendFunnel, TrendKey, Trends } from '@/lib/api';
import { cn, formatTrendDay, shiftYmd, VALID_DAYS, type TrendDays } from '@/lib/format';
import { Notice, Section } from '@/components/ui';
import { TrendPlot, type PlotPoint } from '@/components/trend-plot';

/** Planned-metric keys that are now actually shown once trends load. */
const SHOWN_BY_TRENDS = new Set([
  'sessions',
  'comfort_sessions',
  'comfort_me',
  'comfort_me_sessions',
  'resets',
  'walks',
  'reads',
]);

export function filterPlannedMetrics(
  planned: Extract<Metric, { kind: 'planned' }>[],
  trendsLoaded: boolean,
): Extract<Metric, { kind: 'planned' }>[] {
  if (!trendsLoaded) return planned;
  return planned.filter((p) => !SHOWN_BY_TRENDS.has(p.key));
}

export function TrendsNotice({ error, status }: { error?: string; status?: number }) {
  if (!error) return null;
  if (status === 404) {
    return (
      <Notice tone="warn">
        Trends over time are not available from this backend version yet. Totals and breakdowns below are still live.
      </Notice>
    );
  }
  return <Notice tone="bad">{error}</Notice>;
}

export function RangeControl({ days, basePath }: { days: TrendDays; basePath: string }) {
  return (
    <nav aria-label="Time range" className="inline-flex items-center gap-0.5 rounded-md border border-line bg-surface-2 p-0.5">
      {VALID_DAYS.map((d) => {
        const active = d === days;
        return (
          <Link
            key={d}
            href={`${basePath}?days=${d}`}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-8 items-center whitespace-nowrap rounded-[5px] px-2.5 text-[12.5px] font-medium transition-colors',
              active ? 'border border-line bg-surface text-ink' : 'border border-transparent text-muted hover:text-ink',
            )}
          >
            {d} days
          </Link>
        );
      })}
    </nav>
  );
}

function comparisonText({
  total,
  previous,
  days,
  trackedWholePrev,
}: {
  total: number;
  previous: number;
  days: number;
  trackedWholePrev: boolean;
}): string | null {
  if (!trackedWholePrev || previous <= 0) return null;
  const diff = total - previous;
  const pct = Math.round((Math.abs(diff) / previous) * 100);
  if (pct === 0) return `Same as the ${days} days before`;
  if (diff > 0) return `${pct}% more than the ${days} days before`;
  return `${pct}% less than the ${days} days before`;
}

export function TrendCard({
  title,
  trends,
  seriesKey,
  variant,
  sharedMax,
  failedCount,
}: {
  title: string;
  trends: Trends;
  seriesKey: TrendKey;
  variant: 'columns' | 'line';
  sharedMax?: number;
  failedCount?: number;
}) {
  const isActiveSeries = seriesKey === 'active';
  const activeSince = trends.activeSince;
  const prevStart = shiftYmd(trends.from, -trends.days);
  const trackedWholePrev = isActiveSeries
    ? activeSince !== null && prevStart !== null && activeSince <= prevStart
    : true;

  const total = trends.totals[seriesKey];
  const previous = trends.previous[seriesKey];
  const comparison = comparisonText({ total, previous, days: trends.days, trackedWholePrev });

  const points: PlotPoint[] = trends.series.map((p) => {
    const recorded = isActiveSeries ? activeSince !== null && p.day >= activeSince : true;
    return {
      day: p.day,
      label: formatTrendDay(p.day),
      value: p[seriesKey],
      recorded,
    };
  });

  const recordedPoints = points.filter((p) => p.recorded);
  const hasData = recordedPoints.some((p) => p.value > 0) || total > 0;
  const localMax = recordedPoints.reduce((m, p) => Math.max(m, p.value), 0);
  const maxY = sharedMax !== undefined ? Math.max(sharedMax, localMax) : localMax;

  let peakPoint = recordedPoints[0];
  for (const p of recordedPoints) {
    if (!peakPoint || p.value > peakPoint.value) peakPoint = p;
  }

  const summary =
    recordedPoints.length > 0 && hasData
      ? `${title}: ${total.toLocaleString('en-IN')} over ${trends.days} days (${formatTrendDay(trends.from)} to ${formatTrendDay(trends.to)}), peak ${localMax.toLocaleString('en-IN')} on ${peakPoint?.label ?? ''}.`
      : `${title}: nothing recorded in this period yet.`;

  const lastDay = points[points.length - 1]?.day;

  return (
    <section className="card min-w-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
          <p className="num mt-1.5 text-[28px] font-semibold leading-none tracking-tight text-ink">
            {total.toLocaleString('en-IN')}
          </p>
          {isActiveSeries && total > 0 ? <p className="mt-1.5 text-[12.5px] text-muted">different people in {trends.days} days</p> : null}
          {comparison ? <p className="mt-1.5 text-[12.5px] text-muted">{comparison}</p> : null}
        </div>
      </div>

      {isActiveSeries && activeSince === null ? (
        <div className="mt-4 rounded-md border border-dashed border-line px-4 py-8 text-center text-[13px] text-muted">
          Starts counting once people open the app.
        </div>
      ) : !hasData || recordedPoints.length === 0 ? (
        <div className="mt-4 rounded-md border border-dashed border-line px-4 py-8 text-center text-[13px] text-muted">
          Nothing recorded in this period yet.
        </div>
      ) : (
        <TrendPlot points={points} variant={variant} maxY={maxY} summary={summary} />
      )}

      {isActiveSeries && activeSince !== null ? (
        <p className="mt-2.5 text-[12px] text-muted">Recorded since {formatTrendDay(activeSince)}</p>
      ) : null}

      {failedCount && failedCount > 0 ? (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-deny/25 bg-deny/8 px-3 py-2 text-[12.5px] text-deny">
          <WarningCircle size={15} weight="fill" className="shrink-0" />
          <span>{failedCount.toLocaleString('en-IN')} failed in this period</span>
        </div>
      ) : null}

      {recordedPoints.length > 0 && hasData ? (
        <details className="mt-3 border-t border-line pt-2.5">
          <summary className="cursor-pointer select-none text-[12.5px] font-medium text-muted hover:text-ink">
            View as table
          </summary>
          <div className="mt-2 max-h-56 overflow-y-auto rounded-md border border-line">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead className="sticky top-0 border-b border-line bg-surface-2 text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 text-right font-medium">{title}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recordedPoints.map((p) => (
                  <tr key={p.day}>
                    <td className="px-3 py-1.5 text-ink">
                      {p.label}
                      {p.day === lastDay ? <span className="ml-1.5 text-[11.5px] text-muted">(Today so far)</span> : null}
                    </td>
                    <td className="num px-3 py-1.5 text-right font-medium text-ink">{p.value.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
    </section>
  );
}

export function GettingStartedCard({ funnel }: { funnel: TrendFunnel }) {
  const rows = [
    { key: 'joined', label: 'Joined', count: funnel.joined },
    { key: 'onboarded', label: 'Finished onboarding', count: funnel.onboarded },
    { key: 'account', label: 'Made an account', count: funnel.account },
    { key: 'returned', label: 'Came back another day', count: funnel.returned },
  ];

  return (
    <Section title="Getting started" description="Of the people who joined in this period">
      {funnel.joined === 0 ? (
        <div className="px-5 py-8 text-center text-[13px] text-muted">Nothing recorded in this period yet.</div>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((row) => {
            const pct = Math.round((row.count / funnel.joined) * 100);
            const barWidth = Math.min(100, Math.max(row.count > 0 ? 2 : 0, (row.count / funnel.joined) * 100));
            return (
              <li key={row.key} className="px-5 py-3.5">
                <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span className="font-medium text-ink">{row.label}</span>
                  <span className="num shrink-0">
                    <span className="font-semibold text-ink">{row.count.toLocaleString('en-IN')}</span>
                    <span className="ml-2 inline-block w-10 text-right text-[12.5px] text-muted">{pct}%</span>
                  </span>
                </div>
                <div aria-hidden="true" className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-chart" style={{ width: `${barWidth}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
