import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { VIDEO_SUPPORT } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json({ error: 'unavailable', reason: VIDEO_SUPPORT.reason }, { status: 501 });
}
