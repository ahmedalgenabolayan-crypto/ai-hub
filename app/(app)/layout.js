import AppShell from '@/components/AppShell';
import { requireUser } from '@/lib/auth';
import { getLang, getTheme } from '@/lib/prefs';
import { listProviders, publicProvider } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }) {
  const user = await requireUser();
  const lang = await getLang();
  const theme = await getTheme();
  const providers = (await listProviders()).map(publicProvider);
  return (
    <AppShell user={user} lang={lang} theme={theme} providers={providers}>
      {children}
    </AppShell>
  );
}
