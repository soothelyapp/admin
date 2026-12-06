import Link from 'next/link';
import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { ContentView, type ContentItem, type ContentType } from '@/components/ContentView';
import { cn } from '@/lib/format';

export const metadata = { title: 'Content' };

const TABS: { type: ContentType; label: string }[] = [
  { type: 'read', label: 'Reads' },
  { type: 'thought', label: 'Thoughts' },
  { type: 'affirmation', label: 'Affirmations' },
];

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type: raw } = await searchParams;
  const type: ContentType = TABS.some((t) => t.type === raw) ? (raw as ContentType) : 'read';
  const { data, error } = await load<{ items: ContentItem[] }>(`/v1/admin/content?type=${type}`);

  return (
    <>
      <PageHeader
        title="Content"
        description="Reads, Thought for the Day and affirmations. Published items reach the app on its next launch; archiving hides an item but keeps old favourites valid."
      />

      <div role="tablist" aria-label="Content type" className="mb-5 inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface p-1 shadow-card">
        {TABS.map((t) => {
          const on = t.type === type;
          return (
            <Link
              key={t.type}
              href={`/content?type=${t.type}`}
              role="tab"
              aria-selected={on}
              className={cn(
                'flex h-8 items-center rounded-md px-3.5 text-[13px] font-medium transition-colors',
                on ? 'bg-accent/10 text-accent-text' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </div>

      {error ? <Notice tone="bad">{error}</Notice> : <ContentView type={type} items={data?.items ?? []} />}
    </>
  );
}
