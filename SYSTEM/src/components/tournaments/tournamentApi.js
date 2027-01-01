// Talks to the NCU Worker. Public calls need no login; admin calls send the saved login token.

const API_BASE = String(
  import.meta.env?.VITE_API_BASE_URL ||
  import.meta.env?.VITE_CF_API_URL ||
  import.meta.env?.VITE_API_URL ||
  'https://nintavur-chess-union-api.nintavurchessunion.workers.dev'
).replace(/\/$/, '');

const token = () => {
  try { return localStorage.getItem('ncu_cf_jwt') || sessionStorage.getItem('ncu_cf_jwt') || ''; }
  catch { return ''; }
};

async function call(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && token()) headers.Authorization = `Bearer ${token()}`;
  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. Check your internet and try again.');
  }
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
  return data;
}

// Instant SWR cache (Memory + localStorage) — renders in <1ms with zero loading flash!
const memCache = new Map();
const CACHE_PREFIX = 'ncu__tncache_v1:';

export function readTnCache(key) {
  if (memCache.has(key)) return memCache.get(key);
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.v !== undefined) {
      memCache.set(key, parsed.v);
      return parsed.v;
    }
  } catch {}
  return null;
}

export function writeTnCache(key, value) {
  memCache.set(key, value);
  try {
    const payload = JSON.stringify({ t: Date.now(), v: value });
    // Avoid blowing localStorage quota with giant payloads (> 900 KB)
    if (payload.length < 900000) localStorage.setItem(CACHE_PREFIX + key, payload);
  } catch {}
}

export function clearTnCache(id = '') {
  const keys = ['pub:list', 'adm:list'];
  if (id) keys.push(`pub:t:${id}`, `adm:t:${id}`);
  for (const k of keys) {
    memCache.delete(k);
    try { localStorage.removeItem(CACHE_PREFIX + k); } catch {}
  }
}

async function cachedCall(cacheKey, path, opts) {
  const data = await call(path, opts);
  writeTnCache(cacheKey, data);
  return data;
}

export const publicApi = {
  readListCache: () => readTnCache('pub:list'),
  readGetCache: id => readTnCache(`pub:t:${id}`),
  readRatingsCache: () => readTnCache('pub:ratings'),
  list: () => cachedCall('pub:list', '/api/public/tournaments', { auth: false }),
  get: id => cachedCall(`pub:t:${id}`, `/api/public/tournaments/${encodeURIComponent(id)}`, { auth: false }),
  ratings: () => cachedCall('pub:ratings', '/api/public/ncu-ratings', { auth: false })
};

export const profileApi = {
  readCache: () => readTnCache('my:profile'),
  get: () => cachedCall('my:profile', '/api/tournaments/my-profile'),
  uploadPhoto: photoUrl => { clearTnCache(); return call('/api/tournaments/my-profile/photo', { method: 'POST', body: { photoUrl } }); },
  arbiterSetResult: (tournamentId, gameId, result) => {
    clearTnCache(tournamentId);
    return call(`/api/tournaments/${encodeURIComponent(tournamentId)}/arbiter-result`, { method: 'POST', body: { gameId, result } });
  }
};

export const adminApi = {
  readListCache: () => readTnCache('adm:list'),
  readGetCache: id => readTnCache(`adm:t:${id}`),
  list: () => cachedCall('adm:list', '/api/tournaments'),
  get: id => cachedCall(`adm:t:${id}`, `/api/tournaments/${id}`),
  save: payload => { clearTnCache(payload?.id); return call('/api/tournaments', { method: 'POST', body: payload }); },
  remove: id => { clearTnCache(id); return call(`/api/tournaments/${id}`, { method: 'DELETE' }); },
  publish: id => { clearTnCache(id); return call(`/api/tournaments/${id}/publish`, { method: 'POST' }); },
  unpublish: id => { clearTnCache(id); return call(`/api/tournaments/${id}/unpublish`, { method: 'POST' }); },
  savePlayers: (id, players) => { clearTnCache(id); return call(`/api/tournaments/${id}/players`, { method: 'PUT', body: { players } }); },
  editPlayer: (id, playerId, payload) => { clearTnCache(id); return call(`/api/tournaments/${id}/players/${playerId}/edit`, { method: 'POST', body: payload }); },
  mergePlayer: (id, playerId, payload) => { clearTnCache(id); return call(`/api/tournaments/${id}/players/${playerId}/merge`, { method: 'POST', body: payload }); },
  mergeLocalPlayers: (id, keepPlayerId, payload) => { clearTnCache(id); return call(`/api/tournaments/${id}/players/${keepPlayerId}/merge-local`, { method: 'POST', body: payload }); },
  auditLogs: id => call(`/api/tournaments/${id}/audit-logs`),
  archiveExport: () => call('/api/tournaments/archive-export'),
  deletePlayer: (id, playerId) => { clearTnCache(id); return call(`/api/tournaments/${id}/players/${playerId}`, { method: 'DELETE' }); },
  withdraw: (id, playerId, withdrawn) => { clearTnCache(id); return call(`/api/tournaments/${id}/players/${playerId}/withdraw`, { method: 'POST', body: { withdrawn } }); },
  saveRound: (id, round, pairings) => { clearTnCache(id); return call(`/api/tournaments/${id}/rounds`, { method: 'POST', body: { round, pairings } }); },
  removeRound: (id, round, opts = {}) => {
    clearTnCache(id);
    const qs = new URLSearchParams();
    if (opts.note) qs.set('note', opts.note);
    if (opts.force) qs.set('force', '1');
    const q = qs.toString();
    return call(`/api/tournaments/${id}/rounds/${round}${q ? `?${q}` : ''}`, { method: 'DELETE' });
  },
  setResult: (id, gameId, result, opts = {}) => { clearTnCache(id); return call(`/api/tournaments/${id}/games/${gameId}`, { method: 'POST', body: { result, revisedNote: opts.revisedNote || '' } }); },
  finish: id => { clearTnCache(id); return call(`/api/tournaments/${id}/finish`, { method: 'POST' }); },
  syncRatings: id => { clearTnCache(id); return call(`/api/tournaments/${id}/sync-ratings`, { method: 'POST' }); },
  backup: id => call(`/api/tournaments/${id}/backup`),
  restore: payload => { clearTnCache(); return call('/api/tournaments/restore', { method: 'POST', body: payload }); },
  cloudBackups: () => call('/api/tournaments/cloud-backups'),
  downloadCloudBackup: snapId => call(`/api/tournaments/cloud-backups/${encodeURIComponent(snapId)}/download`),
  restoreCloudBackup: snapId => { clearTnCache(); return call(`/api/tournaments/cloud-backups/${encodeURIComponent(snapId)}/restore`, { method: 'POST' }); },
  ratings: () => cachedCall('adm:ratings', '/api/tournaments/ratings'),
  adjustRating: payload => { clearTnCache(); return call('/api/tournaments/ratings/adjust', { method: 'POST', body: payload }); }
};
