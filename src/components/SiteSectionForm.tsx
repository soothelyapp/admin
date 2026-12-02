'use client';

import { useActionState } from 'react';
import { saveSite, type FormState } from '@/app/actions';
import type { Section } from '@/lib/site-sections';

export function SiteSectionForm({ section, values }: { section: Section; values: Record<string, string> }) {
  const fieldKeys = section.fields.map((f) => f.key);
  const action = saveSite.bind(null, section.key, fieldKeys);
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});

  return (
    <form action={formAction} className="max-w-xl space-y-5 p-5">
      {section.fields.map((f) => (
        <div key={f.key}>
          <label className="label" htmlFor={f.key}>{f.label}</label>
          {f.multiline ? (
            <textarea id={f.key} name={f.key} rows={3} defaultValue={values[f.key] ?? ''} className="input" />
          ) : (
            <input id={f.key} name={f.key} type={f.type ?? 'text'} defaultValue={values[f.key] ?? ''} className="input" />
          )}
          {f.help ? <p className="mt-1.5 text-[12.5px] text-muted">{f.help}</p> : null}
        </div>
      ))}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? 'Saving…' : 'Save changes'}</button>
        {state.ok ? <span className="text-[13px] text-allow">{state.ok}</span> : null}
        {state.error ? <span className="text-[13px] text-deny">{state.error}</span> : null}
      </div>
    </form>
  );
}
