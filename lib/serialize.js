export function toMessage(row) {
  return {
    id: row.id,
    role: row.role,
    content: row.content || '',
    providerKey: row.provider_key || null,
    model: row.model || null,
    tokensIn: row.tokens_in || 0,
    tokensOut: row.tokens_out || 0,
    cost: row.cost || 0,
    latencyMs: row.latency_ms || 0,
    error: row.error || null,
    createdAt: row.created_at,
  };
}

export function toConversation(row) {
  return {
    id: row.id,
    title: row.title,
    providerKey: row.provider_key,
    model: row.model,
    kind: row.kind,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messageCount: row.message_count ?? undefined,
    cost: row.cost ?? undefined,
  };
}

export function systemPrompt(lang) {
  return lang === 'ar'
    ? 'أنت مساعد ذكي ومفيد. رد بالعربي (بلهجة مصرية بسيطة لو المستخدم بيكتب بالعربي)، وكن دقيق ومختصر. لو مش متأكد من حاجة قول إنك مش متأكد.'
    : 'You are a helpful, accurate assistant. Be concise and concrete. If you are not sure about something, say so instead of guessing.';
}
