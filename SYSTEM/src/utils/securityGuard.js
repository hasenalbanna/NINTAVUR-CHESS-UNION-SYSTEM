// ==========================================================================
// NINTAVUR CHESS UNION — CLIENT SECURITY GUARD
// PBKDF2-SHA256 • 10h Session Signature (_sig) • 15-Min Idle Auto-Logout
// Brute-Force Lockout • Cross-Tab Logout Sync
// ==========================================================================

const SESSION_NONCE_KEY = 'ncu_sec_nonce';
const LOGIN_GUARD_KEY = 'ncu_login_guard_v1';
const FORCE_LOGOUT_KEY = 'ncu_force_logout_ts';
const SECURITY_CHANNEL = 'ncu_security_bus';

export const SESSION_SHIFT_MS = 10 * 60 * 60 * 1000; // 10 hours
export const IDLE_TIMEOUT_MS = 15 * 60 * 1000;  // 15 minutes
export const IDLE_WARN_MS = 60 * 1000;          // 60-second countdown at 14m
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes

function getSessionNonce() {
  if (typeof sessionStorage === 'undefined') return 'NCU-fallback-nonce';
  try {
    let nonce = sessionStorage.getItem(SESSION_NONCE_KEY);
    if (!nonce) {
      const rnd = new Uint8Array(16);
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(rnd);
      } else {
        for (let i = 0; i < 16; i++) rnd[i] = Math.floor(Math.random() * 256);
      }
      nonce = Array.from(rnd).map(b => b.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem(SESSION_NONCE_KEY, nonce);
    }
    return nonce;
  } catch (_) {
    return 'NCU-fallback-nonce';
  }
}

function fnv1aHash(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function computeSessionSig(user, nonce) {
  const payload = [
    String(user?.id || ''),
    String(user?.email || '').toLowerCase().trim(),
    String(user?.role || '').toLowerCase().trim(),
    JSON.stringify(Array.isArray(user?.allowedPages) ? user.allowedPages : []),
    JSON.stringify(Array.isArray(user?.allowedActions) ? user.allowedActions : []),
    String(user?.sessionExpiresAt || 0),
    String(nonce || '')
  ].join('|');
  return fnv1aHash(payload);
}

export function signSessionUser(user) {
  if (!user || typeof user !== 'object') return null;
  const nonce = getSessionNonce();
  const cleanUser = { ...user };
  // Never persist raw password inside active session object
  delete cleanUser.password;
  delete cleanUser.passwordHash;
  delete cleanUser.password_hash;
  if (!cleanUser.sessionExpiresAt) {
    cleanUser.sessionExpiresAt = Date.now() + SESSION_SHIFT_MS;
  }
  cleanUser._sig = computeSessionSig(cleanUser, nonce);
  return cleanUser;
}

export function verifySessionUser(user) {
  if (!user || typeof user !== 'object' || !user.email) return null;
  const exp = Number(user.sessionExpiresAt || 0);
  if (!exp || Date.now() > exp) return null;
  const nonce = getSessionNonce();
  const expected = computeSessionSig(user, nonce);
  if (!user._sig || user._sig !== expected) return null;
  return user;
}

export function validatePasswordStrength(password) {
  const pw = String(password || '');
  if (pw.length < 8) return { ok: false, error: 'Password must be at least 8 characters long.' };
  if (pw.length > 128) return { ok: false, error: 'Password must be 128 characters or fewer.' };
  return { ok: true };
}

export async function hashPasswordPbkdf2(password, saltHex = '') {
  const enc = new TextEncoder();
  const salt = saltHex
    ? new Uint8Array(saltHex.match(/.{2}/g).map(h => parseInt(h, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password || '')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  const sHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
  const hHex = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
  return `pbkdf2$${sHex}$${hHex}`;
}

export async function verifyPasswordPbkdf2(password, storedHash) {
  if (!storedHash || !String(storedHash).startsWith('pbkdf2$')) return false;
  const parts = String(storedHash).split('$');
  if (parts.length !== 3) return false;
  const [, saltHex, hashHex] = parts;
  const candidate = await hashPasswordPbkdf2(password, saltHex);
  const expected = `pbkdf2$${saltHex}$${hashHex}`;
  if (candidate.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

// ==========================================================================
// BRUTE-FORCE LOGIN LOCKOUT (5 attempts -> 5 minute lockout)
// ==========================================================================
function readGuardMap() {
  try {
    const raw = localStorage.getItem(LOGIN_GUARD_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function writeGuardMap(map) {
  try {
    localStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify(map || {}));
  } catch (_) {}
}

export function checkLoginLockout(email) {
  const key = String(email || '').toLowerCase().trim();
  if (!key) return { locked: false };
  const map = readGuardMap();
  const rec = map[key];
  if (!rec) return { locked: false };
  const now = Date.now();
  if (rec.lockedUntil && now < rec.lockedUntil) {
    const secs = Math.ceil((rec.lockedUntil - now) / 1000);
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return {
      locked: true,
      remainingSeconds: secs,
      message: `Account temporarily locked due to ${MAX_LOGIN_ATTEMPTS} failed attempts. Try again in ${mins}m ${String(rem).padStart(2, '0')}s.`
    };
  }
  if (rec.lockedUntil && now >= rec.lockedUntil) {
    delete map[key];
    writeGuardMap(map);
  }
  return { locked: false };
}

export function recordLoginFailure(email) {
  const key = String(email || '').toLowerCase().trim();
  if (!key) return { locked: false, attemptsLeft: MAX_LOGIN_ATTEMPTS };
  const map = readGuardMap();
  const prev = map[key] || { count: 0, lockedUntil: 0 };
  const count = (prev.count || 0) + 1;
  const lockedUntil = count >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0;
  map[key] = { count, lockedUntil, updatedAt: Date.now() };
  writeGuardMap(map);
  return {
    locked: Boolean(lockedUntil),
    attemptsLeft: Math.max(0, MAX_LOGIN_ATTEMPTS - count)
  };
}

export function clearLoginFailures(email) {
  const key = String(email || '').toLowerCase().trim();
  if (!key) return;
  const map = readGuardMap();
  if (map[key]) {
    delete map[key];
    writeGuardMap(map);
  }
}

// ==========================================================================
// CROSS-TAB LOGOUT SYNCHRONIZATION
// ==========================================================================
let _secBc = null;
function getSecChannel() {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!_secBc) {
    try { _secBc = new BroadcastChannel(SECURITY_CHANNEL); } catch (_) {}
  }
  return _secBc;
}

export function broadcastForceLogout() {
  try {
    const ts = String(Date.now());
    localStorage.setItem(FORCE_LOGOUT_KEY, ts);
    const ch = getSecChannel();
    if (ch) ch.postMessage({ type: 'FORCE_LOGOUT', ts });
  } catch (_) {}
}

export function listenCrossTabLogout(onForceLogout) {
  if (typeof window === 'undefined' || typeof onForceLogout !== 'function') return () => {};
  const ch = getSecChannel();
  const onMsg = (ev) => {
    if (ev?.data?.type === 'FORCE_LOGOUT') onForceLogout();
  };
  const onStorage = (ev) => {
    if (ev?.key === FORCE_LOGOUT_KEY && ev?.newValue) onForceLogout();
  };
  if (ch) ch.addEventListener('message', onMsg);
  window.addEventListener('storage', onStorage);
  return () => {
    if (ch) ch.removeEventListener('message', onMsg);
    window.removeEventListener('storage', onStorage);
  };
}

// ==========================================================================
// 15-MINUTE IDLE AUTO-LOGOUT & 60-SECOND COUNTDOWN WARNING BANNER
// ==========================================================================
let _idleTimerHandle = null;
let _idleCleanupFns = [];

function removeIdleBanner() {
  const el = typeof document !== 'undefined' ? document.getElementById('NCU-idle-warning-banner') : null;
  if (el) el.remove();
}

function showOrUpdateIdleBanner(secondsLeft, onStay, onLogoutNow) {
  if (typeof document === 'undefined') return;
  let banner = document.getElementById('NCU-idle-warning-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'NCU-idle-warning-banner';
    banner.setAttribute('role', 'alert');
    banner.style.cssText = [
      'position:fixed',
      'right:16px',
      'bottom:76px',
      'z-index:999999',
      'max-width:340px',
      'padding:14px 16px',
      'border-radius:14px',
      'background:#0f172a',
      'color:#f8fafc',
      'border:1px solid rgba(245,158,11,0.55)',
      'box-shadow:0 18px 40px rgba(0,0,0,0.38)',
      'font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif',
      'display:flex',
      'flex-direction:column',
      'gap:10px'
    ].join(';');
    banner.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong style="font-size:13px;color:#fbbf24;">Session Idle Timeout</strong>
        <span id="NCU-idle-countdown" style="font-family:monospace;font-size:13px;font-weight:800;color:#fef3c7;">${secondsLeft}s</span>
      </div>
      <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">
        No activity detected. For academy data security, you will be signed out automatically.
      </div>
      <div style="display:flex;gap:8px;">
        <button id="NCU-idle-stay-btn" type="button" style="flex:1;padding:7px 10px;border-radius:8px;border:none;background:#16a34a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Stay Signed In</button>
        <button id="NCU-idle-logout-btn" type="button" style="padding:7px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;">Sign Out Now</button>
      </div>
    `;
    document.body.appendChild(banner);
    banner.querySelector('#NCU-idle-stay-btn')?.addEventListener('click', onStay);
    banner.querySelector('#NCU-idle-logout-btn')?.addEventListener('click', onLogoutNow);
  } else {
    const cnt = banner.querySelector('#NCU-idle-countdown');
    if (cnt) cnt.textContent = `${secondsLeft}s`;
  }
}

export function stopIdleMonitor() {
  if (_idleTimerHandle) {
    clearInterval(_idleTimerHandle);
    _idleTimerHandle = null;
  }
  _idleCleanupFns.forEach(fn => { try { fn(); } catch (_) {} });
  _idleCleanupFns = [];
  removeIdleBanner();
}

export function startIdleMonitor({ getCurrentUser, onTimeout }) {
  stopIdleMonitor();
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let lastActivityAt = Date.now();

  const touchActivity = () => {
    lastActivityAt = Date.now();
    removeIdleBanner();
  };

  const events = ['pointerdown', 'keydown', 'mousemove', 'scroll', 'click', 'touchstart'];
  events.forEach(evt => {
    window.addEventListener(evt, touchActivity, { passive: true });
    _idleCleanupFns.push(() => window.removeEventListener(evt, touchActivity));
  });

  const checkSessionAndIdle = () => {
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (!user) {
      stopIdleMonitor();
      return;
    }
    if (!verifySessionUser(user)) {
      stopIdleMonitor();
      if (typeof onTimeout === 'function') onTimeout('Session expired or invalidated.');
      return;
    }
    const idleMs = Date.now() - lastActivityAt;
    if (idleMs >= IDLE_TIMEOUT_MS) {
      stopIdleMonitor();
      if (typeof onTimeout === 'function') onTimeout('Signed out automatically after 15 minutes of inactivity.');
      return;
    }
    const remainingMs = IDLE_TIMEOUT_MS - idleMs;
    if (remainingMs <= IDLE_WARN_MS) {
      showOrUpdateIdleBanner(
        Math.max(1, Math.ceil(remainingMs / 1000)),
        touchActivity,
        () => {
          stopIdleMonitor();
          if (typeof onTimeout === 'function') onTimeout('Signed out by user.');
        }
      );
    } else {
      removeIdleBanner();
    }
  };

  const onWake = () => checkSessionAndIdle();
  document.addEventListener('visibilitychange', onWake);
  window.addEventListener('focus', onWake);
  _idleCleanupFns.push(() => document.removeEventListener('visibilitychange', onWake));
  _idleCleanupFns.push(() => window.removeEventListener('focus', onWake));

  _idleTimerHandle = setInterval(checkSessionAndIdle, 1000);
}
