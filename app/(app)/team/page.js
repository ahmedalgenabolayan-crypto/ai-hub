import TeamView from '@/components/TeamView';
import { requireUser } from '@/lib/auth';
import { db, listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';

export const dynamic = 'force-dynamic';

export default async function TeamPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const user = await requireUser();
  const lang = await getLang();
  const providers = (await listProviders()).map(publicProvider);

  let conversation = null;
  let runs = [];
  const cid = typeof sp.c === 'string' ? sp.c : null;

  if (cid) {
    const conv = await db.prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ? AND kind = ?').get(cid, user.id, 'team');
    if (conv) {
      conversation = { id: conv.id, title: conv.title };
      const labels = Object.fromEntries(providers.map((p) => [p.key, p.label]));
      const runRows = await db.prepare('SELECT * FROM team_runs WHERE conversation_id = ? ORDER BY created_at ASC').all(conv.id);
      const answerRows = await db.prepare('SELECT * FROM team_answers WHERE run_id IN (SELECT id FROM team_runs WHERE conversation_id = ?)')
        .all(conv.id);
      runs = runRows.map((r) => ({
        id: r.id,
        prompt: r.prompt,
        createdAt: r.created_at,
        finalAnswer: r.final_answer,
        answers: answerRows
          .filter((a) => a.run_id === r.id)
          .map((a) => ({
            providerKey: a.provider_key,
            label: labels[a.provider_key] || a.provider_key,
            model: a.model,
            content: a.content,
            error: a.error,
            cost: a.cost,
            latencyMs: a.latency_ms,
            tokensIn: a.tokens_in,
            tokensOut: a.tokens_out,
          })),
        judge: r.judge_key
          ? {
              providerKey: r.judge_key,
              label: labels[r.judge_key] || r.judge_key,
              model: r.judge_model,
              content: r.final_answer,
              error: r.judge_error,
            }
          : null,
      }));
    }
  }

  return <TeamView lang={lang} providers={providers} conversation={conversation} initialRuns={runs} />;
}
