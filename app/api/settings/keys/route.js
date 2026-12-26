import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db, getProvider, publicProvider } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (user.role !== 'admin') return NextResponse.json({ error: 'errAdmin' }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const key = String(body.providerKey || '');
  const provider = await getProvider(key);
  if (!provider) return NextResponse.json({ error: 'unknown_provider' }, { status: 404 });

  const model = String(body.model || '').trim();
  if (body.removeKey) {
    await db.prepare('UPDATE providers SET api_key = NULL WHERE key = ?').run(key);
  } else if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
    await db.prepare('UPDATE providers SET api_key = ? WHERE key = ?').run(body.apiKey.trim(), key);
  }
  if (model) await db.prepare('UPDATE providers SET default_model = ? WHERE key = ?').run(model, key);

  return NextResponse.json({ ok: true, provider: publicProvider(await getProvider(key)) });
}
