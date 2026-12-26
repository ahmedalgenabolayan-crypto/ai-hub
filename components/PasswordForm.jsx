'use client';

import { useState } from 'react';
import { t } from '@/lib/i18n';

export default function PasswordForm({ lang }) {
  const tr = t(lang);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ current, next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg({ type: 'error', text: tr(data.error || 'errGeneric') });
      else {
        setMsg({ type: 'ok', text: tr('passwordUpdated') });
        setCurrent('');
        setNext('');
      }
    } catch {
      setMsg({ type: 'error', text: tr('netError') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <div className="card-head">
        <span className="tool-icon"><IconWrap /></span>
        <div className="card-title">{tr('changePassword')}</div>
      </div>
      <div className="field">
        <label className="label">{tr('currentPassword')}</label>
        <input className="input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      </div>
      <div className="field">
        <label className="label">{tr('newPassword')}</label>
        <input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} required />
      </div>
      {msg.text && <p className={msg.type === 'ok' ? 'ok-text' : 'error-text'} style={{ marginBottom: 10 }}>{msg.text}</p>}
      <button className="btn primary" type="submit" disabled={busy}>{busy ? tr('working') : tr('updatePassword')}</button>
    </form>
  );
}

function IconWrap() {
  return <span aria-hidden="true">🔒</span>;
}
