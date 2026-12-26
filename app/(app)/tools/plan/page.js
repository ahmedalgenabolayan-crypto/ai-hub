import ToolFrame from '@/components/ToolFrame';
import PromptTool from '@/components/PromptTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function PlanPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const available = providers.filter((p) => p.connected && CAPABILITIES.plan.kinds.includes(p.kind));
  return (
    <ToolFrame lang={lang} title={tr('plan')} sub={tr('planSub')} available={available} needsText={lang === 'ar' ? CAPABILITIES.plan.noteAr : CAPABILITIES.plan.note}>
      <PromptTool
        lang={lang}
        tool="plan"
        providers={providers}
        submitLabel={tr('run')}
        fields={[
          { name: 'topic', label: tr('topic'), required: true, wide: true },
          { name: 'budget', label: tr('budget') },
          { name: 'market', label: tr('market') },
        ]}
      />
    </ToolFrame>
  );
}
