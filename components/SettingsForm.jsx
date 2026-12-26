'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from './Icons';
import { t } from '@/lib/i18n';

function KeyRow({ tr, lang, provider, canEdit }) {
  const router = useRouter();
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(provider.model);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function save(removeKey = false) {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/settings/keys', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ providerKey: provider.key, apiKey: removeKey ? '' : apiKey, model, removeKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(tr(data.error || 'errGeneric'));
      else {
        setMsg(tr('saved'));
        setApiKey('');
        router.refresh();
      }
    } catch {
      setMsg(tr('netError'));
    } finally {
      setBusy(false);
    }
  }

  const hintKey = provider.kind === 'gemini' ? 'keyHintGemini' : provider.kind === 'openai' ? 'keyHintOpenai' : 'keyHintAnthropic';
  const isDemo = provider.kind === 'demo';

  return (
    <div className="card flat" style={{ marginBottom: 14 }}>
      <div className="row wrap" style={{ marginBottom: 12 }}>
        <span className="tool-icon"><Icon name="key" size={16} /></span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700 }}>{provider.label}</div>
          <div className="hint mono">{provider.kind}</div>
        </div>
        <span className="spacer" />
        <span className={`badge ${provider.connected ? 'ok' : provider.enabled ? 'warn' : 'off'}`}>
          {provider.connected ? tr('connected') : provider.enabled ? tr('notConnected') : tr('disabled')}
        </span>
        {provider.hasKey && <span className="badge mono">••••••••{provider.keyTail}</span>}
      </div>

      {isDemo ? (
        <p className="hint">{tr('demoBanner')}</p>
      ) : (
        <>
          <div className="grid cols-2">
            <div className="field">
              <label className="label">{tr('keysTitle')}</label>
              <input
                className="input"
                type="password"
                autoComplete="off"
                placeholder={provider.hasKey ? tr('keyPlaceholderSaved') : tr('keyPlaceholderEmpty')}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={!canEdit}
              />
              <span className="hint">{tr(hintKey)}</span>
            </div>
            <div className="field">
              <label className="label">{tr('modelLabel')}</label>
              <input className="input mono" value={model} onChange={(e) => setModel(e.target.value)} disabled={!canEdit} />
            </div>
          </div>
          <div className="row wrap">
            <button className="btn primary sm" onClick={() => save(false)} disabled={!canEdit || busy || (!apiKey.trim() && model === provider.model)}>
              {busy ? tr('working') : tr('save')}
            </button>
            {provider.hasKey && canEdit && (
              <button className="btn danger sm" onClick={() => save(true)} disabled={busy}>
                {tr('removeKey')}
              </button>
            )}
            {msg && <span className={msg === tr('saved') ? 'ok-text' : 'error-text'}>{msg}</span>}
            {!canEdit && <span className="hint">{tr('adminOnlyKeys')}</span>}
          </div>
        </>
      )}
    </div>
  );
}

export default function SettingsForm({ lang, providers, canEdit }) {
  const tr = t(lang);
  return (
    <div>
      <div className="alert" style={{ marginBottom: 16 }}>
        {tr('settingsSub')}
      </div>
      {providers.map((p) => (
        <KeyRow key={p.key} tr={tr} lang={lang} provider={p} canEdit={canEdit} />
      ))}
    </div>
  );
}
