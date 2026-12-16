import Link from 'next/link';
import { Badge, Section, type Tone } from '@/components/ui';

type Status = 'live' | 'measured' | 'planned';
type Item = { name: string; detail: string; status: Status };
type Group = { title: string; blurb: string; items: Item[]; link?: { href: string; label: string } };

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  live: { label: 'Live', tone: 'good' },
  measured: { label: 'Measured now', tone: 'info' },
  planned: { label: 'Needs events', tone: 'neutral' },
};

const GROUPS: Group[] = [
  {
    title: 'Measured now',
    blurb: 'Straight from onboarding answers and settings. Showing any of them is a one-line change, with no new tracking in the app.',
    items: [
      { name: 'Looks', detail: 'Lavender, Ocean, Paper & Ink, Sage', status: 'measured' },
      { name: 'Voice preference', detail: 'Female, male or no preference', status: 'measured' },
      { name: 'Goals', detail: 'Why people came to Soothely', status: 'measured' },
      { name: 'Appearance', detail: 'Light, dark or system', status: 'measured' },
      { name: 'Experience mode', detail: 'Audio journey or step-by-step', status: 'measured' },
      { name: 'Age & gender', detail: 'Optional, where given', status: 'measured' },
    ],
  },
  {
    title: 'Editable here',
    blurb: 'Content the admin changes without an app release. Helplines are live today; the rest plug into the same pattern when their tables are added.',
    link: { href: '/helplines', label: 'Manage helplines →' },
    items: [
      { name: 'Helplines', detail: 'Add, hide or show (live now)', status: 'live' },
      { name: 'Reads', detail: 'Short articles library', status: 'planned' },
      { name: 'Affirmations', detail: 'Morning Glow lines', status: 'planned' },
      { name: 'Thought of the day', detail: 'Home-screen prompt', status: 'planned' },
      { name: 'Audio journeys', detail: 'The 10-minute resets', status: 'planned' },
    ],
  },
  {
    title: 'Needs a small events signal',
    blurb: 'Per-feature usage and retention need the app to send a lightweight event. The slots are already defined on the backend, so turning them on later is easy.',
    items: [
      { name: 'Comfort Me sessions', detail: 'How many resets finished', status: 'planned' },
      { name: 'Breathe, Walk, Read', detail: 'Use per feature', status: 'planned' },
      { name: 'Return rate', detail: 'Day-7 and day-30 retention', status: 'planned' },
    ],
  },
];

export function FeaturesView() {
  return (
    <>
      {GROUPS.map((group) => (
        <Section
          key={group.title}
          title={group.title}
          description={group.blurb}
          action={group.link ? <Link href={group.link.href} className="link text-[13px]">{group.link.label}</Link> : undefined}
        >
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {group.items.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-3 rounded-md border border-line px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{item.name}</p>
                  <p className="truncate text-[12.5px] text-muted">{item.detail}</p>
                </div>
                <Badge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</Badge>
              </div>
            ))}
          </div>
        </Section>
      ))}
    </>
  );
}
