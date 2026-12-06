import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { OptionsView, type OptionGroup } from '@/components/OptionsView';

export const metadata = { title: 'Onboarding labels' };

export default async function OptionsPage() {
  const { data, error } = await load<{ groups: OptionGroup[] }>('/v1/admin/options');
  return (
    <>
      <PageHeader
        title="Onboarding labels"
        description="Reword the choices shown during onboarding. Adding or removing a choice still needs an app update."
      />
      {error ? <Notice tone="bad">{error}</Notice> : <OptionsView groups={data?.groups ?? []} />}
    </>
  );
}
