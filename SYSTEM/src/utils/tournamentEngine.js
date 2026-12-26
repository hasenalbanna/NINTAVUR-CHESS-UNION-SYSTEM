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
export const BYE_RESULTS = ['bye', 'half-bye', 'zero-bye'];
export const ALL_GAME_RESULTS = ['1-0', '1/2-1/2', '0-1', '1F-0F', '0F-1F', '0F-0F'];

export function isByeResult(result) {
  return BYE_RESULTS.includes(String(result || '').trim());
}

export function isForfeitResult(result) {
  return FORFEIT_RESULTS.includes(String(result || '').trim());
}

export function isUnplayedResult(result) {
  const r = String(result || '').trim();
  return isByeResult(r) || isForfeitResult(r);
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

/* ------------------------------------------------------------------ */
/* Tournament Arbiters, Organizing Officials & Appeals Committee       */
/* ------------------------------------------------------------------ */
export const ARBITER_TITLE_LEVELS = [
  { key: '', label: 'None' },
  { key: 'NA', label: 'National Arbiter (NA)' },
  { key: 'FA', label: 'FIDE Arbiter (FA)' },
  { key: 'IA', label: 'International Arbiter (IA)' }
];

export const OFFICIAL_ROLE_GROUPS = [
  {
    group: 'Arbiters',
    label: 'Arbiters (Referees)',
    roles: [
      { role: 'Chief Arbiter (CA)', desc: 'Head of all arbiters. Explains rules, approves pairings, settles disputes and signs final results.' },
      { role: 'Deputy Chief Arbiter', desc: 'Assists the Chief Arbiter and takes over when needed.' },
      { role: 'Sector Arbiter', desc: 'Looks after one section or age group.' },
      { role: 'Match / Floor Arbiter', desc: 'Watches games, checks clocks, handles illegal moves and collects results.' },
      { role: 'Pairing Arbiter', desc: 'Enters players and results and prepares each round\'s pairings.' },
      { role: 'Fair Play Officer', desc: 'Prevents cheating, such as hidden phones or outside help.' }
    ]
  },
  {
    group: 'Organizing Officials',
    label: 'Organizing Officials',
    roles: [
      { role: 'Chief Patron / Chief Guest', desc: 'Attends the opening or prize ceremony.' },
      { role: 'Tournament Director', desc: 'Runs the whole event.' },
      { role: 'Chief Organizer', desc: 'Handles the venue, food, equipment and publicity.' },
      { role: 'Secretary', desc: 'Handles registrations, letters and certificates.' },
      { role: 'Treasurer', desc: 'Handles entry fees, expenses and prize money.' },
      { role: 'Volunteer', desc: 'Sets up boards, guides players and keeps the hall quiet.' }
    ]
  },
  {
    group: 'Appeals Committee',
    label: 'Appeals Committee',
    roles: [
      { role: 'Appeals Committee (Main)', desc: 'Main member (usually 3). Reviews written appeals against arbiter decisions.' },
      { role: 'Appeals Committee (Reserve)', desc: 'Reserve member (usually 2) for the Appeals Committee.' }
    ]
  }
];

export function getOfficialGroupForRole(role = '') {
  const r = String(role || '').trim().toLowerCase();
  for (const g of OFFICIAL_ROLE_GROUPS) {
    if (g.roles.some(x => x.role.toLowerCase() === r)) return g.group;
  }
  if (/appeal/.test(r)) return 'Appeals Committee';
  if (/patron|guest|director|organizer|organiser|secretary|treasurer|volunteer/.test(r)) return 'Organizing Officials';
  return 'Arbiters';
}

export function isArbiterRole(role = '') {
  return getOfficialGroupForRole(role) === 'Arbiters';
}

/**
 * Groups added officials strictly by the roles/categories that actually have members.
 * Empty/unadded roles (e.g. Treasurer if none added) are NEVER returned.
 */
export function groupOfficialsByAddedRole(officials = []) {
  const list = (Array.isArray(officials) ? officials : []).filter(a => a && String(a.name || '').trim());
  if (!list.length) return [];

  const roleOrder = new Map();
  let idx = 0;
  for (const g of OFFICIAL_ROLE_GROUPS) {
    for (const r of g.roles) roleOrder.set(r.role.toLowerCase(), idx++);
  }

  const byGroup = new Map();
  for (const item of list) {
    const role = String(item.role || 'Arbiter').trim();
    const group = item.group && ['Arbiters', 'Organizing Officials', 'Appeals Committee'].includes(item.group)
      ? item.group
      : getOfficialGroupForRole(role);
    if (!byGroup.has(group)) byGroup.set(group, new Map());
    const roleMap = byGroup.get(group);
    if (!roleMap.has(role)) roleMap.set(role, []);
    roleMap.get(role).push(item);
  }

  const groupOrder = ['Arbiters', 'Organizing Officials', 'Appeals Committee'];
  const out = [];
  for (const gKey of groupOrder) {
    const roleMap = byGroup.get(gKey);
    if (!roleMap || roleMap.size === 0) continue;
    const gDef = OFFICIAL_ROLE_GROUPS.find(x => x.group === gKey);
    const roles = [...roleMap.entries()]
      .sort(([ra], [rb]) => (roleOrder.get(ra.toLowerCase()) ?? 999) - (roleOrder.get(rb.toLowerCase()) ?? 999))
      .map(([role, members]) => ({ role, members }));
    out.push({ group: gKey, label: gDef ? gDef.label : gKey, roles });
  }
  return out;
}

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
    case 'half-bye': return side === 'w' ? 0.5 : 0;
    case 'zero-bye': return 0;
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

export function computeStandings(players, games, opts = {}) {
  const c07Virtual = opts.c07Virtual !== false;
  const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const info = new Map(players.map(p => [p.id, {
    player: p,
    points: 0, wins: 0, draws: 0, losses: 0, blackWins: 0,
    played: 0, byes: 0, forfeits: 0,
    opps: [], directGames: new Map(), unplayedRounds: [],
    oppRtgSum: 0, oppRtgCount: 0, ratedPts: 0,
    roundPts: new Map(), unplayedScoreAdj: 0
  }]));

  for (const g of games) {
    if (!g.result) continue;
    const w = info.get(g.whiteId);
    if (isByeResult(g.result)) {
      if (w) {
        const bp = pointsFor(g, 'w');
        w.points += bp;
        w.byes += 1;
        w.roundPts.set(g.round, (w.roundPts.get(g.round) || 0) + bp);
        w.unplayedRounds.push({ round: Number(g.round) || 1, score: bp, kind: g.result });
        w.unplayedScoreAdj += (0.5 - bp);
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
      w.unplayedRounds.push({ round: Number(g.round) || 1, score: pw, kind: g.result });
      b.unplayedRounds.push({ round: Number(g.round) || 1, score: pb, kind: g.result });
      w.unplayedScoreAdj += (0.5 - pw);
      b.unplayedScoreAdj += (0.5 - pb);
    }

    if (g.result === '0F-0F') { w.losses++; b.losses++; }
    else if (pw === 1) { w.wins++; b.losses++; }
    else if (pb === 1) { b.wins++; w.losses++; if (!isForf) b.blackWins++; }
    else { w.draws++; b.draws++; }

    if (!isForf) {
      w.opps.push({ id: b.player.id, score: pw, played: true });
      b.opps.push({ id: w.player.id, score: pb, played: true });
    } else {
      w.opps.push({ id: b.player.id, score: pw, played: false });
      b.opps.push({ id: w.player.id, score: pb, played: false });
    }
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
    // Calculate Buchholz components per modern FIDE C.07 (2024/2026):
    // - Played games use each opponent's actual score (1F/bye=+1, half-bye=+0.5, 0F=0 per Art. 16.3).
    // - Player's own unplayed rounds (byes & forfeits) use the FIDE C.07 Dummy Opponent = player's own final score (r.points).
    const bhValues = [];
    const rawOppPts = [];
    for (const o of r.opps) {
      const opp = info.get(o.id);
      if (!opp) continue;
      rawOppPts.push(round2(opp.points));
      if (o.played) {
        bhValues.push(round2(opp.points));
      }
    }
    if (c07Virtual) {
      for (let u = 0; u < r.unplayedRounds.length; u++) {
        bhValues.push(r.points);
      }
    } else {
      for (const o of r.opps) {
        if (!o.played) bhValues.push(round2(info.get(o.id)?.points || 0));
      }
    }
    bhValues.sort((a, b) => a - b);
    const bhRaw = bhValues.reduce((s, x) => s + x, 0);
    r.oppScoresSorted = rawOppPts.sort((a, b) => a - b);
    r.buchholz = round2(bhRaw);
    r.buchholzCut1 = bhValues.length >= 1 ? round2(bhRaw - bhValues[0]) : 0;
    r.hasVirtualOpp = r.unplayedRounds.length > 0;
    r.sonneborn = round2(r.opps.reduce((s, o) => s + (o.played ? o.score * (info.get(o.id)?.points || 0) : 0), 0));
    r.directEncounter = 0;
    r.deApplicable = false;

    // Progressive / cumulative score (sum of running score after each round)
    let cum = 0, prog = 0;
    for (let rd = 1; rd <= maxPlayedRound; rd++) {
      cum += r.roundPts.get(rd) || 0;
      prog += cum;
    }
    r.progressive = round2(prog);

    // Performance Rating (Rp) from played OTB games only; show null ("—") when 0 OTB points scored
    if (r.oppRtgCount > 0 && r.ratedPts > 0) {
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

  // Official tiebreak order: Pts -> DE -> BH-1 -> BH -> SB -> Wins -> (optional BW) -> Rating -> Start No.
  const useBW = Boolean(opts.includeBlackWins);
  const cmpDE = (a, b) => (a.points === b.points && a.deApplicable && b.deApplicable) ? (b.directEncounter - a.directEncounter) : 0;
  rows.sort((a, b) =>
    (b.points - a.points) ||
    cmpDE(a, b) ||
    (b.buchholzCut1 - a.buchholzCut1) ||
    (b.buchholz - a.buchholz) ||
    (b.sonneborn - a.sonneborn) ||
    (b.wins - a.wins) ||
    (useBW ? (b.blackWins - a.blackWins) : 0) ||
    ((b.player.rating || b.player.ratingBefore || 0) - (a.player.rating || a.player.ratingBefore || 0)) ||
    ((a.player.startNo || 0) - (b.player.startNo || 0))
  );

  const isExactCoreTie = (a, b) => (
    a.points === b.points &&
    ((a.deApplicable && b.deApplicable) ? a.directEncounter === b.directEncounter : true) &&
    a.buchholzCut1 === b.buchholzCut1 &&
    a.buchholz === b.buchholz &&
    a.sonneborn === b.sonneborn &&
    a.wins === b.wins &&
    (!useBW || a.blackWins === b.blackWins)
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
    else if (useBW && prev.blackWins !== r.blackWins) r.tiebreakReason = 'BW';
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
    if (isByeResult(g.result)) {
      if (w) {
        if (g.result === 'bye') w.hadBye = true;
        w.points += pointsFor(g, 'w');
      }
      continue;
    }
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

function wouldMake3Same(colors, col) {
  return colors.length >= 2 && colors[colors.length - 1] === col && colors[colors.length - 2] === col;
}

function pickColors(a, b, hist) {
  const ca = hist.get(a.id).colors;
  const cb = hist.get(b.id).colors;
  // Strongly avoid 3 of the same color in a row first
  const a3W = wouldMake3Same(ca, 'w'), a3B = wouldMake3Same(ca, 'b');
  const b3W = wouldMake3Same(cb, 'w'), b3B = wouldMake3Same(cb, 'b');
  if ((a3W || b3B) && !(a3B || b3W)) return [b, a];
  if ((a3B || b3W) && !(a3W || b3B)) return [a, b];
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

export function generateSwissRound(players, games, roundNo, opts = {}) {
  const warnings = [];
  const hist = buildHistory(players, games);
  const reqByes = opts.requestedByes && typeof opts.requestedByes === 'object' ? opts.requestedByes : {};
  const requestedPairings = [];
  const active = [];
  for (const p of players) {
    if (p.withdrawn) continue;
    const rb = reqByes[p.id];
    if (rb === 'half-bye' || rb === 'zero-bye') {
      requestedPairings.push({ round: roundNo, board: 0, whiteId: p.id, blackId: null, result: rb });
    } else {
      active.push(p);
    }
  }
  if (active.length < 2 && requestedPairings.length === 0) return { pairings: [], warnings: ['At least 2 active players are needed.'] };
  if (active.length === 1) {
    requestedPairings.push({ round: roundNo, board: 1, whiteId: active[0].id, blackId: null, result: 'bye' });
    return { pairings: requestedPairings.map((pr, i) => ({ ...pr, board: i + 1 })), warnings: ['Only 1 active player left to pair — assigned a pairing bye.'] };
  }
  if (active.length === 0) {
    return { pairings: requestedPairings.map((pr, i) => ({ ...pr, board: i + 1 })), warnings: [] };
  }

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

  const pairings = pairs.map(([w, b], i) => {
    if (wouldMake3Same(hist.get(w.id).colors, 'w')) warnings.push(`Color warning: ${w.name} gets White 3 times in a row.`);
    if (wouldMake3Same(hist.get(b.id).colors, 'b')) warnings.push(`Color warning: ${b.name} gets Black 3 times in a row.`);
    return { round: roundNo, board: i + 1, whiteId: w.id, blackId: b.id, result: '' };
  });
  if (byeId) pairings.push({ round: roundNo, board: pairings.length + 1, whiteId: byeId, blackId: null, result: 'bye' });
  for (const rb of requestedPairings) pairings.push({ ...rb, board: pairings.length + 1 });
  return { pairings, warnings };
}

/* ------------------------------------------------------------------ */
/* Round Robin (Berger / Circle Method) for small groups (4-7 players) */
/* ------------------------------------------------------------------ */
export function roundRobinTotalRounds(playerCount) {
  const n = Math.max(0, Math.floor(Number(playerCount) || 0));
  if (n < 2) return 0;
  return n % 2 === 0 ? n - 1 : n;
}

export function generateRoundRobinRound(players, roundNo) {
  const active = [...players].filter(p => !p.withdrawn).sort((a, b) => (a.startNo || 0) - (b.startNo || 0));
  if (active.length < 2) return { pairings: [], warnings: ['At least 2 active players are needed for Round Robin.'] };
  const list = [...active];
  if (list.length % 2 === 1) list.push(null); // bye placeholder
  const n = list.length;
  const totalRds = n - 1;
  const rIdx = ((Math.max(1, Number(roundNo) || 1) - 1) % totalRds);
  const rotated = [list[0], ...list.slice(1).map((_, i) => list[1 + ((i - rIdx + (n - 1)) % (n - 1))])];
  const pairings = [];
  const byeOut = [];
  for (let i = 0; i < n / 2; i++) {
    const a = rotated[i], b = rotated[n - 1 - i];
    if (!a && !b) continue;
    if (!a || !b) {
      const solo = a || b;
      byeOut.push({ round: roundNo, board: 0, whiteId: solo.id, blackId: null, result: 'bye' });
      continue;
    }
    const flip = (i === 0 && rIdx % 2 === 1) || (i > 0 && i % 2 === 1);
    const [w, blk] = flip ? [b, a] : [a, b];
    pairings.push({ round: roundNo, board: pairings.length + 1, whiteId: w.id, blackId: blk.id, result: '' });
  }
  for (const bo of byeOut) pairings.push({ ...bo, board: pairings.length + 1 });
  return { pairings, warnings: [] };
}

/* ------------------------------------------------------------------ */
/* Intra-tournament duplicate detection & safe merge validation        */
/* ------------------------------------------------------------------ */
export function findIntraTournamentDuplicates(players = []) {
  const pairs = [];
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const reasons = [];
      let score = 0;
      const af = String(a.fideId || '').replace(/\D/g, ''), bf = String(b.fideId || '').replace(/\D/g, '');
      if (af && bf && af === bf) { score += 100; reasons.push('Same FIDE ID'); }
      const ae = String(a.email || '').trim().toLowerCase(), be = String(b.email || '').trim().toLowerCase();
      if (ae && be && ae === be) { score += 90; reasons.push('Same Email'); }
      const an = normalizeMatchName(a.name), bn = normalizeMatchName(b.name);
      if (an && bn) {
        if (an === bn) { score += 85; reasons.push('Exact Name'); }
        else if (Math.min(an.length, bn.length) >= 5 && (an.includes(bn) || bn.includes(an))) { score += 55; reasons.push('Similar Name'); }
      }
      const ap = normalizeMatchPhone(a.phone), bp = normalizeMatchPhone(b.phone);
      if (ap && ap.length >= 7 && bp && ap === bp) {
        // Note: siblings often share a phone — only flag alongside similar name or warn explicitly
        if (score >= 55) { score += 25; reasons.push('Same Phone'); }
      }
      if (score >= 55) pairs.push({ a, b, score, reasons });
    }
  }
  return pairs.sort((x, y) => y.score - x.score);
}

export function canMergeTournamentPlayers(games = [], keepId, dropId) {
  if (!keepId || !dropId || keepId === dropId) return { ok: false, reason: 'Select two different players.' };
  const keepRounds = new Set();
  const dropRounds = new Set();
  for (const g of games) {
    const hasK = g.whiteId === keepId || g.blackId === keepId;
    const hasD = g.whiteId === dropId || g.blackId === dropId;
    if (hasK && hasD) return { ok: false, reason: `Cannot merge: they already played each other in Round ${g.round}.` };
    if (hasK) keepRounds.add(g.round);
    if (hasD) dropRounds.add(g.round);
  }
  for (const rd of keepRounds) {
    if (dropRounds.has(rd)) return { ok: false, reason: `Cannot merge: both were paired in Round ${rd}.` };
  }
  return { ok: true, reason: '' };
}

/* ------------------------------------------------------------------ */
/* Strict Age Category DOB / Birth-Year Ranges (Under 1 .. Under 22)   */
/* ------------------------------------------------------------------ */
export const UNDER_AGE_OPTIONS = [
  ...Array.from({ length: 22 }, (_, i) => `Under ${i + 1}`),
  'Open'
];

export const DEFAULT_CATEGORY_RANGES = [
  { name: 'Under 9', fromYear: 2017, toYear: '', from: '2017-01-01', to: '' },
  { name: 'Under 11', fromYear: 2015, toYear: 2016, from: '2015-01-01', to: '2016-12-31' },
  { name: 'Under 13', fromYear: 2013, toYear: 2014, from: '2013-01-01', to: '2014-12-31' },
  { name: 'Open', fromYear: '', toYear: '', from: '', to: '' }
];

export function extractBirthYear(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  const m = s.match(/\b((?:19|20)\d{2})\b/);
  return m ? Number(m[1]) : null;
}

export function normalizeCategoryRanges(ranges = []) {
  if (!Array.isArray(ranges)) return [];
  const out = [];
  const seen = new Set();
  for (const r of ranges) {
    const name = String(r?.name || '').trim().slice(0, 32);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    let fromStr = String(r?.from || '').trim().slice(0, 10);
    let toStr = String(r?.to || '').trim().slice(0, 10);
    let fromYear = r?.fromYear !== undefined && r?.fromYear !== '' && r?.fromYear !== null
      ? Number(r.fromYear)
      : extractBirthYear(fromStr);
    let toYear = r?.toYear !== undefined && r?.toYear !== '' && r?.toYear !== null
      ? Number(r.toYear)
      : extractBirthYear(toStr);

    if (!Number.isFinite(fromYear) || fromYear < 1900 || fromYear > 2100) fromYear = null;
    if (!Number.isFinite(toYear) || toYear < 1900 || toYear > 2100) toYear = null;
    if (fromYear && toYear && fromYear > toYear) {
      const tmp = fromYear; fromYear = toYear; toYear = tmp;
      const tmpS = fromStr; fromStr = toStr; toStr = tmpS;
    }

    const from = /^\d{4}-\d{2}-\d{2}$/.test(fromStr) ? fromStr : (fromYear ? `${fromYear}-01-01` : '');
    const to = /^\d{4}-\d{2}-\d{2}$/.test(toStr) ? toStr : (toYear ? `${toYear}-12-31` : '');
    out.push({
      name,
      fromYear: fromYear || '',
      toYear: toYear || '',
      from,
      to
    });
  }
  return out;
}

export function formatCategoryRangeLabel(range) {
  if (!range) return '';
  const name = String(range.name || '').trim();
  if (/^open$/i.test(name) && !range.fromYear && !range.toYear && !range.from && !range.to) {
    return 'All ages (Open)';
  }
  const fy = range.fromYear || extractBirthYear(range.from);
  const ty = range.toYear || extractBirthYear(range.to);
  if (fy && ty) return fy === ty ? `Born ${fy}` : `Born ${fy} – ${ty}`;
  if (fy && !ty) return `Born ${fy} or later`;
  if (!fy && ty) return `Born ${ty} or earlier`;
  return 'All ages';
}

export function deriveCategoryFromRanges(birthDate, ranges = []) {
  const norm = normalizeCategoryRanges(ranges);
  if (!norm.length) return '';
  const raw = String(birthDate || '').trim();
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(raw.slice(0, 10)) ? raw.slice(0, 10) : '';
  const birthYear = extractBirthYear(raw);
  if (!dob && !birthYear) return '';

  for (const r of norm) {
    if (/^open$/i.test(r.name)) continue;
    if (!r.from && !r.to && !r.fromYear && !r.toYear) continue;
    if (dob && r.from && r.to) {
      if (dob >= r.from && dob <= r.to) return r.name;
      continue;
    }
    if (dob && r.from && !r.to) {
      if (dob >= r.from) return r.name;
      continue;
    }
    if (dob && !r.from && r.to) {
      if (dob <= r.to) return r.name;
      continue;
    }
    if (birthYear) {
      const fy = Number(r.fromYear) || extractBirthYear(r.from);
      const ty = Number(r.toYear) || extractBirthYear(r.to);
      if (fy && birthYear < fy) continue;
      if (ty && birthYear > ty) continue;
      return r.name;
    }
  }
  const openDef = norm.find(r => /^open$/i.test(r.name));
  return openDef ? openDef.name : '';
}

export function getConfiguredCategories(tournament = {}, players = []) {
  const out = [];
  const seen = new Set();
  const add = (c) => {
    const s = String(c || '').trim();
    if (!s || seen.has(s.toLowerCase())) return;
    seen.add(s.toLowerCase());
    out.push(s);
  };
  const ranges = normalizeCategoryRanges(tournament?.categoryRanges || []);
  for (const r of ranges) add(r.name);
  for (const c of (Array.isArray(tournament?.categories) ? tournament.categories : [])) add(c);
  for (const p of (Array.isArray(players) ? players : [])) add(p?.category);
  return out.length ? out : ['Open'];
}

export function buildAwardsForCategories(categoryRanges = [], existingAwards = []) {
  const ranges = normalizeCategoryRanges(categoryRanges);
  const existing = Array.isArray(existingAwards) && existingAwards.length
    ? existingAwards.map(a => ({ ...a }))
    : DEFAULT_AWARDS.map(a => ({ ...a }));
  let nextPriority = existing.reduce((m, a) => Math.max(m, Number(a?.priority) || 0), 0) + 1;
  const hasCatPrize = (catName) => existing.some(a =>
    String(a?.category || '').trim().toLowerCase() === String(catName || '').trim().toLowerCase() &&
    (!a?.gender || a.gender === 'ALL') &&
    !a?.manualPlayerId
  );
  const colors = ['gold', 'silver', 'bronze'];
  const ordinals = ['1st', '2nd', '3rd'];
  for (const r of ranges) {
    if (/^open$/i.test(r.name)) continue;
    if (hasCatPrize(r.name)) continue;
    for (let p = 1; p <= 3; p++) {
      existing.push({
        id: `aw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${p}`,
        place: p,
        priority: nextPriority++,
        label: `${ordinals[p - 1]} Place · ${r.name}`,
        color: colors[p - 1],
        scope: 'category',
        category: r.name,
        gender: 'ALL',
        awardType: 'medal',
        manualPlayerId: ''
      });
    }
  }
  return existing;
}

export function checkCategoryAttention(players = [], ranges = [], mode = 'open') {
  if (mode !== 'category') return [];
  const validCats = new Set((ranges || []).map(r => String(r?.name || r || '').trim()).filter(Boolean));
  const out = [];
  for (const p of players) {
    if (p.withdrawn) continue;
    const hasDob = /^\d{4}-\d{2}-\d{2}$/.test(String(p.birthDate || '').trim());
    const cat = String(p.category || '').trim();
    if (!hasDob && !p.categoryOverrideReason) out.push({ player: p, issue: 'Missing DOB' });
    else if (validCats.size && !validCats.has(cat) && !p.categoryOverrideReason) out.push({ player: p, issue: `Unmatched category "${cat || 'empty'}"` });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Automatic Tournament Health & Pre-Round / Pre-Publish Audit         */
/* Runs automatically for EVERY tournament to catch mistakes early!    */
/* ------------------------------------------------------------------ */
export function auditTournamentHealth(tournament = {}, players = [], games = [], existingMembers = [], draftPlayers = null) {
  const activeList = Array.isArray(draftPlayers) ? draftPlayers : (players || []);
  const blockers = [];
  const warnings = [];
  const roundStarted = (Number(tournament?.currentRound) || 0) > 0;

  // 1. Duplicate players INSIDE this tournament (blocks Round 1; warns loudly if already started)
  const intraDups = findIntraTournamentDuplicates(activeList);
  if (intraDups.length > 0) {
    const names = intraDups.slice(0, 4).map(d => `#${d.a.startNo || '?'} & #${d.b.startNo || '?'} ${d.a.name}`).join('; ');
    const item = {
      code: 'DUPLICATE_PLAYERS',
      title: `${intraDups.length} Duplicate Player Pair${intraDups.length > 1 ? 's' : ''} Detected`,
      detail: `${names}${intraDups.length > 4 ? ` (+${intraDups.length - 4} more)` : ''}. Merge or delete duplicates before pairing.`,
      count: intraDups.length,
      pairs: intraDups,
      fixTab: 'players'
    };
    if (!roundStarted) blockers.push(item);
    else warnings.push({ ...item, title: `${intraDups.length} Duplicate Player Pair${intraDups.length > 1 ? 's' : ''} Inside Running Event` });
  }

  // 2. Unsaved draft players before Round 1
  if (!roundStarted && Array.isArray(draftPlayers)) {
    const hasTmp = draftPlayers.some(p => String(p.id || '').startsWith('tmp-'));
    if (hasTmp || draftPlayers.length !== (players || []).length) {
      blockers.push({
        code: 'UNSAVED_PLAYERS',
        title: 'Unsaved Player Changes',
        detail: `You have ${draftPlayers.length} players in draft (${(players || []).length} saved in Cloud D1). Click "Save Players to Cloud" first.`,
        count: Math.abs(draftPlayers.length - (players || []).length) || 1,
        fixTab: 'players'
      });
    }
  }

  // 3. Missing DOB / unmatched category in Age Category mode
  const ranges = tournament?.categoryRanges?.length ? tournament.categoryRanges : (tournament?.categories || []);
  const catIssues = checkCategoryAttention(activeList, ranges, tournament?.tournamentMode || 'open');
  if (catIssues.length > 0) {
    const item = {
      code: 'CATEGORY_ATTENTION',
      title: `${catIssues.length} Player${catIssues.length > 1 ? 's' : ''} Missing DOB / Category`,
      detail: catIssues.slice(0, 4).map(x => `${x.player.name} (${x.issue})`).join(', '),
      count: catIssues.length,
      fixTab: 'players'
    };
    if (!roundStarted) blockers.push(item);
    else warnings.push(item);
  }

  // 4. Unlinked NCU system members (prevents creating duplicate rating profiles)
  const takenSids = new Set(activeList.map(p => p.studentId).filter(Boolean));
  const unlinked = activeList
    .filter(p => !p.studentId)
    .map(p => ({ player: p, matches: findDuplicateCandidates(p, existingMembers, 1) }))
    .filter(x => x.matches.length > 0 && !takenSids.has(x.matches[0].member.id));
  if (unlinked.length > 0) {
    warnings.push({
      code: 'UNLINKED_MEMBERS',
      title: `${unlinked.length} Player${unlinked.length > 1 ? 's' : ''} Match Existing NCU Profiles`,
      detail: `${unlinked.slice(0, 3).map(x => x.player.name).join(', ')}${unlinked.length > 3 ? ` (+${unlinked.length - 3} more)` : ''}. Link/Merge so their NCU rating updates properly.`,
      count: unlinked.length,
      fixTab: 'players'
    });
  }

  // 5. Missing Gender when Women's prizes exist
  const hasWomenPrize = (tournament?.awards || []).some(a => normalizeGender(a?.gender) === 'F');
  const missingGender = activeList.filter(p => !normalizeGender(p.gender));
  if (hasWomenPrize && missingGender.length > 0) {
    warnings.push({
      code: 'MISSING_GENDER',
      title: `${missingGender.length} Player${missingGender.length > 1 ? 's' : ''} Missing Gender (M / F)`,
      detail: `Women's prizes are configured, so set Gender on players before awarding prizes.`,
      count: missingGender.length,
      fixTab: 'players'
    });
  }

  // 6. Live standings integrity checks (exact Top-3 TIE & 0-win players on >=1.5 pts)
  if (roundStarted && (games || []).length > 0) {
    const st = computeStandings(players, games, {
      includeBlackWins: Boolean(tournament?.tiebreakIncludeBW),
      c07Virtual: tournament?.c07Virtual !== false
    });
    const topTies = st.filter(r => r.rank <= 3 && r.exactTie);
    if (topTies.length > 0) {
      warnings.push({
        code: 'EXACT_TOP_TIE',
        title: `Exact Tie in Top 3 (${topTies.map(r => r.player.name).join(' & ')})`,
        detail: `Level on every tiebreak — decide by play-off or shared prize before awarding trophies.`,
        count: topTies.length,
        fixTab: 'standings'
      });
    }
    const zeroWinHigh = st.filter(r => r.points >= 1.5 && r.wins === 0);
    if (zeroWinHigh.length > 0) {
      warnings.push({
        code: 'ZERO_WIN_HIGH_PTS',
        title: `${zeroWinHigh.length} Player${zeroWinHigh.length > 1 ? 's' : ''} with ≥1.5 pts & 0 Wins`,
        detail: `${zeroWinHigh.slice(0, 3).map(r => `${r.player.name} (${r.points})`).join(', ')} — verify draws/byes in Pairings.`,
        count: zeroWinHigh.length,
        fixTab: 'rounds'
      });
    }
  }

  return { ok: blockers.length === 0 && warnings.length === 0, blockers, warnings };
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
    if (!g.result || isByeResult(g.result) || isForfeitResult(g.result)) continue;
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
    const isBye = isByeResult(g.result) || !g.blackId;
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
    if (isBye) resultLabel = g.result === 'half-bye' ? '½ (BYE)' : (g.result === 'zero-bye' ? '0 (BYE)' : '1 (BYE)');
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
  const perfRating = (avgOppRating !== null && ratedPts > 0)
    ? (ratedPts === oppRtgCount ? avgOppRating + 800 : Math.max(MIN_RATING, avgOppRating + perfDp(ratedScoreRatio)))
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
      if (isByeResult(g.result) || !g.blackId) {
        roundCells.push({ text: g.result === 'half-bye' ? '½BYE' : (g.result === 'zero-bye' ? '0BYE' : 'BYE'), result: g.result === 'half-bye' ? '½' : (g.result === 'zero-bye' ? '0' : '1'), color: '' });
        continue;
      }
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
