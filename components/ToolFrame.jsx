'use client';

import Link from 'next/link';
import { Icon } from './Icons';
import { tt } from '@/lib/toolStrings';

export default function ToolFrame({ lang, title, sub, note, available, needsText, children }) {
  const tr = tt(lang);
  const ok = available && available.length > 0;
  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{title}</h1>
        <p className="page-sub">{sub}</p>
      </div>

      <div className={`alert ${ok ? '' : 'warn'}`} style={{ marginBottom: 18 }}>
        <div className="row wrap">
          <Icon name={ok ? 'check' : 'key'} size={15} />
          <span>
            {ok
              ? available.map((p) => `${p.label} (${p.model})`).join(' · ')
              : tr('needsProvider', { what: needsText || tr('noProviderFor') })}
          </span>
          {!ok && (
            <Link href="/settings" style={{ marginInlineStart: 'auto', fontWeight: 800, textDecoration: 'underline' }}>
              {tr('connectKey')}
            </Link>
          )}
        </div>
        {note && <div className="hint" style={{ marginTop: 6 }}>{note}</div>}
      </div>

      {children}
    </div>
  );
}
