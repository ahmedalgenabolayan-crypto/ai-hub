import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { listProviders, publicProvider } from '@/lib/db';
import { CAPABILITIES } from '@/lib/capabilities';
import { Icon } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function ToolsIndexPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const providers = (await listProviders()).map(publicProvider);
  const connectedKinds = new Set(providers.filter((p) => p.connected).map((p) => p.kind));

  const items = [
    { href: '/tools/images', icon: 'spark', title: tr('images'), desc: tr('imagesSub'), cap: 'image' },
    { href: '/tools/video', icon: 'bolt', title: tr('video'), desc: tr('videoSub'), cap: 'video' },
    { href: '/tools/speech', icon: 'globe', title: tr('speech'), desc: tr('speechSub'), cap: 'tts' },
    { href: '/tools/documents', icon: 'history', title: tr('documents'), desc: tr('documentsSub'), cap: 'documents' },
    { href: '/tools/writing', icon: 'chat', title: tr('writing'), desc: tr('writingSub'), cap: 'writing' },
    { href: '/tools/code', icon: 'chart', title: tr('code'), desc: tr('codeSub'), cap: 'code' },
    { href: '/tools/plan', icon: 'team', title: tr('plan'), desc: tr('planSub'), cap: 'plan' },
    { href: '/tools/search', icon: 'globe', title: tr('search'), desc: tr('searchSub'), cap: 'search' },
    { href: '/tools/capafy', icon: 'lock', title: tr('capafy'), desc: tr('capafySub'), cap: 'capafy' },
    {
      href: 'https://labs.google/flow',
      external: true,
      icon: 'bolt',
      title: tr('flow'),
      desc: tr('flowSub'),
    },
  ];

  const ready = (cap) => CAPABILITIES[cap].kinds.some((k) => connectedKinds.has(k));
  const stateOf = (cap) => (ready(cap) ? 'ready' : CAPABILITIES[cap].kinds.length === 0 ? 'unavailable' : 'needsKey');

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('tools')}</h1>
        <p className="page-sub">{tr('toolsSub')}</p>
      </div>
      <div className="grid cols-3">
        {items.map((item) =>
          item.external ? (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noreferrer noopener"
              className="card tool-card"
            >
              <span className="tool-icon"><Icon name={item.icon} /></span>
              <span className="tool-title">{item.title}</span>
              <span className="tool-desc">{item.desc}</span>
              <span className="badge" style={{ alignSelf: 'flex-start' }}>{tr('browserTool')}</span>
            </a>
          ) : (
            <Link key={item.href} href={item.href} className="card tool-card">
              <span className="tool-icon"><Icon name={item.icon} /></span>
              <span className="tool-title">{item.title}</span>
              <span className="tool-desc">{item.desc}</span>
              <span className={`badge ${stateOf(item.cap) === 'ready' ? 'ok' : 'warn'}`} style={{ alignSelf: 'flex-start' }}>
                {stateOf(item.cap) === 'ready' ? 'ready' : tr(stateOf(item.cap))}
              </span>
            </Link>
          )
        )}
      </div>

      <div className="grid cols-3" style={{ marginTop: 18 }}>
        <Link href="/tools/instinct" className="card tool-card">
          <span className="tool-icon"><Icon name="spark" /></span>
          <span className="tool-title">Instinct</span>
          <span className="tool-desc">
            {lang === 'ar'
              ? 'مساعد بيدير التطبيق من بره: التعديلات والنشر والمفاتيح. مش مزود موديلات، فمفيش مفتاح ولا محادثة هنا.'
              : 'An assistant that runs this app from outside: changes, deploys and keys. Not a model provider, so there is no key and no chat here.'}
          </span>
          <span className="badge warn" style={{ alignSelf: 'flex-start' }}>
            {lang === 'ar' ? 'مش مزود موديلات' : 'not a model provider'}
          </span>
        </Link>
      </div>
    </div>
  );
}
