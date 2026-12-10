# Pro Knights Chess Academy — Cloud Disconnection, Isolation & Backup Audit

This document summarizes how **Pro Knights Chess Academy** (`SYSTEM/`) is isolated from external cloud services (Firebase and legacy GitHub repositories) and how local storage and backups operate.

---

## 1. Firebase Cloud Disconnection (`SYSTEM/src/store/firebaseService.js`)

All Firebase connectivity has been replaced with an offline stub so the application cannot read from, write to, or authenticate against the legacy `tech-tribe-solution-fc770` Firebase project:

- **Configuration:** `firebaseConfig = null` (`app`, `db`, `rtdb`, and `auth` are all `null`; `isConnected = false`).
- **Authentication Stubs:**
  - `initFirebase()` returns `{ app: null, db: null, rtdb: null, auth: null, isConnected: false, lastCloudSyncAt }`.
  - `waitForAuth()` and `checkGoogleRedirectResult()` return `null`.
  - `subscribeToAuth(callback)` immediately invokes `callback(null)` and returns a no-op unsubscribe function.
  - `signInWithGoogleAuth()` throws `'Firebase is currently disconnected. Connect the new Pro Knights Chess Academy Firebase project first.'`.
- **Firestore / RTDB / Storage Stubs:**
  - `syncToFirestore()` returns `{ ok: false, skipped: true, reason: 'firebase-disconnected' }`.
  - `fetchFromFirestore()` and `uploadProductImage()` return `null`.
  - `syncPresenceToFirestore()` and `publishLive()` return `false` / `Promise.resolve(false)`.
  - `subscribeToFirestore()`, `subscribeFastCollections()`, `subscribePresence()`, and `subscribeLive()` are no-ops returning `() => {}`.
  - `getFirebaseStatus()` reports `projectId: 'disconnected'` and `isConnected: false`.
- **Firebase Hosting / CLI Config:** No `.firebaserc` or `firebase.json` files are present in the workspace. *(The `firebase` npm package remains listed in `SYSTEM/package.json`, though `firebaseService.js` does not initialize it.)*

---

## 2. GitHub Repository Isolation

- **Git Remote (`origin`):** Pointed exclusively to `https://github.com/hasenalbanna/pro-knights-chess-accademy.git` (branch `main`).
- **CI/CD Workflows:** No `.github/` workflow directory exists in the workspace.

---

## 3. Local-First Storage & 3-Tier Backup System (`SYSTEM/src/store/state.js`, `SettingsView.js`)

The **Data & Backup** tab (`Settings → Data & Backup`) runs a **100% local** 3-tier recovery architecture while Firebase Cloud shows **Disconnected (Local Mode)**:

1. **Tier 1 — Main DB:** Browser **IndexedDB** (`pkca_enterprise_db_v1`, store `erp_documents`), plus `pkca_creators_media_v1` for Creators Creation media and `pkca_local_v1__` prefix for `localStorage`.
2. **Tier 2 — Backup 1 (Continuous Local Replica):** Auto-mirrored locally in browser storage on every change; restorable via `store.restoreFromReplica()`.
3. **Tier 3 — Backup 2 (Snapshot Vault Archive):** Local point-in-time snapshot archive; restorable via `store.restoreFromSnapshot()`.
4. **Manual File Backup & Restore:** **Download Full Database Backup (.json)** (`store.downloadBackup()`) and **Upload & Restore Backup File** (`store.importBackup()`) export and import `.json` files directly on the user's computer.

---

## 4. Legacy Account & Branding Sanitization

- `sanitizeLegacyAccountsAndSettings()` in `SYSTEM/src/store/state.js` filters out legacy blocked emails, `Tech Tribe` admin/presence entries, and legacy company registration numbers, addresses, phone numbers, taglines, and bank details if present in cached/imported data.
- Default root admin account is `admin@proknightschess.lk` (`Pro Knights Admin`).

---

## 5. Other Outbound URLs in the Application

No external cloud backup services (Google Drive, Dropbox, Supabase, EmailJS, or webhooks) exist in `SYSTEM/src/`. The only outbound URLs in the frontend are:

- **WhatsApp Dispatch (`https://api.whatsapp.com/send?...`):** Triggered manually when clicking WhatsApp buttons (`chessAcademyEngine.js`, `whatsappHelper.js`, `PublicBillViewer.js`), routed through `resolveWhatsAppTargetPhone()` in `creatorsEngine.js`.
- **Google Fonts CSS:** Imported in `BackendDiagnosticsModal.js` (`fonts.googleapis.com`).
- **Static Unsplash Hero Images:** Referenced in `PortalHubView.js`.
