import './globals.css';
import { getLang, getTheme } from '@/lib/prefs';
import { dirFor } from '@/lib/i18n';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';

export const metadata = {
  title: 'AI HUB',
  description: 'Multi-model AI chat: Gemini, OpenAI and Claude in one place.',
  manifest: '/manifest.webmanifest',
  applicationName: 'AI HUB',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'AI HUB' },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#080b12',
};

export default async function RootLayout({ children }) {
  const lang = await getLang();
  const theme = await getTheme();
  return (
    <html lang={lang} dir={dirFor(lang)} data-theme={theme} suppressHydrationWarning>
      <body>
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
