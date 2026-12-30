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

export const publicApi = {
  list: () => call('/api/public/tournaments', { auth: false }),
  get: id => call(`/api/public/tournaments/${encodeURIComponent(id)}`, { auth: false }),
  ratings: () => call('/api/public/ncu-ratings', { auth: false })
};

export const profileApi = {
  get: () => call('/api/tournaments/my-profile'),
  uploadPhoto: photoUrl => call('/api/tournaments/my-profile/photo', { method: 'POST', body: { photoUrl } }),
  arbiterSetResult: (tournamentId, gameId, result) =>
    call(`/api/tournaments/${encodeURIComponent(tournamentId)}/arbiter-result`, { method: 'POST', body: { gameId, result } })
};

export const adminApi = {
  list: () => call('/api/tournaments'),
  get: id => call(`/api/tournaments/${id}`),
  save: payload => call('/api/tournaments', { method: 'POST', body: payload }),
  remove: id => call(`/api/tournaments/${id}`, { method: 'DELETE' }),
  publish: id => call(`/api/tournaments/${id}/publish`, { method: 'POST' }),
  unpublish: id => call(`/api/tournaments/${id}/unpublish`, { method: 'POST' }),
  savePlayers: (id, players) => call(`/api/tournaments/${id}/players`, { method: 'PUT', body: { players } }),
  editPlayer: (id, playerId, payload) =>
    call(`/api/tournaments/${id}/players/${playerId}/edit`, { method: 'POST', body: payload }),
  mergePlayer: (id, playerId, payload) =>
    call(`/api/tournaments/${id}/players/${playerId}/merge`, { method: 'POST', body: payload }),
  mergeLocalPlayers: (id, keepPlayerId, payload) =>
    call(`/api/tournaments/${id}/players/${keepPlayerId}/merge-local`, { method: 'POST', body: payload }),
  auditLogs: id => call(`/api/tournaments/${id}/audit-logs`),
  archiveExport: () => call('/api/tournaments/archive-export'),
  deletePlayer: (id, playerId) =>
    call(`/api/tournaments/${id}/players/${playerId}`, { method: 'DELETE' }),
  withdraw: (id, playerId, withdrawn) =>
    call(`/api/tournaments/${id}/players/${playerId}/withdraw`, { method: 'POST', body: { withdrawn } }),
  saveRound: (id, round, pairings) =>
    call(`/api/tournaments/${id}/rounds`, { method: 'POST', body: { round, pairings } }),
  removeRound: (id, round, opts = {}) => {
    const qs = new URLSearchParams();
    if (opts.note) qs.set('note', opts.note);
    if (opts.force) qs.set('force', '1');
    const q = qs.toString();
    return call(`/api/tournaments/${id}/rounds/${round}${q ? `?${q}` : ''}`, { method: 'DELETE' });
  },
  setResult: (id, gameId, result, opts = {}) =>
    call(`/api/tournaments/${id}/games/${gameId}`, { method: 'POST', body: { result, revisedNote: opts.revisedNote || '' } }),
  finish: id => call(`/api/tournaments/${id}/finish`, { method: 'POST' }),
  syncRatings: id => call(`/api/tournaments/${id}/sync-ratings`, { method: 'POST' }),
  backup: id => call(`/api/tournaments/${id}/backup`),
  restore: payload => call('/api/tournaments/restore', { method: 'POST', body: payload }),
  cloudBackups: () => call('/api/tournaments/cloud-backups'),
  downloadCloudBackup: snapId => call(`/api/tournaments/cloud-backups/${encodeURIComponent(snapId)}/download`),
  restoreCloudBackup: snapId => call(`/api/tournaments/cloud-backups/${encodeURIComponent(snapId)}/restore`, { method: 'POST' }),
  ratings: () => call('/api/tournaments/ratings'),
  adjustRating: payload => call('/api/tournaments/ratings/adjust', { method: 'POST', body: payload })
};
