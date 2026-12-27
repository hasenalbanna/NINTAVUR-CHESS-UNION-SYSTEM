// ==========================================================================
// NCU TOURNAMENTS — EXCEL (.XLSX) EXPORTER FOR RANKING LIST & PER-ROUND PAIRINGS
// Used by both Admin Console (Print & Export modal, Standings, Pairings)
// and Public Live Results (#/live).
// ==========================================================================
import {
  computeStandings,
  computePrizeAssignments,
  computeCrosstable,
  getConfiguredCategories,
  normalizeGender
} from './tournamentEngine.js';

function safeSheetName(raw, fallback = 'Sheet') {
  const cleaned = String(raw || fallback)
    .replace(/[\\/*?:[\]]/g, '')
    .trim()
    .slice(0, 31);
  return cleaned || fallback;
}

function safeFileBase(name) {
  return String(name || 'NCU_Tournament').replace(/[^\w-]+/g, '_');
}

function buildRankingRows(standings, awardsMap, { categoryFilter = 'ALL', genderFilter = 'ALL', includeDob = false } = {}) {
  const gNorm = normalizeGender(genderFilter);
  const filtered = standings.filter(r => {
    if (categoryFilter && categoryFilter !== 'ALL' && (String(r.player.category || 'Open').trim() || 'Open') !== categoryFilter) return false;
    if (gNorm && normalizeGender(r.player.gender) !== gNorm) return false;
    return true;
  });
  return filtered.map((r, idx) => {
    const aw = (awardsMap.get(r.player.id) || []).map(a => a.label).join(' / ');
    return {
      Rank: categoryFilter !== 'ALL' || gNorm ? idx + 1 : r.rank,
      Open_Rk: r.rank,
      SNo: r.player.startNo || '',
      Name: r.player.name,
      ...(includeDob ? { DOB: r.player.birthDate || '' } : {}),
      Gender: normalizeGender(r.player.gender) || '',
      Category: r.player.category || 'Open',
      Cat_Rank: r.catRank,
      School_Club: r.player.club || 'NCU',
      FIDE_ID: r.player.fideId || '',
      Pts: r.points,
      DE: r.deApplicable ? r.directEncounter : '',
      BH_Cut1: r.buchholzCut1,
      BH: r.buchholz,
      SB: r.sonneborn,
      Wins: r.wins,
      Black_Wins: r.blackWins || 0,
      Rp: r.perfRating ?? '',
      Exact_Tie: r.exactTie ? 'TIE' : '',
      Prize: aw,
      NCU_Rating: r.player.ratingAfter ?? r.player.ratingBefore ?? 1200
    };
  });
}

function buildRoundPairingRows(players, games, roundNo, { categoryFilter = 'ALL' } = {}) {
  const byId = new Map((players || []).map(p => [p.id, p]));
  const prior = computeStandings(players || [], (games || []).filter(g => (Number(g.round) || 0) < roundNo));
  const ptsBefore = new Map(prior.map(r => [r.player.id, r.points]));

  const roundGames = (games || [])
    .filter(g => Number(g.round) === Number(roundNo))
    .filter(g => {
      if (!categoryFilter || categoryFilter === 'ALL') return true;
      const gCat = g.category || byId.get(g.whiteId)?.category || 'Open';
      return gCat === categoryFilter;
    })
    .sort((a, b) => (Number(a.board) || 0) - (Number(b.board) || 0));

  const pairedIds = new Set();
  const rows = roundGames.map(g => {
    const w = byId.get(g.whiteId);
    const b = g.blackId ? byId.get(g.blackId) : null;
    if (g.whiteId) pairedIds.add(g.whiteId);
    if (g.blackId) pairedIds.add(g.blackId);
    const resLabel = g.result === 'bye'
      ? '1 - 0 (BYE)'
      : g.result === 'half-bye'
        ? '½ (Req. Bye)'
        : g.result === 'zero-bye'
          ? '0 (Req. Bye)'
          : (g.result || 'Pending');
    return {
      Board: g.board,
      White_No: w?.startNo || '',
      White_Name: w?.name || '',
      White_Cat: w?.category || 'Open',
      White_Pts: w ? (ptsBefore.get(w.id) ?? 0) : '',
      Result: resLabel,
      Black_Pts: b ? (ptsBefore.get(b.id) ?? 0) : '',
      Black_Name: b ? b.name : 'BYE',
      Black_Cat: b ? (b.category || 'Open') : '',
      Black_No: b?.startNo || '',
      Category: g.category || w?.category || 'Open'
    };
  });

  // Append Not Paired players (absent / withdrawn) clearly below the round pairings
  const notPaired = (players || [])
    .filter(p => !pairedIds.has(p.id))
    .filter(p => !categoryFilter || categoryFilter === 'ALL' || (p.category || 'Open') === categoryFilter)
    .sort((a, b) => (a.startNo || 0) - (b.startNo || 0));

  if (notPaired.length > 0) {
    rows.push({
      Board: '', White_No: '', White_Name: '--- NOT PAIRED ---', White_Cat: '', White_Pts: '',
      Result: '', Black_Pts: '', Black_Name: '', Black_Cat: '', Black_No: '', Category: ''
    });
    for (const p of notPaired) {
      rows.push({
        Board: '—',
        White_No: p.startNo || '',
        White_Name: p.name,
        White_Cat: p.category || 'Open',
        White_Pts: ptsBefore.get(p.id) ?? 0,
        Result: p.withdrawn ? 'Not paired (Absent / 0F)' : 'Not paired',
        Black_Pts: '',
        Black_Name: '',
        Black_Cat: '',
        Black_No: '',
        Category: p.category || 'Open'
      });
    }
  }
  return rows;
}

export async function exportRankingListExcel(tournament, players, games, opts = {}) {
  const XLSX = await import('xlsx');
  const { categoryFilter = 'ALL', genderFilter = 'ALL', upToRound = 0, includeDob = false } = opts;
  const activeGames = upToRound > 0 ? (games || []).filter(g => (Number(g.round) || 0) <= upToRound) : (games || []);
  const tbOpts = {
    includeBlackWins: Boolean(tournament?.tiebreakIncludeBW),
    c07Virtual: tournament?.c07Virtual !== false
  };
  const standings = computeStandings(players || [], activeGames, tbOpts);
  const onePrize = tournament?.onePrizePerPlayer !== undefined ? Boolean(tournament.onePrizePerPlayer) : true;
  const { awardsMap } = computePrizeAssignments(standings, tournament?.awards, tournament?.tournamentMode, { onePrizePerPlayer: onePrize });

  const wb = XLSX.utils.book_new();
  const mainRows = buildRankingRows(standings, awardsMap, { categoryFilter, genderFilter, includeDob });
  const mainName = upToRound > 0 ? `Ranking_After_Rd${upToRound}` : 'Ranking_List';
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mainRows), safeSheetName(mainName));

  // If exporting All Categories, also include one sheet per age category
  if (categoryFilter === 'ALL' && !normalizeGender(genderFilter)) {
    const cats = getConfiguredCategories(tournament, players);
    const usedNames = new Set([safeSheetName(mainName)]);
    for (const cat of cats) {
      if (/^open$/i.test(cat)) continue;
      const catRows = buildRankingRows(standings, awardsMap, { categoryFilter: cat, includeDob });
      if (!catRows.length) continue;
      const sn = safeSheetName(cat);
      if (usedNames.has(sn)) continue;
      usedNames.add(sn);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(catRows), sn);
    }
  }

  const dobTag = includeDob ? '_DOB_Prizes' : '';
  const suffix = upToRound > 0 ? `_Ranking${dobTag}_Rd${upToRound}` : `_Ranking${dobTag}`;
  XLSX.writeFile(wb, `${safeFileBase(tournament?.name)}${suffix}.xlsx`);
}

export async function exportRoundPairingsExcel(tournament, players, games, roundNo, opts = {}) {
  const XLSX = await import('xlsx');
  const { categoryFilter = 'ALL' } = opts;
  const rows = buildRoundPairingRows(players || [], games || [], roundNo, { categoryFilter });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), safeSheetName(`Round_${roundNo}_Pairings`));
  XLSX.writeFile(wb, `${safeFileBase(tournament?.name)}_Round_${roundNo}_Pairings.xlsx`);
}

export async function exportFullTournamentExcel(tournament, players, games, opts = {}) {
  const XLSX = await import('xlsx');
  const { categoryFilter = 'ALL', genderFilter = 'ALL' } = opts;
  const tbOpts = {
    includeBlackWins: Boolean(tournament?.tiebreakIncludeBW),
    c07Virtual: tournament?.c07Virtual !== false
  };
  const standings = computeStandings(players || [], games || [], tbOpts);
  const onePrize = tournament?.onePrizePerPlayer !== undefined ? Boolean(tournament.onePrizePerPlayer) : true;
  const { awardsMap, assignments } = computePrizeAssignments(standings, tournament?.awards, tournament?.tournamentMode, { onePrizePerPlayer: onePrize });
  const { rows: ctRows, maxRound } = computeCrosstable(players || [], games || [], tournament?.currentRound || 0);

  const wb = XLSX.utils.book_new();

  // 1. Ranking List
  const rankRows = buildRankingRows(standings, awardsMap, { categoryFilter, genderFilter });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rankRows), 'Ranking_List');

  // 2. One dedicated Pairings sheet for EACH round!
  const totalRounds = Math.max(Number(tournament?.currentRound) || 0, maxRound || 0);
  for (let rd = 1; rd <= totalRounds; rd++) {
    const pRows = buildRoundPairingRows(players || [], games || [], rd, { categoryFilter });
    if (pRows.length) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pRows), safeSheetName(`Round_${rd}_Pairings`));
    }
  }

  // 3. Starting Rank
  const startRows = [...(players || [])].sort((a, b) => (a.startNo || 0) - (b.startNo || 0)).map(p => ({
    No: p.startNo || '',
    Name: p.name,
    Gender: normalizeGender(p.gender) || '',
    Category: p.category || 'Open',
    FIDE_ID: p.fideId || '',
    NCU_Rating: p.ratingBefore || 1200,
    School_Club: p.club || 'NCU'
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(startRows), 'Starting_Rank');

  // 4. Crosstable
  if (ctRows.length && totalRounds > 0) {
    const ctSheet = ctRows.map(r => {
      const obj = { Rank: r.rank, SNo: r.player.startNo || '', Name: r.player.name, Cat: r.player.category || 'Open', Rtg: r.player.ratingBefore || 1200 };
      for (let i = 0; i < totalRounds; i++) obj[`R${i + 1}`] = r.roundCells[i]?.text || '';
      obj.Pts = r.points;
      obj.BH_Cut1 = r.buchholzCut1 ?? '';
      obj.BH = r.buchholz;
      obj.SB = r.sonneborn;
      return obj;
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ctSheet), 'Crosstable');
  }

  // 5. Prize List
  if (assignments.length) {
    const prizeRows = assignments.map(a => ({
      Ord: a.priority,
      Prize: a.label,
      Category: a.category || 'Overall',
      Award: a.awardType || 'trophy',
      Winner: a.winner ? a.winner.player.name : 'Not awarded',
      Open_Rk: a.winner ? a.winner.rank : '',
      Pts: a.winner ? a.winner.points : ''
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prizeRows), 'Prize_List');
  }

  XLSX.writeFile(wb, `${safeFileBase(tournament?.name)}_Ranking_and_Pairings.xlsx`);
}
