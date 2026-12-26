import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db, getProvider, isConnected, newId } from '@/lib/db';
import { callProvider } from '@/lib/providers';
import { estimateCost } from '@/lib/pricing';
import { systemPrompt, toMessage } from '@/lib/serialize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_CHARS = 8000;

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const content = String(body.content || '').trim();
  const providerKey = String(body.providerKey || '');
  const lang = body.lang === 'en' ? 'en' : 'ar';

  if (!content) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  if (content.length > MAX_CHARS) return NextResponse.json({ error: 'too_long' }, { status: 400 });

  const provider = await getProvider(providerKey);
  if (!provider) return NextResponse.json({ error: 'unknown_provider' }, { status: 404 });
  if (!isConnected(provider)) {
    return NextResponse.json({ error: 'not_connected', message: 'not_connected' }, { status: 400 });
  }

  const now = new Date().toISOString();
  let conv = null;
  if (body.conversationId) {
    conv = await db.prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?').get(String(body.conversationId), user.id);
  }
  if (!conv) {
    const id = newId('c_');
    await db.prepare(
      'INSERT INTO conversations (id, user_id, title, provider_key, model, kind, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, user.id, content.slice(0, 90), provider.key, provider.default_model, 'chat', now, now);
    conv = { id };
  }

  const userMsgId = newId('m_');
  await db.prepare(
    'INSERT INTO messages (id, conversation_id, role, content, provider_key, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(userMsgId, conv.id, 'user', content, provider.key, provider.default_model, now);

  const historyRows = await db
    .prepare(
      `SELECT role, content FROM messages
        WHERE conversation_id = ? AND error IS NULL AND content <> ''
        ORDER BY created_at ASC, rowid ASC LIMIT 40`
    )
    .all(conv.id);
  const history = historyRows.map((m) => ({ role: m.role, content: m.content }));

  const messagesForProvider = [{ role: 'system', content: systemPrompt(lang) }, ...history];
  const userMessage = toMessage(await db.prepare('SELECT * FROM messages WHERE id = ?').get(userMsgId));

  try {
    const out = await callProvider(provider, messagesForProvider, { lang, model: provider.default_model });
    const cost = estimateCost(out.model, out.usage.in, out.usage.out);
    const asstId = newId('m_');
    await db.prepare(
      `INSERT INTO messages (id, conversation_id, role, content, provider_key, model, tokens_in, tokens_out, cost, latency_ms, created_at)
       VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(asstId, conv.id, out.text, provider.key, out.model, out.usage.in, out.usage.out, cost, out.latencyMs, new Date().toISOString());
    await db.prepare('UPDATE conversations SET updated_at = ?, model = ? WHERE id = ?').run(new Date().toISOString(), out.model, conv.id);

    return NextResponse.json({
      ok: true,
      conversationId: conv.id,
      userMessage,
      assistantMessage: toMessage(await db.prepare('SELECT * FROM messages WHERE id = ?').get(asstId)),
      attempts: out.attempts,
      demo: !!out.demo,
    });
  } catch (e) {
    const message = e?.message || 'Provider error';
    const asstId = newId('m_');
    await db.prepare(
      `INSERT INTO messages (id, conversation_id, role, content, provider_key, model, latency_ms, error, created_at)
       VALUES (?, ?, 'assistant', '', ?, ?, ?, ?, ?)`
    ).run(asstId, conv.id, provider.key, provider.default_model, e?.latencyMs || 0, message, new Date().toISOString());
    await db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), conv.id);

    return NextResponse.json(
      {
        ok: false,
        error: 'provider_error',
        message,
        attempts: e?.attempts || 1,
        conversationId: conv.id,
        userMessage,
        assistantMessage: toMessage(await db.prepare('SELECT * FROM messages WHERE id = ?').get(asstId)),
      },
      { status: 502 }
    );
  }
}
