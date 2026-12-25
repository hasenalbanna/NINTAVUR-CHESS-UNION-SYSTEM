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
export const FORFEIT_RESULTS = ['1F-0F', '0F-1F', '0F-0F'];
export const ALL_GAME_RESULTS = ['1-0', '1/2-1/2', '0-1', '1F-0F', '0F-1F', '0F-0F'];

export function isForfeitResult(result) {
  return FORFEIT_RESULTS.includes(String(result || '').trim());
}

/**
 * Returns the player ID(s) who received a 0F (absent / forfeit loss) in a game.
 * - '0F-1F' -> [whiteId]
 * - '1F-0F' -> [blackId]
 * - '0F-0F' -> [whiteId, blackId]
 */
export function getForfeitAbsentIds(game, result = game?.result) {
  if (!game) return [];
  const r = String(result || '').trim();
  const out = [];
  if (r === '0F-1F' && game.whiteId) out.push(game.whiteId);
  else if (r === '1F-0F' && game.blackId) out.push(game.blackId);
  else if (r === '0F-0F') {
    if (game.whiteId) out.push(game.whiteId);
    if (game.blackId) out.push(game.blackId);
  }
  return out;
}

/** Returns a Set of all player IDs who have at least one 0F forfeit loss (up to optional round). */
export function getAllForfeitAbsentSet(games = [], upToRound = null) {
  const s = new Set();
  for (const g of games || []) {
    if (upToRound != null && (Number(g.round) || 0) > upToRound) continue;
    if (!isForfeitResult(g.result)) continue;
    for (const id of getForfeitAbsentIds(g, g.result)) s.add(id);
  }
  return s;
}

export function normalizeGender(raw) {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === 'F' || s === 'FEMALE' || s === 'WOMAN' || s === 'WOMEN' || s === 'GIRL' || s === 'W') return 'F';
  if (s === 'M' || s === 'MALE' || s === 'MAN' || s === 'MEN' || s === 'BOY') return 'M';
  return '';
}

export function isFemalePlayer(player) {
  return normalizeGender(player?.gender) === 'F';
}

export const AWARD_TYPES = [
  { key: 'trophy', label: 'Trophy' },
  { key: 'medal', label: 'Medal' },
  { key: 'cash', label: 'Cash' },
  { key: 'certificate', label: 'Certificate' }
];

export const DEFAULT_AGE_CATEGORIES = ['U-08', 'U-10', 'U-12', 'U-14', 'U-16', 'U-18', 'Open'];

export const AWARD_COLORS = [
  { key: 'gold', label: 'Gold / Yellow', bg: '#fef08a', fg: '#713f12', border: '#eab308', pdfBg: [254, 240, 138], pdfFg: [113, 63, 18] },
  { key: 'silver', label: 'Silver', bg: '#e2e8f0', fg: '#1e293b', border: '#94a3b8', pdfBg: [226, 232, 240], pdfFg: [30, 41, 59] },
  { key: 'bronze', label: 'Bronze / Amber', bg: '#fed7aa', fg: '#7c2d12', border: '#f97316', pdfBg: [254, 215, 170], pdfFg: [124, 45, 18] },
  { key: 'emerald', label: 'Green', bg: '#bbf7d0', fg: '#14532d', border: '#22c55e', pdfBg: [187, 247, 208], pdfFg: [20, 83, 45] },
  { key: 'sky', label: 'Blue', bg: '#bae6fd', fg: '#0c4a6e', border: '#0ea5e9', pdfBg: [186, 230, 253], pdfFg: [12, 74, 110] },
  { key: 'purple', label: 'Purple', bg: '#e9d5ff', fg: '#581c87', border: '#a855f7', pdfBg: [233, 213, 255], pdfFg: [88, 28, 135] }
];

export const DEFAULT_AWARDS = [
  { id: 'aw-1', place: 1, priority: 1, label: '1st Place · Open', color: 'gold', scope: 'auto', category: '', gender: 'ALL', awardType: 'trophy', manualPlayerId: '' },
  { id: 'aw-2', place: 2, priority: 2, label: '2nd Place · Open', color: 'silver', scope: 'auto', category: '', gender: 'ALL', awardType: 'trophy', manualPlayerId: '' },
  { id: 'aw-3', place: 3, priority: 3, label: '3rd Place · Open', color: 'bronze', scope: 'auto', category: '', gender: 'ALL', awardType: 'trophy', manualPlayerId: '' }
];

export function getAwardColorSpec(colorKey = 'gold') {
  return AWARD_COLORS.find(c => c.key === colorKey) || AWARD_COLORS[0];
}

export function deriveAgeCategory(birthDate, refYear, availableCategories = DEFAULT_AGE_CATEGORIES) {
  const cats = Array.isArray(availableCategories) && availableCategories.length ? availableCategories : DEFAULT_AGE_CATEGORIES;
  const fallback = cats.find(c => /^open$/i.test(c)) || cats[cats.length - 1] || 'Open';
  const raw = String(birthDate || '').trim();
  const yrMatch = raw.match(/(\d{4})/);
  if (!yrMatch) return fallback;
  const birthYear = Number(yrMatch[1]);
  const targetYear = Number(refYear) || new Date().getFullYear();
  const age = targetYear - birthYear;
  if (!Number.isFinite(age) || age < 0 || age > 110) return fallback;
  const parsed = cats
    .map(c => {
      const m = String(c).match(/^u[- ]?(\d{1,2})/i);
      return m ? { label: c, maxAge: Number(m[1]) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.maxAge - b.maxAge);
  for (const item of parsed) {
    if (age <= item.maxAge) return item.label;
  }
  return fallback;
}

/* ------------------------------------------------------------------ */
/* Basics                                                              */
/* ------------------------------------------------------------------ */

export function pointsFor(game, side) {
  switch (game.result) {
    case 'bye': return side === 'w' ? 1 : 0;
    case '1-0': return side === 'w' ? 1 : 0;
    case '1F-0F': return side === 'w' ? 1 : 0;
    case '0-1': return side === 'b' ? 1 : 0;
    case '0F-1F': return side === 'b' ? 1 : 0;
    case '1/2-1/2': return 0.5;
    case '0F-0F': return 0;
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
  const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const info = new Map(players.map(p => [p.id, {
    player: p,
    points: 0, wins: 0, draws: 0, losses: 0, blackWins: 0,
    played: 0, byes: 0, forfeits: 0,
    opps: [], directGames: new Map(),
    oppRtgSum: 0, oppRtgCount: 0, ratedPts: 0,
    roundPts: new Map()
  }]));

  for (const g of games) {
    if (!g.result) continue;
    const w = info.get(g.whiteId);
    if (g.result === 'bye') {
      if (w) {
        w.points += 1;
        w.byes += 1;
        w.roundPts.set(g.round, (w.roundPts.get(g.round) || 0) + 1);
      }
      continue;
    }
    const b = info.get(g.blackId);
    if (!w || !b) continue;
    const pw = pointsFor(g, 'w');
    const pb = pointsFor(g, 'b');
    w.points += pw; b.points += pb;
    w.roundPts.set(g.round, (w.roundPts.get(g.round) || 0) + pw);
    b.roundPts.set(g.round, (b.roundPts.get(g.round) || 0) + pb);

    const isForf = isForfeitResult(g.result);
    if (!isForf) {
      w.played++; b.played++;
      const wr = Number(w.player.ratingBefore ?? w.player.rating) || INITIAL_RATING;
      const br = Number(b.player.ratingBefore ?? b.player.rating) || INITIAL_RATING;
      w.oppRtgSum += br; w.oppRtgCount += 1; w.ratedPts += pw;
      b.oppRtgSum += wr; b.oppRtgCount += 1; b.ratedPts += pb;
    } else {
      w.forfeits++; b.forfeits++;
    }

    if (g.result === '0F-0F') { w.losses++; b.losses++; }
    else if (pw === 1) { w.wins++; b.losses++; }
    else if (pb === 1) { b.wins++; w.losses++; if (!isForf) b.blackWins++; }
    else { w.draws++; b.draws++; }

    w.opps.push({ id: b.player.id, score: pw });
    b.opps.push({ id: w.player.id, score: pb });
    w.directGames.set(b.player.id, (w.directGames.get(b.player.id) || 0) + pw);
    b.directGames.set(w.player.id, (b.directGames.get(w.player.id) || 0) + pb);
  }

  const rows = [...info.values()];
  const perfDp = (p) => {
    if (p <= 0) return -800;
    if (p >= 1) return 800;
    return Math.round(-400 * Math.log10((1 - p) / p));
  };
  const maxPlayedRound = Math.max(0, ...games.filter(g => g.result).map(g => Number(g.round) || 0));

  for (const r of rows) {
    r.points = round2(r.points);
    const oppScores = r.opps.map(o => info.get(o.id)?.points || 0).sort((a, b) => a - b);
    const bhRaw = oppScores.reduce((s, x) => s + x, 0);
    r.oppScoresSorted = oppScores.map(round2);
    r.buchholz = round2(bhRaw);
    r.buchholzCut1 = oppScores.length >= 1 ? round2(bhRaw - oppScores[0]) : 0;
    r.sonneborn = round2(r.opps.reduce((s, o) => s + o.score * (info.get(o.id)?.points || 0), 0));
    r.directEncounter = 0;
    r.deApplicable = false;

    // Progressive / cumulative score (sum of running score after each round)
    let cum = 0, prog = 0;
    for (let rd = 1; rd <= maxPlayedRound; rd++) {
      cum += r.roundPts.get(rd) || 0;
      prog += cum;
    }
    r.progressive = round2(prog);

    // Performance Rating (Rp) from played OTB games
    if (r.oppRtgCount > 0) {
      const avgOpp = r.oppRtgSum / r.oppRtgCount;
      const ratio = r.ratedPts / r.oppRtgCount;
      r.perfRating = Math.max(MIN_RATING, Math.round(avgOpp + perfDp(ratio)));
    } else {
      r.perfRating = null;
    }
  }

  // TB1: Direct Encounter (FIDE C.07) — applies when ALL players inside a tied point group played each other
  const ptGroups = new Map();
  for (const r of rows) {
    const k = r.points.toFixed(2);
    if (!ptGroups.has(k)) ptGroups.set(k, []);
    ptGroups.get(k).push(r);
  }
  for (const grp of ptGroups.values()) {
    if (grp.length < 2) continue;
    let allPlayed = true;
    for (let i = 0; i < grp.length && allPlayed; i++) {
      for (let j = i + 1; j < grp.length; j++) {
        if (!grp[i].directGames.has(grp[j].player.id)) {
          allPlayed = false;
          break;
        }
      }
    }
    if (allPlayed) {
      for (const r of grp) {
        r.deApplicable = true;
        r.directEncounter = round2(
          grp.reduce((s, other) => other.player.id === r.player.id ? s : s + (r.directGames.get(other.player.id) || 0), 0)
        );
      }
    }
  }

  // Official tiebreak order: Pts -> DE -> BH-1 -> BH -> SB -> Wins -> Rating -> Start No.
  const cmpDE = (a, b) => (a.points === b.points && a.deApplicable && b.deApplicable) ? (b.directEncounter - a.directEncounter) : 0;
  rows.sort((a, b) =>
    (b.points - a.points) ||
    cmpDE(a, b) ||
    (b.buchholzCut1 - a.buchholzCut1) ||
    (b.buchholz - a.buchholz) ||
    (b.sonneborn - a.sonneborn) ||
    (b.wins - a.wins) ||
    ((b.player.rating || b.player.ratingBefore || 0) - (a.player.rating || a.player.ratingBefore || 0)) ||
    ((a.player.startNo || 0) - (b.player.startNo || 0))
  );

  const isExactCoreTie = (a, b) => (
    a.points === b.points &&
    ((a.deApplicable && b.deApplicable) ? a.directEncounter === b.directEncounter : true) &&
    a.buchholzCut1 === b.buchholzCut1 &&
    a.buchholz === b.buchholz &&
    a.sonneborn === b.sonneborn &&
    a.wins === b.wins
  );

  rows.forEach((r, i) => {
    r.rank = i + 1;
    const prev = i > 0 ? rows[i - 1] : null;
    const next = i < rows.length - 1 ? rows[i + 1] : null;
    r.exactTieWithPrev = Boolean(prev && isExactCoreTie(prev, r));
    r.exactTie = Boolean((prev && isExactCoreTie(prev, r)) || (next && isExactCoreTie(r, next)));
    if (!prev) r.tiebreakReason = 'Top';
    else if (prev.points !== r.points) r.tiebreakReason = 'Pts';
    else if (prev.deApplicable && r.deApplicable && prev.directEncounter !== r.directEncounter) r.tiebreakReason = 'DE';
    else if (prev.buchholzCut1 !== r.buchholzCut1) r.tiebreakReason = 'BH-1';
    else if (prev.buchholz !== r.buchholz) r.tiebreakReason = 'BH';
    else if (prev.sonneborn !== r.sonneborn) r.tiebreakReason = 'SB';
    else if (prev.wins !== r.wins) r.tiebreakReason = 'Wins';
    else if ((prev.player.rating || prev.player.ratingBefore || 0) !== (r.player.rating || r.player.ratingBefore || 0)) r.tiebreakReason = 'Rtg';
    else r.tiebreakReason = 'Exact Tie (Start No.)';
  });

  // Compute rank inside each age category as well
  const catCounters = new Map();
  for (const r of rows) {
    const catKey = String(r.player.category || 'Open').trim() || 'Open';
    const next = (catCounters.get(catKey) || 0) + 1;
    catCounters.set(catKey, next);
    r.catRank = next;
  }
  return rows;
}

function getRuleGroupOrder(rule, tournamentMode = 'open') {
  if (String(rule?.manualPlayerId || '').trim()) return 4; // Special (manual) prizes last
  const g = normalizeGender(rule?.gender) || 'ALL';
  const scope = rule?.scope === 'overall' || rule?.scope === 'category'
    ? rule.scope
    : (tournamentMode === 'category' ? 'category' : 'overall');
  if (g === 'F') return 3; // Female prizes after age categories
  if (scope === 'category' || String(rule?.category || '').trim()) return 2; // Age categories after Open
  return 1; // Open / Overall first
}

/**
 * Single source of truth for Prize List Preview, Standings, Public Page,
 * Standings PDF & Ceremony Prize Sheet PDF.
 * - Priority order: explicit rule.priority first; ties fall back to Open -> Age Category -> Female -> Special.
 * - When onePrizePerPlayer is ON, players who already hold a main prize are skipped and
 *   the prize cascades to the next eligible player (1st -> 2nd -> 3rd).
 * - Category Rank (r.catRank) on standings is NEVER altered by prize allocation.
 * - Withdrawn players get NO prize unless allowWithdrawnOverride is true AND overrideReason is non-empty.
 * - Unfilled prize slots are explicitly returned with status: 'not_awarded' and winner: null.
 */
export function computePrizeAssignments(standings, awardsConfig = DEFAULT_AWARDS, tournamentMode = 'open', opts = {}) {
  const onePrizePerPlayer = opts.onePrizePerPlayer !== undefined ? Boolean(opts.onePrizePerPlayer) : true;
  const rules = (Array.isArray(awardsConfig) && awardsConfig.length ? awardsConfig : DEFAULT_AWARDS)
    .map((rule, idx) => ({
      ...rule,
      _priority: Number.isFinite(Number(rule?.priority)) && Number(rule.priority) > 0 ? Number(rule.priority) : (idx + 1),
      _group: getRuleGroupOrder(rule, tournamentMode),
      _idx: idx
    }))
    .sort((a, b) =>
      (a._priority - b._priority) ||
      (a._group - b._group) ||
      ((Number(a?.place) || 1) - (Number(b?.place) || 1)) ||
      (a._idx - b._idx)
    );

  const awardsMap = new Map();
  const assignments = [];
  const claimedMain = new Set();
  const assignedInBucket = new Map(); // tracks players already assigned inside each (scope, cat, gender) bucket

  const pushAward = (playerId, entry, consumeMain = true) => {
    if (!awardsMap.has(playerId)) awardsMap.set(playerId, []);
    awardsMap.get(playerId).push(entry);
    if (consumeMain) claimedMain.add(playerId);
  };

  for (const rule of rules) {
    const place = Math.max(1, Number(rule?.place) || 1);
    const label = String(rule?.label || `${place} Place`).trim();
    const color = String(rule?.color || (place === 1 ? 'gold' : place === 2 ? 'silver' : place === 3 ? 'bronze' : 'sky'));
    const spec = getAwardColorSpec(color);
    const awardType = String(rule?.awardType || 'trophy').toLowerCase();
    const genderFilter = normalizeGender(rule?.gender) || 'ALL';
    const manualPid = String(rule?.manualPlayerId || '').trim();
    const overrideReason = String(rule?.overrideReason || '').trim();
    const allowWithdrawnOverride = Boolean(rule?.allowWithdrawnOverride) && Boolean(overrideReason);
    const scope = rule?.scope === 'overall' || rule?.scope === 'category'
      ? rule.scope
      : (tournamentMode === 'category' ? 'category' : 'overall');
    const targetCat = String(rule?.category || '').trim();

    const baseSlot = {
      id: rule?.id || `aw-${rule._idx}`,
      priority: rule._priority,
      place,
      label,
      color,
      spec,
      awardType,
      scope: manualPid ? 'manual' : scope,
      category: manualPid ? 'Special' : (scope === 'overall' ? (targetCat || 'Overall') : (targetCat || 'All')),
      gender: genderFilter,
      manual: Boolean(manualPid),
      withdrawnOverride: false,
      overrideReason: ''
    };

    // Special prizes chosen manually (e.g., Youngest Player)
    if (manualPid) {
      const target = standings.find(r => r.player.id === manualPid);
      if (target && (!target.player.withdrawn || allowWithdrawnOverride)) {
        const usedOverride = Boolean(target.player.withdrawn && allowWithdrawnOverride);
        const entry = {
          place, label, color, spec, awardType, scope: 'manual', category: 'Special',
          gender: genderFilter, manual: true, priority: rule._priority,
          withdrawnOverride: usedOverride, overrideReason: usedOverride ? overrideReason : ''
        };
        pushAward(target.player.id, entry, false);
        assignments.push({ ...baseSlot, winner: target, withdrawnOverride: usedOverride, overrideReason: entry.overrideReason, status: 'awarded' });
      } else {
        assignments.push({
          ...baseSlot,
          winner: null,
          status: 'not_awarded',
          reason: target?.player?.withdrawn ? 'Withdrawn (no override reason)' : 'No eligible player'
        });
      }
      continue;
    }

    const matchesGender = (r) => genderFilter === 'ALL' ? true : normalizeGender(r.player.gender) === genderFilter;

    if (scope === 'overall') {
      const rawPool = standings.filter(r => (!r.player.withdrawn || allowWithdrawnOverride) && matchesGender(r));
      const bKey = `overall|${genderFilter}`;
      if (!assignedInBucket.has(bKey)) assignedInBucket.set(bKey, new Set());
      const bucketUsed = assignedInBucket.get(bKey);

      const eligible = rawPool.filter(r =>
        (!onePrizePerPlayer || !claimedMain.has(r.player.id)) && !bucketUsed.has(r.player.id)
      );
      const exactIdx = rawPool[place - 1];
      const winner = onePrizePerPlayer
        ? ((exactIdx && !claimedMain.has(exactIdx.player.id) && !bucketUsed.has(exactIdx.player.id)) ? exactIdx : (eligible[0] || null))
        : (exactIdx || null);

      if (winner) {
        bucketUsed.add(winner.player.id);
        const usedOverride = Boolean(winner.player.withdrawn && allowWithdrawnOverride);
        const entry = {
          place, label, color, spec, awardType, scope: 'overall', category: targetCat || 'Overall',
          gender: genderFilter, priority: rule._priority,
          withdrawnOverride: usedOverride, overrideReason: usedOverride ? overrideReason : ''
        };
        pushAward(winner.player.id, entry, true);
        assignments.push({ ...baseSlot, category: targetCat || 'Overall', winner, withdrawnOverride: usedOverride, overrideReason: entry.overrideReason, status: 'awarded' });
      } else {
        assignments.push({ ...baseSlot, category: targetCat || 'Overall', winner: null, status: 'not_awarded', reason: 'No eligible player left' });
      }
    } else {
      const cats = targetCat
        ? [targetCat]
        : [...new Set(standings.map(r => String(r.player.category || 'Open').trim() || 'Open'))];
      if (!cats.length) {
        assignments.push({ ...baseSlot, winner: null, status: 'not_awarded', reason: 'No categories yet' });
      }
      for (const cat of cats) {
        const catPool = standings.filter(r =>
          (String(r.player.category || 'Open').trim() || 'Open') === cat &&
          (!r.player.withdrawn || allowWithdrawnOverride) &&
          matchesGender(r)
        );
        const bKey = `cat|${cat}|${genderFilter}`;
        if (!assignedInBucket.has(bKey)) assignedInBucket.set(bKey, new Set());
        const bucketUsed = assignedInBucket.get(bKey);

        const eligible = catPool.filter(r =>
          (!onePrizePerPlayer || !claimedMain.has(r.player.id)) && !bucketUsed.has(r.player.id)
        );
        const exactIdx = catPool[place - 1];
        const winner = onePrizePerPlayer
          ? ((exactIdx && !claimedMain.has(exactIdx.player.id) && !bucketUsed.has(exactIdx.player.id)) ? exactIdx : (eligible[0] || null))
          : (exactIdx || null);

        if (winner) {
          bucketUsed.add(winner.player.id);
          const usedOverride = Boolean(winner.player.withdrawn && allowWithdrawnOverride);
          const entry = {
            place, label, color, spec, awardType, scope: 'category', category: cat,
            gender: genderFilter, priority: rule._priority,
            withdrawnOverride: usedOverride, overrideReason: usedOverride ? overrideReason : ''
          };
          pushAward(winner.player.id, entry, true);
          assignments.push({ ...baseSlot, category: cat, winner, withdrawnOverride: usedOverride, overrideReason: entry.overrideReason, status: 'awarded' });
        } else {
          assignments.push({ ...baseSlot, category: cat, winner: null, status: 'not_awarded', reason: 'No eligible player left' });
        }
      }
    }
  }
  return { awardsMap, assignments };
}

export function computeAwardWinners(standings, awardsConfig = DEFAULT_AWARDS, tournamentMode = 'open', opts = {}) {
  return computePrizeAssignments(standings, awardsConfig, tournamentMode, opts).awardsMap;
}

export function generateCategorySwissRound(players, games, roundNo, categories = []) {
  const groups = new Map();
  const orderedCats = Array.isArray(categories) ? categories.map(c => String(c || '').trim()).filter(Boolean) : [];
  for (const c of orderedCats) groups.set(c, []);
  for (const p of players) {
    const key = String(p.category || orderedCats[0] || 'Open').trim() || 'Open';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }

  let boardNo = 1;
  const allPairings = [];
  const allWarnings = [];
  const catRanges = [];

  for (const [catName, catPlayers] of groups.entries()) {
    const activeCount = catPlayers.filter(p => !p.withdrawn).length;
    if (activeCount === 0) continue;
    if (activeCount === 1) {
      const solo = catPlayers.find(p => !p.withdrawn);
      if (solo) {
        allPairings.push({ round: roundNo, board: boardNo, category: catName, whiteId: solo.id, blackId: null, result: 'bye' });
        catRanges.push({ category: catName, boardFrom: boardNo, boardTo: boardNo });
        allWarnings.push(`${catName}: only 1 active player (${solo.name}) — awarded a bye.`);
        boardNo += 1;
      }
      continue;
    }
    const catIds = new Set(catPlayers.map(p => p.id));
    const catGames = games.filter(g => catIds.has(g.whiteId) && (!g.blackId || catIds.has(g.blackId)));
    const { pairings, warnings } = generateSwissRound(catPlayers, catGames, roundNo);
    const startBoard = boardNo;
    for (const pr of pairings) {
      allPairings.push({ ...pr, board: boardNo++, category: catName });
    }
    if (pairings.length > 0) {
      catRanges.push({ category: catName, boardFrom: startBoard, boardTo: boardNo - 1 });
    }
    warnings.forEach(w => allWarnings.push(`${catName}: ${w}`));
  }
  return { pairings: allPairings, warnings: allWarnings, catRanges };
}

/* ------------------------------------------------------------------ */
/* Smart Duplicate Detection across NCU Students, Coaches, CEO & Staff */
/* ------------------------------------------------------------------ */

export function normalizeMatchName(name = '') {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeMatchPhone(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

export function findDuplicateCandidates(candidate, members = [], limit = 5) {
  if (!candidate || !Array.isArray(members) || !members.length) return [];
  const cName = normalizeMatchName(candidate.name);
  const cTokens = new Set(cName.split(' ').filter(t => t.length >= 2));
  const cEmail = String(candidate.email || '').toLowerCase().trim();
  const cPhone = normalizeMatchPhone(candidate.phone || candidate.contact || '');
  const cFide = String(candidate.fideId || '').replace(/\D/g, '');
  const cSid = String(candidate.studentId || '');

  const scored = [];
  for (const m of members) {
    if (!m?.id) continue;
    if (cSid && String(m.id) === cSid) continue;
    let score = 0;
    const reasons = [];

    const mFide = String(m.fideId || '').replace(/\D/g, '');
    if (cFide && mFide && cFide === mFide) {
      score += 100;
      reasons.push('Same FIDE ID');
    }
    const mEmail = String(m.email || '').toLowerCase().trim();
    if (cEmail && mEmail && cEmail === mEmail) {
      score += 90;
      reasons.push('Same Email');
    }
    const mPhone = normalizeMatchPhone(m.phone || m.whatsappPhone || '');
    if (cPhone && cPhone.length >= 7 && mPhone && cPhone === mPhone) {
      score += 85;
      reasons.push('Same Phone');
    }
    const mName = normalizeMatchName(m.name);
    if (cName && mName) {
      if (cName === mName) {
        score += 80;
        reasons.push('Exact Name');
      } else if (mName.includes(cName) || cName.includes(mName)) {
        if (Math.min(cName.length, mName.length) >= 4) {
          score += 55;
          reasons.push('Similar Name');
        }
      } else if (cTokens.size > 0) {
        const mTokens = new Set(mName.split(' ').filter(t => t.length >= 2));
        let overlap = 0;
        for (const t of cTokens) if (mTokens.has(t)) overlap++;
        const ratio = overlap / Math.max(cTokens.size, mTokens.size, 1);
        if (overlap >= 2 || (overlap === 1 && ratio >= 0.5)) {
          score += Math.round(30 + ratio * 35);
          reasons.push('Matching Name Words');
        }
      }
    }
    if (score >= 45) {
      scored.push({ member: m, score, reasons });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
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
    const isForf = isForfeitResult(g.result);
    // Per FIDE rules, unplayed forfeits (1F-0F / 0F-1F / 0F-0F) do not consume a color or block a later OTB rematch.
    if (w && b && !isForf) {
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
    if (!g.result || g.result === 'bye' || isForfeitResult(g.result)) continue;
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

/**
 * Chess-Results.com style detailed player card & round-by-round crosstable.
 * Pure function: safe for Admin, Public Live, and standalone Email Player Portal.
 */
export function computePlayerCard(playerId, players = [], games = [], tournament = null) {
  const standings = computeStandings(players, games);
  const row = standings.find(r => r.player.id === playerId);
  if (!row) return null;
  const byId = new Map(players.map(p => [p.id, p]));
  const onePrize = tournament?.onePrizePerPlayer !== undefined ? Boolean(tournament.onePrizePerPlayer) : true;
  const { awardsMap } = computePrizeAssignments(standings, tournament?.awards, tournament?.tournamentMode, { onePrizePerPlayer: onePrize });
  const prizesWon = awardsMap.get(playerId) || [];

  const myGames = games
    .filter(g => g.whiteId === playerId || g.blackId === playerId)
    .sort((a, b) => (a.round - b.round) || (a.board - b.board));

  const k = kFactor(row.player.gamesBefore || 0);
  let running = 0;
  let oppRtgSum = 0;
  let oppRtgCount = 0;
  let ratedGames = 0;
  let estDelta = 0;

  const history = myGames.map(g => {
    const isWhite = g.whiteId === playerId;
    const isBye = g.result === 'bye' || !g.blackId;
    const oppId = isBye ? null : (isWhite ? g.blackId : g.whiteId);
    const opp = oppId ? (byId.get(oppId) || null) : null;
    const color = isBye ? '—' : (isWhite ? 'W' : 'B');
    const isForfeit = isForfeitResult(g.result);
    const pts = g.result ? pointsFor(g, isWhite ? 'w' : 'b') : null;
    if (pts !== null) running += pts;

    let rDelta = 0;
    if (opp && !isBye) {
      const oRtg = Number(opp.ratingBefore) || INITIAL_RATING;
      if (g.result && !isForfeit) {
        oppRtgSum += oRtg;
        oppRtgCount += 1;
        ratedGames += 1;
        const ew = expectedScore(row.player.ratingBefore || INITIAL_RATING, oRtg);
        rDelta = k * (pts - ew);
        estDelta += rDelta;
      }
    }

    let resultLabel = 'Pending';
    if (isBye) resultLabel = '1 (BYE)';
    else if (g.result) {
      if (isForfeit) resultLabel = pts === 1 ? '1F' : '0F';
      else resultLabel = pts === 1 ? '1' : (pts === 0.5 ? '½' : '0');
    }

    return {
      round: g.round,
      board: g.board,
      color,
      opponent: opp,
      oppRating: opp ? (Number(opp.ratingBefore) || INITIAL_RATING) : null,
      resultRaw: g.result || '',
      resultLabel,
      pts,
      runningScore: Math.round(running * 100) / 100,
      isBye,
      isForfeit,
      ratingDelta: g.result && !isBye && !isForfeit ? Math.round(rDelta * 10) / 10 : 0
    };
  });

  const finishedGames = history.filter(h => h.pts !== null).length;
  const scorePct = finishedGames > 0 ? Math.round((row.points / finishedGames) * 100) : 0;
  const avgOppRating = oppRtgCount > 0 ? Math.round(oppRtgSum / oppRtgCount) : null;
  const ratedPts = history.filter(h => !h.isBye && !h.isForfeit && h.pts !== null).reduce((s, h) => s + h.pts, 0);
  const ratedScoreRatio = oppRtgCount > 0 ? Math.min(0.99, Math.max(0.01, ratedPts / oppRtgCount)) : null;
  // Standard FIDE Elo performance rating formula: avgOppRating + dp
  const perfDp = (p) => {
    if (p <= 0) return -800;
    if (p >= 1) return 800;
    return Math.round(-400 * Math.log10((1 - p) / p));
  };
  const perfRating = avgOppRating !== null
    ? (ratedPts === oppRtgCount ? avgOppRating + 800 : (ratedPts === 0 ? Math.max(MIN_RATING, avgOppRating - 800) : Math.max(MIN_RATING, avgOppRating + perfDp(ratedScoreRatio))))
    : null;
  const rBefore = Number(row.player.ratingBefore) || INITIAL_RATING;
  const estAfter = Math.max(MIN_RATING, rBefore + Math.round(estDelta));

  return {
    player: row.player,
    rank: row.rank,
    catRank: row.catRank,
    points: row.points,
    directEncounter: row.directEncounter ?? 0,
    deApplicable: Boolean(row.deApplicable),
    buchholzCut1: row.buchholzCut1 ?? 0,
    buchholz: row.buchholz,
    sonneborn: row.sonneborn,
    oppScoresSorted: row.oppScoresSorted || [],
    progressive: row.progressive ?? 0,
    blackWins: row.blackWins ?? 0,
    exactTie: Boolean(row.exactTie),
    tiebreakReason: row.tiebreakReason || '',
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    playedCount: finishedGames,
    ratedGames,
    scorePct,
    avgOppRating,
    perfRating,
    kFactor: k,
    ratingBefore: rBefore,
    ratingAfter: row.player.ratingAfter != null ? row.player.ratingAfter : estAfter,
    ratingChange: row.player.ratingChange != null ? row.player.ratingChange : (estAfter - rBefore),
    isFinalRating: row.player.ratingAfter != null,
    prizesWon,
    history
  };
}

/**
 * Official chess-results.com style crosstable matrix.
 * Each round cell encodes opponent starting number + color + result (e.g., "5w1", "2b½", "BYE").
 */
export function computeCrosstable(players = [], games = [], upToRound = null) {
  const maxRound = upToRound != null ? Number(upToRound) : Math.max(0, ...games.map(g => Number(g.round) || 0));
  const filteredGames = games.filter(g => (Number(g.round) || 0) <= maxRound);
  const standings = computeStandings(players, filteredGames);
  const byId = new Map(players.map(p => [p.id, p]));
  const rankById = new Map(standings.map(r => [r.player.id, r.rank]));

  const rows = standings.map(r => {
    const pid = r.player.id;
    const roundCells = [];
    for (let rd = 1; rd <= maxRound; rd++) {
      const g = filteredGames.find(x => Number(x.round) === rd && (x.whiteId === pid || x.blackId === pid));
      if (!g) { roundCells.push({ text: '—', result: '', color: '' }); continue; }
      if (g.result === 'bye' || !g.blackId) { roundCells.push({ text: 'BYE', result: '1', color: '' }); continue; }
      const isW = g.whiteId === pid;
      const oppId = isW ? g.blackId : g.whiteId;
      const opp = byId.get(oppId);
      const oppRef = opp?.startNo || rankById.get(oppId) || '?';
      const col = isW ? 'w' : 'b';
      const pts = g.result ? pointsFor(g, isW ? 'w' : 'b') : null;
      let resChar = '';
      if (pts === null) resChar = '?';
      else if (isForfeitResult(g.result)) resChar = pts === 1 ? '1F' : '0F';
      else resChar = pts === 1 ? '1' : (pts === 0.5 ? '½' : '0');
      roundCells.push({ text: `${oppRef}${col}${resChar}`, result: resChar, color: col, oppId });
    }
    return { ...r, roundCells };
  });
  return { maxRound, rows };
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
        if (isForfeitResult(g.result)) res = pts === 1 ? '+' : '-';
        else res = pts === 1 ? '1' : pts === 0.5 ? '=' : '0';
      } else if (g) {
        warnings.push(`Round ${r}: a game of ${p.name} has no result yet`);
      }
      line += '  ' + opp + ' ' + colour + ' ' + res;
    }
    L.push(line);
  }

  return { text: L.join('\r\n') + '\r\n', warnings: [...new Set(warnings)] };
}
