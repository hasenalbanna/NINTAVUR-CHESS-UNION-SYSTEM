// Classic Chess-Results.com style Tournament Player Profile Modal.
// Shows player photo/monogram, NCU rating (K=40/K=20), prizes, stats & clickable opponent crosstable.
// Safe for Admin, Public Live (zero private fields shown), and standalone Email Player Portal.

import { computePlayerCard, getAwardColorSpec, isFemalePlayer, normalizeGender } from '../../utils/tournamentEngine.js';
import { esc, fedFlagHtml } from './tournamentParts.js';

function initials(name = '') {
  return String(name || 'P').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || 'P';
}

export function playerAvatarHtml(player, size = 'md', fallbackUrl = '') {
  const url = String(player?.photoUrl || fallbackUrl || '').trim();
  if (url) {
    return `<img class="tn-avatar tn-avatar--${size}" src="${esc(url)}" alt="${esc(player?.name || 'Player')}" loading="lazy" />`;
  }
  return `<span class="tn-avatar tn-avatar--${size} is-mono" aria-hidden="true">${esc(initials(player?.name))}</span>`;
}

/**
 * Renders the full Chess-Results player card markup (reusable inside modals and standalone portal).
 */
export function renderPlayerCardBodyHtml(card, opts = {}) {
  if (!card) return '<div class="tn-empty">Player profile not found.</div>';
  const { clickableOpponents = true, showPrivateContact = false } = opts;
  const p = card.player;
  const gCode = normalizeGender(p.gender);
  const deltaSign = card.ratingChange > 0 ? '+' : '';
  const deltaCls = card.ratingChange > 0 ? 'tn-up' : (card.ratingChange < 0 ? 'tn-down' : '');

  const rowsHtml = card.history.length
    ? card.history.map(h => {
        const oppCell = h.isBye
          ? '<em>BYE</em>'
          : (h.opponent
              ? (clickableOpponents
                  ? `<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(h.opponent.id)}">${esc(h.opponent.name)}${isFemalePlayer(h.opponent) ? ' <span class="tn-w-badge">W</span>' : ''}</button>`
                  : `<strong>${esc(h.opponent.name)}</strong>${isFemalePlayer(h.opponent) ? ' <span class="tn-w-badge">W</span>' : ''}`)
              : '—');
        const colSq = h.color === 'W'
          ? '<span class="tn-sq w" title="White"></span> W'
          : (h.color === 'B' ? '<span class="tn-sq b" title="Black"></span> B' : '—');
        const dStr = h.isBye || h.isForfeit || !h.resultRaw
          ? '—'
          : `${h.ratingDelta > 0 ? '+' : ''}${h.ratingDelta}`;
        return `<tr>
          <td class="num">${h.round}</td>
          <td class="num">${h.board}</td>
          <td style="white-space:nowrap;">${colSq}</td>
          <td>${oppCell}</td>
          <td class="num">${h.oppRating ?? '—'}</td>
          <td style="text-align:center;font-weight:800;">${esc(h.resultLabel)}</td>
          <td class="num">${h.pts === null ? '—' : h.runningScore}</td>
          <td class="num" style="font-size:0.78rem;">${dStr}</td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="8" style="text-align:center;padding:18px;color:var(--text-secondary);">No games played yet.</td></tr>';

  const resolvedPhoto = p.photoUrl || (typeof opts.getPhotoForPlayer === 'function' ? opts.getPhotoForPlayer(p) : '') || '';
  const showCatRank = p.category && !/^open$/i.test(String(p.category).trim());
  return `
    <div class="tn-cr-hero">
      ${playerAvatarHtml(p, 'lg', resolvedPhoto)}
      <div class="tn-cr-hero-info">
        <div class="tn-row" style="gap:6px;align-items:center;">
          ${p.fideTitle ? `<span class="tn-cr-title-badge">${esc(p.fideTitle)}</span>` : ''}
          <h2 class="tn-cr-name">${fedFlagHtml(p.federation || opts.federation || 'SRI')}${esc(p.name)}${isFemalePlayer(p) ? ' <span class="tn-w-badge">W</span>' : ''}</h2>
        </div>
        <p class="tn-cr-meta">
          ${esc(p.club || 'NCU Participant')}
          ${p.category ? ` · <strong>${esc(p.category)}</strong>` : ''}
          ${gCode ? ` · ${gCode === 'F' ? 'Female' : 'Male'}` : ''}
          ${p.startNo ? ` · Start No. #${p.startNo}` : ''}
          ${p.fideId ? ` · FIDE ID ${esc(p.fideId)}` : ''}
        </p>
        ${showPrivateContact && (p.email || p.phone) ? `<p class="tn-cr-meta">${[p.email, p.phone].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
        ${card.prizesWon.length ? `<div class="tn-row" style="margin-top:6px;gap:6px;">
          ${card.prizesWon.map(a => {
            const sp = a.spec || getAwardColorSpec(a.color);
            return `<span class="tn-award-badge" style="background:${sp.bg};color:${sp.fg};border-color:${sp.border};">★ ${esc(a.label)}</span>`;
          }).join('')}
        </div>` : ''}
      </div>
    </div>

    <div class="tn-cr-kpis">
      <div class="tn-cr-kpi"><span>Open Rank</span><strong>#${card.rank}</strong></div>
      ${showCatRank ? `<div class="tn-cr-kpi"><span>${esc(p.category)} Rank</span><strong>#${card.catRank}</strong></div>` : `<div class="tn-cr-kpi"><span>Start No.</span><strong>#${p.startNo || card.rank}</strong></div>`}
      <div class="tn-cr-kpi"><span>Points</span><strong>${card.points} / ${card.playedCount}</strong></div>
      <div class="tn-cr-kpi"><span>Score %</span><strong>${card.scorePct}%</strong></div>
      <div class="tn-cr-kpi"><span>W / D / L (Blk W)</span><strong>${card.wins}/${card.draws}/${card.losses} (${card.blackWins || 0})</strong></div>
      <div class="tn-cr-kpi"><span>DE (Head-to-Head)</span><strong>${card.deApplicable ? card.directEncounter : '—'}</strong></div>
      <div class="tn-cr-kpi"><span>BH-1 / BH / SB</span><strong>${card.buchholzCut1} / ${card.buchholz} / ${card.sonneborn}</strong><small>${card.oppScoresSorted?.length ? `Opp: ${card.oppScoresSorted.join(', ')}` : 'No opponents'}</small></div>
      <div class="tn-cr-kpi"><span>Avg Opp Rtg</span><strong>${card.avgOppRating ?? '—'}</strong></div>
      <div class="tn-cr-kpi"><span>Performance (Rp)</span><strong>${card.perfRating ?? '—'}</strong></div>
      <div class="tn-cr-kpi tn-cr-kpi--gold">
        <span>NCU Rating (K=${card.kFactor})</span>
        <strong>${card.ratingBefore} → ${card.ratingAfter} <em class="${deltaCls}">(${deltaSign}${card.ratingChange})</em></strong>
        <small>${card.isFinalRating ? 'Official final' : 'Live estimate (updates on Finish)'}</small>
      </div>
    </div>

    <h4 class="tn-cr-sec">Opponents Played &amp; Round History</h4>
    <div class="tn-tablewrap">
      <table class="tn-table">
        <thead>
          <tr>
            <th class="num">Rd</th>
            <th class="num">Bo.</th>
            <th>Col</th>
            <th>Opponent</th>
            <th class="num">Rtg</th>
            <th style="text-align:center;">Res</th>
            <th class="num">Pts</th>
            <th class="num">Δ Rtg</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

export function playerProfileModalHtml(playerId, players, games, tournament, opts = {}) {
  if (!playerId) return '';
  const card = computePlayerCard(playerId, players, games, tournament);
  if (!card) return '';
  return `
    <div class="tn-modal-backdrop" data-action="close-player-modal-bg">
      <div class="tn-modal tn-cr-modal" role="dialog" aria-modal="true" aria-label="Player Profile">
        <div class="tn-row" style="justify-content:space-between;align-items:center;">
          <span class="tn-cr-eyebrow">Official Tournament Player Profile</span>
          <button type="button" class="tn-btn sm" data-action="close-player-modal">Close</button>
        </div>
        ${renderPlayerCardBodyHtml(card, opts)}
      </div>
    </div>
  `;
}
