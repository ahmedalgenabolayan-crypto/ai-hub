'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { tt } from '@/lib/toolStrings';
import { renderRich } from '@/lib/markdown';
import { fmtCost } from '@/lib/format';

export default function PromptTool({ lang, tool, fields, providers, submitLabel }) {
  const tr = tt(lang);
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const available = providers.filter((p) => p.connected);
  const disabled = available.length === 0;

  function set(name, v) {
    setValues((s) => ({ ...s, [name]: v }));
  }

  async function run(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/tools/text', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ tool, fields: values, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.message || tr('failed'));
      else setResult(data);
    } catch {
      setError(tr('failed'));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <form className="card" onSubmit={run}>
      <div className="grid cols-2">
        {fields.map((f) => (
          <div key={f.name} className="field" style={f.wide ? { gridColumn: '1 / -1' } : undefined}>
            <label className="label">{f.label}</label>
            {f.type === 'textarea' ? (
              <textarea
                className="textarea"
                value={values[f.name] || ''}
                onChange={(e) => set(f.name, e.target.value)}
                placeholder={f.placeholder || ''}
                rows={f.rows || 5}
                required={f.required}
              />
            ) : f.type === 'select' ? (
              <select className="select" value={values[f.name] || f.options[0]} onChange={(e) => set(f.name, e.target.value)}>
                {f.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                className="input"
                value={values[f.name] || ''}
                onChange={(e) => set(f.name, e.target.value)}
                placeholder={f.placeholder || ''}
                required={f.required}
              />
            )}
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 6 }}>
        <button className="btn primary" type="submit" disabled={busy || disabled}>
          <Icon name="spark" size={16} />
          {busy ? tr('running') : submitLabel || tr('run')}
        </button>
        {disabled && <span className="hint">{tr('noProviderFor')}</span>}
      </div>

      {error && <p className="error-text" style={{ marginTop: 12 }}>{error}</p>}

      {result && (
        <div style={{ marginTop: 18 }}>
          <div className="row" style={{ marginBottom: 8 }}>
            <strong>{tr('result')}</strong>
            <span className="badge mono">{result.model}</span>
            <span className="badge">{fmtCost(result.cost)}</span>
            <span className="spacer" />
            <button type="button" className="btn sm" onClick={copy}>
              {copied ? tr('copied') : tr('copy')}
            </button>
          </div>
          <div className="msg-body" style={{ maxWidth: 'none' }} dangerouslySetInnerHTML={{ __html: renderRich(result.text) }} />
        </div>
      )}
    </form>
  );
}
