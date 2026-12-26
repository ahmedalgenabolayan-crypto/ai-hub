import ToolFrame from '@/components/ToolFrame';
import DocumentTool from '@/components/DocumentTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function DocumentsPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const available = providers.filter((p) => p.connected && CAPABILITIES.documents.kinds.includes(p.kind));
  return (
    <ToolFrame lang={lang} title={tr('documents')} sub={tr('documentsSub')} note={tr('docNote')} available={available} needsText={lang === 'ar' ? CAPABILITIES.documents.noteAr : CAPABILITIES.documents.note}>
      <DocumentTool lang={lang} providers={providers} />
    </ToolFrame>
  );
}
