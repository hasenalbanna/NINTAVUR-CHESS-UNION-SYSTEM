# ♟️ NINTAVUR CHESS UNION — SYSTEM AGENT PROTOCOL & ENGINEERING GUIDE

> **CRITICAL DIRECTIVE FOR ALL AI AGENTS:**  
> Read this document completely before proposing or applying ANY code modifications inside `SYSTEM/`.  
> This application is the standalone, offline-first Academy Management, 3D Campus, POS, Inventory, Attendance & Portal Suite for **Nintavur Chess Union**. It is **100% isolated** from external or legacy systems.

---

## 1. 🔒 Complete Project & Database Isolation Rules

1. **100% ISOLATED STORAGE & CLOUDFLARE BINDINGS:**
   - **IndexedDB:** `nintavur_chess_union_v1_db`
   - **LocalStorage / BroadcastChannel Prefix:** `ncu__`
   - **Creators Media IndexedDB:** `ncu_creators_media_v1`
   - **Cloudflare Keys:** `ncu_cf_worker_url`, `ncu_cf_google_client_id`, `ncu_cf_jwt`
   - **Dedicated D1 Database:** `nintavur-chess-union-db` (`SYSTEM/cloudflare-api/wrangler.toml`)
   - **NEVER** connect this project to any external or other academy's Cloudflare Worker, D1 database, or Firebase project.
2. **NO MOCKUP DATA IN PRODUCTION:**
   - All `RESTORED_*` datasets in `SYSTEM/src/store/restoredDefaults.js` remain `[]`.
3. **SOFT DELETIONS & SETTINGS PRESERVATION:**
   - Deletions through the UI use **Recycle Bin** soft deletes and tombstones (`deletedIds: "<prefix>:<id>" -> "D|ISO"`).
   - **NEVER** wipe live collections (`orders`, `customers`, `products`, `branches`, `coaches`, `attendanceSessions`, `classSchedules`) or overwrite `store.settings` without merging (`{ ...(store.settings || {}), ...(newSettings || {}) }`).
4. **STRICT RBAC & PORTAL ISOLATION:**
   - Students & Coaches may only access their 3 portal views (**Profile**, **NCU Shopping**, **Feedback & Chat**). Coaches may inspect branch student attendance in read-only mode only (never Edit, Delete, Archive, Fees, Parent Chat, or `View as Student`).
   - Enforce permissions both in frontend (`permissions.js`, `state.js`) and server-side (`cloudflare-api/src/index.js`).

---

## 2. 🗺️ Key Application Modules (`SYSTEM/`)

| File Path | Core Purpose |
|---|---|
| `src/main.js` | Application bootstrap, hash router, read-only guard & mobile bottom nav |
| `src/store/state.js` | Reactive store, IndexedDB persistence, tombstones, D1 sync & audit logs |
| `src/store/cloudflareService.js` | Cloudflare Workers REST & auth client |
| `cloudflare-api/src/index.js` | Cloudflare Edge API, JWT/Google OAuth, role-scoped bootstrap & D1 snapshots |
| `src/utils/permissions.js` | Central RBAC definitions (roles, pages & fine-grained action guards) |
| `src/utils/portalAnalytics.js` | Paired bar charts, KPI strips, recent activity & calendar heatmaps |
| `src/utils/profileSelfService.js` | Unified Portal Settings, gradient picker, interactive Crop & Fit & name requests |
| `src/components/BranchesCoachesView.js` | Branches, Coach cards, transfer checklists, table attendance & payroll |
| `src/components/CoachProfileSection.js` | Coach 360 profile, Coach Attendance charts & From–To class attendance |
| `src/components/CustomersView.js` | Students directory, 360° Student profile & Monthly Fee Tracker |
| `src/components/CoachPortalView.js` | Dedicated Coach portal & Read-Only Student Attendance modal |
| `src/components/StudentPortalView.js` | Dedicated Student portal & class schedule view |
| `src/components/NcuShoppingView.js` | Boutique storefront with WhatsApp order dispatch (`+94 76 112 3832`) |
| `src/components/FeedbackChatView.js` | Feedback, suggestions & 2-way Admin–Member live chat |
| `src/components/Warehouse3DScene.js` | Interactive Three.js 3D NCU campus & 5-floor leadership tower |

---

## 3. 🛠️ Development, Build & Deployment Commands

Inside `E:\1.PROFESSIONAL APPLICATIONS\NINTAVUR CHESS UNION SYSTEM\SYSTEM`:

```powershell
# Start Vite dev server (http://localhost:5185/)
& "C:\Program Files\nodejs\npm.cmd" run dev

# Build production bundle (must exit 0)
& "C:\Program Files\nodejs\npm.cmd" run build

# Deploy Frontend Static Worker
npx wrangler deploy
```

Inside `E:\1.PROFESSIONAL APPLICATIONS\NINTAVUR CHESS UNION SYSTEM\SYSTEM\cloudflare-api`:

```powershell
# Deploy API Worker
npx wrangler deploy --config wrangler.toml
```

---

## 4. 📦 GitHub Repository & Sync Workflow

- **Official GitHub Remote (`origin`):** `https://github.com/hasenalbanna/NINTAVUR-CHESS-UNION-SYSTEM.git` (`main`)
- After any verified code or documentation changes (`npm run build` exits `0`), stage, commit, and `git push origin main`.
