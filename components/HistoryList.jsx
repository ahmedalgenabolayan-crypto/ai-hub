'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from './Icons';
import { t } from '@/lib/i18n';
import { fmtCost, timeAgo } from '@/lib/format';

export default function HistoryList({ lang, conversations }) {
  const tr = t(lang);
  const router = useRouter();
  const [items, setItems] = useState(conversations);
  const [busyId, setBusyId] = useState(null);

  async function remove(id) {
    if (!window.confirm(tr('confirmDelete'))) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((list) => list.filter((c) => c.id !== id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  if (!items.length) {
    return (
      <div className="card flat" style={{ textAlign: 'center', padding: 40 }}>
        <p className="muted">{tr('noConversations')}</p>
      </div>
    );
  }

  return (
    <div className="list">
      {items.map((c) => (
        <div key={c.id} className="list-item">
          <span className="tool-icon" style={{ width: 34, height: 34 }}>
            <Icon name={c.kind === 'team' ? 'team' : 'chat'} size={16} />
          </span>
          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            <div className="list-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {c.title || tr('newChat')}
            </div>
            <div className="list-sub">
              {c.kind === 'team' ? tr('kindTeam') : c.providerLabel} · {tr('messagesCount', { n: c.messageCount })} ·{' '}
              {timeAgo(c.updatedAt, lang)} · {fmtCost(c.cost)}
            </div>
          </div>
          <Link
            className="btn sm"
            href={c.kind === 'team' ? `/team?c=${c.id}` : `/chat/${c.providerKey}?c=${c.id}`}
          >
            {tr('openChat')}
          </Link>
          <button className="icon-btn" onClick={() => remove(c.id)} disabled={busyId === c.id} title={tr('delete')}>
            <Icon name="trash" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
