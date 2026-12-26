import HistoryList from '@/components/HistoryList';
import { requireUser } from '@/lib/auth';
import { db, listProviders } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const user = await requireUser();
  const lang = await getLang();
  const tr = t(lang);
  const labels = Object.fromEntries((await listProviders()).map((p) => [p.key, p.label]));

  const rows = await db.prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
              (SELECT COALESCE(SUM(m.cost), 0) FROM messages m WHERE m.conversation_id = c.id) AS cost
         FROM conversations c
        WHERE c.user_id = ?
        ORDER BY c.updated_at DESC
        LIMIT 200`
    )
    .all(user.id);

  const conversations = rows.map((c) => ({
    id: c.id,
    title: c.title,
    kind: c.kind,
    providerKey: c.provider_key,
    providerLabel: c.kind === 'team' ? tr('kindTeam') : labels[c.provider_key] || c.provider_key,
    messageCount: c.message_count,
    cost: c.cost,
    updatedAt: c.updated_at,
  }));

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('historyTitle')}</h1>
        <p className="page-sub">{tr('toolHistoryDesc')}</p>
      </div>
      <HistoryList lang={lang} conversations={conversations} />
    </div>
  );
}
