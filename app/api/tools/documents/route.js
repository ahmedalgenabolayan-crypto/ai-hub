import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { callProvider } from '@/lib/providers';
import { estimateCost } from '@/lib/pricing';
import { systemFor } from '@/lib/prompts';
import { pickProvider, recordToolRun } from '@/lib/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_CHARS = 60000;

async function extractText(file) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = (file.name || '').toLowerCase();
  const type = file.type || '';
  if (type === 'application/pdf' || name.endsWith('.pdf')) {
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    return { text: data.text || '', pages: data.numpages || 0 };
  }
  if (type.startsWith('text/') || /\.(txt|md|csv|json|log)$/.test(name)) {
    return { text: buffer.toString('utf8'), pages: 0 };
  }
  throw new Error('unsupported_file');
}

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'too_large' }, { status: 400 });

  let extracted;
  try {
    extracted = await extractText(file);
  } catch (e) {
    return NextResponse.json({ error: e.message === 'unsupported_file' ? 'unsupported_file' : 'extract_failed' }, { status: 400 });
  }
  if (!extracted.text.trim()) return NextResponse.json({ error: 'no_text' }, { status: 400 });

  const question = String(form.get('question') || '').trim();
  const lang = form.get('lang') === 'en' ? 'en' : 'ar';
  const provider = await pickProvider('documents', form.get('providerKey') || undefined);
  if (!provider) return NextResponse.json({ error: 'no_provider', capability: 'documents' }, { status: 400 });

  const clipped = extracted.text.slice(0, MAX_CHARS);
  const instruction =
    lang === 'ar'
      ? `${question ? `السؤال: ${question}` : 'لخص المستند في نقاط واضحة، وبعدها أهم 3 استنتاجات.'}\n\nنص المستند:\n"""\n${clipped}\n"""`
      : `${question ? `Question: ${question}` : 'Summarise the document in clear points, then the 3 key takeaways.'}\n\nDocument text:\n"""\n${clipped}\n"""`;

  try {
    const out = await callProvider(
      provider,
      [
        { role: 'system', content: systemFor(lang) },
        { role: 'user', content: instruction },
      ],
      { lang, model: provider.default_model }
    );
    const cost = estimateCost(out.model, out.usage.in, out.usage.out);
    await recordToolRun({ userId: user.id, tool: 'documents', provider, model: out.model, usage: out.usage, cost });
    return NextResponse.json({
      ok: true,
      answer: out.text,
      chars: extracted.text.length,
      pages: extracted.pages,
      truncated: extracted.text.length > MAX_CHARS,
      preview: extracted.text.slice(0, 1200),
      model: out.model,
      providerKey: provider.key,
      providerLabel: provider.label,
      cost,
    });
  } catch (e) {
    await recordToolRun({ userId: user.id, tool: 'documents', provider, model: provider.default_model, ok: false, error: e.message });
    return NextResponse.json({ error: 'provider_error', message: e.message }, { status: 502 });
  }
}
