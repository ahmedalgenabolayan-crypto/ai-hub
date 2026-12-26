import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = process.env.AI_HUB_DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = process.env.AI_HUB_DB_PATH || path.join(DATA_DIR, 'ai-hub.db');

export function newId(prefix = '') {
  return prefix + crypto.randomBytes(12).toString('hex');
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS providers (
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
);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  provider_key TEXT NOT NULL,
  model TEXT,
  kind TEXT NOT NULL DEFAULT 'chat',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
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
);

CREATE TABLE IF NOT EXISTS team_runs (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  judge_key TEXT,
  judge_model TEXT,
  final_answer TEXT,
  judge_error TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS team_answers (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES team_runs(id) ON DELETE CASCADE,
  provider_key TEXT NOT NULL,
  model TEXT,
  content TEXT,
  error TEXT,
  tokens_in INTEGER DEFAULT 0,
  tokens_out INTEGER DEFAULT 0,
  cost REAL DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`;

const BUILTINS = [
  { key: 'gemini', label: 'Google Gemini', kind: 'gemini', default_model: 'gemini-3.8-flash', requires_key: 1 },
  { key: 'openai', label: 'OpenAI (GPT)', kind: 'openai', default_model: 'gpt-6-luna', requires_key: 1 },
  { key: 'anthropic', label: 'Anthropic Claude', kind: 'anthropic', default_model: 'claude-sonnet-5-6', requires_key: 1 },
  { key: 'demo', label: 'Demo (no key needed)', kind: 'demo', default_model: 'demo-local', requires_key: 0 },
];

function open() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  const now = new Date().toISOString();
  const ins = db.prepare(
    `INSERT OR IGNORE INTO providers (key, label, kind, default_model, api_key, base_url, enabled, builtin, requires_key, created_at)
     VALUES (@key, @label, @kind, @default_model, NULL, NULL, 1, 1, @requires_key, @now)`
  );
  for (const p of BUILTINS) ins.run({ ...p, now });
  return db;
}

const globalForDb = globalThis;
export const db = globalForDb.__aiHubDb || (globalForDb.__aiHubDb = open());

export function isConnected(provider) {
  if (!provider) return false;
  if (provider.kind === 'demo') return provider.enabled === 1;
  return provider.enabled === 1 && !!provider.api_key;
}

export function listProviders() {
  return db.prepare('SELECT * FROM providers ORDER BY builtin DESC, created_at ASC').all();
}

export function getProvider(key) {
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
