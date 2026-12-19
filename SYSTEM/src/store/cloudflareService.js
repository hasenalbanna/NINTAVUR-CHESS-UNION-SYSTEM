// ==========================================================================
// NINTAVUR CHESS UNION — CLOUDFLARE D1 SYNC CLIENT (SESSION-ONLY JWT)
// ==========================================================================

const CF_URL_KEY = 'ncu_cf_worker_url';
const CF_GOOGLE_KEY = 'ncu_cf_google_client_id';
const CF_JWT_KEY = 'ncu_cf_jwt';

function readSessionToken() {
  try {
    if (typeof localStorage !== 'undefined') {
      const ls = (localStorage.getItem(CF_JWT_KEY) || '').trim();
      if (ls) return ls;
    }
    if (typeof sessionStorage !== 'undefined') {
      const ss = (sessionStorage.getItem(CF_JWT_KEY) || '').trim();
      if (ss) {
        try { if (typeof localStorage !== 'undefined') localStorage.setItem(CF_JWT_KEY, ss); } catch (_) {}
        return ss;
      }
    }
  } catch (_) {}
  return '';
}

function writeSessionToken(token) {
  try {
    if (typeof localStorage !== 'undefined') {
      if (token) localStorage.setItem(CF_JWT_KEY, String(token));
      else localStorage.removeItem(CF_JWT_KEY);
    }
    if (typeof sessionStorage !== 'undefined') {
      if (token) sessionStorage.setItem(CF_JWT_KEY, String(token));
      else sessionStorage.removeItem(CF_JWT_KEY);
    }
  } catch (_) {}
}

export function clearCloudflareToken() {
  writeSessionToken('');
}

export function getCloudflareConfig() {
  try {
    const envUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CF_WORKER_URL) || '';
    const envGoogle = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_CLIENT_ID) || '';
    return {
      workerUrl: (localStorage.getItem(CF_URL_KEY) || envUrl || '').trim().replace(/\/+$/, ''),
      googleClientId: (localStorage.getItem(CF_GOOGLE_KEY) || envGoogle || '').trim(),
      token: readSessionToken()
    };
  } catch (_) {
    return { workerUrl: '', googleClientId: '', token: '' };
  }
}

export function setCloudflareConfig({ workerUrl, googleClientId }) {
  try {
    if (workerUrl !== undefined) localStorage.setItem(CF_URL_KEY, String(workerUrl).trim().replace(/\/+$/, ''));
    if (googleClientId !== undefined) localStorage.setItem(CF_GOOGLE_KEY, String(googleClientId).trim());
  } catch (_) {}
}

export function isCloudflareConfigured() {
  return Boolean(getCloudflareConfig().workerUrl);
}

async function cfFetch(path, options = {}) {
  const { workerUrl, token } = getCloudflareConfig();
  if (!workerUrl) throw new Error('Cloudflare Worker URL is not configured.');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${workerUrl}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    clearCloudflareToken();
  }
  if (!res.ok) throw new Error(data.error || `Cloudflare API error (${res.status})`);
  return data;
}

export async function cloudflareHealth() {
  return await cfFetch('/api/health', { method: 'GET' });
}

export async function cloudflareFetchPublicExplore() {
  const { workerUrl } = getCloudflareConfig();
  if (!workerUrl) throw new Error('Cloudflare Worker URL is not configured.');
  const res = await fetch(`${workerUrl}/api/public/explore`, { method: 'GET' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Failed to load public NCU data (${res.status})`);
  return data;
}

export async function cloudflareLogin(email, password, turnstileToken = '') {
  const data = await cfFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, turnstileToken })
  });
  if (data?.token) writeSessionToken(data.token);
  return data;
}

export async function cloudflareGoogleLogin(idToken) {
  const data = await cfFetch('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken })
  });
  if (data?.token) writeSessionToken(data.token);
  return data;
}

export async function cloudflareChangePassword(currentPassword, newPassword) {
  return await cfFetch('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword })
  });
}

export async function cloudflareListUsers() {
  return await cfFetch('/api/users', { method: 'GET' });
}

export async function cloudflareUpsertUser(userPayload) {
  return await cfFetch('/api/users', {
    method: 'POST',
    body: JSON.stringify(userPayload)
  });
}

export async function cloudflareDeleteUser(idOrEmail) {
  return await cfFetch(`/api/users/${encodeURIComponent(idOrEmail)}`, { method: 'DELETE' });
}

export async function cloudflareBootstrap() {
  return await cfFetch('/api/sync/bootstrap', { method: 'GET' });
}

export async function cloudflarePushBatch(payload) {
  return await cfFetch('/api/sync/batch', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function cloudflareSecurityEvents() {
  return await cfFetch('/api/security/events', { method: 'GET' });
}

export async function cloudflareListSnapshots() {
  return await cfFetch('/api/backup/snapshots', { method: 'GET' });
}

export async function cloudflareRunSnapshot(kind = 'manual') {
  return await cfFetch('/api/backup/run', {
    method: 'POST',
    body: JSON.stringify({ kind })
  });
}

export async function cloudflareRestoreSnapshot(snapshotId) {
  return await cfFetch('/api/backup/restore', {
    method: 'POST',
    body: JSON.stringify({ snapshotId })
  });
}

export async function cloudflareDownloadSnapshot(snapshotId) {
  return await cfFetch(`/api/backup/download/${encodeURIComponent(snapshotId)}`, { method: 'GET' });
}

export async function cloudflareExportBackup() {
  return await cfFetch('/api/backup/export', { method: 'GET' });
}

export async function cloudflareFetchFidePlayer(fideId) {
  const cleanId = String(fideId || '').replace(/\D/g, '');
  if (!cleanId) throw new Error('Enter a valid numeric FIDE ID first.');
  return await cfFetch(`/api/fide/player/${encodeURIComponent(cleanId)}`, { method: 'GET' });
}

export async function cloudflareFetchFideTournamentUrl(url) {
  return await cfFetch('/api/fide/tournament', {
    method: 'POST',
    body: JSON.stringify({ url: String(url || '').trim() })
  });
}

export async function cloudflareSaveOwnProfile(payload) {
  return await cfFetch('/api/portal/profile', {
    method: 'POST',
    body: JSON.stringify(payload || {})
  });
}

export async function cloudflareSubmitNameRequest(payload) {
  return await cfFetch('/api/portal/name-request', {
    method: 'POST',
    body: JSON.stringify(payload || {})
  });
}

export async function cloudflareSubmitNcuDonation(payload) {
  return await cfFetch('/api/portal/ncu-fund-donate', {
    method: 'POST',
    body: JSON.stringify(payload || {})
  });
}

export async function cloudflareFetchFeedback() {
  return await cfFetch('/api/portal/feedback', { method: 'GET' });
}

export async function cloudflareSubmitFeedback(payload) {
  return await cfFetch('/api/portal/feedback', {
    method: 'POST',
    body: JSON.stringify(payload || {})
  });
}

export async function cloudflareReplyFeedback(payload) {
  return await cfFetch('/api/portal/feedback/reply', {
    method: 'POST',
    body: JSON.stringify(payload || {})
  });
}

export async function cloudflareTrackActivity(payload) {
  const { workerUrl, token } = getCloudflareConfig();
  if (!workerUrl || !token) return null;
  return await cfFetch('/api/telemetry/track', {
    method: 'POST',
    body: JSON.stringify(payload || {})
  }).catch(() => null);
}

export async function cloudflareFetchActivityMonitor() {
  return await cfFetch('/api/admin/activity-monitor', { method: 'GET' });
}
