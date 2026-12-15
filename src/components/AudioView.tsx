'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { getAudioUploadTicket, setAudioStatus } from '@/app/actions';
import { Badge, Section } from '@/components/ui';

export type AudioTrack = {
  status: 'draft' | 'published';
  bytes: number;
  durationSec: number | null;
  contentType: string;
  version: string;
  updatedAt: string;
  url: string | null;
};
export type AudioSlot = { feeling: string; label: string; voice: 'female' | 'male'; track: AudioTrack | null };

const VOICE_LABEL = { female: 'Her voice', male: 'His voice' } as const;

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Length of the file in seconds, read by the browser before upload. Null if it can't tell. */
function measure(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const done = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) && a.duration > 0 ? Math.round(a.duration) : null);
    a.onerror = () => done(null);
    a.src = url;
  });
}

/** PUT with upload progress (fetch can't report it). */
function send(path: string, file: File, onProgress: (p: number) => void): Promise<{ ok: boolean; message?: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', path);
    xhr.setRequestHeader('content-type', 'application/octet-stream');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let message: string | undefined;
      try {
        message = JSON.parse(xhr.responseText)?.error?.message;
      } catch {}
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, message: message ?? (xhr.status >= 300 ? `Upload failed (HTTP ${xhr.status}).` : undefined) });
    };
    xhr.onerror = () => resolve({ ok: false, message: 'Upload failed. Check your connection and try again.' });
    xhr.send(file);
  });
}

function TrackCell({ slot, maxBytes, storage }: { slot: AudioSlot; maxBytes: number; storage: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const t = slot.track;
  const busy = progress !== null || pending;

  async function upload(file: File) {
    setMsg(null);
    if (!/\.(mp3|m4a)$/i.test(file.name)) return setMsg({ tone: 'error', text: 'Choose an MP3 or M4A file.' });
    if (maxBytes && file.size > maxBytes) return setMsg({ tone: 'error', text: `That file is ${mb(file.size)}; the limit is ${mb(maxBytes)}.` });
    const duration = await measure(file);
    setProgress(0);
    const ticket = await getAudioUploadTicket(slot.feeling, slot.voice, duration);
    if (!ticket.uploadUrl) {
      setProgress(null);
      return setMsg({ tone: 'error', text: ticket.error ?? 'Upload failed.' });
    }
    const res = await send(ticket.uploadUrl, file, setProgress);
    setProgress(null);
    if (!res.ok) return setMsg({ tone: 'error', text: res.message ?? 'Upload failed.' });
    setMsg({ tone: 'ok', text: t?.status === 'published' ? 'Replaced. The new file is live.' : 'Uploaded as a draft. Listen, then publish.' });
    router.refresh();
  }

  const toggle = () =>
    start(async () => {
      const r = await setAudioStatus(slot.feeling, slot.voice, t?.status === 'published' ? 'draft' : 'published');
      setMsg(r.error ? { tone: 'error', text: r.error } : { tone: 'ok', text: r.ok ?? 'Saved' });
    });

  return (
    <div className="flex min-w-0 flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13.5px] font-semibold">{VOICE_LABEL[slot.voice]}</p>
        {t ? <Badge tone={t.status === 'published' ? 'good' : 'warn'}>{t.status === 'published' ? 'Live' : 'Draft'}</Badge> : <Badge>Demo narration</Badge>}
      </div>

      {t ? (
        <>
          {t.url ? <audio controls preload="none" src={t.url} className="h-9 w-full" aria-label={`${slot.label}, ${VOICE_LABEL[slot.voice]}`} /> : null}
          <p className="num text-[12.5px] text-muted">
            {t.durationSec ? `${clock(t.durationSec)} · ` : ''}
            {mb(t.bytes)} · {t.contentType === 'audio/mp4' ? 'M4A' : 'MP3'} · updated {new Date(t.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </p>
        </>
      ) : (
        <p className="text-[12.5px] text-muted">Nothing uploaded. The app plays the bundled demo voice.</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          accept=".mp3,.m4a,audio/mpeg,audio/mp4"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) upload(f);
          }}
        />
        <button type="button" className="btn btn-sm" disabled={!storage || busy} onClick={() => input.current?.click()}>
          {progress !== null ? `Uploading ${Math.round(progress * 100)}%` : t ? 'Replace file' : 'Upload file'}
        </button>
        {t ? (
          <button type="button" className={t.status === 'published' ? 'btn btn-sm btn-ghost' : 'btn btn-sm btn-primary'} disabled={busy} onClick={toggle}>
            {pending ? 'Saving…' : t.status === 'published' ? 'Unpublish' : 'Publish'}
          </button>
        ) : null}
      </div>
      {msg ? (
        <p role={msg.tone === 'error' ? 'alert' : 'status'} className={msg.tone === 'error' ? 'text-[12.5px] text-deny' : 'text-[12.5px] text-allow'}>
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}

export function AudioView({ slots, maxBytes, storage }: { slots: AudioSlot[]; maxBytes: number; storage: boolean }) {
  const resets = [...new Map(slots.map((s) => [s.feeling, s.label])).entries()];
  const live = slots.filter((s) => s.track?.status === 'published').length;
  return (
    <div className="space-y-5">
      <p className="num text-[13px] text-muted">
        {live} of {slots.length} tracks live. Phones download a track once and keep it, so they also play offline.
      </p>
      {resets.map(([feeling, label]) => (
        <Section key={feeling} title={label} description={`Plays when someone picks “${feeling}” and chooses Listen.`}>
          <div className="grid divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
            {slots
              .filter((s) => s.feeling === feeling)
              .map((s) => (
                <TrackCell key={s.voice} slot={s} maxBytes={maxBytes} storage={storage} />
              ))}
          </div>
        </Section>
      ))}
    </div>
  );
}
