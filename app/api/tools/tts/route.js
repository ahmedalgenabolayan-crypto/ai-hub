import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { synthesizeSpeech } from '@/lib/providers';
import { TTS_VOICES } from '@/lib/capabilities';
import { pickProvider, recordToolRun } from '@/lib/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  if (!text) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  if (text.length > 4000) return NextResponse.json({ error: 'too_long' }, { status: 400 });

  const provider = await pickProvider('tts', body.providerKey);
  if (!provider) return NextResponse.json({ error: 'no_provider', capability: 'tts' }, { status: 400 });

  const voice = TTS_VOICES.includes(body.voice) ? body.voice : 'alloy';
  try {
    const { buffer, contentType } = await synthesizeSpeech(provider, { text, voice, speed: body.speed });
    await recordToolRun({ userId: user.id, tool: 'tts', provider, model: 'gpt-4o-mini-tts' });
    return NextResponse.json({
      ok: true,
      mime: contentType,
      b64: buffer.toString('base64'),
      providerKey: provider.key,
      voice,
    });
  } catch (e) {
    await recordToolRun({ userId: user.id, tool: 'tts', provider, model: 'gpt-4o-mini-tts', ok: false, error: e.message });
    return NextResponse.json({ error: 'provider_error', message: e.message }, { status: 502 });
  }
}
