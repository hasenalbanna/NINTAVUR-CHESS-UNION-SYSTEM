# ♟️ NINTAVUR CHESS UNION — MASTER SYSTEM GUIDE & AGENT PROTOCOL

> **CRITICAL DIRECTIVE FOR ALL AI AGENTS:**  
> Read this document completely before proposing or applying ANY code modifications.  
> This application is the standalone, offline-first Management, POS, Inventory, Quotation & Billing Suite for **Nintavur Chess Union**. It is **100% isolated** from Pro Knights Chess Academy and all external/legacy projects.

---

## 1. 🔒 Complete Project & Database Isolation Rules

1. **100% ISOLATED STORAGE & CLOUDFLARE BINDINGS:**
   - **IndexedDB:** `nintavur_chess_union_v1_db`
   - **LocalStorage / BroadcastChannel Prefix:** `ncu__`
   - **Creators Media IndexedDB:** `ncu_creators_media_v1`
   - **Cloudflare Keys:** `ncu_cf_worker_url`, `ncu_cf_google_client_id`, `ncu_cf_jwt`
   - **NEVER** connect this project to `pro-knights-chess-academy-db` (`1f962397-a2ca-4ba6-8621-bcb4ea8cffe1`) or any other club's Cloudflare Worker / D1 database.
2. **DEFAULT ADMIN ACCOUNT:**
   - Primary Root Admin: `admin@nintavurchess.lk` (`Nintavur Chess Admin`, default initial D1 password: `NintavurChess#2026!`).
3. **NO MOCKUP DATA IN PRODUCTION:**
   - All `RESTORED_*` datasets in `SYSTEM/src/store/restoredDefaults.js` remain `[]`.

---

## 2. 🛠️ Development & Build Commands

Inside `E:\1.PROFESSIONAL APPLICATIONS\NINTAVUR CHESS UNION SYSTEM\SYSTEM`:
```powershell
& "C:\Program Files\nodejs\npm.cmd" run dev
```
- Local URL: `http://localhost:5185/`

```powershell
& "C:\Program Files\nodejs\npm.cmd" run build
```
- Always verify `npm run build` exits with code `0` after any code changes.

---

## 3. ☁️ Deploying Nintavur Chess Union to Its Own Cloudflare Setup

1. Create a **new** D1 database: `wrangler d1 create nintavur-chess-union-db --location=apac`
2. Put the **new** `database_id` into `SYSTEM/cloudflare-api/wrangler.toml`.
3. Apply schema: `wrangler d1 execute nintavur-chess-union-db --remote --file=schema.sql --yes`
4. Set `JWT_SECRET`: `wrangler secret put JWT_SECRET --config wrangler.toml`
5. Deploy API Worker (`wrangler deploy --config wrangler.toml`) and Frontend (`npm run build; wrangler deploy`), wiring `SYSTEM/.env.production` (`VITE_CF_WORKER_URL` and optional `VITE_GOOGLE_CLIENT_ID`).

---

## 4. 📦 GitHub Repository & Continuous Sync Rule

- **Official GitHub Remote (`origin`):** `https://github.com/hasenalbanna/NINTAVUR-CHESS-UNION-SYSTEM.git`
- **Mandatory Workflow:** After verifying any set of local code/config changes (`npm run build` exits `0`), stage, commit, and `git push origin main` so the GitHub repository stays up to date with every change.
