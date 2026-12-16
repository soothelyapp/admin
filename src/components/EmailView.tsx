'use client';

import { useActionState, useRef, useState } from 'react';
import { DownloadSimple, UploadSimple, X } from '@phosphor-icons/react';
import { submitEmail, type FormState } from '@/app/actions';
import { Badge, Section, Notice } from '@/components/ui';

const MAX_RECIPIENTS = 5000;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

/** Pulls every address out of a CSV (any column, header or not), lower-cased and de-duplicated. */
export function parseRecipients(text: string) {
  const found = new Set<string>();
  for (const m of text.matchAll(EMAIL_RE)) found.add(m[0].toLowerCase());
  return [...found].slice(0, MAX_RECIPIENTS);
}

function downloadSample() {
  const csv = 'email,name\r\nfriend@example.com,Ayesha\r\nsomeone@example.org,Rahul\r\n';
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'soothely-recipients-sample.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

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
  const [list, setList] = useState<{ name: string; emails: string[] } | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    setListError(null);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setListError('That file is over 2 MB. Split it into smaller lists.');
    const emails = parseRecipients(await file.text());
    if (emails.length === 0) return setListError('No email addresses found. Check the file has an "email" column.');
    setList({ name: file.name, emails });
  }

  function clearList() {
    setList(null);
    setListError(null);
    if (fileInput.current) fileInput.current.value = '';
  }

  const count = list ? list.emails.length : audience;
  return (
    <form action={action} className="space-y-4 p-5">
      <input type="hidden" name="recipients" value={list ? JSON.stringify(list.emails) : ''} />
      <Notice tone="info">
        {list ? (
          <>
            Only the people in <strong>{list.name}</strong> who have a verified email and turned on promotional email will get it.
            The other addresses in the file are skipped, so the list can&apos;t reach anyone who hasn&apos;t opted in.
          </>
        ) : (
          <>
            Goes only to people with a verified email who turned on promotional email. Right now that is{' '}
            <strong>{audience}</strong> {audience === 1 ? 'person' : 'people'}.
          </>
        )}{' '}
        Each email carries an unsubscribe link.
      </Notice>

      <div className="rounded-lg border border-line bg-surface-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[14px] font-semibold">Send to a list (optional)</p>
            <p className="text-[12.5px] text-muted">Upload a CSV with an <code>email</code> column. Use the sample to get the format right.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={downloadSample} className="btn btn-sm">
              <DownloadSimple size={15} /> Download sample
            </button>
            <label className="btn btn-sm cursor-pointer">
              <UploadSimple size={15} /> Upload CSV
              <input
                ref={fileInput}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>
        {list ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2 text-[13px]">
            <span className="min-w-0 truncate">
              <strong>{list.name}</strong> · {list.emails.length} {list.emails.length === 1 ? 'address' : 'addresses'} found
            </span>
            <button type="button" onClick={clearList} className="btn btn-ghost btn-sm shrink-0" aria-label="Remove list">
              <X size={14} /> Remove
            </button>
          </div>
        ) : null}
        {listError ? <p role="alert" className="mt-3 text-[13px] text-deny">{listError}</p> : null}
      </div>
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
            const who = list
              ? `the people in ${list.name} who have opted in`
              : `${audience} ${audience === 1 ? 'person' : 'people'}`;
            if (!confirm(`Send this email to ${who}? This cannot be undone.`)) e.preventDefault();
          }}
          className="btn btn-primary"
        >
          {pending ? 'Working…' : list ? `Send to list (${count})` : 'Send to everyone'}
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
              <tr className="border-b border-line bg-surface-2 text-left text-[12px] text-muted">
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
                <tr key={c.id} className="h-11 transition-colors hover:bg-surface-2">
                  <td className="max-w-[280px] truncate px-5 py-2.5 font-medium">{c.subject}</td>
                  <td className="px-5 py-2.5"><Badge tone={c.status === 'sent' ? 'good' : 'warn'}>{c.status}</Badge></td>
                  <td className="num px-5 py-2.5">{c.audience}</td>
                  <td className="num px-5 py-2.5">{c.sent}</td>
                  <td className="num px-5 py-2.5">{c.failed || '-'}</td>
                  <td className="px-5 py-2.5 text-muted">{when(c.createdAt)}</td>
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
