import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { generateImage } from '@/lib/providers';
import { estimateCost } from '@/lib/pricing';
import { pickProvider, recordToolRun } from '@/lib/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const prompt = String(body.prompt || '').trim();
  if (!prompt) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });

  const provider = await pickProvider('image', body.providerKey);
  if (!provider) return NextResponse.json({ error: 'no_provider', capability: 'image' }, { status: 400 });

  try {
    const out = await generateImage(provider, {
      prompt,
      size: body.size || '1024x1024',
      count: Number(body.count) || 1,
    });
    const cost = estimateCost(out.model, out.usage.in, out.usage.out);
    await recordToolRun({ userId: user.id, tool: 'image', provider, model: out.model, usage: out.usage, cost });
    return NextResponse.json({
      ok: true,
      providerKey: provider.key,
      providerLabel: provider.label,
      model: out.model,
      images: out.images,
      cost,
      latencyMs: out.latencyMs,
    });
  } catch (e) {
    await recordToolRun({ userId: user.id, tool: 'image', provider, model: provider.default_model, ok: false, error: e.message });
    return NextResponse.json({ error: 'provider_error', message: e.message }, { status: 502 });
  }
}
