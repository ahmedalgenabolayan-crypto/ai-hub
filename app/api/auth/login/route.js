import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createSession, setSessionCookie, verifyPassword } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Tiny in-memory throttle: 10 failed tries per email per 5 minutes.
const attempts = globalThis.__aiHubAttempts || (globalThis.__aiHubAttempts = new Map());

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const now = Date.now();
  const rec = attempts.get(email);
  if (rec && rec.resetAt > now && rec.count >= 10) {
    return NextResponse.json({ error: 'errInvalid' }, { status: 429 });
  }
  if (!rec || rec.resetAt <= now) attempts.set(email, { count: 0, resetAt: now + 5 * 60 * 1000 });

  const user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    const r = attempts.get(email);
    r.count += 1;
    return NextResponse.json({ error: 'errInvalid' }, { status: 401 });
  }

  attempts.delete(email);
  const sessionId = await createSession(user.id);
  await setSessionCookie(sessionId);
  return NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
}
