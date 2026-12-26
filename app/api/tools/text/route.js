import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { callProvider } from '@/lib/providers';
import { estimateCost } from '@/lib/pricing';
import { TEXT_TOOLS, systemFor } from '@/lib/prompts';
import { pickProvider, recordToolRun } from '@/lib/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const tool = String(body.tool || '');
  const lang = body.lang === 'en' ? 'en' : 'ar';
  const fields = body.fields || {};
  const template = TEXT_TOOLS[tool];
  if (!template) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  const userPrompt = template[lang === 'ar' ? 'ar' : 'en'](fields);
  if (!userPrompt.trim()) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });

  const provider = await pickProvider('writing', body.providerKey);
  if (!provider) return NextResponse.json({ error: 'no_provider', capability: 'writing' }, { status: 400 });

  try {
    const out = await callProvider(
      provider,
      [
        { role: 'system', content: systemFor(lang) },
        { role: 'user', content: userPrompt },
      ],
      { lang, model: provider.default_model }
    );
    const cost = estimateCost(out.model, out.usage.in, out.usage.out);
    await recordToolRun({ userId: user.id, tool, provider, model: out.model, usage: out.usage, cost });
    return NextResponse.json({
      ok: true,
      text: out.text,
      providerKey: provider.key,
      providerLabel: provider.label,
      model: out.model,
      cost,
      latencyMs: out.latencyMs,
      tokens: out.usage,
    });
  } catch (e) {
    await recordToolRun({ userId: user.id, tool, provider, model: provider.default_model, ok: false, error: e.message });
    return NextResponse.json({ error: 'provider_error', message: e.message }, { status: 502 });
  }
}
