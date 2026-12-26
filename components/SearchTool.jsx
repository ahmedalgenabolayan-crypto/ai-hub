'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { tt } from '@/lib/toolStrings';
import { renderRich } from '@/lib/markdown';
import { fmtCost } from '@/lib/format';

export default function SearchTool({ lang, providers, canSearch }) {
  const tr = tt(lang);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function run(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/tools/search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query, lang }),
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

  return (
    <form className="card" onSubmit={run}>
      <div className="field">
        <label className="label">{tr('searchQuery')}</label>
        <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} required />
      </div>
      <div className="row">
        <button className="btn primary" type="submit" disabled={busy || !canSearch}>
          <Icon name="globe" size={16} />
          {busy ? tr('running') : tr('run')}
        </button>
        {!canSearch && <span className="hint">{tr('searchNote')}</span>}
      </div>

      {error && <p className="error-text" style={{ marginTop: 12 }}>{error}</p>}

      {result && (
        <div style={{ marginTop: 18 }}>
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="badge mono">{result.model}</span>
            <span className="badge">{fmtCost(result.cost)}</span>
          </div>
          <div className="msg-body" style={{ maxWidth: 'none' }} dangerouslySetInnerHTML={{ __html: renderRich(result.text) }} />
          {result.sources?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <strong>{tr('sources')}</strong>
              <ul style={{ margin: '8px 0 0', paddingInlineStart: 18 }}>
                {result.sources.map((s, i) => (
                  <li key={i} style={{ fontSize: 13 }}>
                    <a href={s.uri} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>{s.title || s.uri}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
