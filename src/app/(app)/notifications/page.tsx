import { notFound } from 'next/navigation';
import type { PushOverview } from '@/lib/api';
import { FEATURES } from '@/lib/features';
import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { NotificationsView } from '@/components/NotificationsView';

export const metadata = { title: 'Notifications' };

export default async function NotificationsPage() {
  if (!FEATURES.pushCampaigns) notFound(); // outside the PRD, switched off
  const { data, error } = await load<PushOverview>('/v1/admin/push');
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Write a message and send it to everyone's phone. Reaches people who allowed notifications and kept Reminders & tips on."
      />
      <div className="space-y-6">
        {data ? <NotificationsView data={data} /> : <Notice tone="bad">{error}</Notice>}
      </div>
    </>
  );
}
