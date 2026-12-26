import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(_req, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const conv = await db.prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?').get(id, user.id);
  if (!conv) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  await db.prepare('DELETE FROM conversations WHERE id = ?').run(id);
  return NextResponse.json({ ok: true });
}
