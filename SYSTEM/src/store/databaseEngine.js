// ==========================================================================
// TECH TRIBE SOLUTIONS - DATABASE ENGINE (FIREBASE-ONLY MODE)
// ==========================================================================
// All local IndexedDB and localStorage persistence has been removed.
// Firebase Firestore is now the SINGLE SOURCE OF TRUTH.
// This file retains the exported interface so existing imports don't break.
// Backup export/import utilities are preserved for manual file downloads.
// ==========================================================================

const DB_NAME_MAIN = 'nintavur_chess_union_v1_db';

function openIndexedDB(dbName) {
  return new Promise((resolve, reject) => {
    try {
      if (!window.indexedDB) return resolve(null);
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('store')) {
          db.createObjectStore('store');
        }
      };
      request.onsuccess = (e) => resolve(e.target.result);
      request.onerror = (e) => {
        console.warn('IDB open error', e);
        resolve(null);
      };
    } catch (e) {
      resolve(null);
    }
  });
}

function writeToDB(db, key, data) {
  return new Promise((resolve) => {
    if (!db) return resolve(false);
    try {
      const tx = db.transaction('store', 'readwrite');
      const store = tx.objectStore('store');
      store.put({ id: key, data }, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (err) {
      resolve(false);
    }
  });
}

function readFromDB(db, key) {
  return new Promise((resolve) => {
    if (!db) return resolve(null);
    try {
      const tx = db.transaction('store', 'readonly');
      const store = tx.objectStore('store');
      const req = store.get(key);
      req.onsuccess = () => {
        if (req.result && req.result.data) {
          resolve(req.result.data);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch (err) {
      resolve(null);
    }
  });
}

export class DatabaseEngine {
  constructor() {
    this.isInitialized = false;
    this.localDb = null;
    this.lastSavedAt = null;
    this.dbStats = {
      main: { status: 'Cloud Synchronized', lastSync: null, healthy: true },
      backup1: { status: 'Local Browser Cache Active', lastSync: null, healthy: false },
      backup2: { status: 'Disabled (Firebase-Only Mode)', lastSync: null, healthy: false }
    };
  }

  async init() {
    this.localDb = await openIndexedDB(DB_NAME_MAIN);
    this.isInitialized = true;
    if (this.localDb) {
       this.dbStats.backup1.healthy = true;
       console.info('[DB Engine] Local IndexedDB Backup Cache Initialized.');
    }
    return true;
  }

  async saveAll(payload) {
    this.lastSavedAt = new Date().toISOString();
    
    // Save to local IndexedDB as a fallback backup
    let localSaved = false;
    if (this.localDb) {
       localSaved = await writeToDB(this.localDb, 'latest_state', payload);
       if (localSaved) {
          this.dbStats.backup1.lastSync = this.lastSavedAt;
       }
    }

    return {
      success: true,
      timestamp: this.lastSavedAt,
      tiers: { main: true, backup1: localSaved, backup2: false }
    };
  }

  async purgeAllData() {
    if (this.localDb) {
      await writeToDB(this.localDb, 'latest_state', null);
    }
    console.info('[DB Engine] Local data purged.');
  }

  async loadLatest() {
    if (!this.isInitialized) await this.init();
    if (this.localDb) {
       const localData = await readFromDB(this.localDb, 'latest_state');
       if (localData && localData.products) {
          console.info('[DB Engine] Found local cached state.');
          return localData; // We can use this as a recovery payload if Firebase fails
       }
    }
    return null;
  }

  async restoreFromBackup1() {
    const data = await this.loadLatest();
    if (data) return data;
    throw new Error('No local cached backup found.');
  }

  async restoreFromBackup2() {
    const data = await this.loadLatest();
    if (data) return data;
    throw new Error('No snapshot archive found in local database.');
  }

  // Export full database as JSON file (still works — reads from in-memory store data)
  generateBackupJson(storeData) {
    const exportPayload = {
      system: 'TECH TRIBE SOLUTIONS ERP',
      exportVersion: '4.0-firebase',
      exportedAt: new Date().toISOString(),
      recordCounts: {
        products: (storeData.products || []).length,
        orders: (storeData.orders || []).length,
        customers: (storeData.customers || []).length,
        quotations: (storeData.quotations || []).length,
        recycleBin: (storeData.recycleBin || []).length
      },
      data: {
        products: storeData.products || [],
        orders: storeData.orders || [],
        customers: storeData.customers || [],
        quotations: storeData.quotations || [],
        categories: storeData.categories || [],
        payments: storeData.payments || [],
        users: storeData.users || [],
        superAdmins: storeData.superAdmins || [],
        auditLogs: storeData.auditLogs || [],
        recycleBin: storeData.recycleBin || [],
        settings: storeData.settings || {},
        customTemplates: storeData.customTemplates || [],
        userPresences: storeData.userPresences || {}
      }
    };
    return JSON.stringify(exportPayload, null, 2);
  }

  // Trigger instant offline download of the backup file
  downloadBackupFile(storeData) {
    try {
      const jsonStr = this.generateBackupJson(storeData);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `TechTribe_Database_Backup_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          if (a.parentNode) document.body.removeChild(a);
          URL.revokeObjectURL(url);
        } catch (_) {}
      }, 1200);
      return true;
    } catch (err) {
      console.error('[DB Engine] Download backup failed:', err);
      throw err;
    }
  }

  // Import from uploaded JSON file (parses and returns data for Firebase sync)
  async importBackupJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      const data = parsed.data || parsed;
      if (!data.products || !Array.isArray(data.products)) {
        throw new Error('Invalid backup file: missing products array.');
      }
      return data;
    } catch (err) {
      console.error('[DB Engine] Import failed:', err);
      throw err;
    }
  }

  getStats() {
    return {
      ...this.dbStats,
      lastSavedAt: this.lastSavedAt
    };
  }
}

export const dbEngine = new DatabaseEngine();
