import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db, getProvider, publicProvider } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KINDS = ['gemini', 'openai', 'anthropic', 'demo'];

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (user.role !== 'admin') return NextResponse.json({ error: 'errAdmin' }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');

  if (action === 'toggle') {
    const p = await getProvider(String(body.key || ''));
    if (!p) return NextResponse.json({ error: 'unknown_provider' }, { status: 404 });
    await db.prepare('UPDATE providers SET enabled = ? WHERE key = ?').run(p.enabled === 1 ? 0 : 1, p.key);
    return NextResponse.json({ ok: true, provider: publicProvider(await getProvider(p.key)) });
  }

  if (action === 'add') {
    const label = String(body.label || '').trim();
    const kind = String(body.kind || '').trim();
    const key = String(body.key || '').trim().toLowerCase();
    const model = String(body.model || '').trim();
    const baseUrl = String(body.baseUrl || '').trim();
    if (!label || !key) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
    if (!/^[a-z0-9_-]{2,32}$/.test(key)) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
    if (!KINDS.includes(kind)) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
    if (await getProvider(key)) return NextResponse.json({ error: 'errExists' }, { status: 409 });

    const fallbackModel =
      model ||
      (kind === 'gemini' ? 'gemini-3.8-flash' : kind === 'openai' ? 'gpt-6-luna' : 'claude-sonnet-5-6');
    await db.prepare(
      `INSERT INTO providers (key, label, kind, default_model, api_key, base_url, enabled, builtin, requires_key, created_at)
       VALUES (?, ?, ?, ?, NULL, ?, 1, 0, ?, ?)`
    ).run(key, label, kind, fallbackModel, baseUrl || null, kind === 'demo' ? 0 : 1, new Date().toISOString());
    return NextResponse.json({ ok: true, provider: publicProvider(await getProvider(key)) });
  }

  return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
}
