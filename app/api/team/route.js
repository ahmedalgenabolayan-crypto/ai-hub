import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db, getProvider, isConnected, listProviders, newId } from '@/lib/db';
import { callProvider } from '@/lib/providers';
import { estimateCost } from '@/lib/pricing';
import { systemPrompt } from '@/lib/serialize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const JUDGE_ORDER = ['anthropic', 'openai', 'gemini'];

function judgeSystem(lang) {
  return lang === 'ar'
    ? 'أنت حكم دقيق ومحايد. بتقارن إجابات عدة موديلات على نفس السؤال، وتختار الأفضل أو تدمج أقوى ما فيها، وتكتب إجابة نهائية واحدة كاملة وواضحة. متقولش إنك بتحكم ومتذكرش أسماء الموديلات.'
    : 'You are a careful, neutral judge. Compare several model answers to the same question, then write one complete final answer that keeps the strongest parts. Do not mention that you are judging and do not name the models.';
}

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const prompt = String(body.prompt || '').trim();
  const lang = body.lang === 'en' ? 'en' : 'ar';
  if (!prompt) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  if (prompt.length > 8000) return NextResponse.json({ error: 'too_long' }, { status: 400 });

  const all = await listProviders();
  const connected = all.filter(isConnected);
  if (connected.length === 0) return NextResponse.json({ error: 'no_providers' }, { status: 400 });

  const now = new Date().toISOString();
  let conv = null;
  if (body.conversationId) {
    conv = await db.prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ? AND kind = ?')
      .get(String(body.conversationId), user.id, 'team');
  }
  if (!conv) {
    const id = newId('c_');
    await db.prepare(
      'INSERT INTO conversations (id, user_id, title, provider_key, model, kind, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, user.id, prompt.slice(0, 90), 'team', 'team', 'team', now, now);
    conv = { id };
  }

  await db.prepare(
    'INSERT INTO messages (id, conversation_id, role, content, provider_key, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(newId('m_'), conv.id, 'user', prompt, 'team', 'team', now);

  const priorRows = await db
    .prepare(
      `SELECT role, content FROM messages WHERE conversation_id = ? AND error IS NULL AND content <> ''
        ORDER BY created_at ASC, rowid ASC LIMIT 12`
    )
    .all(conv.id);
  const priorContext = priorRows.map((m) => ({ role: m.role, content: m.content }));

  const baseMessages = [{ role: 'system', content: systemPrompt(lang) }, ...priorContext];

  const settled = await Promise.allSettled(
    connected.map(async (p) => {
      const out = await callProvider(p, baseMessages, { lang, model: p.default_model });
      return { provider: p, out };
    })
  );

  const runId = newId('r_');
  await db.prepare(
    'INSERT INTO team_runs (id, conversation_id, prompt, created_at) VALUES (?, ?, ?, ?)'
  ).run(runId, conv.id, prompt, now);

  const answers = [];
  for (const [i, res] of settled.entries()) {
    const p = connected[i];
    if (res.status === 'fulfilled') {
      const { out } = res.value;
      const cost = estimateCost(out.model, out.usage.in, out.usage.out);
      await db.prepare(
        `INSERT INTO team_answers (id, run_id, provider_key, model, content, error, tokens_in, tokens_out, cost, latency_ms, created_at)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)`
      ).run(newId('ta_'), runId, p.key, out.model, out.text, out.usage.in, out.usage.out, cost, out.latencyMs, new Date().toISOString());
      await db.prepare(
        `INSERT INTO messages (id, conversation_id, role, content, provider_key, model, tokens_in, tokens_out, cost, latency_ms, created_at)
         VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(newId('m_'), conv.id, out.text, p.key, out.model, out.usage.in, out.usage.out, cost, out.latencyMs, new Date().toISOString());
      answers.push({
        providerKey: p.key,
        label: p.label,
        model: out.model,
        content: out.text,
        error: null,
        cost,
        latencyMs: out.latencyMs,
        tokensIn: out.usage.in,
        tokensOut: out.usage.out,
      });
    } else {
      const message = res.reason?.message || 'Provider error';
      await db.prepare(
        `INSERT INTO team_answers (id, run_id, provider_key, model, content, error, created_at)
         VALUES (?, ?, ?, ?, NULL, ?, ?)`
      ).run(newId('ta_'), runId, p.key, p.default_model, message, new Date().toISOString());
      answers.push({ providerKey: p.key, label: p.label, model: p.default_model, content: null, error: message, cost: 0, latencyMs: 0 });
    }
  }

  const successful = answers.filter((a) => !a.error);
  const judgePool = connected.filter((p) => p.kind !== 'demo');
  const judgeProvider =
    JUDGE_ORDER.map((k) => judgePool.find((p) => p.key === k)).find(Boolean) ||
    judgePool[0] ||
    connected.find((p) => p.kind === 'demo') ||
    connected[0];

  let judge = null;
  if (successful.length > 0 && judgeProvider) {
    const answerBlock = successful
      .map((a, i) => `[${i + 1}] ${a.label}:\n${a.content}`)
      .join('\n\n---\n\n');
    const judgeUser =
      lang === 'ar'
        ? `السؤال:\n${prompt}\n\nالإجابات:\n${answerBlock}\n\nاكتب الإجابة النهائية الأفضل للسؤال.`
        : `Question:\n${prompt}\n\nAnswers:\n${answerBlock}\n\nWrite the single best final answer to the question.`;
    try {
      const out = await callProvider(
        judgeProvider,
        [
          { role: 'system', content: judgeSystem(lang) },
          { role: 'user', content: judgeUser },
        ],
        { lang, model: judgeProvider.default_model }
      );
      const cost = estimateCost(out.model, out.usage.in, out.usage.out);
      judge = {
        providerKey: judgeProvider.key,
        label: judgeProvider.label,
        model: out.model,
        content: out.text,
        cost,
        latencyMs: out.latencyMs,
        error: null,
      };
      await db.prepare(
        'UPDATE team_runs SET judge_key = ?, judge_model = ?, final_answer = ? WHERE id = ?'
      ).run(judgeProvider.key, out.model, out.text, runId);
      await db.prepare(
        `INSERT INTO messages (id, conversation_id, role, content, provider_key, model, tokens_in, tokens_out, cost, latency_ms, created_at)
         VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(newId('m_'), conv.id, out.text, judgeProvider.key, out.model, out.usage.in, out.usage.out, cost, out.latencyMs, new Date().toISOString());
    } catch (e) {
      const message = e?.message || 'Judge error';
      await db.prepare('UPDATE team_runs SET judge_key = ?, judge_error = ? WHERE id = ?').run(judgeProvider.key, message, runId);
      judge = { providerKey: judgeProvider.key, label: judgeProvider.label, model: judgeProvider.default_model, content: null, error: message, cost: 0 };
    }
  }

  await db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), conv.id);

  return NextResponse.json({
    ok: true,
    conversationId: conv.id,
    run: { id: runId, prompt, createdAt: now, answers, judge, finalAnswer: judge?.content || null },
  });
}
