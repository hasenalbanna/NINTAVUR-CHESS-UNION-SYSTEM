-- NCU Tournament Hosting - D1 tables. Safe to run more than once.
-- Run from SYSTEM/cloudflare-api/ :
--   npx wrangler d1 execute nintavur-chess-union-db --remote --file=tournaments_schema.sql --yes

CREATE TABLE IF NOT EXISTS tn_tournaments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  venue TEXT DEFAULT '',
  city TEXT DEFAULT '',
  federation TEXT DEFAULT 'SRI',
  start_date TEXT DEFAULT '',
  end_date TEXT DEFAULT '',
  rounds_total INTEGER NOT NULL DEFAULT 5,
  current_round INTEGER NOT NULL DEFAULT 0,
  time_control TEXT DEFAULT '',
  arbiter TEXT DEFAULT '',
  fide_rated INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',        -- draft | live | finished
  tournament_mode TEXT NOT NULL DEFAULT 'open',
  categories_json TEXT NOT NULL DEFAULT '[]',
  arbiters_json TEXT NOT NULL DEFAULT '[]',
  awards_json TEXT NOT NULL DEFAULT '[]',
  is_public INTEGER NOT NULL DEFAULT 1,
  created_by TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tn_players (
  id TEXT PRIMARY KEY,
  tournament_id TEXT NOT NULL,
  start_no INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  student_id TEXT DEFAULT '',                  -- empty = tournament-only player
  club TEXT DEFAULT '',
  gender TEXT DEFAULT '',
  birth_date TEXT DEFAULT '',
  category TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  fide_id TEXT DEFAULT '',
  fide_rating INTEGER DEFAULT 0,
  fide_title TEXT DEFAULT '',
  rating_before INTEGER NOT NULL DEFAULT 1200,
  games_before INTEGER NOT NULL DEFAULT 0,
  rating_after INTEGER,
  rating_change INTEGER,
  withdrawn INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_tn_players_t ON tn_players(tournament_id);

CREATE TABLE IF NOT EXISTS tn_games (
  id TEXT PRIMARY KEY,
  tournament_id TEXT NOT NULL,
  round INTEGER NOT NULL,
  board INTEGER NOT NULL,
  category TEXT DEFAULT '',
  white_id TEXT NOT NULL,
  black_id TEXT DEFAULT '',                    -- empty = bye
  result TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tn_games_t ON tn_games(tournament_id, round);

-- Persistent NCU rating for academy students (tournament-only players are not stored here).
CREATE TABLE IF NOT EXISTS tn_ratings (
  student_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 1200,
  games INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tn_ratings_rating ON tn_ratings(rating DESC);

CREATE TABLE IF NOT EXISTS backup_tn_tournaments (
  snapshot_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  venue TEXT DEFAULT '',
  city TEXT DEFAULT '',
  federation TEXT DEFAULT 'SRI',
  start_date TEXT DEFAULT '',
  end_date TEXT DEFAULT '',
  rounds_total INTEGER NOT NULL DEFAULT 5,
  current_round INTEGER NOT NULL DEFAULT 0,
  time_control TEXT DEFAULT '',
  arbiter TEXT DEFAULT '',
  fide_rated INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  tournament_mode TEXT NOT NULL DEFAULT 'open',
  categories_json TEXT NOT NULL DEFAULT '[]',
  arbiters_json TEXT NOT NULL DEFAULT '[]',
  awards_json TEXT NOT NULL DEFAULT '[]',
  is_public INTEGER NOT NULL DEFAULT 1,
  created_by TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (snapshot_id, id)
);

CREATE TABLE IF NOT EXISTS backup_tn_players (
  snapshot_id TEXT NOT NULL,
  id TEXT NOT NULL,
  tournament_id TEXT NOT NULL,
  start_no INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  student_id TEXT DEFAULT '',
  club TEXT DEFAULT '',
  gender TEXT DEFAULT '',
  birth_date TEXT DEFAULT '',
  category TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  fide_id TEXT DEFAULT '',
  fide_rating INTEGER DEFAULT 0,
  fide_title TEXT DEFAULT '',
  rating_before INTEGER NOT NULL DEFAULT 1200,
  games_before INTEGER NOT NULL DEFAULT 0,
  rating_after INTEGER,
  rating_change INTEGER,
  withdrawn INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (snapshot_id, id)
);

CREATE TABLE IF NOT EXISTS backup_tn_games (
  snapshot_id TEXT NOT NULL,
  id TEXT NOT NULL,
  tournament_id TEXT NOT NULL,
  round INTEGER NOT NULL,
  board INTEGER NOT NULL,
  category TEXT DEFAULT '',
  white_id TEXT NOT NULL,
  black_id TEXT DEFAULT '',
  result TEXT DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (snapshot_id, id)
);

CREATE TABLE IF NOT EXISTS backup_tn_ratings (
  snapshot_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 1200,
  games INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (snapshot_id, student_id)
);
