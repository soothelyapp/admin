/* Small formatting helpers shared by server and client components. */

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

/** Initials from a name or an email local-part, for the avatar chip. */
export function initials(name: string): string {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export const VALID_DAYS = [7, 30, 90] as const;
export type TrendDays = (typeof VALID_DAYS)[number];

export function parseDays(raw: string | string[] | undefined): TrendDays {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === '7') return 7;
  if (val === '90') return 90;
  return 30;
}

const TREND_DAY_FORMAT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** Formats a YYYY-MM-DD string deterministically in en-IN UTC (e.g. "16 Dec"). */
export function formatTrendDay(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return TREND_DAY_FORMAT.format(date);
}

/** Shifts a YYYY-MM-DD date string by deltaDays in UTC. */
export function shiftYmd(ymd: string, deltaDays: number): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
  const y = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

/**
 * Computes a whole-number Y scale with 2 to 3 hairlines above the baseline.
 * Returns { max: 0, ticks: [0] } when maxVal <= 0 so zero data draws a flat baseline.
 */
export function niceScale(maxVal: number): { max: number; ticks: number[] } {
  if (!Number.isFinite(maxVal) || maxVal <= 0) {
    return { max: 0, ticks: [0] };
  }
  const bases = [1, 2, 2.5, 4, 5];
  let step = 1;
  let pow = 1;
  outer: while (true) {
    for (const b of bases) {
      const candidate = b * pow;
      if (Number.isInteger(candidate) && candidate >= 1 && candidate * 3 >= maxVal) {
        step = candidate;
        break outer;
      }
    }
    pow *= 10;
  }
  const count = Math.max(2, Math.ceil(maxVal / step));
  const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
  return { max: count * step, ticks };
}
