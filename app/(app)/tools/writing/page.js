import ToolFrame from '@/components/ToolFrame';
import PromptTool from '@/components/PromptTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function WritingPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const available = providers.filter((p) => p.connected && CAPABILITIES.writing.kinds.includes(p.kind));

  return (
    <ToolFrame lang={lang} title={tr('writing')} sub={tr('writingSub')} available={available} needsText={lang === 'ar' ? CAPABILITIES.writing.noteAr : CAPABILITIES.writing.note}>
      <h2 className="section-title" style={{ marginBottom: 10 }}>{tr('articleTool')}</h2>
      <PromptTool
        lang={lang}
        tool="article"
        providers={providers}
        submitLabel={tr('run')}
        fields={[
          { name: 'topic', label: tr('topic'), required: true },
          { name: 'audience', label: tr('audience') },
          { name: 'length', label: tr('length'), placeholder: '600' },
          { name: 'tone', label: tr('tone') },
        ]}
      />
      <h2 className="section-title" style={{ margin: '26px 0 10px' }}>{tr('adTool')}</h2>
      <PromptTool
        lang={lang}
        tool="ad"
        providers={providers}
        submitLabel={tr('run')}
        fields={[
          { name: 'topic', label: tr('topic'), required: true },
          { name: 'platform', label: tr('platform') },
          { name: 'audience', label: tr('audience') },
        ]}
      />
      <h2 className="section-title" style={{ margin: '26px 0 10px' }}>{tr('summaryTool')}</h2>
      <PromptTool
        lang={lang}
        tool="summarise"
        providers={providers}
        submitLabel={tr('summarise')}
        fields={[
          { name: 'text', label: tr('text'), type: 'textarea', rows: 6, required: true, wide: true },
          { name: 'length', label: tr('length'), placeholder: '7' },
        ]}
      />
    </ToolFrame>
  );
}
