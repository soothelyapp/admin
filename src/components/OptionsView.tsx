'use client';

import { useActionState } from 'react';
import { saveOptionLabel, type FormState } from '@/app/actions';
import { Section } from '@/components/ui';

export type OptionItem = { key: string; defaultLabel: string; label: string };
export type OptionGroup = { group: string; options: OptionItem[] };

const GROUP_TITLES: Record<string, string> = {
  genders: 'Gender',
  ageRanges: 'Age range',
  goals: 'Goal',
  tones: 'Guidance style',
  voices: 'Voice',
  palettes: 'Theme',
  themeModes: 'Appearance',
  helps: 'What helps',
  experienceModes: 'Experience mode',
};

function OptionRow({ group, item }: { group: string; item: OptionItem }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOptionLabel.bind(null, group, item.key), {});
  const overridden = item.label !== item.defaultLabel;
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 px-5 py-3">
      <code className="num shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[12px] text-muted">{item.key}</code>
      <input
        name="label"
        defaultValue={item.label}
        placeholder={item.defaultLabel}
        maxLength={60}
        aria-label={`Label for ${item.key}`}
        className="input w-full sm:min-w-[180px] sm:flex-1"
      />
      <button type="submit" disabled={pending} className="btn btn-sm">{pending ? 'Saving…' : 'Save'}</button>
      {overridden ? (
        <button type="submit" name="label" value="" disabled={pending} className="btn btn-sm btn-ghost" title={`Reset to “${item.defaultLabel}”`}>
          Reset
        </button>
      ) : null}
      {state.ok ? <span className="text-[12.5px] text-allow">{state.ok}</span> : null}
      {state.error ? <span className="text-[12.5px] text-deny">{state.error}</span> : null}
    </form>
  );
}

export function OptionsView({ groups }: { groups: OptionGroup[] }) {
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <Section
          key={g.group}
          title={GROUP_TITLES[g.group] ?? g.group}
          description="Rename what the app shows. The stored key never changes, so saved data stays valid."
        >
          <div className="divide-y divide-line">
            {g.options.map((o) => (
              <OptionRow key={o.key} group={g.group} item={o} />
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}
