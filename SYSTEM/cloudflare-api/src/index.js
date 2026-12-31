// ==========================================================================
// NINTAVUR CHESS UNION — HARDENED CLOUDFLARE WORKER + D1 SQLITE API
// PBKDF2-SHA256 • Constant-Time Verify • 10h Live-Checked HMAC-SHA256 JWT
// Strict CORS • LK Geo-Fence • Scanner Shield • D1 Rate Limits & Lockouts
// Collection Whitelist • Append-Only Audit Logs • Automated SQL Snapshots
// ==========================================================================

import { handlePublicTournamentRoutes, handleTournamentRoutes } from './tournaments.js';

const COACH_ATTENDANCE_SUPER_ADMIN_EMAIL = 'hasenalbanna123@gmail.com';
const ALLOWED_COLLECTIONS = new Set([
  'products',
  'customers',
  'orders',
  'quotations',
  'purchases',
  'suppliers',
  'payments',
  'branches',
  'coaches',
  'tournaments',
  'attendanceSessions',
  'coachAttendanceLogs',
  'classSchedules',
  'coachPayments',
  'ncuFundDonations',
  'expenses',
  'profileChangeRequests',
  'feedbackMessages',
  'notifications',
  'goldenTickets',
  'categories',
  'auditLogs',
  'recycleBin'
]);

const ALLOWED_KV_KEYS = new Set([
  'settings',
  'creators',
  'templates',
  'superAdmins'
]);

const SCANNER_PATH_RE = /(\/\.env|\/\.git|\/wp-admin|\/wp-login|\/xmlrpc\.php|\/phpmyadmin|\/phpinfo|actual_backup|\.(sql|bak|zip|tar|gz|log|ini)$)/i;

function getAllowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || 'http://localhost:5185,http://127.0.0.1:5185')
    .split(',')
    .map(s => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function buildSecurityHeaders(origin, allowOrigin) {
  const h = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };
  if (allowOrigin && origin) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Vary'] = 'Origin';
  }
  return h;
}

function json(data, status = 200, secHeaders = {}, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...secHeaders, ...extraHeaders }
  });
}

function toB64Url(bytes) {
  let str = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) str += String.fromCharCode(arr[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromB64Url(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hashPassword(password, saltHex = '') {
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

async function verifyPassword(password, stored) {
  if (!stored || !String(stored).startsWith('pbkdf2$')) return false;
  const parts = String(stored).split('$');
  if (parts.length !== 3) return false;
  const [, saltHex, hashHex] = parts;
  const candidate = await hashPassword(password, saltHex);
  return constantTimeEqual(candidate, `pbkdf2$${saltHex}$${hashHex}`);
}

function validatePasswordPolicy(pw) {
  const s = String(pw || '');
  if (s.length < 8 || s.length > 128) {
    return 'Password must be between 8 and 128 characters.';
  }
  return null;
}

async function signJwt(payload, secret, ttlSec = 36000) {
  if (!secret) throw new Error('JWT_SECRET is not configured in Worker Secrets.');
  const enc = new TextEncoder();
  const header = toB64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const body = toB64Url(enc.encode(JSON.stringify({ ...payload, exp })));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`));
  return `${header}.${body}.${toB64Url(sig)}`;
}

async function verifyJwt(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('HMAC', key, fromB64Url(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) return null;
  const payload = JSON.parse(new TextDecoder().decode(fromB64Url(parts[1])));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function sanitizeUser(row) {
  if (!row) return null;
  let perms = {};
  try { perms = row.permissions_json ? JSON.parse(row.permissions_json) : {}; } catch (_) {}
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    allow_google: row.allow_google,
    active: row.active,
    allowedPages: Array.isArray(perms.allowedPages) ? perms.allowedPages : undefined,
    allowedActions: Array.isArray(perms.allowedActions) ? perms.allowedActions : undefined,
    explicitPermissions: perms.explicitPermissions === true ? true : undefined,
    studentId: perms.studentId || undefined,
    coachId: perms.coachId || undefined,
    allowedBranchIds: Array.isArray(perms.allowedBranchIds) ? perms.allowedBranchIds.map(String).filter(Boolean) : undefined,
    avatar: row.avatar,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

async function logSecurityEvent(env, { eventType, ip = '', country = '', path = '', email = '', detail = '' }) {
  try {
    const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await env.DB.prepare(
      'INSERT INTO security_events (id, event_type, ip, country, path, email, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, eventType, ip, country, path, email, detail, new Date().toISOString()).run();
  } catch (_) {}
}

let _activitySchemaEnsured = false;
async function ensureActivitySchema(env) {
  if (_activitySchemaEnsured) return;
  try {
    await env.DB.prepare(
      'CREATE TABLE IF NOT EXISTS user_activity_logs (id TEXT PRIMARY KEY, user_id TEXT DEFAULT "", email TEXT NOT NULL, user_name TEXT DEFAULT "", role TEXT DEFAULT "viewer", auth_provider TEXT DEFAULT "google", event_type TEXT NOT NULL, page_id TEXT DEFAULT "", page_label TEXT DEFAULT "", action_name TEXT DEFAULT "", detail TEXT DEFAULT "", device TEXT DEFAULT "", ip TEXT DEFAULT "", country TEXT DEFAULT "", session_id TEXT DEFAULT "", created_at TEXT NOT NULL)'
    ).run();
    await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_activity_email ON user_activity_logs(email, created_at DESC)').run();
    await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_activity_created ON user_activity_logs(created_at DESC)').run();
    _activitySchemaEnsured = true;
  } catch (_) {}
}

function summarizeUserAgent(ua = '') {
  const s = String(ua || '');
  if (!s) return 'Unknown Device';
  const os = /Android/i.test(s) ? 'Android'
    : /iPhone|iPad|iOS/i.test(s) ? 'iOS'
    : /Windows/i.test(s) ? 'Windows'
    : /Mac OS/i.test(s) ? 'macOS'
    : /Linux/i.test(s) ? 'Linux' : 'Web';
  const br = /Edg\//i.test(s) ? 'Edge'
    : /Chrome\//i.test(s) ? 'Chrome'
    : /Safari\//i.test(s) ? 'Safari'
    : /Firefox\//i.test(s) ? 'Firefox' : 'Browser';
  return `${br} on ${os}`;
}

async function recordActivityEvent(env, evt = {}) {
  try {
    await ensureActivitySchema(env);
    const now = new Date().toISOString();
    const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await env.DB.prepare(
      'INSERT INTO user_activity_logs (id, user_id, email, user_name, role, auth_provider, event_type, page_id, page_label, action_name, detail, device, ip, country, session_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      String(evt.userId || '').slice(0, 80),
      String(evt.email || '').toLowerCase().trim().slice(0, 160),
      String(evt.userName || '').trim().slice(0, 140),
      String(evt.role || 'viewer').slice(0, 40),
      String(evt.authProvider || 'google').slice(0, 30),
      String(evt.eventType || 'page_view').slice(0, 30),
      String(evt.pageId || '').slice(0, 80),
      String(evt.pageLabel || '').slice(0, 120),
      String(evt.actionName || '').slice(0, 100),
      String(evt.detail || '').slice(0, 600),
      String(evt.device || '').slice(0, 80),
      String(evt.ip || '').slice(0, 64),
      String(evt.country || '').slice(0, 16),
      String(evt.sessionId || '').slice(0, 80),
      now
    ).run();
  } catch (_) {}
}

async function checkIpRateLimit(env, key, maxRequests, windowMs) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(key).first();
  if (!row || (now - Number(row.window_start || 0)) >= windowMs) {
    await env.DB.prepare(
      'INSERT INTO rate_limits (key, count, window_start, locked_until) VALUES (?, 1, ?, 0) ON CONFLICT(key) DO UPDATE SET count=1, window_start=excluded.window_start, locked_until=0'
    ).bind(key, now).run();
    return { allowed: true };
  }
  const nextCount = Number(row.count || 0) + 1;
  await env.DB.prepare('UPDATE rate_limits SET count = ? WHERE key = ?').bind(nextCount, key).run();
  if (nextCount > maxRequests) {
    const retrySec = Math.max(1, Math.ceil((windowMs - (now - Number(row.window_start))) / 1000));
    return { allowed: false, retryAfter: retrySec };
  }
  return { allowed: true };
}

async function checkEmailLockout(env, email) {
  const key = `lock:${email}`;
  const now = Date.now();
  const row = await env.DB.prepare('SELECT count, locked_until FROM rate_limits WHERE key = ?').bind(key).first();
  if (row && Number(row.locked_until || 0) > now) {
    const retrySec = Math.ceil((Number(row.locked_until) - now) / 1000);
    return { locked: true, retryAfter: retrySec };
  }
  return { locked: false };
}

async function recordEmailFailure(env, email) {
  const key = `lock:${email}`;
  const now = Date.now();
  const row = await env.DB.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(key).first();
  const resetWindow = !row || (now - Number(row.window_start || 0)) > 600000;
  const nextCount = resetWindow ? 1 : Number(row.count || 0) + 1;
  const lockedUntil = nextCount >= 5 ? now + 300000 : 0; // 5 attempts -> 5 min lockout
  await env.DB.prepare(
    'INSERT INTO rate_limits (key, count, window_start, locked_until) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET count=excluded.count, window_start=excluded.window_start, locked_until=excluded.locked_until'
  ).bind(key, nextCount, resetWindow ? now : Number(row.window_start), lockedUntil).run();
  return { locked: Boolean(lockedUntil), count: nextCount };
}

async function clearEmailFailures(env, email) {
  await env.DB.prepare('DELETE FROM rate_limits WHERE key = ?').bind(`lock:${email}`).run();
}

async function ensureSeedUsers(env) {
  const done = await env.DB.prepare('SELECT value FROM kv_settings WHERE key = ?').bind('_bootstrap_done').first();
  if (done) return;
  const { results } = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').all();
  const now = new Date().toISOString();
  if ((results?.[0]?.cnt || 0) === 0) {
    const adminHash = await hashPassword(env.INITIAL_ADMIN_PASSWORD || 'NintavurChess#2026!');
    await env.DB.prepare(
      'INSERT INTO users (id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)'
    ).bind('user-admin', 'admin@nintavurchess.lk', 'Nintavur Chess Admin', 'admin', adminHash, '{}', 'NC', now, now).run();
  }
  await env.DB.prepare('INSERT OR IGNORE INTO kv_settings (key, value, updated_at) VALUES (?, ?, ?)').bind('_bootstrap_done', '"true"', now).run();
}

async function requireAuth(request, env) {
  const hdr = request.headers.get('Authorization') || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const payload = await verifyJwt(token, env.JWT_SECRET);
  if (!payload || !payload.id) return null;
  // Live D1 verification for instant revocation on delete/deactivate/role change
  const liveRow = await env.DB.prepare('SELECT id, email, name, role, active, permissions_json, allow_google, avatar FROM users WHERE id = ?').bind(payload.id).first();
  if (!liveRow || Number(liveRow.active) !== 1) return null;
  return sanitizeUser(liveRow);
}

async function countOtherActiveAdmins(env, excludeId) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND active = 1 AND id != ?").bind(excludeId).first();
  return Number(row?.cnt || 0);
}

async function runSnapshot(env, kind = 'manual', createdBy = 'system') {
  const snapId = `snap_${Date.now()}`;
  const now = new Date().toISOString();
  const recCntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM records').first();
  const kvCntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM kv_settings').first();
  const usrCntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first();

  await env.DB.batch([
    env.DB.prepare('INSERT INTO backup_index (id, kind, created_by, record_count, kv_count, user_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(snapId, kind, createdBy, Number(recCntRow?.cnt || 0), Number(kvCntRow?.cnt || 0), Number(usrCntRow?.cnt || 0), now),
    env.DB.prepare('INSERT INTO backup_records (snapshot_id, collection, id, data, updated_at, deleted) SELECT ?, collection, id, data, updated_at, deleted FROM records').bind(snapId),
    env.DB.prepare('INSERT INTO backup_kv (snapshot_id, key, value, updated_at) SELECT ?, key, value, updated_at FROM kv_settings').bind(snapId),
    env.DB.prepare('INSERT INTO backup_users (snapshot_id, id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at) SELECT ?, id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at FROM users').bind(snapId),
    env.DB.prepare('INSERT INTO backup_tn_tournaments (snapshot_id, id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, created_by, created_at, updated_at) SELECT ?, id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, created_by, created_at, updated_at FROM tn_tournaments').bind(snapId),
    env.DB.prepare('INSERT INTO backup_tn_players (snapshot_id, id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, rating_before, games_before, rating_after, rating_change, withdrawn) SELECT ?, id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, rating_before, games_before, rating_after, rating_change, withdrawn FROM tn_players').bind(snapId),
    env.DB.prepare('INSERT INTO backup_tn_games (snapshot_id, id, tournament_id, round, board, category, white_id, black_id, result, updated_at) SELECT ?, id, tournament_id, round, board, category, white_id, black_id, result, updated_at FROM tn_games').bind(snapId),
    env.DB.prepare('INSERT INTO backup_tn_ratings (snapshot_id, student_id, name, rating, games, updated_at) SELECT ?, student_id, name, rating, games, updated_at FROM tn_ratings').bind(snapId)
  ]);

  // Prune snapshots beyond latest 14
  const { results: snaps } = await env.DB.prepare('SELECT id FROM backup_index ORDER BY created_at DESC').all();
  const toDelete = (snaps || []).slice(14);
  if (toDelete.length > 0) {
    const pruneStmts = [];
    for (const s of toDelete) {
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_records WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_kv WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_users WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_tn_tournaments WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_tn_players WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_tn_games WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_tn_ratings WHERE snapshot_id = ?').bind(s.id));
      pruneStmts.push(env.DB.prepare('DELETE FROM backup_index WHERE id = ?').bind(s.id));
    }
    await env.DB.batch(pruneStmts);
  }
  return { id: snapId, kind, createdBy, createdAt: now };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runSnapshot(env, 'scheduled', 'cron'));
  },

  async fetch(request, env) {
    const origin = (request.headers.get('Origin') || '').replace(/\/+$/, '');
    const allowedOrigins = getAllowedOrigins(env);
    const originAllowed = !origin || allowedOrigins.includes(origin);
    const secHeaders = buildSecurityHeaders(origin, originAllowed);

    const ip = request.headers.get('CF-Connecting-IP') || '';
    const country = request.cf?.country || '';
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'OPTIONS') {
      if (!originAllowed) return new Response(null, { status: 403, headers: secHeaders });
      return new Response(null, { status: 204, headers: secHeaders });
    }

    try {
      // 1. Scanner & Exploit Path Blocker
      if (SCANNER_PATH_RE.test(path)) {
        await logSecurityEvent(env, { eventType: 'scanner_blocked', ip, country, path });
        return json({ error: 'Forbidden' }, 403, secHeaders);
      }

      // 2. Strict Origin Lock
      if (origin && !originAllowed) {
        await logSecurityEvent(env, { eventType: 'origin_blocked', ip, country, path, detail: origin });
        return json({ error: 'Forbidden: Origin not allowlisted.' }, 403, secHeaders);
      }

      // 3. Health check & Public NCU Routes (exempt from auth & geo-fence)
      if (path === '/api/health' && request.method === 'GET') {
        return json({ ok: true, engine: 'cloudflare-d1', ts: new Date().toISOString() }, 200, secHeaders);
      }

      if (path === '/api/public/ncu-history' && request.method === 'GET') {
        const row = await env.DB.prepare("SELECT value, updated_at FROM kv_settings WHERE key = 'ncu_history_doc'").first();
        let doc = null;
        try { doc = row?.value ? JSON.parse(row.value) : null; } catch (_) {}
        return json({ ok: true, history: doc, updatedAt: row?.updated_at || null }, 200, secHeaders);
      }

      const loadSanitizedExploreData = async () => {
        const [{ results: pubRows }, histRow] = await Promise.all([
          env.DB.prepare("SELECT collection, id, data FROM records WHERE deleted = 0 AND collection IN ('branches', 'tournaments', 'products', 'categories', 'coaches', 'coachAttendanceLogs')").all(),
          env.DB.prepare("SELECT value, updated_at FROM kv_settings WHERE key = 'ncu_history_doc'").first()
        ]);
        const pubCols = { branches: [], tournaments: [], products: [], categories: [], coaches: [], coachAttendanceLogs: [] };
        (pubRows || []).forEach(r => {
          try {
            const d = JSON.parse(r.data);
            if (!d) return;
            if (r.collection === 'branches') {
              pubCols.branches.push({
                id: String(d.id || r.id || ''),
                name: String(d.name || 'NCU Branch'),
                code: String(d.code || ''),
                address: String(d.address || ''),
                city: String(d.city || ''),
                district: String(d.district || ''),
                schedule: String(d.schedule || d.timings || ''),
                seatCapacity: Number(d.seatCapacity ?? d.capacity ?? 0) || 0,
                locationLat: d.locationLat ?? d.lat ?? null,
                locationLng: d.locationLng ?? d.lng ?? null,
                lat: d.locationLat ?? d.lat ?? null,
                lng: d.locationLng ?? d.lng ?? null,
                active: d.active !== false
              });
            } else if (r.collection === 'coaches') {
              if (d.deleted || d.archived) return;
              const sanitizeList = (arr) => Array.isArray(arr) ? arr.map(it => ({
                name: String(it?.name || ''),
                year: String(it?.year || ''),
                startYear: String(it?.startYear || ''),
                endYear: String(it?.endYear || ''),
                detail: String(it?.detail || ''),
                photos: Array.isArray(it?.photos) ? it.photos.filter(Boolean) : (it?.photoUrl ? [String(it.photoUrl)] : [])
              })) : [];
              pubCols.coaches.push({
                id: String(d.id || r.id || ''),
                name: String(d.name || 'NCU Coach'),
                roleTitle: String(d.roleTitle || ''),
                post: String(d.post || ''),
                fideTitle: String(d.fideTitle || ''),
                foaTitle: String(d.foaTitle || ''),
                fideId: String(d.fideId || ''),
                fideRating: Number(d.fideRating) || 0,
                standardRating: Number(d.standardRating || d.fideRating) || 0,
                rapidRating: Number(d.rapidRating) || 0,
                blitzRating: Number(d.blitzRating) || 0,
                fideProfileUrl: String(d.fideProfileUrl || ''),
                lichessId: String(d.lichessId || ''),
                chessComId: String(d.chessComId || ''),
                foaUrl: String(d.foaUrl || ''),
                federation: String(d.federation || 'Sri Lanka'),
                birthYear: d.birthYear || '',
                gender: String(d.gender || ''),
                branchId: String(d.branchId || ''),
                branchName: String(d.branchName || ''),
                branchIds: Array.isArray(d.branchIds) ? d.branchIds.map(String) : [],
                specialization: String(d.specialization || ''),
                qualifications: String(d.qualifications || ''),
                bio: String(d.bio || ''),
                experienceYears: Number(d.experienceYears) || 0,
                adminRatingStars: d.adminRatingStars ?? d.ratingStars ?? d.stars ?? undefined,
                isContentCreator: Boolean(d.isContentCreator),
                contentCreatorChannel: String(d.contentCreatorChannel || ''),
                contentCreatorUrl: String(d.contentCreatorUrl || ''),
                internationalCountries: Array.isArray(d.internationalCountries) ? d.internationalCountries : [],
                tournamentsPlayed: sanitizeList(d.tournamentsPlayed),
                tournamentsArbited: sanitizeList(d.tournamentsArbited),
                leadershipRoles: sanitizeList(d.leadershipRoles),
                schoolsPlayed: sanitizeList(d.schoolsPlayed),
                awards: sanitizeList(d.awards),
                photoUrl: String(d.photoUrl || d.photo || d.avatarDataUrl || ''),
                photo: String(d.photoUrl || d.photo || d.avatarDataUrl || ''),
                heroGradient: String(d.heroGradient || ''),
                status: String(d.status || 'Active'),
                towerFloor: d.towerFloor ?? 2
              });
            } else if (r.collection === 'coachAttendanceLogs') {
              pubCols.coachAttendanceLogs.push({
                id: String(d.id || r.id || ''),
                coachId: String(d.coachId || ''),
                coachName: String(d.coachName || ''),
                branchId: String(d.branchId || ''),
                branchName: String(d.branchName || ''),
                date: String(d.date || ''),
                timeFrom: String(d.timeFrom || ''),
                timeTo: String(d.timeTo || ''),
                status: String(d.status || 'Present'),
                hours: Number(d.hours) || 0,
                teaches: String(d.teaches || d.topic || '')
              });
            } else if (r.collection === 'tournaments') {
              const rawParts = Array.isArray(d.participants) ? d.participants : [];
              const rawPairs = Array.isArray(d.pairings) ? d.pairings : [];
              pubCols.tournaments.push({
                id: String(d.id || r.id || ''),
                code: String(d.code || 'NCU-TRN'),
                name: String(d.name || 'NCU Tournament'),
                date: String(d.date || ''),
                branchName: String(d.branchName || 'All Branches'),
                timeControl: String(d.timeControl || 'Rapid'),
                rounds: Number(d.rounds || 5) || 5,
                status: String(d.status || 'Active'),
                entryFee: Number(d.entryFee || 0) || 0,
                chiefArbiter: String(d.chiefArbiter || 'FA'),
                updatedAt: String(d.updatedAt || ''),
                participants: rawParts.map((p, i) => ({
                  rank: p.rank || i + 1,
                  name: String(p.name || 'Player'),
                  fideId: String(p.fideId || ''),
                  rating: Number(p.rating || 1200) || 1200,
                  branchName: String(p.branchName || ''),
                  category: String(p.category || 'Open'),
                  points: Number(p.points ?? 0) || 0,
                  achievement: String(p.achievement || '')
                })),
                pairings: rawPairs.map(pr => ({
                  round: pr.round || 1,
                  board: pr.board || 1,
                  whiteName: String(pr.whiteName || 'White'),
                  blackName: String(pr.blackName || 'Black'),
                  result: String(pr.result || 'Pending')
                }))
              });
            } else if (r.collection === 'products') {
              if (d.deleted || d.archived) return;
              pubCols.products.push({
                id: String(d.id || r.id || ''),
                name: String(d.name || ''),
                sku: String(d.sku || ''),
                category: String(d.category || ''),
                subcategory: String(d.subcategory || ''),
                brand: String(d.brand || ''),
                sellingPrice: Number(d.sellingPrice ?? d.price ?? 0) || 0,
                stock: Number(d.stock) || 0,
                warranty: String(d.warranty || ''),
                imageUrl: String(d.imageUrl || d.image || ''),
                description: String(d.description || ''),
                updatedAt: String(d.updatedAt || '')
              });
            } else if (r.collection === 'categories') {
              pubCols.categories.push(d);
            }
          } catch (_) {}
        });
        let historyDoc = null;
        try { historyDoc = histRow?.value ? JSON.parse(histRow.value) : null; } catch (_) {}
        return {
          collections: pubCols,
          history: historyDoc,
          historyUpdatedAt: histRow?.updated_at || null,
          support: { whatsapp: '94761123832', phoneDisplay: '0761123832' }
        };
      };

      if (path === '/api/public/explore' && request.method === 'GET') {
        const pub = await loadSanitizedExploreData();
        return json({ ok: true, ...pub, ts: new Date().toISOString() }, 200, secHeaders);
      }

      const pubTnRes = await handlePublicTournamentRoutes({
        request,
        env,
        path,
        method: request.method,
        json,
        headers: secHeaders,
        getAuthUser: async () => null
      });
      if (pubTnRes) return pubTnRes;

      // 4. Edge Geo-Fence (LK by default when cf.country is present; global public guest Google login & guest bootstrap permitted)
      const geoAllow = String(env.GEO_ALLOW_COUNTRIES || 'LK').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
      const isGlobalGuestEligiblePath =
        path === '/api/auth/google' ||
        path === '/api/sync/bootstrap' ||
        path === '/api/telemetry/track';
      if (country && geoAllow.length > 0 && !geoAllow.includes(country.toUpperCase())) {
        if (!isGlobalGuestEligiblePath) {
          await logSecurityEvent(env, { eventType: 'country_blocked', ip, country, path });
          return json({ error: 'Forbidden: Region restricted.' }, 403, secHeaders);
        }
        if (path !== '/api/auth/google') {
          const guestCheck = await requireAuth(request, env);
          if (!guestCheck || guestCheck.role !== 'guest') {
            await logSecurityEvent(env, { eventType: 'country_blocked', ip, country, path, email: guestCheck?.email || '' });
            return json({ error: 'Forbidden: Region restricted.' }, 403, secHeaders);
          }
        }
      }

      await ensureSeedUsers(env);

      // 5. Auth Routes (IP Rate-Limited: 12 req / 10 min)
      if ((path === '/api/auth/login' || path === '/api/auth/google') && request.method === 'POST') {
        const rl = await checkIpRateLimit(env, `ip_auth:${ip}`, 12, 600000);
        if (!rl.allowed) {
          await logSecurityEvent(env, { eventType: 'rate_limited', ip, country, path });
          return json({ error: 'Too many login requests. Please try again shortly.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
      }

      if (path === '/api/auth/login' && request.method === 'POST') {
        const { email, password, turnstileToken } = await request.json();
        const cleanEmail = String(email || '').toLowerCase().trim();

        if (env.TURNSTILE_SECRET) {
          const tsRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(turnstileToken || ''), remoteip: ip })
          });
          const tsData = await tsRes.json();
          if (!tsData.success) {
            await logSecurityEvent(env, { eventType: 'turnstile_failed', ip, country, path, email: cleanEmail });
            return json({ error: 'Bot verification failed.' }, 403, secHeaders);
          }
        }

        const lock = await checkEmailLockout(env, cleanEmail);
        if (lock.locked) {
          return json({ error: `Account locked due to failed attempts. Retry in ${lock.retryAfter}s.` }, 429, secHeaders, { 'Retry-After': String(lock.retryAfter) });
        }

        const userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ? AND active = 1').bind(cleanEmail).first();
        if (!userRow || !(await verifyPassword(String(password || ''), userRow.password_hash))) {
          const fail = await recordEmailFailure(env, cleanEmail);
          if (fail.locked) await logSecurityEvent(env, { eventType: 'login_locked', ip, country, path, email: cleanEmail });
          return json({ error: 'Invalid email or password.' }, 401, secHeaders);
        }

        await clearEmailFailures(env, cleanEmail);
        const user = sanitizeUser(userRow);
        await recordActivityEvent(env, {
          userId: user.id,
          email: user.email,
          userName: user.name,
          role: user.role,
          authProvider: 'password',
          eventType: 'login',
          pageId: 'login',
          pageLabel: 'Signed In (Email/Password)',
          actionName: 'USER_LOGIN',
          detail: `${user.name} signed in via email & password`,
          device: summarizeUserAgent(request.headers.get('User-Agent') || ''),
          ip,
          country
        });
        const token = await signJwt({ id: user.id, email: user.email, role: user.role }, env.JWT_SECRET, Number(env.JWT_TTL_SECONDS) || 36000);
        return json({ token, user }, 200, secHeaders);
      }

      if (path === '/api/auth/google' && request.method === 'POST') {
        const { idToken } = await request.json();
        if (!idToken) return json({ error: 'Missing Google ID token.' }, 400, secHeaders);
        const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
        if (!verifyRes.ok) return json({ error: 'Invalid Google token.' }, 401, secHeaders);
        const gInfo = await verifyRes.json();
        if (env.GOOGLE_CLIENT_ID && gInfo.aud !== env.GOOGLE_CLIENT_ID) {
          await logSecurityEvent(env, { eventType: 'google_aud_mismatch', ip, country, path, email: gInfo.email || '' });
          return json({ error: 'Google token audience mismatch.' }, 403, secHeaders);
        }
        if (String(gInfo.email_verified) !== 'true') {
          return json({ error: 'Google email is not verified.' }, 403, secHeaders);
        }
        const cleanEmail = String(gInfo.email || '').toLowerCase().trim();
        const coachMatchesEmail = (cd, targetEmail) => {
          if (!cd || !targetEmail) return false;
          if (String(cd.email || '').toLowerCase().trim() === targetEmail) return true;
          if (Array.isArray(cd.accessEmails)) {
            return cd.accessEmails.some(ae => String(ae || '').toLowerCase().trim() === targetEmail);
          }
          return false;
        };
        let userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ? AND allow_google = 1 AND active = 1').bind(cleanEmail).first();
        if (!userRow || userRow.role === 'guest') {
          // Auto-provision (or upgrade a read-only guest) if this Gmail matches an active Student or Coach record (primary or accessEmails)
          const existingNonGuest = userRow && userRow.role !== 'guest'
            ? userRow
            : await env.DB.prepare("SELECT * FROM users WHERE email = ? AND role != 'guest'").bind(cleanEmail).first();
          if (!existingNonGuest) {
            const { results: custRows } = await env.DB.prepare("SELECT id, data FROM records WHERE collection = 'customers' AND deleted = 0").all();
            let matchedStudent = null;
            for (const r of custRows || []) {
              try {
                const cd = JSON.parse(r.data || '{}');
                const stuEmail = String(cd.email || cd.studentEmail || '').toLowerCase().trim();
                if (stuEmail === cleanEmail && cd.portalEnabled !== false && cd.portalAllowGoogle !== false) {
                  matchedStudent = { id: String(r.id), ...cd };
                  break;
                }
              } catch {}
            }
            if (matchedStudent) {
              const nowIso = new Date().toISOString();
              const newUid = `stu-user-${matchedStudent.id || Date.now()}`;
              const randHash = await hashPassword(`NcuStu#${crypto.randomUUID().slice(0, 12)}A1`);
              const permsJson = JSON.stringify({
                allowedPages: ['student_portal'],
                allowedActions: [],
                explicitPermissions: true,
                studentId: matchedStudent.id
              });
              const avatarTxt = String(matchedStudent.name || gInfo.name || 'ST').substring(0, 2).toUpperCase();
              await env.DB.prepare(
                'INSERT INTO users (id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET role=excluded.role, permissions_json=excluded.permissions_json, name=excluded.name, active=1, allow_google=1, updated_at=excluded.updated_at'
              ).bind(newUid, cleanEmail, matchedStudent.name || gInfo.name || 'Student', 'student', randHash, permsJson, avatarTxt, nowIso, nowIso).run();
              userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ? AND allow_google = 1 AND active = 1').bind(cleanEmail).first();
            } else {
              const { results: coachRows } = await env.DB.prepare("SELECT id, data FROM records WHERE collection = 'coaches' AND deleted = 0").all();
              let matchedCoach = null;
              for (const r of coachRows || []) {
                try {
                  const cd = JSON.parse(r.data || '{}');
                  if (coachMatchesEmail(cd, cleanEmail) && cd.portalEnabled !== false && cd.portalAllowGoogle !== false) {
                    matchedCoach = { id: String(r.id), ...cd };
                    break;
                  }
                } catch {}
              }
              if (matchedCoach) {
                const nowIso = new Date().toISOString();
                const emSuffix = cleanEmail.replace(/[^a-z0-9]/g, '').slice(0, 12);
                const newUid = `coa-user-${matchedCoach.id || Date.now()}-${emSuffix}`;
                const randHash = await hashPassword(`NcuCoa#${crypto.randomUUID().slice(0, 12)}A1`);
                const permsJson = JSON.stringify({
                  allowedPages: ['coach_portal'],
                  allowedActions: [],
                  explicitPermissions: true,
                  coachId: matchedCoach.id
                });
                const avatarTxt = String(matchedCoach.name || gInfo.name || 'CO').substring(0, 2).toUpperCase();
                await env.DB.prepare(
                  'INSERT INTO users (id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET role=excluded.role, permissions_json=excluded.permissions_json, name=excluded.name, active=1, allow_google=1, updated_at=excluded.updated_at'
                ).bind(newUid, cleanEmail, matchedCoach.name || gInfo.name || 'Coach', 'coach', randHash, permsJson, avatarTxt, nowIso, nowIso).run();
                userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ? AND allow_google = 1 AND active = 1').bind(cleanEmail).first();
              }
            }
          }
        }
        const existingAnyUser = userRow ? userRow : await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(cleanEmail).first();
        if (!userRow && !existingAnyUser) {
          // Auto-provision read-only global Public Explorer guest account for any verified Google visitor
          const nowIso = new Date().toISOString();
          const emailBytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cleanEmail));
          const emailHash = Array.from(new Uint8Array(emailBytes)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
          const guestUid = `guest-${emailHash}`;
          const randHash = await hashPassword(`NcuGuest#${crypto.randomUUID().slice(0, 12)}A1`);
          const permsJson = JSON.stringify({
            allowedPages: ['public_explore', 'ncu_history', 'ncu_shopping'],
            allowedActions: [],
            explicitPermissions: true
          });
          const avatarTxt = String(gInfo.name || cleanEmail || 'GU').substring(0, 2).toUpperCase();
          await env.DB.prepare(
            'INSERT OR IGNORE INTO users (id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)'
          ).bind(guestUid, cleanEmail, gInfo.name || cleanEmail.split('@')[0] || 'Global Explorer', 'guest', randHash, permsJson, avatarTxt, nowIso, nowIso).run();
          userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ? AND allow_google = 1 AND active = 1').bind(cleanEmail).first();
        }
        if (!userRow) {
          await logSecurityEvent(env, { eventType: 'google_unlisted_blocked', ip, country, path, email: cleanEmail });
          return json({ error: 'Account is inactive or not allowlisted.' }, 403, secHeaders);
        }
        const user = sanitizeUser(userRow);
        // Preserve LK Geo-Fence on all academy/staff/student/coach accounts even on Google Sign-In; allow global 'guest' explorers worldwide
        if (user.role !== 'guest' && country && geoAllow.length > 0 && !geoAllow.includes(country.toUpperCase())) {
          await logSecurityEvent(env, { eventType: 'country_blocked', ip, country, path, email: cleanEmail });
          return json({ error: 'Forbidden: Region restricted for academy member accounts.' }, 403, secHeaders);
        }
        await recordActivityEvent(env, {
          userId: user.id,
          email: user.email,
          userName: gInfo.name || user.name,
          role: user.role,
          authProvider: 'google',
          eventType: 'login',
          pageId: 'login',
          pageLabel: 'Signed In (Google Account)',
          actionName: 'GOOGLE_LOGIN',
          detail: `${gInfo.name || user.name} signed in with Google account ${cleanEmail}`,
          device: summarizeUserAgent(request.headers.get('User-Agent') || ''),
          ip,
          country
        });
        const token = await signJwt({ id: user.id, email: user.email, role: user.role }, env.JWT_SECRET, Number(env.JWT_TTL_SECONDS) || 36000);
        return json({ token, user }, 200, secHeaders);
      }

      // 6. All Protected Routes Require Live-Verified Auth User
      const authUser = await requireAuth(request, env);
      if (!authUser) return json({ error: 'Unauthorized' }, 401, secHeaders);

      if (path.startsWith('/api/tournaments')) {
        if (request.method !== 'GET') {
          const rl = await checkIpRateLimit(env, `ip_tn:${ip}`, 180, 600000);
          if (!rl.allowed) {
            return json({ error: 'Too many tournament requests. Please slow down.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
          }
        }
        const tnRes = await handleTournamentRoutes({
          request,
          env,
          path,
          method: request.method,
          json,
          headers: secHeaders,
          getAuthUser: async () => authUser
        });
        if (tnRes) return tnRes;
      }

      if (path === '/api/auth/change-password' && request.method === 'POST') {
        const { currentPassword, newPassword } = await request.json();
        const pwErr = validatePasswordPolicy(newPassword);
        if (pwErr) return json({ error: pwErr }, 400, secHeaders);
        const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(authUser.id).first();
        if (!row || !(await verifyPassword(String(currentPassword || ''), row.password_hash))) {
          return json({ error: 'Current password is incorrect.' }, 401, secHeaders);
        }
        const nextHash = await hashPassword(newPassword);
        await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').bind(nextHash, new Date().toISOString(), authUser.id).run();
        return json({ ok: true }, 200, secHeaders);
      }

      if (path === '/api/public/ncu-history' && request.method === 'PUT') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required to publish NCU History.' }, 403, secHeaders);
        const body = await request.json();
        const now = new Date().toISOString();
        const payload = JSON.stringify({
          title: String(body.title || 'Nintavur Chess Union — Our Royal History'),
          subtitle: String(body.subtitle || 'Preserving the Legacy, Champions & Milestones of Nintavur Chess Union'),
          theme: String(body.theme || 'royal'),
          blocks: Array.isArray(body.blocks) ? body.blocks : [],
          updatedBy: authUser.name || authUser.email || 'Admin',
          updatedAt: now
        });
        await env.DB.prepare(
          "INSERT INTO kv_settings (key, value, updated_at) VALUES ('ncu_history_doc', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
        ).bind(payload, now).run();
        return json({ ok: true, updatedAt: now }, 200, secHeaders);
      }

      if (path === '/api/users' && request.method === 'GET') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const { results } = await env.DB.prepare('SELECT id, email, name, role, allow_google, active, permissions_json, avatar, created_at, updated_at FROM users').all();
        return json({ users: (results || []).map(sanitizeUser) }, 200, secHeaders);
      }

      if (path === '/api/users' && request.method === 'POST') {
        const isBranchAdminCaller = authUser.role === 'branch_admin' || (authUser.role !== 'admin' && Array.isArray(authUser.allowedBranchIds) && authUser.allowedBranchIds.length > 0);
        const body = await request.json();
        const cleanEmail = String(body.email || '').toLowerCase().trim();
        if (!cleanEmail) return json({ error: 'Email is required.' }, 400, secHeaders);

        const existing = await env.DB.prepare('SELECT * FROM users WHERE email = ? OR id = ?').bind(cleanEmail, body.id || '').first();
        const requestedRole = String(body.role || existing?.role || 'viewer').toLowerCase().trim();

        if (authUser.role !== 'admin') {
          if (!isBranchAdminCaller || requestedRole !== 'student') {
            return json({ error: 'Admin access required.' }, 403, secHeaders);
          }
          if (existing && String(existing.role || '').toLowerCase().trim() !== 'student') {
            return json({ error: `Email "${cleanEmail}" belongs to an existing ${existing.role} account and cannot be modified by a Branch Admin.` }, 403, secHeaders);
          }
        }

        const nextRole = isBranchAdminCaller && authUser.role !== 'admin' ? 'student' : (body.role || existing?.role || 'viewer');
        const nextActive = body.active === undefined ? (existing ? Number(existing.active) : 1) : (body.active ? 1 : 0);

        if (existing && existing.id === authUser.id && (nextRole !== 'admin' || nextActive !== 1)) {
          return json({ error: 'Anti-Lockout: Cannot demote or deactivate your own Admin account.' }, 400, secHeaders);
        }
        if (existing && existing.role === 'admin' && (nextRole !== 'admin' || nextActive !== 1)) {
          if ((await countOtherActiveAdmins(env, existing.id)) === 0) {
            return json({ error: 'Anti-Lockout: Cannot demote or deactivate the last active Admin.' }, 400, secHeaders);
          }
        }

        let pwHash = existing?.password_hash || '';
        if (body.password || !existing) {
          const pwErr = validatePasswordPolicy(body.password);
          if (pwErr) return json({ error: pwErr }, 400, secHeaders);
          pwHash = await hashPassword(body.password);
        }

        const now = new Date().toISOString();
        const id = existing?.id || body.id || `user-${Date.now()}`;
        const permsJson = isBranchAdminCaller && authUser.role !== 'admin'
          ? JSON.stringify({
              allowedPages: ['student_portal'],
              allowedActions: [],
              explicitPermissions: true,
              studentId: body.studentId ? String(body.studentId) : undefined
            })
          : JSON.stringify({
              allowedPages: Array.isArray(body.allowedPages) ? body.allowedPages : undefined,
              allowedActions: Array.isArray(body.allowedActions) ? body.allowedActions : undefined,
              explicitPermissions: body.explicitPermissions === true ? true : undefined,
              studentId: body.studentId ? String(body.studentId) : undefined,
              coachId: body.coachId ? String(body.coachId) : undefined,
              allowedBranchIds: Array.isArray(body.allowedBranchIds) ? body.allowedBranchIds.map(String).filter(Boolean) : undefined
            });

        if (existing) {
          await env.DB.prepare(
            'UPDATE users SET email = ?, name = ?, role = ?, password_hash = ?, allow_google = ?, active = ?, permissions_json = ?, avatar = ?, updated_at = ? WHERE id = ?'
          ).bind(cleanEmail, body.name || existing.name || 'Staff', nextRole, pwHash, body.allow_google === false ? 0 : 1, nextActive, permsJson, body.avatar || existing.avatar || 'NC', now, existing.id).run();
        } else {
          await env.DB.prepare(
            'INSERT INTO users (id, email, name, role, password_hash, allow_google, active, permissions_json, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          ).bind(id, cleanEmail, body.name || 'Staff', nextRole, pwHash, body.allow_google === false ? 0 : 1, nextActive, permsJson, body.avatar || 'NC', now, now).run();
        }
        return json({ ok: true, id }, 200, secHeaders);
      }

      if (path.startsWith('/api/users/') && request.method === 'DELETE') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const targetParam = decodeURIComponent(path.slice('/api/users/'.length));
        const target = await env.DB.prepare('SELECT * FROM users WHERE id = ? OR email = ?').bind(targetParam, targetParam.toLowerCase()).first();
        if (!target) return json({ error: 'User not found.' }, 404, secHeaders);
        if (target.id === authUser.id) return json({ error: 'Anti-Lockout: Cannot delete your own active account.' }, 400, secHeaders);
        if (target.role === 'admin' && Number(target.active) === 1 && (await countOtherActiveAdmins(env, target.id)) === 0) {
          return json({ error: 'Anti-Lockout: Cannot delete the last active Administrator.' }, 400, secHeaders);
        }
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(target.id).run();
        return json({ ok: true }, 200, secHeaders);
      }

      if (path === '/api/security/events' && request.method === 'GET') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const { results } = await env.DB.prepare('SELECT * FROM security_events ORDER BY created_at DESC LIMIT 100').all();
        return json({ events: results || [] }, 200, secHeaders);
      }

      // 6D. Authenticated User Activity, Page Views & Adoption Telemetry
      if (path === '/api/telemetry/track' && request.method === 'POST') {
        const rl = await checkIpRateLimit(env, `ip_tele:${ip}`, 300, 600000);
        if (!rl.allowed) {
          return json({ ok: false, skipped: 'rate_limit' }, 200, secHeaders);
        }
        const body = await request.json().catch(() => ({}));
        const allowedTypes = new Set(['login', 'page_view', 'action', 'heartbeat']);
        const eventType = allowedTypes.has(String(body.eventType || '')) ? String(body.eventType) : 'page_view';
        await recordActivityEvent(env, {
          userId: authUser.id,
          email: authUser.email,
          userName: body.userName || authUser.name,
          role: authUser.role,
          authProvider: body.authProvider || 'session',
          eventType,
          pageId: body.pageId || '',
          pageLabel: body.pageLabel || body.pageId || '',
          actionName: body.actionName || '',
          detail: body.detail || '',
          device: body.device || summarizeUserAgent(request.headers.get('User-Agent') || ''),
          ip,
          country,
          sessionId: body.sessionId || ''
        });
        return json({ ok: true, ts: new Date().toISOString() }, 200, secHeaders);
      }

      // 6E. Admin Activity Monitor & Adoption Analytics Endpoint
      if (path === '/api/admin/activity-monitor' && request.method === 'GET') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        await ensureActivitySchema(env);

        const [{ results: allUsers }, { results: logRows }, { results: stuRows }, { results: coaRows }] = await Promise.all([
          env.DB.prepare('SELECT id, email, name, role, allow_google, active, permissions_json, avatar, created_at, updated_at FROM users ORDER BY created_at DESC').all(),
          env.DB.prepare('SELECT * FROM user_activity_logs ORDER BY created_at DESC LIMIT 2000').all(),
          env.DB.prepare("SELECT id, data FROM records WHERE collection = 'customers' AND deleted = 0").all(),
          env.DB.prepare("SELECT id, data FROM records WHERE collection = 'coaches' AND deleted = 0").all()
        ]);

        const logs = logRows || [];
        const sanitizedUsers = (allUsers || []).map(sanitizeUser);
        const students = (stuRows || []).map(r => { try { return JSON.parse(r.data); } catch (_) { return null; } }).filter(Boolean);
        const coaches = (coaRows || []).map(r => { try { return JSON.parse(r.data); } catch (_) { return null; } }).filter(Boolean);

        const todayStartIso = new Date().toISOString().slice(0, 10);
        const sevenDaysAgoIso = new Date(Date.now() - 7 * 86400000).toISOString();

        const byEmail = new Map();
        const featureMap = new Map();

        const getOrCreateAcc = (emailRaw, fallback = {}) => {
          const em = String(emailRaw || '').toLowerCase().trim();
          if (!em) return null;
          if (!byEmail.has(em)) {
            byEmail.set(em, {
              email: em,
              userId: fallback.id || '',
              name: fallback.name || em.split('@')[0],
              role: fallback.role || 'viewer',
              allowGoogle: fallback.allow_google !== 0,
              active: fallback.active !== 0,
              branchName: fallback.branchName || '',
              linkedCode: fallback.linkedCode || '',
              joinedAt: fallback.created_at || '',
              firstLoginAt: '',
              lastSeenAt: '',
              lastAuthProvider: '',
              lastDevice: '',
              lastIp: '',
              lastCountry: '',
              loginCount: 0,
              pageViewsCount: 0,
              actionsCount: 0,
              pagesMap: new Map(),
              recentActions: []
            });
          }
          return byEmail.get(em);
        };

        for (const u of sanitizedUsers) {
          let linkedBranch = '';
          let linkedCode = '';
          if (u.role === 'student') {
            const st = students.find(s => (u.studentId && String(s.id) === String(u.studentId)) || String(s.email || '').toLowerCase().trim() === u.email);
            if (st) { linkedBranch = st.branchName || ''; linkedCode = st.studentNo || ''; }
          } else if (u.role === 'coach') {
            const ch = coaches.find(c => (u.coachId && String(c.id) === String(u.coachId)) || String(c.email || '').toLowerCase().trim() === u.email);
            if (ch) { linkedBranch = ch.branchName || ''; linkedCode = ch.code || ''; }
          }
          getOrCreateAcc(u.email, { ...u, branchName: linkedBranch, linkedCode });
        }

        for (const ev of logs) {
          const em = String(ev.email || '').toLowerCase().trim();
          const acc = getOrCreateAcc(em, { id: ev.user_id, name: ev.user_name, role: ev.role, created_at: ev.created_at });
          if (!acc) continue;
          if (!acc.name && ev.user_name) acc.name = ev.user_name;
          if (ev.role && acc.role === 'viewer') acc.role = ev.role;
          if (!acc.lastSeenAt || ev.created_at > acc.lastSeenAt) {
            acc.lastSeenAt = ev.created_at;
            if (ev.device) acc.lastDevice = ev.device;
            if (ev.ip) acc.lastIp = ev.ip;
            if (ev.country) acc.lastCountry = ev.country;
          }
          if (ev.auth_provider && (!acc.lastAuthProvider || ev.event_type === 'login')) {
            if (ev.auth_provider === 'google' || ev.auth_provider === 'password' || !acc.lastAuthProvider) {
              acc.lastAuthProvider = ev.auth_provider;
            }
          }
          if (ev.event_type === 'login') {
            acc.loginCount += 1;
            if (!acc.firstLoginAt || ev.created_at < acc.firstLoginAt) acc.firstLoginAt = ev.created_at;
          } else if (ev.event_type === 'page_view') {
            acc.pageViewsCount += 1;
            if (!acc.firstLoginAt || ev.created_at < acc.firstLoginAt) acc.firstLoginAt = ev.created_at;
            const pid = String(ev.page_id || ev.page_label || 'unknown');
            const pLabel = String(ev.page_label || pid);
            const curP = acc.pagesMap.get(pid) || { pageId: pid, label: pLabel, count: 0, lastAt: '' };
            curP.count += 1;
            if (!curP.lastAt || ev.created_at > curP.lastAt) curP.lastAt = ev.created_at;
            acc.pagesMap.set(pid, curP);

            const fCur = featureMap.get(pid) || { pageId: pid, label: pLabel, views: 0, users: new Set() };
            fCur.views += 1;
            if (em) fCur.users.add(em);
            featureMap.set(pid, fCur);
          } else if (ev.event_type === 'action') {
            acc.actionsCount += 1;
            if (!acc.firstLoginAt || ev.created_at < acc.firstLoginAt) acc.firstLoginAt = ev.created_at;
            if (acc.recentActions.length < 12) {
              acc.recentActions.push({
                actionName: ev.action_name,
                detail: ev.detail,
                pageId: ev.page_id,
                createdAt: ev.created_at
              });
            }
          }
        }

        const usersSummary = Array.from(byEmail.values()).map(acc => {
          const pagesVisited = Array.from(acc.pagesMap.values()).sort((a, b) => b.count - a.count);
          const hasSignedIn = Boolean(acc.firstLoginAt || acc.loginCount > 0 || acc.pageViewsCount > 0 || acc.actionsCount > 0);
          const activeToday = Boolean(acc.lastSeenAt && acc.lastSeenAt.slice(0, 10) === todayStartIso);
          const activeLast7d = Boolean(acc.lastSeenAt && acc.lastSeenAt >= sevenDaysAgoIso);
          return {
            email: acc.email,
            userId: acc.userId,
            name: acc.name,
            role: acc.role,
            allowGoogle: acc.allowGoogle,
            active: acc.active,
            branchName: acc.branchName,
            linkedCode: acc.linkedCode,
            joinedAt: acc.joinedAt,
            firstLoginAt: acc.firstLoginAt,
            lastSeenAt: acc.lastSeenAt,
            lastAuthProvider: acc.lastAuthProvider || (acc.allowGoogle ? 'google' : 'password'),
            lastDevice: acc.lastDevice,
            lastIp: acc.lastIp,
            lastCountry: acc.lastCountry,
            loginCount: acc.loginCount,
            pageViewsCount: acc.pageViewsCount,
            actionsCount: acc.actionsCount,
            pagesVisited,
            recentActions: acc.recentActions,
            hasSignedIn,
            activeToday,
            activeLast7d
          };
        }).sort((a, b) => String(b.lastSeenAt || b.joinedAt || '').localeCompare(String(a.lastSeenAt || a.joinedAt || '')));

        const registeredCount = sanitizedUsers.length;
        const adoptedCount = usersSummary.filter(u => u.hasSignedIn).length;
        const activeTodayCount = usersSummary.filter(u => u.activeToday).length;
        const active7dCount = usersSummary.filter(u => u.activeLast7d).length;
        const googleAdoptedCount = usersSummary.filter(u => u.hasSignedIn && u.lastAuthProvider === 'google').length;

        const roleStats = ['student', 'coach', 'admin'].map(r => {
          const subset = usersSummary.filter(u => r === 'admin' ? !['student', 'coach'].includes(u.role) : u.role === r);
          const signedIn = subset.filter(u => u.hasSignedIn).length;
          return {
            role: r,
            total: subset.length,
            adopted: signedIn,
            adoptionPct: subset.length > 0 ? Math.round((signedIn / subset.length) * 100) : 0
          };
        });

        const featureStats = Array.from(featureMap.values()).map(f => ({
          pageId: f.pageId,
          label: f.label,
          views: f.views,
          uniqueUsers: f.users.size,
          adoptionPct: adoptedCount > 0 ? Math.min(100, Math.round((f.users.size / adoptedCount) * 100)) : 0
        })).sort((a, b) => b.views - a.views);

        return json({
          ok: true,
          adoptionMetrics: {
            registeredAccounts: registeredCount,
            adoptedAccounts: adoptedCount,
            overallAdoptionPct: registeredCount > 0 ? Math.round((adoptedCount / registeredCount) * 100) : 0,
            activeTodayCount,
            active7dCount,
            googleAdoptedCount,
            totalPageViews: logs.filter(l => l.event_type === 'page_view').length,
            totalActions: logs.filter(l => l.event_type === 'action').length,
            totalLogins: logs.filter(l => l.event_type === 'login').length,
            totalStudentsInAcademy: students.length,
            totalCoachesInAcademy: coaches.length,
            roleStats
          },
          featureStats,
          usersSummary,
          recentLogs: logs.slice(0, 300),
          ts: new Date().toISOString()
        }, 200, secHeaders);
      }

      if (path === '/api/sync/bootstrap' && request.method === 'GET') {
        if (authUser.role === 'guest') {
          const pub = await loadSanitizedExploreData();
          return json({
            ok: true,
            profileLinked: true,
            user: authUser,
            collections: {
              ...pub.collections,
              customers: [],
              orders: [],
              payments: [],
              quotations: [],
              purchases: [],
              suppliers: [],
              classSchedules: [],
              attendanceSessions: [],
              coachPayments: [],
              ncuFundDonations: [],
              expenses: [],
              profileChangeRequests: [],
              feedbackMessages: [],
              goldenTickets: [],
              auditLogs: [],
              recycleBin: []
            },
            settings: {
              settings: {
                companyName: 'NINTAVUR CHESS UNION',
                currency: 'LKR',
                whatsappNumber: '94761123832',
                academyPhone: '0761123832',
                phone: '0761123832'
              }
            },
            ts: new Date().toISOString()
          }, 200, secHeaders);
        }
        const isBranchAdminReq = authUser.role === 'branch_admin' || (authUser.role !== 'admin' && Array.isArray(authUser.allowedBranchIds) && authUser.allowedBranchIds.length > 0);
        const roleCols = authUser.role === 'student'
          ? ['customers', 'orders', 'payments', 'classSchedules', 'attendanceSessions', 'coachAttendanceLogs', 'branches', 'coaches', 'tournaments', 'profileChangeRequests', 'feedbackMessages', 'notifications', 'goldenTickets', 'products', 'categories']
          : authUser.role === 'coach'
            ? ['coaches', 'customers', 'branches', 'classSchedules', 'attendanceSessions', 'coachAttendanceLogs', 'coachPayments', 'ncuFundDonations', 'profileChangeRequests', 'feedbackMessages', 'notifications', 'goldenTickets', 'products', 'categories', 'tournaments']
            : isBranchAdminReq
              ? ['branches', 'coaches', 'customers', 'classSchedules', 'attendanceSessions', 'coachAttendanceLogs', 'coachPayments', 'ncuFundDonations', 'orders', 'payments', 'quotations', 'tournaments', 'products', 'categories', 'feedbackMessages', 'notifications', 'goldenTickets', 'profileChangeRequests']
              : null;

        const recQuery = roleCols
          ? env.DB.prepare(`SELECT collection, id, data, updated_at, deleted FROM records WHERE deleted = 0 AND collection IN (${roleCols.map(() => '?').join(',')})`).bind(...roleCols)
          : env.DB.prepare('SELECT collection, id, data, updated_at, deleted FROM records WHERE deleted = 0');

        const kvQuery = env.DB.prepare("SELECT key, value FROM kv_settings WHERE key NOT IN ('_bootstrap_done', 'ncu_history_doc') AND key NOT LIKE 'fide_cache_%'");

        const [{ results: recRows }, { results: kvRows }] = await Promise.all([recQuery.all(), kvQuery.all()]);
        const collections = {};
        (roleCols || Array.from(ALLOWED_COLLECTIONS)).forEach(colName => {
          collections[colName] = [];
        });
        (recRows || []).forEach(r => {
          if (!collections[r.collection]) collections[r.collection] = [];
          try { collections[r.collection].push(JSON.parse(r.data)); } catch (_) {}
        });
        if (Array.isArray(collections.auditLogs) && collections.auditLogs.length > 250) {
          collections.auditLogs = collections.auditLogs
            .sort((a, b) => String(b?.timestamp || b?.createdAt || '').localeCompare(String(a?.timestamp || a?.createdAt || '')))
            .slice(0, 250);
        }
        const settings = {};
        (kvRows || []).forEach(kv => {
          try { settings[kv.key] = JSON.parse(kv.value); } catch (_) { settings[kv.key] = kv.value; }
        });

        if (authUser.role === 'student') {
          const cleanEmail = String(authUser.email || '').toLowerCase().trim();
          const linkedStudentId = String(authUser.studentId || '').trim();
          const myStudents = (collections.customers || []).filter(c =>
            (linkedStudentId && String(c.id || '') === linkedStudentId) ||
            (cleanEmail && String(c.email || '').toLowerCase().trim() === cleanEmail)
          );
          if (myStudents.length === 0) {
            const safeSupport = settings.settings ? { settings: { whatsappNumber: settings.settings.whatsappNumber || '', academyPhone: settings.settings.academyPhone || '', phone: settings.settings.phone || '' } } : {};
            return json({
              ok: true,
              profileLinked: false,
              user: authUser,
              collections: {
                customers: [],
                orders: [],
                payments: [],
                classSchedules: [],
                attendanceSessions: [],
                branches: [],
                coaches: [],
                tournaments: [],
                profileChangeRequests: [],
                feedbackMessages: [],
                products: [],
                categories: []
              },
              settings: safeSupport,
              ts: new Date().toISOString()
            }, 200, secHeaders);
          }
          const myIds = new Set(myStudents.map(s => String(s.id || '')));
          const myBranchIds = new Set(myStudents.map(s => String(s.branchId || '')).filter(Boolean));
          const myBranchNames = new Set(myStudents.map(s => String(s.branchName || '').toLowerCase().trim()).filter(Boolean));

          const scopedCollections = {
            customers: myStudents,
            orders: (collections.orders || []).filter(o =>
              myIds.has(String(o.customerId || '')) ||
              myIds.has(String(o.studentId || '')) ||
              (cleanEmail && String(o.customerEmail || '').toLowerCase().trim() === cleanEmail)
            ),
            payments: (collections.payments || []).filter(p =>
              myIds.has(String(p.customerId || '')) ||
              myIds.has(String(p.studentId || ''))
            ),
            classSchedules: (collections.classSchedules || []).filter(cs => {
              if (Array.isArray(cs.studentIds) && cs.studentIds.length > 0) {
                return cs.studentIds.some(id => myIds.has(String(id)));
              }
              return myBranchIds.has(String(cs.branchId || '')) ||
                myBranchNames.has(String(cs.branchName || '').toLowerCase().trim());
            }),
            attendanceSessions: (collections.attendanceSessions || []).map(sess => {
              const isSpecial = Boolean(sess.isSpecialClass || sess.classType === 'special');
              let myRec = null;
              let scopedRecords = [];
              if (sess.records && typeof sess.records === 'object' && !Array.isArray(sess.records)) {
                const matchedObj = {};
                myIds.forEach(id => {
                  if (sess.records[id] !== undefined) {
                    matchedObj[id] = sess.records[id];
                    myRec = sess.records[id];
                  }
                });
                scopedRecords = matchedObj;
              } else if (Array.isArray(sess.records)) {
                scopedRecords = sess.records.filter(r => myIds.has(String(r.studentId || r.id || '')));
                if (scopedRecords.length > 0) myRec = scopedRecords[0];
              }
              const presentIds = Array.isArray(sess.presentIds)
                ? sess.presentIds.filter(id => myIds.has(String(id)))
                : undefined;
              const eligible = Array.isArray(sess.eligibleStudentIds) && sess.eligibleStudentIds.some(id => myIds.has(String(id)));
              const inMyBranch = !isSpecial && (myBranchIds.has(String(sess.branchId || '')) || myBranchNames.has(String(sess.branchName || '').toLowerCase().trim()));
              if (myRec === null && !presentIds?.length && !eligible && !inMyBranch) return null;
              if (isSpecial && myRec === null && !presentIds?.length && !eligible) return null;
              const scopedHours = {};
              if (sess.studentHours && typeof sess.studentHours === 'object') {
                myIds.forEach(id => {
                  if (sess.studentHours[id] !== undefined) scopedHours[id] = sess.studentHours[id];
                });
              }
              return { ...sess, records: scopedRecords, studentHours: scopedHours, ...(presentIds ? { presentIds } : {}) };
            }).filter(Boolean),
            branches: (collections.branches || []).map(b => {
              if (!b || typeof b !== 'object') return b;
              const { coachDailyRateLkr, coachBranchRates, coachMonthlyRates, ...safeBranch } = b;
              return safeBranch;
            }),
            coaches: (collections.coaches || []).map(ch => ({
              id: ch.id,
              name: ch.name,
              post: ch.post,
              towerFloor: ch.towerFloor,
              specialization: ch.specialization,
              qualifications: ch.qualifications,
              experienceYears: ch.experienceYears,
              title: ch.title || ch.fideTitle,
              fideTitle: ch.fideTitle,
              foaTitle: ch.foaTitle,
              fideId: ch.fideId,
              fideProfileUrl: ch.fideProfileUrl,
              lichessId: ch.lichessId,
              chessComId: ch.chessComId,
              foaUrl: ch.foaUrl,
              federation: ch.federation,
              roleTitle: ch.roleTitle || ch.post,
              branchId: ch.branchId,
              branchName: ch.branchName,
              branchIds: Array.isArray(ch.branchIds) ? ch.branchIds : undefined,
              fideRating: ch.fideRating,
              standardRating: ch.standardRating,
              rapidRating: ch.rapidRating,
              blitzRating: ch.blitzRating,
              bio: ch.bio || '',
              adminRatingStars: Math.max(0.5, Math.min(5, Math.round((Number(ch.adminRatingStars) || 1) * 2) / 2)),
              internationalCountries: Array.isArray(ch.internationalCountries) ? ch.internationalCountries : [],
              tournamentsPlayed: Array.isArray(ch.tournamentsPlayed) ? ch.tournamentsPlayed : [],
              tournamentsArbited: Array.isArray(ch.tournamentsArbited) ? ch.tournamentsArbited : [],
              leadershipRoles: Array.isArray(ch.leadershipRoles) ? ch.leadershipRoles : [],
              schoolsPlayed: Array.isArray(ch.schoolsPlayed) ? ch.schoolsPlayed : [],
              awards: Array.isArray(ch.awards) ? ch.awards : [],
              createdAt: ch.createdAt,
              updatedAt: ch.updatedAt || ch.createdAt || '',
              photo: ch.photoUrl || ch.photo || '',
              photoUrl: ch.photoUrl || ch.photo || ''
            })),
            coachAttendanceLogs: (collections.coachAttendanceLogs || []).map(l => ({
              id: l.id,
              coachId: l.coachId,
              branchId: l.branchId || '',
              date: l.date || '',
              status: l.status || '',
              hours: Number(l.hours) || 0
            })),
            notifications: (collections.notifications || []).filter(n =>
              n && n.active !== false && ['All', 'Students', undefined, ''].includes(n.audience)
            ),
            goldenTickets: (collections.goldenTickets || []).filter(t => {
              if (!t || t.active === false) return false;
              const recType = String(t.recipientType || '').toLowerCase();
              const aud = String(t.audience || '');
              const recEmail = String(t.recipientEmail || '').toLowerCase().trim();
              const isMine = (recType === 'student' && (myIds.has(String(t.recipientId || '')) || (cleanEmail && recEmail === cleanEmail)))
                || aud === 'All' || aud === 'Students';
              return isMine || t.showInShop !== false;
            }),
            tournaments: collections.tournaments || [],
            profileChangeRequests: (collections.profileChangeRequests || []).filter(r =>
              r && (myIds.has(String(r.targetId || '')) || (cleanEmail && String(r.requesterEmail || '').toLowerCase().trim() === cleanEmail))
            ),
            feedbackMessages: (collections.feedbackMessages || []).filter(fb =>
              fb && (myIds.has(String(fb.authorId || '')) || (cleanEmail && String(fb.authorEmail || '').toLowerCase().trim() === cleanEmail))
            ),
            products: (collections.products || []).map(p => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              category: p.category,
              subcategory: p.subcategory,
              brand: p.brand,
              sellingPrice: Number(p.sellingPrice ?? p.price ?? 0),
              stock: Number(p.stock) || 0,
              warranty: p.warranty || '',
              imageUrl: p.imageUrl || p.image || '',
              description: p.description || '',
              deleted: Boolean(p.deleted),
              archived: Boolean(p.archived),
              updatedAt: p.updatedAt || ''
            })),
            categories: collections.categories || [],
            palaceRoster: (collections.customers || [])
              .filter(s => s && !s.archived && s.status !== 'Inactive' && s.status !== 'Left')
              .map(s => ({
                id: String(s.id || ''),
                name: String(s.name || 'Student').trim(),
                branchId: String(s.branchId || ''),
                branchName: String(s.branchName || '')
              }))
          };
          const stuAllowed = Array.isArray(authUser.allowedPages) ? authUser.allowedPages : [];
          if (stuAllowed.some(p => ['inventory', 'shop_pos', 'dashboard', 'analytics', 'reports'].includes(p))) {
            scopedCollections.products = collections.products || [];
          }
          const scopedSettings = settings.settings ? { settings: settings.settings } : {};
          return json({ ok: true, profileLinked: true, user: authUser, collections: scopedCollections, settings: scopedSettings, ts: new Date().toISOString() }, 200, secHeaders);
        }

        if (authUser.role === 'coach') {
          const cleanEmail = String(authUser.email || '').toLowerCase().trim();
          const linkedCoachId = String(authUser.coachId || '').trim();
          const matchesCoachEmail = (c) =>
            (cleanEmail && String(c?.email || '').toLowerCase().trim() === cleanEmail) ||
            (cleanEmail && Array.isArray(c?.accessEmails) && c.accessEmails.some(e => String(e || '').toLowerCase().trim() === cleanEmail));
          const myCoaches = (collections.coaches || []).filter(c =>
            (linkedCoachId && String(c.id || '') === linkedCoachId) ||
            matchesCoachEmail(c)
          );
          if (myCoaches.length === 0) {
            const safeSupport = settings.settings ? { settings: { whatsappNumber: settings.settings.whatsappNumber || '', academyPhone: settings.settings.academyPhone || '', phone: settings.settings.phone || '' } } : {};
            return json({
              ok: true,
              profileLinked: false,
              user: authUser,
              collections: {
                coaches: [],
                customers: [],
                branches: [],
                classSchedules: [],
                attendanceSessions: [],
                coachAttendanceLogs: [],
                coachPayments: [],
                profileChangeRequests: [],
                feedbackMessages: [],
                products: [],
                categories: []
              },
              settings: safeSupport,
              ts: new Date().toISOString()
            }, 200, secHeaders);
          }
          const myCoachIds = new Set(myCoaches.map(c => String(c.id || '')));
          const myBranchIds = new Set(myCoaches.map(c => String(c.branchId || '')).filter(Boolean));
          const myBranchNames = new Set(myCoaches.map(c => String(c.branchName || '').toLowerCase().trim()).filter(Boolean));

          const scopedCollections = {
            coaches: (collections.coaches || []).map(ch => {
              const isMe = myCoachIds.has(String(ch.id || '')) || matchesCoachEmail(ch);
              if (isMe) return ch;
              return {
                id: ch.id,
                name: ch.name,
                post: ch.post,
                towerFloor: ch.towerFloor,
                specialization: ch.specialization,
                qualifications: ch.qualifications,
                experienceYears: ch.experienceYears,
                branchId: ch.branchId,
                branchName: ch.branchName,
                branchIds: Array.isArray(ch.branchIds) ? ch.branchIds : undefined,
                fideTitle: ch.fideTitle,
                foaTitle: ch.foaTitle,
                fideId: ch.fideId,
                fideProfileUrl: ch.fideProfileUrl,
                lichessId: ch.lichessId,
                chessComId: ch.chessComId,
                foaUrl: ch.foaUrl,
                federation: ch.federation,
                fideRating: ch.fideRating,
                standardRating: ch.standardRating,
                rapidRating: ch.rapidRating,
                blitzRating: ch.blitzRating,
                bio: ch.bio || '',
                adminRatingStars: Math.max(0.5, Math.min(5, Math.round((Number(ch.adminRatingStars) || 1) * 2) / 2)),
              internationalCountries: Array.isArray(ch.internationalCountries) ? ch.internationalCountries : [],
                tournamentsPlayed: Array.isArray(ch.tournamentsPlayed) ? ch.tournamentsPlayed : [],
                tournamentsArbited: Array.isArray(ch.tournamentsArbited) ? ch.tournamentsArbited : [],
                leadershipRoles: Array.isArray(ch.leadershipRoles) ? ch.leadershipRoles : [],
                schoolsPlayed: Array.isArray(ch.schoolsPlayed) ? ch.schoolsPlayed : [],
                awards: Array.isArray(ch.awards) ? ch.awards : [],
                photo: ch.photoUrl || ch.photo || '',
                photoUrl: ch.photoUrl || ch.photo || '',
                createdAt: ch.createdAt,
                updatedAt: ch.updatedAt || ch.createdAt || ''
              };
            }),
            notifications: (collections.notifications || []).filter(n =>
              n && n.active !== false && ['All', 'Coaches', undefined, ''].includes(n.audience)
            ),
            goldenTickets: (collections.goldenTickets || []).filter(t => {
              if (!t || t.active === false) return false;
              const recType = String(t.recipientType || '').toLowerCase();
              const aud = String(t.audience || '');
              const recEmail = String(t.recipientEmail || '').toLowerCase().trim();
              const isMine = (recType === 'coach' && (myCoachIds.has(String(t.recipientId || '')) || (cleanEmail && recEmail === cleanEmail)))
                || aud === 'All' || aud === 'Coaches';
              return isMine || t.showInShop !== false;
            }),
            customers: (collections.customers || []).map(s => ({
              id: s.id,
              studentNo: s.studentNo,
              name: s.name,
              ageCategory: s.ageCategory,
              fideId: s.fideId,
              photo: s.photoUrl || s.photo || '',
              photoUrl: s.photoUrl || s.photo || '',
              branchId: s.branchId,
              branchName: s.branchName,
              coachId: s.coachId,
              batch: s.batch,
              rating: s.rating,
              status: s.status,
              enrolledDate: s.enrolledDate,
              hoursPerDay: s.hoursPerDay,
              dailyHours: s.dailyHours,
              createdAt: s.createdAt,
              updatedAt: s.updatedAt || s.createdAt || ''
            })),
            branches: (collections.branches || []).map(b => {
              if (!b || typeof b !== 'object') return b;
              const myOnlyRates = {};
              if (b.coachBranchRates && typeof b.coachBranchRates === 'object') {
                myCoachIds.forEach(cid => {
                  if (b.coachBranchRates[cid] !== undefined) myOnlyRates[cid] = b.coachBranchRates[cid];
                });
              }
              const { coachDailyRateLkr, coachBranchRates, coachMonthlyRates, ...safeB } = b;
              const isMyBr = myBranchIds.has(String(b.id || '')) || (String(b.headCoachId || '') && myCoachIds.has(String(b.headCoachId))) || (Array.isArray(b.coachIds) && b.coachIds.some(id => myCoachIds.has(String(id))));
              const scopedMonthlyRates = {};
              if (coachMonthlyRates && typeof coachMonthlyRates === 'object') {
                for (const [ym, mCfg] of Object.entries(coachMonthlyRates)) {
                  if (!mCfg || typeof mCfg !== 'object') continue;
                  const myMoRates = {};
                  if (mCfg.coachRates && typeof mCfg.coachRates === 'object') {
                    myCoachIds.forEach(cid => {
                      if (mCfg.coachRates[cid] !== undefined) myMoRates[cid] = mCfg.coachRates[cid];
                    });
                  }
                  if (isMyBr || Object.keys(myMoRates).length > 0) {
                    scopedMonthlyRates[ym] = {
                      ...(isMyBr && Number(mCfg.defaultRateLkr) >= 0 ? { defaultRateLkr: Number(mCfg.defaultRateLkr) || 0 } : {}),
                      ...(Object.keys(myMoRates).length > 0 ? { coachRates: myMoRates } : {})
                    };
                  }
                }
              }
              return {
                ...safeB,
                ...(isMyBr && Number(coachDailyRateLkr) > 0 ? { coachDailyRateLkr: Number(coachDailyRateLkr) } : {}),
                ...(Object.keys(myOnlyRates).length > 0 ? { coachBranchRates: myOnlyRates } : {}),
                ...(Object.keys(scopedMonthlyRates).length > 0 ? { coachMonthlyRates: scopedMonthlyRates } : {})
              };
            }),
            classSchedules: collections.classSchedules || [],
            attendanceSessions: collections.attendanceSessions || [],
            coachAttendanceLogs: (collections.coachAttendanceLogs || []).map(l => {
              if (!l || typeof l !== 'object') return l;
              if (myCoachIds.has(String(l.coachId || ''))) return l;
              const { dailyRateLkr, earnedAmountLkr, ...safeLog } = l;
              return safeLog;
            }),
            coachPayments: (collections.coachPayments || []).filter(p =>
              p && (myCoachIds.has(String(p.coachId || '')) || (myCoaches[0]?.name && p.coachName && p.coachName.toLowerCase().trim() === myCoaches[0].name.toLowerCase().trim()))
            ),
            profileChangeRequests: (collections.profileChangeRequests || []).filter(r =>
              r && (myCoachIds.has(String(r.targetId || '')) || (cleanEmail && String(r.requesterEmail || '').toLowerCase().trim() === cleanEmail))
            ),
            feedbackMessages: (collections.feedbackMessages || []).filter(fb =>
              fb && (myCoachIds.has(String(fb.authorId || '')) || (cleanEmail && String(fb.authorEmail || '').toLowerCase().trim() === cleanEmail))
            ),
            products: (collections.products || []).map(p => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              category: p.category,
              subcategory: p.subcategory,
              brand: p.brand,
              sellingPrice: Number(p.sellingPrice ?? p.price ?? 0),
              stock: Number(p.stock) || 0,
              warranty: p.warranty || '',
              imageUrl: p.imageUrl || p.image || '',
              description: p.description || '',
              deleted: Boolean(p.deleted),
              archived: Boolean(p.archived),
              updatedAt: p.updatedAt || ''
            })),
            categories: collections.categories || [],
            palaceRoster: (collections.customers || [])
              .filter(s => s && !s.archived && s.status !== 'Inactive' && s.status !== 'Left')
              .map(s => ({
                id: String(s.id || ''),
                name: String(s.name || 'Student').trim(),
                branchId: String(s.branchId || ''),
                branchName: String(s.branchName || '')
              }))
          };
          const scopedSettings = settings.settings ? { settings: settings.settings } : {};
          return json({ ok: true, profileLinked: true, user: authUser, collections: scopedCollections, settings: scopedSettings, ts: new Date().toISOString() }, 200, secHeaders);
        }

        const allowedBranchIds = Array.isArray(authUser.allowedBranchIds) ? authUser.allowedBranchIds.map(String).filter(Boolean) : [];
        if (authUser.role === 'branch_admin' || (authUser.role !== 'admin' && allowedBranchIds.length > 0)) {
          const allowedSet = new Set(allowedBranchIds);
          const myBranches = (collections.branches || []).filter(b => b && allowedSet.has(String(b.id || '')));
          const myBranchNames = new Set(myBranches.map(b => String(b.name || '').toLowerCase().trim()).filter(Boolean));
          const explicitBranchCoachIds = new Set();
          myBranches.forEach(b => {
            if (b.headCoachId) explicitBranchCoachIds.add(String(b.headCoachId));
            if (Array.isArray(b.coachIds)) b.coachIds.forEach(id => explicitBranchCoachIds.add(String(id)));
          });

          const cleanAuthEmail = String(authUser.email || '').toLowerCase().trim();
          const authCoachId = String(authUser.coachId || '').trim();
          const myOwnCoach = (collections.coaches || []).find(c =>
            c && ((authCoachId && String(c.id || '') === authCoachId) || (cleanAuthEmail && String(c.email || '').toLowerCase().trim() === cleanAuthEmail))
          ) || null;
          const myOwnCoachId = String(myOwnCoach?.id || authCoachId || '');
          const myOwnCoachBranchIds = new Set(allowedBranchIds);
          if (myOwnCoach?.branchId) myOwnCoachBranchIds.add(String(myOwnCoach.branchId));
          if (Array.isArray(myOwnCoach?.branchIds)) myOwnCoach.branchIds.forEach(id => { if (id) myOwnCoachBranchIds.add(String(id)); });
          if (myOwnCoachId) {
            (collections.branches || []).forEach(b => {
              if (!b) return;
              if (String(b.headCoachId || '') === myOwnCoachId || (Array.isArray(b.coachIds) && b.coachIds.map(String).includes(myOwnCoachId))) {
                myOwnCoachBranchIds.add(String(b.id));
              }
            });
          }
          const myCoaches = (collections.coaches || []).filter(c => {
            if (!c) return false;
            const cIds = Array.isArray(c.branchIds) ? c.branchIds.map(String) : [];
            return allowedSet.has(String(c.branchId || '')) ||
              cIds.some(id => allowedSet.has(id)) ||
              explicitBranchCoachIds.has(String(c.id || '')) ||
              myBranchNames.has(String(c.branchName || '').toLowerCase().trim()) ||
              (authCoachId && String(c.id || '') === authCoachId) ||
              (cleanAuthEmail && String(c.email || '').toLowerCase().trim() === cleanAuthEmail);
          });
          const myCoachIds = new Set(myCoaches.map(c => String(c.id || '')));
          const allCoachesForBranchAdmin = (collections.coaches || []).filter(Boolean).map(c => {
            if (myCoachIds.has(String(c.id || ''))) return c;
            return {
              id: c.id,
              name: c.name,
              post: c.post || 'FIDE Coach',
              fideTitle: c.fideTitle || '',
              fideRating: c.fideRating,
              fideId: c.fideId || '',
              branchId: c.branchId || '',
              branchName: c.branchName || '',
              photo: c.photoUrl || c.photo || '',
              photoUrl: c.photoUrl || c.photo || '',
              specialization: c.specialization || '',
              experienceYears: c.experienceYears,
              qualifications: c.qualifications || '',
              tournamentsPlayed: Array.isArray(c.tournamentsPlayed) ? c.tournamentsPlayed : [],
              tournamentsArbited: Array.isArray(c.tournamentsArbited) ? c.tournamentsArbited : [],
              leadershipRoles: Array.isArray(c.leadershipRoles) ? c.leadershipRoles : [],
              schoolsPlayed: Array.isArray(c.schoolsPlayed) ? c.schoolsPlayed : [],
              awards: Array.isArray(c.awards) ? c.awards : [],
              adminRatingStars: Math.max(0.5, Math.min(5, Math.round((Number(c.adminRatingStars) || 1) * 2) / 2)),
              internationalCountries: Array.isArray(c.internationalCountries) ? c.internationalCountries : [],
              bio: c.bio || '',
              lichessId: c.lichessId || '',
              chessComId: c.chessComId || '',
              foaUrl: c.foaUrl || '',
              fideProfileUrl: c.fideProfileUrl || '',
              towerFloor: c.towerFloor || 2,
              createdAt: c.createdAt || '',
              updatedAt: c.updatedAt || c.createdAt || ''
            };
          });

          const myStudents = (collections.customers || []).filter(s =>
            s && (allowedSet.has(String(s.branchId || '')) || myBranchNames.has(String(s.branchName || '').toLowerCase().trim()))
          );
          const myStudentIds = new Set(myStudents.map(s => String(s.id || '')));

          const scopedCollections = {
            branches: myBranches,
            coaches: allCoachesForBranchAdmin,
            customers: myStudents,
            classSchedules: (collections.classSchedules || []).filter(cs =>
              cs && (
                allowedSet.has(String(cs.branchId || '')) ||
                myBranchNames.has(String(cs.branchName || '').toLowerCase().trim()) ||
                (myOwnCoachId && String(cs.coachId || '') === myOwnCoachId) ||
                myOwnCoachBranchIds.has(String(cs.branchId || ''))
              )
            ),
            attendanceSessions: (collections.attendanceSessions || []).filter(sess =>
              sess && (
                allowedSet.has(String(sess.branchId || '')) ||
                myBranchNames.has(String(sess.branchName || '').toLowerCase().trim()) ||
                myOwnCoachBranchIds.has(String(sess.branchId || ''))
              )
            ),
            coachAttendanceLogs: (collections.coachAttendanceLogs || []).filter(log =>
              log && (
                allowedSet.has(String(log.branchId || '')) ||
                myCoachIds.has(String(log.coachId || '')) ||
                (myOwnCoachId && String(log.coachId || '') === myOwnCoachId)
              )
            ),
            coachPayments: (collections.coachPayments || []).filter(p =>
              p && (allowedSet.has(String(p.branchId || '')) || myCoachIds.has(String(p.coachId || '')))
            ),
            orders: (collections.orders || []).filter(o =>
              o && (myStudentIds.has(String(o.customerId || '')) || myStudentIds.has(String(o.studentId || '')) || allowedSet.has(String(o.branchId || '')))
            ),
            payments: (collections.payments || []).filter(p =>
              p && (myStudentIds.has(String(p.customerId || '')) || myStudentIds.has(String(p.studentId || '')) || allowedSet.has(String(p.branchId || '')))
            ),
            quotations: (collections.quotations || []).filter(q =>
              q && (myStudentIds.has(String(q.customerId || '')) || allowedSet.has(String(q.branchId || '')))
            ),
            tournaments: collections.tournaments || [],
            products: collections.products || [],
            categories: collections.categories || [],
            feedbackMessages: (collections.feedbackMessages || []).filter(fb =>
              fb && (
                allowedSet.has(String(fb.branchId || '')) ||
                myBranchNames.has(String(fb.branchName || '').toLowerCase().trim()) ||
                myStudentIds.has(String(fb.authorId || '')) ||
                myCoachIds.has(String(fb.authorId || ''))
              )
            ),
            profileChangeRequests: (collections.profileChangeRequests || []).filter(r =>
              r && (myStudentIds.has(String(r.targetId || '')) || myCoachIds.has(String(r.targetId || '')))
            ),
            notifications: collections.notifications || [],
            goldenTickets: (collections.goldenTickets || []).filter(t =>
              t && (
                allowedSet.has(String(t.branchId || '')) ||
                myStudentIds.has(String(t.recipientId || '')) ||
                myCoachIds.has(String(t.recipientId || '')) ||
                t.showInShop !== false ||
                ['All', 'Students', 'Coaches'].includes(t.audience)
              )
            ),
            palaceRoster: (collections.customers || [])
              .filter(s => s && !s.archived && s.status !== 'Inactive' && s.status !== 'Left')
              .map(s => ({
                id: String(s.id || ''),
                name: String(s.name || 'Student').trim(),
                branchId: String(s.branchId || ''),
                branchName: String(s.branchName || '')
              }))
          };
          const computeGlobalMaxStudentNum = (list) => {
            let maxSeq = 0;
            (list || []).forEach(s => {
              const m = String(s?.studentNo || '').match(/(\d+)$/);
              if (m) {
                const n = parseInt(m[1], 10) || 0;
                if (n > maxSeq) maxSeq = n;
              }
            });
            return Math.max(maxSeq, (list || []).length);
          };
          const globalMaxStudentNum = computeGlobalMaxStudentNum(collections.customers);
          const scopedSettings = settings.settings ? { settings: settings.settings } : {};
          return json({ ok: true, profileLinked: true, globalMaxStudentNum, user: authUser, collections: scopedCollections, settings: scopedSettings, ts: new Date().toISOString() }, 200, secHeaders);
        }

        let adminGlobalMaxStudentNum = 0;
        (collections.customers || []).forEach(s => {
          const m = String(s?.studentNo || '').match(/(\d+)$/);
          if (m) {
            const n = parseInt(m[1], 10) || 0;
            if (n > adminGlobalMaxStudentNum) adminGlobalMaxStudentNum = n;
          }
        });
        adminGlobalMaxStudentNum = Math.max(adminGlobalMaxStudentNum, (collections.customers || []).length);
        return json({ ok: true, profileLinked: true, globalMaxStudentNum: adminGlobalMaxStudentNum, user: authUser, collections, settings, ts: new Date().toISOString() }, 200, secHeaders);
      }

      // 6B. Self-Service Profile Edit & Photo Upload + Name Change Requests (Coach & Student)
      if (path === '/api/portal/profile' && request.method === 'POST') {
        if (authUser.role === 'viewer' || authUser.role === 'guest') {
          return json({ error: 'Read-Only Mode: public explorer and viewer accounts cannot edit profiles.' }, 403, secHeaders);
        }
        const rl = await checkIpRateLimit(env, `ip_portal_prof:${ip}`, 40, 600000);
        if (!rl.allowed) {
          return json({ error: 'Too many profile updates. Please wait a few minutes.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
        const rawText = await request.text();
        if (rawText.length > 2200 * 1024) {
          return json({ error: 'Profile image/data exceeds 2.2 MB limit. Please compress or use fewer photos.' }, 413, secHeaders);
        }
        const body = JSON.parse(rawText || '{}');
        const targetType = body.targetType === 'coach' ? 'coach' : 'student';
        const collection = targetType === 'coach' ? 'coaches' : 'customers';
        const cleanEmail = String(authUser.email || '').toLowerCase().trim();
        const reqTargetId = String(body.targetId || '').trim();

        const { results: rows } = await env.DB.prepare('SELECT id, data FROM records WHERE collection = ? AND deleted = 0').bind(collection).all();
        let matchedRow = null;
        let matchedData = null;

        for (const row of (rows || [])) {
          let d = null;
          try { d = JSON.parse(row.data); } catch (_) { continue; }
          if (!d) continue;
          if (authUser.role === 'student') {
            if (targetType !== 'student') continue;
            const rowId = String(d.id || row.id);
            const byId = authUser.studentId && rowId === String(authUser.studentId);
            const byEmail = cleanEmail && String(d.email || d.studentEmail || '').toLowerCase().trim() === cleanEmail;
            if (byId || byEmail) {
              // If parent has multiple children under the same email, honor the requested child's targetId
              if (reqTargetId && rowId !== reqTargetId) continue;
              matchedRow = row;
              matchedData = d;
              break;
            }
          } else if (authUser.role === 'coach') {
            if (targetType !== 'coach') continue;
            const byId = authUser.coachId && String(d.id || row.id) === String(authUser.coachId);
            const byEmail = cleanEmail && (
              String(d.email || '').toLowerCase().trim() === cleanEmail ||
              (Array.isArray(d.accessEmails) && d.accessEmails.some(e => String(e || '').toLowerCase().trim() === cleanEmail))
            );
            const byName = authUser.name && String(d.name || '').toLowerCase().trim() === String(authUser.name).toLowerCase().trim();
            if (byId || byEmail || byName) {
              matchedRow = row;
              matchedData = d;
              break;
            }
          } else if (authUser.role === 'branch_admin') {
            const rowId = String(d.id || row.id);
            if (targetType === 'coach') {
              const byOwnCoach = (authUser.coachId && rowId === String(authUser.coachId)) ||
                (cleanEmail && (
                  String(d.email || '').toLowerCase().trim() === cleanEmail ||
                  (Array.isArray(d.accessEmails) && d.accessEmails.some(e => String(e || '').toLowerCase().trim() === cleanEmail))
                )) ||
                (authUser.name && String(d.name || '').toLowerCase().trim() === String(authUser.name).toLowerCase().trim());
              if (byOwnCoach) {
                matchedRow = row;
                matchedData = d;
                break;
              }
            } else {
              const allowedSet = new Set((authUser.allowedBranchIds || []).map(String).filter(Boolean));
              if (reqTargetId && rowId === reqTargetId && (!d.branchId || allowedSet.has(String(d.branchId)))) {
                matchedRow = row;
                matchedData = d;
                break;
              }
            }
          } else {
            const rowId = String(d.id || row.id);
            const byReq = reqTargetId && rowId === reqTargetId;
            const byOwnCoach = targetType === 'coach' && (
              (authUser.coachId && rowId === String(authUser.coachId)) ||
              (cleanEmail && (
                String(d.email || '').toLowerCase().trim() === cleanEmail ||
                (Array.isArray(d.accessEmails) && d.accessEmails.some(e => String(e || '').toLowerCase().trim() === cleanEmail))
              ))
            );
            if (byReq || byOwnCoach) {
              matchedRow = row;
              matchedData = d;
              break;
            }
          }
        }

        if ((!matchedRow || !matchedData) && authUser.role === 'branch_admin' && targetType === 'coach') {
          const allowedBrs = Array.isArray(authUser.allowedBranchIds) ? authUser.allowedBranchIds.map(String).filter(Boolean) : [];
          const newId = (reqTargetId && !reqTargetId.startsWith('ba-coach-')) ? reqTargetId : `coach-${Date.now()}`;
          matchedData = {
            id: newId,
            name: String(authUser.name || 'Branch Admin').trim(),
            email: cleanEmail || '',
            accessEmails: cleanEmail ? [cleanEmail] : [],
            post: 'Branch Admin & Coach',
            fideTitle: 'Coach',
            branchId: allowedBrs[0] || '',
            branchIds: allowedBrs,
            specialization: 'Branch Management & Chess Coaching',
            salary: 1000,
            towerFloor: 2,
            status: 'Active',
            createdAt: new Date().toISOString()
          };
          matchedRow = { id: newId };
        }
        if (!matchedRow || !matchedData) {
          return json({ error: 'Matching profile record not found.' }, 404, secHeaders);
        }

        const updates = (body.updates && typeof body.updates === 'object') ? body.updates : {};
        const isRestrictedMember = authUser.role === 'student' || authUser.role === 'coach';
        const COACH_SELF_FIELDS = [
          'photoUrl', 'photo', 'phone', 'whatsapp', 'bio', 'heroGradient',
          'specialization', 'qualifications', 'experienceYears',
          'fideId', 'fideTitle', 'foaTitle', 'fideRating', 'standardRating', 'rapidRating', 'blitzRating',
          'fideProfileUrl', 'lichessId', 'chessComId', 'foaUrl', 'federation', 'birthYear', 'gender',
          'tournamentsPlayed', 'tournamentsArbited', 'leadershipRoles', 'schoolsPlayed', 'awards',
          'bankName', 'bankBranch', 'accountHolderName', 'bankAccountNumber', 'bankUpdatedAt'
        ];
        const BANK_KEYS = ['bankName', 'bankBranch', 'accountHolderName', 'bankAccountNumber', 'bankUpdatedAt'];
        const touchesBank = BANK_KEYS.some(bk => updates[bk] !== undefined);
        const alreadyHasBank = Boolean(String(matchedData.bankAccountNumber || '').trim());
        if (isRestrictedMember && touchesBank && alreadyHasBank) {
          return json({ error: 'Bank account is already saved. Submit a Bank Account Change Request for Admin approval.' }, 403, secHeaders);
        }
        const allowedKeys = isRestrictedMember
          ? (targetType === 'coach'
              ? COACH_SELF_FIELDS
              : ['photoUrl', 'photo', 'phone', 'whatsappPhone', 'bio', 'heroGradient'])
          : (targetType === 'coach'
              ? [...COACH_SELF_FIELDS, 'availability', 'address']
              : ['photoUrl', 'photo', 'phone', 'parentName', 'parentPhone', 'whatsappPhone', 'school', 'address', 'dob', 'age', 'gender', 'fideId', 'bio', 'notes', 'heroGradient']);

        const PORTFOLIO_ARRAY_KEYS = new Set(['tournamentsPlayed', 'tournamentsArbited', 'leadershipRoles', 'schoolsPlayed', 'awards']);
        const sanitizePortfolioArray = (arr) => {
          if (!Array.isArray(arr)) return [];
          return arr.slice(0, 45).filter(Boolean).map(item => {
            if (typeof item === 'string') return { name: item.slice(0, 200).trim() };
            if (typeof item !== 'object') return null;
            const out = {};
            for (const [ik, iv] of Object.entries(item)) {
              if (ik === 'photos' && Array.isArray(iv)) {
                out.photos = iv
                  .map(p => String(p || '').trim())
                  .filter(p => p && (p.startsWith('data:image/') || p.startsWith('https://')) && p.length <= 420 * 1024)
                  .slice(0, 3);
              } else if (typeof iv === 'string' || typeof iv === 'number' || typeof iv === 'boolean') {
                out[String(ik).slice(0, 40)] = typeof iv === 'string' ? iv.slice(0, 400).trim() : iv;
              }
            }
            return out;
          }).filter(Boolean);
        };

        const cleanUpdates = {};
        for (const k of allowedKeys) {
          if (updates[k] === undefined) continue;
          if (k === 'photoUrl' || k === 'photo') {
            const val = String(updates[k] || '');
            if (val && !val.startsWith('data:image/') && !val.startsWith('https://') && !val.startsWith('/assets/')) {
              return json({ error: 'Invalid photo format.' }, 400, secHeaders);
            }
            if (val.length > 750 * 1024) {
              return json({ error: 'Profile photo is too large. Please upload a compressed image.' }, 413, secHeaders);
            }
            cleanUpdates.photoUrl = val;
            cleanUpdates.photo = val;
          } else if (k === 'heroGradient') {
            const gVal = String(updates[k] || '').trim().slice(0, 180);
            if (!gVal || /^linear-gradient\(\s*\d{1,3}deg\s*,\s*#[0-9a-fA-F]{3,8}(\s+\d{1,3}%?)?\s*,\s*#[0-9a-fA-F]{3,8}(\s+\d{1,3}%?)?(\s*,\s*#[0-9a-fA-F]{3,8}(\s+\d{1,3}%?)?)?\s*\)$/.test(gVal)) {
              cleanUpdates.heroGradient = gVal;
            }
          } else if (PORTFOLIO_ARRAY_KEYS.has(k)) {
            cleanUpdates[k] = sanitizePortfolioArray(updates[k]);
          } else if (['fideRating', 'standardRating', 'rapidRating', 'blitzRating', 'experienceYears', 'age', 'birthYear'].includes(k)) {
            if (updates[k] === '' || updates[k] === null) {
              cleanUpdates[k] = k === 'experienceYears' ? 0 : '';
            } else {
              const n = Number(updates[k]);
              if (Number.isFinite(n) && n >= 0) cleanUpdates[k] = n;
            }
          } else {
            cleanUpdates[k] = String(updates[k] ?? '').slice(0, 1200).trim();
          }
        }

        const now = new Date().toISOString();
        const nextRecord = { ...matchedData, ...cleanUpdates, updatedAt: now };
        await env.DB.prepare(
          'INSERT INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0) ON CONFLICT(collection, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, deleted=0'
        ).bind(collection, String(matchedRow.id), JSON.stringify(nextRecord), now).run();

        return json({ ok: true, record: nextRecord, ts: now }, 200, secHeaders);
      }

      if (path === '/api/portal/name-request' && request.method === 'POST') {
        if (authUser.role === 'viewer' || authUser.role === 'guest') {
          return json({ error: 'Read-Only Mode: public explorer and viewer accounts cannot submit requests.' }, 403, secHeaders);
        }
        const rl = await checkIpRateLimit(env, `ip_namereq:${ip}`, 20, 600000);
        if (!rl.allowed) {
          return json({ error: 'Too many name change requests. Please wait a few minutes.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
        const body = await request.json().catch(() => ({}));
        const targetType = body.targetType === 'coach' ? 'coach' : 'student';
        if (authUser.role === 'student' && targetType !== 'student') {
          return json({ error: 'Students can only submit student name requests.' }, 403, secHeaders);
        }
        if (authUser.role === 'coach' && targetType !== 'coach') {
          return json({ error: 'Coaches can only submit coach name requests.' }, 403, secHeaders);
        }
        const requestKind = body.requestKind === 'bank_account' ? 'bank_account' : 'name';
        const requestedName = String(body.requestedName || '').trim().slice(0, 140);
        const currentName = String(body.currentName || '').trim().slice(0, 140);
        const reason = String(body.reason || '').trim().slice(0, 400);
        const targetId = String(body.targetId || (targetType === 'coach' ? authUser.coachId : authUser.studentId) || '').trim();
        const bankName = String(body.bankName || '').trim().slice(0, 100);
        const bankBranch = String(body.bankBranch || '').trim().slice(0, 100);
        const accountHolderName = String(body.accountHolderName || '').trim().slice(0, 140);
        const bankAccountNumber = String(body.bankAccountNumber || '').trim().slice(0, 60);

        if (requestKind === 'bank_account') {
          if (targetType !== 'coach') {
            return json({ error: 'Only coaches can submit bank account requests.' }, 403, secHeaders);
          }
          if (!bankName || !bankAccountNumber || bankAccountNumber.length < 4) {
            return json({ error: 'Please enter a valid Bank Name and Account Number.' }, 400, secHeaders);
          }
        } else if (!requestedName || requestedName.length < 2) {
          return json({ error: 'Please enter a valid requested name.' }, 400, secHeaders);
        }
        if (!targetId) {
          return json({ error: 'Profile ID is required.' }, 400, secHeaders);
        }

        const now = new Date().toISOString();
        const reqObj = {
          id: String(body.id || `ncreq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
          requestKind,
          targetType,
          targetId,
          currentName,
          requestedName: requestKind === 'bank_account' ? `${bankName}${bankBranch ? ` (${bankBranch})` : ''} · ${bankAccountNumber}` : requestedName,
          ...(requestKind === 'bank_account' ? {
            bankName,
            bankBranch,
            accountHolderName,
            bankAccountNumber
          } : {}),
          reason,
          requesterEmail: String(authUser.email || '').toLowerCase().trim(),
          requesterRole: String(authUser.role || targetType),
          status: 'Pending',
          createdAt: now,
          updatedAt: now
        };
        await env.DB.prepare(
          'INSERT INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0) ON CONFLICT(collection, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, deleted=0'
        ).bind('profileChangeRequests', reqObj.id, JSON.stringify(reqObj), now).run();

        return json({ ok: true, request: reqObj, ts: now }, 200, secHeaders);
      }

      // 6B-2. Coach Self-Contribution to NCU Funds (Irrevocable, Before Next Month 10th Salary Day)
      if (path === '/api/portal/ncu-fund-donate' && request.method === 'POST') {
        if (authUser.role === 'viewer' || authUser.role === 'guest' || authUser.role === 'student') {
          return json({ error: 'Only registered Coaches or Admin can contribute to NCU Funds.' }, 403, secHeaders);
        }
        const rl = await checkIpRateLimit(env, `ip_ncufund:${ip}`, 25, 600000);
        if (!rl.allowed) {
          return json({ error: 'Too many fund contribution attempts. Please wait a few minutes.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
        const body = await request.json().catch(() => ({}));
        if (body.agreementAccepted !== true) {
          return json({ error: 'You must accept the non-refundable NCU Fund Donation Agreement before contributing.' }, 400, secHeaders);
        }
        const amount = Math.round((Number(body.amount) || 0) * 100) / 100;
        if (!Number.isFinite(amount) || amount <= 0) {
          return json({ error: 'Please enter a valid donation amount (> 0).' }, 400, secHeaders);
        }
        const slTodayIso = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
        const salaryMonth = /^\d{4}-\d{2}$/.test(String(body.salaryMonth || '').trim())
          ? String(body.salaryMonth).trim()
          : slTodayIso.slice(0, 7);
        const [yrNum, moNum] = salaryMonth.split('-').map(Number);
        const nextMoYr = moNum === 12 ? yrNum + 1 : yrNum;
        const nextMo = moNum === 12 ? 1 : moNum + 1;
        const deadlineIso = `${nextMoYr}-${String(nextMo).padStart(2, '0')}-10`;
        if (slTodayIso >= deadlineIso) {
          return json({ error: `Contribution window for ${salaryMonth} closed on Salary Day (${deadlineIso}). Select an open salary month.` }, 400, secHeaders);
        }

        const { results: rows } = await env.DB.prepare(
          "SELECT collection, id, data FROM records WHERE deleted = 0 AND collection IN ('coaches','branches','coachAttendanceLogs','coachPayments','ncuFundDonations')"
        ).all();
        const col = { coaches: [], branches: [], coachAttendanceLogs: [], coachPayments: [], ncuFundDonations: [] };
        for (const r of (rows || [])) {
          try { if (col[r.collection]) col[r.collection].push(JSON.parse(r.data)); } catch (_) {}
        }

        const cleanEmail = String(authUser.email || '').toLowerCase().trim();
        const reqCoachId = String(body.coachId || '').trim();
        let coachObj = null;
        if (authUser.role === 'admin') {
          coachObj = col.coaches.find(c => reqCoachId && String(c.id) === reqCoachId) || null;
        }
        if (!coachObj) {
          coachObj = col.coaches.find(c =>
            (authUser.coachId && String(c.id) === String(authUser.coachId)) ||
            (cleanEmail && (String(c.email || '').toLowerCase().trim() === cleanEmail || (Array.isArray(c.accessEmails) && c.accessEmails.some(e => String(e || '').toLowerCase().trim() === cleanEmail)))) ||
            (authUser.name && String(c.name || '').toLowerCase().trim() === String(authUser.name).toLowerCase().trim())
          ) || null;
        }
        if (!coachObj) {
          return json({ error: 'Matching coach profile not found.' }, 404, secHeaders);
        }

        const cid = String(coachObj.id);
        const cNameLow = String(coachObj.name || '').toLowerCase().trim();
        const matchesCoach = (rec, idKey = 'coachId', nameKey = 'coachName') =>
          (rec?.[idKey] && String(rec[idKey]) === cid) ||
          (cNameLow && rec?.[nameKey] && String(rec[nameKey]).toLowerCase().trim() === cNameLow);

        let earnedLkr = 0;
        let deductedLkr = 0;
        let paidLkr = 0;
        let donatedLkr = 0;
        const seenAtt = new Set();
        for (const l of col.coachAttendanceLogs) {
          if (!matchesCoach(l)) continue;
          if (l.status !== 'Present' && l.status !== 'Half Day') continue;
          const k = `${String(l.date || '').slice(0, 10)}|${String(l.branchId || '')}|${String(l.scheduleId || '')}`;
          if (seenAtt.has(k)) continue;
          seenAtt.add(k);
          earnedLkr += Math.max(0, Number(l.earnedAmountLkr) || 0);
        }
        for (const p of col.coachPayments) {
          if (!matchesCoach(p)) continue;
          const pAmt = Math.max(0, Number(p.amount) || 0);
          const catLow = String(p.category || '').toLowerCase();
          if (p.entryType === 'deduction' || p.type === 'deduction' || catLow.includes('deduction') || catLow.includes('take back extra')) {
            deductedLkr += pAmt;
          } else if (p.entryType === 'extra' || p.type === 'earning' || catLow.includes('extra money')) {
            earnedLkr += pAmt;
          } else {
            paidLkr += pAmt;
          }
        }
        for (const d of col.ncuFundDonations) {
          if (!matchesCoach(d)) continue;
          donatedLkr += Math.max(0, Number(d.amount) || 0);
        }
        const availableBalanceLkr = Math.max(0, Math.round((earnedLkr - deductedLkr - paidLkr - donatedLkr) * 100) / 100);
        if (amount > availableBalanceLkr + 0.01) {
          return json({ error: `Donation (Rs. ${amount.toLocaleString()}) exceeds your available salary balance (Rs. ${availableBalanceLkr.toLocaleString()}).` }, 400, secHeaders);
        }

        const brObj = col.branches.find(b => String(b.id) === String(coachObj.branchId || '')) || {};
        const now = new Date().toISOString();
        const donation = {
          id: String(body.id || `ncuf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
          coachId: cid,
          coachName: coachObj.name || 'Coach',
          coachPost: coachObj.post || 'Coach',
          branchId: brObj.id || coachObj.branchId || '',
          branchName: brObj.name || coachObj.branchName || 'Academy',
          salaryMonth,
          deadlineDate: deadlineIso,
          amount,
          note: String(body.note || '').trim().slice(0, 300) || `NCU Fund Contribution (${salaryMonth})`,
          agreementAccepted: true,
          agreementText: 'Irrevocable non-refundable contribution to Nintavur Chess Union (NCU Funds). Deducted permanently from Coach Salary and cannot be claimed back.',
          agreementAcceptedAt: now,
          nonRefundable: true,
          donatedByEmail: cleanEmail,
          donatedByRole: String(authUser.role || 'coach'),
          date: slTodayIso,
          createdAt: now,
          updatedAt: now
        };

        await env.DB.prepare(
          'INSERT INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0) ON CONFLICT(collection, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, deleted=0'
        ).bind('ncuFundDonations', donation.id, JSON.stringify(donation), now).run();

        const newTotalFundPool = col.ncuFundDonations.reduce((s, d) => s + (Math.max(0, Number(d?.amount) || 0)), 0) + amount;
        return json({ ok: true, donation, totalFundPool: newTotalFundPool, remainingBalance: Math.max(0, availableBalanceLkr - amount), ts: now }, 200, secHeaders);
      }

      // 6C. Student / Coach / Admin Feedback, Improvements, Suggestions & 2-Way Chat
      if (path === '/api/portal/feedback' && request.method === 'GET') {
        if (authUser.role === 'guest') {
          return json({ ok: true, threads: [], profileChangeRequests: [], ts: new Date().toISOString() }, 200, secHeaders);
        }
        const [{ results: fbRows }, { results: reqRows }] = await Promise.all([
          env.DB.prepare("SELECT data FROM records WHERE collection = 'feedbackMessages' AND deleted = 0").all(),
          env.DB.prepare("SELECT data FROM records WHERE collection = 'profileChangeRequests' AND deleted = 0").all()
        ]);
        const parseRows = (rows) => (rows || []).map(r => { try { return JSON.parse(r.data); } catch (_) { return null; } }).filter(Boolean);
        let threads = parseRows(fbRows);
        let profileChangeRequests = parseRows(reqRows);

        const roleLowerGet = String(authUser.role || '').toLowerCase();
        if (roleLowerGet === 'student' || roleLowerGet === 'coach') {
          const isCoachRoleGet = roleLowerGet === 'coach';
          const colCheck = isCoachRoleGet ? 'coaches' : 'customers';
          const cleanEmCheck = String(authUser.email || '').toLowerCase().trim();
          const linkedIdCheck = String(isCoachRoleGet ? authUser.coachId || '' : authUser.studentId || '').trim();
          const { results: recChk } = await env.DB.prepare('SELECT id, data FROM records WHERE collection = ? AND deleted = 0').bind(colCheck).all();
          const myIds = new Set();
          (recChk || []).forEach(r => {
            try {
              const d = JSON.parse(r.data);
              const rid = String(d?.id || r.id || '');
              if ((linkedIdCheck && rid === linkedIdCheck) || (cleanEmCheck && String(d?.email || '').toLowerCase().trim() === cleanEmCheck)) {
                if (rid) myIds.add(rid);
              }
            } catch (_) {}
          });
          if (myIds.size === 0) {
            return json({ ok: true, profileLinked: false, threads: [], profileChangeRequests: [], ts: new Date().toISOString() }, 200, secHeaders);
          }
          threads = threads.filter(fb =>
            fb && (myIds.has(String(fb.authorId || '')) || (cleanEmCheck && String(fb.authorEmail || '').toLowerCase().trim() === cleanEmCheck))
          );
          profileChangeRequests = profileChangeRequests.filter(r =>
            r && (myIds.has(String(r.targetId || '')) || (cleanEmCheck && String(r.requesterEmail || '').toLowerCase().trim() === cleanEmCheck))
          );
        } else if (roleLowerGet === 'branch_admin' || (roleLowerGet !== 'admin' && Array.isArray(authUser.allowedBranchIds) && authUser.allowedBranchIds.length > 0)) {
          const allowedSet = new Set((authUser.allowedBranchIds || []).map(String).filter(Boolean));
          const { results: brRows } = await env.DB.prepare("SELECT id, data FROM records WHERE collection = 'branches' AND deleted = 0").all();
          const myBranchNames = new Set();
          (brRows || []).forEach(r => {
            try {
              const d = JSON.parse(r.data);
              if (allowedSet.has(String(d?.id || r.id || '')) && d?.name) myBranchNames.add(String(d.name).toLowerCase().trim());
            } catch (_) {}
          });
          threads = threads.filter(fb =>
            fb && (allowedSet.has(String(fb.branchId || '')) || myBranchNames.has(String(fb.branchName || '').toLowerCase().trim()))
          );
          profileChangeRequests = profileChangeRequests.filter(r =>
            r && (allowedSet.has(String(r.branchId || '')) || myBranchNames.has(String(r.branchName || '').toLowerCase().trim()))
          );
        }

        threads.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
        return json({ ok: true, threads, profileChangeRequests, ts: new Date().toISOString() }, 200, secHeaders);
      }

      if (path === '/api/portal/feedback' && request.method === 'POST') {
        if (authUser.role === 'viewer' || authUser.role === 'guest') {
          return json({ error: 'Read-Only Mode: public explorer accounts use WhatsApp Support (0761123832).' }, 403, secHeaders);
        }
        const roleLowerCheck = String(authUser.role || '').toLowerCase();
        if (roleLowerCheck === 'student' || roleLowerCheck === 'coach') {
          const colCheck = roleLowerCheck === 'coach' ? 'coaches' : 'customers';
          const cleanEmCheck = String(authUser.email || '').toLowerCase().trim();
          const linkedIdCheck = String(roleLowerCheck === 'coach' ? authUser.coachId || '' : authUser.studentId || '').trim();
          const { results: recChk } = await env.DB.prepare('SELECT id, data FROM records WHERE collection = ? AND deleted = 0').bind(colCheck).all();
          const hasLink = (recChk || []).some(r => {
            try {
              const d = JSON.parse(r.data);
              return (linkedIdCheck && String(d?.id || r.id) === linkedIdCheck) ||
                (cleanEmCheck && String(d?.email || '').toLowerCase().trim() === cleanEmCheck);
            } catch (_) { return false; }
          });
          if (!hasLink) {
            return json({ error: 'Your academy profile is not linked yet. Contact Academy Admin.' }, 403, secHeaders);
          }
        }
        const rl = await checkIpRateLimit(env, `ip_fb:${ip}`, 40, 600000);
        if (!rl.allowed) {
          return json({ error: 'Too many messages sent. Please wait a few minutes.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
        const body = await request.json().catch(() => ({}));
        const message = String(body.message || '').trim().slice(0, 2000);
        if (!message) {
          return json({ error: 'Please write a message before sending.' }, 400, secHeaders);
        }
        const allowedCats = new Set(['Feedback', 'Improvement', 'Suggestion', 'Chat']);
        const category = allowedCats.has(String(body.category || '')) ? String(body.category) : 'Feedback';
        const subject = String(body.subject || category).trim().slice(0, 160);
        const now = new Date().toISOString();
        const roleLower = String(authUser.role || '').toLowerCase();
        const authorType = roleLower === 'student' ? 'student' : roleLower === 'coach' ? 'coach' : (body.authorType || 'staff');
        const thread = {
          id: String(body.id || `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
          category,
          subject,
          message,
          authorType,
          authorId: String(body.authorId || (authorType === 'coach' ? authUser.coachId : authUser.studentId) || authUser.id || ''),
          authorName: String(body.authorName || authUser.name || authUser.email || 'Member').trim().slice(0, 140),
          authorEmail: String(authUser.email || '').toLowerCase().trim(),
          authorCode: String(body.authorCode || '').trim().slice(0, 60),
          branchId: String(body.branchId || '').trim().slice(0, 80),
          branchName: String(body.branchName || '').trim().slice(0, 140),
          status: 'New',
          unreadByAdmin: authorType !== 'admin' && authorType !== 'staff',
          unreadByUser: false,
          replies: [],
          createdAt: now,
          updatedAt: now
        };
        await env.DB.prepare(
          'INSERT INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0) ON CONFLICT(collection, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, deleted=0'
        ).bind('feedbackMessages', thread.id, JSON.stringify(thread), now).run();
        return json({ ok: true, thread, ts: now }, 200, secHeaders);
      }

      if (path === '/api/portal/feedback/reply' && request.method === 'POST') {
        if (authUser.role === 'viewer' || authUser.role === 'guest') {
          return json({ error: 'Read-Only Mode: accounts cannot reply.' }, 403, secHeaders);
        }
        const rl = await checkIpRateLimit(env, `ip_fbreply:${ip}`, 60, 600000);
        if (!rl.allowed) {
          return json({ error: 'Too many replies sent. Please wait a moment.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
        const body = await request.json().catch(() => ({}));
        const threadId = String(body.threadId || '').trim();
        if (!threadId) return json({ error: 'Thread ID is required.' }, 400, secHeaders);
        const existingRow = await env.DB.prepare('SELECT id, data FROM records WHERE collection = ? AND id = ? AND deleted = 0')
          .bind('feedbackMessages', threadId).first();
        if (!existingRow) return json({ error: 'Feedback thread not found.' }, 404, secHeaders);
        let thread = {};
        try { thread = JSON.parse(existingRow.data || '{}'); } catch (_) {}

        const roleLower = String(authUser.role || '').toLowerCase();
        const isStudentOrCoach = roleLower === 'student' || roleLower === 'coach';
        const cleanEmail = String(authUser.email || '').toLowerCase().trim();
        if (isStudentOrCoach) {
          const isOwner = (cleanEmail && String(thread.authorEmail || '').toLowerCase().trim() === cleanEmail) ||
            (authUser.studentId && String(thread.authorId || '') === String(authUser.studentId)) ||
            (authUser.coachId && String(thread.authorId || '') === String(authUser.coachId));
          if (!isOwner) return json({ error: 'You can only reply to your own feedback threads.' }, 403, secHeaders);
        }

        const now = new Date().toISOString();
        const replyText = String(body.text || '').trim().slice(0, 2000);
        const replies = Array.isArray(thread.replies) ? [...thread.replies] : [];
        if (replyText) {
          replies.push({
            id: String(body.replyId || `fbr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
            senderRole: isStudentOrCoach ? roleLower : 'admin',
            senderName: String(authUser.name || authUser.email || (isStudentOrCoach ? 'Member' : 'Admin')).trim().slice(0, 140),
            senderEmail: cleanEmail,
            text: replyText,
            createdAt: now
          });
        }
        const requestedStatus = (!isStudentOrCoach && ['New', 'Replied', 'Resolved'].includes(String(body.status || '')))
          ? String(body.status)
          : (replyText ? (isStudentOrCoach ? 'New' : 'Replied') : (thread.status || 'New'));
        const nextThread = {
          ...thread,
          replies,
          status: requestedStatus,
          unreadByAdmin: Boolean(replyText && isStudentOrCoach) ? true : (!isStudentOrCoach ? false : Boolean(thread.unreadByAdmin)),
          unreadByUser: Boolean(replyText && !isStudentOrCoach) ? true : (isStudentOrCoach ? false : Boolean(thread.unreadByUser)),
          updatedAt: now
        };
        await env.DB.prepare(
          'INSERT INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0) ON CONFLICT(collection, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, deleted=0'
        ).bind('feedbackMessages', threadId, JSON.stringify(nextThread), now).run();
        return json({ ok: true, thread: nextThread, ts: now }, 200, secHeaders);
      }

      if (path === '/api/sync/batch' && request.method === 'POST') {
        if (authUser.role === 'viewer' || authUser.role === 'guest' || authUser.role === 'student' || authUser.role === 'coach') {
          await logSecurityEvent(env, { eventType: 'readonly_write_blocked', ip, country, path, email: authUser.email, detail: authUser.role });
          return json({ error: authUser.role === 'viewer' || authUser.role === 'guest' ? 'Read-Only Mode: cannot write.' : 'Portal accounts can only update their own profile, name request, and feedback chat.' }, 403, secHeaders);
        }
        const rl = await checkIpRateLimit(env, `ip_sync:${ip}`, 600, 600000);
        if (!rl.allowed) {
          return json({ error: 'Sync rate limit exceeded.' }, 429, secHeaders, { 'Retry-After': String(rl.retryAfter) });
        }
        const rawText = await request.text();
        if (rawText.length > 4 * 1024 * 1024) {
          return json({ error: 'Payload exceeds 4 MB limit.' }, 413, secHeaders);
        }
        const { upserts = [], deletes = [], settings = {} } = JSON.parse(rawText || '{}');
        if (upserts.length + deletes.length > 250) {
          return json({ error: 'Batch operation limit (250) exceeded.' }, 400, secHeaders);
        }

        const now = new Date().toISOString();
        const isBranchScopedWriter = authUser.role === 'branch_admin' || (authUser.role !== 'admin' && Array.isArray(authUser.allowedBranchIds) && authUser.allowedBranchIds.length > 0);
        const writerBranchSet = new Set((authUser.allowedBranchIds || []).map(String).filter(Boolean));
        const lockedBranchAdminCoachIds = new Set();
        if (isBranchScopedWriter) {
          if (authUser.coachId) lockedBranchAdminCoachIds.add(String(authUser.coachId));
          const lockedEmails = new Set([String(authUser.email || '').toLowerCase().trim()].filter(Boolean));
          const { results: allUserRows } = await env.DB.prepare(
            'SELECT email, role, permissions_json FROM users'
          ).all();
          for (const u of allUserRows || []) {
            let perms = {};
            try { perms = JSON.parse(u.permissions_json || '{}') || {}; } catch {}
            const isBrAdm = u.role === 'branch_admin' || (u.role !== 'admin' && Array.isArray(perms.allowedBranchIds) && perms.allowedBranchIds.length > 0);
            if (!isBrAdm) continue;
            if (perms.coachId) lockedBranchAdminCoachIds.add(String(perms.coachId));
            if (u.email) lockedEmails.add(String(u.email).toLowerCase().trim());
          }
          if (lockedEmails.size > 0) {
            const { results: coachRows } = await env.DB.prepare("SELECT id, data FROM records WHERE collection = 'coaches' AND deleted = 0").all();
            for (const r of coachRows || []) {
              try {
                const cd = JSON.parse(r.data || '{}');
                if (cd.email && lockedEmails.has(String(cd.email).toLowerCase().trim())) {
                  lockedBranchAdminCoachIds.add(String(r.id));
                }
              } catch {}
            }
          }
        }
        const isCoachAttSuperAdmin = authUser.role === 'admin' && String(authUser.email || '').toLowerCase().trim() === COACH_ATTENDANCE_SUPER_ADMIN_EMAIL;
        const branchAdminAllowedCols = new Set([
          'customers', 'attendanceSessions', 'classSchedules',
          'orders', 'payments', 'quotations', 'tournaments', 'feedbackMessages',
          'profileChangeRequests', 'auditLogs', 'branches', 'coaches'
        ]);
        const hasCustomerUpserts = upserts.some(it => it && String(it.collection) === 'customers' && it.id);
        const usedStudentNos = new Map();
        let globalMaxStuSeq = 0;
        if (hasCustomerUpserts) {
          const { results: existingCustRows } = await env.DB.prepare("SELECT id, data FROM records WHERE collection = 'customers' AND deleted = 0").all();
          for (const r of existingCustRows || []) {
            try {
              const cd = JSON.parse(r.data || '{}');
              const no = String(cd.studentNo || '').trim().toUpperCase();
              if (no) {
                usedStudentNos.set(no, String(r.id));
                const m = no.match(/(\d+)$/);
                if (m) {
                  const n = parseInt(m[1], 10) || 0;
                  if (n > globalMaxStuSeq) globalMaxStuSeq = n;
                }
              }
            } catch {}
          }
          globalMaxStuSeq = Math.max(globalMaxStuSeq, (existingCustRows || []).length);
        }
        const stmts = [];
        for (const item of upserts) {
          if (!item?.collection || !item?.id) continue;
          const col = String(item.collection);
          if (!ALLOWED_COLLECTIONS.has(col)) continue;
          if (col === 'expenses' && authUser.role !== 'admin') continue;
          if (col === 'coachAttendanceLogs' && !isCoachAttSuperAdmin) {
            await logSecurityEvent(env, { eventType: 'coach_attendance_blocked', ip, country, path, email: authUser.email, detail: `upsert:${String(item.id)}` });
            continue;
          }
          if (isBranchScopedWriter) {
            if (!branchAdminAllowedCols.has(col)) continue;
            if (col === 'branches' && !writerBranchSet.has(String(item.id))) continue;
            if (col === 'customers' && item.data?.branchId && !writerBranchSet.has(String(item.data.branchId))) continue;
            if (col === 'attendanceSessions' && item.data?.branchId && !writerBranchSet.has(String(item.data.branchId))) continue;
            if (col === 'classSchedules' && item.data?.branchId && !writerBranchSet.has(String(item.data.branchId))) continue;
            if (col === 'coachAttendanceLogs') {
              if (item.data?.branchId && !writerBranchSet.has(String(item.data.branchId))) continue;
              if (item.data?.coachId && lockedBranchAdminCoachIds.has(String(item.data.coachId))) continue;
            }
          }
          let payloadData = item.data || {};
          if (isBranchScopedWriter && col === 'branches') {
            const { coachDailyRateLkr: _dr, coachBranchRates: _cbr, coachMonthlyRates: _cmr, ...restBr } = payloadData;
            try {
              const exBr = await env.DB.prepare("SELECT data FROM records WHERE collection = 'branches' AND id = ?").bind(String(item.id)).first();
              if (exBr?.data) {
                const parsedExBr = JSON.parse(exBr.data);
                if (parsedExBr?.coachDailyRateLkr !== undefined) restBr.coachDailyRateLkr = parsedExBr.coachDailyRateLkr;
                if (parsedExBr?.coachBranchRates !== undefined) restBr.coachBranchRates = parsedExBr.coachBranchRates;
                if (parsedExBr?.coachMonthlyRates !== undefined) restBr.coachMonthlyRates = parsedExBr.coachMonthlyRates;
              }
            } catch (_) {}
            payloadData = restBr;
          }
          if (isBranchScopedWriter && col === 'coachAttendanceLogs') {
            try {
              const brIdForRate = String(payloadData.branchId || '');
              const cidForRate = String(payloadData.coachId || '');
              const logYm = String(payloadData.date || '').slice(0, 7);
              const brRow = brIdForRate ? await env.DB.prepare("SELECT data FROM records WHERE collection = 'branches' AND id = ?").bind(brIdForRate).first() : null;
              const brData = brRow?.data ? JSON.parse(brRow.data) : null;
              const coRow = cidForRate ? await env.DB.prepare("SELECT data FROM records WHERE collection = 'coaches' AND id = ?").bind(cidForRate).first() : null;
              const coData = coRow?.data ? JSON.parse(coRow.data) : null;
              const moCfg = (logYm && brData?.coachMonthlyRates && typeof brData.coachMonthlyRates === 'object') ? brData.coachMonthlyRates[logYm] : null;
              const moCustomRate = (moCfg?.coachRates && moCfg.coachRates[cidForRate] !== undefined) ? Number(moCfg.coachRates[cidForRate]) : NaN;
              const moDefaultRate = (moCfg && moCfg.defaultRateLkr !== undefined && moCfg.defaultRateLkr !== '') ? Number(moCfg.defaultRateLkr) : NaN;
              const customBrRate = brData?.coachBranchRates && brData.coachBranchRates[cidForRate] !== undefined ? Number(brData.coachBranchRates[cidForRate]) : NaN;
              const serverRate = (Number.isFinite(moCustomRate) && moCustomRate >= 0)
                ? moCustomRate
                : ((Number.isFinite(moDefaultRate) && moDefaultRate >= 0)
                    ? moDefaultRate
                    : (Number.isFinite(customBrRate) && customBrRate >= 0
                        ? customBrRate
                        : (Number(brData?.coachDailyRateLkr) > 0 ? Number(brData.coachDailyRateLkr) : (Number(coData?.dailyRateLkr) > 0 ? Number(coData.dailyRateLkr) : 0))));
              payloadData = {
                ...payloadData,
                dailyRateLkr: serverRate,
                earnedAmountLkr: payloadData.status === 'Present'
                  ? serverRate
                  : (payloadData.status === 'Half Day' ? Math.round((serverRate / 2) * 100) / 100 : 0)
              };
            } catch (_) {}
          }
          if (col === 'customers') {
            const rawNo = String(payloadData.studentNo || '').trim().toUpperCase();
            const ownerOfNo = rawNo ? usedStudentNos.get(rawNo) : null;
            if (!rawNo || (ownerOfNo && ownerOfNo !== String(item.id))) {
              globalMaxStuSeq += 1;
              let nextNo = `NCU-STU-${String(globalMaxStuSeq).padStart(4, '0')}`;
              while (usedStudentNos.has(nextNo)) {
                globalMaxStuSeq += 1;
                nextNo = `NCU-STU-${String(globalMaxStuSeq).padStart(4, '0')}`;
              }
              payloadData = { ...payloadData, studentNo: nextNo };
              usedStudentNos.set(nextNo, String(item.id));
            } else {
              usedStudentNos.set(rawNo, String(item.id));
              const m = rawNo.match(/(\d+)$/);
              if (m) {
                const n = parseInt(m[1], 10) || 0;
                if (n > globalMaxStuSeq) globalMaxStuSeq = n;
              }
            }
          }
          if (col === 'auditLogs' || (isBranchScopedWriter && col === 'coaches')) {
            stmts.push(
              env.DB.prepare('INSERT OR IGNORE INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0)')
                .bind(col, String(item.id), JSON.stringify(payloadData), item.updatedAt || now)
            );
          } else {
            stmts.push(
              env.DB.prepare(
                'INSERT INTO records (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0) ON CONFLICT(collection, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, deleted=0'
              ).bind(col, String(item.id), JSON.stringify(payloadData), item.updatedAt || now)
            );
          }
        }
        for (const del of deletes) {
          if (!del?.collection || !del?.id) continue;
          const col = String(del.collection);
          if (isBranchScopedWriter && (col === 'branches' || col === 'coaches' || col === 'customers' || col === 'products' || col === 'suppliers')) {
            continue;
          }
          if (col === 'auditLogs') {
            await logSecurityEvent(env, { eventType: 'audit_tamper_blocked', ip, country, path, email: authUser.email, detail: String(del.id) });
            continue;
          }
          if (!ALLOWED_COLLECTIONS.has(col)) continue;
          if (col === 'expenses' && authUser.role !== 'admin') continue;
          if (col === 'coachAttendanceLogs' && !isCoachAttSuperAdmin) {
            await logSecurityEvent(env, { eventType: 'coach_attendance_blocked', ip, country, path, email: authUser.email, detail: `delete:${String(del.id)}` });
            continue;
          }
          stmts.push(
            env.DB.prepare('UPDATE records SET deleted = 1, updated_at = ? WHERE collection = ? AND id = ?')
              .bind(now, col, String(del.id))
          );
        }
        for (const [k, v] of Object.entries(settings || {})) {
          if (isBranchScopedWriter) continue;
          const key = String(k);
          if (!ALLOWED_KV_KEYS.has(key)) continue;
          if ((key === 'superAdmins' || key === 'primaryAdmins') && authUser.role !== 'admin') {
            await logSecurityEvent(env, { eventType: 'privilege_tamper_blocked', ip, country, path, email: authUser.email, detail: key });
            continue;
          }
          stmts.push(
            env.DB.prepare('INSERT INTO kv_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at')
              .bind(key, JSON.stringify(v), now)
          );
        }
        if (stmts.length > 0) await env.DB.batch(stmts);
        return json({ ok: true, applied: stmts.length, ts: now }, 200, secHeaders);
      }

      // 7. Cloud D1 Snapshots & Backup / Restore
      if (path === '/api/backup/snapshots' && request.method === 'GET') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const { results } = await env.DB.prepare('SELECT * FROM backup_index ORDER BY created_at DESC LIMIT 20').all();
        return json({ snapshots: results || [] }, 200, secHeaders);
      }

      if (path === '/api/backup/run' && request.method === 'POST') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const rl = await checkIpRateLimit(env, `ip_snap:${ip}`, 10, 3600000);
        if (!rl.allowed) return json({ error: 'Snapshot rate limit exceeded.' }, 429, secHeaders);
        const snap = await runSnapshot(env, 'manual', authUser.email);
        return json({ ok: true, snapshot: snap }, 200, secHeaders);
      }

      if (path === '/api/backup/restore' && request.method === 'POST') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const { snapshotId } = await request.json();
        const exists = await env.DB.prepare('SELECT id FROM backup_index WHERE id = ?').bind(String(snapshotId || '')).first();
        if (!exists) return json({ error: 'Snapshot not found.' }, 404, secHeaders);
        // Take pre-restore safety snapshot first
        const preSnap = await runSnapshot(env, 'pre-restore', authUser.email);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM records'),
          env.DB.prepare('INSERT INTO records (collection, id, data, updated_at, deleted) SELECT collection, id, data, updated_at, deleted FROM backup_records WHERE snapshot_id = ?').bind(exists.id),
          env.DB.prepare("DELETE FROM kv_settings WHERE key != '_bootstrap_done'"),
          env.DB.prepare("INSERT OR REPLACE INTO kv_settings (key, value, updated_at) SELECT key, value, updated_at FROM backup_kv WHERE snapshot_id = ? AND key != '_bootstrap_done'").bind(exists.id),
          env.DB.prepare('DELETE FROM tn_games'),
          env.DB.prepare('DELETE FROM tn_players'),
          env.DB.prepare('DELETE FROM tn_tournaments'),
          env.DB.prepare('DELETE FROM tn_ratings'),
          env.DB.prepare('INSERT INTO tn_tournaments (id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, created_by, created_at, updated_at) SELECT id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, created_by, created_at, updated_at FROM backup_tn_tournaments WHERE snapshot_id = ?').bind(exists.id),
          env.DB.prepare('INSERT INTO tn_players (id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, rating_before, games_before, rating_after, rating_change, withdrawn) SELECT id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, rating_before, games_before, rating_after, rating_change, withdrawn FROM backup_tn_players WHERE snapshot_id = ?').bind(exists.id),
          env.DB.prepare('INSERT INTO tn_games (id, tournament_id, round, board, category, white_id, black_id, result, updated_at) SELECT id, tournament_id, round, board, category, white_id, black_id, result, updated_at FROM backup_tn_games WHERE snapshot_id = ?').bind(exists.id),
          env.DB.prepare('INSERT INTO tn_ratings (student_id, name, rating, games, updated_at) SELECT student_id, name, rating, games, updated_at FROM backup_tn_ratings WHERE snapshot_id = ?').bind(exists.id)
        ]);
        return json({ ok: true, restored: exists.id, preRestoreSnapshot: preSnap.id }, 200, secHeaders);
      }

      if (path.startsWith('/api/backup/download/') && request.method === 'GET') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const snapId = decodeURIComponent(path.slice('/api/backup/download/'.length));
        const { results: recRows } = await env.DB.prepare('SELECT collection, id, data, updated_at, deleted FROM backup_records WHERE snapshot_id = ?').bind(snapId).all();
        const { results: kvRows } = await env.DB.prepare('SELECT key, value, updated_at FROM backup_kv WHERE snapshot_id = ?').bind(snapId).all();
        return json({ snapshotId: snapId, exportedAt: new Date().toISOString(), records: recRows || [], settings: kvRows || [] }, 200, secHeaders);
      }

      if (path === '/api/backup/export' && request.method === 'GET') {
        if (authUser.role !== 'admin') return json({ error: 'Admin access required.' }, 403, secHeaders);
        const { results: recRows } = await env.DB.prepare('SELECT collection, id, data, updated_at FROM records WHERE deleted = 0').all();
        const { results: kvRows } = await env.DB.prepare('SELECT key, value FROM kv_settings').all();
        return json({ exportedAt: new Date().toISOString(), records: recRows || [], settings: kvRows || [] }, 200, secHeaders);
      }

      // 8. Official FIDE Ratings & Tournament Proxy (CORS-free server fetch + 24h D1 cache)
      if (path.startsWith('/api/fide/player/') && request.method === 'GET') {
        const fideId = decodeURIComponent(path.slice('/api/fide/player/'.length)).replace(/\D/g, '');
        if (!fideId || fideId.length < 5 || fideId.length > 12) {
          return json({ error: 'Invalid FIDE ID (must be 5-12 digits).' }, 400, secHeaders);
        }
        const cacheKey = `fide_cache_${fideId}`;
        const cached = await env.DB.prepare('SELECT value, updated_at FROM kv_settings WHERE key = ?').bind(cacheKey).first();
        if (cached && (Date.now() - Date.parse(cached.updated_at || '')) < 24 * 60 * 60 * 1000) {
          try { return json({ ok: true, cached: true, ...JSON.parse(cached.value) }, 200, secHeaders); } catch (_) {}
        }

        const stripTags = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const [profRes, calcRes] = await Promise.all([
          fetch(`https://ratings.fide.com/profile/${fideId}`, { headers: { 'User-Agent': 'NintavurChessUnion/1.0' } }),
          fetch(`https://ratings.fide.com/profile/${fideId}/calculations`, { headers: { 'User-Agent': 'NintavurChessUnion/1.0' } }).catch(() => null)
        ]);
        if (!profRes.ok) return json({ error: `FIDE profile not found (${profRes.status}).` }, 404, secHeaders);

        const html = await profRes.text();
        const nameMatch = html.match(/<div[^>]*class="[^"]*profile-top-title[^"]*"[^>]*>([\s\S]*?)<\/div>/i) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        const name = nameMatch ? stripTags(nameMatch[1]) : `FIDE Player ${fideId}`;
        const fedMatch = html.match(/Federation[\s\S]{0,120}?<div[^>]*class="[^"]*profile-top-info__block__row__data[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        const titleMatch = html.match(/FIDE\s*title[\s\S]{0,120}?<div[^>]*class="[^"]*profile-top-info__block__row__data[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        const birthMatch = html.match(/B-Year[\s\S]{0,120}?<div[^>]*class="[^"]*profile-top-info__block__row__data[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

        const extractRating = (label) => {
          const re = new RegExp(`${label}[\\s\\S]{0,180}?<p[^>]*>\\s*(\\d{3,4}|Not rated)\\s*<\\/p>`, 'i');
          const m = html.match(re);
          const v = m ? parseInt(m[1], 10) : 0;
          return Number.isFinite(v) ? v : 0;
        };
        const standard = extractRating('std|Standard');
        const rapid = extractRating('rapid|Rapid');
        const blitz = extractRating('blitz|Blitz');

        const tournaments = [];
        if (calcRes && calcRes.ok) {
          const calcHtml = await calcRes.text();
          const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
          let rm;
          while ((rm = rowRe.exec(calcHtml)) !== null) {
            const cells = [...rm[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(c => stripTags(c[1]));
            if (cells.length >= 3 && cells[0] && !/period|tournament|event/i.test(cells[0])) {
              tournaments.push({
                tournamentName: cells[0],
                date: cells[1] || '',
                games: Number(cells[2]) || 0,
                ratingChange: cells[3] || '',
                source: 'FIDE'
              });
            }
          }
        }

        const profile = {
          fideId,
          name,
          federation: fedMatch ? stripTags(fedMatch[1]) : '',
          title: titleMatch ? stripTags(titleMatch[1]) : '',
          birthYear: birthMatch ? stripTags(birthMatch[1]) : '',
          standard,
          rapid,
          blitz,
          rating: standard || rapid || blitz || 1200,
          tournaments: tournaments.slice(0, 40),
          profileUrl: `https://ratings.fide.com/profile/${fideId}`
        };

        await env.DB.prepare(
          'INSERT INTO kv_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at'
        ).bind(cacheKey, JSON.stringify(profile), new Date().toISOString()).run();

        return json({ ok: true, cached: false, ...profile }, 200, secHeaders);
      }

      if (path === '/api/fide/tournament' && request.method === 'POST') {
        const { url: targetUrl } = await request.json();
        let parsed;
        try { parsed = new URL(String(targetUrl || '').trim()); } catch (_) { parsed = null; }
        if (!parsed || !['ratings.fide.com', 'chess-results.com', 'www.chess-results.com'].includes(parsed.hostname.toLowerCase())) {
          return json({ error: 'Only official ratings.fide.com or chess-results.com tournament URLs are supported.' }, 400, secHeaders);
        }

        const tRes = await fetch(parsed.toString(), { headers: { 'User-Agent': 'NintavurChessUnion/1.0' } });
        if (!tRes.ok) return json({ error: `Could not fetch tournament page (${tRes.status}).` }, 404, secHeaders);
        const html = await tRes.text();
        const stripTags = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const titleM = html.match(/<h[123][^>]*>([\s\S]*?)<\/h[123]>/i) || html.match(/<title>([\s\S]*?)<\/title>/i);
        const tournamentName = titleM ? stripTags(titleM[1]) : 'FIDE Rated Tournament';

        const rows = [];
        const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
        let rm;
        while ((rm = rowRe.exec(html)) !== null) {
          const cells = [...rm[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(c => stripTags(c[1]));
          if (cells.length < 3) continue;
          const fideCell = cells.find(c => /^\d{6,10}$/.test(c.trim()));
          const nameCell = cells.find(c => /[A-Za-z]{3,}/.test(c) && !/^(SRI|IND|USA|GM|IM|FM|WFM|CM)$/i.test(c));
          const ptsCell = [...cells].reverse().find(c => /^\d+(\.\d+)?$/.test(c.trim()) && Number(c) <= 20);
          if (nameCell) {
            rows.push({
              playerName: nameCell,
              fideId: fideCell || '',
              rating: Number(cells.find(c => /^\d{4}$/.test(c.trim()) && Number(c) >= 1000 && Number(c) <= 2900)) || 1200,
              points: ptsCell ? Number(ptsCell) : 0,
              category: 'Open',
              achievement: ''
            });
          }
        }
        return json({ ok: true, tournamentName, rows: rows.slice(0, 200) }, 200, secHeaders);
      }

      return json({ error: 'Not Found' }, 404, secHeaders);
    } catch (err) {
      return json({ error: err.message || 'Internal Worker Error' }, 500, secHeaders);
    }
  }
};
