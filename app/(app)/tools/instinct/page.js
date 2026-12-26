import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { getLang } from '@/lib/prefs';
import { Icon } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function InstinctPage() {
  await requireUser();
  const lang = await getLang();
  const ar = lang === 'ar';

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">Instinct</h1>
        <p className="page-sub">
          {ar ? 'مساعد بيدير التطبيق من بره، مش مزود موديلات جوه Sonvet.' : 'An assistant that runs this app from outside. Not a model provider inside Sonvet.'}
        </p>
      </div>

      <div className="card" style={{ maxWidth: 720 }}>
        <p className="tool-desc" style={{ lineHeight: 1.95 }}>
          {ar
            ? 'Instinct مساعد منفصل عن Sonvet: هو اللي بيجهّز التعديلات والنشر والمفاتيح لما تطلبها، والشغل بيحصل في تطبيقه هو، مش هنا. عشان كده مفيش في الصفحة دي مفتاح تحطه ولا محادثة تكتب فيها، ومفيش حالة "متصل/غير متصل" زي المزودين.'
            : 'Instinct is a separate assistant from Sonvet: it carries out the changes, deploys and key setup you ask for, and that work happens in its own app, not here. That is why this page has no key field and no chat box, and no connected/not-connected state like the providers.'}
        </p>
        <p className="tool-desc" style={{ lineHeight: 1.95 }}>
          {ar
            ? 'المحادثة جوه Sonvet بتحصل مع المزودين الأربعة بس. لو عايز تجرب من غير أي مفتاح، استخدم مزود الديمو.'
            : 'Chat inside Sonvet happens with the four providers only. To try it with no key at all, use the Demo provider.'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <Link className="btn ghost" href="/chat/demo">
            <Icon name="chat" /> {ar ? 'المحادثة بمزود الديمو' : 'Chat with the Demo provider'}
          </Link>
          <Link className="btn ghost" href="/tools">
            {ar ? 'رجوع للأدوات' : 'Back to tools'}
          </Link>
        </div>
      </div>
    </div>
  );
}
