-- NINTAVUR CHESS UNION — HARDENED CLOUDFLARE D1 SCHEMA
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer',
  password_hash TEXT NOT NULL,
  allow_google INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  permissions_json TEXT DEFAULT '{}',
  avatar TEXT DEFAULT 'NC',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS records (
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (collection, id)
);

CREATE INDEX IF NOT EXISTS idx_records_collection ON records(collection, deleted, updated_at);

CREATE TABLE IF NOT EXISTS kv_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL,
  locked_until INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS security_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  ip TEXT DEFAULT '',
  country TEXT DEFAULT '',
  path TEXT DEFAULT '',
  email TEXT DEFAULT '',
  detail TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_security_events_created ON security_events(created_at DESC);

CREATE TABLE IF NOT EXISTS user_activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT '',
  email TEXT NOT NULL,
  user_name TEXT DEFAULT '',
  role TEXT DEFAULT 'viewer',
  auth_provider TEXT DEFAULT 'google',
  event_type TEXT NOT NULL,
  page_id TEXT DEFAULT '',
  page_label TEXT DEFAULT '',
  action_name TEXT DEFAULT '',
  detail TEXT DEFAULT '',
  device TEXT DEFAULT '',
  ip TEXT DEFAULT '',
  country TEXT DEFAULT '',
  session_id TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activity_email ON user_activity_logs(email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_created ON user_activity_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS backup_index (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'manual',
  created_by TEXT DEFAULT 'system',
  record_count INTEGER NOT NULL DEFAULT 0,
  kv_count INTEGER NOT NULL DEFAULT 0,
  user_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS backup_records (
  snapshot_id TEXT NOT NULL,
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (snapshot_id, collection, id)
);

CREATE TABLE IF NOT EXISTS backup_kv (
  snapshot_id TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (snapshot_id, key)
);

CREATE TABLE IF NOT EXISTS backup_users (
  snapshot_id TEXT NOT NULL,
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  allow_google INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  permissions_json TEXT DEFAULT '{}',
  avatar TEXT DEFAULT 'NC',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
