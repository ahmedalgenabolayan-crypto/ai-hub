import ToolFrame from '@/components/ToolFrame';
import PromptTool from '@/components/PromptTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function CodePage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const available = providers.filter((p) => p.connected && CAPABILITIES.code.kinds.includes(p.kind));
  return (
    <ToolFrame lang={lang} title={tr('code')} sub={tr('codeSub')} available={available} needsText={lang === 'ar' ? CAPABILITIES.code.noteAr : CAPABILITIES.code.note}>
      <PromptTool
        lang={lang}
        tool="code"
        providers={providers}
        submitLabel={tr('run')}
        fields={[
          { name: 'task', label: tr('task'), type: 'textarea', rows: 6, required: true, wide: true },
          { name: 'language', label: tr('language'), placeholder: 'JavaScript / Python / SQL' },
        ]}
      />
    </ToolFrame>
  );
}
