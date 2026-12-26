import './globals.css';
import { getLang, getTheme } from '@/lib/prefs';
import { dirFor } from '@/lib/i18n';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { APP_NAME, APP_DESCRIPTION } from '@/lib/brand';

export const metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  manifest: '/manifest.webmanifest',
  applicationName: APP_NAME,
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: APP_NAME },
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
