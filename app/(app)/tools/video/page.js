import ToolFrame from '@/components/ToolFrame';
import { requireUser } from '@/lib/auth';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { VIDEO_SUPPORT } from '@/lib/providers';

export const dynamic = 'force-dynamic';

export default async function VideoPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  return (
    <ToolFrame lang={lang} title={tr('video')} sub={tr('videoSub')} note={tr('videoNote')} available={[]} needsText={tr('unavailable')}>
      <div className="card">
        <div className="card-head">
          <span className="tool-icon"><IconSlot /></span>
          <div>
            <div className="card-title">{tr('video')}</div>
            <div className="card-sub">{tr('unavailable')}</div>
          </div>
        </div>
        <p className="muted" style={{ marginBottom: 12 }}>{VIDEO_SUPPORT.reason}</p>
        <div className="field">
          <label className="label">{tr('prompt')}</label>
          <textarea className="textarea" disabled placeholder={tr('unavailable')} rows={3} />
        </div>
        <button className="btn" disabled>{tr('generate')}</button>
        <p className="hint" style={{ marginTop: 10 }}>
          Gemini Veo · OpenAI Sora · both require a paid plan. Nothing is generated here.
        </p>
      </div>
    </ToolFrame>
  );
}

function IconSlot() {
  return <span aria-hidden="true">▶</span>;
}
