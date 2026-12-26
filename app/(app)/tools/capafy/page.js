import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { getLang } from '@/lib/prefs';
import { tt } from '@/lib/toolStrings';
import { listProviders } from '@/lib/db';
import { Icon } from '@/components/Icons';

export const dynamic = 'force-dynamic';

// Capafy's own documented base URL (capafy-user/scripts/common/defaults.py -> DEFAULT_PLATFORM_BASE_URL).
const CAPAFY_API = (process.env.CAPAFY_API_BASE || 'https://api.capafy.ai').replace(/\/$/, '');

async function capafyGet(path, token) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${CAPAFY_API}${path}`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: ctrl.signal,
      cache: 'no-store',
    });
    const raw = await res.text();
    let body = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      body = null;
    }
    return { status: res.status, ok: res.ok, body, snippet: raw.slice(0, 200) };
  } catch (e) {
    return { status: 0, ok: false, error: e.name === 'AbortError' ? 'Capafy did not answer in time.' : e.message };
  } finally {
    clearTimeout(timer);
  }
}

// Capafy wraps replies as {code,msg,data}; a non-zero code is a failure even on HTTP 200.
function unwrap(r) {
  if (!r.ok) return { failed: true, message: r.error || `HTTP ${r.status}` };
  const b = r.body;
  if (b && typeof b === 'object' && 'code' in b && b.code !== 0) {
    return { failed: true, message: `${b.code}: ${b.msg || 'Capafy refused the request'}` };
  }
  return { failed: false, data: b && typeof b === 'object' && 'data' in b ? b.data : b };
}

function asList(d) {
  if (!d) return [];
  if (Array.isArray(d)) return d;
  for (const key of ['list', 'records', 'items', 'instances', 'rows']) {
    if (Array.isArray(d[key])) return d[key];
  }
  return [];
}

export default async function CapafyPage() {
  await requireUser();
  const lang = await getLang();
  const tr = tt(lang);
  const ar = lang === 'ar';

  const rows = await listProviders();
  const row = rows.find((p) => p.key === 'capafy');
  const token = row && row.api_key ? String(row.api_key) : '';
  const enabled = !row || row.enabled !== 0;

  let account = null;
  let instances = [];
  let failure = null;

  if (token && enabled) {
    const [acc, inst] = await Promise.all([capafyGet('/agent/account', token), capafyGet('/agent/instance', token)]);
    const a = unwrap(acc);
    if (a.failed) failure = a.message;
    else account = a.data || {};
    const i = unwrap(inst);
    if (!i.failed) instances = asList(i.data);
  }

  const name = (it) => it.name || it.agentName || it.agent_name || it.title || it.instanceId || it.instance_id || it.agentId || (ar ? 'مهارة بدون اسم' : 'Unnamed skill');

  return (
    <div className="content">
      <div className="page-head">
        <h1 className="section-title">{tr('capafy')}</h1>
        <p className="page-sub">{tr('capafySub')}</p>
      </div>

      {!token ? (
        <div className="card" style={{ maxWidth: 720 }}>
          <span className="badge warn">{tr('capafyLocked')}</span>
          <p className="tool-desc" style={{ marginTop: 12, lineHeight: 1.9 }}>{tr('capafyLockedBody')}</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
            <a className="btn" href="https://capafy.ai/search" target="_blank" rel="noreferrer noopener">
              <Icon name="globe" /> {tr('capafyBuy')}
            </a>
            <Link className="btn ghost" href="/settings">
              {tr('capafyConnect')}
            </Link>
          </div>
        </div>
      ) : failure ? (
        <div className="card" style={{ maxWidth: 720 }}>
          <span className="badge warn">{tr('capafyError')}</span>
          <p className="tool-desc" style={{ marginTop: 12, lineHeight: 1.8 }}>{failure}</p>
          <p className="tool-desc">{ar ? 'المفتاح المحفوظ في الإعدادات اترفض. جدّده من حساب Capafy.' : 'The token saved in Settings was refused. Get a fresh one from your Capafy account.'}</p>
        </div>
      ) : (
        <>
          <div className="grid cols-3">
            <div className="card">
              <span className="tool-title">{tr('capafyAccount')}</span>
              <p className="tool-desc">{account?.email || account?.name || (ar ? 'غير معروف' : 'unknown')}</p>
            </div>
            <div className="card">
              <span className="tool-title">{tr('capafyCredits')}</span>
              <p className="tool-desc">
                {typeof account?.credits === 'number' ? `${account.credits} ${account?.currency || 'USD'}` : ar ? 'غير معروف' : 'unknown'}
              </p>
            </div>
            <div className="card">
              <span className="tool-title">{tr('capafyInstances')}</span>
              <p className="tool-desc">{instances.length}</p>
            </div>
          </div>

          <div className="card" style={{ marginTop: 18 }}>
            <span className="tool-title">{tr('capafyInstances')}</span>
            {instances.length === 0 ? (
              <p className="tool-desc" style={{ lineHeight: 1.9 }}>{tr('capafyNoInstances')}</p>
            ) : (
              <ul style={{ margin: '12px 0 0', paddingInlineStart: 20, lineHeight: 2 }}>
                {instances.map((it, idx) => (
                  <li key={it.instanceId || it.instance_id || it.id || idx}>{name(it)}</li>
                ))}
              </ul>
            )}
            <p className="tool-desc" style={{ marginTop: 14 }}>{tr('capafyRename')}</p>
            <p className="tool-desc">{tr('capafyChecking')}</p>
          </div>
        </>
      )}
    </div>
  );
}
