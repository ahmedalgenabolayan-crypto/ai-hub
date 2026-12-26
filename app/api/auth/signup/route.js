import { NextResponse } from 'next/server';
import { db, newId } from '@/lib/db';
import { countUsers, createSession, hashPassword, setSessionCookie } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!name) return NextResponse.json({ error: 'errName' }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'errEmail' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'errShort' }, { status: 400 });

  const exists = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return NextResponse.json({ error: 'errExists' }, { status: 409 });

  const role = (await countUsers()) === 0 ? 'admin' : 'user';
  const id = newId('u_');
  await db.prepare('INSERT INTO users (id, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    email,
    name,
    hashPassword(password),
    role,
    new Date().toISOString()
  );

  const sessionId = await createSession(id);
  await setSessionCookie(sessionId);
  return NextResponse.json({ ok: true, user: { id, email, name, role } });
}
