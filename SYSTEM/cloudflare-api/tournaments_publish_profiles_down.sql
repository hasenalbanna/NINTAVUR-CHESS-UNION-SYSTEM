-- NCU Tournaments — Publish Snapshot & Player Photos (DOWN / ROLLBACK)
-- Reverts tournaments_publish_profiles_up.sql cleanly (SQLite 3.35+ / D1).

DROP INDEX IF EXISTS idx_tn_players_email;

ALTER TABLE tn_tournaments DROP COLUMN published_at;
ALTER TABLE tn_tournaments DROP COLUMN published_snapshot_json;
ALTER TABLE tn_players DROP COLUMN photo_url;

ALTER TABLE backup_tn_tournaments DROP COLUMN published_at;
ALTER TABLE backup_tn_tournaments DROP COLUMN published_snapshot_json;
ALTER TABLE backup_tn_players DROP COLUMN photo_url;
