import { redirect } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
import { currentUser } from '@/lib/auth';
import { getLang } from '@/lib/prefs';

export const dynamic = 'force-dynamic';

export default async function SignupPage() {
  const user = await currentUser();
  if (user) redirect('/');
  const lang = await getLang();
  return <AuthForm mode="signup" lang={lang} />;
}
