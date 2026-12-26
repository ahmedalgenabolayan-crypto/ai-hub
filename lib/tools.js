import { db, isConnected, listProviders, newId } from './db';
import { CAPABILITIES } from './capabilities';

/** First connected provider that can do this capability, preferring an explicit key. */
export async function pickProvider(capability, preferredKey) {
  const cap = CAPABILITIES[capability];
  const all = await listProviders();
  const candidates = all.filter((p) => isConnected(p) && cap.kinds.includes(p.kind));
  if (preferredKey) {
    const exact = candidates.find((p) => p.key === preferredKey);
    if (exact) return exact;
  }
  return candidates[0] || null;
}

export async function recordToolRun({ userId, tool, provider, model, usage, cost, ok = true, error = null }) {
  try {
    await db.prepare(
      `INSERT INTO tool_runs (id, user_id, tool, provider_key, model, tokens_in, tokens_out, cost, ok, error, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId('tr_'),
      userId,
      tool,
      provider?.key || null,
      model || null,
      usage?.in || 0,
      usage?.out || 0,
      cost || 0,
      ok ? 1 : 0,
      error,
      new Date().toISOString()
    );
  } catch {
    // usage logging must never break the tool
  }
}
