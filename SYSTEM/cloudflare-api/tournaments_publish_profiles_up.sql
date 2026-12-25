-- NCU Tournaments — Publish Snapshot & Player Photos (UP)
-- Reversible migration. Always back up D1 first:
--   npx wrangler d1 export nintavur-chess-union-db --remote --output=backup_before_publish_profiles.sql
-- Apply:
--   npx wrangler d1 execute nintavur-chess-union-db --remote --file=tournaments_publish_profiles_up.sql --yes

ALTER TABLE tn_tournaments ADD COLUMN published_at TEXT DEFAULT '';
ALTER TABLE tn_tournaments ADD COLUMN published_snapshot_json TEXT DEFAULT '';
ALTER TABLE tn_players ADD COLUMN photo_url TEXT DEFAULT '';

ALTER TABLE backup_tn_tournaments ADD COLUMN published_at TEXT DEFAULT '';
ALTER TABLE backup_tn_tournaments ADD COLUMN published_snapshot_json TEXT DEFAULT '';
ALTER TABLE backup_tn_players ADD COLUMN photo_url TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_tn_players_email ON tn_players(email);
