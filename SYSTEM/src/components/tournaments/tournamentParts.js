import { computeStandings, computeAwardWinners, getAwardColorSpec, isForfeitResult, isFemalePlayer, normalizeGender } from '../../utils/tournamentEngine.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export const RESULT_LABEL = { '1-0': '1–0', '1/2-1/2': '½–½', '0-1': '0–1', '1F-0F': '1F–0F', '0F-1F': '0F–1F', '0F-0F': '0F–0F' };
export const RESULT_SHORT = { '1-0': '1–0', '1/2-1/2': '½', '0-1': '0–1', '1F-0F': '1F', '0F-1F': '0F', '0F-0F': '0F–0F' };
const wBadge = (p) => isFemalePlayer(p) ? '<span class="tn-w-badge" title="Female player" aria-label="Woman">W</span>' : '';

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
  const list = Array.isArray(tournament?.arbiters) ? tournament.arbiters : [];
  if (!list.length && !tournament?.arbiter) return '';
  const items = list.length
    ? list.map(a => {
        const range = a.boardFrom ? `Boards ${a.boardFrom}${a.boardTo && Number(a.boardTo) !== Number(a.boardFrom) ? `–${a.boardTo}` : ''}` : '';
        const meta = [a.role, a.category || (tournament.tournamentMode === 'category' ? 'All Categories' : 'Open'), range].filter(Boolean).join(' · ');
        return `<span class="tn-arb-chip"><strong>${esc(a.title ? `${a.title} ` : '')}${esc(a.name)}</strong>${meta ? ` <span>${esc(meta)}</span>` : ''}</span>`;
      }).join('')
    : `<span class="tn-arb-chip"><strong>Chief Arbiter:</strong> ${esc(tournament.arbiter)}</span>`;
  return `<div class="tn-arb-strip">${items}</div>`;
}

/**
 * FIDE / chess-results.com style single-view pairing table.
 * White on the LEFT, Result in the CENTER, Black on the RIGHT.
 * Board # and Starting Rank visible in ONE compact row even on mobile phones.
 */
export function boardsHtml(players, games, round, editable, opts = {}) {
  const { tournament = null, categoryFilter = 'ALL' } = opts;
  const byId = new Map(players.map(p => [p.id, p]));
  const priorStandings = computeStandings(players, games.filter(g => g.round < round));
  const ptsBefore = new Map(priorStandings.map(r => [r.player.id, r.points]));

  let list = games.filter(g => g.round === round).sort((a, b) => a.board - b.board);
  if (categoryFilter && categoryFilter !== 'ALL') {
    list = list.filter(g => (g.category || byId.get(g.whiteId)?.category || 'Open') === categoryFilter);
  }
  if (!list.length) return '<div class="tn-empty">No pairings for this round yet.</div>';

  const fmtPts = (n) => {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return Number.isInteger(v) ? `${v}` : String(v).replace('.5', '½');
  };

  const isCatMode = tournament?.tournamentMode === 'category' || list.some(g => g.category && g.category !== 'Open');

  let lastCat = null;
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
      catHeader = `<tr class="tn-pair-cat-row"><td colspan="6"><strong>${esc(gCat)}</strong> <span class="tn-rt">Boards ${minB}${maxB !== minB ? `–${maxB}` : ''}${arbTxt}</span></td></tr>`;
    }

    if (g.result === 'bye') {
      return `${catHeader}<tr class="tn-pair-row is-bye">
        <td class="tn-col-bo">${g.board}</td>
        <td class="tn-col-no">${w?.startNo || ''}</td>
        <td class="tn-col-w"><span class="tn-p-line"><span class="tn-p-name${w?.withdrawn ? ' tn-out' : ''}">${esc(w?.name || '-')}</span><span class="tn-p-meta">${w?.ratingBefore || 1200}</span></span></td>
        <td class="tn-col-res"><span class="tn-res-static is-bye">1–0 <small>BYE</small></span></td>
        <td class="tn-col-b"><span class="tn-rt">Bye (1 pt)</span></td>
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

    return `${catHeader}<tr class="tn-pair-row">
      <td class="tn-col-bo">${g.board}</td>
      <td class="tn-col-no">${w?.startNo || ''}</td>
      <td class="tn-col-w">
        <span class="tn-p-line">
          <span class="tn-p-name${w?.withdrawn ? ' tn-out' : ''}" title="${esc(w?.name || '')}">${w ? `<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(w.id)}">${esc(w.name)}${wBadge(w)}</button>` : '-'}</span>
          <span class="tn-p-meta">${w?.ratingBefore || 1200}${round > 1 ? ` · ${wPts}` : ''}</span>
        </span>
      </td>
      <td class="tn-col-res">${resCell}</td>
      <td class="tn-col-b">
        <span class="tn-p-line is-right">
          <span class="tn-p-name${b?.withdrawn ? ' tn-out' : ''}" title="${esc(b?.name || '')}">${b ? `<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(b.id)}">${wBadge(b)} ${esc(b.name)}</button>` : '-'}</span>
          <span class="tn-p-meta">${b?.ratingBefore || 1200}${round > 1 ? ` · ${bPts}` : ''}</span>
        </span>
      </td>
      <td class="tn-col-no">${b?.startNo || ''}</td>
    </tr>`;
  }).join('');

  return `<div class="tn-pair-wrap">
    <table class="tn-pair-table" aria-label="Round ${round} Pairings">
      <thead>
        <tr>
          <th class="tn-col-bo">Bo.</th>
          <th class="tn-col-no">No.</th>
          <th class="tn-col-w"><span class="tn-sq w"></span> White</th>
          <th class="tn-col-res">Result</th>
          <th class="tn-col-b">Black <span class="tn-sq b"></span></th>
          <th class="tn-col-no">No.</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>`;
}

/**
 * Standings table with Age Category column, Category Rank, Tiebreaks,
 * NCU Rating movement, and Gold/Silver/Bronze Award Highlights.
 */
export function standingsHtml(players, games, finished, opts = {}) {
  const { tournament = null, categoryFilter = 'ALL', awardsFilter = 'ALL', genderFilter = 'ALL' } = opts;
  const allRows = computeStandings(players, games);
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

  if (!rows.length) {
    return '<div class="tn-empty">No players match this filter.</div>';
  }

  const delta = p => {
    if (p.ratingChange == null) return `${p.ratingBefore}`;
    const cls = p.ratingChange > 0 ? 'tn-up' : p.ratingChange < 0 ? 'tn-down' : '';
    const sign = p.ratingChange > 0 ? '+' : '';
    return `${p.ratingBefore} → ${p.ratingAfter} <span class="${cls}">(${sign}${p.ratingChange})</span>`;
  };

  const awardTypeLabel = { trophy: 'Trophy', medal: 'Medal', cash: 'Cash', certificate: 'Cert' };

  return `<div class="tn-tablewrap"><table class="tn-table tn-standings-table">
    <thead>
      <tr>
        <th class="num">#</th>
        <th class="num">No.</th>
        <th>Player</th>
        <th>G</th>
        <th>Category</th>
        <th class="num">Pts</th>
        <th class="num">BH</th>
        <th class="num">SB</th>
        <th${finished ? '' : ' class="num"'}>NCU Rtg</th>
        <th>Prize</th>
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
      return `<tr class="${rowClass}" style="${rowStyle}">
        <td class="num"><strong>${r.rank}</strong></td>
        <td class="num">${r.player.startNo || ''}</td>
        <td class="${r.player.withdrawn ? 'tn-out' : ''}">
          ${r.player.photoUrl ? `<img class="tn-avatar tn-avatar--sm" src="${esc(r.player.photoUrl)}" alt="" loading="lazy" />` : ''}
          <button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(r.player.id)}"><strong>${esc(r.player.name)}</strong>${wBadge(r.player)}</button>
          ${r.player.club ? ` <span class="tn-rt" style="${spec ? 'color:inherit;opacity:0.8;' : ''}">${esc(r.player.club)}</span>` : ''}
          ${r.player.fideId ? ` <span class="tn-rt" style="${spec ? 'color:inherit;opacity:0.8;' : ''}">· FIDE ${esc(r.player.fideId)}</span>` : ''}
        </td>
        <td style="font-weight:700;white-space:nowrap;">${esc(gCode)}</td>
        <td><span class="tn-cat-chip">${esc(r.player.category || 'Open')}${r.catRank ? ` #${r.catRank}` : ''}</span></td>
        <td class="num"><strong>${r.points}</strong></td>
        <td class="num">${r.buchholz}</td>
        <td class="num">${r.sonneborn}</td>
        <td${finished ? '' : ' class="num"'}>${finished ? delta(r.player) : r.player.ratingBefore}</td>
        <td>${awList.map(a => {
          const sp = a.spec || getAwardColorSpec(a.color);
          const typeTxt = a.awardType && awardTypeLabel[a.awardType] ? ` · ${awardTypeLabel[a.awardType]}` : '';
          return `<span class="tn-award-badge" style="background:${sp.bg};color:${sp.fg};border-color:${sp.border};">${esc(a.label)}${esc(typeTxt)}</span>`;
        }).join(' ')}</td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
}

export function downloadText(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
