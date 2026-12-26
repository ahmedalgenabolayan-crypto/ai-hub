import AdminView from '@/components/AdminView';
import { requireAdmin } from '@/lib/auth';
import { db, listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  await requireAdmin();
  const lang = await getLang();

  const providers = (await listProviders()).map(publicProvider);

  const users = await db.prepare(
      `SELECT u.id, u.email, u.name, u.role, u.created_at,
              (SELECT COUNT(*) FROM conversations c WHERE c.user_id = u.id) AS conversations
         FROM users u ORDER BY u.created_at ASC`
    )
    .all();

  const totals = await db.prepare(
      `SELECT COUNT(*) AS requests, COALESCE(SUM(cost), 0) AS cost,
              COALESCE(SUM(tokens_in), 0) AS tin, COALESCE(SUM(tokens_out), 0) AS tout
         FROM messages WHERE role = 'assistant' AND error IS NULL`
    )
    .get();

  const usageByModel = await db.prepare(
      `SELECT model, provider_key AS provider, COUNT(*) AS requests,
              COALESCE(SUM(tokens_in), 0) AS tokensIn, COALESCE(SUM(tokens_out), 0) AS tokensOut,
              COALESCE(SUM(cost), 0) AS cost
         FROM messages WHERE role = 'assistant' AND error IS NULL
        GROUP BY model, provider_key ORDER BY requests DESC LIMIT 30`
    )
    .all();

  const usageByProvider = {};
  for (const row of await db.prepare(
      `SELECT provider_key AS provider, COUNT(*) AS requests, COALESCE(SUM(cost), 0) AS cost
         FROM messages WHERE role = 'assistant' AND error IS NULL GROUP BY provider_key`
    )
    .all()) {
    usageByProvider[row.provider] = { requests: row.requests, cost: row.cost };
  }

  const recent = await db.prepare(
      `SELECT id, model, tokens_in, tokens_out, cost, error, created_at
         FROM messages WHERE role = 'assistant' ORDER BY created_at DESC LIMIT 15`
    )
    .all();

  return (
    <AdminView
      lang={lang}
      stats={{
        providers,
        users,
        usageByModel,
        usageByProvider,
        recent,
        totalUsers: users.length,
        totalRequests: totals.requests,
        totalCost: totals.cost,
        totalTokens: { in: totals.tin, out: totals.tout },
      }}
    />
  );
}
