import { notFound } from 'next/navigation';
import ChatView from '@/components/ChatView';
import { requireUser } from '@/lib/auth';
import { db, getProvider, listProviders, publicProvider } from '@/lib/db';
import { getLang } from '@/lib/prefs';
import { toMessage } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export default async function ChatPage({ params, searchParams }) {
  const { provider: providerKey } = await params;
  const sp = (await searchParams) || {};
  const user = await requireUser();
  const lang = await getLang();

  const row = await getProvider(providerKey);
  if (!row) notFound();

  const providers = (await listProviders()).map(publicProvider);
  let conversation = null;
  let messages = [];

  const cid = typeof sp.c === 'string' ? sp.c : null;
  if (cid) {
    const conv = await db.prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?').get(cid, user.id);
    if (conv) {
      conversation = { id: conv.id, title: conv.title };
      const msgRows = await db
        .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, rowid ASC')
        .all(conv.id);
      messages = msgRows.map(toMessage);
    }
  }

  return (
    <ChatView
      lang={lang}
      provider={publicProvider(row)}
      providers={providers}
      conversation={conversation}
      initialMessages={messages}
    />
  );
}
