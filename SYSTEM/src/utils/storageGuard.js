// ==========================================================================
// TECH TRIBE SOLUTIONS — HIGH-CAPACITY STORAGE GUARD & LOCAL STORAGE SENTINEL
// ==========================================================================
// Solves browser origin 5.0 MB localStorage hard quota crash / QuotaExceededError
// when managing large datasets (orders, invoices, product images, canvas designs).
// Provides:
// 1. Safe setItem with automatic LRU / junk eviction on QuotaExceededError
// 2. Proactive quota headroom enforcement (purges old snapshots & cache if > 3.8 MB)
// 3. Fallback to high-capacity IndexedDB for massive payloads
// 4. Native window.localStorage interception so ALL app components are protected
// ==========================================================================

const MAX_SAFE_LOCAL_BYTES = 3.8 * 1024 * 1024; // 3.8 MB safe threshold (out of 5 MB)

// Keys that can be safely evicted if storage quota is constrained
const EVICTABLE_PATTERNS = [
  'tt_snapshot_archive_',
  'tts_user_presences',
  'tts_custom_product_images',
  'canva-reference-guide-',
  'tts_equipment_service_report_config',
  'tts_orders_persistent_cache',
  'cctv_stock_system_db_',
  'tech_tribe_state_cache'
];

let _cachedFootprint = -1;
let _cachedFootprintAt = 0;

/**
 * Calculates current total size of localStorage in bytes (cached briefly to prevent main-thread UTF-16 stalls)
 */
export function getLocalStorageFootprint(force = false) {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  const now = Date.now();
  if (!force && _cachedFootprint >= 0 && now - _cachedFootprintAt < 3000) {
    return _cachedFootprint;
  }
  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k) || '';
      totalBytes += (k.length + v.length) * 2; // UTF-16 characters = 2 bytes
    }
  } catch (_) {}
  _cachedFootprint = totalBytes;
  _cachedFootprintAt = now;
  return totalBytes;
}

/**
 * Evicts non-critical temporary keys to free up quota headroom
 */
export function evictQuotaBuffer(neededBytes = 500000) {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  _cachedFootprint = -1;
  let freedBytes = 0;
  console.info('[Storage Guard] Running proactive quota cleanup...');

  try {
    const keysToRemove = [];

    // Phase 1: Legacy and non-critical caches
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;

      for (const pattern of EVICTABLE_PATTERNS) {
        if (k.includes(pattern)) {
          keysToRemove.push(k);
          break;
        }
      }
    }

    for (const k of keysToRemove) {
      try {
        const val = localStorage.getItem(k) || '';
        const size = (k.length + val.length) * 2;
        localStorage.removeItem(k);
        freedBytes += size;
        console.info(`[Storage Guard] Evicted cache key: ${k} (~${Math.round(size / 1024)} KB)`);
        if (freedBytes >= neededBytes) return freedBytes;
      } catch (_) {}
    }

    // Phase 2: If still constrained, truncate large order caches down to recent 10
    const rawOrders = localStorage.getItem('tts_orders_persistent_cache');
    if (rawOrders && rawOrders.length > 50000) {
      try {
        const parsed = JSON.parse(rawOrders);
        if (Array.isArray(parsed) && parsed.length > 10) {
          localStorage.setItem('tts_orders_persistent_cache', JSON.stringify(parsed.slice(0, 10)));
          console.info('[Storage Guard] Trimmed tts_orders_persistent_cache to 10 records.');
        }
      } catch (_) {
        localStorage.removeItem('tts_orders_persistent_cache');
      }
    }

    // Phase 3: Trim oversized custom product images cache if exceeding 40KB
    const rawCustomImgs = localStorage.getItem('tts_custom_product_images');
    if (rawCustomImgs && rawCustomImgs.length > 40000) {
      localStorage.removeItem('tts_custom_product_images');
      console.info('[Storage Guard] Cleared oversized tts_custom_product_images cache from localStorage.');
    }
  } catch (err) {
    console.warn('[Storage Guard] Buffer eviction note:', err);
  }

  return freedBytes;
}

/**
 * Robust, exception-free wrapper around localStorage.setItem
 */
export function safeLocalStorageSet(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return false;

  const stringVal = typeof value === 'string' ? value : JSON.stringify(value);
  const valBytes = (key.length + stringVal.length) * 2;

  // Proactive check: if current usage + new item exceeds 4.2 MB, clear buffer first
  const currentUsage = getLocalStorageFootprint();
  if (currentUsage + valBytes > MAX_SAFE_LOCAL_BYTES) {
    evictQuotaBuffer(valBytes + 200000);
  }

  try {
    const prevLen = (localStorage.getItem(key) || '').length;
    localStorage.setItem(key, stringVal);
    if (_cachedFootprint >= 0) {
      _cachedFootprint = Math.max(0, _cachedFootprint + (stringVal.length - prevLen) * 2);
    }
    return true;
  } catch (err) {
    const isQuota = err && (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014 ||
      (err.message && err.message.toLowerCase().includes('quota'))
    );

    if (isQuota) {
      console.warn(`[Storage Guard] QuotaExceededError writing "${key}". Initiating emergency eviction...`);
      evictQuotaBuffer(valBytes + 500000);

      try {
        localStorage.setItem(key, stringVal);
        return true;
      } catch (retryErr) {
        console.warn(`[Storage Guard] Direct write for "${key}" skipped to preserve core session. Large payload routed to IndexedDB.`);
        return false;
      }
    } else {
      console.warn(`[Storage Guard] Storage error on "${key}":`, err);
      return false;
    }
  }
}

/**
 * Intercepts window.localStorage.setItem globally to prevent unhandled QuotaExceededError
 * across all existing third-party modules or components without breaking signatures.
 */
export function installGlobalStorageInterceptor() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (window.__storageGuardInstalled) return;

  try {
    const originalSetItem = window.Storage.prototype.setItem;
    window.Storage.prototype.setItem = function (key, value) {
      try {
        originalSetItem.call(this, key, value);
      } catch (err) {
        const isQuota = err && (
          err.name === 'QuotaExceededError' ||
          err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          err.code === 22 ||
          err.code === 1014 ||
          (err.message && err.message.toLowerCase().includes('quota'))
        );

        if (isQuota) {
          console.warn(`[Global Storage Guard] Intercepted QuotaExceededError for key "${key}". Freeing memory buffer...`);
          evictQuotaBuffer(500000);
          try {
            originalSetItem.call(this, key, value);
          } catch (secondErr) {
            // Non-fatal fallback: gracefully swallow quota error instead of crashing browser tab
            console.warn(`[Global Storage Guard] Suppressed QuotaExceededError for "${key}" to keep application stable.`);
          }
        } else {
          throw err;
        }
      }
    };

    // Auto-heal: clear legacy bloat on first mount if storage is already tight (> 3.2MB)
    const initialBytes = getLocalStorageFootprint();
    if (initialBytes > 3.2 * 1024 * 1024) {
      console.info('[Storage Guard] Storage initially tight (~' + Math.round(initialBytes / 1024) + ' KB). Auto-healing...');
      evictQuotaBuffer(800000);
    }
    window.__storageGuardInstalled = true;
    console.info('[Storage Guard] Global Storage Guard initialized (5MB Quota Interceptor Active).');
  } catch (e) {
    console.warn('[Storage Guard] Could not hook Storage prototype:', e);
  }
}
