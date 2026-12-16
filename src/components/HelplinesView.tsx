'use client';

import { useActionState } from 'react';
import { addHelpline, setHelplineActive, type FormState } from '@/app/actions';
import type { Helpline } from '@/lib/api';
import { Badge, Section } from '@/components/ui';

function AddForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addHelpline, {});
  return (
    <form action={action} className="p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-0">
          <label className="label" htmlFor="h-name">Name</label>
          <input id="h-name" name="name" required maxLength={60} className="input w-full sm:w-48" />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="h-number">Number</label>
          <input id="h-number" name="number" required maxLength={20} inputMode="tel" className="input w-full sm:w-40" />
        </div>
        <div className="min-w-0 flex-1">
          <label className="label" htmlFor="h-note">Note <span className="font-normal text-muted">(optional)</span></label>
          <input id="h-note" name="note" maxLength={120} placeholder="24×7 · Free" className="input w-full sm:min-w-[180px]" />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? 'Adding…' : 'Add helpline'}
        </button>
      </div>
      {state.error ? <p role="alert" className="mt-3 text-[13px] text-deny">{state.error}</p> : null}
      {state.ok ? <p className="mt-3 text-[13px] text-allow">{state.ok}</p> : null}
    </form>
  );
}

export function HelplinesView({ helplines }: { helplines: Helpline[] }) {
  return (
    <>
      <Section title="Helplines" description={`${helplines.filter((h) => h.isActive).length} of ${helplines.length} shown in the app`}>
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium">Name</th>
                <th className="px-5 py-2.5 font-medium">Number</th>
                <th className="px-5 py-2.5 font-medium">Note</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {helplines.map((h) => (
                <tr key={h.id} className="h-11 transition-colors hover:bg-surface-2">
                  <td className="px-5 py-2 font-medium">{h.name}</td>
                  <td className="num px-5 py-2">{h.display ?? h.number}</td>
                  <td className="px-5 py-2 text-muted">{h.note}</td>
                  <td className="px-5 py-2">
                    <Badge tone={h.isActive ? 'good' : 'neutral'}>
                      <span aria-hidden className="size-1.5 rounded-full bg-current" />
                      {h.isActive ? 'Shown' : 'Hidden'}
                    </Badge>
                  </td>
                  <td className="px-5 py-2 text-right">
                    <form action={setHelplineActive.bind(null, h.id, !h.isActive)}>
                      <button type="submit" className="btn btn-sm">{h.isActive ? 'Hide' : 'Show'}</button>
                    </form>
                  </td>
                </tr>
              ))}
              {helplines.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-muted">No helplines yet.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Add a helpline" description="It appears in onboarding and Get Support on the app’s next launch.">
        <AddForm />
      </Section>
    </>
  );
}
