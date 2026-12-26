// USD per 1,000,000 tokens. ESTIMATES for the cost column in the UI.
// Checked against the providers' own pricing pages on 2026-12-27:
//   ai.google.dev/gemini-api/docs/pricing
//   developers.openai.com/api/docs/pricing   (standard tier, short context)
//   platform.claude.com/docs/en/about-claude/pricing
// Prices change. Verify and edit this table if the numbers look off.
export const PRICING = {
  // Google Gemini (Gemini 3.8 Flash had a promo rate of $0.75 / $3.75 until 2026-12-31)
  'gemini-3.8-flash': { in: 1.5, out: 7.5 },
  'gemini-3.6-flash': { in: 1.5, out: 7.5 },
  'gemini-3.5-flash-lite': { in: 0.1, out: 0.4 },
  'gemini-3.1-flash-lite': { in: 0.1, out: 0.4 },
  'gemini-2.5-flash': { in: 0.3, out: 2.5 },
  'gemini-2.5-flash-lite': { in: 0.1, out: 0.4 },
  'gemini-2.5-pro': { in: 1.25, out: 10.0 },

  // OpenAI
  'gpt-6-luna': { in: 0.1, out: 0.5 },
  'gpt-6.1-terra': { in: 1.0, out: 5.0 },
  'gpt-6.2-sol': { in: 2.0, out: 10.0 },
  'gpt-6.3-astra': { in: 8.0, out: 40.0 },
  'gpt-4.1-mini': { in: 0.4, out: 1.6 },
  'gpt-4o-mini': { in: 0.15, out: 0.6 },

  // Anthropic Claude
  'claude-haiku-5-5': { in: 0.1, out: 0.5 },
  'claude-sonnet-5-6': { in: 2.0, out: 10.0 },
  'claude-opus-5-6': { in: 4.0, out: 20.0 },
  'claude-sonnet-4-5': { in: 3.0, out: 15.0 },
  'claude-3-5-haiku-latest': { in: 0.8, out: 4.0 },

  // Meta Muse (dev.meta.ai/products/meta-model-api, checked 2026-12-27)
  'muse-wonder-1.0': { in: 4.0, out: 20.0 },
  'muse-spark-1.3': { in: 1.25, out: 4.25 },
  'muse-spark-1.2': { in: 1.25, out: 4.25 },
  'muse-spark-1.1': { in: 1.25, out: 4.25 },
  'muse-ember-1.1': { in: 0.07, out: 0.35 },
  'muse-ember-1.0': { in: 0.1, out: 0.5 },

  'demo-local': { in: 0, out: 0 },
};

export const FALLBACK_PRICE = { in: 0, out: 0 };

export function priceFor(model) {
  if (!model) return FALLBACK_PRICE;
  const key = Object.keys(PRICING).find((m) => model === m || model.startsWith(m));
  return key ? PRICING[key] : FALLBACK_PRICE;
}

/** Rough token estimate when the provider does not report usage (~4 chars per token). */
export function estimateTokens(text) {
  return Math.max(1, Math.ceil((text || '').length / 4));
}

export function estimateCost(model, tokensIn, tokensOut) {
  const p = priceFor(model);
  const cost = (tokensIn / 1e6) * p.in + (tokensOut / 1e6) * p.out;
  return Math.round(cost * 1e6) / 1e6;
}
