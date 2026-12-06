import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { CheckCircle, Info, Warning, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/format';
import { CountUp } from '@/components/count-up';

/** The Sooth brand mark — small version (no blush lines), for the sidebar, top bar and headers. */
export function Logo({ height = 28, className }: { height?: number; className?: string }) {
  // Brand kit small-mark artwork is 1403.5×842.9.
  const width = Math.round((height * 14035) / 8429);
  return (
    <Image
      src="/sooth-mark-small.svg"
      alt=""
      width={width}
      height={height}
      unoptimized
      priority
      className={cn('shrink-0 select-none', className)}
    />
  );
}

export type Crumb = { href: string; label: string };

export function PageHeader({
  title,
  description,
  actions,
  crumbs,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  crumbs?: Crumb[];
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumbs?.length ? (
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-[13px] text-muted">
            {crumbs.map((c) => (
              <span key={c.href} className="flex items-center gap-1.5">
                <Link href={c.href} className="link">{c.label}</Link>
                <span aria-hidden>/</span>
              </span>
            ))}
            <span className="truncate">{title}</span>
          </nav>
        ) : null}
        <h1 className="page-title">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-5 py-12 text-center">
      <p className="text-[14px] font-semibold">{title}</p>
      {children && <div className="mt-1.5 text-[13px] text-muted">{children}</div>}
    </div>
  );
}

const TONES = {
  neutral: 'bg-surface-2 text-muted',
  good: 'bg-allow/12 text-allow',
  bad: 'bg-deny/12 text-deny',
  warn: 'bg-hold/12 text-hold',
  info: 'bg-info/12 text-info',
  accent: 'bg-accent text-on-accent',
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn('chip whitespace-nowrap', TONES[tone], className)}>{children}</span>;
}

type StatProps = { label: string; value: ReactNode; hint?: ReactNode; tone?: 'good' | 'bad' };

function StatBody({ label, value, hint, tone }: StatProps) {
  return (
    <>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="num mt-1.5 text-[28px] font-semibold leading-none tracking-tight">{value}</p>
      {hint && <p className={cn('mt-2 text-xs', tone === 'good' ? 'text-allow' : tone === 'bad' ? 'text-deny' : 'text-muted')}>{hint}</p>}
    </>
  );
}

/** A single figure in its own card. */
export function Stat(props: StatProps) {
  return (
    <div className="card p-5">
      <StatBody {...props} />
    </div>
  );
}

/** A headline figure: icon tile and a small badge on top, the number and its label below. */
export function KpiCard({
  icon: Icon,
  label,
  value,
  badge,
  badgeIcon: BadgeIcon,
  badgeTitle,
}: {
  icon: PhosphorIcon;
  label: string;
  value: ReactNode;
  badge?: ReactNode;
  badgeIcon?: PhosphorIcon;
  badgeTitle?: string;
}) {
  return (
    <div className="card-soft flex min-h-[148px] flex-col p-5 2xl:min-h-[176px] 2xl:p-6">
      <div className="flex items-start justify-between gap-3">
        <Icon size={40} weight="duotone" className="-ml-0.5 shrink-0 text-accent-text" />
        {badge != null ? (
          <span title={badgeTitle} className="num inline-flex h-7 items-center gap-1 rounded-lg bg-accent/8 px-2.5 text-[13px] font-semibold text-accent-text">
            {badge}
            {BadgeIcon ? <BadgeIcon size={14} weight="bold" /> : null}
          </span>
        ) : null}
      </div>
      <p className="num mt-auto pt-5 text-[30px] font-semibold leading-none tracking-tight 2xl:text-[34px]">
        {typeof value === 'number' ? <CountUp value={value} /> : value}
      </p>
      <p className="mt-1.5 text-[13px] text-muted">{label}</p>
    </div>
  );
}

/** Several figures in one card, split by hairlines — the console-style summary strip. */
export function StatGroup({ items }: { items: (StatProps & { key: string })[] }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line shadow-card lg:grid-cols-4">
      {items.map(({ key, ...s }) => (
        <div key={key} className="bg-surface p-5">
          <StatBody {...s} />
        </div>
      ))}
    </div>
  );
}

export function Section({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('card min-w-0 overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div>{children}</div>
    </section>
  );
}

const NOTICE = {
  info: { box: 'border-info/25 bg-info/8', icon: Info, color: 'text-info' },
  warn: { box: 'border-hold/25 bg-hold/8', icon: Warning, color: 'text-hold' },
  bad: { box: 'border-deny/25 bg-deny/8', icon: WarningCircle, color: 'text-deny' },
  good: { box: 'border-allow/25 bg-allow/8', icon: CheckCircle, color: 'text-allow' },
} as const;

export function Notice({ tone = 'info', children }: { tone?: keyof typeof NOTICE; children: ReactNode }) {
  const { box, icon: Icon, color } = NOTICE[tone];
  return (
    <div role={tone === 'bad' ? 'alert' : undefined} className={cn('flex gap-2.5 rounded-lg border px-4 py-3 text-[13px]', box)}>
      <Icon size={18} weight="fill" className={cn('mt-px shrink-0', color)} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
