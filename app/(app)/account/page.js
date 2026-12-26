import PasswordForm from '@/components/PasswordForm';
import { requireUser } from '@/lib/auth';
import { getLang, getTheme } from '@/lib/prefs';
import { t } from '@/lib/i18n';
import { fmtDay } from '@/lib/format';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await requireUser();
  const lang = await getLang();
  const theme = await getTheme();
  const tr = t(lang);
  const stats = await db.prepare(
      `SELECT (SELECT COUNT(*) FROM conversations WHERE user_id = @u) AS conversations,
              (SELECT COUNT(*) FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = @u) AS messages`
    )
    .get({ u: user.id });

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('accountTitle')}</h1>
        <p className="page-sub">{tr('toolAccountDesc')}</p>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <div className="card-head">
            <div className="avatar" style={{ width: 44, height: 44, fontSize: 17 }}>
              {(user.name || user.email).slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="card-title">{user.name}</div>
              <div className="card-sub">{user.email}</div>
            </div>
          </div>
          <dl className="kv">
            <dt>{tr('role')}</dt>
            <dd>{user.role === 'admin' ? tr('admin') : tr('account')}</dd>
            <dt>{tr('memberSince')}</dt>
            <dd>{fmtDay(user.createdAt, lang)}</dd>
            <dt>{tr('statsConversations')}</dt>
            <dd>{stats.conversations}</dd>
            <dt>{tr('statsMessages')}</dt>
            <dd>{stats.messages}</dd>
            <dt>{tr('language')}</dt>
            <dd>{lang === 'ar' ? 'العربية' : 'English'}</dd>
            <dt>{tr('theme')}</dt>
            <dd>{theme === 'dark' ? tr('dark') : tr('light')}</dd>
          </dl>
        </div>

        <PasswordForm lang={lang} />
      </div>
    </div>
  );
}
