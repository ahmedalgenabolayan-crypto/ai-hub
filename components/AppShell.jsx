'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from './Icons';
import { t } from '@/lib/i18n';
import { APP_INITIALS } from '@/lib/brand';

function setPref(name, value) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export default function AppShell({ user, lang, theme, providers = [], children }) {
  const tr = t(lang);
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const chatHref = `/chat/${(providers.find((p) => p.connected) || providers[0] || { key: 'demo' }).key}`;

  const nav = [
    { href: '/', label: tr('home'), icon: 'home' },
    { href: chatHref, label: tr('chat'), icon: 'chat', match: '/chat' },
    { href: '/tools', label: tr('tools'), icon: 'spark', match: '/tools' },
    { href: '/team', label: tr('team'), icon: 'team' },
    { href: '/history', label: tr('history'), icon: 'history' },
    { href: '/account', label: tr('account'), icon: 'account' },
    { href: '/settings', label: tr('settings'), icon: 'settings' },
  ];
  if (user.role === 'admin') nav.push({ href: '/admin', label: tr('admin'), icon: 'admin' });

  const isActive = (item) => {
    const target = item.match || item.href;
    if (target === '/') return pathname === '/';
    return pathname === target || pathname.startsWith(target + '/');
  };

  const titleMap = [
    ['/chat', tr('chat')],
    ['/tools', tr('tools')],
    ['/team', tr('team')],
    ['/history', tr('history')],
    ['/account', tr('account')],
    ['/settings', tr('settings')],
    ['/admin', tr('admin')],
  ];
  const title = (titleMap.find(([p]) => pathname.startsWith(p)) || [null, tr('home')])[1];

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="app">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link href="/" className="brand">
          <span className="brand-mark">{APP_INITIALS}</span>
          <span>
            <span className="brand-name">{tr('appName')}</span>
            <span className="brand-sub" style={{ display: 'block' }}>{tr('tagline')}</span>
          </span>
        </Link>

        <nav className="nav">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className={`nav-item ${isActive(item) ? 'active' : ''}`}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="nav">
          <div className="nav-label">{tr('providerStatus')}</div>
          {providers.map((p) => (
            <Link key={p.key} href={`/chat/${p.key}`} className="nav-item">
              <Icon name="bolt" size={15} />
              <span style={{ fontSize: 13 }}>{p.label}</span>
              <span className={`nav-dot ${p.connected ? 'on' : 'off'}`} />
            </Link>
          ))}
          <Link href="/tools/instinct" className="nav-item">
            <Icon name="spark" size={15} />
            <span style={{ fontSize: 13 }}>Instinct</span>
          </Link>
        </div>

        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</div>
            <div className="user-meta">
              <div className="user-name">{user.name}</div>
              <div className="user-mail">{user.email}</div>
            </div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button
              className="icon-btn"
              title={tr('theme')}
              onClick={() => {
                setPref('theme', theme === 'dark' ? 'light' : 'dark');
                router.refresh();
              }}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <button
              className="icon-btn"
              title={tr('language')}
              style={{ width: 'auto', padding: '0 12px', fontWeight: 800, fontSize: 12.5 }}
              onClick={() => {
                setPref('lang', lang === 'ar' ? 'en' : 'ar');
                router.refresh();
              }}
            >
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>
            <button className="icon-btn" title={tr('signOut')} onClick={signOut} style={{ marginInlineStart: 'auto' }}>
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="menu">
            <Icon name="menu" />
          </button>
          <span className="topbar-title">{title}</span>
          <span className="topbar-spacer" />
          <Link href={chatHref} className="btn sm primary">
            <Icon name="plus" size={15} />
            {tr('newChat')}
          </Link>
        </header>
        {children}
      </div>
    </div>
  );
}
