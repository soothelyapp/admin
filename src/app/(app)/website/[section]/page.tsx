import { notFound } from 'next/navigation';
import type { SiteSections } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { PageHeader, Section, Notice } from '@/components/ui';
import { sectionByKey } from '@/lib/site-sections';
import { SiteSectionForm } from '@/components/SiteSectionForm';

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return { title: sectionByKey(section)?.label ?? 'Website' };
}

export default async function SiteSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section: key } = await params;
  const section = sectionByKey(key);
  if (!section) notFound();

  const { data, error } = await load<{ sections: SiteSections }>('/v1/admin/site');
  const values = data?.sections?.[key] ?? {};

  return (
    <>
      <PageHeader
        title={section.label}
        description={section.description}
        crumbs={[{ href: '/website', label: 'Website' }]}
      />
      <div className="space-y-6">
        {error ? (
          <Notice tone="bad">{error}</Notice>
        ) : (
          <Section title={`Edit ${section.label.toLowerCase()}`}>
            <SiteSectionForm section={section} values={values} />
          </Section>
        )}
      </div>
    </>
  );
}
