// NCU Tournament Hosting - Worker handlers.
// Wired into index.js with two one-line hooks (see INTEGRATION_PROMPT.md):
//   public hook  -> BEFORE the geo-fence:  handlePublicTournamentRoutes(ctx)
//   admin hook   -> AFTER requireAuth:     handleTournamentRoutes(ctx)
//
// ctx = { request, env, path, method, json, headers, getAuthUser }
//   json(data, status, headers)  -> the Worker's existing JSON response helper
//   headers                      -> the Worker's existing security headers
//   getAuthUser()                -> async, returns the signed-in user ({ id, role, ... }) or null

import { computeRatingChanges, INITIAL_RATING, normalizeGender, getForfeitAbsentIds, canMergeTournamentPlayers, normalizeCategoryRanges, deriveCategoryFromRanges } from '../../src/utils/tournamentEngine.js';

const WRITE_ROLES = new Set(['admin', 'manager', 'branch_admin']);
const TOURNAMENT_SUPER_ADMIN_EMAIL = 'hasenalbanna123@gmail.com';
const isTournamentSuperAdmin = (u) => Boolean(u && u.role === 'admin' && String(u.email || '').toLowerCase().trim() === TOURNAMENT_SUPER_ADMIN_EMAIL);
const sanitizeManagersList = (arr) => Array.isArray(arr)
  ? arr.slice(0, 40).map(m => ({
      memberId: clean(m?.memberId, 80),
      memberType: clean(m?.memberType, 32),
      name: clean(m?.name, 80),
      email: clean(m?.email, 120).toLowerCase(),
      phone: clean(m?.phone, 32),
      photoUrl: sanitizePhotoUrl(m?.photoUrl)
    })).filter(m => m.name && (m.email || m.memberId))
  : [];
const isUserTournamentManager = (tRow, u) => {
  if (!tRow || !u) return false;
  const s = safeJsonObj(tRow.settings_json, {});
  const mgrs = Array.isArray(s.managers) ? s.managers : [];
  if (!mgrs.length) return false;
  const uEmail = String(u.email || '').toLowerCase().trim();
  const uIds = new Set([u.id, u.coachId, u.studentId].filter(Boolean).map(String));
  return mgrs.some(m => {
    const me = String(m?.email || '').toLowerCase().trim();
    const mid = String(m?.memberId || '').trim();
    return (uEmail && me && me === uEmail) || (mid && uIds.has(mid));
  });
};
const VALID_RESULTS = new Set(['', '1-0', '0-1', '1/2-1/2', '1F-0F', '0F-1F', '0F-0F']);
const VALID_BYE_RESULTS = new Set(['bye', 'half-bye', 'zero-bye']);
const uid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const int = (v, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };

const gameMatchesArbiter = (arb, g, playerCatById) => {
  const f = int(arb?.boardFrom, 0);
  const to = int(arb?.boardTo, 0) || f;
  const cat = String(arb?.category || '').trim().toLowerCase();
  const hasRange = f > 0;
  const hasCat = Boolean(cat);
  if (!hasRange && !hasCat) return true;
  const gCat = String(g.category || playerCatById?.get(g.whiteId) || '').trim().toLowerCase();
  const inRange = !hasRange || (g.board >= f && g.board <= to);
  const inCat = !hasCat || gCat === cat;
  return inRange && inCat;
};

async function logTournamentAudit(env, { tournamentId, user, action, oldValue = '', newValue = '' }) {
  try {
    await env.DB.prepare(
      'INSERT INTO tn_audit_logs (id, tournament_id, actor, action, old_value, new_value, created_at) VALUES (?,?,?,?,?,?,?)'
    ).bind(
      uid(),
      String(tournamentId || ''),
      clean(user?.name || user?.email || user?.id || 'admin', 80),
      clean(action, 60),
      clean(typeof oldValue === 'string' ? oldValue : JSON.stringify(oldValue), 500),
      clean(typeof newValue === 'string' ? newValue : JSON.stringify(newValue), 500),
      nowIso()
    ).run();
  } catch { /* Migration may not be applied yet; keep core actions working safely */ }
}

/* ---------- row mappers (database -> what the screens use) ---------- */

const safeJsonArray = (raw, fallback = []) => {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const safeJsonObj = (raw, fallback = {}) => {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const toTournament = r => {
  const s = safeJsonObj(r.settings_json, {});
  return {
    id: r.id, name: r.name, venue: r.venue, city: r.city, federation: r.federation || 'SRI',
    startDate: r.start_date, endDate: r.end_date, roundsTotal: r.rounds_total,
    currentRound: r.current_round, timeControl: r.time_control, arbiter: r.arbiter,
    fideRated: !!r.fide_rated, status: r.status,
    tournamentMode: r.tournament_mode === 'category' ? 'category' : 'open',
    pairingFormat: s.pairingFormat === 'round_robin' ? 'round_robin' : 'swiss',
    tiebreakIncludeBW: Boolean(s.tiebreakIncludeBW),
    c07Virtual: s.c07Virtual !== false,
    tiePolicy: ['start_no', 'playoff', 'shared'].includes(s.tiePolicy) ? s.tiePolicy : 'start_no',
    categoryRanges: Array.isArray(s.categoryRanges) ? s.categoryRanges : [],
    requestedByes: s.requestedByes && typeof s.requestedByes === 'object' ? s.requestedByes : {},
    coverUrl: sanitizePhotoUrl(s.coverUrl),
    startTime: clean(s.startTime, 20),
    createdBy: r.created_by || '',
    createdByName: clean(s.createdByName, 80),
    createdByEmail: clean(s.createdByEmail, 120).toLowerCase(),
    createdAt: r.created_at || '',
    managers: Array.isArray(s.managers) ? s.managers : [],
    categories: safeJsonArray(r.categories_json, []),
    arbiters: safeJsonArray(r.arbiters_json, []),
    awards: safeJsonArray(r.awards_json, []),
    onePrizePerPlayer: r.one_prize_per_player === undefined || r.one_prize_per_player === null ? true : !!r.one_prize_per_player,
    revisedAt: r.revised_at || '',
    revisedNote: r.revised_note || '',
    publishedAt: r.published_at || '',
    hasUnpublishedChanges: !r.published_at || String(r.updated_at || '') > String(r.published_at || ''),
    isPublic: r.is_public === undefined || r.is_public === null ? true : !!r.is_public,
    updatedAt: r.updated_at
  };
};

const sanitizePhotoUrl = (raw) => {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 260000) return s;
  if (/^https?:\/\//i.test(s) && s.length <= 500) return s;
  return '';
};

const toPlayer = (r, isPublic = false) => {
  const p = {
    id: r.id, startNo: r.start_no, name: r.name, club: r.club,
    category: r.category || 'Open',
    gender: normalizeGender(r.gender),
    photoUrl: sanitizePhotoUrl(r.photo_url),
    fideId: r.fide_id || '', fideRating: r.fide_rating || 0, fideTitle: r.fide_title || '',
    isStudent: !!r.student_id, rating: r.rating_before, ratingBefore: r.rating_before,
    ratingAfter: r.rating_after, ratingChange: r.rating_change, withdrawn: !!r.withdrawn
  };
  if (!isPublic) {
    Object.assign(p, {
      studentId: r.student_id, birthDate: r.birth_date,
      phone: r.phone || '', email: r.email || '',
      gamesBefore: r.games_before
    });
  }
  return p;
};

const toGame = r => ({
  id: r.id, round: r.round, board: r.board, category: r.category || '',
  whiteId: r.white_id, blackId: r.black_id || null, result: r.result || ''
});

async function readBody(request) {
  try { return await request.json(); } catch { return {}; }
}

async function loadTournament(env, id, publicOnly = false) {
  const t = await env.DB.prepare('SELECT * FROM tn_tournaments WHERE id = ?').bind(id).first();
  if (!t || (publicOnly && (t.is_public === 0 || t.is_public === false))) return null;
  const players = await env.DB.prepare('SELECT * FROM tn_players WHERE tournament_id = ? ORDER BY start_no').bind(id).all();
  const games = await env.DB.prepare('SELECT * FROM tn_games WHERE tournament_id = ? ORDER BY round, board').bind(id).all();
  const pRows = players.results || [];
  // Pull existing profile pictures from linked NCU Student/Coach records whenever tn_players.photo_url is empty
  const needPhotoSids = [...new Set(pRows.filter(r => r.student_id && !sanitizePhotoUrl(r.photo_url)).map(r => String(r.student_id)))];
  const photoMap = new Map();
  if (needPhotoSids.length > 0) {
    try {
      for (let i = 0; i < needPhotoSids.length; i += 80) {
        const chunk = needPhotoSids.slice(i, i + 80);
        const ph = chunk.map(() => '?').join(',');
        const { results: recs } = await env.DB.prepare(
          `SELECT id, data FROM records WHERE collection IN ('customers', 'coaches') AND deleted = 0 AND id IN (${ph})`
        ).bind(...chunk).all();
        for (const rec of recs || []) {
          try {
            const d = JSON.parse(rec.data);
            const url = sanitizePhotoUrl(d.photoUrl || d.photoURL || d.avatar || '');
            if (url) photoMap.set(String(rec.id), url);
          } catch {}
        }
      }
    } catch {}
  }
  return {
    tournament: toTournament(t),
    players: pRows.map(r => {
      const p = toPlayer(r, publicOnly);
      if (!p.photoUrl && r.student_id && photoMap.has(String(r.student_id))) {
        p.photoUrl = photoMap.get(String(r.student_id));
      }
      return p;
    }),
    games: (games.results || []).map(toGame)
  };
}

const normNameKey = (raw) => String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const normFideKey = (raw) => String(raw || '').replace(/[^\d]/g, '').slice(0, 12);

const ratingKeyForPlayer = (p) => {
  const sid = clean(p?.studentId ?? p?.student_id, 80);
  if (sid) return sid;
  const fid = normFideKey(p?.fideId ?? p?.fide_id);
  if (fid) return `fide:${fid}`;
  const em = clean(p?.email, 120).toLowerCase();
  if (em) return `email:${em}`;
  const nk = normNameKey(p?.name);
  if (nk) return `name:${nk}`;
  return '';
};

async function resolveStudentRating(env, studentId, email = '', fideId = '', name = '') {
  const keys = [];
  const sid = clean(studentId, 80);
  const fid = normFideKey(fideId);
  const em = clean(email, 120).toLowerCase();
  const nk = normNameKey(name);
  if (sid) keys.push(sid);
  if (fid) keys.push(`fide:${fid}`);
  if (em) keys.push(`email:${em}`);
  if (nk) keys.push(`name:${nk}`);

  for (const key of keys) {
    const saved = await env.DB.prepare('SELECT rating, games FROM tn_ratings WHERE student_id = ?').bind(key).first();
    if (saved) return { rating: int(saved.rating, INITIAL_RATING) || INITIAL_RATING, games: int(saved.games, 0), matchedKey: key };
  }
  if (!sid) return { rating: INITIAL_RATING, games: 0, matchedKey: '' };
  const rec = await env.DB
    .prepare("SELECT collection, data FROM records WHERE collection IN ('customers', 'coaches') AND id = ? AND deleted = 0")
    .bind(sid).first();
  let rating = INITIAL_RATING;
  if (rec) {
    try {
      const d = JSON.parse(rec.data);
      rating = int(rec.collection === 'coaches' ? (d.ncuRating ?? d.rating) : d.rating, INITIAL_RATING) || INITIAL_RATING;
    } catch { /* keep 1200 */ }
  }
  return { rating, games: 0, matchedKey: sid };
}

/* ====================================================================== */
/* PUBLIC (no login). Register BEFORE the geo-fence so viewers worldwide   */
/* can follow PUBLISHED tournament results only.                           */
/* ====================================================================== */

export async function handlePublicTournamentRoutes(ctx) {
  const { env, path, method, json, headers } = ctx;
  if (method !== 'GET') return null;
  const cacheHeaders = { ...headers, 'Cache-Control': 'public, max-age=15, stale-while-revalidate=60' };   // edge cache for instant loads & low D1 usage

  if (path === '/api/public/tournaments') {
    const { results } = await env.DB.prepare(
      "SELECT t.*, (SELECT COUNT(*) FROM tn_players p WHERE p.tournament_id = t.id) AS player_count " +
      "FROM tn_tournaments t WHERE COALESCE(t.is_public, 1) != 0 ORDER BY t.start_date DESC, t.created_at DESC LIMIT 80"
    ).all();
    // Swiss-Manager style: ONLY show tournaments that the admin has explicitly published!
    const published = (results || []).filter(r => String(r.published_at || '').trim() !== '');
    return json({
      tournaments: published.map(r => {
        try {
          if (r.published_snapshot_json) {
            const snap = JSON.parse(r.published_snapshot_json);
            if (snap?.tournament) {
              return { ...snap.tournament, publishedAt: r.published_at, playerCount: (snap.players || []).length };
            }
          }
        } catch {}
        return { ...toTournament(r), playerCount: r.player_count };
      })
    }, 200, cacheHeaders);
  }

  if (path === '/api/public/ncu-ratings') {
    const { results } = await env.DB.prepare(
      'SELECT student_id, name, rating, games FROM tn_ratings ORDER BY rating DESC, name LIMIT 300'
    ).all();
    return json({
      ratings: (results || []).map(r => ({
        isExternal: String(r.student_id || '').startsWith('email:'),
        name: r.name,
        rating: r.rating,
        games: r.games
      }))
    }, 200, cacheHeaders);
  }

  const m = path.match(/^\/api\/public\/tournaments\/([\w-]+)$/);
  if (m) {
    const row = await env.DB.prepare('SELECT * FROM tn_tournaments WHERE id = ?').bind(m[1]).first();
    if (!row || row.is_public === 0 || !String(row.published_at || '').trim()) {
      return json({ error: 'Results have not been published yet.' }, 404, headers);
    }
    if (row.published_snapshot_json) {
      try {
        const snap = JSON.parse(row.published_snapshot_json);
        if (snap?.tournament && Array.isArray(snap?.players) && Array.isArray(snap?.games)) {
          return json({
            tournament: { ...snap.tournament, publishedAt: row.published_at, hasUnpublishedChanges: false },
            players: snap.players,
            games: snap.games
          }, 200, cacheHeaders);
        }
      } catch {}
    }
    const data = await loadTournament(env, m[1], true);
    if (!data) return json({ error: 'Tournament not found.' }, 404, headers);
    return json(data, 200, cacheHeaders);
  }
  return null;
}

/* ====================================================================== */
/* AUTHENTICATED (player self-service + admin). Register AFTER requireAuth.*/
/* ====================================================================== */

export async function handleTournamentRoutes(ctx) {
  const { request, env, path, method, json, headers, getAuthUser } = ctx;
  if (!path.startsWith('/api/tournaments')) return null;

  const user = await getAuthUser();
  if (!user) return json({ error: 'Please sign in.' }, 401, headers);

  /* ---- Standalone / Branch Tournament Player Profile (by verified login email!) ---- */
  if (path === '/api/tournaments/my-profile' && method === 'GET') {
    const email = String(user.email || '').trim().toLowerCase();
    if (!email) return json({ email: '', name: user.name || '', isBranchMember: false, photoUrl: '', entries: [] }, 200, headers);

    const { results: myRows } = await env.DB.prepare(
      'SELECT * FROM tn_players WHERE LOWER(TRIM(email)) = ? ORDER BY rowid DESC LIMIT 40'
    ).bind(email).all();

    const entries = [];
    let latestPhoto = '';
    for (const pr of (myRows || [])) {
      if (!latestPhoto && pr.photo_url) latestPhoto = sanitizePhotoUrl(pr.photo_url);
      const data = await loadTournament(env, pr.tournament_id, false);
      if (!data) continue;
      // Never leak other players' email/phone/DOB/studentId in the player's self-profile!
      const safePlayers = data.players.map(p => ({
        id: p.id, startNo: p.startNo, name: p.name, club: p.club, category: p.category,
        gender: normalizeGender(p.gender), photoUrl: p.photoUrl || '',
        fideId: p.fideId, fideRating: p.fideRating, fideTitle: p.fideTitle,
        isStudent: p.isStudent, rating: p.rating, ratingBefore: p.ratingBefore,
        ratingAfter: p.ratingAfter, ratingChange: p.ratingChange,
        gamesBefore: p.id === pr.id ? (pr.games_before || 0) : 0,
        withdrawn: p.withdrawn
      }));
      entries.push({
        playerId: pr.id,
        tournament: data.tournament,
        players: safePlayers,
        games: data.games
      });
    }

    const rKey = (myRows || []).find(r => r.student_id)?.student_id || `email:${email}`;
    const savedRating = await env.DB.prepare('SELECT rating, games FROM tn_ratings WHERE student_id = ?').bind(rKey).first();

    // Also find tournaments where this signed-in email is assigned as an Arbiter
    const { results: allTourRows } = await env.DB.prepare(
      'SELECT * FROM tn_tournaments ORDER BY start_date DESC, created_at DESC LIMIT 80'
    ).all();
    const arbiterAssignments = [];
    for (const tr of (allTourRows || [])) {
      const arbs = safeJsonArray(tr.arbiters_json, []);
      const mine = arbs.filter(a => String(a?.email || '').trim().toLowerCase() === email);
      if (!mine.length) continue;
      const full = await loadTournament(env, tr.id, true);
      if (!full) continue;
      const catById = new Map(full.players.map(p => [p.id, p.category || 'Open']));
      const nameById = new Map(full.players.map(p => [p.id, { name: p.name, startNo: p.startNo, ratingBefore: p.ratingBefore, gender: p.gender }]));
      const assignedGames = full.games
        .filter(g => g.round === full.tournament.currentRound && g.result !== 'bye' && mine.some(a => gameMatchesArbiter(a, g, catById)))
        .map(g => ({
          id: g.id, round: g.round, board: g.board, category: g.category || catById.get(g.whiteId) || 'Open',
          white: nameById.get(g.whiteId) || { name: '—' },
          black: g.blackId ? (nameById.get(g.blackId) || { name: '—' }) : null,
          result: g.result || ''
        }));
      arbiterAssignments.push({
        tournament: { ...full.tournament, arbiters: mine.map(a => ({ name: a.name, title: a.title, role: a.role, category: a.category, boardFrom: a.boardFrom, boardTo: a.boardTo, memberType: a.memberType || '' })) },
        arbiters: mine,
        games: assignedGames
      });
    }

    return json({
      email,
      name: user.name || (myRows?.[0]?.name || ''),
      role: user.role || 'guest',
      isBranchMember: user.role !== 'guest',
      photoUrl: latestPhoto,
      ncuRating: savedRating?.rating || (myRows?.[0]?.rating_after ?? myRows?.[0]?.rating_before ?? INITIAL_RATING),
      ratedGames: savedRating?.games || (myRows?.[0]?.games_before || 0),
      entries,
      arbiterAssignments
    }, 200, headers);
  }

  /* ---- Board-scoped Arbiter Result Entry (by verified email matching arbiters_json!) ---- */
  const arbResMatch = path.match(/^\/api\/tournaments\/([\w-]+)\/arbiter-result$/);
  if (arbResMatch && method === 'POST') {
    const email = String(user.email || '').trim().toLowerCase();
    if (!email) return json({ error: 'No verified email found on your account.' }, 403, headers);
    const tid = arbResMatch[1];
    const tRow = await env.DB.prepare('SELECT * FROM tn_tournaments WHERE id = ?').bind(tid).first();
    if (!tRow) return json({ error: 'Tournament not found.' }, 404, headers);
    if (tRow.status === 'finished') return json({ error: 'This tournament is finished.' }, 409, headers);

    const arbs = safeJsonArray(tRow.arbiters_json, []);
    const myArbs = arbs.filter(a => String(a?.email || '').trim().toLowerCase() === email);
    if (!myArbs.length) return json({ error: 'You are not assigned as an arbiter for this tournament.' }, 403, headers);

    const b = await readBody(request);
    const gameId = clean(b.gameId, 80);
    const result = String(b.result ?? '');
    if (!VALID_RESULTS.has(result)) return json({ error: 'Invalid result.' }, 400, headers);

    const g = await env.DB.prepare('SELECT * FROM tn_games WHERE id = ? AND tournament_id = ?').bind(gameId, tid).first();
    if (!g) return json({ error: 'Game not found.' }, 404, headers);
    if (g.result === 'bye') return json({ error: 'Cannot change a bye result.' }, 409, headers);
    if (g.round !== tRow.current_round) return json({ error: 'Arbiters can only enter results for the current round.' }, 409, headers);

    const wp = await env.DB.prepare('SELECT category FROM tn_players WHERE id = ?').bind(g.white_id).first();
    const catMap = new Map([[g.white_id, wp?.category || 'Open']]);
    if (!myArbs.some(a => gameMatchesArbiter(a, { ...g, whiteId: g.white_id }, catMap))) {
      return json({ error: `Board ${g.board} is outside your assigned arbiter range.` }, 403, headers);
    }

    const ts = nowIso();
    const gShape = { whiteId: g.white_id, blackId: g.black_id };
    const prevAbsent = getForfeitAbsentIds(gShape, g.result);
    const nextAbsent = getForfeitAbsentIds(gShape, result);
    const stmts = [
      env.DB.prepare('UPDATE tn_games SET result = ?, updated_at = ? WHERE id = ?').bind(result, ts, gameId),
      env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(ts, tid)
    ];
    for (const pid of nextAbsent) {
      stmts.push(env.DB.prepare('UPDATE tn_players SET withdrawn = 1 WHERE id = ? AND tournament_id = ?').bind(pid, tid));
    }
    const restoredIds = prevAbsent.filter(pid => !nextAbsent.includes(pid));
    if (restoredIds.length) {
      const { results: otherGames } = await env.DB.prepare("SELECT id, white_id, black_id, result FROM tn_games WHERE tournament_id = ? AND id != ? AND result IN ('1F-0F','0F-1F','0F-0F')").bind(tid, gameId).all();
      for (const pid of restoredIds) {
        const stillAbsent = (otherGames || []).some(og => getForfeitAbsentIds({ whiteId: og.white_id, blackId: og.black_id }, og.result).includes(pid));
        if (!stillAbsent) stmts.push(env.DB.prepare('UPDATE tn_players SET withdrawn = 0 WHERE id = ? AND tournament_id = ?').bind(pid, tid));
      }
    }
    await env.DB.batch(stmts);
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'ARBITER_SET_RESULT', oldValue: `R${g.round} B${g.board}: ${g.result || 'pending'}`, newValue: `R${g.round} B${g.board}: ${result || 'pending'}${nextAbsent.length ? ` (auto-absent: ${nextAbsent.length})` : ''}` });
    return json({ ok: true, gameId, result, autoAbsentIds: nextAbsent }, 200, headers);
  }

  if (path === '/api/tournaments/my-profile/photo' && method === 'POST') {
    const email = String(user.email || '').trim().toLowerCase();
    if (!email) return json({ error: 'No verified email found on your account.' }, 400, headers);
    const b = await readBody(request);
    const rawPhoto = String(b.photoUrl ?? '').trim();
    if (rawPhoto && !sanitizePhotoUrl(rawPhoto)) {
      return json({ error: 'Please upload a valid JPEG, PNG or WebP photo under 200 KB.' }, 400, headers);
    }
    const cleanPhoto = sanitizePhotoUrl(rawPhoto);
    const res = await env.DB.prepare(
      'UPDATE tn_players SET photo_url = ? WHERE LOWER(TRIM(email)) = ?'
    ).bind(cleanPhoto, email).run();
    if (!(res.meta?.changes > 0)) {
      return json({ error: 'No tournament player record matches your email yet. Ask the NCU admin to add your email to the tournament.' }, 404, headers);
    }
    await logTournamentAudit(env, { tournamentId: 'profile', user, action: 'PLAYER_PHOTO_UPDATE', oldValue: email, newValue: cleanPhoto ? 'photo_updated' : 'photo_removed' });
    return json({ ok: true, photoUrl: cleanPhoto, updatedRows: res.meta?.changes || 0 }, 200, headers);
  }

  const isWriteRole = WRITE_ROLES.has(user.role);
  const isSuperAdm = isTournamentSuperAdmin(user);
  const isListGet = path === '/api/tournaments' && method === 'GET';
  const isTournamentItemRoute = /^\/api\/tournaments\/[\w-]+/.test(path) && !path.startsWith('/api/tournaments/cloud-backups') && !path.startsWith('/api/tournaments/archive') && !path.startsWith('/api/tournaments/restore');
  if (!isWriteRole && !isListGet && !isTournamentItemRoute && !(path === '/api/tournaments' && method === 'POST')) {
    return json({ error: 'Only admins, branch admins, and assigned tournament managers can manage tournaments.' }, 403, headers);
  }

  /* ---- Cloud Backups (auto-saved on Delete) ---- */
  if (path === '/api/tournaments/cloud-backups' && method === 'GET') {
    const { results } = await env.DB.prepare(
      "SELECT bt.*, " +
      "(SELECT COUNT(*) FROM backup_tn_players bp WHERE bp.snapshot_id = bt.snapshot_id AND bp.tournament_id = bt.id) AS player_count, " +
      "(SELECT COUNT(*) FROM backup_tn_games bg WHERE bg.snapshot_id = bt.snapshot_id AND bg.tournament_id = bt.id) AS game_count " +
      "FROM backup_tn_tournaments bt ORDER BY bt.updated_at DESC LIMIT 60"
    ).all();
    return json({
      backups: (results || []).map(r => ({
        snapshotId: r.snapshot_id,
        id: r.id,
        name: r.name,
        city: r.city || '',
        startDate: r.start_date || '',
        endDate: r.end_date || '',
        roundsTotal: r.rounds_total,
        currentRound: r.current_round,
        status: r.status,
        playerCount: r.player_count || 0,
        gameCount: r.game_count || 0,
        backedUpAt: r.updated_at
      }))
    }, 200, headers);
  }

  const cbMatch = path.match(/^\/api\/tournaments\/cloud-backups\/([\w-]+)\/(download|restore)$/);
  if (cbMatch) {
    const snapId = cbMatch[1];
    const cbAction = cbMatch[2];
    const bt = await env.DB.prepare('SELECT * FROM backup_tn_tournaments WHERE snapshot_id = ?').bind(snapId).first();
    if (!bt) return json({ error: 'Cloud backup not found.' }, 404, headers);
    const bp = await env.DB.prepare('SELECT * FROM backup_tn_players WHERE snapshot_id = ? AND tournament_id = ? ORDER BY start_no').bind(snapId, bt.id).all();
    const bg = await env.DB.prepare('SELECT * FROM backup_tn_games WHERE snapshot_id = ? AND tournament_id = ? ORDER BY round, board').bind(snapId, bt.id).all();
    const fullSnap = {
      backupVersion: 2,
      snapshotId: snapId,
      exportedAt: bt.updated_at,
      tournament: toTournament(bt),
      players: (bp.results || []).map(r => toPlayer(r, false)),
      games: (bg.results || []).map(toGame)
    };
    if (cbAction === 'download' && method === 'GET') {
      return json(fullSnap, 200, headers);
    }
    if (cbAction === 'restore' && method === 'POST') {
      const tidNew = uid();
      const ts = nowIso();
      const pIdMap = new Map();
      const stmts = [env.DB.prepare(
        'INSERT INTO tn_tournaments (id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, one_prize_per_player, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).bind(
        tidNew, bt.name, bt.venue || '', bt.city || '', bt.federation || 'SRI',
        bt.start_date || '', bt.end_date || '', bt.rounds_total || 5, bt.current_round || 0,
        bt.time_control || '', bt.arbiter || '', bt.fide_rated ? 1 : 0, bt.status || 'draft',
        bt.tournament_mode || 'open', bt.categories_json || '[]', bt.arbiters_json || '[]',
        bt.awards_json || '[]', bt.is_public === 0 ? 0 : 1, bt.one_prize_per_player === 0 ? 0 : 1,
        String(user.id || ''), ts, ts
      )];
      for (const p of (bp.results || [])) {
        const newPid = uid();
        pIdMap.set(String(p.id), newPid);
        stmts.push(env.DB.prepare(
          'INSERT INTO tn_players (id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, photo_url, rating_before, games_before, rating_after, rating_change, withdrawn) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        ).bind(newPid, tidNew, p.start_no, p.name, p.student_id || '', p.club || '', p.gender || '', p.birth_date || '', p.category || 'Open', p.phone || '', p.email || '', p.fide_id || '', p.fide_rating || 0, p.fide_title || '', p.photo_url || '', p.rating_before || INITIAL_RATING, p.games_before || 0, p.rating_after ?? null, p.rating_change ?? null, p.withdrawn ? 1 : 0));
      }
      for (const g of (bg.results || [])) {
        const wId = pIdMap.get(String(g.white_id || ''));
        if (!wId) continue;
        const bId = g.black_id ? (pIdMap.get(String(g.black_id)) || '') : '';
        stmts.push(env.DB.prepare(
          'INSERT INTO tn_games (id, tournament_id, round, board, category, white_id, black_id, result, updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
        ).bind(uid(), tidNew, g.round, g.board, g.category || '', wId, bId, g.result || '', ts));
      }
      for (let i = 0; i < stmts.length; i += 100) {
        await env.DB.batch(stmts.slice(i, i + 100));
      }
      await logTournamentAudit(env, { tournamentId: tidNew, user, action: 'RESTORE_CLOUD_BACKUP', oldValue: snapId, newValue: `${bt.name} (${(bp.results || []).length} players, ${(bg.results || []).length} games)` });
      return json({ ok: true, restored: await loadTournament(env, tidNew) }, 200, headers);
    }
  }

  /* ---- list / create ---- */
  if (path === '/api/tournaments') {
    if (method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT t.*, (SELECT COUNT(*) FROM tn_players p WHERE p.tournament_id = t.id) AS player_count ' +
        'FROM tn_tournaments t ORDER BY t.created_at DESC LIMIT 100'
      ).all();
      const rows = isWriteRole ? (results || []) : (results || []).filter(r => isUserTournamentManager(r, user));
      // Best-effort creator name lookup from users table when createdByName wasn't stored yet
      const missingCreatorIds = [...new Set(rows.filter(r => r.created_by && !safeJsonObj(r.settings_json, {}).createdByName).map(r => String(r.created_by)))];
      const creatorMap = new Map();
      if (missingCreatorIds.length > 0) {
        try {
          for (let i = 0; i < missingCreatorIds.length; i += 60) {
            const chunk = missingCreatorIds.slice(i, i + 60);
            const ph = chunk.map(() => '?').join(',');
            const { results: uRows } = await env.DB.prepare(`SELECT id, name, email FROM users WHERE id IN (${ph})`).bind(...chunk).all();
            for (const ur of uRows || []) creatorMap.set(String(ur.id), { name: ur.name || '', email: ur.email || '' });
          }
        } catch {}
      }
      return json({
        canCreate: isWriteRole,
        isSuperAdmin: isSuperAdm,
        tournaments: rows.map(r => {
          const mapped = toTournament(r);
          if (!mapped.createdByName && r.created_by && creatorMap.has(String(r.created_by))) {
            const c = creatorMap.get(String(r.created_by));
            mapped.createdByName = c.name || c.email || '';
            mapped.createdByEmail = c.email || '';
          }
          return {
            ...mapped,
            playerCount: r.player_count,
            canDelete: isSuperAdm,
            canManage: true
          };
        })
      }, 200, headers);
    }
    if (method === 'POST') {
      const b = await readBody(request);
      const name = clean(b.name, 120);
      if (!name) return json({ error: 'Please enter a tournament name.' }, 400, headers);
      const rounds = Math.min(15, Math.max(1, int(b.roundsTotal, 5)));
      const id = b.id ? clean(b.id, 60) : uid();
      const existing = b.id ? await env.DB.prepare('SELECT * FROM tn_tournaments WHERE id = ?').bind(id).first() : null;
      if (!existing && !isWriteRole) {
        return json({ error: 'Only admins and branch admins can create new tournaments.' }, 403, headers);
      }
      if (existing && !isWriteRole && !isUserTournamentManager(existing, user)) {
        return json({ error: 'You are not assigned as a manager for this tournament.' }, 403, headers);
      }
      const ts = nowIso();
      const tMode = b.tournamentMode !== undefined ? (b.tournamentMode === 'category' ? 'category' : 'open') : (existing?.tournament_mode || 'open');
      const catsJson = JSON.stringify(
        Array.isArray(b.categories)
          ? b.categories.map(c => clean(c, 32)).filter(Boolean).slice(0, 24)
          : safeJsonArray(existing?.categories_json, [])
      );
      const arbsJson = JSON.stringify(
        Array.isArray(b.arbiters)
          ? b.arbiters.slice(0, 60).map(a => ({
              name: clean(a?.name, 80),
              phone: clean(a?.phone, 32),
              email: clean(a?.email, 120).toLowerCase(),
              memberId: clean(a?.memberId, 80),
              memberType: clean(a?.memberType, 32),
              photoUrl: sanitizePhotoUrl(a?.photoUrl),
              title: clean(a?.title, 20),
              role: clean(a?.role, 48),
              group: clean(a?.group, 32),
              category: clean(a?.category, 32),
              boardFrom: int(a?.boardFrom, 0) || '',
              boardTo: int(a?.boardTo, 0) || ''
            })).filter(a => a.name)
          : safeJsonArray(existing?.arbiters_json, [])
      );
      const awardsJson = JSON.stringify(
        Array.isArray(b.awards)
          ? b.awards.slice(0, 60).map((a, idx) => ({
              id: clean(a?.id, 40) || uid(),
              place: Math.max(1, int(a?.place, 1)),
              priority: Math.max(1, int(a?.priority, idx + 1)),
              label: clean(a?.label, 60) || 'Winner',
              color: clean(a?.color, 20) || 'gold',
              scope: a?.scope === 'overall' || a?.scope === 'category' ? a.scope : 'auto',
              category: clean(a?.category, 32),
              gender: normalizeGender(a?.gender) || 'ALL',
              awardType: ['trophy', 'medal', 'cash', 'certificate'].includes(String(a?.awardType || '').toLowerCase()) ? String(a.awardType).toLowerCase() : 'trophy',
              manualPlayerId: clean(a?.manualPlayerId, 80),
              allowWithdrawnOverride: Boolean(a?.allowWithdrawnOverride) && Boolean(clean(a?.overrideReason, 200)),
              overrideReason: clean(a?.overrideReason, 200)
            }))
          : safeJsonArray(existing?.awards_json, [])
      );
      const isPub = b.isPublic === undefined ? (existing ? (existing.is_public === 0 ? 0 : 1) : 1) : (b.isPublic ? 1 : 0);
      const onePrize = b.onePrizePerPlayer === undefined
        ? (existing && existing.one_prize_per_player !== undefined ? (existing.one_prize_per_player ? 1 : 0) : 1)
        : (b.onePrizePerPlayer ? 1 : 0);

      if (existing) {
        const prevSettings = safeJsonObj(existing.settings_json, {});
        const normRanges = Array.isArray(b.categoryRanges) ? normalizeCategoryRanges(b.categoryRanges.slice(0, 24)) : null;
        const nextSettings = {
          ...prevSettings,
          ...(b.pairingFormat !== undefined ? { pairingFormat: b.pairingFormat === 'round_robin' ? 'round_robin' : 'swiss' } : {}),
          ...(b.tiebreakIncludeBW !== undefined ? { tiebreakIncludeBW: Boolean(b.tiebreakIncludeBW) } : {}),
          ...(b.c07Virtual !== undefined ? { c07Virtual: Boolean(b.c07Virtual) } : {}),
          ...(b.tiePolicy !== undefined ? { tiePolicy: ['start_no', 'playoff', 'shared'].includes(b.tiePolicy) ? b.tiePolicy : 'start_no' } : {}),
          ...(normRanges ? { categoryRanges: normRanges } : {}),
          ...(b.requestedByes && typeof b.requestedByes === 'object' ? { requestedByes: b.requestedByes } : {}),
          ...(b.coverUrl !== undefined ? { coverUrl: sanitizePhotoUrl(b.coverUrl) } : {}),
          ...(b.startTime !== undefined ? { startTime: clean(b.startTime, 20) } : {}),
          ...(isWriteRole && b.managers !== undefined ? { managers: sanitizeManagersList(b.managers) } : {})
        };
        await env.DB.prepare(
          'UPDATE tn_tournaments SET name=?, venue=?, city=?, federation=?, start_date=?, end_date=?, rounds_total=?, time_control=?, arbiter=?, fide_rated=?, tournament_mode=?, categories_json=?, arbiters_json=?, awards_json=?, is_public=?, updated_at=? WHERE id=?'
        ).bind(
          b.name !== undefined ? name : existing.name,
          b.venue !== undefined ? clean(b.venue) : existing.venue,
          b.city !== undefined ? clean(b.city) : existing.city,
          b.federation !== undefined ? (clean(b.federation, 3).toUpperCase() || 'SRI') : existing.federation,
          b.startDate !== undefined ? clean(b.startDate, 10) : existing.start_date,
          b.endDate !== undefined ? clean(b.endDate, 10) : existing.end_date,
          b.roundsTotal !== undefined ? rounds : existing.rounds_total,
          b.timeControl !== undefined ? clean(b.timeControl, 60) : existing.time_control,
          b.arbiter !== undefined ? clean(b.arbiter, 100) : existing.arbiter,
          b.fideRated !== undefined ? (b.fideRated ? 1 : 0) : existing.fide_rated,
          tMode, catsJson, arbsJson, awardsJson, isPub, ts, id
        ).run();
        if (b.onePrizePerPlayer !== undefined) {
          try { await env.DB.prepare('UPDATE tn_tournaments SET one_prize_per_player=? WHERE id=?').bind(onePrize, id).run(); } catch {}
        }
        try { await env.DB.prepare('UPDATE tn_tournaments SET settings_json=? WHERE id=?').bind(JSON.stringify(nextSettings), id).run(); } catch {}

        // Re-categorize existing players with DOB whenever age category ranges are updated (works anytime, even after tournament starts/finishes)
        if (normRanges && normRanges.length > 0 && b.syncPlayerCategories !== false) {
          try {
            const { results: pRows } = await env.DB.prepare('SELECT id, birth_date, category FROM tn_players WHERE tournament_id = ?').bind(id).all();
            const updates = [];
            for (const pr of (pRows || [])) {
              if (!pr.birth_date) continue;
              const derived = deriveCategoryFromRanges(pr.birth_date, normRanges) || 'Open';
              if (derived && derived !== pr.category) {
                updates.push(env.DB.prepare('UPDATE tn_players SET category = ? WHERE id = ? AND tournament_id = ?').bind(derived, pr.id, id));
              }
            }
            if (updates.length > 0) await env.DB.batch(updates);
          } catch {}
        }

        await logTournamentAudit(env, { tournamentId: id, user, action: 'UPDATE_TOURNAMENT', oldValue: existing.name, newValue: b.awards ? `awards:${Array.isArray(b.awards) ? b.awards.length : 0}` : (normRanges ? `categories:${normRanges.map(r => r.name).join(',')}` : name) });
        if (Array.isArray(b.awards)) {
          const overrides = b.awards.filter(a => a?.allowWithdrawnOverride && clean(a?.overrideReason, 200));
          for (const ov of overrides) {
            await logTournamentAudit(env, {
              tournamentId: id,
              user,
              action: 'WITHDRAWN_PRIZE_OVERRIDE',
              oldValue: `${clean(ov.label, 60)} (${clean(ov.category, 32) || 'Overall'})`,
              newValue: `Reason: ${clean(ov.overrideReason, 200)}`
            });
          }
        }
      } else {
        const initRanges = Array.isArray(b.categoryRanges) ? normalizeCategoryRanges(b.categoryRanges.slice(0, 24)) : [];
        const initSettings = {
          pairingFormat: b.pairingFormat === 'round_robin' ? 'round_robin' : 'swiss',
          tiebreakIncludeBW: Boolean(b.tiebreakIncludeBW),
          c07Virtual: b.c07Virtual !== false,
          tiePolicy: ['start_no', 'playoff', 'shared'].includes(b.tiePolicy) ? b.tiePolicy : 'start_no',
          categoryRanges: initRanges,
          requestedByes: b.requestedByes && typeof b.requestedByes === 'object' ? b.requestedByes : {},
          coverUrl: sanitizePhotoUrl(b.coverUrl),
          startTime: clean(b.startTime, 20),
          createdByName: clean(user.name || user.email || '', 80),
          createdByEmail: clean(user.email || '', 120).toLowerCase(),
          managers: sanitizeManagersList(b.managers)
        };
        await env.DB.prepare(
          "INSERT INTO tn_tournaments (id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,0,?,?,?, 'draft', ?,?,?,?,?, ?, ?, ?)"
        ).bind(
          id, name, clean(b.venue), clean(b.city), clean(b.federation, 3) || 'SRI',
          clean(b.startDate, 10), clean(b.endDate, 10), rounds, clean(b.timeControl, 60),
          clean(b.arbiter, 100), b.fideRated ? 1 : 0, tMode, catsJson, arbsJson, awardsJson, isPub,
          String(user.id || ''), ts, ts
        ).run();
        if (b.onePrizePerPlayer !== undefined) {
          try { await env.DB.prepare('UPDATE tn_tournaments SET one_prize_per_player=? WHERE id=?').bind(onePrize, id).run(); } catch {}
        }
        try { await env.DB.prepare('UPDATE tn_tournaments SET settings_json=? WHERE id=?').bind(JSON.stringify(initSettings), id).run(); } catch {}
      }
      return json(await loadTournament(env, id), 200, headers);
    }
    return null;
  }

  /* ---- ratings list & manual admin rating adjustment ---- */
  if (path === '/api/tournaments/ratings' && method === 'GET') {
    const [{ results: ratingRows }, { results: stuRows }, { results: coachRows }, { results: userRows }] = await Promise.all([
      env.DB.prepare('SELECT student_id, name, rating, games, updated_at FROM tn_ratings').all(),
      env.DB.prepare("SELECT id, data, updated_at FROM records WHERE collection = 'customers' AND deleted = 0").all(),
      env.DB.prepare("SELECT id, data, updated_at FROM records WHERE collection = 'coaches' AND deleted = 0").all(),
      env.DB.prepare('SELECT id, email, name, role, updated_at FROM users WHERE active = 1').all()
    ]);
    const byId = new Map();
    const seenEmails = new Set();
    for (const r of ratingRows || []) {
      byId.set(String(r.student_id), {
        studentId: String(r.student_id),
        name: r.name,
        memberType: 'Rated Player',
        studentNo: '',
        branchName: '',
        rating: int(r.rating, INITIAL_RATING),
        games: int(r.games, 0),
        updatedAt: r.updated_at || ''
      });
    }
    for (const row of stuRows || []) {
      try {
        const d = JSON.parse(row.data);
        if (!d || d.deleted) continue;
        const sid = String(d.id || row.id);
        const em = String(d.email || '').toLowerCase().trim();
        if (em) seenEmails.add(em);
        const existing = byId.get(sid);
        if (existing) {
          existing.memberType = 'Student';
          existing.studentNo = String(d.studentNo || '');
          existing.branchName = String(d.branchName || '');
          existing.name = String(d.name || existing.name || 'Student');
        } else {
          byId.set(sid, {
            studentId: sid,
            name: String(d.name || 'Student'),
            memberType: 'Student',
            studentNo: String(d.studentNo || ''),
            branchName: String(d.branchName || ''),
            rating: int(d.rating, INITIAL_RATING) || INITIAL_RATING,
            games: 0,
            updatedAt: row.updated_at || ''
          });
        }
      } catch (_) {}
    }
    for (const row of coachRows || []) {
      try {
        const d = JSON.parse(row.data);
        if (!d || d.deleted) continue;
        const cid = String(d.id || row.id);
        const em = String(d.email || '').toLowerCase().trim();
        if (em) seenEmails.add(em);
        if (Array.isArray(d.accessEmails)) d.accessEmails.forEach(ae => { const s = String(ae || '').toLowerCase().trim(); if (s) seenEmails.add(s); });
        const roleTag = /ceo/i.test(String(d.post || d.roleTitle || '')) ? 'CEO / Coach' : 'Coach';
        const existing = byId.get(cid);
        if (existing) {
          existing.memberType = roleTag;
          existing.studentNo = String(d.post || d.fideTitle || 'Coach');
          existing.branchName = String(d.branchName || 'NCU');
          existing.name = String(d.name || existing.name || 'Coach');
        } else {
          byId.set(cid, {
            studentId: cid,
            name: String(d.name || 'Coach'),
            memberType: roleTag,
            studentNo: String(d.post || d.fideTitle || 'Coach'),
            branchName: String(d.branchName || 'NCU'),
            rating: int(d.ncuRating ?? d.rating, INITIAL_RATING) || INITIAL_RATING,
            games: 0,
            updatedAt: row.updated_at || ''
          });
        }
      } catch (_) {}
    }
    for (const u of userRows || []) {
      const uidStr = String(u.id || '');
      const em = String(u.email || '').toLowerCase().trim();
      const roleStr = String(u.role || '').toLowerCase().trim();
      if (roleStr === 'guest' || roleStr === 'viewer') continue;
      if (byId.has(uidStr) || (em && seenEmails.has(em))) continue;
      if (em) seenEmails.add(em);
      const label = roleStr === 'admin' ? 'CEO / Admin' : (roleStr === 'coach' ? 'Coach' : roleStr === 'student' ? 'Student' : roleStr.toUpperCase());
      byId.set(uidStr, {
        studentId: uidStr,
        name: String(u.name || u.email || 'Member'),
        memberType: label,
        studentNo: label,
        branchName: 'Nintavur Chess Union HQ',
        rating: INITIAL_RATING,
        games: 0,
        updatedAt: u.updated_at || ''
      });
    }
    const list = [...byId.values()].sort((a, b) => (b.rating - a.rating) || a.name.localeCompare(b.name));
    return json({ ratings: list }, 200, headers);
  }

  if (path === '/api/tournaments/ratings/adjust' && method === 'POST') {
    if (user.role !== 'admin') {
      return json({ error: 'Only an admin can manually adjust player ratings.' }, 403, headers);
    }
    const b = await readBody(request);
    const studentId = clean(b.studentId, 80);
    const tournamentId = clean(b.tournamentId, 80);
    const playerId = clean(b.playerId, 80);
    if (!studentId && !(tournamentId && playerId)) {
      return json({ error: 'Select a player to adjust.' }, 400, headers);
    }

    const ts = nowIso();
    let curRating = INITIAL_RATING;
    let curGames = 0;
    let resolvedName = clean(b.name, 120) || 'Player';
    let memberRec = null;
    let memberData = null;

    if (studentId) {
      const [saved, recRow, userRow] = await Promise.all([
        env.DB.prepare('SELECT student_id, name, rating, games FROM tn_ratings WHERE student_id = ?').bind(studentId).first(),
        env.DB.prepare("SELECT collection, data FROM records WHERE collection IN ('customers', 'coaches') AND id = ? AND deleted = 0").bind(studentId).first(),
        env.DB.prepare('SELECT id, name FROM users WHERE id = ?').bind(studentId).first()
      ]);
      if (recRow) {
        memberRec = recRow;
        try {
          memberData = JSON.parse(recRow.data);
          if (memberData?.name) resolvedName = clean(memberData.name, 120);
        } catch (_) {}
      } else if (userRow?.name) {
        resolvedName = clean(userRow.name, 120);
      }
      if (saved) {
        curRating = int(saved.rating, INITIAL_RATING);
        curGames = int(saved.games, 0);
        if (saved.name && !memberData?.name) resolvedName = clean(saved.name, 120);
      } else if (memberData) {
        curRating = int(memberRec.collection === 'coaches' ? (memberData.ncuRating ?? memberData.rating) : memberData.rating, INITIAL_RATING) || INITIAL_RATING;
      }
    }

    let tnPlayer = null;
    let tnTour = null;
    if (tournamentId && playerId) {
      tnTour = await env.DB.prepare('SELECT id, current_round, status FROM tn_tournaments WHERE id = ?').bind(tournamentId).first();
      tnPlayer = await env.DB.prepare('SELECT * FROM tn_players WHERE id = ? AND tournament_id = ?').bind(playerId, tournamentId).first();
      if (tnPlayer) {
        resolvedName = clean(tnPlayer.name, 120) || resolvedName;
        if (!studentId) curRating = int(tnPlayer.rating_after ?? tnPlayer.rating_before, INITIAL_RATING);
      }
    }

    const hasExplicit = b.newRating !== undefined && b.newRating !== null && String(b.newRating).trim() !== '';
    const targetRaw = hasExplicit ? int(b.newRating, curRating) : (curRating + int(b.delta, 0));
    const nextRating = Math.min(3500, Math.max(100, targetRaw));
    const deltaApplied = nextRating - curRating;

    const stmts = [];
    if (studentId) {
      stmts.push(env.DB.prepare(
        'INSERT INTO tn_ratings (student_id, name, rating, games, updated_at) VALUES (?,?,?,?,?) ' +
        'ON CONFLICT(student_id) DO UPDATE SET name=excluded.name, rating=excluded.rating, updated_at=excluded.updated_at'
      ).bind(studentId, resolvedName, nextRating, curGames, ts));
      if (memberRec && memberData) {
        // Update ONLY rating / ncuRating — leave every other profile detail untouched
        const nextRec = memberRec.collection === 'coaches'
          ? { ...memberData, ncuRating: nextRating, updatedAt: ts }
          : { ...memberData, rating: nextRating, updatedAt: ts };
        stmts.push(env.DB.prepare('UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?')
          .bind(JSON.stringify(nextRec), ts, memberRec.collection, studentId));
      }
    }
    if (tnPlayer && tnTour) {
      if (tnTour.current_round === 0) {
        stmts.push(env.DB.prepare('UPDATE tn_players SET rating_before = ? WHERE id = ? AND tournament_id = ?').bind(nextRating, playerId, tournamentId));
      } else {
        stmts.push(env.DB.prepare('UPDATE tn_players SET rating_after = ?, rating_change = ? WHERE id = ? AND tournament_id = ?')
          .bind(nextRating, nextRating - int(tnPlayer.rating_before, INITIAL_RATING), playerId, tournamentId));
      }
    }
    if (stmts.length > 0) await env.DB.batch(stmts);

    return json({
      ok: true,
      studentId,
      playerId,
      name: resolvedName,
      previousRating: curRating,
      rating: nextRating,
      delta: deltaApplied,
      games: curGames,
      updatedAt: ts
    }, 200, headers);
  }

  /* ---- full archive backup of ALL tournaments ---- */
  if (path === '/api/tournaments/archive-export' && method === 'GET') {
    const { results: tRows } = await env.DB.prepare('SELECT * FROM tn_tournaments ORDER BY created_at DESC LIMIT 200').all();
    const archive = [];
    for (const tr of tRows || []) {
      const full = await loadTournament(env, tr.id, false);
      if (full) archive.push(full);
    }
    return json({
      archiveVersion: 1,
      exportedAt: nowIso(),
      exportedBy: user.name || user.email || 'Admin',
      count: archive.length,
      tournaments: archive
    }, 200, headers);
  }

  /* ---- restore a tournament backup JSON (as new copy OR overwrite targetId) ---- */
  if (path === '/api/tournaments/restore' && method === 'POST') {
    const b = await readBody(request);
    const bt = b.tournament;
    const bPlayers = Array.isArray(b.players) ? b.players.slice(0, 400) : [];
    const bGames = Array.isArray(b.games) ? b.games.slice(0, 4000) : [];
    if (!bt || !bt.name) {
      return json({ error: 'Invalid backup file: missing tournament details.' }, 400, headers);
    }
    const mode = b.mode === 'overwrite' && b.targetId ? 'overwrite' : 'new';
    const ts = nowIso();
    const tidNew = mode === 'overwrite' ? clean(b.targetId, 60) : uid();
    const pIdMap = new Map();
    const resolveRatings = Boolean(b.resolveRatings);
    const playersToInsert = [];
    for (let idx = 0; idx < bPlayers.length; idx++) {
      const p = bPlayers[idx];
      const oldId = String(p.id || `old-${idx}`);
      const nextPid = mode === 'overwrite' ? oldId : uid();
      pIdMap.set(oldId, nextPid);
      const cleanName = clean(p.name, 80) || 'Player';
      const sid = clean(p.studentId, 80);
      const fid = normFideKey(p.fideId);
      const em = clean(p.email, 120);
      let rBefore = int(p.ratingBefore ?? p.rating, INITIAL_RATING) || INITIAL_RATING;
      let gBefore = int(p.gamesBefore, 0);
      if (resolveRatings) {
        const res = await resolveStudentRating(env, sid, em, fid, cleanName);
        rBefore = res.rating;
        gBefore = res.games;
      }
      playersToInsert.push({
        id: nextPid,
        startNo: int(p.startNo, idx + 1) || idx + 1,
        name: cleanName,
        studentId: sid,
        club: clean(p.club, 80),
        gender: clean(p.gender, 10),
        birthDate: clean(p.birthDate, 10),
        category: clean(p.category, 32) || 'Open',
        phone: clean(p.phone, 40),
        email: em,
        fideId: fid,
        fideRating: Math.max(0, int(p.fideRating, 0)),
        fideTitle: clean(p.fideTitle, 3),
        ratingBefore: rBefore,
        gamesBefore: gBefore,
        ratingAfter: p.ratingAfter === null || p.ratingAfter === undefined ? null : int(p.ratingAfter, INITIAL_RATING),
        ratingChange: p.ratingChange === null || p.ratingChange === undefined ? null : int(p.ratingChange, 0),
        withdrawn: p.withdrawn ? 1 : 0
      });
    }

    const mappedGames = [];
    for (const g of bGames) {
      const wId = pIdMap.get(String(g.whiteId || ''));
      if (!wId) continue;
      const bId = g.blackId ? (pIdMap.get(String(g.blackId)) || '') : '';
      mappedGames.push({
        id: mode === 'overwrite' ? (clean(g.id, 60) || uid()) : uid(),
        round: Math.max(1, int(g.round, 1)),
        board: Math.max(1, int(g.board, 1)),
        category: clean(g.category, 32),
        whiteId: wId,
        blackId: bId,
        result: clean(g.result, 12)
      });
    }

    const tStatus = ['draft', 'live', 'finished'].includes(bt.status) ? bt.status : 'draft';
    const shouldCalcRatings = Boolean(b.calculateRatings) && tStatus === 'finished' && mappedGames.length > 0;
    const ratingUpdates = [];
    const postStmts = [];
    if (shouldCalcRatings) {
      const changes = computeRatingChanges(
        playersToInsert.map(p => ({ id: p.id, ratingBefore: p.ratingBefore, gamesBefore: p.gamesBefore })),
        mappedGames
      );
      for (const c of changes) {
        const p = playersToInsert.find(x => x.id === c.id);
        if (!p) continue;
        p.ratingAfter = c.after;
        p.ratingChange = c.change;
        const ratingKey = ratingKeyForPlayer(p);
        if (ratingKey) {
          postStmts.push(env.DB.prepare(
            'INSERT INTO tn_ratings (student_id, name, rating, games, updated_at) VALUES (?,?,?,?,?) ' +
            'ON CONFLICT(student_id) DO UPDATE SET name=excluded.name, rating=excluded.rating, games=tn_ratings.games + ?, updated_at=excluded.updated_at'
          ).bind(ratingKey, p.name, c.after, p.gamesBefore + c.gamesAdded, ts, c.gamesAdded));
        }
        if (p.studentId) {
          ratingUpdates.push({ studentId: p.studentId, name: p.name, rating: c.after, previousRating: c.before, delta: c.change, games: p.gamesBefore + c.gamesAdded, updatedAt: ts });
          const memberRec = await env.DB.prepare("SELECT collection, data FROM records WHERE collection IN ('customers', 'coaches') AND id = ? AND deleted = 0").bind(p.studentId).first();
          if (memberRec) {
            try {
              const md = JSON.parse(memberRec.data);
              const updatedMember = memberRec.collection === 'coaches'
                ? { ...md, ncuRating: c.after, updatedAt: ts }
                : { ...md, rating: c.after, updatedAt: ts };
              postStmts.push(env.DB.prepare('UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?')
                .bind(JSON.stringify(updatedMember), ts, memberRec.collection, p.studentId));
            } catch (_) {}
          }
        }
      }
    }

    const stmts = [];
    if (mode === 'overwrite') {
      stmts.push(env.DB.prepare('DELETE FROM tn_games WHERE tournament_id = ?').bind(tidNew));
      stmts.push(env.DB.prepare('DELETE FROM tn_players WHERE tournament_id = ?').bind(tidNew));
      stmts.push(env.DB.prepare('DELETE FROM tn_tournaments WHERE id = ?').bind(tidNew));
    }
    stmts.push(env.DB.prepare(
      'INSERT INTO tn_tournaments (id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
    ).bind(
      tidNew,
      mode === 'new' && b.appendCopyLabel !== false ? `${clean(bt.name, 100)} (Restored)` : clean(bt.name, 120),
      clean(bt.venue), clean(bt.city), clean(bt.federation, 3) || 'SRI',
      clean(bt.startDate, 10), clean(bt.endDate, 10),
      Math.min(15, Math.max(1, int(bt.roundsTotal, 5))),
      Math.max(0, int(bt.currentRound, 0)),
      clean(bt.timeControl, 60), clean(bt.arbiter, 100), bt.fideRated ? 1 : 0,
      tStatus,
      bt.tournamentMode === 'category' ? 'category' : 'open',
      JSON.stringify(Array.isArray(bt.categories) ? bt.categories : []),
      JSON.stringify(Array.isArray(bt.arbiters) ? bt.arbiters : []),
      JSON.stringify(Array.isArray(bt.awards) ? bt.awards : []),
      bt.isPublic === false ? 0 : 1,
      String(user.id || ''), ts, ts
    ));
    for (const p of playersToInsert) {
      stmts.push(env.DB.prepare(
        'INSERT INTO tn_players (id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, rating_before, games_before, rating_after, rating_change, withdrawn) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).bind(p.id, tidNew, p.startNo, p.name, p.studentId, p.club, p.gender, p.birthDate, p.category, p.phone, p.email, p.fideId, p.fideRating, p.fideTitle, p.ratingBefore, p.gamesBefore, p.ratingAfter, p.ratingChange, p.withdrawn));
    }
    for (const g of mappedGames) {
      stmts.push(env.DB.prepare(
        'INSERT INTO tn_games (id, tournament_id, round, board, category, white_id, black_id, result, updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
      ).bind(g.id, tidNew, g.round, g.board, g.category, g.whiteId, g.blackId, g.result, ts));
    }
    stmts.push(...postStmts);
    // D1 batch limit safety: execute in chunks of 100
    for (let i = 0; i < stmts.length; i += 100) {
      await env.DB.batch(stmts.slice(i, i + 100));
    }
    if (shouldCalcRatings) {
      await logTournamentAudit(env, { tournamentId: tidNew, user, action: 'IMPORT_CHESS_RESULTS', oldValue: '', newValue: `${clean(bt.name, 80)} (${playersToInsert.length} players, ${mappedGames.length} games rated)` });
    }
    return json({ ok: true, restored: await loadTournament(env, tidNew), ratingUpdates }, 200, headers);
  }

  const m = path.match(/^\/api\/tournaments\/([\w-]+)(?:\/(players|rounds|games|finish|sync-ratings|audit-logs|backup|publish|unpublish)(?:\/([\w-]+))?(?:\/(withdraw|edit|merge|merge-local))?)?$/);
  if (!m) return null;
  const [, tid, part, sub, action] = m;

  const t = await env.DB.prepare('SELECT * FROM tn_tournaments WHERE id = ?').bind(tid).first();
  if (!t) return json({ error: 'Tournament not found.' }, 404, headers);
  if (!isWriteRole && !isUserTournamentManager(t, user)) {
    return json({ error: 'You do not have manager access to this tournament.' }, 403, headers);
  }

  /* ---- one tournament ---- */
  if (!part) {
    if (method === 'GET') return json(await loadTournament(env, tid), 200, headers);
    if (method === 'DELETE') {
      if (!isSuperAdm) {
        return json({ error: `Only Super Admin (${TOURNAMENT_SUPER_ADMIN_EMAIL}) can delete tournaments.` }, 403, headers);
      }
      // 1. Always take a full Cloud D1 backup snapshot BEFORE deleting anything!
      const fullBackup = await loadTournament(env, tid, false);
      const snapshotId = `del-${Date.now()}-${uid().slice(0, 8)}`;
      const ts = nowIso();
      const rawPlayers = (await env.DB.prepare('SELECT * FROM tn_players WHERE tournament_id = ? ORDER BY start_no').bind(tid).all()).results || [];
      const rawGames = (await env.DB.prepare('SELECT * FROM tn_games WHERE tournament_id = ? ORDER BY round, board').bind(tid).all()).results || [];

      const bStmts = [
        env.DB.prepare(
          'INSERT INTO backup_tn_tournaments (snapshot_id, id, name, venue, city, federation, start_date, end_date, rounds_total, current_round, time_control, arbiter, fide_rated, status, tournament_mode, categories_json, arbiters_json, awards_json, is_public, one_prize_per_player, revised_at, revised_note, published_at, published_snapshot_json, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        ).bind(
          snapshotId, t.id, t.name, t.venue || '', t.city || '', t.federation || 'SRI',
          t.start_date || '', t.end_date || '', t.rounds_total || 5, t.current_round || 0,
          t.time_control || '', t.arbiter || '', t.fide_rated ? 1 : 0, t.status || 'draft',
          t.tournament_mode || 'open', t.categories_json || '[]', t.arbiters_json || '[]', t.awards_json || '[]',
          t.is_public === 0 ? 0 : 1, t.one_prize_per_player === 0 ? 0 : 1,
          t.revised_at || '', t.revised_note || '', t.published_at || '', t.published_snapshot_json || '',
          t.created_by || '', t.created_at || ts, ts
        )
      ];
      for (const p of rawPlayers) {
        bStmts.push(env.DB.prepare(
          'INSERT INTO backup_tn_players (snapshot_id, id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, photo_url, rating_before, games_before, rating_after, rating_change, withdrawn) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        ).bind(snapshotId, p.id, p.tournament_id, p.start_no, p.name, p.student_id || '', p.club || '', p.gender || '', p.birth_date || '', p.category || 'Open', p.phone || '', p.email || '', p.fide_id || '', p.fide_rating || 0, p.fide_title || '', p.photo_url || '', p.rating_before || INITIAL_RATING, p.games_before || 0, p.rating_after ?? null, p.rating_change ?? null, p.withdrawn ? 1 : 0));
      }
      for (const g of rawGames) {
        bStmts.push(env.DB.prepare(
          'INSERT INTO backup_tn_games (snapshot_id, id, tournament_id, round, board, category, white_id, black_id, result, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
        ).bind(snapshotId, g.id, g.tournament_id, g.round, g.board, g.category || '', g.white_id, g.black_id || '', g.result || '', g.updated_at || ts));
      }
      for (let i = 0; i < bStmts.length; i += 100) {
        await env.DB.batch(bStmts.slice(i, i + 100));
      }

      // 2. If this tournament was finished, roll back its exact rating delta & gamesAdded from tn_ratings
      const delStmts = [];
      if (t.status === 'finished' && fullBackup?.players?.length && fullBackup?.games?.length) {
        const changes = computeRatingChanges(
          fullBackup.players.map(p => ({ id: p.id, ratingBefore: p.ratingBefore, gamesBefore: p.gamesBefore || 0 })),
          fullBackup.games
        );
        for (const c of changes) {
          const p = fullBackup.players.find(x => x.id === c.id);
          const ratingKey = ratingKeyForPlayer(p);
          if (!ratingKey || (!c.change && !c.gamesAdded)) continue;
          delStmts.push(env.DB.prepare(
            'UPDATE tn_ratings SET rating = MAX(100, rating - ?), games = MAX(0, games - ?), updated_at = ? WHERE student_id = ?'
          ).bind(c.change, c.gamesAdded, ts, ratingKey));
        }
      }

      // 3. Delete all matches, players, and the tournament record
      delStmts.push(
        env.DB.prepare('DELETE FROM tn_games WHERE tournament_id = ?').bind(tid),
        env.DB.prepare('DELETE FROM tn_players WHERE tournament_id = ?').bind(tid),
        env.DB.prepare('DELETE FROM tn_tournaments WHERE id = ?').bind(tid)
      );
      await env.DB.batch(delStmts);

      await logTournamentAudit(env, {
        tournamentId: tid,
        user,
        action: 'DELETE_TOURNAMENT',
        oldValue: `${t.name} (${rawPlayers.length} players, ${rawGames.length} games)`,
        newValue: `snapshot:${snapshotId}`
      });

      return json({
        ok: true,
        snapshotId,
        backup: {
          backupVersion: 2,
          snapshotId,
          exportedAt: ts,
          exportedBy: user.name || user.email || 'Admin',
          ...fullBackup
        }
      }, 200, headers);
    }
    return null;
  }

  /* ---- Swiss-Manager style: PUBLISH / UNPUBLISH snapshot to public site ---- */
  if (part === 'publish' && method === 'POST') {
    const full = await loadTournament(env, tid, true);
    if (!full) return json({ error: 'Enable "Show on Public Live Link" in Details before publishing.' }, 400, headers);
    const ts = nowIso();
    const publicTournament = {
      ...full.tournament,
      arbiters: (full.tournament.arbiters || []).map(({ email: _omit, ...rest }) => rest),
      publishedAt: ts,
      hasUnpublishedChanges: false
    };
    const snap = {
      tournament: publicTournament,
      players: full.players,
      games: full.games
    };
    await env.DB.prepare(
      'UPDATE tn_tournaments SET published_at = ?, published_snapshot_json = ?, updated_at = ? WHERE id = ?'
    ).bind(ts, JSON.stringify(snap), ts, tid).run();
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'PUBLISH_RESULTS', oldValue: t.published_at || 'unpublished', newValue: `Round ${t.current_round} (${full.players.length} players)` });
    return json(await loadTournament(env, tid), 200, headers);
  }

  if (part === 'unpublish' && method === 'POST') {
    const ts = nowIso();
    await env.DB.prepare(
      "UPDATE tn_tournaments SET published_at = '', published_snapshot_json = '', updated_at = ? WHERE id = ?"
    ).bind(ts, tid).run();
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'UNPUBLISH_RESULTS', oldValue: t.published_at || '', newValue: 'hidden' });
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- full tournament backup JSON download ---- */
  if (part === 'backup' && method === 'GET') {
    const full = await loadTournament(env, tid, false);
    return json({
      backupVersion: 2,
      exportedAt: nowIso(),
      exportedBy: user.name || user.email || 'Admin',
      ...full
    }, 200, headers);
  }

  /* ---- players ---- */
  if (part === 'players' && !sub && method === 'PUT') {
    if (t.current_round > 0) return json({ error: 'Round 1 has started. Players can only be withdrawn, edited, or merged now.' }, 409, headers);
    const b = await readBody(request);
    const input = Array.isArray(b.players) ? b.players.slice(0, 400) : [];
    if (input.length < 2) return json({ error: 'Add at least 2 players.' }, 400, headers);

    const rows = [];
    const seenStudents = new Set();
    for (const p of input) {
      const name = clean(p.name, 80);
      if (!name) return json({ error: 'Every player needs a name.' }, 400, headers);
      const studentId = clean(p.studentId, 80);
      if (studentId && seenStudents.has(studentId)) return json({ error: `${name} is added twice.` }, 400, headers);
      if (studentId) seenStudents.add(studentId);
      const fideIdClean = normFideKey(p.fideId);
      const emailClean = clean(p.email, 120).toLowerCase();
      const resolved = await resolveStudentRating(env, studentId, emailClean, fideIdClean, name);
      let rating = resolved.rating;
      let games = resolved.games;
      // Preserve explicit admin manual rating if no saved tn_ratings entry matched yet
      if (!resolved.matchedKey && int(p.ratingBefore ?? p.rating, INITIAL_RATING) !== INITIAL_RATING) {
        rating = int(p.ratingBefore ?? p.rating, INITIAL_RATING) || INITIAL_RATING;
        games = int(p.gamesBefore, 0);
      }
      rows.push({
        id: clean(p.id && !String(p.id).startsWith('tmp-') ? p.id : '', 60) || uid(),
        name, studentId, rating, games,
        club: clean(p.club, 80), gender: clean(p.gender, 10), birthDate: clean(p.birthDate, 10),
        category: clean(p.category, 32) || 'Open',
        phone: clean(p.phone, 40), email: clean(p.email, 120),
        fideId: fideIdClean, fideRating: Math.max(0, int(p.fideRating)), fideTitle: clean(p.fideTitle, 3)
      });
    }
    rows.sort((a, b) => (b.rating - a.rating) || a.name.localeCompare(b.name));

    const stmts = [env.DB.prepare('DELETE FROM tn_players WHERE tournament_id = ?').bind(tid)];
    rows.forEach((r, i) => stmts.push(env.DB.prepare(
      'INSERT INTO tn_players (id, tournament_id, start_no, name, student_id, club, gender, birth_date, category, phone, email, fide_id, fide_rating, fide_title, rating_before, games_before, withdrawn) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)'
    ).bind(r.id, tid, i + 1, r.name, r.studentId, r.club, r.gender, r.birthDate, r.category, r.phone, r.email, r.fideId, r.fideRating, r.fideTitle, r.rating, r.games)));
    stmts.push(env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(nowIso(), tid));
    for (let i = 0; i < stmts.length; i += 100) {
      await env.DB.batch(stmts.slice(i, i + 100));
    }
    return json(await loadTournament(env, tid), 200, headers);
  }

  if (part === 'players' && sub && action === 'withdraw' && method === 'POST') {
    const b = await readBody(request);
    await env.DB.prepare('UPDATE tn_players SET withdrawn = ? WHERE id = ? AND tournament_id = ?')
      .bind(b.withdrawn ? 1 : 0, sub, tid).run();
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- tournament-only player edit (never modifies external Student / Coach profiles) ---- */
  if (part === 'players' && sub && action === 'edit' && method === 'POST') {
    const existingP = await env.DB.prepare('SELECT * FROM tn_players WHERE id = ? AND tournament_id = ?').bind(sub, tid).first();
    if (!existingP) return json({ error: 'Tournament player not found.' }, 404, headers);
    const b = await readBody(request);
    const nextName = b.name !== undefined ? clean(b.name, 80) : existingP.name;
    if (!nextName) return json({ error: 'Player name cannot be empty.' }, 400, headers);
    const nextClub = b.club !== undefined ? clean(b.club, 80) : existingP.club;
    const nextGender = b.gender !== undefined ? clean(b.gender, 10) : existingP.gender;
    const nextBirth = b.birthDate !== undefined ? clean(b.birthDate, 10) : existingP.birth_date;
    const nextCat = b.category !== undefined ? (clean(b.category, 32) || 'Open') : (existingP.category || 'Open');
    const nextPhone = b.phone !== undefined ? clean(b.phone, 40) : (existingP.phone || '');
    const nextEmail = b.email !== undefined ? clean(b.email, 120) : (existingP.email || '');
    const nextFideId = b.fideId !== undefined ? clean(b.fideId, 12) : existingP.fide_id;
    const nextFideRating = b.fideRating !== undefined ? Math.max(0, int(b.fideRating, 0)) : existingP.fide_rating;
    const nextFideTitle = b.fideTitle !== undefined ? clean(b.fideTitle, 3) : existingP.fide_title;
    const nextPhoto = b.photoUrl !== undefined ? sanitizePhotoUrl(b.photoUrl) : (existingP.photo_url || '');
    const ts = nowIso();
    await env.DB.batch([
      env.DB.prepare('UPDATE tn_players SET name=?, club=?, gender=?, birth_date=?, category=?, phone=?, email=?, fide_id=?, fide_rating=?, fide_title=?, photo_url=? WHERE id=? AND tournament_id=?')
        .bind(nextName, nextClub, nextGender, nextBirth, nextCat, nextPhone, nextEmail, nextFideId, nextFideRating, nextFideTitle, nextPhoto, sub, tid),
      env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(ts, tid)
    ]);
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- audit logs viewer ---- */
  if (part === 'audit-logs' && method === 'GET') {
    try {
      const { results } = await env.DB.prepare(
        'SELECT id, tournament_id, actor, action, old_value, new_value, created_at FROM tn_audit_logs WHERE tournament_id = ? ORDER BY created_at DESC LIMIT 250'
      ).bind(tid).all();
      return json({
        logs: (results || []).map(r => ({
          id: r.id, actor: r.actor, action: r.action,
          oldValue: r.old_value, newValue: r.new_value, createdAt: r.created_at
        }))
      }, 200, headers);
    } catch {
      return json({ logs: [] }, 200, headers);
    }
  }

  /* ---- intra-tournament duplicate merge (moves games from dropId -> keepId safely!) ---- */
  if (part === 'players' && sub && action === 'merge-local' && method === 'POST') {
    const b = await readBody(request);
    const keepId = sub;
    const dropId = clean(b.dropPlayerId, 80);
    if (!dropId || dropId === keepId) return json({ error: 'Select a different duplicate player to merge.' }, 400, headers);
    const keepP = await env.DB.prepare('SELECT * FROM tn_players WHERE id = ? AND tournament_id = ?').bind(keepId, tid).first();
    const dropP = await env.DB.prepare('SELECT * FROM tn_players WHERE id = ? AND tournament_id = ?').bind(dropId, tid).first();
    if (!keepP || !dropP) return json({ error: 'One of the selected players was not found in this tournament.' }, 404, headers);

    const { results: rawGames } = await env.DB.prepare('SELECT * FROM tn_games WHERE tournament_id = ?').bind(tid).all();
    const gList = (rawGames || []).map(toGame);
    const check = canMergeTournamentPlayers(gList, keepId, dropId);
    if (!check.ok) return json({ error: check.reason }, 409, headers);

    const ts = nowIso();
    const mergedName = clean(b.name, 80) || keepP.name;
    const mergedClub = clean(b.club, 80) || keepP.club || dropP.club || '';
    const mergedDob = clean(b.birthDate, 10) || keepP.birth_date || dropP.birth_date || '';
    const mergedGender = clean(b.gender, 10) || keepP.gender || dropP.gender || '';
    const mergedPhone = clean(b.phone, 40) || keepP.phone || dropP.phone || '';
    const mergedEmail = clean(b.email, 120) || keepP.email || dropP.email || '';
    const mergedFideId = clean(b.fideId, 12) || keepP.fide_id || dropP.fide_id || '';
    const mergedFideRating = Math.max(0, int(b.fideRating, 0)) || keepP.fide_rating || dropP.fide_rating || 0;
    const mergedSid = clean(keepP.student_id || dropP.student_id, 80);

    await env.DB.batch([
      env.DB.prepare('UPDATE tn_games SET white_id = ? WHERE tournament_id = ? AND white_id = ?').bind(keepId, tid, dropId),
      env.DB.prepare('UPDATE tn_games SET black_id = ? WHERE tournament_id = ? AND black_id = ?').bind(keepId, tid, dropId),
      env.DB.prepare('UPDATE tn_players SET name=?, student_id=?, club=?, birth_date=?, gender=?, phone=?, email=?, fide_id=?, fide_rating=? WHERE id=? AND tournament_id=?')
        .bind(mergedName, mergedSid, mergedClub, mergedDob, mergedGender, mergedPhone, mergedEmail, mergedFideId, mergedFideRating, keepId, tid),
      env.DB.prepare('DELETE FROM tn_players WHERE id = ? AND tournament_id = ?').bind(dropId, tid),
      env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(ts, tid)
    ]);
    await logTournamentAudit(env, {
      tournamentId: tid,
      user,
      action: 'MERGE_LOCAL_PLAYERS',
      oldValue: `${dropP.name} (#${dropP.start_no}) -> ${keepP.name} (#${keepP.start_no})`,
      newValue: `Kept "${mergedName}" (moved games safely)`
    });
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- safely merge / link a tournament player with an existing NCU Student/Coach/User ---- */
  if (part === 'players' && sub && action === 'merge' && method === 'POST') {
    const existingP = await env.DB.prepare('SELECT * FROM tn_players WHERE id = ? AND tournament_id = ?').bind(sub, tid).first();
    if (!existingP) return json({ error: 'Tournament player not found.' }, 404, headers);
    const b = await readBody(request);
    const targetMemberId = clean(b.memberId || b.studentId, 80);
    if (!targetMemberId) return json({ error: 'Select an NCU member to merge with.' }, 400, headers);

    // Check if another player in THIS tournament is already linked to that member
    const dupRow = await env.DB.prepare('SELECT id, name FROM tn_players WHERE tournament_id = ? AND student_id = ? AND id != ?')
      .bind(tid, targetMemberId, sub).first();
    if (dupRow) {
      return json({ error: `Cannot merge: "${dupRow.name}" in this tournament is already linked to this NCU member. Remove or merge the duplicate first.` }, 409, headers);
    }

    const { rating, games } = await resolveStudentRating(env, targetMemberId, existingP.email || '', existingP.fide_id || '', existingP.name || '');
    const nextName = b.useMemberName && b.memberName ? clean(b.memberName, 80) : existingP.name;
    const nextClub = clean(b.club, 80) || existingP.club;
    const nextFideId = clean(b.fideId, 12) || existingP.fide_id;
    const nextFideRating = Math.max(0, int(b.fideRating, 0)) || existingP.fide_rating;
    const nextGender = clean(b.gender, 10) || existingP.gender;
    const nextBirth = clean(b.birthDate, 10) || existingP.birth_date;
    const nextPhone = clean(b.phone, 40) || existingP.phone || '';
    const nextEmail = clean(b.email, 120) || existingP.email || '';
    const ts = nowIso();

    const updateRating = t.current_round === 0;
    const mergeStmts = [
      env.DB.prepare(
        'UPDATE tn_players SET student_id=?, name=?, club=?, gender=?, birth_date=?, phone=?, email=?, fide_id=?, fide_rating=?, rating_before=?, games_before=? WHERE id=? AND tournament_id=?'
      ).bind(
        targetMemberId, nextName, nextClub, nextGender, nextBirth, nextPhone, nextEmail, nextFideId, nextFideRating,
        updateRating ? rating : existingP.rating_before,
        updateRating ? games : existingP.games_before,
        sub, tid
      ),
      env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(ts, tid)
    ];

    // If this tournament is already finished, immediately promote this player's earned rating to the linked NCU member!
    if (t.status === 'finished' && existingP.rating_after != null) {
      const oldKey = ratingKeyForPlayer(existingP);
      const earnedRating = int(existingP.rating_after, INITIAL_RATING);
      const { results: pGames } = await env.DB.prepare(
        "SELECT COUNT(*) AS c FROM tn_games WHERE tournament_id = ? AND (white_id = ? OR black_id = ?) AND result NOT IN ('', 'bye', 'half-bye', 'zero-bye', '1F-0F', '0F-1F', '0F-0F')"
      ).bind(tid, sub, sub).first().then(r => ({ results: r?.c || 0 }));
      const totalGames = int(existingP.games_before, 0) + int(pGames, 0);
      mergeStmts.push(env.DB.prepare(
        'INSERT INTO tn_ratings (student_id, name, rating, games, updated_at) VALUES (?,?,?,?,?) ' +
        'ON CONFLICT(student_id) DO UPDATE SET name=excluded.name, rating=excluded.rating, games=MAX(tn_ratings.games, excluded.games), updated_at=excluded.updated_at'
      ).bind(targetMemberId, nextName, earnedRating, totalGames, ts));
      if (oldKey && oldKey !== targetMemberId) {
        mergeStmts.push(env.DB.prepare('DELETE FROM tn_ratings WHERE student_id = ?').bind(oldKey));
      }
      const memberRec = await env.DB.prepare("SELECT collection, data FROM records WHERE collection IN ('customers', 'coaches') AND id = ? AND deleted = 0").bind(targetMemberId).first();
      if (memberRec) {
        try {
          const md = JSON.parse(memberRec.data);
          const updatedMember = memberRec.collection === 'coaches'
            ? { ...md, ncuRating: earnedRating, updatedAt: ts }
            : { ...md, rating: earnedRating, updatedAt: ts };
          mergeStmts.push(env.DB.prepare('UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?')
            .bind(JSON.stringify(updatedMember), ts, memberRec.collection, targetMemberId));
        } catch (_) {}
      }
    }
    await env.DB.batch(mergeStmts);
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- tournament-only player delete (never deletes or alters Student / Coach profiles) ---- */
  if (part === 'players' && sub && !action && method === 'DELETE') {
    if (t.status === 'finished' && user.role !== 'admin') {
      return json({ error: 'Only an admin can remove a player from a finished tournament.' }, 403, headers);
    }
    const existingP = await env.DB.prepare('SELECT id FROM tn_players WHERE id = ? AND tournament_id = ?').bind(sub, tid).first();
    if (!existingP) return json({ error: 'Tournament player not found.' }, 404, headers);
    const ts = nowIso();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM tn_games WHERE tournament_id = ? AND (white_id = ? OR black_id = ?)').bind(tid, sub, sub),
      env.DB.prepare('DELETE FROM tn_players WHERE id = ? AND tournament_id = ?').bind(sub, tid),
      env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(ts, tid)
    ]);
    if (t.current_round === 0) {
      const { results: rem } = await env.DB.prepare('SELECT id FROM tn_players WHERE tournament_id = ? ORDER BY start_no').bind(tid).all();
      if (rem && rem.length) {
        await env.DB.batch(rem.map((r, i) => env.DB.prepare('UPDATE tn_players SET start_no = ? WHERE id = ?').bind(i + 1, r.id)));
      }
    }
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- rounds ---- */
  if (part === 'rounds' && !sub && method === 'POST') {
    if (t.status === 'finished') return json({ error: 'This tournament is finished.' }, 409, headers);
    const b = await readBody(request);
    const round = int(b.round);
    if (round !== t.current_round + 1) return json({ error: `The next round to create is round ${t.current_round + 1}.` }, 409, headers);
    if (round > t.rounds_total) return json({ error: 'All rounds are already created.' }, 409, headers);

    const players = (await env.DB.prepare('SELECT id, withdrawn FROM tn_players WHERE tournament_id = ?').bind(tid).all()).results || [];
    if (players.length < 2) return json({ error: 'Save the players first.' }, 409, headers);
    if (round > 1) {
      const pending = await env.DB.prepare(
        "SELECT COUNT(*) AS c FROM tn_games WHERE tournament_id = ? AND round = ? AND result = ''"
      ).bind(tid, round - 1).first();
      if (pending.c > 0) return json({ error: `Round ${round - 1} still has games without a result.` }, 409, headers);
    }

    const valid = new Set(players.filter(p => !p.withdrawn).map(p => p.id));
    const used = new Set();
    const pairings = Array.isArray(b.pairings) ? b.pairings : [];
    for (const p of pairings) {
      for (const pid of [p.whiteId, p.blackId].filter(Boolean)) {
        if (!valid.has(pid) || used.has(pid)) return json({ error: 'The pairings are not valid. Please create the round again.' }, 400, headers);
        used.add(pid);
      }
    }
    if (used.size !== valid.size) return json({ error: 'Every active player must be in the round.' }, 400, headers);

    const ts = nowIso();
    const stmts = pairings.map((p, i) => {
      const byeRes = VALID_BYE_RESULTS.has(p.result) ? p.result : (p.blackId ? '' : 'bye');
      return env.DB.prepare(
        'INSERT INTO tn_games (id, tournament_id, round, board, category, white_id, black_id, result, updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
      ).bind(uid(), tid, round, int(p.board, i + 1), clean(p.category, 32), p.whiteId, p.blackId || '', p.blackId ? '' : byeRes, ts);
    });
    stmts.push(env.DB.prepare("UPDATE tn_tournaments SET current_round = ?, status = 'live', updated_at = ? WHERE id = ?").bind(round, ts, tid));
    for (let i = 0; i < stmts.length; i += 100) {
      await env.DB.batch(stmts.slice(i, i + 100));
    }
    return json(await loadTournament(env, tid), 200, headers);
  }

  if (part === 'rounds' && sub && method === 'DELETE') {
    const round = int(sub);
    if (t.status === 'finished') return json({ error: 'This tournament is finished.' }, 409, headers);
    if (round !== t.current_round) return json({ error: 'Only the latest round can be removed.' }, 409, headers);
    const reqUrl = new URL(request.url);
    const force = reqUrl.searchParams.get('force') === '1';
    const played = await env.DB.prepare(
      "SELECT COUNT(*) AS c FROM tn_games WHERE tournament_id = ? AND round = ? AND result NOT IN ('', 'bye', 'half-bye', 'zero-bye')"
    ).bind(tid, round).first();
    if (played.c > 0 && !force) return json({ error: 'This round already has results. Confirm force-delete to clear and remove it.' }, 409, headers);
    const note = clean(reqUrl.searchParams.get('note') || `Pairings revised (Round ${round} removed)`, 160);
    const ts = nowIso();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM tn_games WHERE tournament_id = ? AND round = ?').bind(tid, round),
      env.DB.prepare('UPDATE tn_tournaments SET current_round = ?, status = ?, updated_at = ? WHERE id = ?')
        .bind(round - 1, round - 1 === 0 ? 'draft' : 'live', ts, tid)
    ]);
    try { await env.DB.prepare('UPDATE tn_tournaments SET revised_at=?, revised_note=? WHERE id=?').bind(ts, note, tid).run(); } catch {}
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'DELETE_ROUND', oldValue: `Round ${round}${played.c > 0 ? ` (${played.c} results cleared)` : ''}`, newValue: `Current round -> ${round - 1} (${note})` });
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- one result ---- */
  if (part === 'games' && sub && method === 'POST') {
    if (t.status === 'finished') return json({ error: 'This tournament is finished.' }, 409, headers);
    const b = await readBody(request);
    const result = String(b.result ?? '');
    if (!VALID_RESULTS.has(result)) return json({ error: 'Invalid result.' }, 400, headers);
    const g = await env.DB.prepare('SELECT * FROM tn_games WHERE id = ? AND tournament_id = ?').bind(sub, tid).first();
    if (!g) return json({ error: 'Game not found.' }, 404, headers);
    if (g.result === 'bye') return json({ error: 'A bye has no result to change.' }, 409, headers);
    const ts = nowIso();
    const gShape = { whiteId: g.white_id, blackId: g.black_id };
    const prevAbsent = getForfeitAbsentIds(gShape, g.result);
    const nextAbsent = getForfeitAbsentIds(gShape, result);
    const stmts = [
      env.DB.prepare('UPDATE tn_games SET result = ?, updated_at = ? WHERE id = ?').bind(result, ts, sub),
      env.DB.prepare('UPDATE tn_tournaments SET updated_at = ? WHERE id = ?').bind(ts, tid)
    ];
    // Auto-mark players who received a 0F (absent / forfeit loss) as not paired for upcoming rounds
    for (const pid of nextAbsent) {
      stmts.push(env.DB.prepare('UPDATE tn_players SET withdrawn = 1 WHERE id = ? AND tournament_id = ?').bind(pid, tid));
    }
    const restoredIds = prevAbsent.filter(pid => !nextAbsent.includes(pid));
    if (restoredIds.length) {
      const { results: otherGames } = await env.DB.prepare("SELECT id, white_id, black_id, result FROM tn_games WHERE tournament_id = ? AND id != ? AND result IN ('1F-0F','0F-1F','0F-0F')").bind(tid, sub).all();
      for (const pid of restoredIds) {
        const stillAbsent = (otherGames || []).some(og => getForfeitAbsentIds({ whiteId: og.white_id, blackId: og.black_id }, og.result).includes(pid));
        if (!stillAbsent) stmts.push(env.DB.prepare('UPDATE tn_players SET withdrawn = 0 WHERE id = ? AND tournament_id = ?').bind(pid, tid));
      }
    }
    await env.DB.batch(stmts);
    if (g.round < t.current_round || b.revisedNote) {
      const note = clean(b.revisedNote || `Result corrected in Round ${g.round}`, 160);
      try { await env.DB.prepare('UPDATE tn_tournaments SET revised_at=?, revised_note=? WHERE id=?').bind(ts, note, tid).run(); } catch {}
    }
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'SET_RESULT', oldValue: `R${g.round} B${g.board}: ${g.result || 'pending'}`, newValue: `R${g.round} B${g.board}: ${result || 'pending'}${nextAbsent.length ? ` (auto-absent: ${nextAbsent.length})` : ''}` });
    return json(await loadTournament(env, tid), 200, headers);
  }

  /* ---- finish: lock results and update NCU ratings for EVERY player ---- */
  if (part === 'finish' && method === 'POST') {
    if (t.status === 'finished') return json({ error: 'Already finished.' }, 409, headers);
    if (t.current_round < 1) return json({ error: 'No rounds have been played.' }, 409, headers);
    const data = await loadTournament(env, tid);
    if (data.games.some(g => !g.result)) return json({ error: 'Some games still have no result.' }, 409, headers);

    const changes = computeRatingChanges(
      data.players.map(p => ({ id: p.id, ratingBefore: p.ratingBefore, gamesBefore: p.gamesBefore || 0 })),
      data.games
    );
    const ts = nowIso();
    const stmts = [];
    const ratingUpdates = [];
    for (const c of changes) {
      stmts.push(env.DB.prepare('UPDATE tn_players SET rating_after = ?, rating_change = ? WHERE id = ?').bind(c.after, c.change, c.id));
      const p = data.players.find(x => x.id === c.id);
      const ratingKey = ratingKeyForPlayer(p);
      if (ratingKey) {
        stmts.push(env.DB.prepare(
          'INSERT INTO tn_ratings (student_id, name, rating, games, updated_at) VALUES (?,?,?,?,?) ' +
          'ON CONFLICT(student_id) DO UPDATE SET name=excluded.name, rating=excluded.rating, games=tn_ratings.games + ?, updated_at=excluded.updated_at'
        ).bind(ratingKey, p.name, c.after, (p.gamesBefore || 0) + c.gamesAdded, ts, c.gamesAdded));
      }
      if (p.studentId) {
        ratingUpdates.push({ studentId: p.studentId, name: p.name, rating: c.after, previousRating: c.before, delta: c.change, games: (p.gamesBefore || 0) + c.gamesAdded, updatedAt: ts });
        const memberRec = await env.DB.prepare("SELECT collection, data FROM records WHERE collection IN ('customers', 'coaches') AND id = ? AND deleted = 0").bind(p.studentId).first();
        if (memberRec) {
          try {
            const md = JSON.parse(memberRec.data);
            const updatedMember = memberRec.collection === 'coaches'
              ? { ...md, ncuRating: c.after, updatedAt: ts }
              : { ...md, rating: c.after, updatedAt: ts };
            stmts.push(env.DB.prepare('UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?')
              .bind(JSON.stringify(updatedMember), ts, memberRec.collection, p.studentId));
          } catch (_) {}
        }
      }
    }
    stmts.push(env.DB.prepare("UPDATE tn_tournaments SET status = 'finished', updated_at = ? WHERE id = ? AND status != 'finished'").bind(ts, tid));
    // Re-check status immediately before committing to guarantee ratings are applied only once
    const fresh = await env.DB.prepare('SELECT status FROM tn_tournaments WHERE id = ?').bind(tid).first();
    if (!fresh || fresh.status === 'finished') return json({ error: 'Already finished.' }, 409, headers);
    for (let i = 0; i < stmts.length; i += 100) {
      await env.DB.batch(stmts.slice(i, i + 100));
    }
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'FINISH_TOURNAMENT', oldValue: t.status, newValue: `finished (${changes.length} players rated, ${ratingUpdates.length} profiles updated)` });
    const out = await loadTournament(env, tid);
    return json({ ...out, ratingUpdates }, 200, headers);
  }

  /* ---- idempotent rating sync for a finished tournament (repairs tn_ratings & linked profiles safely) ---- */
  if (part === 'sync-ratings' && method === 'POST') {
    if (t.status !== 'finished') return json({ error: 'Finish this tournament first.' }, 409, headers);
    const data = await loadTournament(env, tid);
    const changes = computeRatingChanges(
      data.players.map(p => ({ id: p.id, ratingBefore: p.ratingBefore, gamesBefore: p.gamesBefore || 0 })),
      data.games
    );
    const ts = nowIso();
    const stmts = [];
    const ratingUpdates = [];
    for (const c of changes) {
      const p = data.players.find(x => x.id === c.id);
      const earned = p.ratingAfter != null ? int(p.ratingAfter, c.after) : c.after;
      const ratingKey = ratingKeyForPlayer(p);
      if (ratingKey) {
        stmts.push(env.DB.prepare(
          'INSERT INTO tn_ratings (student_id, name, rating, games, updated_at) VALUES (?,?,?,?,?) ' +
          'ON CONFLICT(student_id) DO UPDATE SET name=excluded.name, rating=excluded.rating, games=MAX(tn_ratings.games, excluded.games), updated_at=excluded.updated_at'
        ).bind(ratingKey, p.name, earned, (p.gamesBefore || 0) + c.gamesAdded, ts));
      }
      if (p.studentId) {
        ratingUpdates.push({ studentId: p.studentId, name: p.name, rating: earned, previousRating: c.before, delta: earned - c.before, games: (p.gamesBefore || 0) + c.gamesAdded, updatedAt: ts });
        const memberRec = await env.DB.prepare("SELECT collection, data FROM records WHERE collection IN ('customers', 'coaches') AND id = ? AND deleted = 0").bind(p.studentId).first();
        if (memberRec) {
          try {
            const md = JSON.parse(memberRec.data);
            const updatedMember = memberRec.collection === 'coaches'
              ? { ...md, ncuRating: earned, updatedAt: ts }
              : { ...md, rating: earned, updatedAt: ts };
            stmts.push(env.DB.prepare('UPDATE records SET data = ?, updated_at = ? WHERE collection = ? AND id = ?')
              .bind(JSON.stringify(updatedMember), ts, memberRec.collection, p.studentId));
          } catch (_) {}
        }
      }
    }
    for (let i = 0; i < stmts.length; i += 100) {
      await env.DB.batch(stmts.slice(i, i + 100));
    }
    await logTournamentAudit(env, { tournamentId: tid, user, action: 'SYNC_RATINGS', oldValue: '', newValue: `Synced ${changes.length} players (${ratingUpdates.length} profiles)` });
    const out = await loadTournament(env, tid);
    return json({ ...out, ratingUpdates }, 200, headers);
  }

  return null;
}
