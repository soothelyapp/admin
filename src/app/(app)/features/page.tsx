import { PageHeader } from '@/components/ui';
import { FeaturesView } from '@/components/FeaturesView';

export const metadata = { title: 'App features' };

export default function FeaturesPage() {
  return (
    <>
      <PageHeader title="App features" description="What the app does, and which parts we can report on — now or with a small addition later." />
      <div className="space-y-6">
        <FeaturesView />
      </div>
    </>
  );
}
