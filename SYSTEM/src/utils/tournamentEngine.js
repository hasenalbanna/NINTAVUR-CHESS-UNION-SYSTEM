// NCU Tournament Engine - pure functions, no DOM, no network.
// Used by the admin screen (browser) AND by the Cloudflare Worker (rating update on finish).
//
// Shapes
//   player: { id, startNo, name, rating, ratingBefore, gamesBefore, withdrawn, gender, birthDate, fideId, fideRating, fideTitle }
//   game:   { round, board, whiteId, blackId (null for a bye), result }
//   result: '' (not played yet) | '1-0' | '0-1' | '1/2-1/2' | 'bye'

export const INITIAL_RATING = 1200;
export const K_NEW = 40;        // players with fewer than SETTLE_AFTER rated games
export const K_SETTLED = 20;    // everyone else
export const SETTLE_AFTER = 30;
export const MIN_RATING = 100;

export const RESULTS = ['1-0', '1/2-1/2', '0-1'];

/* ------------------------------------------------------------------ */
/* Basics                                                              */
/* ------------------------------------------------------------------ */

export function pointsFor(game, side) {
  switch (game.result) {
    case 'bye': return side === 'w' ? 1 : 0;
    case '1-0': return side === 'w' ? 1 : 0;
    case '0-1': return side === 'b' ? 1 : 0;
    case '1/2-1/2': return 0.5;
    default: return 0;
  }
}

export function kFactor(gamesPlayed) {
  return gamesPlayed >= SETTLE_AFTER ? K_SETTLED : K_NEW;
}

export function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/* ------------------------------------------------------------------ */
/* Standings                                                           */
/* ------------------------------------------------------------------ */

export function computeStandings(players, games) {
  const info = new Map(players.map(p => [p.id, { player: p, points: 0, wins: 0, played: 0, opps: [] }]));

  for (const g of games) {
    if (!g.result) continue;
    const w = info.get(g.whiteId);
    if (g.result === 'bye') { if (w) w.points += 1; continue; }
    const b = info.get(g.blackId);
    if (!w || !b) continue;
    const pw = pointsFor(g, 'w');
    const pb = pointsFor(g, 'b');
    w.points += pw; b.points += pb;
    w.played++; b.played++;
    if (pw === 1) w.wins++;
    if (pb === 1) b.wins++;
    w.opps.push({ id: b.player.id, score: pw });
    b.opps.push({ id: w.player.id, score: pb });
  }

  const rows = [...info.values()];
  for (const r of rows) {
    r.buchholz = r.opps.reduce((s, o) => s + info.get(o.id).points, 0);
    r.sonneborn = r.opps.reduce((s, o) => s + o.score * info.get(o.id).points, 0);
  }

  rows.sort((a, b) =>
    (b.points - a.points) ||
    (b.buchholz - a.buchholz) ||
    (b.sonneborn - a.sonneborn) ||
    (b.wins - a.wins) ||
    ((b.player.rating || 0) - (a.player.rating || 0)) ||
    ((a.player.startNo || 0) - (b.player.startNo || 0))
  );
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}

/* ------------------------------------------------------------------ */
/* Swiss pairing (simplified Dutch-style)                              */
/* Round 1: top half vs bottom half by rating.                         */
/* Later rounds: same score group first, never a rematch, colours      */
/* balanced, bye goes to the lowest player who has not had one.        */
/* NOTE: this is NOT a FIDE-endorsed pairing program. It is fine for   */
/* NCU rated events. For FIDE-rated events, pair in an endorsed        */
/* program (Swiss-Manager / Vega) or ask the federation.               */
/* ------------------------------------------------------------------ */

function buildHistory(players, games) {
  const h = new Map(players.map(p => [p.id, { points: 0, opps: new Set(), colors: [], hadBye: false }]));
  const ordered = [...games].sort((a, b) => a.round - b.round);
  for (const g of ordered) {
    const w = h.get(g.whiteId);
    if (g.result === 'bye') { if (w) { w.hadBye = true; w.points += 1; } continue; }
    const b = g.blackId ? h.get(g.blackId) : null;
    if (w && b) {
      w.opps.add(g.blackId); b.opps.add(g.whiteId);
      w.colors.push('w'); b.colors.push('b');
    }
    if (!g.result) continue;
    if (w) w.points += pointsFor(g, 'w');
    if (b) b.points += pointsFor(g, 'b');
  }
  return h;
}

function pickColors(a, b, hist) {
  const ca = hist.get(a.id).colors;
  const cb = hist.get(b.id).colors;
  const diff = c => c.filter(x => x === 'w').length - c.filter(x => x === 'b').length;
  const da = diff(ca), db = diff(cb);
  if (da !== db) return da > db ? [b, a] : [a, b];        // more whites so far -> gets black
  const la = ca[ca.length - 1], lb = cb[cb.length - 1];
  if (la === 'w' && lb !== 'w') return [b, a];
  if (la === 'b' && lb !== 'b') return [a, b];
  return [a, b];
}

function searchPairs(list, hist, budget = 30000) {
  const used = new Array(list.length).fill(false);
  const out = [];
  let nodes = 0;
  function go() {
    const i = used.indexOf(false);
    if (i === -1) return true;
    if (++nodes > budget) return false;
    used[i] = true;
    for (let j = i + 1; j < list.length; j++) {
      if (used[j]) continue;
      if (hist.get(list[i].id).opps.has(list[j].id)) continue;   // no rematches
      used[j] = true; out.push([list[i], list[j]]);
      if (go()) return true;
      out.pop(); used[j] = false;
    }
    used[i] = false;
    return false;
  }
  return go() ? out : null;
}

export function generateSwissRound(players, games, roundNo) {
  const warnings = [];
  const hist = buildHistory(players, games);
  const active = players.filter(p => !p.withdrawn);
  if (active.length < 2) return { pairings: [], warnings: ['At least 2 active players are needed.'] };

  const byScore = (a, b) =>
    (hist.get(b.id).points - hist.get(a.id).points) ||
    ((b.rating || 0) - (a.rating || 0)) ||
    ((a.startNo || 0) - (b.startNo || 0));

  let list = [...active].sort(byScore);
  let byeId = null;

  if (list.length % 2 === 1) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (!hist.get(list[i].id).hadBye) { byeId = list[i].id; list.splice(i, 1); break; }
    }
    if (byeId === null) {
      byeId = list.pop().id;
      warnings.push('Every player already had a bye, so one player gets a second bye.');
    }
  }

  let pairs;
  const firstRound = roundNo === 1 || games.length === 0;
  if (firstRound) {
    list.sort((a, b) => ((b.rating || 0) - (a.rating || 0)) || ((a.startNo || 0) - (b.startNo || 0)));
    const half = list.length / 2;
    pairs = [];
    for (let i = 0; i < half; i++) {
      const top = list[i], bottom = list[i + half];
      pairs.push(i % 2 === 0 ? [top, bottom] : [bottom, top]);   // [white, black]
    }
  } else {
    const found = searchPairs(list, hist);
    if (found) {
      pairs = found.map(([a, b]) => pickColors(a, b, hist));
    } else {
      warnings.push('No pairing without a rematch was found, so some players meet again.');
      pairs = [];
      for (let i = 0; i < list.length; i += 2) pairs.push(pickColors(list[i], list[i + 1], hist));
    }
  }

  pairs.sort((x, y) => {
    const px = Math.max(hist.get(x[0].id).points, hist.get(x[1].id).points);
    const py = Math.max(hist.get(y[0].id).points, hist.get(y[1].id).points);
    const sx = hist.get(x[0].id).points + hist.get(x[1].id).points;
    const sy = hist.get(y[0].id).points + hist.get(y[1].id).points;
    return (py - px) || (sy - sx) ||
      (Math.max(y[0].rating || 0, y[1].rating || 0) - Math.max(x[0].rating || 0, x[1].rating || 0));
  });

  const pairings = pairs.map(([w, b], i) => ({
    round: roundNo, board: i + 1, whiteId: w.id, blackId: b.id, result: ''
  }));
  if (byeId) pairings.push({ round: roundNo, board: pairings.length + 1, whiteId: byeId, blackId: null, result: 'bye' });
  return { pairings, warnings };
}

/* ------------------------------------------------------------------ */
/* NCU rating                                                          */
/* Every player starts at 1200. K = 40 until 30 rated games, then 20.  */
/* Opponent ratings are the ratings BEFORE the tournament.             */
/* Byes do not change a rating and do not count as a game.             */
/* ------------------------------------------------------------------ */

export function computeRatingChanges(players, games) {
  const by = new Map(players.map(p => [p.id, p]));
  const delta = new Map(players.map(p => [p.id, 0]));
  const played = new Map(players.map(p => [p.id, 0]));

  for (const g of games) {
    if (!g.result || g.result === 'bye') continue;
    const w = by.get(g.whiteId), b = by.get(g.blackId);
    if (!w || !b) continue;
    const sw = pointsFor(g, 'w');
    const ew = expectedScore(w.ratingBefore, b.ratingBefore);
    delta.set(w.id, delta.get(w.id) + kFactor(w.gamesBefore || 0) * (sw - ew));
    delta.set(b.id, delta.get(b.id) + kFactor(b.gamesBefore || 0) * ((1 - sw) - (1 - ew)));
    played.set(w.id, played.get(w.id) + 1);
    played.set(b.id, played.get(b.id) + 1);
  }

  return players.map(p => {
    const raw = Math.round(delta.get(p.id));
    const after = Math.max(MIN_RATING, p.ratingBefore + raw);
    return { id: p.id, before: p.ratingBefore, after, change: after - p.ratingBefore, gamesAdded: played.get(p.id) };
  });
}

/* ------------------------------------------------------------------ */
/* TRF16 export (the file the national federation sends to FIDE)       */
/* Uses FIDE ratings/IDs, NOT NCU ratings.                             */
/* ------------------------------------------------------------------ */

const fit = (v, w, right = false) => {
  const s = String(v ?? '');
  return right ? s.padStart(w).slice(-w) : s.padEnd(w).slice(0, w);
};
const trfDate = d => String(d || '').replace(/-/g, '/');
const trfName = n => {
  const s = String(n || '').trim();
  if (s.includes(',')) return s;
  const parts = s.split(/\s+/);
  if (parts.length < 2) return s;
  const last = parts.pop();
  return `${last}, ${parts.join(' ')}`;
};

export function tournamentToTRF(tournament, players, games) {
  const sorted = [...players].sort((a, b) => (a.startNo || 0) - (b.startNo || 0));
  const standings = computeStandings(sorted, games);
  const rankOf = new Map(standings.map(r => [r.player.id, r.rank]));
  const startOf = new Map(sorted.map((p, i) => [p.id, i + 1]));
  const rounds = Math.max(0, ...games.map(g => g.round));
  const rated = sorted.filter(p => Number(p.fideRating) > 0).length;
  const warnings = [];
  const L = [];

  L.push(`012 ${tournament.name || ''}`);
  L.push(`022 ${tournament.city || tournament.venue || ''}`);
  L.push(`032 ${tournament.federation || 'SRI'}`);
  L.push(`042 ${trfDate(tournament.startDate)}`);
  L.push(`052 ${trfDate(tournament.endDate)}`);
  L.push(`062 ${sorted.length}`);
  L.push(`072 ${rated}`);
  L.push('092 Individual: Swiss-System');
  L.push(`102 ${tournament.arbiter || ''}`);
  L.push(`122 ${tournament.timeControl || ''}`);
  L.push(`XXR ${tournament.roundsTotal || rounds}`);

  for (const p of sorted) {
    const row = standings.find(r => r.player.id === p.id);
    const sex = p.gender === 'female' || p.gender === 'f' || p.gender === 'w' ? 'w'
      : (p.gender === 'male' || p.gender === 'm' ? 'm' : ' ');
    if (!p.birthDate) warnings.push(`${p.name}: birth date missing`);
    if (!p.fideId) warnings.push(`${p.name}: FIDE ID missing (fine for unrated players)`);

    let line = '001' + ' ' + fit(startOf.get(p.id), 4, true) + ' ' + sex + fit(p.fideTitle, 3) + ' ' +
      fit(trfName(p.name), 33) + ' ' + fit(p.fideRating > 0 ? p.fideRating : '', 4, true) + ' ' +
      fit(tournament.federation || 'SRI', 3) + ' ' + fit(p.fideId, 11, true) + ' ' +
      fit(trfDate(p.birthDate), 10) + ' ' + fit(row.points.toFixed(1), 4, true) + ' ' +
      fit(rankOf.get(p.id), 4, true);

    for (let r = 1; r <= rounds; r++) {
      const g = games.find(x => x.round === r && (x.whiteId === p.id || x.blackId === p.id));
      let opp = '0000', colour = '-', res = 'Z';
      if (g && g.result === 'bye') { res = 'U'; }
      else if (g && g.result) {
        const white = g.whiteId === p.id;
        opp = fit(startOf.get(white ? g.blackId : g.whiteId), 4, true);
        colour = white ? 'w' : 'b';
        const pts = pointsFor(g, white ? 'w' : 'b');
        res = pts === 1 ? '1' : pts === 0.5 ? '=' : '0';
      } else if (g) {
        warnings.push(`Round ${r}: a game of ${p.name} has no result yet`);
      }
      line += '  ' + opp + ' ' + colour + ' ' + res;
    }
    L.push(line);
  }

  return { text: L.join('\r\n') + '\r\n', warnings: [...new Set(warnings)] };
}
