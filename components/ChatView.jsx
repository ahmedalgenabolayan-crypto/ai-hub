'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { t } from '@/lib/i18n';
import { renderRich } from '@/lib/markdown';
import { fmtCost, fmtDate, fmtNum } from '@/lib/format';

export default function ChatView({ lang, provider, providers, conversation, initialMessages }) {
  const tr = t(lang);
  const [activeKey, setActiveKey] = useState(provider.key);
  const [convId, setConvId] = useState(conversation?.id || null);
  const [messages, setMessages] = useState(initialMessages || []);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const endRef = useRef(null);
  const boxRef = useRef(null);

  const active = providers.find((p) => p.key === activeKey) || provider;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, busy]);

  function switchModel(key) {
    setActiveKey(key);
    setNotice('');
    const url = `/chat/${key}` + (convId ? `?c=${convId}` : '');
    window.history.replaceState(null, '', url);
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    if (!active.connected) {
      setNotice(tr('notConnectedBanner', { label: active.label }));
      return;
    }
    setNotice('');
    setInput('');
    setBusy(true);
    const tempId = 'tmp_' + Date.now();
    setMessages((m) => [...m, { id: tempId, role: 'user', content: text, createdAt: new Date().toISOString(), pending: true }]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ conversationId: convId, providerKey: activeKey, content: text, lang }),
      });
      const data = await res.json().catch(() => ({}));
      const replace = (list) => setMessages((m) => [...m.filter((x) => x.id !== tempId), ...list]);

      if (!res.ok) {
        replace([
          data.userMessage || { ...messages[messages.length - 1], id: tempId, role: 'user', content: text },
          data.assistantMessage || {
            id: 'err_' + Date.now(),
            role: 'assistant',
            content: '',
            error: data.message || tr('errGeneric'),
            createdAt: new Date().toISOString(),
          },
        ]);
        setNotice(data.message || tr('errGeneric'));
      } else {
        replace([data.userMessage, data.assistantMessage]);
      }
      if (data.conversationId) {
        setConvId(data.conversationId);
        window.history.replaceState(null, '', `/chat/${activeKey}?c=${data.conversationId}`);
      }
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== tempId));
      setNotice(tr('netError'));
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="content wide">
      <div className="chat-shell">
        <div className="chat-toolbar">
          <div className="model-pills">
            {providers.map((p) => (
              <button
                key={p.key}
                className={`pill ${p.key === activeKey ? 'active' : ''}`}
                onClick={() => switchModel(p.key)}
                title={p.connected ? tr('connected') : tr('notConnected')}
              >
                <span className={`nav-dot ${p.connected ? 'on' : 'off'}`} style={{ margin: 0 }} />
                {p.label}
              </button>
            ))}
          </div>
          <span className="spacer" />
          <span className="badge mono">{active.model}</span>
          {convId && (
            <Link className="btn sm ghost" href="/history">
              <Icon name="history" size={14} />
              {tr('history')}
            </Link>
          )}
        </div>

        {active.kind === 'demo' && <div className="alert demo">{tr('demoBanner')}</div>}
        {!active.connected && active.kind !== 'demo' && (
          <div className="alert warn">
            {tr('notConnectedBanner', { label: active.label })}{' '}
            <Link href="/settings" style={{ fontWeight: 800, textDecoration: 'underline' }}>
              {tr('settings')}
            </Link>
          </div>
        )}
        {notice && <div className="alert warn">{notice}</div>}

        <div className="messages" ref={boxRef}>
          {messages.length === 0 && !busy && <div className="chat-empty">{tr('emptyChat')}</div>}
          {messages.map((m) => (
            <div key={m.id} className={`msg ${m.role === 'user' ? 'user' : 'assistant'} ${m.error ? 'error' : ''}`}>
              <div className="msg-body">
                {m.error ? (
                  <span>
                    <strong>{tr('failed')}:</strong> {m.error}
                    {m.attempts > 1 ? <div className="hint">{tr('retryHint', { n: m.attempts - 1 })}</div> : null}
                  </span>
                ) : (
                  <span dangerouslySetInnerHTML={{ __html: renderRich(m.content) }} />
                )}
              </div>
              <div className="msg-meta">
                <span>{m.role === 'user' ? tr('you') : tr('assistant')}</span>
                {m.model && <span className="mono">{m.model}</span>}
                {m.tokensIn || m.tokensOut ? (
                  <span>
                    {tr('tokens')}: {fmtNum(m.tokensIn)} / {fmtNum(m.tokensOut)}
                  </span>
                ) : null}
                {typeof m.cost === 'number' && m.role === 'assistant' && !m.error ? <span>{fmtCost(m.cost)}</span> : null}
                {m.latencyMs ? <span>{(m.latencyMs / 1000).toFixed(1)}s</span> : null}
                {m.pending && <span className="typing"><i /><i /><i /></span>}
              </div>
            </div>
          ))}
          {busy && (
            <div className="msg assistant">
              <div className="msg-body">
                <span className="typing"><i /><i /><i /></span> <span className="muted">{tr('thinking')}</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="composer">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tr('placeholder')}
            rows={1}
            disabled={busy}
          />
          <button className="btn primary" onClick={send} disabled={busy || !input.trim()}>
            <Icon name="send" size={16} />
            {busy ? tr('sending') : tr('send')}
          </button>
        </div>
      </div>
    </div>
  );
}
