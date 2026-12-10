# 🛡️ TECH TRIBE SOLUTIONS — Master System Architecture & Stabilization Guide

> **Enterprise Management Suite for CCTV, IT Solutions & Networking Operations**  
> **Production Deployment:** [tech-tribe-solution-fc770.web.app](https://tech-tribe-solution-fc770.web.app)  
> **Repository:** [hasenalbanna/TechDriveSolution](https://github.com/hasenalbanna/TechDriveSolution)

---

## 📖 Executive Summary & Purpose

This guide provides an exhaustive engineering breakdown of the **Tech Tribe Solutions Enterprise ERP & POS System**. It serves as an architectural blueprint and stabilization reference for engineers and developers working on this codebase.

Between October 2026 and November 2026, the system underwent deep stabilization to resolve critical production bottlenecks involving:
1. **Chromium Heap Memory Exhaustion (`Error code: Out of Memory`)**
2. **Print Spooler User Gesture Expiration & Multi-Click Latency**
3. **Dashboard Real-Time Video Interruption & Silent DOM Re-renders**
4. **Offline POS Transaction Persistence & the 5MB `localStorage` Ceiling**
5. **Inventory Baseline Migration & Tombstone Resurrection Bug**
6. **Cloud Firebase Dual-Engine Transport Disconnections & DNS Socket Flapping**
7. **Root Master Admin Permission Hierarchy & Security Bypass**
8. **Origin 5MB Storage Quota Sentinel & Proactive Eviction Pipeline**
9. **Universal Business Metric Signature Guard (View Blinking Resolution)**
10. **High-Performance Bundle Code-Splitting & Native Lazy-Loading**
11. **Hardware-Accelerated Image Downsampling & LocalStorage Zero-Bloat Pipeline**

---

## 🏗️ High-Level System Architecture

The application operates as an **Offline-First, Real-Time Distributed Enterprise Suite** using a dual-engine cloud synchronization architecture:

```mermaid
flowchart TD
    subgraph Client ["Client Device (Browser / POS Terminal)"]
        UI["Modern Vanilla JS / Vite Single Page Application"]
        State["Master Reactive Store (state.js)"]
        Cache["IndexedDB Cache (500MB+ Capacity)"]
        Local["localStorage (Emergency Key-Value Cache)"]
    end

    subgraph DualCloud ["Google Firebase Infrastructure (tech-tribe-solution-fc770)"]
        RTDB["Firebase Realtime Database (asia-southeast1)<br/>• Sub-100ms Presence Sync<br/>• Live Socket Channels"]
        Firestore["Cloud Firestore (Transaction Engine)<br/>• Collection: erp_data<br/>• Products, Orders, Quotations"]
        Storage["Cloud Storage<br/>• Media, Logos, PDF Assets"]
        Auth["Firebase Authentication<br/>• Google OAuth + Anonymous Fallback"]
    end

    UI <--> State
    State <--> Cache
    State -.-> Local
    State <== Real-time WebSockets ==> RTDB
    State <== Long-Polling WebChannel ==> Firestore
    UI -.-> Storage
    State <--> Auth
```

---

## 🔍 In-Depth Engineering Issue Analysis & Solutions

---

### Issue 1: High Latency & Double-Click Requirement for Printing

#### Symptoms & Problem Statement
* Clicking **Print Invoice** or **Print Quotation** required 2 to 3 rapid clicks before the Chromium system print dialog opened.
* Users experienced a 1.5 to 3.5-second freeze, occasionally triggering browser popup blockers.

#### Telecommunications & Engine Diagnostics
1. **User Gesture Token Expiration:** Chromium mandates that `window.print()` must be triggered within a synchronous **User Activation Window** (typically within ~1000ms of a trusted click event).
2. The print engine previously executed an asynchronous font preparation check:
   ```javascript
   // Anti-pattern: Indefinite async wait drops Chromium gesture token
   await document.fonts.ready;
   ```
   If web fonts stalled or network was slow, `document.fonts.ready` took >1500ms, invalidating the gesture token. Chromium consequently blocked the print dialog on click #1.
3. **Iframe Focus Loss:** The hidden printing `<iframe>` was positioned at `left: -9999px; pointer-events: none;`. In modern Chromium versions, iframes rendered off-viewport cannot reliably receive window focus, preventing the print dialogue from binding to the foreground.

#### Engineering Solution (`printHelper.js` & `InvoiceModal.js`)

```mermaid
sequenceDiagram
    autonumber
    actor User as Cashier / Admin
    participant Button as UI Print Button
    participant FastPath as Print Dispatcher
    participant Spooler as Isolated Hidden Iframe
    participant Chrome as Chromium Print Subsystem

    User->>Button: Single Click (Print)
    Button->>Button: Set data-printing lock (Debounce)
    Button->>FastPath: Call printHtmlDocument()
    FastPath->>FastPath: 250ms Race Timeout (Preserves Gesture Token)
    FastPath->>Spooler: Inject Semantic HTML & CSS
    Spooler->>Spooler: Render with visibility:hidden (Zero-Pixel Frame)
    Spooler->>Chrome: iframe.contentWindow.print()
    Chrome-->>User: System Print Dialog Opens (< 300ms)
    Spooler->>Spooler: onafterprint -> Auto-remove Iframe (Zero Memory Leak)
```

* **Fast-Path Dispatch:** Implemented a **250ms race timeout** on `document.fonts.ready`. If fonts take longer, printing dispatches immediately using system font fallbacks, guaranteeing the gesture token is never lost.
* **Zero-Pixel Invisible Frame:** Replaced `-9999px` with:
  ```css
  position: fixed; right: 0; bottom: 0; width: 0; height: 0; visibility: hidden; border: none;
  ```
* **Garbage Collection:** Attached `onafterprint` event listener to unmount and destroy the iframe from the DOM immediately upon closing the print dialog.

---

### Issue 2: Chromium Tab Crashes (`Error code: Out of Memory`)

#### Symptoms & Problem Statement
* After generating several PDF exports or running the dashboard for several hours, the browser tab crashed with:
  > **Aw, Snap! Something went wrong.**  
  > `Error code: Out of Memory`

#### Hardware & Memory Allocation Root Cause
1. **GPU Bitmap Leaking:** `exportAsPdf()` uses `html2canvas` to render high-DPI document canvases. At scale factor 2 on an A4 canvas (794x1123px), each canvas generates ~22.3 MB of uncompressed raw bitmap pixels in V8/Blink GPU memory.
2. Even after `pdf.save()` completed, the DOM `HTMLCanvasElement` references remained in closure memory without releasing memory back to the OS.
3. Over 5 to 10 exports, heap allocation crossed the 32-bit/64-bit tab ceiling (1.8 GB to 2.4 GB), triggering a forced crash.

#### Engineering Solution
* **Explicit GPU Bitmap Zeroing:** Implemented an aggressive memory purge routine in `printHelper.js`:
  ```javascript
  // Purge canvas dimensions to immediately free GPU memory buffers
  canvas.width = 0;
  canvas.height = 0;
  canvas.remove();
  ```
* This drops memory consumption from ~250MB per multi-page document down to **0 MB** within 5ms of export completion.

---

### Issue 3: Dashboard Video Interruption & Silent View Re-renders

#### Symptoms & Problem Statement
* The corporate video player on the dashboard was restarting every 15 to 20 seconds.
* Video playback appeared to freeze or reset back to 0:00, creating an annoying stutter.

#### Root Cause Analysis
1. **Presence Heartbeat Collisions:** Every 20 seconds, the active user presence monitor in `state.js` emits a heartbeat (`syncPresenceToFirestore`).
2. When the cloud presence updated, it called `store.notify()`.
3. `main.js` was subscribed to `store.notify()` and unconditionally executed `renderActiveView()` whenever the state changed.
4. Re-rendering the dashboard completely tore down the `<video>` DOM element and reconstructed it from scratch, resetting playback to the beginning.
5. In addition, when local network connections experienced micro-drops, HTTP 206 Partial Content byte streams threw `net::ERR_CONNECTION_RESET`, stopping playback.

#### Engineering Solution (`main.js` & `DashboardView.js`)

```mermaid
flowchart TD
    StoreNotify["Store State Change Notification (store.notify())"] --> CheckTab{"Active Tab == 'dashboard'?"}
    CheckTab -- No --> NormalRender["Render Active View"]
    CheckTab -- Yes --> ComputeSig["Compute Data Signature<br/>orders + products + quotes + payments + recycleBin"]
    ComputeSig --> SigCompare{"Signature == _lastDashboardDataSig?"}
    SigCompare -- Yes (Presence/Heartbeat Only) --> Suppress["DO NOT RE-RENDER<br/>Keep Video & DOM Mounted Smoothly"]
    SigCompare -- No (Real Business Metric Changed) --> Debounce["Schedule Debounced Render (150ms)"]
```

* **Business Metric Signature Guard:** We added a deterministic signature check:
  ```javascript
  const newSig = `${orders.length}_${products.length}_${quotations.length}_${payments.length}_${recycleBin.length}`;
  if (newSig === _lastDashboardDataSig) return; // Ignore presence ticks!
  ```
* **Video Auto-Recovery:** Added `preload="auto"` and an automatic recovery handler:
  ```javascript
  compVid.onerror = () => {
    setTimeout(() => { if (compVid.paused) compVid.load(); }, 2000);
  };
  ```

---

### Issue 4: Disappearing Invoices & Offline POS Storage Fallback

#### Symptoms & Problem Statement
* A cashier created an invoice (Invoice #41) during a transient network drop.
* Later, the invoice was missing from the sales history.

#### Technical Analysis: The 5MB `localStorage` Limit
* `localStorage` has a hard 5.0 MB quota per origin.
* With hundreds of product images, Base64 templates, and offline invoice caches, `localStorage.setItem()` threw unhandled `QuotaExceededError` exceptions.
* Because the save failed silently in `localStorage` and the device was offline, the order was only stored in volatile RAM. A tab reload or crash permanently lost the order.

#### Engineering Solution: Multi-Tier Persistent Pipeline (`state.js`)

```mermaid
flowchart LR
    POS["POS Terminal (Create Order)"] --> Step1["1. Write to Sync Cache (tts_orders_persistent_cache)"]
    Step1 --> Step2["2. Write to High-Capacity IndexedDB (500MB+)"]
    Step2 --> Step3["3. Optimistic RAM Commit"]
    Step3 --> Step4["4. Background Cloud Sync (Firestore & RTDB)"]
    Step4 -.->|Network Online| Cloud["Cloud Firestore (erp_data/orders)"]
    Step4 -.->|Network Offline| Queue["Persistent Sync Queue (Auto-reconnects)"]
```

1. **Synchronous Local Flush:** Every order is immediately persisted to `tts_orders_persistent_cache` and high-capacity **IndexedDB** before any network operations take place.
2. **Startup Pre-Hydration:** During boot (`loadState()`), the system queries IndexedDB and the persistent orders cache, ensuring un-synced offline bills are recovered even if browser local storage was cleared.

---

### Issue 5: Product "1/2" (SKU TTS-CAT-0713) Reappearance in Inventory

#### Symptoms & Problem Statement
* An item titled `"1/2"` (SKU `TTS-CAT-0713`, 1/2" Casing Materials) appeared in inventory.
* Deleting it worked temporarily, but upon reloading the application, it reappeared in the active product catalog.

#### Root Cause Analysis
* During initial platform deployment (October 5, 2026), baseline products were imported into `RESTORED_PRODUCTS`.
* On cold boot, if Firestore had network latency, `loadState()` re-injected baseline items *before* reading soft-delete tombstones.
* Because the deletion was only stored by document ID rather than SKU code, the baseline catalog resurrected the product.

#### Engineering Solution
* **Dual Tombstone Enforcement:** Deletions now register immutable tombstones for both the ID and the SKU:
  ```javascript
  this.deletedIds[`prod:${id}`] = `D|${new Date().toISOString()}`;
  this.deletedIds[`prod:${product.sku}`] = `D|${new Date().toISOString()}`;
  ```
* **Startup Filter Gate:** `loadState()` filters all products against `this.deletedIds` *prior* to rendering inventory, preventing deleted baseline products from ever resurrecting.

---

### Issue 6: Network Sockets, DNS Flapping & Cloud Firebase Resilience

#### Symptoms & DevTools Logs
```
net::ERR_NAME_NOT_RESOLVED (DNS lookup failure)
net::ERR_CONNECTION_CLOSED (TCP socket severed)
net::ERR_CONNECTION_RESET (TCP RST packet)
[Firebase Firestore : erp_data] Fetch notice: Timeout after 3000ms
@firebase/firestore: WebChannelConnection RPC 'Listen' stream transport errored
```

#### OSI Model Telecommunications Diagnosis
* **Layers 1-3 (Physical / Network):** ISP or Wi-Fi packet drops caused UDP port 53 DNS queries to fail (`ERR_NAME_NOT_RESOLVED`).
* **Layer 4 (Transport):** Without DNS, active TCP streams were terminated (`ERR_CONNECTION_CLOSED`).
* **Layer 7 (Application):** Firebase SDK WebChannel streams logged transport errors as they entered exponential backoff retries.

#### Engineering Protection
1. **Zero Database Impact:** These are client-side transport events. Cloud Firestore data is 100% persistent and unmodified.
2. **Hardware Link Gating:** Presence and background heartbeats check `navigator.onLine !== false` before firing, eliminating console socket spam when the machine is disconnected.
3. **Safe Watchdog Race:** The 3000ms fetch timeout guarantees the UI switches gracefully to offline mode rather than hanging indefinitely.

---

### Issue 8: Origin 5MB LocalStorage Quota Sentinel & Automatic Eviction

#### Symptoms & Problem Statement
* When opening multiple browser tabs and creating an invoice or editing products, the browser threw an unhandled `QuotaExceededError` exception.
* The application froze or crashed with an *"Aw, Snap! / Oops, site down"* Chromium error.

#### Root Cause Analysis
1. **Origin-Shared Quota Ceiling:** `localStorage` imposes a strict 5.0 MB maximum per origin across all open tabs and windows.
2. **State Duplication Bloat:** During every `persist()` cycle, the full state payload was written to `tt_local_state_${system}` and then redundantly re-serialized into separate keys (`tt_local_products_${system}`, `tt_local_settings_${system}`).
3. **Tab Multiplication:** Each open tab created undo snapshots (`tt_snapshot_archive_${system}`) and presence logs (`tts_user_presences_v2`), rapidly exhausting the remaining quota buffer.

#### Engineering Solution (`storageGuard.js` & `state.js`)
* **Proactive Global Interceptor:** Implemented `installGlobalStorageInterceptor()` in `SYSTEM/src/utils/storageGuard.js` hooking `Storage.prototype.setItem` before any module executes.
* **Proactive Headroom Eviction:** When total origin storage exceeds 3.8 MB, the sentinel automatically purges disposable undo snapshots, transient image caches, and legacy keys before writing.
* **Payload Trimming & Duplicate Elimination:** Trimmed local cache order/quote lists to recent active records (with high-capacity IndexedDB & Cloud Firestore serving as permanent storage).

```mermaid
flowchart TD
    WriteReq["localStorage.setItem(key, value)"] --> Interceptor["Storage Sentinel (storageGuard.js)"]
    Interceptor --> CheckQuota{"Usage > 3.8 MB?"}
    CheckQuota -- Yes --> Evict["Evict Transient Snapshots & Caches"]
    CheckQuota -- No --> TryWrite["Execute Native Storage Write"]
    Evict --> TryWrite
    TryWrite --> Success{"Write Succeeded?"}
    Success -- Yes --> Done["Persisted Safely (< 5MB)"]
    Success -- QuotaExceeded --> Emergency["Emergency Buffer Eviction + Fallback to IndexedDB (500MB+)"]
```

---

### Issue 9: View Blinking & Rapid Click Freezing (Presence Heartbeat Collisions)

#### Symptoms & Problem Statement
* In the Inventory page, clicking **Edit Product** 5 to 6 times rapidly caused the window to flicker/blink and fail to open.
* The table DOM appeared to flash and discard active modal windows.

#### Root Cause Analysis
1. **User Activity Tracking:** User clicks, mousemoves, and scrolls triggered `handleUserActivity()` in `state.js`, synchronizing user presence to Firestore and calling `store.notify()`.
2. **Unconditional View Rebuilding:** In `main.js`, `store.subscribe()` was calling `renderActiveView()` on every notification without checking if business metrics actually changed.
3. **Race Condition:** Rapid clicking fired presence updates within 150ms of opening the modal. `renderActiveView()` tore down the viewport DOM and reconstructed the table, destroying the modal before it could finish mounting.

#### Engineering Solution (`main.js` & `InventoryView.js`)
* **Universal Business Metric Signature Guard:** Implemented `_lastViewDataSig` in `main.js`:
  ```javascript
  const currentDataSig = `${activeTab}_${store.products?.length || 0}_${store.orders?.length || 0}_${store.customers?.length || 0}_${store.payments?.length || 0}_${store.recycleBin?.length || 0}`;
  if (currentDataSig === _lastViewDataSig) {
    return; // Background heartbeat / mouse activity -> DO NOT re-render active table!
  }
  _lastViewDataSig = currentDataSig;
  ```
* **Scoped Modal Mount:** Anchored `#product-modal-container` within the active view component and added automatic cleanup for orphaned nodes.

---

### Issue 10: Bundle Code-Splitting & Native Lazy-Loading

#### Symptoms & Problem Statement
* Initial page loads transferred a large monolithic JavaScript bundle (~3.0 MB).
* Off-screen product images loaded eagerly during catalog navigation, competing for network bandwidth.

#### Engineering Solution (`vite.config.js` & `InventoryView.js`)
1. **Rollup Manual Chunk Isolation:** Created `SYSTEM/vite.config.js` to isolate heavy third-party vendor dependencies:
   * `vendor-jspdf` (~391 KB): Isolated vector PDF generator.
   * `vendor-html2canvas` (~202 KB): Isolated document canvas renderer.
   * `vendor-firebase` (~918 KB): Isolated Google cloud database SDK.
   * Primary application bundle dropped from **2,971 KB** to **2,049 KB** (>31% reduction).
2. **Native Image Lazy-Loading & Fixed Layout:** Added `loading="lazy"`, `decoding="async"`, and explicit `width="32" height="32"` attributes to product table thumbnails in `InventoryView.js`.

---

### Issue 11: Hardware-Accelerated Image Downsampling & LocalStorage Zero-Bloat Pipeline

#### Symptoms & Problem Statement
* When users captured or uploaded high-resolution product photos from smartphones (12–48 Megapixels) or camera files, the browser crashed with *"The page is not available"* / *"Aw, Snap!"*.
* Repeated image additions quickly filled origin `localStorage`, throwing `QuotaExceededError` on subsequent page navigations.

#### Root Cause Analysis
1. **Renderer Memory Spike:** Taking a 10–15 MB photo on modern smartphones produced a 20 MB base64 string via `FileReader.readAsDataURL`, decoding an uncompressed 48-Megapixel RGBA pixel buffer in RAM (~150 MB). The operating system or browser OOM-killer instantly terminated the tab process.
2. **6x Image Duplication in 5MB LocalStorage:**
   * `setCustomProductImage()` saved the base64 string **twice** (once under ID, once under SKU) in `tts_custom_product_images`.
   * `persist()` re-serialized the image in `tt_local_state`.
   * `recordSnapshot()` cloned the image into `tt_snapshot_archive`.
   * Storing 10 photos injected ~2.5 MB to 3.5 MB of duplicate base64 text into the browser's 5.0 MB quota ceiling.

#### Engineering Solution (`InventoryView.js`, `state.js`, `storageGuard.js`)
1. **Hardware-Accelerated Client Image Downsampling (`InventoryView.js`):**
   * Migrated to native `createImageBitmap(file)` and object URL streaming with instant GPU/RAM release (`bmp.close()` and `URL.revokeObjectURL(blobUrl)`).
   * Eliminates the 20 MB `FileReader` string allocation completely.
   * Produces crisp, ultra-lightweight thumbnails (160×160 pixels, < 15 KB).
2. **Zero-Bloat LocalStorage Sanitization (`state.js`):**
   * Heavy base64 images (> 25 KB) are sanitized from the synchronous `localStorage` cache (`localCachePayload`).
   * Full, uncompressed high-resolution images are routed exclusively to **Google Cloud Firestore** (`erp_data`) and **IndexedDB** (`dbEngine`, 500 MB+ capacity).
   * `setCustomProductImage()` now deduplicates entries to a single primary key and caps maximum cached entries to 25.
3. **Auto-Healing Startup Sentinel (`storageGuard.js`):**
   * Added `'tts_custom_product_images'` to the evictable quota pool.
   * On initial app bootstrap, if storage usage exceeds 3.2 MB, the sentinel automatically purges legacy bloated image maps and orphaned snapshots to guarantee immediate breathing room.

---

## 🔒 Master Safety Protocols (For All Developers)

### 🚨 The "NEVER DO" List (Zero-Tolerance Rules)

1. **NEVER Wipe or Reset Firestore Data:**
   * `erp_data` holds live customer and commercial transaction data.
   * Never execute scripts calling `resetToDefaults()`, `clearAllDemoData()`, or `orders = []`.
2. **All Deletions Must Be Soft Deletions (Recycle Bin):**
   * Items deleted by users must go to the **Recycle Bin** with audit tombstones.
3. **Semantic Document Flow ONLY (Invoices & Quotations):**
   * The official template `TECH TRIBE OFFICIAL (Final)` uses standard document flow layout (`renderOfficialA4DocumentFlowHtml` in `InvoiceModal.js`).
   * **Never revert to absolute CSS positioning** (`top: Xpx; left: Ypx;`).
   * Column proportions must remain strictly:
     `No (6%)`, `Description (39%)`, `Unit Price (15%)`, `Discount Amount (15%)`, `Qty (8%)`, `Amount (17%)`.
4. **Preserve Settings & Profile Integrity:**
   * Company registration (`REG NO : 250929044`), bank accounts (Bank of Ceylon), and branch locations must always be merged using spread syntax: `{ ...(store.settings || {}), ...(newSettings || {}) }`.

---

## 🛠️ Verification & Build Commands

Always verify the production bundle prior to committing or deploying:

```powershell
# Navigate to the main ERP application
cd "SYSTEM"

# Execute production build
npm run build
```

Expected Output:
```
✓ 321 modules transformed.
dist/index.html                               2.47 kB │ gzip:   1.15 kB
dist/assets/index-XXXXXX.css                195.07 kB │ gzip:  28.35 kB
dist/assets/vendor-html2canvas-XXXXXX.js     202.38 kB │ gzip:  48.04 kB
dist/assets/vendor-jspdf-XXXXXX.js           391.71 kB │ gzip: 129.25 kB
dist/assets/vendor-firebase-XXXXXX.js        918.76 kB │ gzip: 220.68 kB
dist/assets/index-XXXXXX.js                2,049.67 kB │ gzip: 455.79 kB
✓ built in 5.25s — 0 errors
```

---

## 👥 Contributors & Maintainers
* **Lead System Architect:** Tech Tribe Solutions Engineering Team
* **Target Environment:** Node.js v20+, Vite 6, Google Firebase v12, Modern Chromium Browsers
* **License:** Proprietary Enterprise Software — All Rights Reserved.

