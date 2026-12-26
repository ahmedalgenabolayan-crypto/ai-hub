import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { getLang } from '@/lib/prefs';
import { t } from '@/lib/i18n';
import { db, listProviders, publicProvider } from '@/lib/db';
import { Icon } from '@/components/Icons';
import { fmtCost, fmtNum } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await requireUser();
  const lang = await getLang();
  const tr = t(lang);
  const providers = (await listProviders()).map(publicProvider);
  const connected = providers.filter((p) => p.connected);

  const stats = await db.prepare(
      `SELECT
        (SELECT COUNT(*) FROM conversations WHERE user_id = @u) AS conversations,
        (SELECT COUNT(*) FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = @u) AS messages,
        (SELECT COALESCE(SUM(m.cost), 0) FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = @u) AS cost`
    )
    .get({ u: user.id });

  const chatHref = `/chat/${(connected[0] || providers[0] || { key: 'demo' }).key}`;

  const tools = [
    { href: chatHref, icon: 'chat', title: tr('toolChatTitle'), desc: tr('toolChatDesc') },
    { href: '/tools', icon: 'spark', title: tr('toolsHubTitle'), desc: tr('toolsHubDesc') },
    { href: '/team', icon: 'team', title: tr('toolTeamTitle'), desc: tr('toolTeamDesc') },
    { href: '/history', icon: 'history', title: tr('toolHistoryTitle'), desc: tr('toolHistoryDesc') },
    { href: '/settings', icon: 'key', title: tr('toolSettingsTitle'), desc: tr('toolSettingsDesc') },
    ...(user.role === 'admin'
      ? [{ href: '/admin', icon: 'admin', title: tr('toolAdminTitle'), desc: tr('toolAdminDesc') }]
      : []),
    { href: '/account', icon: 'account', title: tr('toolAccountTitle'), desc: tr('toolAccountDesc') },
  ];

  return (
    <div className="content">
      <section className="hero">
        <div className="row wrap" style={{ marginBottom: 10 }}>
          <span className="badge ok">
            <Icon name="bolt" size={13} /> {tr('appName')}
          </span>
          <span className="badge">{user.role === 'admin' ? tr('admin') : tr('account')}</span>
        </div>
        <h1>{tr('welcome', { name: user.name })}</h1>
        <p>{tr('heroSub')}</p>
      </section>

      <div className="grid cols-3" style={{ marginBottom: 22 }}>
        <div className="card flat stat">
          <span className="stat-value">{fmtNum(stats.conversations)}</span>
          <span className="stat-label">{tr('statsConversations')}</span>
        </div>
        <div className="card flat stat">
          <span className="stat-value">{fmtNum(stats.messages)}</span>
          <span className="stat-label">{tr('statsMessages')}</span>
        </div>
        <div className="card flat stat">
          <span className="stat-value">{fmtCost(stats.cost)}</span>
          <span className="stat-label">{tr('statsCost')}</span>
        </div>
      </div>

      {connected.length === 0 && (
        <div className="alert warn" style={{ marginBottom: 22 }}>
          {tr('noProviders')}{' '}
          <Link href="/settings" style={{ fontWeight: 800, textDecoration: 'underline' }}>
            {tr('settings')}
          </Link>
        </div>
      )}

      <h2 className="section-title" style={{ marginBottom: 12 }}>{tr('tools')}</h2>
      <div className="grid cols-3">
        {tools.map((tool) => (
          <Link key={tool.href} href={tool.href} className="card tool-card">
            <span className="tool-icon"><Icon name={tool.icon} /></span>
            <span className="tool-title">{tool.title}</span>
            <span className="tool-desc">{tool.desc}</span>
            <span className="badge" style={{ alignSelf: 'flex-start' }}>{tr('open')} ←</span>
          </Link>
        ))}
      </div>

      <h2 className="section-title" style={{ margin: '26px 0 12px' }}>{tr('providerStatus')}</h2>
      <div className="grid cols-2">
        {providers.map((p) => (
          <div key={p.key} className="card flat" style={{ padding: 16 }}>
            <div className="row">
              <span className="tool-icon" style={{ width: 32, height: 32 }}><Icon name="bolt" size={16} /></span>
              <div>
                <div style={{ fontWeight: 700 }}>{p.label}</div>
                <div className="hint mono">{p.model}</div>
              </div>
              <span className="spacer" />
              <span className={`badge ${p.connected ? 'ok' : p.kind === 'demo' ? 'demo' : 'off'}`}>
                {p.connected ? tr('connected') : p.enabled ? tr('notConnected') : tr('disabled')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
