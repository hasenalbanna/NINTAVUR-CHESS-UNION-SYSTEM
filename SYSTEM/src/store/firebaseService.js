// ==========================================================================
// NINTAVUR CHESS UNION - CLOUDFLARE D1 CLOUD SYNC ADAPTER
// ==========================================================================
import { cloudflareBootstrap, cloudflarePushBatch, getCloudflareConfig } from './cloudflareService.js';

const SYNC_COLLECTIONS = [
  'branches',
  'coaches',
  'coachAttendanceLogs',
  'coachPayments',
  'ncuFundDonations',
  'expenses',
  'customers',
  'products',
  'orders',
  'quotations',
  'purchases',
  'suppliers',
  'payments',
  'tournaments',
  'attendanceSessions',
  'classSchedules',
  'profileChangeRequests',
  'notifications',
  'goldenTickets',
  'categories',
  'auditLogs',
  'recycleBin'
];

let lastCloudSyncAt = null;
let _syncInFlight = false;

export function initFirebase() {
  const { workerUrl, token } = getCloudflareConfig();
  return { app: null, db: null, rtdb: null, auth: null, isConnected: Boolean(workerUrl && token), lastCloudSyncAt };
}

export async function waitForAuth() {
  return null;
}

export async function signInWithGoogleAuth() {
  throw new Error('Use Google Sign-In on the login screen.');
}

export async function checkGoogleRedirectResult() {
  return null;
}

export async function logoutFirebaseAuth() {
  return true;
}

export function subscribeToAuth(callback) {
  if (typeof callback === 'function') {
    try { callback(null); } catch (_) {}
  }
  return () => {};
}

export async function uploadProductImage() {
  return null;
}

export function normalizeCloudData(data) {
  if (!data || typeof data !== 'object') return null;
  return data;
}

let _pendingSyncData = null;

export async function syncToFirestore(data) {
  const { workerUrl, token } = getCloudflareConfig();
  if (!workerUrl || !token || !data) {
    return false;
  }
  if (_syncInFlight) {
    _pendingSyncData = data;
    return true;
  }
  _syncInFlight = true;
  try {
    const upserts = [];
    for (const col of SYNC_COLLECTIONS) {
      const arr = Array.isArray(data[col]) ? data[col] : [];
      for (const item of arr) {
        if (!item || !item.id) continue;
        upserts.push({
          collection: col,
          id: String(item.id),
          data: item,
          updatedAt: item.updatedAt || data.updatedAt || new Date().toISOString()
        });
      }
    }

    const TOMB_PREFIX_TO_COLLECTION = {
      prod: 'products',
      cust: 'customers',
      supp: 'suppliers',
      pur: 'purchases',
      ord: 'orders',
      quo: 'quotations',
      pay: 'payments',
      br: 'branches',
      coa: 'coaches',
      cls: 'classSchedules',
      trn: 'tournaments',
      att: 'attendanceSessions',
      catt: 'coachAttendanceLogs',
      cpay: 'coachPayments',
      ncuf: 'ncuFundDonations',
      exp: 'expenses',
      fb: 'feedbackMessages',
      ncreq: 'profileChangeRequests',
      notif: 'notifications',
      gtkt: 'goldenTickets',
      bin: 'recycleBin'
    };
    const deleteEntries = [];
    const deletedIds = data.settings?.deletedIds || {};
    if (deletedIds && typeof deletedIds === 'object') {
      for (const [k, v] of Object.entries(deletedIds)) {
        if (SYNC_COLLECTIONS.includes(k)) {
          const idList = Array.isArray(v) ? v : Object.keys(v || {});
          for (const id of idList) {
            if (id) deleteEntries.push({ collection: k, id: String(id), ts: 0 });
          }
          continue;
        }
        const colonIdx = k.indexOf(':');
        if (colonIdx > 0 && typeof v === 'string' && v.startsWith('D|')) {
          const prefix = k.slice(0, colonIdx);
          const recId = k.slice(colonIdx + 1);
          const col = TOMB_PREFIX_TO_COLLECTION[prefix];
          if (col && recId && SYNC_COLLECTIONS.includes(col)) {
            deleteEntries.push({ collection: col, id: recId, ts: Date.parse(v.slice(2)) || 0 });
          }
        }
      }
    }
    deleteEntries.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const deletes = deleteEntries.map(({ collection, id }) => ({ collection, id }));

    const kvSettings = {};
    if (data.settings) kvSettings.settings = data.settings;
    if (Array.isArray(data.superAdmins)) kvSettings.superAdmins = data.superAdmins;

    const CHUNK = 180;
    if (upserts.length === 0 && deletes.length === 0) {
      await cloudflarePushBatch({ upserts: [], deletes: [], settings: kvSettings });
    } else {
      for (let i = 0; i < Math.max(1, upserts.length); i += CHUNK) {
        const upChunk = upserts.slice(i, i + CHUNK);
        const delChunk = i === 0 ? deletes.slice(0, 50) : [];
        await cloudflarePushBatch({
          upserts: upChunk,
          deletes: delChunk,
          settings: i === 0 ? kvSettings : {}
        });
      }
    }

    lastCloudSyncAt = new Date().toISOString();
    return true;
  } catch (err) {
    console.warn('[Cloudflare D1 Sync] Push failed:', err?.message || err);
    return false;
  } finally {
    _syncInFlight = false;
    if (_pendingSyncData) {
      const nextData = _pendingSyncData;
      _pendingSyncData = null;
      syncToFirestore(nextData).catch(() => {});
    }
  }
}

export async function syncPresenceToFirestore() {
  return false;
}

export function subscribePresence() {
  return () => {};
}

export async function fetchFromFirestore() {
  const { workerUrl, token } = getCloudflareConfig();
  if (!workerUrl || !token) return null;
  try {
    const res = await cloudflareBootstrap();
    if (!res?.ok) return null;
    lastCloudSyncAt = res.ts || new Date().toISOString();
    const cols = res.collections || {};
    const kv = res.settings || {};
    return {
      ...cols,
      ...(typeof res.profileLinked === 'boolean' ? { profileLinked: res.profileLinked } : {}),
      ...(typeof res.globalMaxStudentNum === 'number' ? { globalMaxStudentNum: res.globalMaxStudentNum } : {}),
      ...(res.user ? { currentUser: res.user } : {}),
      ...(kv.settings ? { settings: kv.settings } : {}),
      ...(Array.isArray(kv.superAdmins) ? { superAdmins: kv.superAdmins } : {}),
      updatedAt: lastCloudSyncAt
    };
  } catch (err) {
    console.warn('[Cloudflare D1 Sync] Bootstrap failed:', err?.message || err);
    return null;
  }
}

export function subscribeToFirestore(callback) {
  let cancelled = false;
  (async () => {
    const cloudData = await fetchFromFirestore();
    if (cancelled) return;
    if (typeof callback === 'function') {
      callback(cloudData || {});
    }
  })();
  return () => { cancelled = true; };
}

export function subscribeFastCollections() {
  return () => {};
}

export function publishLive() {
  return Promise.resolve(false);
}

export function subscribeLive() {
  return () => {};
}

export function getFirebaseStatus() {
  const { workerUrl, token } = getCloudflareConfig();
  return {
    projectId: workerUrl ? 'cloudflare-d1 (nintavur-chess-union-db)' : 'disconnected',
    authDomain: workerUrl || '',
    isConnected: Boolean(workerUrl && token),
    lastCloudSyncAt
  };
}
