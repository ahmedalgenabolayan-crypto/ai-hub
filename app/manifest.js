export default function manifest() {
  return {
    name: 'AI HUB — محادثة متعددة الموديلات',
    short_name: 'AI HUB',
    description: 'جيميني وأوبن إيه آي وكلود في مكان واحد: محادثة، مقارنة إجابات، وسجل محفوظ.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui', 'browser'],
    orientation: 'portrait',
    background_color: '#080b12',
    theme_color: '#080b12',
    lang: 'ar',
    dir: 'rtl',
    categories: ['productivity', 'utilities'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'محادثة جديدة', short_name: 'محادثة', url: '/chat/demo' },
      { name: 'فريق الذكاء', short_name: 'فريق', url: '/team' },
      { name: 'السجل', short_name: 'السجل', url: '/history' },
    ],
  };
}
