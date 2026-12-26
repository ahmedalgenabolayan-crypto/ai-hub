'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { tt } from '@/lib/toolStrings';
import { renderRich } from '@/lib/markdown';
import { fmtCost } from '@/lib/format';

export default function DocumentTool({ lang, providers }) {
  const tr = tt(lang);
  const [file, setFile] = useState(null);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const disabled = providers.filter((p) => p.connected).length === 0;

  async function run(withQuestion) {
    if (!file) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('question', withQuestion ? question : '');
      form.append('lang', lang);
      const res = await fetch('/api/tools/documents', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const map = { unsupported_file: 'Unsupported file type', no_text: 'No readable text in this file', too_large: 'File too large' };
        setError(map[data.error] || data.message || tr('failed'));
      } else setResult(data);
    } catch {
      setError(tr('failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="field">
        <label className="label">{tr('uploadFile')} (PDF, TXT, MD)</label>
        <input className="input" type="file" accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </div>
      <div className="field">
        <label className="label">{tr('question')}</label>
        <input className="input" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={tr('question')} />
      </div>
      <div className="row wrap">
        <button className="btn primary" type="button" onClick={() => run(false)} disabled={busy || !file || disabled}>
          <Icon name="spark" size={16} />
          {busy ? tr('running') : tr('summarise')}
        </button>
        <button className="btn" type="button" onClick={() => run(true)} disabled={busy || !file || !question.trim() || disabled}>
          {tr('ask')}
        </button>
        {disabled && <span className="hint">{tr('noProviderFor')}</span>}
        <span className="spacer" />
        <span className="hint">{tr('docNote')}</span>
      </div>

      {error && <p className="error-text" style={{ marginTop: 12 }}>{error}</p>}

      {result && (
        <div style={{ marginTop: 18 }}>
          <div className="row wrap" style={{ marginBottom: 10 }}>
            <span className="badge mono">{result.model}</span>
            <span className="badge">{fmtCost(result.cost)}</span>
            <span className="badge">{result.chars} {tr('chars')}</span>
            {result.pages ? <span className="badge">{result.pages} {tr('pages')}</span> : null}
          </div>
          {result.truncated && <div className="alert warn" style={{ marginBottom: 12 }}>{tr('truncated')}</div>}
          <div className="msg-body" style={{ maxWidth: 'none' }} dangerouslySetInnerHTML={{ __html: renderRich(result.answer) }} />
          <details style={{ marginTop: 14 }}>
            <summary className="hint" style={{ cursor: 'pointer' }}>{tr('preview')}</summary>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12.5, marginTop: 8, maxHeight: 260, overflow: 'auto' }}>{result.preview}</pre>
          </details>
        </div>
      )}
    </div>
  );
}
