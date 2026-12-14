# 🔒 SYSTEM INTEGRITY & DATA PROTECTION RULES — NINTAVUR CHESS UNION

> **SEE MASTER PROTOCOL:** [AGENTS.md](file:///e:/1.PROFESSIONAL%20APPLICATIONS/NINTAVUR%20CHESS%20UNION%20SYSTEM/AGENTS.md)

## 1. ABSOLUTE RULE: NEVER DELETE USER DATA
During any coding changes, deployments, or modifications:
1. **NEVER** delete, clear, reset, or overwrite existing live academy data in **Cloudflare D1** (`nintavur-chess-union-db`) or local **IndexedDB** (`nintavur_chess_union_v1_db`).
2. **NEVER** use `resetToDefaults()`, `clearAllDemoDataKeepSettings()`, or `purgeAllTransactionalData()` in automated scripts unless an Admin explicitly confirms a reset in the UI.
3. **NEVER** wipe orders, students, branches, coaches, attendance sessions, products, quotations, payments, or audit logs. All records are live academy data.
4. **ALL** deletions in the UI must route through the **Recycle Bin** soft-delete flow via tombstones (`deletedIds: "<prefix>:<id>" -> "D|ISO"`).

## 2. SETTINGS, STORAGE ISOLATION & HELPER INTEGRITY
1. **NEVER** overwrite `store.settings` with empty objects—always merge (`{ ...(store.settings || {}), ...(newSettings || {}) }`).
2. **NEVER** connect this codebase to external/legacy Firebase projects or other academies' Cloudflare Workers / D1 databases. Keep `nintavur_chess_union_v1_db`, `ncu__`, and `nintavur-chess-union-db` strictly isolated.
3. **NEVER** remove or "optimize away" utility helpers (`formatDate`, `formatCurrency`, WhatsApp dispatchers, or PDF/print helpers).

## 3. INVOICE, RECEIPT & ROLE ACCESS SAFETY
1. Official receipts, A4 invoices, and quotations in `InvoiceModal.js` must preserve semantic document flow (`renderOfficialA4DocumentFlowHtml` / `.invoice-flow-sheet`) and `@page { size: A4 portrait; margin: 10mm; }`.
2. Enforce strict least-privilege RBAC across UI and `cloudflare-api/src/index.js`: Coaches & Students can only access their 3 portal pages (**Profile**, **NCU Shopping**, **Feedback & Chat**) and may never delete, edit, archive students, modify branch/fee settings, chat to parents, or trigger `View as Student`.

## 4. PERMITTED OPERATIONS
- Adding new features, UI improvements, charts, and responsive refinements
- Fixing bugs and hardening authentication, RBAC, and sync endpoints
- Additive schema updates (never dropping historic fields)
- Verifying production builds (`npm run build` exits `0`), deploying Cloudflare Workers, and syncing `origin/main`
