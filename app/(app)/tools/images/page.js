import ToolFrame from '@/components/ToolFrame';
import ImageTool from '@/components/ImageTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function ImagesPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const available = providers.filter((p) => p.connected && CAPABILITIES.image.kinds.includes(p.kind));
  return (
    <ToolFrame lang={lang} title={tr('images')} sub={tr('imagesSub')} note={tr('imageNote')} available={available} needsText={lang === 'ar' ? CAPABILITIES.image.noteAr : CAPABILITIES.image.note}>
      <ImageTool lang={lang} providers={providers} />
    </ToolFrame>
  );
}
