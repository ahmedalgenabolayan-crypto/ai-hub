import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { transcribeAudio } from '@/lib/providers';
import { pickProvider, recordToolRun } from '@/lib/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('audio');
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'too_large' }, { status: 400 });

  const provider = await pickProvider('stt', form.get('providerKey') || undefined);
  if (!provider) return NextResponse.json({ error: 'no_provider', capability: 'stt' }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const out = await transcribeAudio(provider, {
      buffer,
      mime: file.type,
      filename: file.name || 'audio.webm',
      lang: form.get('lang') === 'en' ? 'en' : 'ar',
    });
    await recordToolRun({ userId: user.id, tool: 'stt', provider, model: out.model });
    return NextResponse.json({ ok: true, text: out.text, model: out.model, providerKey: provider.key });
  } catch (e) {
    await recordToolRun({ userId: user.id, tool: 'stt', provider, model: provider.default_model, ok: false, error: e.message });
    return NextResponse.json({ error: 'provider_error', message: e.message }, { status: 502 });
  }
}
