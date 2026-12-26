import { NextResponse } from 'next/server';
import { currentUser, hashPassword, verifyPassword } from '@/lib/auth';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const current = String(body.current || '');
  const next = String(body.next || '');
  if (next.length < 8) return NextResponse.json({ error: 'errShort' }, { status: 400 });

  const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
  if (!row || !verifyPassword(current, row.password_hash)) {
    return NextResponse.json({ error: 'wrongPassword' }, { status: 400 });
  }
  await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), user.id);
  return NextResponse.json({ ok: true });
}
