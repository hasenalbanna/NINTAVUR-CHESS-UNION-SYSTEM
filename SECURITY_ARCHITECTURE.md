# Nintavur Chess Union — Security Architecture & Hardening Guide

This document records the authentication, role-based access control, edge headers, and disaster-recovery protections implemented across **Nintavur Chess Union System** (`SYSTEM/`), the Frontend Static Worker (`nintavur-chess-union`), the API Edge Worker (`SYSTEM/cloudflare-api/src/index.js`), and Cloudflare D1 (`nintavur-chess-union-db`).

---

## 1. Frontend & Session Hardening (`securityGuard.js`, `state.js`, `cloudflareService.js`, `main.js`)
- **Zero Plaintext Passwords (`PBKDF2-SHA256`):**
  - Staff and member credentials use native Web Crypto **PBKDF2-SHA256** (`100,000` iterations, 16-byte random salt, 256-bit key) with constant-time comparison.
  - Raw passwords and `passwordHash` fields are stripped from session state.
  - **Password Policy:** Minimum `8` characters (`8–128`) enforced on account creation, resets, and self-service changes.
- **`sessionStorage`-Only Auth & JWT:**
  - Active session and Cloudflare JWT (`ncu_cf_jwt`) live in `sessionStorage` so tokens clear automatically when the browser session closes.
- **10-Hour Shift Lifetime & Tamper-Evident Session Signature (`_sig`):**
  - Sessions enforce a `10`-hour expiry timestamp and cryptographic integrity check (`_sig`) so tampering with roles or permissions in DevTools invalidates the session.
- **15-Minute Idle Auto-Logout & Brute-Force Lockout:**
  - `startIdleMonitor()` warns at `14` minutes and forces sign-out at `15` minutes idle; `5` failed login attempts lock an account for `5` minutes.
- **Cross-Tab Logout & Fail-Closed Permissions:**
  - `logoutUser()` clears sensitive collections, rotates state, and broadcasts logout across open tabs via `BroadcastChannel`. `hasPermission()` and `can()` fail closed (`false`) when unauthenticated.

---

## 2. Role-Based Access Control (`SYSTEM/src/utils/permissions.js` & `state.js`)
- **9 Role Presets:** `admin`, `manager`, `coach`, `cashier`, `stock_keeper`, `accountant`, `custom`, `viewer`, `student`.
- **20 System Pages & 23 Fine-Grained Actions** enforced centrally across `hasPermission()` and `store.can(action)`.
- **Coach & Student Portal Isolation:**
  - **Students & Coaches** are restricted strictly to **3 pages** (`student_portal`/`coach_portal`, `ncu_shopping`, `feedback_chat`) across desktop sidebar, mobile header, mobile footer, hash router, and `/api/sync/bootstrap`.
  - **Coaches** may view their branch students and student attendance details in **read-only mode** (`CoachPortalView.js` / `CustomersView.js`)—never Delete, Edit, Archive, Record Payment, Message Parent, or `View as Student`.
  - **Self-Service Hardening (`/api/portal/profile`):** Coaches and Students can only update their own photo (`photoUrl`), personal contact (`phone`, `whatsapp`/`whatsappPhone`, `bio`), and hero card gradient (`heroGradient`), and submit official Name Change Requests (`POST /api/portal/name-request`) for Admin approval.
- **Anti-Lockout Safeguards:** Admins cannot delete or demote their own active root account or the last active Administrator.

---

## 3. Edge Security Headers (`SYSTEM/public/_headers`)
- Strict `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'self'`, `connect-src` scoped to `'self'`, `*.workers.dev`, Google OAuth, and Turnstile)
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-Frame-Options: SAMEORIGIN` (`DENY` on API Worker)
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`

---

## 4. Cloudflare Worker & D1 Security (`SYSTEM/cloudflare-api/`)
- **Strict CORS Allowlist (`ALLOWED_ORIGINS`)** & **Sri Lanka (`LK`) Edge Geo-Fence (`GEO_ALLOW_COUNTRIES`)**.
- **Scanner Path Blocker (`403`):** Blocks `/.env`, `/.git`, `/wp-admin`, `.sql`, `.bak`, `.zip`, logging probes into `security_events`.
- **D1 IP Rate Limiting (`rate_limits`):** `12` auth requests / `10` min per IP, `5`-attempt email lockout, `60` batch sync calls / `10` min per IP (`4 MB` / `250`-op cap), `40` self-service profile updates / `10` min.
- **Live JWT Verification (`requireAuth`):** Verifies `HMAC-SHA256` signature AND queries `users.active = 1` in D1 on every protected call for instant revocation.
- **Google OAuth Allowlist (`POST /api/auth/google`):** Validates `aud === env.GOOGLE_CLIENT_ID`, `email_verified === 'true'`, and `allow_google = 1 AND active = 1` in D1.
- **Scoped Sync & Write Protection:** `coach` and `student` accounts receive only role-scoped bootstrap records and return `403` on raw `/api/sync/batch` writes.
- **Automated Nightly + On-Demand D1 Backups:** Nightly cron (`0 20 * * *` / `01:30 AM` Sri Lanka Time) + `/api/backup/run`, `/api/backup/snapshots`, `/api/backup/restore` retaining the latest `14` SQLite snapshots.
