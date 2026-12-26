// Prompt templates for the text tools. Each returns {system, user}.
const SYS_AR = 'أنت مساعد محترف بيكتب بالعربي الواضح. التزم بالطلب بالظبط، ومتضيفش كلام ماله لازمة.';
const SYS_EN = 'You are a professional assistant. Follow the request exactly and keep the output tight.';

export const TEXT_TOOLS = {
  article: {
    ar: (v) =>
      `اكتب مقال عن: ${v.topic}\nالجمهور: ${v.audience || 'عام'}\nالطول التقريبي: ${v.length || '600'} كلمة\nاللهجة: ${v.tone || 'فصحى بسيطة'}\nابدأ بعنوان جذاب، وبعدين مقدمة قصيرة، وبعدين عناوين فرعية.`,
    en: (v) =>
      `Write an article about: ${v.topic}\nAudience: ${v.audience || 'general'}\nTarget length: ${v.length || '600'} words\nTone: ${v.tone || 'plain'}\nStart with a strong headline, then a short intro, then subheadings.`,
  },
  ad: {
    ar: (v) =>
      `اكتب نصوص إعلانية لمنتج/خدمة: ${v.topic}\nالمنصة: ${v.platform || 'انستجرام'}\nالجمهور: ${v.audience || 'عام'}\nاعمل 3 نسخ مختلفة: قصيرة جداً، متوسطة، وطويلة. وضيف 5 عناوين جذابة و3 دعوات للتنفيذ.`,
    en: (v) =>
      `Write ad copy for: ${v.topic}\nPlatform: ${v.platform || 'Instagram'}\nAudience: ${v.audience || 'general'}\nGive 3 versions: very short, medium, long. Add 5 headlines and 3 calls to action.`,
  },
  summarise: {
    ar: (v) => `لخص النص التالي في ${v.length || '7'} نقاط واضحة، وحط في الآخر أهم استنتاج:\n\n${v.text || ''}`,
    en: (v) => `Summarise the following text in ${v.length || '7'} clear points, then one key takeaway:\n\n${v.text || ''}`,
  },
  code: {
    ar: (v) =>
      `اكتب كود ${v.language || ''} يحل المشكلة دي:\n${v.task}\n\nالمطلوب: كود كامل قابل للتشغيل، تعليقات مختصرة، وشرح قصير بعده. لو فيه أخطاء محتملة قولها.`,
    en: (v) =>
      `Write ${v.language || ''} code for this task:\n${v.task}\n\nRequirements: complete runnable code, brief comments, then a short explanation. Call out likely pitfalls.`,
  },
  plan: {
    ar: (v) =>
      `اعمل دراسة جدوى وخطة تنفيذ مختصرة لفكرة: ${v.topic}\nالميزانية المتاحة: ${v.budget || 'غير محددة'}\nالسوق: ${v.market || 'مصر'}\n\nقسّمها: الفكرة في سطرين، حجم السوق، المنافسون، التكلفة التقديرية، المخاطر، وخطوات التنفيذ أول 90 يوم. كن واقعي ومتقولش أرقام من عندك من غير ما توضح إنها تقديرات.`,
    en: (v) =>
      `Produce a short feasibility study and execution plan for: ${v.topic}\nBudget: ${v.budget || 'not specified'}\nMarket: ${v.market || 'Egypt'}\n\nSections: the idea in two lines, market size, competitors, estimated cost, risks, and first-90-days steps. Be realistic and label any number you give as an estimate.`,
  },
};

export function systemFor(lang) {
  return lang === 'ar' ? SYS_AR : SYS_EN;
}
