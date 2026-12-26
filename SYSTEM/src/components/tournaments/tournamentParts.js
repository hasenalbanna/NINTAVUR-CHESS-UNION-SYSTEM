import { computeStandings, computeAwardWinners, getAwardColorSpec, isForfeitResult, isByeResult, getForfeitAbsentIds, getAllForfeitAbsentSet, isFemalePlayer, normalizeGender, groupOfficialsByAddedRole } from '../../utils/tournamentEngine.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export const RESULT_LABEL = { '1-0': '1–0', '1/2-1/2': '½–½', '0-1': '0–1', '1F-0F': '1F–0F', '0F-1F': '0F–1F', '0F-0F': '0F–0F' };
export const RESULT_SHORT = { '1-0': '1–0', '1/2-1/2': '½', '0-1': '0–1', '1F-0F': '1F–0F', '0F-1F': '0F–1F', '0F-0F': '0F–0F' };
const wBadge = (p) => isFemalePlayer(p) ? '<span class="tn-w-badge" title="Female player" aria-label="Woman">W</span>' : '';

const FIDE_TO_ISO2 = {
  SRI: 'lk', IND: 'in', CRC: 'cr', SVK: 'sk', USA: 'us', GBR: 'gb', ENG: 'gb-eng',
  SCO: 'gb-sct', WLS: 'gb-wls', MAS: 'my', SGP: 'sg', PAK: 'pk', BAN: 'bd', NEP: 'np',
  MDV: 'mv', UAE: 'ae', QAT: 'qa', KSA: 'sa', OMA: 'om', KUW: 'kw', BRN: 'bh',
  AUS: 'au', NZL: 'nz', CAN: 'ca', GER: 'de', FRA: 'fr', ESP: 'es', ITA: 'it',
  NED: 'nl', NOR: 'no', SWE: 'se', POL: 'pl', HUN: 'hu', UKR: 'ua', RUS: 'ru',
  CHN: 'cn', JPN: 'jp', KOR: 'kr', VIE: 'vn', PHI: 'ph', INA: 'id', THA: 'th',
  EGY: 'eg', RSA: 'za', ARM: 'am', AZE: 'az', GEO: 'ge', UZB: 'uz', KAZ: 'kz',
  TUR: 'tr', IRN: 'ir', ISR: 'il', BRA: 'br', ARG: 'ar', CUB: 'cu', MEX: 'mx'
};

export function fedFlagHtml(fed = 'SRI') {
  const code = String(fed || 'SRI').trim().toUpperCase().slice(0, 3) || 'SRI';
  const iso2 = FIDE_TO_ISO2[code] || (code.length === 2 ? code.toLowerCase() : 'lk');
  return `<img class="tn-flag" src="https://flagcdn.com/w40/${iso2}.png" alt="${esc(code)}" title="${esc(code)}" loading="lazy" width="18" height="12" />`;
}

export function statusPill(t) {
  if (t.status === 'live') return '<span class="tn-pill live">Live</span>';
  if (t.status === 'finished') return '<span class="tn-pill done">Finished</span>';
  return '<span class="tn-pill">Upcoming</span>';
}

export function tournamentMeta(t) {
  const dates = t.startDate ? (t.endDate && t.endDate !== t.startDate ? `${t.startDate} to ${t.endDate}` : t.startDate) : '';
  const modeLbl = t.tournamentMode === 'category' ? 'Age Categories' : 'Open';
  return [dates, t.city || t.venue, t.timeControl, modeLbl].filter(Boolean).map(esc).join(' · ');
}

export function findArbiterForBoard(tournament, boardNo, category) {
  const list = Array.isArray(tournament?.arbiters) ? tournament.arbiters : [];
  if (!list.length) return null;
  const catLower = String(category || '').toLowerCase().trim();
  const byRange = list.find(a => {
    const f = Number(a.boardFrom) || 0;
    const to = Number(a.boardTo) || f;
    return f > 0 && boardNo >= f && boardNo <= to;
  });
  if (byRange) return byRange;
  if (catLower) {
    const byCat = list.find(a => String(a.category || '').toLowerCase().trim() === catLower);
    if (byCat) return byCat;
  }
  return list.find(a => !a.category && !a.boardFrom) || null;
}

export function arbitersStripHtml(tournament) {
  const list = Array.isArray(tournament?.arbiters) ? tournament.arbiters.filter(a => a && String(a.name || '').trim()) : [];
  if (!list.length && !tournament?.arbiter) return '';
  if (!list.length) {
    return `<div class="tn-arb-strip"><span class="tn-arb-chip"><strong>Chief Arbiter:</strong> ${esc(tournament.arbiter)}</span></div>`;
  }
  const groups = groupOfficialsByAddedRole(list);
  return `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
    ${groups.map(grp => `
      <div>
        <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-secondary);margin-bottom:4px;">${esc(grp.label)}</div>
        <div class="tn-arb-strip" style="margin:0;">
          ${grp.roles.map(({ role, members }) => members.map(a => {
            const range = a.boardFrom ? `Bd ${a.boardFrom}${a.boardTo && Number(a.boardTo) !== Number(a.boardFrom) ? `–${a.boardTo}` : ''}` : '';
            const extra = [a.category, range].filter(Boolean).join(' · ');
            const telHref = a.phone ? `tel:${String(a.phone).replace(/[^\d+]/g, '')}` : '';
            const phoneHtml = a.phone
              ? ` <a href="${esc(telHref)}" style="color:var(--info,#2563eb);font-weight:700;text-decoration:none;white-space:nowrap;" title="Call ${esc(a.name)}">☎ ${esc(a.phone)}</a>`
              : '';
            return `<span class="tn-arb-chip"><span>${esc(role)}:</span> <strong>${esc(a.title ? `${a.title} ` : '')}${esc(a.name)}</strong>${extra ? ` <span>(${esc(extra)})</span>` : ''}${phoneHtml}</span>`;
          }).join('')).join('')}
        </div>
      </div>
    `).join('')}
  </div>`;
}

/**
 * FIDE / chess-results.com style single-view pairing table.
 * White on the LEFT, Result in the CENTER, Black on the RIGHT.
 * Board # and Starting Rank visible in ONE compact row even on mobile phones.
 */
export function boardsHtml(players, games, round, editable, opts = {}) {
  const { tournament = null, categoryFilter = 'ALL', searchQuery = '', letterFilter = 'ALL' } = opts;
  const byId = new Map(players.map(p => [p.id, p]));
  const priorStandings = computeStandings(players, games.filter(g => g.round < round));
  const ptsBefore = new Map(priorStandings.map(r => [r.player.id, r.points]));

  let list = games.filter(g => g.round === round).sort((a, b) => a.board - b.board);
  if (categoryFilter && categoryFilter !== 'ALL') {
    list = list.filter(g => (g.category || byId.get(g.whiteId)?.category || 'Open') === categoryFilter);
  }
  const qNorm = String(searchQuery || '').trim().toLowerCase();
  const lNorm = String(letterFilter || 'ALL').trim().toUpperCase();
  if (qNorm || (lNorm && lNorm !== 'ALL')) {
    const matchP = (p) => {
      if (!p) return false;
      if (lNorm && lNorm !== 'ALL') {
        const ch = String(p.name || '').trim().charAt(0).toUpperCase();
        if (ch !== lNorm) return false;
      }
      if (qNorm) {
        const hay = `${p.name || ''} ${p.startNo || ''} ${p.club || ''} ${p.fideId || ''} ${p.category || ''}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    };
    list = list.filter(g => matchP(byId.get(g.whiteId)) || matchP(g.blackId ? byId.get(g.blackId) : null) || (qNorm && String(g.board) === qNorm));
  }
  if (!list.length) return '<div class="tn-empty">No pairings match this filter.</div>';

  const fmtPts = (n) => {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return Number.isInteger(v) ? `${v}` : String(v).replace('.5', '½');
  };

  const isCatMode = tournament?.tournamentMode === 'category' || list.some(g => g.category && g.category !== 'Open');

  let lastCat = null;
  const fed = tournament?.federation || 'SRI';
  const flagOf = (p) => fedFlagHtml(p?.federation || fed);
  const rowsHtml = list.map(g => {
    const w = byId.get(g.whiteId);
    const b = g.blackId ? byId.get(g.blackId) : null;
    const gCat = g.category || w?.category || 'Open';
    let catHeader = '';
    if (isCatMode && categoryFilter === 'ALL' && gCat !== lastCat) {
      lastCat = gCat;
      const catGames = list.filter(x => (x.category || byId.get(x.whiteId)?.category || 'Open') === gCat);
      const minB = catGames[0]?.board;
      const maxB = catGames[catGames.length - 1]?.board;
      const arb = findArbiterForBoard(tournament, minB, gCat);
      const arbTxt = arb ? ` · Arbiter: ${esc(arb.title ? `${arb.title} ` : '')}${esc(arb.name)}` : '';
      catHeader = `<tr class="tn-pair-cat-row"><td colspan="10"><strong>${esc(gCat)}</strong> <span class="tn-rt">Boards ${minB}${maxB !== minB ? `–${maxB}` : ''}${arbTxt}</span></td></tr>`;
    }

    if (isByeResult(g.result)) {
      const byeLabel = g.result === 'half-bye' ? '½–0 <small>REQ</small>' : (g.result === 'zero-bye' ? '0–0 <small>REQ</small>' : '1–0 <small>BYE</small>');
      const byeDesc = g.result === 'half-bye' ? 'Requested Bye (½ pt)' : (g.result === 'zero-bye' ? 'Requested Bye (0 pt)' : 'Pairing Bye (1 pt)');
      return `${catHeader}<tr class="tn-pair-row is-bye">
        <td class="tn-col-bo">${g.board}</td>
        <td class="tn-col-no">${w?.startNo || ''}</td>
        <td class="tn-col-w"><span class="tn-p-line"><span class="tn-p-name${w?.withdrawn ? ' tn-out' : ''}">${flagOf(w)}${esc(w?.name || '-')}</span><span class="tn-p-meta tn-pair-mob-meta">${w?.ratingBefore || 1200}</span></span></td>
        <td class="tn-col-rtg tn-pair-desk">${w?.ratingBefore || 1200}</td>
        <td class="tn-col-pts tn-pair-desk">${fmtPts(ptsBefore.get(g.whiteId) || 0)}</td>
        <td class="tn-col-res"><span class="tn-res-static is-bye">${byeLabel}</span></td>
        <td class="tn-col-pts tn-pair-desk">—</td>
        <td class="tn-col-b"><span class="tn-rt">${byeDesc}</span></td>
        <td class="tn-col-rtg tn-pair-desk">—</td>
        <td class="tn-col-no">—</td>
      </tr>`;
    }

    const wPts = fmtPts(ptsBefore.get(g.whiteId) || 0);
    const bPts = b ? fmtPts(ptsBefore.get(g.blackId) || 0) : '';
    const isForfeit = isForfeitResult(g.result);
    const resCell = editable
      ? `<div style="display:flex;flex-direction:column;align-items:center;">
          <div class="tn-res-seg" role="group" aria-label="Result for board ${g.board}">${['1-0', '1/2-1/2', '0-1'].map(r =>
            `<button type="button" data-action="result" data-game="${g.id}" data-result="${r}" aria-pressed="${g.result === r}" title="${RESULT_LABEL[r]}">${RESULT_SHORT[r]}</button>`
          ).join('')}</div>
          <div class="tn-res-forfeit-row" role="group" aria-label="Forfeit results for board ${g.board}">${['1F-0F', '0F-0F', '0F-1F'].map(r =>
            `<button type="button" class="tn-res-forfeit-btn" data-action="result" data-game="${g.id}" data-result="${r}" aria-pressed="${g.result === r}" title="Forfeit ${RESULT_LABEL[r]} (no rating change)">${RESULT_SHORT[r]}</button>`
          ).join('')}</div>
        </div>`
      : `<span class="tn-res-static${g.result ? (isForfeit ? ' is-forfeit' : '') : ' is-pending'}">${g.result ? (RESULT_LABEL[g.result] || g.result) : '– : –'}</span>`;

    return `${catHeader}<tr class="tn-pair-row${isForfeit ? ' is-forfeit-row' : ''}">
      <td class="tn-col-bo">${g.board}</td>
      <td class="tn-col-no">${w?.startNo || ''}</td>
      <td class="tn-col-w">
        <span class="tn-p-line">
          <span class="tn-p-name${w?.withdrawn ? ' tn-out' : ''}" title="${esc(w?.name || '')}">${w ? `${flagOf(w)}<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(w.id)}">${esc(w.name)}${wBadge(w)}</button>` : '-'}${g.result === '0F-1F' || g.result === '0F-0F' ? ' <span class="tn-abs-badge" title="Absent (forfeit loss 0F)">0F</span>' : ''}</span>
          <span class="tn-p-meta tn-pair-mob-meta">${w?.ratingBefore || 1200}${round > 1 ? ` · ${wPts}` : ''}</span>
        </span>
      </td>
      <td class="tn-col-rtg tn-pair-desk">${w?.ratingBefore || 1200}</td>
      <td class="tn-col-pts tn-pair-desk">${wPts}</td>
      <td class="tn-col-res">${resCell}</td>
      <td class="tn-col-pts tn-pair-desk">${bPts}</td>
      <td class="tn-col-b">
        <span class="tn-p-line is-right">
          <span class="tn-p-name${b?.withdrawn ? ' tn-out' : ''}" title="${esc(b?.name || '')}">${g.result === '1F-0F' || g.result === '0F-0F' ? '<span class="tn-abs-badge" title="Absent (forfeit loss 0F)">0F</span> ' : ''}${b ? `<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(b.id)}">${wBadge(b)} ${esc(b.name)}</button>${flagOf(b)}` : '-'}</span>
          <span class="tn-p-meta tn-pair-mob-meta">${b?.ratingBefore || 1200}${round > 1 ? ` · ${bPts}` : ''}</span>
        </span>
      </td>
      <td class="tn-col-rtg tn-pair-desk">${b?.ratingBefore || 1200}</td>
      <td class="tn-col-no">${b?.startNo || ''}</td>
    </tr>`;
  }).join('');

  // Chess-Results.com style "Not paired" / Absent (0F) table directly below the round pairings
  const pairedIds = new Set();
  for (const g of games.filter(x => x.round === round)) {
    if (g.whiteId) pairedIds.add(g.whiteId);
    if (g.blackId) pairedIds.add(g.blackId);
  }
  const absentAllSet = getAllForfeitAbsentSet(games, round);
  const absentThisRoundSet = new Set();
  for (const g of list) {
    if (isForfeitResult(g.result)) {
      for (const pid of getForfeitAbsentIds(g, g.result)) absentThisRoundSet.add(pid);
    }
  }
  const unpairedPlayers = players
    .filter(p => !pairedIds.has(p.id) && (categoryFilter === 'ALL' || !categoryFilter || (p.category || 'Open') === categoryFilter))
    .sort((a, b) => (a.startNo || 0) - (b.startNo || 0));
  const markedAbsentThisRound = players
    .filter(p => absentThisRoundSet.has(p.id) && (categoryFilter === 'ALL' || !categoryFilter || (p.category || 'Open') === categoryFilter))
    .sort((a, b) => (a.startNo || 0) - (b.startNo || 0));

  const notPairedSection = (unpairedPlayers.length || markedAbsentThisRound.length) ? `
    <div class="tn-not-paired" id="tn-not-paired">
      ${unpairedPlayers.length ? `
        <div class="tn-not-paired-head">
          <strong>Not paired — Round ${round} (${unpairedPlayers.length})</strong>
          <span class="tn-rt">Absent / withdrawn players excluded from pairings</span>
        </div>
        <div class="tn-tablewrap">
          <table class="tn-table tn-np-table">
            <thead><tr><th class="num">No.</th><th>Player</th><th>Category</th><th class="num">Rtg</th><th>Status</th>${editable ? '<th></th>' : ''}</tr></thead>
            <tbody>
              ${unpairedPlayers.map(p => {
                const is0F = absentAllSet.has(p.id);
                return `<tr>
                  <td class="num">${p.startNo || ''}</td>
                  <td><button type="button" class="tn-player-link tn-out" data-action="view-player" data-player-id="${esc(p.id)}"><strong>${esc(p.name)}</strong>${wBadge(p)}</button></td>
                  <td><span class="tn-cat-chip">${esc(p.category || 'Open')}</span></td>
                  <td class="num">${p.ratingBefore || 1200}</td>
                  <td><span class="tn-abs-badge">${is0F ? 'Absent (0F)' : 'Withdrawn'}</span></td>
                  ${editable ? `<td class="num"><button type="button" class="tn-btn sm" data-action="withdraw" data-id="${esc(p.id)}">${p.withdrawn ? 'Return' : 'Withdraw'}</button></td>` : ''}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
      ${markedAbsentThisRound.length ? `
        <div class="tn-not-paired-head" style="${unpairedPlayers.length ? 'margin-top:10px;' : ''}">
          <strong>Absent by forfeit (0F) in Round ${round} (${markedAbsentThisRound.length})</strong>
          <span class="tn-rt">Automatically moved to Not paired for the next round</span>
        </div>
        <div class="tn-tablewrap">
          <table class="tn-table tn-np-table">
            <thead><tr><th class="num">No.</th><th>Player</th><th>Category</th><th class="num">Rtg</th><th>Status</th>${editable ? '<th></th>' : ''}</tr></thead>
            <tbody>
              ${markedAbsentThisRound.map(p => `<tr>
                <td class="num">${p.startNo || ''}</td>
                <td><button type="button" class="tn-player-link${p.withdrawn ? ' tn-out' : ''}" data-action="view-player" data-player-id="${esc(p.id)}"><strong>${esc(p.name)}</strong>${wBadge(p)}</button></td>
                <td><span class="tn-cat-chip">${esc(p.category || 'Open')}</span></td>
                <td class="num">${p.ratingBefore || 1200}</td>
                <td><span class="tn-abs-badge">${p.withdrawn ? '0F · Absent' : '0F · Returned'}</span></td>
                ${editable ? `<td class="num"><button type="button" class="tn-btn sm" data-action="withdraw" data-id="${esc(p.id)}">${p.withdrawn ? 'Return' : 'Mark Absent'}</button></td>` : ''}
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
    </div>
  ` : '';

  return `<div class="tn-pair-wrap">
    <table class="tn-pair-table" aria-label="Round ${round} Pairings">
      <thead>
        <tr>
          <th class="tn-col-bo">Bo.</th>
          <th class="tn-col-no">No.</th>
          <th class="tn-col-w"><span class="tn-sq w"></span> White</th>
          <th class="tn-col-rtg tn-pair-desk">Rtg</th>
          <th class="tn-col-pts tn-pair-desk">Pts.</th>
          <th class="tn-col-res">Result</th>
          <th class="tn-col-pts tn-pair-desk">Pts.</th>
          <th class="tn-col-b">Black <span class="tn-sq b"></span></th>
          <th class="tn-col-rtg tn-pair-desk">Rtg</th>
          <th class="tn-col-no">No.</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>${notPairedSection}`;
}

/**
 * Standings table with Age Category column, Category Rank, Tiebreaks,
 * NCU Rating movement, and Gold/Silver/Bronze Award Highlights.
 */
export function standingsHtml(players, games, finished, opts = {}) {
  const { tournament = null, categoryFilter = 'ALL', awardsFilter = 'ALL', genderFilter = 'ALL', searchQuery = '', letterFilter = 'ALL', sortBy = 'rank' } = opts;
  const tbOpts = {
    includeBlackWins: Boolean(tournament?.tiebreakIncludeBW),
    c07Virtual: tournament?.c07Virtual !== false
  };
  const allRows = computeStandings(players, games, tbOpts);
  if (!allRows.length) return '<div class="tn-empty">No players yet.</div>';

  const onePrize = tournament?.onePrizePerPlayer !== undefined ? Boolean(tournament.onePrizePerPlayer) : true;
  const awardsMap = computeAwardWinners(allRows, tournament?.awards, tournament?.tournamentMode, { onePrizePerPlayer: onePrize });

  let rows = allRows;
  if (categoryFilter && categoryFilter !== 'ALL') {
    rows = rows.filter(r => (String(r.player.category || 'Open').trim() || 'Open') === categoryFilter);
  }
  const gNorm = normalizeGender(genderFilter);
  if (gNorm) {
    rows = rows.filter(r => normalizeGender(r.player.gender) === gNorm);
  }
  if (awardsFilter === 'TOP3') {
    rows = rows.filter(r => {
      const aw = awardsMap.get(r.player.id) || [];
      return aw.some(a => a.place <= 3 || a.manual);
    });
  } else if (['1', '2', '3'].includes(String(awardsFilter))) {
    const placeNum = Number(awardsFilter);
    rows = rows.filter(r => {
      const aw = awardsMap.get(r.player.id) || [];
      return aw.some(a => a.place === placeNum) || (categoryFilter === 'ALL' && !gNorm ? r.catRank === placeNum : false);
    });
  }
  const lNorm = String(letterFilter || 'ALL').trim().toUpperCase();
  if (lNorm && lNorm !== 'ALL') {
    rows = rows.filter(r => String(r.player.name || '').trim().charAt(0).toUpperCase() === lNorm);
  }
  const qNorm = String(searchQuery || '').trim().toLowerCase();
  if (qNorm) {
    rows = rows.filter(r => `${r.player.name || ''} ${r.player.startNo || ''} ${r.player.club || ''} ${r.player.fideId || ''} ${r.player.category || ''}`.toLowerCase().includes(qNorm));
  }
  if (sortBy === 'name_asc') rows = [...rows].sort((a, b) => String(a.player.name || '').localeCompare(String(b.player.name || '')));
  else if (sortBy === 'name_desc') rows = [...rows].sort((a, b) => String(b.player.name || '').localeCompare(String(a.player.name || '')));
  else if (sortBy === 'sno') rows = [...rows].sort((a, b) => (Number(a.player.startNo) || 0) - (Number(b.player.startNo) || 0));

  if (!rows.length) {
    return '<div class="tn-empty">No players match this filter.</div>';
  }

  const delta = p => {
    if (p.ratingChange == null) return `${p.ratingBefore}`;
    const cls = p.ratingChange > 0 ? 'tn-up' : p.ratingChange < 0 ? 'tn-down' : '';
    const sign = p.ratingChange > 0 ? '+' : '';
    return `${p.ratingBefore} → ${p.ratingAfter} <span class="${cls}">(${sign}${p.ratingChange})</span>`;
  };

  const fmtNum = (n) => {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return Number.isInteger(v) ? `${v}` : String(v);
  };
  const awardTypeLabel = { trophy: 'Trophy', medal: 'Medal', cash: 'Cash', certificate: 'Cert' };
  const absent0FSet = getAllForfeitAbsentSet(games);
  const hasExactTie = rows.some(r => r.exactTie);

  return `<div class="tn-tablewrap"><table class="tn-table tn-standings-table">
    <thead>
      <tr>
        <th class="num" title="Rank">#</th>
        <th class="num tn-st-desk" title="Starting Number">No.</th>
        <th>Player</th>
        <th class="tn-st-desk" title="Gender">G</th>
        <th class="tn-st-desk">Category</th>
        <th class="num" title="Total Points (Win=1, Draw=0.5, Loss=0, Bye=1)">Pts</th>
        <th class="num tn-st-desk" title="TB1: Direct Encounter (points between tied players who all played each other)">DE</th>
        <th class="num" title="TB2: Buchholz Cut-1 (opponents' total points minus lowest opponent)">BH-1</th>
        <th class="num" title="TB3: Buchholz (sum of all opponents' points)">BH</th>
        <th class="num" title="TB4: Sonneborn-Berger (beaten opponents' pts + half of drawn opponents' pts)">SB</th>
        <th class="num tn-st-desk" title="TB5: Total Wins">W</th>
        <th class="num tn-st-desk" title="TB6: Wins with Black pieces">BW</th>
        <th class="num tn-st-desk" title="Performance Rating (FIDE Elo Rp from played OTB games)">Rp</th>
        <th class="tn-st-desk${finished ? '' : ' num'}" title="NCU Rating (1200 start, K=40 then K=20)">NCU Rtg</th>
        <th class="tn-st-desk">Prize</th>
      </tr>
    </thead>
    <tbody>${rows.map((r) => {
      const awList = awardsMap.get(r.player.id) || [];
      const topAw = awList[0] || null;
      const spec = topAw ? (topAw.spec || getAwardColorSpec(topAw.color)) : null;
      const isFem = isFemalePlayer(r.player);
      const rowStyle = spec ? `background:${spec.bg};color:${spec.fg};` : '';
      const rowClass = [spec ? 'tn-award-row' : (r.rank <= 3 ? 'top' : ''), isFem ? 'tn-row-female' : ''].filter(Boolean).join(' ');
      const gCode = normalizeGender(r.player.gender) || '—';
      const isAbsent = Boolean(r.player.withdrawn);
      const oppTitle = r.oppScoresSorted?.length ? `Opponents' pts: ${r.oppScoresSorted.join(', ')}` : 'No opponents yet';
      const prizesHtml = awList.map(a => {
        const sp = a.spec || getAwardColorSpec(a.color);
        const typeTxt = a.awardType && awardTypeLabel[a.awardType] ? ` · ${awardTypeLabel[a.awardType]}` : '';
        return `<span class="tn-award-badge" style="background:${sp.bg};color:${sp.fg};border-color:${sp.border};">${esc(a.label)}${esc(typeTxt)}</span>`;
      }).join(' ');
      return `<tr class="${rowClass}" style="${rowStyle}">
        <td class="num" title="Ranked by: ${esc(r.tiebreakReason || 'Pts')}"><strong>${r.rank}</strong></td>
        <td class="num tn-st-desk">${r.player.startNo || ''}</td>
        <td class="${isAbsent ? 'tn-out' : ''}">
          ${r.player.photoUrl ? `<img class="tn-avatar tn-avatar--sm" src="${esc(r.player.photoUrl)}" alt="" loading="lazy" />` : ''}${fedFlagHtml(r.player.federation || tournament?.federation || 'SRI')}
          <button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(r.player.id)}"><strong>${esc(r.player.name)}</strong>${wBadge(r.player)}</button>
          ${isAbsent ? ` <span class="tn-abs-badge" title="Not paired in next rounds">${absent0FSet.has(r.player.id) ? 'ABS · 0F' : 'W/D'}</span>` : ''}
          ${r.exactTie ? ` <span class="tn-tie-badge" title="Exact tie on Pts, DE, BH-1, BH, SB & Wins — ordered by Rating / Starting No.">TIE</span>` : ''}
          ${r.player.club ? ` <span class="tn-rt tn-st-desk" style="${spec ? 'color:inherit;opacity:0.8;' : ''}">${esc(r.player.club)}</span>` : ''}
          ${r.player.fideId ? ` <span class="tn-rt tn-st-desk" style="${spec ? 'color:inherit;opacity:0.8;' : ''}">· FIDE ${esc(r.player.fideId)}</span>` : ''}
          <div class="tn-st-mob-sub" style="${spec ? 'color:inherit;opacity:0.86;' : ''}">#${r.player.startNo || ''} · ${esc(r.player.category || 'Open')}${r.catRank ? `#${r.catRank}` : ''} · W:${r.wins} · ${r.player.ratingAfter ?? r.player.ratingBefore}${prizesHtml ? ` <div style="margin-top:2px;">${prizesHtml}</div>` : ''}</div>
        </td>
        <td class="tn-st-desk" style="font-weight:700;white-space:nowrap;">${esc(gCode)}</td>
        <td class="tn-st-desk"><span class="tn-cat-chip">${esc(r.player.category || 'Open')}${r.catRank ? ` #${r.catRank}` : ''}</span></td>
        <td class="num"><strong>${fmtNum(r.points)}</strong></td>
        <td class="num tn-st-desk" title="${r.deApplicable ? 'Head-to-head points among tied players' : 'Not applicable (not all tied players played each other)'}">${r.deApplicable ? fmtNum(r.directEncounter) : '—'}</td>
        <td class="num" title="${esc(oppTitle)} · drop lowest">${fmtNum(r.buchholzCut1)}</td>
        <td class="num" title="${esc(oppTitle)}">${fmtNum(r.buchholz)}</td>
        <td class="num">${fmtNum(r.sonneborn)}</td>
        <td class="num tn-st-desk" title="Wins / Draws / Losses: ${r.wins}/${r.draws}/${r.losses} · Black wins: ${r.blackWins || 0}">${r.wins}</td>
        <td class="num tn-st-desk" title="Wins with Black pieces">${r.blackWins || 0}</td>
        <td class="num tn-st-desk">${r.perfRating ?? '—'}</td>
        <td class="tn-st-desk${finished ? '' : ' num'}">${finished ? delta(r.player) : r.player.ratingBefore}</td>
        <td class="tn-st-desk">${prizesHtml}</td>
      </tr>`;
    }).join('')}</tbody></table></div>
    <details class="tn-tb-legend">
      <summary><strong>Tiebreak Order &amp; Point Accuracy</strong> <span class="tn-rt">(Pts → DE → BH-1 → BH → SB → W${tbOpts.includeBlackWins ? ' → BW' : ''})</span></summary>
      <div class="tn-tb-sub" style="margin-top:6px;">
        <b>Pts</b> (Win=1, Draw=½, Bye=1, 0F=0) → <b>DE</b> Direct Encounter (only if all tied played each other) → <b>BH-1</b> Buchholz Cut-1 → <b>BH</b> Buchholz (${tbOpts.c07Virtual ? 'FIDE C.07 dummy opponent for unplayed rounds' : 'raw opponent scores'}) → <b>SB</b> Sonneborn-Berger → <b>W</b> Wins → <b>BW</b> Black Wins → <b>Rtg</b> → <b>No.</b> Starting No.
        <br><b>Rp</b> = OTB Performance Rating (byes &amp; forfeits excluded). Hover any score cell or click a player's name to view opponents' scores.
        ${hasExactTie ? ' <strong class="tn-tie-note">TIE = level on all tiebreaks (use play-off or shared prize).</strong>' : ''}
      </div>
    </details>`;
}

export function downloadText(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
