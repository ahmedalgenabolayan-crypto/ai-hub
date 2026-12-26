import ToolFrame from '@/components/ToolFrame';
import SearchTool from '@/components/SearchTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function SearchPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const available = providers.filter((p) => p.connected && CAPABILITIES.search.kinds.includes(p.kind));
  return (
    <ToolFrame lang={lang} title={tr('search')} sub={tr('searchSub')} note={tr('searchNote')} available={available} needsText={lang === 'ar' ? CAPABILITIES.search.noteAr : CAPABILITIES.search.note}>
      <SearchTool lang={lang} providers={providers} canSearch={available.length > 0} />
    </ToolFrame>
  );
}
