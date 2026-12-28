'use client';

import { startTransition, useActionState, useState } from 'react';
import { addText, editText, saveRead, setContentStatus, type FormState } from '@/app/actions';
import { Badge, Section, type Tone } from '@/components/ui';
import { FEELING_LABELS, FEELINGS, parseFeeling, type Feeling } from '@/lib/feelings';

export type ContentType = 'read' | 'thought' | 'affirmation';
export type ContentItem = {
  id: string;
  type: ContentType;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  sortOrder: number;
  data: Record<string, unknown>;
  updatedAt: string;
};

const STATUS_TONE: Record<ContentItem['status'], Tone> = { published: 'good', draft: 'warn', archived: 'neutral' };

/** The two statuses an item can move to from its current one. */
const MOVES: Record<ContentItem['status'], { to: ContentItem['status']; label: string }[]> = {
  draft: [{ to: 'published', label: 'Publish' }, { to: 'archived', label: 'Archive' }],
  published: [{ to: 'draft', label: 'Unpublish' }, { to: 'archived', label: 'Archive' }],
  archived: [{ to: 'published', label: 'Publish' }, { to: 'draft', label: 'To draft' }],
};

function StatusControls({ item }: { item: ContentItem }) {
  return (
    <div className="flex items-center gap-1.5">
      {MOVES[item.status].map((m) => (
        <form key={m.to} action={async () => { await setContentStatus(item.id, m.to); }}>
          <button type="submit" className="btn btn-sm">{m.label}</button>
        </form>
      ))}
    </div>
  );
}

/* ---------------- Thoughts & affirmations ---------------- */

function AddTextForm({ type }: { type: ContentType }) {
  const [text, setText] = useState('');
  const [feeling, setFeeling] = useState('');
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, form) => {
    const res = await addText(type, prev, form);
    if (res.ok) setText('');
    return res;
  }, {});
  const noun = type === 'thought' ? 'thought' : 'affirmation';
  return (
    // onSubmit, not action: React resets a form after its action, which would put Feeling
    // back to "Any feeling" and save the next thought under the wrong one.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => action(form));
      }}
      className="flex flex-wrap items-end gap-3 p-5"
    >
      <div className="min-w-0 flex-1">
        <label className="label" htmlFor="new-text">New {noun}</label>
        <input id="new-text" name="text" value={text} onChange={(e) => setText(e.target.value)} required maxLength={240} placeholder={`Write a ${noun}…`} className="input w-full sm:min-w-[220px]" />
      </div>
      {type === 'thought' ? (
        <div className="w-full sm:w-44">
          <label className="label" htmlFor="new-feeling">Feeling</label>
          <select id="new-feeling" name="feeling" value={feeling} onChange={(e) => setFeeling(e.target.value)} className="input">
            <option value="">Any feeling</option>
            {FEELINGS.map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-primary">{pending ? 'Adding…' : `Add ${noun}`}</button>
      {state.error ? <p role="alert" className="w-full text-[13px] text-deny">{state.error}</p> : null}
      {state.ok ? <p className="w-full text-[13px] text-allow">{state.ok}</p> : null}
    </form>
  );
}

function TextRow({ item }: { item: ContentItem }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(
    async (prev, form) => {
      const res = await editText(item.id, prev, form);
      if (res.ok) setEditing(false);
      return res;
    },
    {},
  );
  const text = String(item.data.text ?? '');
  const isThought = item.type === 'thought';
  const feeling = isThought ? parseFeeling(item.data.feeling) : undefined;
  return (
    <div className="px-5 py-3.5">
      <div className="flex items-start gap-3">
        <Badge tone={STATUS_TONE[item.status]}>{item.status}</Badge>
        <div className="min-w-0 flex-1">
          {editing ? (
            <form action={action} className="space-y-2">
              <textarea name="text" defaultValue={text} rows={2} maxLength={240} className="input" />
              {isThought ? (
                <div className="max-w-[200px]">
                  <label className="label" htmlFor={`feeling-${item.id}`}>Feeling</label>
                  <select id={`feeling-${item.id}`} name="feeling" defaultValue={feeling ?? ''} className="input">
                    <option value="">Any feeling</option>
                    {FEELINGS.map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="flex items-center gap-2">
                <button type="submit" disabled={pending} className="btn btn-sm">{pending ? 'Saving…' : 'Save'}</button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-sm btn-ghost">Cancel</button>
                {state.error ? <span className="text-[12.5px] text-deny">{state.error}</span> : null}
              </div>
            </form>
          ) : (
            <div className="space-y-1">
              <p className="text-[14px] leading-relaxed">{text}</p>
              {isThought ? <Badge tone="neutral">{feeling ? FEELING_LABELS[feeling] : 'Any feeling'}</Badge> : null}
            </div>
          )}
        </div>
        {!editing ? (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setEditing(true)} className="btn btn-sm btn-ghost">Edit</button>
            <StatusControls item={item} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Reads ---------------- */

function ReadForm({ item, onDone }: { item?: ContentItem; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveRead.bind(null, item?.id ?? null), {});
  const d = (item?.data ?? {}) as { title?: string; topic?: string; icon?: string; dek?: string; minutes?: number; body?: string[] };
  return (
    <form action={action} className="space-y-4 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="r-title">Title</label>
          <input id="r-title" name="title" required maxLength={80} defaultValue={d.title ?? ''} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="r-topic">Topic</label>
          <input id="r-topic" name="topic" required maxLength={30} defaultValue={d.topic ?? ''} placeholder="Anxiety, Sleep…" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="r-icon">Icon <span className="font-normal text-muted">(Ionicons name)</span></label>
          <input id="r-icon" name="icon" maxLength={40} defaultValue={d.icon ?? 'book-outline'} placeholder="book-outline" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="r-minutes">Reading time (min)</label>
          <input id="r-minutes" name="minutes" type="number" min={1} max={60} required defaultValue={d.minutes ?? 3} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="r-dek">Short summary <span className="font-normal text-muted">(optional, ≤160)</span></label>
        <input id="r-dek" name="dek" maxLength={160} defaultValue={d.dek ?? ''} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="r-body">Body <span className="font-normal text-muted">(one paragraph per line)</span></label>
        <textarea id="r-body" name="body" rows={8} required defaultValue={(d.body ?? []).join('\n\n')} className="input" />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? 'Saving…' : item ? 'Save read' : 'Create read'}</button>
        {onDone ? <button type="button" onClick={onDone} className="btn btn-ghost">Cancel</button> : null}
        {state.ok ? <span className="text-[13px] text-allow">{state.ok}</span> : null}
        {state.error ? <span className="text-[13px] text-deny">{state.error}</span> : null}
      </div>
    </form>
  );
}

function ReadRow({ item }: { item: ContentItem }) {
  const [editing, setEditing] = useState(false);
  const d = item.data as { title?: string; topic?: string; dek?: string; minutes?: number };
  return (
    <div className="px-5 py-4">
      <div className="flex items-start gap-3">
        <Badge tone={STATUS_TONE[item.status]}>{item.status}</Badge>
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">{d.title}</p>
          <p className="mt-0.5 text-[13px] text-muted">
            {d.topic} · {d.minutes} min{d.dek ? ` · ${d.dek}` : ''}
          </p>
        </div>
        {!editing ? (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setEditing(true)} className="btn btn-sm btn-ghost">Edit</button>
            <StatusControls item={item} />
          </div>
        ) : null}
      </div>
      {editing ? (
        <div className="mt-3 rounded-lg border border-line">
          <ReadForm item={item} onDone={() => setEditing(false)} />
        </div>
      ) : null}
    </div>
  );
}

/* ---------------- Page body ---------------- */

export function ContentView({ type, items }: { type: ContentType; items: ContentItem[] }) {
  const [adding, setAdding] = useState(false);
  const [feelingFilter, setFeelingFilter] = useState<'all' | 'any' | Feeling>('all');
  const published = items.filter((i) => i.status === 'published').length;

  if (type === 'read') {
    return (
      <div className="space-y-5">
        <Section
          title="Reads"
          description={`${published} published · ${items.length} total`}
          action={<button type="button" onClick={() => setAdding((v) => !v)} className="btn btn-sm btn-primary">{adding ? 'Close' : 'New read'}</button>}
        >
          {adding ? <div className="border-b border-line"><ReadForm onDone={() => setAdding(false)} /></div> : null}
          <div className="divide-y divide-line">
            {items.map((i) => <ReadRow key={i.id} item={i} />)}
            {items.length === 0 ? <p className="px-5 py-10 text-center text-muted">No reads yet.</p> : null}
          </div>
        </Section>
      </div>
    );
  }

  const isThought = type === 'thought';
  const noun = isThought ? 'Thoughts' : 'Affirmations';
  const counts = isThought
    ? items.reduce<Record<'any' | Feeling, number>>(
        (acc, item) => {
          const f = parseFeeling(item.data.feeling) ?? 'any';
          acc[f] += 1;
          return acc;
        },
        { angry: 0, anxious: 0, sad: 0, lonely: 0, overwhelmed: 0, any: 0 },
      )
    : null;
  const visibleItems = isThought && feelingFilter !== 'all'
    ? items.filter((item) => (parseFeeling(item.data.feeling) ?? 'any') === feelingFilter)
    : items;

  const filterButtons: { key: 'all' | 'any' | Feeling; label: string; count: number }[] = counts
    ? [
        { key: 'all', label: 'All', count: items.length },
        ...FEELINGS.map(([key, label]) => ({ key, label, count: counts[key] })),
        { key: 'any', label: 'Any feeling', count: counts.any },
      ]
    : [];

  return (
    <div className="space-y-5">
      <Section title={`Add ${isThought ? 'a thought' : 'an affirmation'}`}>
        <AddTextForm type={type} />
      </Section>
      <Section
        title={noun}
        description={
          isThought
            ? `The app shows thoughts for the feeling someone picked today, plus Any feeling ones. · ${published} published · ${items.length} total`
            : `${published} published · ${items.length} total`
        }
      >
        {isThought ? (
          <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3">
            {filterButtons.map((f) => {
              const active = feelingFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFeelingFilter(f.key)}
                  className={active ? 'btn btn-sm border-accent bg-surface-2 text-ink' : 'btn btn-sm'}
                >
                  {f.label} <span className="num text-muted">({f.count})</span>
                </button>
              );
            })}
          </div>
        ) : null}
        <div className="divide-y divide-line">
          {visibleItems.map((i) => <TextRow key={i.id} item={i} />)}
          {items.length === 0 ? <p className="px-5 py-10 text-center text-muted">No {noun.toLowerCase()} yet.</p> : null}
          {items.length > 0 && visibleItems.length === 0 ? <p className="px-5 py-10 text-center text-muted">No thoughts for this feeling.</p> : null}
        </div>
      </Section>
    </div>
  );
}
