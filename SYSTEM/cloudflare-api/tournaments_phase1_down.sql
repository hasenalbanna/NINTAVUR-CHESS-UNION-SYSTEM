-- NCU Tournaments — Phase 1 Reversible Migration (DOWN / ROLLBACK)
-- Reverts all schema changes added by tournaments_phase1_up.sql.
-- NOTE: Requires SQLite 3.35+ (supported by Cloudflare D1).

DROP INDEX IF EXISTS idx_tn_audit_t;
DROP TABLE IF EXISTS tn_audit_logs;

ALTER TABLE tn_tournaments DROP COLUMN one_prize_per_player;
ALTER TABLE tn_tournaments DROP COLUMN revised_at;
ALTER TABLE tn_tournaments DROP COLUMN revised_note;

ALTER TABLE backup_tn_tournaments DROP COLUMN one_prize_per_player;
ALTER TABLE backup_tn_tournaments DROP COLUMN revised_at;
ALTER TABLE backup_tn_tournaments DROP COLUMN revised_note;
