# 🔒 SYSTEM INTEGRITY & DATA PROTECTION RULES - LOCKED

> **SEE COMPLETE GUIDE:** [AGENTS.md](file:///e:/1.PROFESSIONAL%20APPLICATIONS/TECH%20DRIVE%20SOLUTION/AGENTS.md)

## 1. ABSOLUTE RULE: NEVER DELETE USER DATA
During any coding changes, deployments, or modifications:
1. **NEVER** delete, clear, reset, or overwrite any existing data in Firebase Firestore (`erp_data/main_store`).
2. **NEVER** use `resetToDefaults()`, `clearAllDemoDataKeepSettings()`, or `purgeAllTransactionalData()` in code unless the admin explicitly clicks the reset button in the UI.
3. **NEVER** wipe out orders, customers, products, quotations, payments, or audit logs. There is **NO mock data** — all records are live client transactions.
4. **ALL** deletes by the admin in the UI must go to the **Recycle Bin** first via tombstones (`deletedIds: "<prefix>:<id>" -> "D|ISO"`).

## 2. SETTINGS & UTILITY FUNCTION INTEGRITY
1. **NEVER** remove or overwrite `store.settings` (company address, phone, email, registration number `REG NO : 250929044`, bank details, logo/watermark/stamp URLs). Always merge settings safely.
2. **NEVER** delete or "optimize away" existing utility functions, formatters (`formatDate`, `formatCurrency`), WhatsApp dispatchers, or canvas helpers under the assumption that they look unused.

## 3. INVOICE & QUOTATION FLOW ENGINE
1. **NEVER** revert `TECH TRIBE OFFICIAL (Final)` to absolute pixel coordinates (`top: Xpx; left: Ypx;`).
2. All official invoices and quotations must use standard document flow (`renderOfficialA4DocumentFlowHtml` / `.invoice-flow-sheet`) with wrapping descriptions, `@page { size: A4 portrait; margin: 10mm; }`, internal padding for boxes, and multi-page pagination.

## 4. WHAT IS ALLOWED:
- Adding new features and UI components
- Fixing bugs and styling anomalies
- Adding new fields to data schemas (additive only; never delete existing fields)
- Deploying verified production builds (`npm run build`)

