import type { Helpline } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { HelplinesView } from '@/components/HelplinesView';

export const metadata = { title: 'Helplines' };

export default async function HelplinesPage() {
  const { data, error } = await load<{ helplines: Helpline[] }>('/v1/admin/helplines');
  return (
    <>
      <PageHeader title="Helplines" description="Shown in onboarding and Get Support. Changes reach the app on next launch, with no app release." />
      <div className="space-y-6">
        {data ? <HelplinesView helplines={data.helplines} /> : <Notice tone="bad">{error}</Notice>}
      </div>
    </>
  );
}
