'use client';

import { useActionState } from 'react';
import { addHelpline, setHelplineActive, setHelplineVerified, type FormState } from '@/app/actions';
import type { Helpline, StateOption } from '@/lib/api';
import { Badge, Notice, Section } from '@/components/ui';

const CHECKED_DATE_FORMAT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatCheckedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return CHECKED_DATE_FORMAT.format(date);
}

function safeHttpUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

function AddForm({ states }: { states: StateOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addHelpline, {});
  return (
    <form action={action} className="p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <label className="label" htmlFor="h-name">Name</label>
          <input id="h-name" name="name" required maxLength={60} className="input w-full" />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="h-number">Number</label>
          <input id="h-number" name="number" required maxLength={20} inputMode="tel" className="input w-full" />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="h-display">Display <span className="font-normal text-muted">(optional)</span></label>
          <input id="h-display" name="display" maxLength={30} placeholder="1800-233-3330" className="input w-full" />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="h-state">State</label>
          <select id="h-state" name="state" defaultValue="" className="input w-full">
            <option value="">All of India</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="h-note">Note <span className="font-normal text-muted">(optional)</span></label>
          <input id="h-note" name="note" maxLength={120} placeholder="24×7 · Free" className="input w-full" />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="h-source">Source link <span className="font-normal text-muted">(optional)</span></label>
          <input id="h-source" name="sourceUrl" type="url" placeholder="https://…" className="input w-full" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? 'Adding…' : 'Add helpline'}
        </button>
        <p className="text-[12.5px] text-muted">New state lines start not checked.</p>
      </div>
      {state.error ? <p role="alert" className="mt-3 text-[13px] text-deny">{state.error}</p> : null}
      {state.ok ? <p className="mt-3 text-[13px] text-allow">{state.ok}</p> : null}
    </form>
  );
}

export function HelplinesView({ helplines, states }: { helplines: Helpline[]; states: StateOption[] }) {
  const sortedStates = [...states].sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));
  const stateNameByCode = new Map(sortedStates.map((s) => [s.code, s.name]));

  const nationalLines = helplines.filter((h) => h.state === null);
  const stateLines = helplines.filter((h): h is Helpline & { state: string } => h.state !== null);

  const groupedByState = new Map<string, { code: string; name: string; lines: Helpline[] }>();
  for (const line of stateLines) {
    const existing = groupedByState.get(line.state);
    if (existing) {
      existing.lines.push(line);
    } else {
      groupedByState.set(line.state, {
        code: line.state,
        name: stateNameByCode.get(line.state) ?? line.state,
        lines: [line],
      });
    }
  }
  const stateGroups = [...groupedByState.values()].sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));

  const uncheckedCount = stateLines.filter((h) => !h.verifiedAt).length;
  const statesWithActiveLine = new Set(stateLines.filter((h) => h.isActive).map((h) => h.state));
  const statesWithoutActiveLine = sortedStates.filter((s) => !statesWithActiveLine.has(s.code));

  const summary = `${stateLines.length} state ${stateLines.length === 1 ? 'line' : 'lines'} in ${stateGroups.length} ${stateGroups.length === 1 ? 'state' : 'states'} · ${uncheckedCount} not checked yet`;

  return (
    <>
      <Section
        title="All of India"
        description={`${nationalLines.filter((h) => h.isActive).length} of ${nationalLines.length} shown in the app`}
      >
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
              {nationalLines.map((h) => (
                <tr key={h.id} className="h-11 transition-colors hover:bg-surface-2">
                  <td className="px-5 py-2 font-medium">{h.name}</td>
                  <td className="num whitespace-nowrap px-5 py-2">{h.display ?? h.number}</td>
                  <td className="px-5 py-2 text-muted">{h.note}</td>
                  <td className="px-5 py-2">
                    <Badge tone={h.isActive ? 'good' : 'neutral'}>
                      <span aria-hidden className="size-1.5 rounded-full bg-current" />
                      {h.isActive ? 'Shown' : 'Hidden'}
                    </Badge>
                  </td>
                  <td className="px-5 py-2 text-right">
                    <form action={setHelplineActive.bind(null, h.id, !h.isActive)}>
                      <button
                        type="submit"
                        className="btn btn-sm"
                        aria-label={h.isActive ? `Hide ${h.name}` : `Show ${h.name}`}
                      >
                        {h.isActive ? 'Hide' : 'Show'}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {nationalLines.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-muted">No national helplines yet.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="By state" description={summary}>
        <div className="border-b border-line p-4">
          <Notice tone={uncheckedCount > 0 ? 'warn' : 'info'}>
            Not-checked lines came from web research. Call each one before trusting it, then mark it checked.
          </Notice>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium">Name</th>
                <th className="px-5 py-2.5 font-medium">Number</th>
                <th className="px-5 py-2.5 font-medium">Note</th>
                <th className="px-5 py-2.5 font-medium">Checked</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            {stateGroups.map((group) => (
              <tbody key={group.code} className="divide-y divide-line border-t border-line first-of-type:border-t-0">
                <tr className="bg-surface-2">
                  <th colSpan={6} scope="colgroup" className="px-5 py-2 text-left text-[12px] font-semibold text-ink">
                    {group.name}
                    <span className="num ml-2 font-normal text-muted">
                      {group.lines.length} {group.lines.length === 1 ? 'line' : 'lines'}
                    </span>
                  </th>
                </tr>
                {group.lines.map((h) => {
                  const sourceHref = safeHttpUrl(h.sourceUrl);
                  return (
                    <tr key={h.id} className="h-11 transition-colors hover:bg-surface-2">
                      <td className="px-5 py-2 font-medium">{h.name}</td>
                      <td className="num whitespace-nowrap px-5 py-2">{h.display ?? h.number}</td>
                      <td className="px-5 py-2 text-muted">{h.note}</td>
                      <td className="px-5 py-2">
                        {h.verifiedAt ? (
                          <Badge tone="good">
                            <span aria-hidden className="size-1.5 rounded-full bg-current" />
                            Checked {formatCheckedDate(h.verifiedAt)}
                          </Badge>
                        ) : (
                          <Badge tone="warn">
                            <span aria-hidden className="size-1.5 rounded-full bg-current" />
                            Not checked
                          </Badge>
                        )}
                      </td>
                      <td className="px-5 py-2">
                        <Badge tone={h.isActive ? 'good' : 'neutral'}>
                          <span aria-hidden className="size-1.5 rounded-full bg-current" />
                          {h.isActive ? 'Shown' : 'Hidden'}
                        </Badge>
                      </td>
                      <td className="px-5 py-2 text-right">
                        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                          {sourceHref ? (
                            <a
                              href={sourceHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link px-1 text-[12.5px]"
                            >
                              Source<span className="sr-only"> for {h.name}</span>
                            </a>
                          ) : null}
                          <form action={setHelplineVerified.bind(null, h.id, !h.verifiedAt)}>
                            <button
                              type="submit"
                              className="btn btn-sm"
                              aria-label={h.verifiedAt ? `Mark ${h.name} not checked` : `Mark ${h.name} checked`}
                            >
                              {h.verifiedAt ? 'Mark not checked' : 'Mark checked'}
                            </button>
                          </form>
                          <form action={setHelplineActive.bind(null, h.id, !h.isActive)}>
                            <button
                              type="submit"
                              className="btn btn-sm"
                              aria-label={h.isActive ? `Hide ${h.name}` : `Show ${h.name}`}
                            >
                              {h.isActive ? 'Hide' : 'Show'}
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
            {stateGroups.length === 0 ? (
              <tbody>
                <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No state helplines yet.</td></tr>
              </tbody>
            ) : null}
          </table>
        </div>
      </Section>

      <Section
        title="States with no line yet"
        description="These people still see Tele-MANAS 14416, which connects to their state’s team."
        action={<Badge tone="neutral">{statesWithoutActiveLine.length} of {sortedStates.length}</Badge>}
      >
        {statesWithoutActiveLine.length > 0 ? (
          <div className="flex flex-wrap gap-2 px-5 py-4">
            {statesWithoutActiveLine.map((s) => (
              <Badge key={s.code} tone="neutral">{s.name}</Badge>
            ))}
          </div>
        ) : (
          <p className="px-5 py-4 text-[13px] text-muted">Every state has at least one active helpline.</p>
        )}
      </Section>

      <Section title="Add a helpline" description="It appears in onboarding and Get Support on the app’s next launch.">
        <AddForm states={sortedStates} />
      </Section>
    </>
  );
}
