import { load } from '@/lib/admin-data';
import { PageHeader, Notice } from '@/components/ui';
import { AudioView, type AudioSlot } from '@/components/AudioView';

export const metadata = { title: 'Narration' };

export default async function AudioPage() {
  const { data, error } = await load<{ storage: boolean; maxBytes: number; slots: AudioSlot[] }>('/v1/admin/audio');
  return (
    <>
      <PageHeader
        title="Narration"
        description="The guided audio for each reset, in her voice and his. Upload an MP3 or M4A, listen to it, then publish. Until a track is published the app plays its demo narration."
      />
      {error ? (
        <Notice tone="bad">{error}</Notice>
      ) : (
        <>
          {!data?.storage ? (
            <div className="mb-5">
              <Notice tone="warn">
                Audio storage isn’t set up on the backend yet. Add the Cloudflare R2 keys (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) to its
                environment, then reload this page.
              </Notice>
            </div>
          ) : null}
          <AudioView slots={data?.slots ?? []} maxBytes={data?.maxBytes ?? 0} storage={!!data?.storage} />
        </>
      )}
    </>
  );
}
