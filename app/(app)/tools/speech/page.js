import ToolFrame from '@/components/ToolFrame';
import SpeechTool from '@/components/SpeechTool';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { CAPABILITIES } from '@/lib/capabilities';

export const dynamic = 'force-dynamic';

export default async function SpeechPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const canTts = providers.some((p) => p.connected && CAPABILITIES.tts.kinds.includes(p.kind));
  const canStt = providers.some((p) => p.connected && CAPABILITIES.stt.kinds.includes(p.kind));
  const available = providers.filter((p) => p.connected && (CAPABILITIES.tts.kinds.includes(p.kind) || CAPABILITIES.stt.kinds.includes(p.kind)));
  return (
    <ToolFrame lang={lang} title={tr('speech')} sub={tr('speechSub')} note={`${tr('ttsNote')} ${tr('sttNote')}`} available={available} needsText={lang === 'ar' ? `${CAPABILITIES.tts.noteAr} / ${CAPABILITIES.stt.noteAr}` : `${CAPABILITIES.tts.note} / ${CAPABILITIES.stt.note}`}>
      <SpeechTool lang={lang} providers={providers} canTts={canTts} canStt={canStt} />
    </ToolFrame>
  );
}
