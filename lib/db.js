import { createClient } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = process.env.AI_HUB_DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = process.env.AI_HUB_DB_PATH || path.join(DATA_DIR, 'ai-hub.db');
const REMOTE_URL = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || '';
const AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN || undefined;

// Local file when no hosted database is configured; Turso (libSQL) when it is.
// Both speak SQLite, so the SQL below is identical in either mode.
const DB_URL = REMOTE_URL || `file:${DB_PATH}`;

export const isRemoteDb = !!REMOTE_URL;

const client = createClient({ url: DB_URL, authToken: AUTH_TOKEN });

export function newId(prefix = '') {
  return prefix + crypto.randomBytes(12).toString('hex');
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS providers (
    key TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    kind TEXT NOT NULL,
    default_model TEXT NOT NULL,
    api_key TEXT,
    base_url TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    builtin INTEGER NOT NULL DEFAULT 0,
    requires_key INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    provider_key TEXT NOT NULL,
    model TEXT,
    kind TEXT NOT NULL DEFAULT 'chat',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    provider_key TEXT,
    model TEXT,
    tokens_in INTEGER DEFAULT 0,
    tokens_out INTEGER DEFAULT 0,
    cost REAL DEFAULT 0,
    latency_ms INTEGER DEFAULT 0,
    error TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS team_runs (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    prompt TEXT NOT NULL,
    judge_key TEXT,
    judge_model TEXT,
    final_answer TEXT,
    judge_error TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS team_answers (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    provider_key TEXT NOT NULL,
    model TEXT,
    content TEXT,
    error TEXT,
    tokens_in INTEGER DEFAULT 0,
    tokens_out INTEGER DEFAULT 0,
    cost REAL DEFAULT 0,
    latency_ms INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS tool_runs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    tool TEXT NOT NULL,
    provider_key TEXT,
    model TEXT,
    tokens_in INTEGER DEFAULT 0,
    tokens_out INTEGER DEFAULT 0,
    cost REAL DEFAULT 0,
    ok INTEGER DEFAULT 1,
    error TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_tool_runs_created ON tool_runs(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
];

const BUILTINS = [
  { key: 'gemini', label: 'Google Gemini', kind: 'gemini', default_model: 'gemini-3.8-flash', requires_key: 1 },
  { key: 'openai', label: 'OpenAI (GPT)', kind: 'openai', default_model: 'gpt-6-luna', requires_key: 1 },
  { key: 'anthropic', label: 'Anthropic Claude', kind: 'anthropic', default_model: 'claude-sonnet-5-6', requires_key: 1 },
  { key: 'meta', label: 'Meta Muse', kind: 'meta', default_model: 'muse-spark-1.3', base_url: 'https://api.meta.ai/v1', requires_key: 1 },
  { key: 'capafy', label: 'Capafy (paid skills)', kind: 'capafy', default_model: 'capafy-relay', requires_key: 1 },
  { key: 'demo', label: 'Demo (no key needed)', kind: 'demo', default_model: 'demo-local', requires_key: 0 },
];

let readyPromise = null;

async function init() {
  if (!isRemoteDb) fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  for (const stmt of SCHEMA) await client.execute(stmt);
  const now = new Date().toISOString();
  for (const p of BUILTINS) {
    await client.execute({
      sql: `INSERT OR IGNORE INTO providers (key, label, kind, default_model, api_key, base_url, enabled, builtin, requires_key, created_at)
            VALUES (?, ?, ?, ?, NULL, ?, 1, 1, ?, ?)`,
      args: [p.key, p.label, p.kind, p.default_model, p.base_url || null, p.requires_key, now],
    });
  }
}

export function ready() {
  if (!readyPromise) readyPromise = init();
  return readyPromise;
}

function normalizeArgs(args) {
  if (args.length === 1 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0])) return args[0];
  return args;
}

// Keeps the familiar prepare().get/all/run shape, now asynchronous.
export const db = {
  prepare(sql) {
    return {
      async get(...args) {
        await ready();
        const res = await client.execute({ sql, args: normalizeArgs(args) });
        return res.rows[0] || null;
      },
      async all(...args) {
        await ready();
        const res = await client.execute({ sql, args: normalizeArgs(args) });
        return res.rows;
      },
      async run(...args) {
        await ready();
        const res = await client.execute({ sql, args: normalizeArgs(args) });
        return { changes: res.rowsAffected };
      },
    };
  },
};

export function isConnected(provider) {
  if (!provider) return false;
  if (provider.kind === 'demo') return provider.enabled === 1;
  return provider.enabled === 1 && !!provider.api_key;
}

export async function listProviders() {
  return db.prepare('SELECT * FROM providers ORDER BY builtin DESC, created_at ASC').all();
}

export async function getProvider(key) {
  return db.prepare('SELECT * FROM providers WHERE key = ?').get(key);
}

/** Public shape: never leaks api_key. */
export function publicProvider(p) {
  return {
    key: p.key,
    label: p.label,
    kind: p.kind,
    model: p.default_model,
    enabled: p.enabled === 1,
    builtin: p.builtin === 1,
    requiresKey: p.requires_key === 1,
    hasKey: !!p.api_key,
    connected: isConnected(p),
  };
}
