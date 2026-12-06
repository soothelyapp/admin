import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { EmailView, type Campaign } from '@/components/EmailView';

export const metadata = { title: 'Email' };

export default async function EmailPage() {
  const { data, error } = await load<{ audience: number; campaigns: Campaign[] }>('/v1/admin/email');

  return (
    <>
      <PageHeader
        title="Email"
        description="Send news and offers to people who opted in. Sign-in codes are separate and always send."
      />
      {error ? (
        <Notice tone="bad">{error.includes('role') || error.toLowerCase().includes('forbidden') ? 'Only full admins can send promotional email.' : error}</Notice>
      ) : (
        <EmailView audience={data?.audience ?? 0} campaigns={data?.campaigns ?? []} />
      )}
    </>
  );
}
