import { Empty } from '@/components/ui';
import { CountUp } from '@/components/count-up';

export type Row = { key: string; label: string; n: number };

const CELLS = 100; // one dot = 1% of answers
const COLS = 10; // a 10×10 square

/** Shade for the i-th answer (largest first): full accent fading out, so rank reads at a glance. */
function shade(i: number, count: number) {
  const opacity = count <= 1 ? 1 : 1 - (i / (count - 1)) * 0.72;
  return `color-mix(in oklab, var(--accent) ${Math.round(opacity * 100)}%, transparent)`;
}

/** Split 100 dots across rows by largest remainder, so the dots always add up to exactly 100. */
function allocate(rows: Row[], total: number) {
  const raw = rows.map((r) => (r.n / total) * CELLS);
  const cells = raw.map(Math.floor);
  let left = CELLS - cells.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => ({ i, rem: v - Math.floor(v) }))
    .sort((a, b) => b.rem - a.rem)
    .forEach(({ i }) => {
      if (left > 0) {
        cells[i]++;
        left--;
      }
    });
  return cells;
}

const pct = (n: number, total: number) => `${Math.round((n / total) * 100)}%`;

/**
 * A breakdown as a card: the leading answer as a headline figure, a 100-dot
 * matrix of every answer's share, and a compact legend with counts.
 */
export function BreakdownCard({
  title,
  rows,
  variant = 'dots',
  empty = 'No answers yet.',
}: {
  title: string;
  rows: Row[];
  /** `dots`: a 100-dot matrix. `bars`: a column chart, tallest answer first. */
  variant?: 'dots' | 'bars';
  empty?: string;
}) {
  const sorted = [...rows].sort((a, b) => b.n - a.n);
  const total = sorted.reduce((s, r) => s + r.n, 0);

  if (total === 0) {
    return (
      <section className="card-soft">
        <h2 className="px-5 pt-5 text-[14px] font-semibold">{title}</h2>
        <Empty title={empty} />
      </section>
    );
  }

  const top = sorted[0];
  const cells = allocate(sorted, total);
  const dots = cells.flatMap((c, i) => Array.from({ length: c }, () => i));
  const label = `${title}: ${sorted.map((r) => `${r.label} ${pct(r.n, total)}`).join(', ')}`;

  return (
    <section className="card-soft @container min-w-0 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="truncate text-[14px] font-semibold">{title}</h2>
        <span className="num shrink-0 text-[12px] text-muted">{total} answers</span>
      </div>

      <div className="mt-4 flex flex-col gap-5 @[380px]:flex-row @[380px]:items-center">
        {variant === 'dots' ? (
          /* 10×10 dot matrix: one dot per 1% */
          <div
            role="img"
            aria-label={label}
            className="grid w-full max-w-[200px] shrink-0 gap-[5px] self-center @[380px]:w-[136px] @[520px]:w-[168px]"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          >
            {dots.map((rowIndex, i) => (
              <span key={i} className="aspect-square rounded-full" style={{ background: shade(rowIndex, sorted.length) }} />
            ))}
          </div>
        ) : (
          /* Column chart: one bar per answer, height relative to the leader */
          <div
            role="img"
            aria-label={label}
            className="relative flex aspect-square w-full max-w-[200px] shrink-0 items-end gap-1.5 self-center border-b border-line pt-5 @[380px]:w-[136px] @[520px]:w-[168px]"
          >
            {[0.25, 0.5, 0.75].map((f) => (
              <span key={f} aria-hidden className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${f * 100}%` }} />
            ))}
            {sorted.map((r, i) => (
              <div key={r.key} className="relative flex h-full min-w-0 flex-1 flex-col justify-end">
                <span className="num mb-1 text-center text-[10.5px] font-semibold text-muted">{pct(r.n, total)}</span>
                <span
                  className="w-full rounded-t-md"
                  style={{
                    height: `calc(${(r.n / sorted[0].n) * 100}% - 18px)`,
                    background: `linear-gradient(to top, ${shade(i, sorted.length)}, color-mix(in oklab, ${shade(i, sorted.length)} 55%, transparent))`,
                  }}
                />
              </div>
            ))}
          </div>
        )}

        <div className="min-w-0 flex-1">
          {/* Headline: the leading answer */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="num text-[30px] font-semibold leading-none tracking-tight">
                <CountUp value={Math.round((top.n / total) * 100)} suffix="%" />
              </p>
              <p className="mt-1.5 truncate text-[13px] text-muted">{top.label}</p>
            </div>
            <span className="num inline-flex h-6 shrink-0 items-center rounded-lg bg-accent/8 px-2 text-[12px] font-semibold text-accent-text">
              {top.n} people
            </span>
          </div>

          {/* Legend */}
          <ul className="mt-3.5 space-y-1.5 border-t border-line pt-3">
            {sorted.map((r, i) => (
              <li key={r.key} className="flex items-center gap-2 text-[13px]">
                <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: shade(i, sorted.length) }} />
                <span className="min-w-0 flex-1 truncate">{r.label}</span>
                <span className="num shrink-0 font-semibold">{r.n}</span>
                <span className="num w-9 shrink-0 text-right text-muted">{pct(r.n, total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** A ranked list with a soft bar behind each row. */
export function BarList({ rows, empty = 'No answers yet.' }: { rows: Row[]; empty?: string }) {
  const total = rows.reduce((s, r) => s + r.n, 0);
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (rows.length === 0) return <Empty title={empty} />;
  return (
    <div className="px-5 py-4">
      <div className="mb-1.5 flex justify-between px-3 text-[12px] font-medium text-muted">
        <span>Answer</span>
        <span>People</span>
      </div>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.key} className="relative flex h-9 items-center justify-between gap-3 overflow-hidden rounded-md px-3 text-[13.5px]">
            <span aria-hidden className="absolute inset-y-0 left-0 rounded-md bg-accent/12" style={{ width: `${(r.n / max) * 100}%` }} />
            <span className="relative min-w-0 truncate">{r.label}</span>
            <span className="num relative shrink-0">
              <span className="font-semibold">{r.n}</span>
              <span className="ml-2 inline-block w-10 text-right text-muted">{total ? `${Math.round((r.n / total) * 100)}%` : ''}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
