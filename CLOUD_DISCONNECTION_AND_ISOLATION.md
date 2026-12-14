# Nintavur Chess Union — Cloud Isolation, Edge Architecture & Backup Audit

This document explains how **Nintavur Chess Union System** (`SYSTEM/`) runs on its own dedicated Cloudflare edge infrastructure while staying **100% isolated** from external legacy systems.

---

## 1. Complete Cloud Isolation & Legacy Disconnection (`firebaseService.js`)

- All legacy Firebase dependencies in `SYSTEM/src/store/firebaseService.js` are replaced with non-connecting offline stubs (`firebaseConfig = null`, `isConnected = false`) so the application never connects to or syncs with any external Firebase project.
- Live cloud persistence operates exclusively through `SYSTEM/src/store/cloudflareService.js` connected to the dedicated **Nintavur Chess Union** edge endpoints:
  - **Frontend Worker:** `https://nintavur-chess-union.nintavurchessunion.workers.dev`
  - **API Worker:** `https://nintavur-chess-union-api.nintavurchessunion.workers.dev`
  - **D1 Database:** `nintavur-chess-union-db` (`SYSTEM/cloudflare-api/wrangler.toml`)

---

## 2. GitHub Repository Synchronization

- **Git Remote (`origin`):** `https://github.com/hasenalbanna/NINTAVUR-CHESS-UNION-SYSTEM.git` (branch `main`).
- All code and documentation updates verified via `npm run build` are committed and pushed exclusively to this repository.

---

## 3. Offline-First Local Storage & Disaster Recovery (`state.js`)

The **Data & Backup** tab (`Settings → Data & Backup`) pairs client-side resilience with Cloudflare D1 nightly backups:

1. **Tier 1 — Main Local DB:** Browser **IndexedDB** (`nintavur_chess_union_v1_db`, store `erp_documents`), `ncu_creators_media_v1` for Creators media, and `ncu__` prefix for `localStorage`.
2. **Tier 2 — Local Replica & Snapshots:** Auto-mirrored locally for instant recovery (`store.restoreFromReplica()`, `store.restoreFromSnapshot()`).
3. **Tier 3 — Cloudflare D1 Nightly Snapshots:** Automated nightly cron (`0 20 * * *`) + on-demand SQLite backups via `/api/backup/run` & `/api/backup/restore` (retaining 14 latest snapshots in D1).
4. **Manual JSON Export / Import:** Full local JSON backup download & restore directly from Settings.

---

## 4. Legacy Sanitization & Root Admin

- `sanitizeLegacyAccountsAndSettings()` in `SYSTEM/src/store/state.js` strips any stray legacy email accounts or branding if imported from old archives.
- Primary root administrator account: `admin@nintavurchess.lk` (`Nintavur Chess Admin`).
