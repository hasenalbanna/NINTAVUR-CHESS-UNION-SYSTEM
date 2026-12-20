import { computeStandings } from '../../utils/tournamentEngine.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export const RESULT_LABEL = { '1-0': '1\u20130', '1/2-1/2': '\u00bd\u2013\u00bd', '0-1': '0\u20131' };

export function statusPill(t) {
  if (t.status === 'live') return '<span class="tn-pill live">Live</span>';
  if (t.status === 'finished') return '<span class="tn-pill done">Finished</span>';
  return '<span class="tn-pill">Not started</span>';
}

export function tournamentMeta(t) {
  const dates = t.startDate ? (t.endDate && t.endDate !== t.startDate ? `${t.startDate} to ${t.endDate}` : t.startDate) : '';
  return [dates, t.city || t.venue, t.timeControl].filter(Boolean).map(esc).join(' \u00b7 ');
}

/** Pairings for one round. editable=true shows result buttons (admin). */
export function boardsHtml(players, games, round, editable) {
  const byId = new Map(players.map(p => [p.id, p]));
  const list = games.filter(g => g.round === round).sort((a, b) => a.board - b.board);
  if (!list.length) return '<div class="tn-empty">No pairings for this round yet.</div>';

  const side = (p, colour) => p
    ? `<div class="tn-side"><span class="tn-sq ${colour}" title="${colour === 'w' ? 'White' : 'Black'}"></span><span class="name${p.withdrawn ? ' tn-out' : ''}">${esc(p.name)}</span><span class="tn-rt">${p.ratingBefore}</span></div>`
    : '<div class="tn-side">-</div>';

  const rows = list.map(g => {
    const w = byId.get(g.whiteId);
    if (g.result === 'bye') {
      return `<div class="tn-board"><span class="tn-bno">-</span>
        <div class="tn-side"><span class="name">${esc(w?.name)}</span><span class="tn-rt">bye, 1 point</span></div><span></span></div>`;
    }
    const b = byId.get(g.blackId);
    const result = editable
      ? `<div class="tn-seg" role="group" aria-label="Result for board ${g.board}">${['1-0', '1/2-1/2', '0-1'].map(r =>
        `<button type="button" data-action="result" data-game="${g.id}" data-result="${r}" aria-pressed="${g.result === r}">${RESULT_LABEL[r]}</button>`).join('')}</div>`
      : `<span class="tn-final">${g.result ? RESULT_LABEL[g.result] : '<span class="tn-rt">in play</span>'}</span>`;
    return `<div class="tn-board"><span class="tn-bno">${g.board}</span>
      <div style="display:grid;gap:6px;min-width:0">${side(w, 'w')}${side(b, 'b')}</div>${result}</div>`;
  });
  return `<div class="tn-boards">${rows.join('')}</div>`;
}

/** Standings table. Shows NCU rating movement once the tournament is finished. */
export function standingsHtml(players, games, finished) {
  const rows = computeStandings(players, games);
  if (!rows.length) return '<div class="tn-empty">No players yet.</div>';
  const delta = p => {
    if (p.ratingChange == null) return '';
    const cls = p.ratingChange > 0 ? 'tn-up' : p.ratingChange < 0 ? 'tn-down' : '';
    const sign = p.ratingChange > 0 ? '+' : '';
    return `${p.ratingBefore} \u2192 ${p.ratingAfter} <span class="${cls}">(${sign}${p.ratingChange})</span>`;
  };
  return `<div class="tn-tablewrap"><table class="tn-table">
    <thead><tr><th class="num">#</th><th>Player</th><th class="num">Points</th><th class="num">Buchholz</th><th class="num">Sonneborn-Berger</th>${finished ? '<th>NCU rating</th>' : '<th class="num">NCU rating</th>'}</tr></thead>
    <tbody>${rows.map(r => `<tr class="${r.rank <= 3 ? 'top' : ''}">
      <td class="num">${r.rank}</td>
      <td class="${r.player.withdrawn ? 'tn-out' : ''}">${esc(r.player.name)}${r.player.club ? ` <span class="tn-rt">${esc(r.player.club)}</span>` : ''}</td>
      <td class="num">${r.points}</td><td class="num">${r.buchholz}</td><td class="num">${r.sonneborn}</td>
      <td${finished ? '' : ' class="num"'}>${finished ? delta(r.player) : r.player.ratingBefore}</td></tr>`).join('')}</tbody></table></div>`;
}

export function downloadText(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
