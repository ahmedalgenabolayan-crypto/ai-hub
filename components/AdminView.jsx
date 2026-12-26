'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from './Icons';
import { t } from '@/lib/i18n';
import { fmtCost, fmtNum, timeAgo } from '@/lib/format';

export default function AdminView({ lang, stats }) {
  const tr = t(lang);
  const router = useRouter();
  const [busyKey, setBusyKey] = useState('');
  const [form, setForm] = useState({ label: '', kind: 'gemini', key: '', model: '', baseUrl: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  async function toggle(key) {
    setBusyKey(key);
    try {
      await fetch('/api/admin/providers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', key }),
      });
      router.refresh();
    } finally {
      setBusyKey('');
    }
  }

  async function addProvider(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/providers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'add', ...form }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMsg({ type: 'error', text: tr(data.error || 'errGeneric') });
      else {
        setMsg({ type: 'ok', text: tr('saved') });
        setForm({ label: '', kind: 'gemini', key: '', model: '', baseUrl: '' });
        router.refresh();
      }
    } catch {
      setMsg({ type: 'error', text: tr('netError') });
    }
  }

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('adminTitle')}</h1>
        <p className="page-sub">{tr('adminSub')}</p>
      </div>

      <div className="grid cols-4" style={{ marginBottom: 22 }}>
        <div className="card flat stat">
          <span className="stat-value">{fmtNum(stats.totalUsers)}</span>
          <span className="stat-label">{tr('totalUsers')}</span>
        </div>
        <div className="card flat stat">
          <span className="stat-value">{fmtNum(stats.totalRequests)}</span>
          <span className="stat-label">{tr('totalRequests')}</span>
        </div>
        <div className="card flat stat">
          <span className="stat-value">{fmtCost(stats.totalCost)}</span>
          <span className="stat-label">{tr('totalCost')}</span>
        </div>
        <div className="card flat stat">
          <span className="stat-value">
            {stats.providers.filter((p) => p.connected).length}/{stats.providers.length}
          </span>
          <span className="stat-label">{tr('providerStatus')}</span>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-head">
          <span className="tool-icon"><Icon name="bolt" /></span>
          <div className="card-title">{tr('provider')}</div>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{tr('provider')}</th>
                <th>{tr('modelLabel')}</th>
                <th>{tr('status')}</th>
                <th>{tr('requests')}</th>
                <th>{tr('totalCost')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {stats.providers.map((p) => {
                const usage = stats.usageByProvider[p.key] || { requests: 0, cost: 0 };
                return (
                  <tr key={p.key}>
                    <td>
                      <strong>{p.label}</strong>
                      <div className="hint mono">{p.kind}</div>
                    </td>
                    <td className="mono">{p.model}</td>
                    <td>
                      <span className={`badge ${p.connected ? 'ok' : p.enabled ? 'warn' : 'off'}`}>
                        {p.connected ? tr('connected') : p.enabled ? tr('notConnected') : tr('disabled')}
                      </span>
                    </td>
                    <td>{fmtNum(usage.requests)}</td>
                    <td>{fmtCost(usage.cost)}</td>
                    <td>
                      <button className="btn sm" onClick={() => toggle(p.key)} disabled={busyKey === p.key}>
                        {p.enabled ? tr('disable') : tr('enable')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-head">
            <span className="tool-icon"><Icon name="chart" /></span>
            <div className="card-title">{tr('usagePerModel')}</div>
          </div>
          {stats.usageByModel.length === 0 ? (
            <p className="muted">{tr('noUsage')}</p>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr('modelLabel')}</th>
                    <th>{tr('requests')}</th>
                    <th>{tr('tokens')}</th>
                    <th>{tr('totalCost')}</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.usageByModel.map((u) => (
                    <tr key={`${u.provider}-${u.model}`}>
                      <td className="mono">{u.model}</td>
                      <td>{fmtNum(u.requests)}</td>
                      <td>
                        {fmtNum(u.tokensIn)} / {fmtNum(u.tokensOut)}
                      </td>
                      <td>{fmtCost(u.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <span className="tool-icon"><Icon name="account" /></span>
            <div className="card-title">{tr('users')}</div>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>{tr('name')}</th>
                  <th>{tr('role')}</th>
                  <th>{tr('statsConversations')}</th>
                  <th>{tr('createdAt')}</th>
                </tr>
              </thead>
              <tbody>
                {stats.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div className="hint">{u.email}</div>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'demo' : ''}`}>{u.role}</span>
                    </td>
                    <td>{fmtNum(u.conversations)}</td>
                    <td className="hint">{timeAgo(u.createdAt, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid cols-2">
        <form className="card" onSubmit={addProvider}>
          <div className="card-head">
            <span className="tool-icon"><Icon name="plus" /></span>
            <div className="card-title">{tr('addProvider')}</div>
          </div>
          <div className="field">
            <label className="label">{tr('providerLabel')}</label>
            <input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
          </div>
          <div className="grid cols-2">
            <div className="field">
              <label className="label">{tr('providerKind')}</label>
              <select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                <option value="gemini">Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="demo">Demo (local, no key)</option>
              </select>
            </div>
            <div className="field">
              <label className="label">{tr('providerKeyField')}</label>
              <input className="input mono" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="openai-2" required />
            </div>
          </div>
          <div className="field">
            <label className="label">{tr('modelLabel')}</label>
            <input className="input mono" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="gpt-6-luna" />
          </div>
          <div className="field">
            <label className="label">{tr('baseUrl')}</label>
            <input className="input mono" value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} placeholder="https://api.openai.com/v1" />
          </div>
          {msg.text && <p className={msg.type === 'ok' ? 'ok-text' : 'error-text'} style={{ marginBottom: 10 }}>{msg.text}</p>}
          <button className="btn primary" type="submit">{tr('add')}</button>
        </form>

        <div className="card">
          <div className="card-head">
            <span className="tool-icon"><Icon name="history" /></span>
            <div className="card-title">{tr('recentRequests')}</div>
          </div>
          {stats.recent.length === 0 ? (
            <p className="muted">{tr('noUsage')}</p>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr('modelLabel')}</th>
                    <th>{tr('tokens')}</th>
                    <th>{tr('cost')}</th>
                    <th>{tr('createdAt')}</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">
                        {r.model}
                        {r.error ? <div className="hint" style={{ color: 'var(--danger)' }}>{tr('failed')}</div> : null}
                      </td>
                      <td>
                        {fmtNum(r.tokens_in)} / {fmtNum(r.tokens_out)}
                      </td>
                      <td>{fmtCost(r.cost)}</td>
                      <td className="hint">{timeAgo(r.created_at, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
