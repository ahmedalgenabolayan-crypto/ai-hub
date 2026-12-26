'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { t } from '@/lib/i18n';
import { renderRich } from '@/lib/markdown';
import { fmtCost, fmtDate } from '@/lib/format';

function AnswerCard({ tr, answer }) {
  return (
    <div className="card flat answer-card">
      <div className="answer-head">
        <span className="tool-icon" style={{ width: 30, height: 30 }}><Icon name="bolt" size={15} /></span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{answer.label}</div>
          <div className="hint mono">{answer.model}</div>
        </div>
        <span className="spacer" />
        {answer.error ? <span className="badge warn">{tr('failed')}</span> : <span className="badge ok">{tr('answers')}</span>}
      </div>
      <div className="answer-body">
        {answer.error ? (
          <span className="error-text">{answer.error}</span>
        ) : (
          <span dangerouslySetInnerHTML={{ __html: renderRich(answer.content) }} />
        )}
      </div>
      {!answer.error && (
        <div className="msg-meta">
          {fmtCost(answer.cost)} · {((answer.latencyMs || 0) / 1000).toFixed(1)}s · {answer.tokensIn || 0} / {answer.tokensOut || 0}
        </div>
      )}
    </div>
  );
}

export default function TeamView({ lang, providers, conversation, initialRuns }) {
  const tr = t(lang);
  const [runs, setRuns] = useState(initialRuns || []);
  const [convId, setConvId] = useState(conversation?.id || null);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const connected = providers.filter((p) => p.connected);

  async function run() {
    const text = prompt.trim();
    if (!text || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ conversationId: convId, prompt: text, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data.error === 'no_providers' ? tr('teamNeedsTwo') : data.message || tr('errGeneric'));
      } else {
        setRuns((r) => [...r, data.run]);
        setPrompt('');
        if (data.conversationId) {
          setConvId(data.conversationId);
          window.history.replaceState(null, '', `/team?c=${data.conversationId}`);
        }
      }
    } catch {
      setNotice(tr('netError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('teamTitle')}</h1>
        <p className="page-sub">{tr('teamSub')}</p>
      </div>

      {connected.length === 0 && <div className="alert warn" style={{ marginBottom: 16 }}>{tr('teamNeedsTwo')}</div>}

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-head">
          <span className="tool-icon"><Icon name="team" /></span>
          <div>
            <div className="card-title">{tr('runTeam')}</div>
            <div className="card-sub">
              {connected.length} {tr('answers')} · {connected.map((p) => p.label).join(' · ')}
            </div>
          </div>
        </div>
        <textarea
          className="textarea"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={tr('teamPlaceholder')}
          rows={3}
        />
        <div className="row" style={{ marginTop: 12 }}>
          <span className="hint">{tr('judgeRunning')}</span>
          <span className="spacer" />
          <button className="btn primary" onClick={run} disabled={busy || !prompt.trim()}>
            <Icon name="spark" size={16} />
            {busy ? tr('teamRunning') : tr('runTeam')}
          </button>
        </div>
      </div>

      {notice && <div className="alert warn" style={{ marginBottom: 16 }}>{notice}</div>}

      {busy && (
        <div className="team-grid" style={{ marginBottom: 18 }}>
          {connected.map((p) => (
            <div key={p.key} className="card flat answer-card">
              <div className="answer-head">
                <span className="tool-icon" style={{ width: 30, height: 30 }}><Icon name="bolt" size={15} /></span>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{p.label}</div>
              </div>
              <div className="answer-body muted"><span className="typing"><i /><i /><i /></span></div>
            </div>
          ))}
        </div>
      )}

      {[...runs].reverse().map((r) => (
        <div key={r.id} style={{ marginBottom: 26 }}>
          <div className="card flat" style={{ marginBottom: 12, borderColor: 'var(--border-strong)' }}>
            <div className="msg-meta" style={{ marginBottom: 6 }}>
              <span>{tr('you')}</span>
              <span>{fmtDate(r.createdAt, lang)}</span>
            </div>
            <div style={{ whiteSpace: 'pre-wrap', fontWeight: 600 }}>{r.prompt}</div>
          </div>

          <div className="team-grid">
            {r.answers.map((a) => (
              <AnswerCard key={a.providerKey} tr={tr} answer={a} />
            ))}
          </div>

          {r.judge && (
            <div className="card final-card" style={{ marginTop: 14 }}>
              <div className="card-head">
                <span className="tool-icon" style={{ background: 'color-mix(in srgb, var(--accent-2) 16%, transparent)', color: 'var(--accent-2)', borderColor: 'color-mix(in srgb, var(--accent-2) 30%, transparent)' }}>
                  <Icon name="check" />
                </span>
                <div>
                  <div className="card-title">{tr('finalAnswer')}</div>
                  <div className="card-sub">
                    {tr('judge')}: {r.judge.label} · <span className="mono">{r.judge.model}</span>
                    {r.judge.cost ? ` · ${fmtCost(r.judge.cost)}` : ''}
                  </div>
                </div>
              </div>
              {r.judge.error ? (
                <p className="error-text">{r.judge.error}</p>
              ) : (
                <div style={{ whiteSpace: 'pre-wrap', fontSize: 14.5 }} dangerouslySetInnerHTML={{ __html: renderRich(r.judge.content) }} />
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
