import type { Helpline, StateOption } from '@/lib/api';
import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { HelplinesView } from '@/components/HelplinesView';

export const metadata = { title: 'Helplines' };

export default async function HelplinesPage() {
  const { data, error } = await load<{ helplines: Helpline[]; states: StateOption[] }>('/v1/admin/helplines');
  return (
    <>
      <PageHeader
        title="Helplines"
        description="National lines show to everyone. State lines show under them when someone picks their state in the app."
      />
      <div className="space-y-6">
        {data ? <HelplinesView helplines={data.helplines} states={data.states} /> : <Notice tone="bad">{error}</Notice>}
      </div>
    </>
  );
}
