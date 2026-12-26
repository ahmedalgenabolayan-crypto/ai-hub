'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { t } from '@/lib/i18n';

export default function AuthForm({ mode, lang }) {
  const tr = t(lang);
  const router = useRouter();
  const isSignup = mode === 'signup';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(tr(data.error || 'errGeneric'));
        setBusy(false);
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setErr(tr('netError'));
      setBusy(false);
    }
  }

  return (
    <div className="card auth-card">
      <div className="auth-brand">
        <span className="brand-mark">AI</span>
        <div>
          <div className="brand-name">{tr('appName')}</div>
          <div className="brand-sub">{tr('tagline')}</div>
        </div>
      </div>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>{isSignup ? tr('signupTitle') : tr('loginTitle')}</h1>
      <p className="page-sub" style={{ marginBottom: 18 }}>{isSignup ? tr('signupSub') : tr('loginSub')}</p>

      <form onSubmit={submit}>
        {isSignup && (
          <div className="field">
            <label className="label" htmlFor="name">{tr('name')}</label>
            <input id="name" className="input" value={form.name} onChange={set('name')} autoComplete="name" required />
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="email">{tr('email')}</label>
          <input id="email" type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">{tr('password')}</label>
          <input
            id="password"
            type="password"
            className="input"
            value={form.password}
            onChange={set('password')}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={8}
            required
          />
          {isSignup && <span className="hint">{tr('errShort')}</span>}
        </div>

        {err && <p className="error-text" style={{ marginBottom: 12 }}>{err}</p>}

        <button className="btn primary block" type="submit" disabled={busy}>
          {busy ? tr('working') : isSignup ? tr('signUp') : tr('signIn')}
        </button>
      </form>

      <div className="auth-foot">
        {isSignup ? (
          <>
            {tr('haveAccount')} <Link href="/login">{tr('signIn')}</Link>
          </>
        ) : (
          <>
            {tr('noAccount')} <Link href="/signup">{tr('signUp')}</Link>
          </>
        )}
      </div>
    </div>
  );
}
