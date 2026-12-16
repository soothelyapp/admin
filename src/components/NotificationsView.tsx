'use client';

import { useActionState, useState } from 'react';
import { sendNotification, type FormState } from '@/app/actions';
import type { PushOverview } from '@/lib/api';
import { Badge, Notice, Section, Stat } from '@/components/ui';

// Friendly names for the screens a notification can open. Keys match the app's screens.
const SCREEN_LABELS: Record<string, string> = {
  Morning: 'Morning check-in',
  Evening: 'Evening reflection',
  Affirmations: 'Affirmations',
  Breathe: 'Breathe',
  TinyResets: 'Tiny resets',
  ComfortMe: 'Comfort Me',
  Walk: 'Mindful walk',
  ReadList: 'Reads',
  Reflection: 'Reflection',
  Grounding: 'Grounding',
};

const IDEAS = [
  { title: 'Feeling the afternoon slump?', body: 'A 1-minute tiny reset can turn it around.', screen: 'TinyResets' },
  { title: 'New read just dropped', body: 'A short, calming read for your break. Tap to open.', screen: 'ReadList' },
  { title: 'Wind down with us tonight', body: 'Your evening reflection takes just 3 minutes.', screen: 'Evening' },
];

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function Composer({ audience, screens }: { audience: number; screens: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendNotification, {});
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [screen, setScreen] = useState('');

  return (
    <div className="grid gap-4 p-4 lg:grid-cols-[1fr_300px]">
      <form
        action={action}
        onSubmit={(e) => {
          if (!confirm(`Send this to ${audience} ${audience === 1 ? 'phone' : 'phones'} now? This can't be undone.`)) e.preventDefault();
        }}
        className="space-y-3"
      >
        <div>
          <label className="label" htmlFor="n-title">Title</label>
          <input id="n-title" name="title" required maxLength={65} value={title} onChange={(e) => setTitle(e.target.value)} className="input w-full" placeholder="New sleep story is here" />
          <p className="mt-1 text-[11px] text-muted">{title.length}/65</p>
        </div>
        <div>
          <label className="label" htmlFor="n-body">Message</label>
          <textarea id="n-body" name="body" required maxLength={240} rows={3} value={body} onChange={(e) => setBody(e.target.value)} className="input h-auto w-full py-2" placeholder="Drift off with 'Rain on the roof'. Tap to listen." />
          <p className="mt-1 text-[11px] text-muted">{body.length}/240</p>
        </div>
        <div>
          <label className="label" htmlFor="n-screen">Opens when tapped</label>
          <select id="n-screen" name="screen" value={screen} onChange={(e) => setScreen(e.target.value)} className="input w-full">
            <option value="">Home</option>
            {screens.map((s) => (
              <option key={s} value={s}>{SCREEN_LABELS[s] ?? s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button type="submit" disabled={pending || audience === 0} className="btn btn-primary">
            {pending ? 'Sending…' : `Send to ${audience} ${audience === 1 ? 'phone' : 'phones'}`}
          </button>
          <span className="text-[12px] text-muted">Need an idea?</span>
          {IDEAS.map((i) => (
            <button
              key={i.title}
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => { setTitle(i.title); setBody(i.body); setScreen(i.screen); }}
            >
              {SCREEN_LABELS[i.screen]}
            </button>
          ))}
        </div>
        {state.error ? <p className="text-[13px] text-deny">{state.error}</p> : null}
        {state.ok ? <p className="text-[13px] text-allow">{state.ok}</p> : null}
      </form>

      {/* Lock-screen preview */}
      <div aria-hidden className="rounded-lg border border-line bg-surface-2 p-4">
        <p className="num text-center font-display text-3xl font-semibold text-ink">9:41</p>
        <p className="mb-4 text-center text-[11px] text-muted">Preview</p>
        <div className="rounded-lg border border-line bg-surface p-3 text-ink">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] text-muted">
            <span className="grid size-4 place-items-center rounded-[4px] bg-accent text-[9px] font-bold text-on-accent">S</span>
            SOOTHELY · now
          </div>
          <p className="break-words text-[13px] font-semibold">{title || 'Your title'}</p>
          <p className="break-words text-[12px] leading-snug text-muted">{body || 'Your message shows here.'}</p>
        </div>
      </div>
    </div>
  );
}

export function NotificationsView({ data }: { data: PushOverview }) {
  const totalSent = data.campaigns.reduce((n, c) => n + c.sent, 0);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Phones you can reach" value={data.audience} hint="Allowed notifications, Reminders & tips on" />
        <Stat label="Notifications sent" value={data.campaigns.length} />
        <Stat label="Total deliveries" value={totalSent} />
      </div>

      {data.audience === 0 ? (
        <Notice tone="warn">
          No phones yet. A phone shows up here after it installs a build of the app (not Expo Go), allows notifications and opens the app once.
        </Notice>
      ) : null}

      <Section title="New notification">
        <Composer audience={data.audience} screens={data.screens} />
      </Section>

      <Section title="Sent">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-left text-[12px] text-muted">
                <th className="px-4 py-2.5 font-medium">When</th>
                <th className="px-4 py-2.5 font-medium">Notification</th>
                <th className="px-4 py-2.5 font-medium">Opens</th>
                <th className="px-4 py-2.5 text-right font-medium">Delivered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.campaigns.map((c) => (
                <tr key={c.id} className="h-11 align-top transition-colors hover:bg-surface-2">
                  <td className="num whitespace-nowrap px-4 py-2.5 text-muted">{fmt(c.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{c.title}</p>
                    <p className="text-muted">{c.body}</p>
                  </td>
                  <td className="px-4 py-2.5"><Badge>{c.screen ? SCREEN_LABELS[c.screen] ?? c.screen : 'Home'}</Badge></td>
                  <td className="num whitespace-nowrap px-4 py-2.5 text-right">
                    {c.sent}
                    {c.failed ? <span className="text-deny"> · {c.failed} failed</span> : null}
                  </td>
                </tr>
              ))}
              {data.campaigns.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">Nothing sent yet.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
