import SettingsForm from '@/components/SettingsForm';
import { requireUser } from '@/lib/auth';
import { listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await requireUser();
  const lang = await getLang();
  const tr = t(lang);
  const providers = (await listProviders()).map((p) => {
    const pub = publicProvider(p);
    return { ...pub, keyTail: p.api_key ? p.api_key.slice(-4) : null };
  });

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('settingsTitle')}</h1>
        <p className="page-sub">{tr('settingsSub')}</p>
      </div>
      <SettingsForm lang={lang} providers={providers} canEdit={user.role === 'admin'} />
    </div>
  );
}
