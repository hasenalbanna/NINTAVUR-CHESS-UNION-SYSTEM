-- NCU Tournament Hosting v2 - Safe Additive Migration
-- Adds Open/Category mode, age categories, arbiters, awards, public visibility,
-- player contact details, and category tags on games. Safe to run on existing live DB.

ALTER TABLE tn_tournaments ADD COLUMN tournament_mode TEXT NOT NULL DEFAULT 'open';
ALTER TABLE tn_tournaments ADD COLUMN categories_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE tn_tournaments ADD COLUMN arbiters_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE tn_tournaments ADD COLUMN awards_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE tn_tournaments ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;

ALTER TABLE tn_players ADD COLUMN category TEXT DEFAULT '';
ALTER TABLE tn_players ADD COLUMN phone TEXT DEFAULT '';
ALTER TABLE tn_players ADD COLUMN email TEXT DEFAULT '';

ALTER TABLE tn_games ADD COLUMN category TEXT DEFAULT '';

ALTER TABLE backup_tn_tournaments ADD COLUMN tournament_mode TEXT NOT NULL DEFAULT 'open';
ALTER TABLE backup_tn_tournaments ADD COLUMN categories_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE backup_tn_tournaments ADD COLUMN arbiters_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE backup_tn_tournaments ADD COLUMN awards_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE backup_tn_tournaments ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;

ALTER TABLE backup_tn_players ADD COLUMN category TEXT DEFAULT '';
ALTER TABLE backup_tn_players ADD COLUMN phone TEXT DEFAULT '';
ALTER TABLE backup_tn_players ADD COLUMN email TEXT DEFAULT '';

ALTER TABLE backup_tn_games ADD COLUMN category TEXT DEFAULT '';
