// What each tool needs, stated honestly. No tool claims a capability a provider
// in this build cannot actually perform.
export const CAPABILITIES = {
  chat: { kinds: ['gemini', 'openai', 'anthropic', 'meta'], demo: true },
  image: {
    kinds: ['gemini', 'openai'],
    note: 'needs a Gemini or OpenAI key with image model access',
    noteAr: 'مفتاح Gemini أو OpenAI عنده صلاحية توليد الصور',
  },
  video: {
    kinds: [],
    note: 'needs a paid video model (Gemini Veo or OpenAI Sora); no free tier exists',
    noteAr: 'موديل فيديو مدفوع (Veo من Gemini أو Sora من OpenAI)، ومفيش نسخة مجانية',
  },
  tts: { kinds: ['openai'], note: 'needs an OpenAI key (speech endpoint)', noteAr: 'مفتاح OpenAI (خدمة تحويل النص لصوت)' },
  stt: { kinds: ['openai', 'gemini'], note: 'needs an OpenAI or Gemini key', noteAr: 'مفتاح OpenAI أو Gemini' },
  documents: {
    kinds: ['gemini', 'openai', 'anthropic', 'demo', 'meta'],
    note: 'text extraction runs on the server; the summary uses a chat model',
    noteAr: 'استخراج النص بيحصل على السيرفر، والتلخيص على أي موديل محادثة',
  },
  writing: { kinds: ['gemini', 'openai', 'anthropic', 'demo', 'meta'], note: 'runs on any connected chat model', noteAr: 'بيشتغل على أي موديل محادثة متصل' },
  code: { kinds: ['gemini', 'openai', 'anthropic', 'demo', 'meta'], note: 'runs on any connected chat model', noteAr: 'بيشتغل على أي موديل محادثة متصل' },
  plan: { kinds: ['gemini', 'openai', 'anthropic', 'demo', 'meta'], note: 'runs on any connected chat model', noteAr: 'بيشتغل على أي موديل محادثة متصل' },
  capafy: {
    kinds: ['capafy'],
    note: 'a paid marketplace: you buy the skill on Capafy, then connect your Capafy access token',
    noteAr: 'سوق مدفوع: بتشتري المهارة من Capafy، وبعدين توصل توكن Capafy بتاعك',
  },
  search: {
    kinds: ['gemini'],
    note: 'needs a Gemini key; search grounding is a Gemini feature',
    noteAr: 'مفتاح Gemini، لأن البحث الموثق ميزة فيه',
  },
};

export const IMAGE_MODELS = {
  gemini: 'gemini-2.5-flash-image',
  openai: 'gpt-image-1',
};

export const TTS_VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

export function providersFor(capability, providers) {
  const cap = CAPABILITIES[capability];
  if (!cap) return [];
  return providers.filter((p) => p.connected && cap.kinds.includes(p.kind));
}
