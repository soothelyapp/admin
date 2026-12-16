'use client';

import {
  ArrowSquareOut,
  Article,
  BellRinging,
  CaretDown,
  CaretLeft,
  ChartBar,
  ChartLineUp,
  DeviceMobile,
  EnvelopeSimple,
  GearSix,
  GlobeHemisphereWest,
  Lifebuoy,
  MagnifyingGlass,
  Moon,
  ShareNetwork,
  SignOut,
  SlidersHorizontal,
  SquaresFour,
  Sun,
  TextAa,
  UsersThree,
  Waveform,
  type Icon,
} from '@phosphor-icons/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { cn, initials } from '@/lib/format';
import { SITE_SECTIONS } from '@/lib/site-sections';
import { FEATURES } from '@/lib/features';
import { Logo } from '@/components/ui';

/*
 * Two workspaces in one admin: App (usage and content for the mobile app) and
 * Website (the marketing site). The URL decides which is showing; the switch
 * remembers the last page of each.
 *
 * Desktop: an attached left sidebar (240px) that folds to an icon rail.
 * Phones: a top bar plus a horizontal page strip.
 */

export type Workspace = 'app' | 'website';
export type Role = 'admin' | 'editor';

type Item = { href: string; label: string; icon: Icon; adminOnly?: boolean };

const APP_ITEMS: Item[] = [
  { href: '/', label: 'Overview', icon: ChartLineUp },
  { href: '/analytics', label: 'Analytics', icon: ChartBar },
  ...(FEATURES.pushCampaigns ? [{ href: '/notifications', label: 'Notifications', icon: BellRinging }] : []),
  { href: '/helplines', label: 'Helplines', icon: Lifebuoy },
  { href: '/features', label: 'App features', icon: SquaresFour },
];

// Managing what the app shows and sends. Email is full-admins only (editors get 403).
const APP_MANAGE: Item[] = [
  { href: '/content', label: 'Content', icon: Article },
  { href: '/audio', label: 'Narration', icon: Waveform },
  { href: '/options', label: 'Onboarding labels', icon: SlidersHorizontal },
  { href: '/email', label: 'Email', icon: EnvelopeSimple, adminOnly: true },
];

/** Items visible to a role: everything, minus admin-only pages for editors. */
export const forRole = (items: Item[], role: Role) => items.filter((i) => !i.adminOnly || role === 'admin');

const SECTION_ICONS: Record<string, Icon> = { settings: GearSix, social: ShareNetwork, seo: MagnifyingGlass };
const WEBSITE_ITEMS: Item[] = [
  { href: '/website', label: 'Overview', icon: GlobeHemisphereWest },
  { href: '/waitlist', label: 'Early list', icon: UsersThree },
];
const WEBSITE_CONTENT: Item[] = SITE_SECTIONS.map((s) => ({ href: `/website/${s.key}`, label: s.label, icon: SECTION_ICONS[s.key] ?? TextAa }));

const WORKSPACES: Record<Workspace, { label: string; icon: Icon; home: string }> = {
  app: { label: 'App', icon: DeviceMobile, home: '/' },
  website: { label: 'Website', icon: GlobeHemisphereWest, home: '/website' },
};

/** Every page, for the sidebar search. */
const ALL_PAGES: (Item & { ws: Workspace })[] = [
  ...[...APP_ITEMS, ...APP_MANAGE].map((i) => ({ ...i, ws: 'app' as const })),
  ...[...WEBSITE_ITEMS, ...WEBSITE_CONTENT].map((i) => ({ ...i, ws: 'website' as const })),
];

export const workspaceOf = (pathname: string): Workspace =>
  pathname === '/website' || pathname.startsWith('/website/') || pathname === '/waitlist' || pathname.startsWith('/waitlist/')
    ? 'website'
    : 'app';

function isActive(pathname: string, href: string) {
  if (href === '/' || href === '/website') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const STORE_KEY = (w: Workspace) => `soothely.lastPath.${w}`;

function lastPath(w: Workspace): string | null {
  try {
    const saved = localStorage.getItem(STORE_KEY(w));
    return saved && workspaceOf(saved) === w ? saved : null;
  } catch {
    return null;
  }
}

function useWorkspace() {
  const pathname = usePathname();
  const current = workspaceOf(pathname);
  const router = useRouter();

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY(current), pathname);
    } catch {}
  }, [pathname, current]);

  const switchTo = (w: Workspace) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (w === current || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const saved = lastPath(w);
    if (saved && saved !== WORKSPACES[w].home) {
      e.preventDefault();
      router.push(saved);
    }
  };
  return { pathname, current, switchTo };
}

/* ---------------- <html> data-attribute preferences (theme, sidebar) ---------------- */

/** A preference stored in localStorage and mirrored on <html data-*> so CSS can use it before hydration. */
function useHtmlPref<T extends string>(attr: 'theme' | 'sidebar', storeKey: string, values: [T, T]): [T, () => void] {
  const event = `soothely:${attr}`;
  const value = useSyncExternalStore<T>(
    (cb) => {
      window.addEventListener(event, cb);
      return () => window.removeEventListener(event, cb);
    },
    () => (document.documentElement.dataset[attr] === values[1] ? values[1] : values[0]),
    () => values[0],
  );
  const toggle = () => {
    const next = value === values[1] ? values[0] : values[1];
    document.documentElement.dataset[attr] = next;
    try {
      localStorage.setItem(storeKey, next);
    } catch {}
    window.dispatchEvent(new Event(event));
  };
  return [value, toggle];
}

const useTheme = () => useHtmlPref<'light' | 'dark'>('theme', 'soothely.theme', ['light', 'dark']);
const useSidebar = () => useHtmlPref<'open' | 'collapsed'>('sidebar', 'soothely.sidebar', ['open', 'collapsed']);

/* ---------------- sidebar (desktop) ---------------- */

const itemBase = 'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors collapsed:justify-center collapsed:px-0';

function SideLink({ href, label, icon: I, active, collapsed }: Item & { active: boolean; collapsed: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={cn(itemBase, active ? 'bg-side-active font-medium text-side-active-ink' : 'text-side-muted hover:bg-side-hover hover:text-side-ink')}
    >
      <I size={18} weight={active ? 'fill' : 'regular'} className={cn('shrink-0', active ? 'text-accent' : 'text-side-muted')} />
      <span className="truncate collapsed:sr-only">{label}</span>
    </Link>
  );
}

function SideGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-side-muted collapsed:sr-only">{title}</p>
      <div aria-hidden className="mx-auto mb-2 hidden h-px w-8 bg-side-line collapsed:block" />
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function SideSearch({ onExpand, collapsed, role }: { onExpand: () => void; collapsed: boolean; role: Role }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const query = q.trim().toLowerCase();
  const pages = forRole(ALL_PAGES, role) as (Item & { ws: Workspace })[];
  const results = query ? pages.filter((p) => `${p.label} ${WORKSPACES[p.ws].label}`.toLowerCase().includes(query)) : [];

  // Ctrl/Cmd+K or "/" focuses search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault();
        if (document.documentElement.dataset.sidebar === 'collapsed') onExpand();
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExpand]);

  const go = (href: string) => {
    setQ('');
    inputRef.current?.blur();
    router.push(href);
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          onExpand();
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
        title="Search"
        aria-label="Search pages"
        className={cn(itemBase, 'hidden text-side-muted hover:bg-side-hover hover:text-side-ink collapsed:flex')}
      >
        <MagnifyingGlass size={18} className="text-side-muted" />
      </button>

      <label className="flex h-8 items-center gap-2 rounded-md border border-side-line bg-bg px-2.5 transition-colors focus-within:border-accent collapsed:hidden">
        <MagnifyingGlass size={15} className="shrink-0 text-side-muted" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQ('');
              e.currentTarget.blur();
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            } else if (e.key === 'Enter' && results[sel]) {
              go(results[sel].href);
            }
          }}
          tabIndex={collapsed ? -1 : undefined}
          placeholder="Search…"
          aria-label="Search pages"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="side-search-results"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-side-ink outline-none placeholder:text-side-muted"
        />
        <kbd className="kbd hidden lg:block">Ctrl K</kbd>
      </label>

      {query ? (
        <ul id="side-search-results" role="listbox" className="mt-1.5 space-y-0.5 collapsed:hidden">
          {results.map((p, i) => (
            <li key={p.href} role="option" aria-selected={i === sel}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => go(p.href)}
                className={cn(itemBase, i === sel ? 'bg-side-hover text-side-ink' : 'text-side-muted')}
              >
                <p.icon size={18} className="shrink-0 text-side-muted" />
                <span className="flex-1 truncate text-left">{p.label}</span>
                <span className="text-[11px] text-side-muted">{WORKSPACES[p.ws].label}</span>
              </button>
            </li>
          ))}
          {results.length === 0 ? <li className="px-2.5 py-2 text-[13px] text-side-muted">No pages match “{q.trim()}”.</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

export function Sidebar({ email, role, websiteUrl, logout }: { email: string; role: Role; websiteUrl?: string; logout: () => Promise<void> }) {
  const { pathname, current, switchTo } = useWorkspace();
  const [sidebar, toggleSidebar] = useSidebar();
  const [theme, toggleTheme] = useTheme();
  const collapsed = sidebar === 'collapsed';
  const expand = () => {
    if (document.documentElement.dataset.sidebar === 'collapsed') toggleSidebar();
  };

  return (
    <aside className="sticky top-0 hidden h-dvh shrink-0 md:block">
      <div className="relative flex h-full w-60 flex-col border-r border-side-line bg-side text-side-ink transition-[width] duration-200 ease-out collapsed:w-[68px]">
        {/* Collapse handle on the panel edge */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand' : 'Collapse'}
          className="absolute -right-3 top-4 z-10 grid size-6 place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:text-ink"
        >
          <CaretLeft size={12} weight="bold" className="transition-transform collapsed:rotate-180" />
        </button>

        {/* Brand */}
        <Link
          href="/"
          className="flex h-14 shrink-0 items-center gap-2.5 border-b border-side-line px-4 collapsed:justify-center collapsed:px-0"
          aria-label="Soothely admin home"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-md border border-side-line bg-white">
            <Logo height={18} />
          </span>
          <span className="flex min-w-0 items-baseline gap-1.5 collapsed:sr-only">
            <span className="text-[15px] font-semibold tracking-tight text-side-ink">Soothely</span>
            <span className="text-[11.5px] font-medium text-side-muted">Admin</span>
          </span>
        </Link>

        <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overflow-x-hidden px-3 py-3">
          {/* Workspace switch */}
          <nav
            aria-label="Workspace"
            className="grid grid-cols-2 gap-0.5 rounded-md border border-side-line bg-bg p-0.5 collapsed:grid-cols-1"
          >
            {(Object.keys(WORKSPACES) as Workspace[]).map((w) => {
              const W = WORKSPACES[w];
              const on = w === current;
              return (
                <Link
                  key={w}
                  href={W.home}
                  onClick={switchTo(w)}
                  aria-current={on ? 'page' : undefined}
                  title={collapsed ? W.label : undefined}
                  aria-label={collapsed ? W.label : undefined}
                  className={cn(
                    'flex h-7 items-center justify-center gap-1.5 rounded-[5px] px-2 text-[12.5px] font-medium transition-colors collapsed:h-8 collapsed:px-0',
                    on ? 'border border-line bg-surface text-ink' : 'border border-transparent text-muted hover:text-ink',
                  )}
                >
                  <W.icon size={15} weight={on ? 'fill' : 'regular'} className={cn('shrink-0', on ? 'text-accent' : 'text-muted')} />
                  <span className="truncate collapsed:sr-only">{W.label}</span>
                </Link>
              );
            })}
          </nav>

          <SideSearch onExpand={expand} collapsed={collapsed} role={role} />

          <nav aria-label={WORKSPACES[current].label} className="space-y-4">
            {current === 'app' ? (
              <>
                <SideGroup title="App">
                  {APP_ITEMS.map((i) => (
                    <SideLink key={i.href} {...i} active={isActive(pathname, i.href)} collapsed={collapsed} />
                  ))}
                </SideGroup>
                <SideGroup title="Manage">
                  {forRole(APP_MANAGE, role).map((i) => (
                    <SideLink key={i.href} {...i} active={isActive(pathname, i.href)} collapsed={collapsed} />
                  ))}
                </SideGroup>
              </>
            ) : (
              <>
                <SideGroup title="Website">
                  {WEBSITE_ITEMS.map((i) => (
                    <SideLink key={i.href} {...i} active={isActive(pathname, i.href)} collapsed={collapsed} />
                  ))}
                </SideGroup>
                <SideGroup title="Content">
                  {WEBSITE_CONTENT.map((i) => (
                    <SideLink key={i.href} {...i} active={isActive(pathname, i.href)} collapsed={collapsed} />
                  ))}
                </SideGroup>
              </>
            )}
          </nav>

          {/* Bottom: live site link, theme, and signed-in admin */}
          <div className="mt-auto space-y-2 border-t border-side-line pt-3">
            {current === 'website' && websiteUrl ? (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noreferrer"
                title={collapsed ? 'Open live site' : undefined}
                className={cn(itemBase, 'text-side-muted hover:bg-side-hover hover:text-side-ink')}
              >
                <ArrowSquareOut size={18} className="shrink-0 text-side-muted" />
                <span className="truncate collapsed:sr-only">Open live site</span>
              </a>
            ) : null}

            {/* Theme toggle */}
            <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-0.5 rounded-md border border-side-line bg-bg p-0.5 collapsed:hidden">
              {(['light', 'dark'] as const).map((t) => {
                const on = theme === t;
                const I = t === 'light' ? Sun : Moon;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={on ? undefined : toggleTheme}
                    className={cn(
                      'flex h-7 items-center justify-center gap-1.5 rounded-[5px] text-[12.5px] font-medium transition-colors',
                      on ? 'border border-line bg-surface text-ink' : 'border border-transparent text-muted hover:text-ink',
                    )}
                  >
                    <I size={14} weight={on ? 'bold' : 'regular'} />
                    {t === 'light' ? 'Light' : 'Dark'}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              className={cn(itemBase, 'hidden text-side-muted hover:bg-side-hover hover:text-side-ink collapsed:flex')}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="flex items-center gap-2 rounded-md border border-side-line bg-bg p-1.5 collapsed:justify-center collapsed:border-transparent collapsed:bg-transparent collapsed:p-0">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-side-line bg-surface text-[11px] font-semibold text-side-ink collapsed:hidden">
                {initials(email)}
              </span>
              <span className="min-w-0 flex-1 leading-tight collapsed:hidden">
                <span className="block text-[12.5px] font-medium text-side-ink">Admin</span>
                <span className="block truncate text-[11px] text-side-muted">{email}</span>
              </span>
              <form action={logout}>
                <button
                  type="submit"
                  aria-label="Sign out"
                  title="Sign out"
                  className="grid size-8 place-items-center rounded-md text-side-muted transition-colors hover:bg-side-hover hover:text-side-ink"
                >
                  <SignOut size={18} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

/* ---------------- top bar (phones) ---------------- */

function ThemeToggle() {
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-ghost btn-icon"
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light theme' : 'Dark theme'}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function AccountMenu({ email, logout }: { email: string; logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${email}`}
        className="flex h-10 items-center gap-1.5 rounded-md pl-1.5 pr-2 transition-colors hover:bg-surface-2"
      >
        <span className="grid size-7 place-items-center rounded-full border border-line bg-surface-2 text-[11px] font-semibold text-ink">{initials(email)}</span>
        <CaretDown size={12} weight="bold" className="text-muted" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-lg border border-line bg-surface p-1 shadow-pop">
          <div className="mb-1 border-b border-line px-3 pb-2.5 pt-2">
            <p className="text-xs text-muted">Signed in as</p>
            <p className="truncate text-[13px] font-medium">{email}</p>
          </div>
          <form action={logout}>
            <button type="submit" role="menuitem" className="flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-[13px] text-ink hover:bg-surface-2">
              <SignOut size={16} className="text-muted" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export function Topbar({ email, logout }: { email: string; logout: () => Promise<void> }) {
  const { current, switchTo } = useWorkspace();
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2.5 border-b border-line bg-surface px-3 md:hidden">
      <Link href="/" className="flex h-10 items-center gap-2 rounded-md pr-1" aria-label="Soothely admin home">
        <span className="grid size-8 place-items-center rounded-md border border-line bg-white">
          <Logo height={18} />
        </span>
      </Link>

      <nav aria-label="Workspace" className="flex items-center rounded-md border border-line bg-bg p-0.5">
        {(Object.keys(WORKSPACES) as Workspace[]).map((w) => {
          const W = WORKSPACES[w];
          const on = w === current;
          return (
            <Link
              key={w}
              href={W.home}
              onClick={switchTo(w)}
              aria-current={on ? 'page' : undefined}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-[5px] px-2.5 text-[13px] font-medium transition-colors',
                on ? 'border border-line bg-surface text-ink' : 'border border-transparent text-muted hover:text-ink',
              )}
            >
              <W.icon size={15} weight={on ? 'fill' : 'regular'} className={on ? 'text-accent' : 'text-muted'} />
              {W.label}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-0.5">
        <ThemeToggle />
        <AccountMenu email={email} logout={logout} />
      </div>
    </header>
  );
}

/* ---------------- page strip (phones) ---------------- */

export function MobileNav({ role }: { role: Role }) {
  const { pathname, current } = useWorkspace();
  const items = current === 'app' ? forRole([...APP_ITEMS, ...APP_MANAGE], role) : [...WEBSITE_ITEMS, ...WEBSITE_CONTENT];

  useEffect(() => {
    document.querySelector('[data-mobile-nav] [aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <nav data-mobile-nav aria-label={WORKSPACES[current].label} className="sticky top-14 z-30 flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-1.5 md:hidden">
      {items.map(({ href, label, icon: I }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] transition-colors',
              active ? 'bg-surface-2 font-medium text-ink' : 'text-muted hover:text-ink',
            )}
          >
            <I size={16} weight={active ? 'fill' : 'regular'} className={active ? 'text-accent' : 'text-muted'} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
