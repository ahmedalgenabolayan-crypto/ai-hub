'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { tt } from '@/lib/toolStrings';
import { fmtCost } from '@/lib/format';

const SIZES = ['1024x1024', '1536x1024', '1024x1536'];

export default function ImageTool({ lang, providers }) {
  const tr = tt(lang);
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState(SIZES[0]);
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState([]);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');

  const disabled = providers.filter((p) => p.connected).length === 0;

  async function run(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setImages([]);
    try {
      const res = await fetch('/api/tools/image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt, size, count, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.message || tr('failed'));
      else {
        setImages(data.images || []);
        setMeta(data);
      }
    } catch {
      setError(tr('failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={run}>
      <div className="field">
        <label className="label">{tr('prompt')}</label>
        <textarea className="textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} required />
      </div>
      <div className="grid cols-2">
        <div className="field">
          <label className="label">{tr('size')}</label>
          <select className="select" value={size} onChange={(e) => setSize(e.target.value)}>
            {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label">{tr('count')}</label>
          <select className="select" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <div className="row">
        <button className="btn primary" type="submit" disabled={busy || disabled}>
          <Icon name="spark" size={16} />
          {busy ? tr('generating') : tr('generate')}
        </button>
        {disabled && <span className="hint">{tr('noProviderFor')}</span>}
        <span className="spacer" />
        <span className="hint">{tr('imageNote')}</span>
      </div>

      {error && <p className="error-text" style={{ marginTop: 12 }}>{error}</p>}

      {images.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="badge mono">{meta?.model}</span>
            <span className="badge">{fmtCost(meta?.cost)}</span>
            <span className="badge">{meta?.providerLabel}</span>
          </div>
          <div className="grid cols-2">
            {images.map((img, i) => (
              <a key={i} className="card flat" style={{ padding: 8 }} href={`data:${img.mime};base64,${img.b64}`} download={`image-${i + 1}.png`}>
                <img src={`data:${img.mime};base64,${img.b64}`} alt="" style={{ width: '100%', borderRadius: 10, display: 'block' }} />
                <span className="hint" style={{ display: 'block', marginTop: 6 }}>{tr('download')}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
