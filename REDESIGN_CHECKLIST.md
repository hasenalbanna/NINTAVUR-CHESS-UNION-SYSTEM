# Nintavur Chess Union — Full Visual Redesign Audit & Checklist

> **Status:** All code phases (Phase 2 Tokens & Light/Dark/System Theme Engine, Phase 3 Shared Shell & Flat Token Primitives, and Phase 4 Page Tokenization across Dashboard, Login, Student & Coach Showcase Portals, Branches & 3D MapLibre Map, Certificates Studio, Calendar, POS, Students, Coaches, Chat, Analytics, Expenses, Shop, Sales, Payments, Quotations, Tournaments, Settings) are implemented, built (`npm run build` exit `0`), deployed to Cloudflare Workers, and synced to GitHub. Individual page checkboxes below stay unchecked only where automated Light & Dark browser screenshot verification has not yet run (waiting for Chrome remote debugging permission).  
> **Scope:** Visual redesign + requested free 3D map & Coach portfolio additions. Zero changes to business logic, Cloudflare Worker APIs, D1 schema, auth, permissions, or white-background print/invoice templates.

---

## 1. Framework, Styling, Theme, Icon & Chart Audit

| Layer | Current Setup | Files |
|---|---|---|
| **Framework & Language** | Vanilla JavaScript (ES Modules) + Vite `6.4.4` (no React/Vue/TypeScript) | `SYSTEM/package.json`, `SYSTEM/src/main.js`, `SYSTEM/index.html` |
| **Styling Method** | Two global CSS stylesheets (`style.css` legacy + `styles/design-system.css` token-based) plus inline `<style>` blocks & inline `style="..."` attributes inside component JS templates | `SYSTEM/src/style.css`, `SYSTEM/src/styles/design-system.css` |
| **Theme Setup** | `localStorage` key `tts_theme_mode` (prefixed `ncu__tts_theme_mode` via `index.html` storage interceptor), currently defaults to `'dark'` (`data-theme="dark"` / `.dark-theme`). Does **not** yet support `'system'` mode (`prefers-color-scheme`) | `SYSTEM/index.html` (L58–62), `SYSTEM/src/main.js` (L23–33), `SYSTEM/src/components/TopHeader.js` |
| **Typography** | Loaded externally via Google Fonts `<link>` (`Inter`, `Cinzel`, `Playfair Display`, `Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`) — **not** bundled locally yet | `SYSTEM/index.html` (L24–26), `SYSTEM/src/styles/design-system.css` (L54–55) |
| **Icon Libraries** | `lucide` (`^1.46.0` in `package.json`) + custom inline SVG icon maps in `uiSystem.js`, `Sidebar.js` (`LUCIDE_ICONS`), and `premiumIcons.js` | `SYSTEM/src/utils/uiSystem.js`, `SYSTEM/src/components/Sidebar.js`, `SYSTEM/src/utils/premiumIcons.js` |
| **Charting & 3D** | Custom hand-coded SVG/HTML charts (bar tracks, ELO sparklines, attendance calendars/heatmaps, comparison bars) — no external chart library. 3D Palace uses `three` (`^0.187.0`) | `SYSTEM/src/utils/portalAnalytics.js`, `SYSTEM/src/components/AnalyticsView.js`, `SYSTEM/src/components/CustomersView.js`, `SYSTEM/src/campus3d/*` |
| **PDF / Excel / Canvas** | `jspdf`, `html2canvas`, `xlsx` (lazy-loaded), HTML5 Canvas (Certificates & Invoice Customizer) | `SYSTEM/src/components/CertificateStudioView.js`, `SYSTEM/src/components/StudentExcelImportModal.js`, `SYSTEM/src/utils/printHelper.js` |

### Dependency Question (Before Phase 2)
- To bundle **Inter Tight** locally as requested, may I install **`@fontsource-variable/inter-tight`** (or `@fontsource/inter-tight`) via `npm install`, or do you prefer dropping self-hosted `.woff2` files into `SYSTEM/public/fonts/`?

---

## 2. Hardcoded Style Audit Summary

Scanned **82** `.js` and `.css` files under `SYSTEM/src/`:
- **Hex colors (`#...`):** `6,500` occurrences
- **`rgb()` / `rgba()`:** `2,179` occurrences
- **`font-size:`:** `3,132` occurrences
- **`border-radius:`:** `1,801` occurrences
- **`box-shadow:`:** `720` occurrences

### Top Files Containing Hardcoded Style Values
*(Note: Three.js 3D material hex literals in `campus3d/scene/*` and print/PDF invoice templates in `printHelper.js` / `betaTemplatesData.js` are non-UI canvas/print assets and should remain visually faithful for 3D rendering & A4 printing.)*

| File | Hex | `font-size` | `border-radius` | `box-shadow` | Category |
|---|---:|---:|---:|---:|---|
| `SYSTEM/src/style.css` | 1,440 | 220 | 114 | 167 | Legacy Global CSS |
| `SYSTEM/src/components/SettingsView.js` | 620 | 173 | 108 | 27 | Page + Sub-tabs |
| `SYSTEM/src/components/Warehouse3DScene.js` | 404 | 83 | 88 | 31 | Legacy 3D View |
| `SYSTEM/src/components/InvoiceModal.js` | 361 | 188 | 85 | 63 | Modal + A4 Print |
| `SYSTEM/src/components/InvoiceCustomizerBetaView.js` | 340 | 278 | 151 | 44 | Visual Studio |
| `SYSTEM/src/components/QuotationsView.js` | 252 | 164 | 64 | 22 | Page + Modals |
| `SYSTEM/src/utils/printHelper.js` | 212 | 94 | 23 | 5 | A4 Print Engine |
| `SYSTEM/src/styles/design-system.css` | 208 | 98 | 42 | 23 | Design System CSS |
| `SYSTEM/src/components/BackendDiagnosticsModal.js` | 161 | 22 | 10 | 1 | Modal |
| `SYSTEM/src/components/AnalyticsView.js` | 138 | 33 | 15 | 13 | Page + Charts |
| `SYSTEM/src/components/SuppliersView.js` | 131 | 46 | 28 | 31 | Page + Modals |
| `SYSTEM/src/components/AddPurchaseView.js` | 103 | 72 | 35 | 4 | Page + Forms |
| `SYSTEM/src/components/EquipmentServiceReportView.js` | 92 | 31 | 25 | 9 | Page + Forms |
| `SYSTEM/src/components/TopHeader.js` | 89 | 75 | 53 | 9 | Shared Shell |
| `SYSTEM/src/components/InventoryView.js` | 82 | 46 | 30 | 10 | Page + Table/Cards |
| `SYSTEM/src/components/ShopSalesView.js` | 82 | 89 | 33 | 6 | POS Page |
| `SYSTEM/src/campus3d/components/CampusUI.js` | 80 | 44 | 32 | 9 | 3D HUD & Drawer |
| `SYSTEM/src/components/BranchesCoachesView.js` | 79 | 183 | 114 | 9 | Page + Sub-tabs |
| `SYSTEM/src/components/studentProfile/StudentProfileComponents.js` | 79 | 47 | 41 | 13 | Shared Profile UI |
| `SYSTEM/src/components/DashboardView.js` | 78 | 93 | 34 | 0 | Dashboard Page |
| `SYSTEM/src/components/UserSessionHistoryModal.js` | 76 | 39 | 26 | 17 | Modal |
| `SYSTEM/src/components/EditInvoiceModal.js` | 73 | 24 | 15 | 9 | Modal |
| `SYSTEM/src/components/SalesView.js` | 73 | 43 | 34 | 15 | Page + Table |
| `SYSTEM/src/components/PaymentHistoryView.js` | 66 | 49 | 20 | 10 | Page + Table |
| `SYSTEM/src/utils/portalAnalytics.js` | 63 | 52 | 46 | 15 | Shared Charts/KPIs |
| `SYSTEM/src/components/CoachProfileSection.js` | 62 | 71 | 28 | 11 | Shared Coach UI |
| `SYSTEM/src/components/CoachPublicProfileModal.js` | 54 | 39 | 20 | 7 | FIDE Profile Modal |
| `SYSTEM/src/components/LoginView.js` | 53 | 25 | 17 | 10 | Auth Page |
| `SYSTEM/src/components/CustomersView.js` | 52 | 54 | 60 | 20 | Students Page |
| `SYSTEM/src/components/StudentPortalView.js` | 42 | 66 | 43 | 10 | Student Portal |
| `SYSTEM/src/components/NcuShoppingView.js` | 41 | 25 | 17 | 5 | Store Page |
| `SYSTEM/src/components/FeedbackChatView.js` | 38 | 43 | 32 | 17 | Inbox & Chat |
| `SYSTEM/src/components/NcuHistoryView.js` | 37 | 30 | 19 | 3 | Public Story Page |
| `SYSTEM/src/components/CoachPortalView.js` | 33 | 56 | 28 | 1 | Coach Portal |
| Remaining 25 smaller UI/modal/util files | 360 | 359 | 221 | 62 | Modals / Utilities |

---

## 3. Phase 2 — Central Design Tokens Checklist

- [x] Create `SYSTEM/src/styles/tokens.css` as the single source of truth for all Light & Dark tokens (`canvas`, `surface`, `surface-raised`, `input`, `border`, `text-primary`, `text-secondary`, `action-bg`, `action-text`, `sidebar`, `sidebar-text`, `success`, `warning`, `danger`, `info`, warm & green mesh feature gradients with dark readability overlay, spacing scale `4/8/12/16/24/32/48`, radii `24/18/14/9999`, flat elevation, `Inter Tight` type scale & tabular numerals).
- [x] Bundle `Inter Tight` locally (`@fontsource-variable/inter-tight`) and wire it into `--font-sans` in `tokens.css`.
- [x] Implement **Light / Dark / System** theme mode (preserves existing `tts_theme_mode`, defaults to `'system'` when unset, zero FOUC inline script in `SYSTEM/index.html`, live `matchMedia('(prefers-color-scheme: dark)')` listener in `SYSTEM/src/utils/themeEngine.js`).
- [x] Map legacy `--ds-*` and `--bg-app` / `--card-bg` variables temporarily in `tokens.css` so untouched pages stay functional during phased rollout.

---

## 4. Phase 3 — Shared Components Checklist

- [x] **Floating Dark Rounded Sidebar** (`SYSTEM/src/components/Sidebar.js`, `shell-redesign.css`) — desktop floating dark rounded rail (`#1C1C1F` light / `#121214` dark), mobile bottom pill bar & slide-out drawer.
- [x] **Top Header, Command Palette & User/Theme/View-As Dropdowns** (`SYSTEM/src/components/TopHeader.js`, `SYSTEM/src/utils/uiSystem.js`) — Light / Dark / System segmented selector.
- [x] **Core UI Primitives** (`SYSTEM/src/styles/tokens.css`, `SYSTEM/src/styles/shell-redesign.css`, `SYSTEM/src/styles/portal-profile.css`):
  - [x] Buttons (primary `action-bg`/`action-text`, secondary, ghost, danger, icon — hover/pressed/focus-visible/disabled, `>= 40px` height)
  - [x] Inputs, textareas, selects, date pickers (`14px` radius, `>= 40px` height, error states)
  - [x] Segmented controls (black active pill in light, white in dark)
  - [x] Stat pills (round icon, small label, tabular value) & Feature Metric Cards (warm/green mesh gradient, max 2 on Dashboard)
  - [x] List rows (`18px` radius, round dark icon, title, meta line, status dot + text label, thin progress bar, chevron)
  - [x] Tables (flat token headers, `>= 13px` text, responsive scroll)
  - [x] Badges, chips, modals, drawers, skeletons, empty & error states
- [x] **Shared Analytics & Charts** (`DashboardView.js`, `ClassScheduleCalendar.js`, `BranchLocationMap.js`) — tall rounded bar tracks, highlighted bar in `action-bg`, enlarged calendar, free 3D MapLibre map.
- [x] **Shared Student & Coach Profile Components** (`StudentPortalView.js`, `CoachPortalView.js`, `CoachProfileSection.js`, `CoachPublicProfileModal.js`, `AnthemDynamicIsland.js`).

---

## 5. Phase 4 — Complete Screen, Sub-Page, Modal & State Checklist

*(Each item will only be checked off after verifying in BOTH Light and Dark modes at 360px, 768px, 1280px, and 1920px.)*

### A. Auth, Boot, Public & Gate Screens
- [ ] Boot Splash Loader (`SYSTEM/index.html`) — Light / Dark
- [ ] Login Screen — Google Sign-In & Email Login tabs (`SYSTEM/src/components/LoginView.js`) — Light / Dark
- [ ] Unlinked Portal Lock / Verifying Gate (`SYSTEM/src/main.js` `renderUnlinkedPortalLockView`) — Light / Dark
- [ ] Multi-System Portal Hub (`SYSTEM/src/components/PortalHubView.js`) — Light / Dark
- [ ] Public Bill / Invoice Viewer (`SYSTEM/src/components/PublicBillViewer.js`) — Light / Dark
- [ ] Public NCU History & Canva Story Builder (`SYSTEM/src/components/NcuHistoryView.js`) — Light / Dark

### B. Primary Academy & Management Pages
- [ ] Dashboard & 3D Campus (`SYSTEM/src/components/DashboardView.js`, `SYSTEM/src/campus3d/components/CampusUI.js`) — Light / Dark
- [ ] 3D Royal Chess Palace Portal View (`SYSTEM/src/components/Palace3DView.js`) — Light / Dark
- [ ] Students Directory, Mobile View, Filters Sheet & 360° Student Profile (`SYSTEM/src/components/CustomersView.js`, `SYSTEM/src/components/studentProfile/StudentProfileComponents.js`) — Light / Dark
- [ ] Coaches Hub & Profile Change Requests (`SYSTEM/src/components/CoachesManagementView.js`) — Light / Dark
- [ ] Branches & Coaches — Overview, Branch Detail, Attendance, Coaches, Payroll, History, Pro Suite, Branch Settings (`SYSTEM/src/components/BranchesCoachesView.js`, `SYSTEM/src/components/ClassScheduleCalendar.js`) — Light / Dark
- [ ] Tournaments & Swiss Pairings (`SYSTEM/src/components/TournamentsView.js`) — Light / Dark
- [ ] Certificates & Achievements Studio (`SYSTEM/src/components/CertificateStudioView.js`) — Light / Dark
- [ ] Feedback & Admin Chat — Inbox + Thread View (`SYSTEM/src/components/FeedbackChatView.js`) — Light / Dark

### C. Student & Coach Portal Pages
- [ ] Student Portal — Hero, Achievements, KPIs, Calendar, Tabs (`SYSTEM/src/components/StudentPortalView.js`) — Light / Dark
- [ ] Coach Portal — Hero, Upcoming, KPIs, Analytics, Calendar, Students Tab (`SYSTEM/src/components/CoachPortalView.js`) — Light / Dark
- [ ] Available Coaches Directory (`SYSTEM/src/components/NcuCoachesView.js`) — Light / Dark
- [ ] NCU Shopping Store & Product Detail Modal (`SYSTEM/src/components/NcuShoppingView.js`) — Light / Dark

### D. Billing, Sales, Inventory, Finance & Reports
- [ ] Fee Billing & POS (`SYSTEM/src/components/ShopSalesView.js`) — Light / Dark
- [ ] Sales & Invoices (`SYSTEM/src/components/SalesView.js`) — Light / Dark
- [ ] Quotations & Estimates (`SYSTEM/src/components/QuotationsView.js`) — Light / Dark
- [ ] Payments History (`SYSTEM/src/components/PaymentHistoryView.js`) — Light / Dark
- [ ] Expenses — Super Admin (`SYSTEM/src/components/ExpensesView.js`) — Light / Dark
- [ ] Inventory Catalog (`SYSTEM/src/components/InventoryView.js`) — Light / Dark
- [ ] Add Purchase (`SYSTEM/src/components/AddPurchaseView.js`) — Light / Dark
- [ ] Suppliers Directory (`SYSTEM/src/components/SuppliersView.js`) — Light / Dark
- [ ] Business Analytics (`SYSTEM/src/components/AnalyticsView.js`) — Light / Dark
- [ ] Reports, Statements & Print Registers (`SYSTEM/src/components/TemplateEngineView.js`, `SYSTEM/src/components/CCTVSalesMarketPlanner.js`) — Light / Dark
- [ ] Equipment Service Report (`SYSTEM/src/components/EquipmentServiceReportView.js`) — Light / Dark
- [ ] Activity & Adoption Monitor (`SYSTEM/src/components/ActivityMonitorView.js`) — Light / Dark
- [ ] Invoice Customizer Studio (`SYSTEM/src/components/InvoiceCustomizerBetaView.js`) — Light / Dark
- [ ] Settings — All Sub-Tabs: General, Academy, Branding, Users/RBAC, Data & Backup, Creators Studio (`SYSTEM/src/components/SettingsView.js`) — Light / Dark

### E. Modals, Drawers & Assistants
- [ ] FIDE Coach Public Profile & Portfolio Editor Modal (`SYSTEM/src/components/CoachPublicProfileModal.js`) — Light / Dark
- [ ] Excel / CSV Student Importer Modal (`SYSTEM/src/components/StudentExcelImportModal.js`) — Light / Dark
- [ ] Invoice / Quotation Viewer & Print Modal (`SYSTEM/src/components/InvoiceModal.js`) — Light / Dark
- [ ] Edit Invoice Modal (`SYSTEM/src/components/EditInvoiceModal.js`) — Light / Dark
- [ ] Invoice Customizer Modal (`SYSTEM/src/components/InvoiceCustomizerModal.js`) — Light / Dark
- [ ] Category Manager Modal (`SYSTEM/src/components/CategoryManagerModal.js`) — Light / Dark
- [ ] Change Password Modal (`SYSTEM/src/components/ChangePasswordModal.js`) — Light / Dark
- [ ] Recycle Bin Modal (`SYSTEM/src/components/RecycleBinModal.js`) — Light / Dark
- [ ] Backend Diagnostics Modal (`SYSTEM/src/components/BackendDiagnosticsModal.js`) — Light / Dark
- [ ] User Session History Modal (`SYSTEM/src/components/UserSessionHistoryModal.js`) — Light / Dark
- [ ] Profile Self-Service Edit, Photo Crop & Name Request Modals (`SYSTEM/src/utils/profileSelfService.js`) — Light / Dark
- [ ] AI Chat & Quick Co-Pilot Modals (`SYSTEM/src/components/AIChatView.js`, `SYSTEM/src/components/AIQuickCoPilotModal.js`, `SYSTEM/src/components/DashboardRobotAssistant.js`) — Light / Dark

---

## 6. Finish & Verification Checklist
- [ ] Run `npm run build` (must exit `0`)
- [ ] Search `SYSTEM/src/` for leftover hardcoded UI colors outside 3D WebGL materials and A4 print templates
- [ ] Verify Light, Dark, and System themes across 360px, 768px, 1280px, and 1920px viewports with zero horizontal scroll
- [ ] Deploy to Cloudflare Workers and commit + push to `origin/main`
