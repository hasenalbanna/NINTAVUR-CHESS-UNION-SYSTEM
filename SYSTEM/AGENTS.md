# 🛡️ TECH TRIBE SOLUTIONS — MASTER SYSTEM GUIDE & AGENT PROTOCOL

> **CRITICAL DIRECTIVE FOR ALL AI AGENTS:**  
> Read this document completely before proposing or applying ANY code modifications.  
> This application manages real-world business operations, live financial transactions, customer orders, and official invoices. Treat this codebase with absolute caution and care.

---

## 1. Application Overview & Ecosystem

**Tech Tribe Solutions (Tech Drive Solution)** is an enterprise management suite designed for CCTV security systems, networking hardware, and IT solutions operations in Sri Lanka.

### Workspace Structure
```
TECH DRIVE SOLUTION/
├── SYSTEM/                       # Main ERP & POS Web Application (Vite + Vanilla JS)
│   ├── src/
│   │   ├── components/           # UI Views & Modals (Sales, Quotations, Invoices, Settings)
│   │   ├── store/                # Reactive Store, Firestore Sync, State Management
│   │   ├── utils/                # Helpers, Print Engine, WhatsApp, PDF, Canvas Engines
│   │   ├── style.css             # Core CSS Design System & Print Isolation Stylesheet
│   │   └── main.js               # App Bootstrap & Dynamic View Router
│   ├── package.json              # Vite, Firebase, html2canvas, jsPDF, Lucide
│   └── public/                   # Official Logos, Watermarks, Stamps & Brand Assets
├── TECH TRIBE PUBLIC WEBSITE/    # Public customer-facing showcase website
├── TOURS_SYSTEM/                 # Tours management module
├── EVENTS_SYSTEM/                # Events management module
├── .agents/                      # Agent rules and customization instructions
└── AGENTS.md                     # Master Agent Protocol
```

---

## 2. 🚨 The "NEVER DO" List (Zero-Tolerance Rules for Agents)

### A. Data Integrity & Persistence (CRITICAL)
1. **NEVER DELETE OR OVERWRITE LIVE DATA:**
   - Firebase Firestore (`erp_data/main_store`) is the **single live source of truth**.
   - There is **NO mock/demo data**. All orders, products, quotations, customers, and payments are **REAL client records**.
   - **NEVER** run or insert scripts that call `resetToDefaults()`, `clearAllDemoDataKeepSettings()`, or `purgeAllTransactionalData()`.
   - **NEVER** wipe out Firestore collections or set arrays (`orders = []`, `customers = []`, `products = []`).
2. **ALL DELETIONS MUST BE SOFT DELETIONS (Recycle Bin):**
   - Records deleted through the UI must go to the **Recycle Bin** with tombstones (`deletedIds: "<prefix>:<id>" -> "D|ISO"`).
   - **NEVER** bypass the Recycle Bin or delete tombstones unless the user explicitly orders a permanent purge in the UI.
3. **NEVER DROP EXISTING SETTINGS:**
   - In `store.settings`: Company details, branches (Matara, Minuwangoda, Anuradhapura), registration numbers (`REG NO : 250929044`), bank details (Bank of Ceylon), asset URLs (watermarks, logos, stamps, signatures, footer banners), and template configs must **never be deleted or overridden with blanks**.
   - When updating settings, **ALWAYS merge** using object spread: `{ ...(store.settings || {}), ...(newSettings || {}) }`.

### B. Code & Function Integrity
1. **NEVER DELETE "SMALL" FUNCTIONS OR HELPERS:**
   - Do NOT delete or "optimize away" utility functions, formatters (`formatCurrency`, `formatDate`), WhatsApp message builders, canvas layer mappers, or helper classes under the assumption that they "look unused". They are dynamically imported or referenced across multiple modules.
2. **ADDITIVE CHANGES ONLY:**
   - When modifying data models (order items, customer schemas, quotation fields), **only add new fields**. Never rename or remove existing properties, as historic Firestore records rely on backward compatibility.
3. **PRESERVE ALL DOCUMENTATION & COMMENTS:**
   - Preserve existing inline comments, docstrings, and license notes.

---

## 3. Official Invoice & Quotation Engine Protocol

The official template **`TECH TRIBE OFFICIAL (Final)`** (`tpl-tech-tribe-official-final` / `tpl-official-authentic-a4`) is the legal brand standard for Tech Tribe Solutions.

### Architectural Rules for Invoices & Quotations
1. **Semantic Document Flow ONLY (NO Absolute Positioning):**
   - The official template uses `renderOfficialA4DocumentFlowHtml(order, store, options)` inside `InvoiceModal.js`.
   - **NEVER revert to absolute coordinates** (`position: absolute; top: Xpx; left: Ypx;`).
   - Standard Document Flow Order:
     ```
     1. Header Row (Left Logo + Address + Centered "QUOTATION"/"INVOICE" + Right Logo)
     2. Meta Row (REG NO + Doc Number/Date Box on Left; "BILLED TO" Rounded Box on Right)
     3. Semantic Items Table (Colgroup widths, fixed layout, wrapped descriptions, thead)
     4. Closing Summary Block:
        ├── Totals Section (Left Coral Box + Right Discount/Charge & Blue Total Pill)
        ├── Terms and Conditions (Underlined Title + Uncut Terms List)
        ├── Bank Details Box & Rotated Stamp/Signature Sub-Row
        └── Thank-You Note & Official Partner Brand Logos Footer
     ```
2. **"BILLED TO" Container:**
   - Text MUST remain **inside** the container box with `padding: 10px 14px`. Never separate the border into an empty box with text floating over it. The box must auto-expand vertically for long customer addresses.
3. **Items Table Formatting:**
   - `table-layout: fixed; width: 100%;`
   - Description cell: `white-space: normal; word-break: break-word; line-height: 1.35; vertical-align: top;` (NO `ellipsis`, NO fixed `height: 23px`).
   - Column proportions: `No (6%)`, `Description (39%)`, `Unit Price (15%)`, `Discount Amount (15%)`, `Qty (8%)`, `Amount (17%)`.
   - Multi-page pagination: Every `tr` has `page-break-inside: avoid; break-inside: avoid;` and `thead { display: table-header-group; }`.
4. **Print Stylesheet Isolation:**
   - Uses `@page { size: A4 portrait; margin: 10mm; }` with `-webkit-print-color-adjust: exact;`.
   - During print, `.invoice-flow-sheet` must have `width: 100% !important; padding: 0 !important; margin: 0 !important; box-shadow: none !important; border: none !important;`.
   - Modals and background toolbars/gray overlays (`#475569`, `.modal-backdrop`, `.invoice-modal-header`) are strictly hidden in `@media print` in `SYSTEM/src/style.css`.
   - Filler rows (`.preview-filler-row`) must have `display: none !important;` in print mode.
   - Watermark layer uses `position: fixed` in print so it subtly appears on every printed page without pushing content.

---

## 4. Key Files & Architecture Map

| File Path | Core Purpose | Key Cautions |
|---|---|---|
| `SYSTEM/src/store/state.js` | Master reactive store `store`, Firestore sync, tombstones, audit log, undo/redo. | **NEVER** wipe collections or instantiate duplicate stores. |
| `SYSTEM/src/store/firebaseService.js` | Firebase SDK integration, Firestore document synchronization (`erp_data/main_store`). | Do not modify connection credentials or sync paths. |
| `SYSTEM/src/components/InvoiceModal.js` | Invoice/Quotation viewer, `renderOfficialA4DocumentFlowHtml`, `executePrint`, `executeExportPdf`. | Protect standard flow layout, A4 10mm margin, and brand colors. |
| `SYSTEM/src/utils/printHelper.js` | Cross-platform iframe print spooler (`printHtmlDocument`) and vector PDF export (`exportAsPdf`). | Keep `-webkit-print-color-adjust: exact` and no down-scaling for flow sheets. |
| `SYSTEM/src/utils/betaTemplatesData.js` | Official templates data, canvas fallbacks, `getLiveSettings(store)` provider. | Keep live settings lookups intact (`compAddress`, `bankDetailsFormatted`). |
| `SYSTEM/src/components/QuotationsView.js` | Quotation generator, approval pipeline, 1-click invoice conversion, WhatsApp share. | Keep quotation status locks intact (`Approved`, `Converted`). |
| `SYSTEM/src/components/SalesView.js` / `ShopSalesView.js` | POS billing, stock deduction, receipts, product lookup. | Protect transaction balance and stock calculation logic. |
| `SYSTEM/src/components/SettingsView.js` | Company profile, bank accounts, logo uploads, template defaults. | Ensure all saves call `store.saveSettings()` and persist to Firestore. |
| `SYSTEM/src/style.css` | Global CSS, modal layouts, glassmorphism UI, `@media print` isolation. | Do not remove print isolation rules for `#invoice-modal-wrapper`. |

---

## 5. Development & Verification Workflow

### Running Locally
Inside `e:\1.PROFESSIONAL APPLICATIONS\TECH DRIVE SOLUTION\SYSTEM`:
```powershell
& "C:\Program Files\nodejs\npm.cmd" run dev
```
- Local URL: Typically `http://localhost:5173/` (or `5174/`/`5175/` if busy).

### Building Production Bundle
```powershell
& "C:\Program Files\nodejs\npm.cmd" run build
```
- Must always exit with code `0` (`built in ...s`).
- Always check that no import or syntax errors are introduced.

### Testing Checklist for Invoice / Quotation Changes
Whenever modifying invoices, quotations, or printing:
1. **3 Items:** Verify balanced A4 presentation, filler rows in preview, no overlapping.
2. **9 Items:** Verify table grows and totals/closing sections move down cleanly.
3. **15 Items (Long Descriptions):** Verify descriptions wrap across lines without `...` truncation.
4. **Long Billed-To Info:** Verify multi-line customer names/addresses stay inside the rounded blue box with padding.
5. **40 Items (Multi-Page):** Verify continuous multi-page flow, repeated table headers, and closing summary block placed neatly at the end without overlapping table rows.
6. **Print View:** Verify margins are `10mm`, modal background/buttons do not print, and colors/logos remain intact.

---

## 6. Quick Protocol for New Agent Conversations

When starting a new session:
1. **Identify the user's intent:** Clarify whether the request is a UI tweak, bug fix, new feature, or workflow modification.
2. **Acknowledge the Data Lock:** Reassure the user that live Firestore data, existing settings, and the invoice flow engine will be strictly protected.
3. **Inspect before editing:** Use `view_file` or `grep_search` to read the active implementation first.
4. **Execute minimal, targeted edits:** Use `replace_file_content` for surgical, non-destructive updates.
5. **Validate with build & browser testing:** Always run `npm run build` to ensure 0 build errors.
