'use client';

import { useActionState } from 'react';
import { submitEmail, type FormState } from '@/app/actions';
import { Badge, Section, Notice } from '@/components/ui';

export type Campaign = {
  id: string;
  subject: string;
  body: string;
  buttonLabel: string | null;
  buttonUrl: string | null;
  status: 'sending' | 'sent';
  audience: number;
  sent: number;
  failed: number;
  createdAt: string;
};

function Compose({ audience }: { audience: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitEmail, {});
  return (
    <form action={action} className="space-y-4 p-5">
      <Notice tone="info">
        Goes only to people with a verified email who turned on promotional email. Right now that is{' '}
        <strong>{audience}</strong> {audience === 1 ? 'person' : 'people'}. Each email carries an unsubscribe link.
      </Notice>
      <div>
        <label className="label" htmlFor="e-subject">Subject</label>
        <input id="e-subject" name="subject" required maxLength={120} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="e-body">Message <span className="font-normal text-muted">(plain text)</span></label>
        <textarea id="e-body" name="body" required rows={7} maxLength={5000} className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="e-btn-label">Button label <span className="font-normal text-muted">(optional)</span></label>
          <input id="e-btn-label" name="buttonLabel" maxLength={40} placeholder="Open Soothely" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="e-btn-url">Button link <span className="font-normal text-muted">(https)</span></label>
          <input id="e-btn-url" name="buttonUrl" type="url" maxLength={500} placeholder="https://…" className="input" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" name="intent" value="test" disabled={pending} className="btn">Send test to me</button>
        <button
          type="submit"
          name="intent"
          value="send"
          disabled={pending}
          onClick={(e) => {
            if (!confirm(`Send this email to ${audience} ${audience === 1 ? 'person' : 'people'}? This cannot be undone.`)) e.preventDefault();
          }}
          className="btn btn-primary"
        >
          {pending ? 'Working…' : 'Send to everyone'}
        </button>
        {state.ok ? <span className="text-[13px] text-allow">{state.ok}</span> : null}
        {state.error ? <span role="alert" className="text-[13px] text-deny">{state.error}</span> : null}
      </div>
    </form>
  );
}

function when(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function EmailView({ audience, campaigns }: { audience: number; campaigns: Campaign[] }) {
  return (
    <div className="space-y-5">
      <Section title="Write an email">
        <Compose audience={audience} />
      </Section>

      <Section title="History" description={`${campaigns.length} sent`}>
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-left text-[12.5px] text-muted">
                <th className="px-5 py-2.5 font-medium">Subject</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 font-medium">Audience</th>
                <th className="px-5 py-2.5 font-medium">Sent</th>
                <th className="px-5 py-2.5 font-medium">Failed</th>
                <th className="px-5 py-2.5 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {campaigns.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-surface-2/60">
                  <td className="max-w-[280px] truncate px-5 py-3 font-medium">{c.subject}</td>
                  <td className="px-5 py-3"><Badge tone={c.status === 'sent' ? 'good' : 'warn'}>{c.status}</Badge></td>
                  <td className="num px-5 py-3">{c.audience}</td>
                  <td className="num px-5 py-3">{c.sent}</td>
                  <td className="num px-5 py-3">{c.failed || '—'}</td>
                  <td className="px-5 py-3 text-muted">{when(c.createdAt)}</td>
                </tr>
              ))}
              {campaigns.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No emails sent yet.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
