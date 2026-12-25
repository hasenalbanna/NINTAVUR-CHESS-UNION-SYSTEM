-- NCU Tournaments — Phase 1 Reversible Migration (UP)
-- Adds: one_prize_per_player, revised_at, revised_note, and tn_audit_logs.
-- Safe backup first:
--   npx wrangler d1 export nintavur-chess-union-db --remote --output=backup_before_phase1.sql
-- Apply with:
--   npx wrangler d1 execute nintavur-chess-union-db --remote --file=tournaments_phase1_up.sql --yes

ALTER TABLE tn_tournaments ADD COLUMN one_prize_per_player INTEGER NOT NULL DEFAULT 1;
ALTER TABLE tn_tournaments ADD COLUMN revised_at TEXT DEFAULT '';
ALTER TABLE tn_tournaments ADD COLUMN revised_note TEXT DEFAULT '';

ALTER TABLE backup_tn_tournaments ADD COLUMN one_prize_per_player INTEGER NOT NULL DEFAULT 1;
ALTER TABLE backup_tn_tournaments ADD COLUMN revised_at TEXT DEFAULT '';
ALTER TABLE backup_tn_tournaments ADD COLUMN revised_note TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS tn_audit_logs (
  id TEXT PRIMARY KEY,
  tournament_id TEXT NOT NULL,
  actor TEXT DEFAULT '',
  action TEXT NOT NULL,
  old_value TEXT DEFAULT '',
  new_value TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tn_audit_t ON tn_audit_logs(tournament_id, created_at DESC);
