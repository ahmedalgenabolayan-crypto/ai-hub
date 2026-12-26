import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { searchGrounded } from '@/lib/providers';
import { estimateCost } from '@/lib/pricing';
import { pickProvider, recordToolRun } from '@/lib/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const query = String(body.query || '').trim();
  const lang = body.lang === 'en' ? 'en' : 'ar';
  if (!query) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });

  const provider = await pickProvider('search', body.providerKey);
  if (!provider) return NextResponse.json({ error: 'no_provider', capability: 'search' }, { status: 400 });

  try {
    const out = await searchGrounded(provider, { query, lang });
    const cost = estimateCost(out.model, out.usage.in, out.usage.out);
    await recordToolRun({ userId: user.id, tool: 'search', provider, model: out.model, usage: out.usage, cost });
    return NextResponse.json({
      ok: true,
      text: out.text,
      sources: out.sources,
      model: out.model,
      providerKey: provider.key,
      cost,
    });
  } catch (e) {
    await recordToolRun({ userId: user.id, tool: 'search', provider, model: provider.default_model, ok: false, error: e.message });
    return NextResponse.json({ error: 'provider_error', message: e.message }, { status: 502 });
  }
}
