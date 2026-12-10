# Nintavur Chess Union — Security Architecture & Hardening Guide

This document records the security, access-control, data-integrity, and disaster-recovery protections implemented across the **Nintavur Chess Union** frontend (`SYSTEM/`), Cloudflare Workers static assets edge headers (`SYSTEM/public/_headers`), Cloudflare Worker API (`SYSTEM/cloudflare-api/src/index.js`), and Cloudflare D1 SQLite schema (`SYSTEM/cloudflare-api/schema.sql`).

> **Offline-First Mode Ready:** The application continues to run 100% locally via IndexedDB (`nintavur_chess_union_v1_db`) + `localStorage` (`ncu__`) until you connect your Cloudflare Worker / D1 instance.

---

## 1. Frontend & Session Hardening (`SYSTEM/src/utils/securityGuard.js`, `state.js`, `cloudflareService.js`, `main.js`)
- **Zero Plaintext Passwords (`PBKDF2-SHA256`):**
  - Default and staff passwords use native Web Crypto **PBKDF2-SHA256** (`100,000` iterations, 16-byte random salt, 256-bit key) with constant-time comparison (`verifyPasswordPbkdf2`).
  - Raw passwords and `passwordHash` fields are stripped from active session objects.
  - **Password Policy:** Minimum `8` characters (up to `128`) enforced on staff creation, admin password resets, and self-service password changes (`ChangePasswordModal.js`).
- **`sessionStorage`-Only Auth & JWT:**
  - Active user session (`pkca_current_user`) and Cloudflare Worker JWT (`pkca_cf_jwt`) are stored exclusively in `sessionStorage` (never `localStorage`), terminating automatically when the browser closes.
- **10-Hour Shift Lifetime & Tamper-Evident Session Signature (`_sig`):**
  - Every session includes a `10`-hour `sessionExpiresAt` timestamp and an integrity signature (`_sig`) bound to a per-tab cryptographic random nonce (`pkca_sec_nonce`). Tampering with `role`, `email`, or permissions in DevTools invalidates the session immediately.
- **15-Minute Idle Auto-Logout & 60-Second Countdown Banner:**
  - `startIdleMonitor()` tracks pointer, keyboard, scroll, and touch activity. At `14` minutes idle, a `#pkca-idle-warning-banner` countdown appears with **Stay Signed In** and **Sign Out Now**; at `15` minutes, it forces full logout.
- **Brute-Force Lockout (`5` Attempts -> `5` Minutes):**
  - Tracks consecutive failed logins per email (`pkca_login_guard_v1`) and locks the email for `5` minutes after `5` failed attempts.
- **Cross-Tab Logout & Fail-Closed Memory Wipe:**
  - `logoutUser()` wipes sensitive in-memory collections (`orders`, `products`, `customers`, `quotations`, `purchases`, `suppliers`, `payments`, `auditLogs`, `recycleBin`), clears tokens, and broadcasts `FORCE_LOGOUT` via `BroadcastChannel('pkca_security_bus')`.
  - `hasPermission()` and `can()` fail closed (`false`) whenever `currentUser` is null.

---

## 2. Role-Based Access Control (`SYSTEM/src/utils/permissions.js`)
- **8 Role Presets:** `admin`, `manager`, `coach`, `cashier`, `stock_keeper`, `accountant`, `custom`, `viewer`.
- **17 System Pages & 23 Fine-Grained Actions** enforced centrally across `hasPermission()` and `store.can(action)`.
- **Anti-Lockout Safeguards (`state.js` & Worker):** Prevents deleting your own signed-in account, demoting/deactivating your own active Admin role, or deleting/demoting the last remaining active Administrator.

---

## 3. Edge Headers (`SYSTEM/public/_headers`)
Configured for Cloudflare Pages:
- Strict `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'self'`, `connect-src` scoped to `'self'`, `*.workers.dev`, Google OAuth, and Turnstile)
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-Frame-Options: SAMEORIGIN` (`DENY` on Worker API)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin-allow-popups`
- `X-Robots-Tag: noindex, nofollow`

---

## 4. Cloudflare Worker & D1 Security (`SYSTEM/cloudflare-api/`)
- **Strict CORS Origin Lock (`ALLOWED_ORIGINS`)** & **Sri Lanka (`LK`) Edge Geo-Fence (`GEO_ALLOW_COUNTRIES`)**.
- **Scanner & Exploit Path Blocker (`403`):** Blocks `/.env`, `/.git`, `/wp-admin`, `/wp-login`, `/phpmyadmin`, `.sql`, `.bak`, `.zip`, etc. and logs to `security_events`.
- **D1 IP Rate Limits & Lockouts (`rate_limits`):** `12` auth requests / `10` min per IP, `5`-attempt email lockout (`5` min), `60` sync batches / `10` min per IP (`4 MB` / `250`-op cap), `10` manual snapshots / hr.
- **Live JWT Verification (`requireAuth`):** Verifies `HMAC-SHA256` signature (`10`h TTL) AND checks `users.active = 1` in D1 on every request for instant revocation.
- **Google OAuth Allowlist (`POST /api/auth/google`):** Verifies `aud === env.GOOGLE_CLIENT_ID`, `email_verified === 'true'`, and `allow_google = 1 AND active = 1` in D1.
- **Append-Only `auditLogs` & Collection Whitelist:** `ALLOWED_COLLECTIONS` & `ALLOWED_KV_KEYS` enforced on `/api/sync/batch`; `viewer` writes return `403`.
- **Automated Nightly + 1-Click SQL D1 Snapshots:** Cron `0 20 * * *` (`01:30 AM` Sri Lanka Time) + `/api/backup/run`, `/api/backup/snapshots`, `/api/backup/restore` (takes `pre-restore` snapshot first), retaining latest `14` snapshots.

---

## 5. Connecting Cloudflare Later (Quick Setup)
1. Create D1 database `nintavur-chess-union-db` and put its `database_id` in `SYSTEM/cloudflare-api/wrangler.toml`.
2. Apply schema: `npx wrangler d1 execute nintavur-chess-union-db --remote --file=schema.sql`.
3. Set secrets in `SYSTEM/cloudflare-api`:
   - `npx wrangler secret put JWT_SECRET`
   - `npx wrangler secret put INITIAL_ADMIN_PASSWORD`
   - *(Optional)* `npx wrangler secret put GOOGLE_CLIENT_ID`
   - *(Optional)* `npx wrangler secret put TURNSTILE_SECRET`
4. Deploy Worker (`npx wrangler deploy`) and Cloudflare Pages (`SYSTEM/dist`).
