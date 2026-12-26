// One shared provider interface for every model vendor.
// Every adapter: (provider, messages, opts) -> { text, model, usage:{in,out}, attempts }
// The API key is read from the database row on the server. It never reaches the browser.

import { estimateTokens } from './pricing';

export class ProviderError extends Error {
  constructor(message, { status = 0, retryable = false, attempts = 1, kind = 'provider' } = {}) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.retryable = retryable;
    this.attempts = attempts;
    this.kind = kind;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function errorMessageFromBody(data) {
  if (!data) return '';
  if (typeof data === 'string') return data.slice(0, 300);
  const e = data.error;
  if (typeof e === 'string') return e;
  if (e && typeof e === 'object') return e.message || JSON.stringify(e).slice(0, 300);
  if (data.message) return String(data.message).slice(0, 300);
  return '';
}

async function postJson(url, { headers = {}, body }, { retries = 2, timeoutMs = 90000 } = {}) {
  let attempt = 0;
  let last = null;
  while (attempt <= retries) {
    attempt += 1;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: ctrl.signal,
        cache: 'no-store',
      });
      const raw = await res.text();
      let data = null;
      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {
        data = raw;
      }
      clearTimeout(timer);
      if (!res.ok) {
        const msg = errorMessageFromBody(data) || `${res.status} ${res.statusText}`;
        const retryable = res.status === 429 || res.status >= 500;
        const err = new ProviderError(`${res.status}: ${msg}`, { status: res.status, retryable, attempts: attempt });
        if (retryable && attempt <= retries) {
          last = err;
          await sleep(600 * attempt);
          continue;
        }
        throw err;
      }
      return { data, attempts: attempt };
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof ProviderError) {
        if (e.retryable && attempt <= retries) {
          last = e;
          await sleep(600 * attempt);
          continue;
        }
        throw e;
      }
      const msg =
        e.name === 'AbortError'
          ? 'The provider did not answer in time (timeout).'
          : `Network error: ${e.message}`;
      last = new ProviderError(msg, { retryable: true, attempts: attempt });
      if (attempt <= retries) {
        await sleep(600 * attempt);
        continue;
      }
      throw last;
    }
  }
  throw last || new ProviderError('Unknown provider error');
}

function joinText(parts) {
  return (parts || []).filter(Boolean).join('\n').trim();
}

/* ---------------- Google Gemini ---------------- */
async function callGemini(provider, messages, opts) {
  const model = opts.model || provider.default_model;
  const base = (provider.base_url || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
  const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(provider.api_key)}`;
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  const body = { contents, generationConfig: { temperature: 0.7, maxOutputTokens: 2048 } };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  const { data, attempts } = await postJson(url, { body });
  const text = joinText((data?.candidates?.[0]?.content?.parts || []).map((p) => p.text));
  if (!text) {
    const blocked = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason;
    throw new ProviderError(`Gemini returned an empty answer${blocked ? ` (${blocked})` : ''}.`, { attempts });
  }
  return {
    text,
    model,
    usage: {
      in: data?.usageMetadata?.promptTokenCount ?? estimateTokens(messages.map((m) => m.content).join(' ')),
      out: data?.usageMetadata?.candidatesTokenCount ?? estimateTokens(text),
    },
    attempts,
  };
}

/* ---------------- OpenAI ---------------- */
async function callOpenAI(provider, messages, opts) {
  const model = opts.model || provider.default_model;
  const base = (provider.base_url || 'https://api.openai.com/v1').replace(/\/$/, '');
  const url = `${base}/chat/completions`;
  const body = {
    model,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: 0.7,
    max_tokens: 2048,
  };
  const { data, attempts } = await postJson(url, {
    headers: { authorization: `Bearer ${provider.api_key}` },
    body,
  });
  const text = (data?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new ProviderError('OpenAI returned an empty answer.', { attempts });
  return {
    text,
    model,
    usage: {
      in: data?.usage?.prompt_tokens ?? estimateTokens(messages.map((m) => m.content).join(' ')),
      out: data?.usage?.completion_tokens ?? estimateTokens(text),
    },
    attempts,
  };
}

/* ---------------- Anthropic Claude ---------------- */
function toAnthropicMessages(messages) {
  const out = [];
  for (const m of messages) {
    if (m.role === 'system') continue;
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    const last = out[out.length - 1];
    if (last && last.role === role) last.content += `\n\n${m.content}`;
    else out.push({ role, content: m.content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length) out.push({ role: 'user', content: 'Hello' });
  return out;
}

async function callAnthropic(provider, messages, opts) {
  const model = opts.model || provider.default_model;
  const base = (provider.base_url || 'https://api.anthropic.com/v1').replace(/\/$/, '');
  const url = `${base}/messages`;
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const body = { model, max_tokens: 2048, temperature: 0.7, messages: toAnthropicMessages(messages) };
  if (system) body.system = system;
  const { data, attempts } = await postJson(url, {
    headers: { 'x-api-key': provider.api_key, 'anthropic-version': '2023-06-01' },
    body,
  });
  const text = joinText((data?.content || []).filter((c) => c.type === 'text').map((c) => c.text));
  if (!text) throw new ProviderError('Claude returned an empty answer.', { attempts });
  return {
    text,
    model,
    usage: {
      in: data?.usage?.input_tokens ?? estimateTokens(messages.map((m) => m.content).join(' ')),
      out: data?.usage?.output_tokens ?? estimateTokens(text),
    },
    attempts,
  };
}

/* ---------------- Demo (no key) ---------------- */
async function callDemo(provider, messages, opts) {
  const lang = opts.lang === 'en' ? 'en' : 'ar';
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const prompt = (lastUser?.content || '').trim();
  const turns = messages.filter((m) => m.role === 'user').length;
  await sleep(250);
  const text =
    lang === 'ar'
      ? [
          '**وضع تجريبي — مفيش موديل ذكاء اصطناعي شغال هنا.**',
          '',
          `وصلني سؤالك (${turns} رسالة في المحادثة دي):`,
          `> ${prompt.slice(0, 400)}${prompt.length > 400 ? '…' : ''}`,
          '',
          'ده رد محلي من التطبيق نفسه، عشان تقدر تجرب الواجهة والسجل وفريق الذكاء من غير أي مفتاح. الإجابة الحقيقية بتظهر لما تضيف مفتاح Gemini أو OpenAI أو Claude من صفحة الإعدادات.',
          '',
          'الخطوات: الإعدادات ← مفاتيح المزودين ← الصق المفتاح ← احفظ. وبعدها ارجع هنا وابعت نفس السؤال.',
        ].join('\n')
      : [
          '**Demo mode — no AI model is running here.**',
          '',
          `I received your question (${turns} message(s) in this conversation):`,
          `> ${prompt.slice(0, 400)}${prompt.length > 400 ? '…' : ''}`,
          '',
          'This reply is generated locally by the app so you can explore the UI, the history and AI TEAM without any key. Real answers appear once you add a Gemini, OpenAI or Claude key in Settings.',
          '',
          'Steps: Settings, Provider keys, paste the key, Save. Then come back and send the same question.',
        ].join('\n');
  return {
    text,
    model: 'demo-local',
    usage: { in: estimateTokens(prompt), out: estimateTokens(text) },
    attempts: 1,
    demo: true,
  };
}

const ADAPTERS = {
  gemini: callGemini,
  openai: callOpenAI,
  anthropic: callAnthropic,
  demo: callDemo,
};

export function adapterFor(provider) {
  const fn = ADAPTERS[provider?.kind];
  if (!fn) throw new ProviderError(`No adapter for provider type "${provider?.kind}".`, { kind: 'config' });
  return fn;
}

/** Call one provider with retries. Returns { text, model, usage, attempts, demo, latencyMs }. */
export async function callProvider(provider, messages, opts = {}) {
  if (!provider) throw new ProviderError('Unknown provider.', { kind: 'config' });
  if (provider.enabled !== 1) throw new ProviderError(`${provider.label} is disabled in the admin dashboard.`, { kind: 'config' });
  if (provider.requires_key === 1 && !provider.api_key) {
    throw new ProviderError(`${provider.label} is not connected: no API key saved.`, { kind: 'config' });
  }
  const started = Date.now();
  const out = await adapterFor(provider)(provider, messages, opts);
  return { ...out, latencyMs: Date.now() - started };
}
