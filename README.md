# ♟️ NINTAVUR CHESS UNION — Academy Management, 3D Campus, Billing & Member Portal System

> **Standalone Management, 3D Campus, POS, Fee Billing, Attendance, Tournament & Portal Suite for Nintavur Chess Union**  
> **Live Application:** [nintavur-chess-union.nintavurchessunion.workers.dev](https://nintavur-chess-union.nintavurchessunion.workers.dev)  
> **Cloudflare API Worker:** [nintavur-chess-union-api.nintavurchessunion.workers.dev](https://nintavur-chess-union-api.nintavurchessunion.workers.dev)  
> **Repository:** [hasenalbanna/NINTAVUR-CHESS-UNION-SYSTEM](https://github.com/hasenalbanna/NINTAVUR-CHESS-UNION-SYSTEM)

---

## 📖 System Overview

**Nintavur Chess Union System** is an offline-first, edge-backed academy management platform built with **Vite + Vanilla JavaScript**, **Three.js**, and **Cloudflare Workers + D1 SQLite**. It unifies academy administration, 3D campus visualization, face-to-face table attendance, FIDE rating tracking, monthly fee billing & POS, chess merchandise shopping, and role-scoped portals for **Admins**, **Coaches**, and **Students**.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Browser (Desktop & Mobile PWA-Ready)"]
        UI["Modular Vanilla JS Views & Design System"]
        Three["Three.js Interactive 3D Campus (Warehouse3DScene.js)"]
        Store["Reactive Store (SYSTEM/src/store/state.js)"]
        IDB["IndexedDB (nintavur_chess_union_v1_db)"]
        LS["localStorage & BroadcastChannel (ncu__)"]
    end

    subgraph Cloudflare ["Cloudflare Edge Infrastructure"]
        Pages["Static Assets Worker (nintavur-chess-union)"]
        API["Edge REST & Auth Worker (nintavur-chess-union-api)"]
        D1["Cloudflare D1 SQLite (nintavur-chess-union-db)"]
        Cron["Nightly Cron Snapshots (0 20 * * *)"]
    end

    UI <--> Store
    Three <--> Store
    Store <--> IDB
    Store -.-> LS
    UI <-- Edge HTTPS --> Pages
    Store <-- JWT / Google OAuth + Batch Sync --> API
    API <--> D1
    Cron --> D1
```

---

## ✨ Core Modules & Capabilities

### 1. Academy Dashboard & 3D Campus (`DashboardView.js`, `Warehouse3DScene.js`)
- **3D Interactive Campus:** Grass-floored Nintavur Chess Union grounds featuring a transparent 5-floor **Leadership & Coaching Tower** alongside left-side branch display walls showing branch rosters, contact details, and attendance percentages.
- **Live KPIs & Fee Revenue Velocity:** Real-time active student counts, branch & coach totals, today's receipts, fee dues, and monthly collection charts.

### 2. Branches, Coaches & Table Attendance (`BranchesCoachesView.js`, `CoachProfileSection.js`)
- **Branch Management & Staff/Student Transfer:** Create or edit academy branches, automatically spawn dedicated 3D branch walls, and search/select existing coaches and students from other branches to assign them to a new branch.
- **Face-to-Face Chess Table Attendance:** Mark scheduled classes and special targeted classes (`Present`, `Absent`, `Late`) with configurable daily hours (`default 2h/day`), monthly branch hour targets, and attendance logs.
- **Coach Profiles, Attendance Charts & Admin Payroll:** Individual luxury Coach cards and profiles featuring `Coach Attendance Chart` visualizations, scheduled class day tracking (`Marked` vs `Not Marked`, `From–To` time, subject taught), and admin-defined monthly payroll (`1000` editable default base salary).

### 3. Students CRM & 360° Student Profiles (`CustomersView.js`, `StudentProfileComponents.js`)
- **Student Directory:** Instant search by name, partial letters, Student No, phone, or FIDE ID; branch/batch/fee status filters; card & table views; Super-Admin guarded soft deletion to Recycle Bin.
- **360° Student Profile:** Overview KPI strip, attendance ring, ELO breakdown bars, FIDE rating sync & tournament tracking, interactive **Monthly Fee Tracker** (Paid / Free / Due / Frozen Ice status, add previous months, PIN `1234` protection on paid-record edits), and interactive image crop & fit on student photos.

### 4. Dedicated Coach & Student Portals (`CoachPortalView.js`, `StudentPortalView.js`)
- **Strict 3-Page Scope:** Coach and Student logins access only **Profile**, **NCU Shopping**, and **Feedback & Chat** across desktop sidebar, icon-only mobile top bar, and mobile bottom navigation footer (with URL hash & server-side D1 bootstrap enforcement).
- **Self-Service `Settings` Modal (`profileSelfService.js`):** Profile photo upload with interactive **Crop & Fit** (drag, zoom, fit whole image, fill frame, rotate 90°), personal contact & bio updates, **Hero Card Gradient Colour Picker** (8 presets + custom 2-color picker), and **Name Change Requests** sent to Admin for approval.
- **Analytics & Activity Heatmaps (`portalAnalytics.js`):** 5-tile KPI strip, Branch/Academy comparison charts, and 20–52 week Daily Activity Heatmaps (Coach heatmap starts from the first class started in that branch).
- **Read-Only Student Attendance for Coaches:** Coaches can inspect their branch students and full attendance breakdown/session history without access to delete, edit, archive, mark fees, message parents, or `View as Student`.

### 5. NCU Shopping, Feedback & Chat, POS & Operations
- **NCU Shopping (`NcuShoppingView.js`):** Live inventory catalog with full-HD product images, category filters, and direct pre-filled WhatsApp inquiry/order links (`+94 76 112 3832`).
- **Feedback, Suggestions & Admin Chat (`FeedbackChatView.js`):** Two-way threaded messaging between Students/Coaches and Administration with sender metadata, timestamps, filters, and resolution tracking.
- **POS Billing, Invoices, Quotations, Inventory & Tournaments:** Monthly fee billing, A4/thermal invoices, PDF export, quotations, stock & purchase management, Swiss tournament pairings, and Activity & Adoption telemetry.

---

## 📁 Repository Structure

```text
NINTAVUR CHESS UNION SYSTEM/
├── AGENTS.md                            # Master AI agent isolation & workflow protocol
├── README.md                            # System architecture & documentation
├── SECURITY_ARCHITECTURE.md             # Auth, RBAC, edge headers & D1 security guide
├── CLOUD_DISCONNECTION_AND_ISOLATION.md # Legacy cloud isolation & D1 storage audit
├── docs/                                # Supporting project notes & audits
└── SYSTEM/                              # Application root (Vite + Cloudflare Workers)
    ├── index.html                       # Entry shell & branding metadata
    ├── package.json                     # Build scripts & dependencies
    ├── wrangler.jsonc                   # Frontend static assets Worker config
    ├── cloudflare-api/                  # Edge REST API Worker & D1 schema
    │   ├── src/index.js                 # Worker router, JWT/OAuth, FIDE proxy & scoped sync
    │   ├── schema.sql                   # Cloudflare D1 SQLite tables
    │   └── wrangler.toml                # API Worker bindings & D1 database ID
    ├── public/                          # Logos, icons & _headers security policies
    └── src/
        ├── main.js                      # App bootstrap, router & mobile bottom nav
        ├── components/                  # Views, modals & 3D arena scenes
        ├── store/                       # State store, Cloudflare client & defaults
        ├── styles/                      # Design system CSS & responsive themes
        └── utils/                       # RBAC, metrics, portal analytics & helpers
```

---

## 🛠️ Local Development & Build

Inside `SYSTEM/`:

```powershell
# Start local development server (http://localhost:5185/)
& "C:\Program Files\nodejs\npm.cmd" run dev

# Build production bundle (verifies exit code 0)
& "C:\Program Files\nodejs\npm.cmd" run build
```

---

## ☁️ Cloudflare Workers & D1 Deployment

1. Configure Cloudflare D1 in `SYSTEM/cloudflare-api/wrangler.toml` (`database_name = "nintavur-chess-union-db"`).
2. Apply schema if setting up a fresh D1 instance:
   ```powershell
   npx wrangler d1 execute nintavur-chess-union-db --remote --file=schema.sql --yes
   ```
3. Configure secrets (`JWT_SECRET`, `INITIAL_ADMIN_PASSWORD`, optional `GOOGLE_CLIENT_ID`) and deploy the API Worker:
   ```powershell
   npx wrangler deploy --config wrangler.toml
   ```
4. Build and deploy the Frontend Assets Worker from `SYSTEM/`:
   ```powershell
   & "C:\Program Files\nodejs\npm.cmd" run build
   npx wrangler deploy
   ```

---

## 🔒 Security & Isolation Summary

- **100% Isolated Data Plane:** Uses dedicated IndexedDB (`nintavur_chess_union_v1_db`), `ncu__` local storage prefix, and dedicated Cloudflare D1 (`nintavur-chess-union-db`).
- **Role-Based Access Control:** Admin, Manager, Coach, Cashier, Stock Keeper, Accountant, Viewer, Custom, and Student presets enforced both in UI routing (`SYSTEM/src/utils/permissions.js`) and server-side on `/api/sync/bootstrap`, `/api/sync/batch`, and `/api/portal/*` (`SYSTEM/cloudflare-api/src/index.js`).
- **Session & Password Hardening:** `PBKDF2-SHA256` password hashing (`100,000` iterations), `HMAC-SHA256` JWTs verified live against D1 `users.active`, Sri Lanka edge geo-fence, IP rate limiting, and nightly automated D1 backups.

---

*Maintained for **Nintavur Chess Union** — Academy Operations, Coaching & Member Portal Suite.*
