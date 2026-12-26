// Chess-Results.com style Public Live Tournament Results page (#/live).
// No login required. Serves ONLY admin-published snapshots (zero private DOB/phone/email/studentId).
// Features: Tournament selection/categories, Parameters/Details, Starting rank, Alphabetical list,
// Statistics, Final Ranking crosstable, Board Pairings per round, Ranking list after any round,
// Prize List (with Not awarded slots), Search, Player Info modal (with Rp), Excel (.xlsx), PDF & QR Code.

import './tournament-hosting.css';
import { publicApi } from './tournamentApi.js';
import { esc, statusPill, tournamentMeta, boardsHtml, standingsHtml, arbitersStripHtml, fedFlagHtml } from './tournamentParts.js';
import { exportStandingsPdf, exportRoundPairingsPdf, exportPrizeSheetPdf } from '../../utils/tournamentPdfExport.js';
import { exportFullTournamentExcel, exportRankingListExcel, exportRoundPairingsExcel } from '../../utils/tournamentExcelExport.js';
import { computeStandings, computePrizeAssignments, computeCrosstable, getAwardColorSpec, isFemalePlayer, normalizeGender, isForfeitResult, getConfiguredCategories, normalizeCategoryRanges, formatCategoryRangeLabel, groupOfficialsByAddedRole } from '../../utils/tournamentEngine.js';
import { playerProfileModalHtml } from './TournamentPlayerProfileModal.js';

const REFRESH_MS = 10000;

function fmtUpdateStamp(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const pad = n => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function renderPublicLiveTournamentView(container, options = {}) {
  const S = {
    id: options.tournamentId || '',
    list: [],
    ratings: [],
    data: null,
    tab: 'events',           // list screen: 'events' | 'ratings'
    view: 'ranking',         // detail screen: 'starting' | 'alpha' | 'stats' | 'crosstable' | 'pairings' | 'ranking' | 'prizes'
    round: 0,                // used by pairings & ranking after round
    catFilter: 'ALL',
    genderFilter: 'ALL',
    awardsFilter: 'ALL',
    prizeTab: 'ALL',
    roundCatFilter: 'ALL',
    search: '',
    letterFilter: 'ALL',
    showDetails: false,
    showQr: false,
    viewingPlayerId: null,
    error: '',
    updated: null,
    loading: true
  };
  let timer = null;
  let stopped = false;
  let inFlight = false;
  let lastFetchAt = 0;
  let lastSig = '';

  const clock = d => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  function getCats(t, players) {
    return getConfiguredCategories(t, players);
  }

  function getCatRangeMeta(t, catName) {
    const ranges = normalizeCategoryRanges(t?.categoryRanges || []);
    return ranges.find(r => r.name.toLowerCase() === String(catName || '').trim().toLowerCase()) || null;
  }

  function computeSig() {
    if (S.id) {
      return `d|${S.id}|${S.view}|${S.round}|${S.catFilter}|${S.genderFilter}|${S.awardsFilter}|${S.prizeTab}|${S.roundCatFilter}|${S.search}|${S.showDetails}|${S.showQr}|${S.loading}|${S.error}|${S.data?.tournament?.updatedAt || ''}|${S.data?.tournament?.publishedAt || ''}|${S.data?.tournament?.revisedAt || ''}|${(S.data?.games || []).map(g => `${g.id}:${g.result}`).join(',')}|${(S.data?.players || []).map(p => `${p.id}:${p.category}:${p.ratingBefore}:${p.ratingAfter}:${p.gender}:${p.withdrawn}`).join(',')}`;
    }
    if (S.tab === 'ratings') {
      return `r|${S.loading}|${S.error}|${(S.ratings || []).map(r => `${r.name}:${r.rating}:${r.games}`).join(',')}`;
    }
    return `l|${S.loading}|${S.error}|${(S.list || []).map(t => `${t.id}:${t.status}:${t.currentRound}:${t.playerCount}:${t.updatedAt || ''}`).join(',')}`;
  }

  async function refresh(force = false) {
    if (stopped || inFlight) return;
    if (!force && Date.now() - lastFetchAt < 2500) return;
    inFlight = true;
    lastFetchAt = Date.now();
    try {
      if (S.id) {
        const data = await publicApi.get(S.id);
        const prevLatest = S.data?.tournament.currentRound || 0;
        S.data = data;
        const latest = data.tournament.currentRound;
        if (!S.round || S.round === prevLatest) S.round = latest;
        if (latest === 0 && S.view === 'ranking') S.view = 'starting';
      } else if (S.tab === 'ratings') {
        S.ratings = (await publicApi.ratings()).ratings || [];
      } else {
        S.list = (await publicApi.list()).tournaments || [];
      }
      S.error = ''; S.updated = new Date();
    } catch (e) { S.error = e.message; }
    S.loading = false;
    inFlight = false;
    if (!stopped) {
      const nextSig = computeSig();
      if (nextSig !== lastSig) {
        lastSig = nextSig;
        draw();
      } else {
        const updEl = container.querySelector('.tn-updated');
        if (updEl && S.data?.tournament && S.updated) {
          updEl.textContent = `${S.data.tournament.status === 'live' ? 'Auto-refreshes every 10s. ' : ''}Last checked ${clock(S.updated)}.`;
        }
      }
    }
  }

  const head = (title, sub) => `<div class="tn-head"><div><h1 class="tn-title">${esc(title)}</h1><p class="tn-sub">${esc(sub)}</p></div><a href="#/my-tournaments" class="tn-btn sm" style="text-decoration:none;">My Player Profile</a></div>`;
  const err = () => {
    if (!S.error) return '';
    if (/not been published yet/i.test(S.error)) {
      return `<div class="tn-notice warn" role="status">${esc(S.error)} Please check back once the admin publishes the results.</div>`;
    }
    return `<div class="tn-notice error" role="alert">${esc(S.error)} Retrying automatically...</div>`;
  };

  function listView() {
    const tabs = `<div class="tn-steps"><button data-action="tab" data-tab="events" aria-current="${S.tab !== 'ratings'}">Tournaments</button>
      <button data-action="tab" data-tab="ratings" aria-current="${S.tab === 'ratings'}">NCU rating list</button></div>`;
    if (S.tab === 'ratings') {
      const rows = (S.ratings || []).map((r, i) => `<tr><td class="num">${i + 1}</td><td><strong>${esc(r.name)}</strong></td><td class="num"><strong>${r.rating}</strong></td><td class="num">${r.games}</td></tr>`).join('');
      return `${head('NCU Rating List', 'Official club ratings earned in tournaments hosted by Nintavur Chess Union (1200 start, FIDE K=40 / K=20).')}${tabs}${err()}
        ${rows ? `<div class="tn-card"><div class="tn-tablewrap"><table class="tn-table"><thead><tr><th class="num">#</th><th>Player</th><th class="num">Rating</th><th class="num">Games</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
          : (S.loading ? '<div class="tn-empty">Loading...</div>' : '<div class="tn-empty">No ratings yet. They appear after the first tournament finishes.</div>')}`;
    }
    const cards = S.list.map(t => `<button class="tn-item" data-action="open" data-id="${t.id}">
      <div class="tn-row" style="justify-content:space-between;width:100%;"><strong>${esc(t.name)}</strong>${statusPill(t)}</div>
      <span class="tn-meta">${tournamentMeta(t)}</span>
      <span class="tn-meta">${t.playerCount} players · round ${t.currentRound} of ${t.roundsTotal}</span></button>`).join('');
    return `${head('NCU Tournaments', 'Published live pairings, starting ranks, crosstables, standings & prize winners.')}${tabs}${err()}
      ${cards ? `<div class="tn-list">${cards}</div>` : (S.loading ? '<div class="tn-empty">Loading...</div>' : '<div class="tn-empty">No published tournaments yet. Check back once the admin publishes results.</div>')}`;
  }

  function matchSearch(p) {
    if (S.letterFilter && S.letterFilter !== 'ALL') {
      if (String(p?.name || '').trim().charAt(0).toUpperCase() !== S.letterFilter) return false;
    }
    const q = String(S.search || '').trim().toLowerCase();
    if (!q) return true;
    return `${p.name || ''} ${p.startNo || ''} ${p.club || ''} ${p.fideId || ''} ${p.category || ''}`.toLowerCase().includes(q);
  }

  function filterPlayersList(players) {
    return (players || []).filter(p => {
      if (S.catFilter !== 'ALL' && (p.category || 'Open') !== S.catFilter) return false;
      const g = normalizeGender(S.genderFilter);
      if (g && normalizeGender(p.gender) !== g) return false;
      return matchSearch(p);
    });
  }

  function startingOrAlphaHtml(players, alpha = false) {
    const list = filterPlayersList(players).slice().sort((a, b) =>
      alpha ? String(a.name || '').localeCompare(String(b.name || '')) : ((a.startNo || 0) - (b.startNo || 0))
    );
    if (!list.length) return '<div class="tn-empty">No players match your search/filter.</div>';
    return `<div class="tn-tablewrap"><table class="tn-table tn-cr-table">
      <thead><tr><th class="num">No.</th><th>Name</th><th class="tn-st-desk">G</th><th>Cat</th><th class="tn-st-desk">FideID</th><th class="num">Rtg</th><th class="tn-st-desk">Club / City</th></tr></thead>
      <tbody>${list.map(p => `<tr class="${isFemalePlayer(p) ? 'tn-row-female' : ''}">
        <td class="num">${p.startNo || ''}</td>
        <td>${fedFlagHtml(p.federation || S.data?.tournament?.federation || 'SRI')}<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(p.id)}"><strong>${esc(p.name)}</strong>${isFemalePlayer(p) ? ' <span class="tn-w-badge">W</span>' : ''}</button><div class="tn-st-mob-sub">${esc(p.club || 'NCU')}${p.fideId ? ` · FIDE ${esc(p.fideId)}` : ''}</div></td>
        <td class="tn-st-desk">${normalizeGender(p.gender) || '—'}</td>
        <td><span class="tn-cat-chip">${esc(p.category || 'Open')}</span></td>
        <td class="tn-st-desk">${esc(p.fideId || '')}</td>
        <td class="num"><strong>${p.ratingBefore || 1200}</strong></td>
        <td class="tn-st-desk">${esc(p.club || 'NCU')}</td>
      </tr>`).join('')}</tbody></table></div>`;
  }

  function statsHtml(t, players, games) {
    const active = players.filter(p => !p.withdrawn).length;
    const withdrawn = players.length - active;
    const females = players.filter(p => isFemalePlayer(p)).length;
    const males = players.filter(p => normalizeGender(p.gender) === 'M').length;
    const fideRated = players.filter(p => (Number(p.fideRating) || 0) > 0).length;
    const avgRtg = players.length ? Math.round(players.reduce((s, p) => s + (Number(p.ratingBefore) || 1200), 0) / players.length) : 1200;
    const topRtg = players.length ? Math.max(...players.map(p => Number(p.ratingBefore) || 1200)) : 1200;
    const playedGames = games.filter(g => g.result && g.result !== 'bye');
    const wWins = playedGames.filter(g => g.result === '1-0').length;
    const draws = playedGames.filter(g => g.result === '1/2-1/2').length;
    const bWins = playedGames.filter(g => g.result === '0-1').length;
    const forfeits = playedGames.filter(g => isForfeitResult(g.result)).length;
    const byes = games.filter(g => g.result === 'bye').length;

    const cats = getCats(t, players);
    const catRows = cats.map(c => {
      const cp = players.filter(p => (p.category || 'Open') === c);
      return `<tr><td><strong>${esc(c)}</strong></td><td class="num">${cp.length}</td><td class="num">${cp.filter(p => isFemalePlayer(p)).length}</td><td class="num">${cp.length ? Math.round(cp.reduce((s, p) => s + (p.ratingBefore || 1200), 0) / cp.length) : '—'}</td></tr>`;
    }).join('');

    return `
      <div class="tn-cr-kpis" style="margin-bottom:14px;">
        <div class="tn-cr-kpi"><span>Total Players</span><strong>${players.length}</strong><small>${active} active · ${withdrawn} withdrawn</small></div>
        <div class="tn-cr-kpi"><span>Gender Split</span><strong>${males} M / ${females} W</strong></div>
        <div class="tn-cr-kpi"><span>FIDE Rated</span><strong>${fideRated}</strong><small>${players.length - fideRated} unrated</small></div>
        <div class="tn-cr-kpi"><span>Avg / Top NCU Rtg</span><strong>${avgRtg} / ${topRtg}</strong></div>
        <div class="tn-cr-kpi"><span>Games Played</span><strong>${playedGames.length}</strong><small>${byes} byes · ${forfeits} forfeits</small></div>
        <div class="tn-cr-kpi"><span>W / D / B Wins</span><strong>${wWins} / ${draws} / ${bWins}</strong></div>
      </div>
      <div class="tn-tablewrap"><table class="tn-table"><thead><tr><th>Category</th><th class="num">Players</th><th class="num">Women</th><th class="num">Avg Rtg</th></tr></thead><tbody>${catRows}</tbody></table></div>
    `;
  }

  function crosstableHtml(t, players, games) {
    const { maxRound, rows } = computeCrosstable(players, games, t.currentRound);
    const filtered = rows.filter(r => {
      if (S.catFilter !== 'ALL' && (r.player.category || 'Open') !== S.catFilter) return false;
      const g = normalizeGender(S.genderFilter);
      if (g && normalizeGender(r.player.gender) !== g) return false;
      return matchSearch(r.player);
    });
    if (!filtered.length) return '<div class="tn-empty">No players match your search/filter.</div>';
    const rCols = Array.from({ length: maxRound }, (_, i) => `<th class="num">R${i + 1}</th>`).join('');
    return `<div class="tn-tablewrap"><table class="tn-table tn-cr-table tn-crosstable">
      <thead><tr><th class="num">Rk</th><th class="num">SNo</th><th>Name</th><th class="num">Rtg</th>${rCols}<th class="num">Pts</th><th class="num">BH</th><th class="num">SB</th></tr></thead>
      <tbody>${filtered.map(r => `<tr class="${isFemalePlayer(r.player) ? 'tn-row-female' : ''}">
        <td class="num"><strong>${r.rank}</strong></td>
        <td class="num">${r.player.startNo || ''}</td>
        <td style="white-space:nowrap;">${fedFlagHtml(r.player.federation || t.federation || 'SRI')}<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(r.player.id)}"><strong>${esc(r.player.name)}</strong>${isFemalePlayer(r.player) ? ' <span class="tn-w-badge">W</span>' : ''}</button></td>
        <td class="num">${r.player.ratingBefore || 1200}</td>
        ${r.roundCells.map(c => `<td class="num tn-ct-cell">${esc(c.text)}</td>`).join('')}
        <td class="num"><strong>${r.points}</strong></td>
        <td class="num">${r.buchholz}</td>
        <td class="num">${r.sonneborn}</td>
      </tr>`).join('')}</tbody></table></div>
      <p class="tn-meta" style="margin:8px 0 0;font-size:0.76rem;">Cell format: <b>Opp# + color (w/b) + score (1 / ½ / 0 / +F / -F)</b>, e.g. <code>5w1</code> = beat #5 with White.</p>`;
  }

  function officialsHtml(t) {
    const groups = groupOfficialsByAddedRole(t?.arbiters || []);
    if (!groups.length) {
      return t?.arbiter
        ? `<div class="tn-arb-strip"><span class="tn-arb-chip"><strong>Chief Arbiter:</strong> ${esc(t.arbiter)}</span></div>`
        : '<div class="tn-empty">No officials listed for this tournament yet.</div>';
    }
    return `<div style="display:flex;flex-direction:column;gap:14px;">
      ${groups.map(grp => `
        <div>
          <h4 style="margin:0 0 8px;font-size:0.86rem;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-secondary);">${esc(grp.label)}</h4>
          <div class="tn-tablewrap">
            <table class="tn-table">
              <thead><tr><th>Role</th><th>Name</th><th>Level</th><th>Contact</th><th>Assignment</th></tr></thead>
              <tbody>
                ${grp.roles.map(({ role, members }) => members.map(a => {
                  const telHref = a.phone ? `tel:${String(a.phone).replace(/[^\d+]/g, '')}` : '';
                  const range = a.boardFrom ? `Boards ${a.boardFrom}${a.boardTo && Number(a.boardTo) !== Number(a.boardFrom) ? `–${a.boardTo}` : ''}` : '';
                  const assign = [a.category, range].filter(Boolean).join(' · ') || '—';
                  return `<tr>
                    <td><span class="tn-cat-chip">${esc(role)}</span></td>
                    <td><strong>${esc(a.name)}</strong></td>
                    <td>${a.title ? `<strong>${esc(a.title)}</strong>` : '—'}</td>
                    <td>${a.phone ? `<a href="${esc(telHref)}" style="color:var(--info,#2563eb);font-weight:700;text-decoration:none;white-space:nowrap;">☎ ${esc(a.phone)}</a>` : '—'}</td>
                    <td>${esc(assign)}</td>
                  </tr>`;
                }).join('')).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `).join('')}
    </div>`;
  }

  function prizesHtml(t, players, games) {
    const onePrize = t.onePrizePerPlayer !== undefined ? Boolean(t.onePrizePerPlayer) : true;
    const allStandings = computeStandings(players, games);
    const { assignments } = computePrizeAssignments(allStandings, t.awards, t.tournamentMode, { onePrizePerPlayer: onePrize });
    const awardTypeLabel = { trophy: 'Trophy', medal: 'Medal', cash: 'Cash', certificate: 'Cert' };
    const cats = getCats(t, players);
    const prizeTabs = [
      { key: 'ALL', label: `All Prizes (${assignments.length})` },
      { key: 'OVERALL', label: 'Open / Overall' },
      ...cats.filter(c => !/^open$/i.test(c)).map(c => ({ key: c, label: c })),
      { key: 'WOMEN', label: 'Women (W)' },
      { key: 'SPECIAL', label: 'Special' }
    ];
    const filtered = assignments.filter(a => {
      if (S.prizeTab === 'ALL') return true;
      if (S.prizeTab === 'OVERALL') return !a.manual && (a.scope === 'overall' || String(a.category || '').toLowerCase() === 'overall');
      if (S.prizeTab === 'WOMEN') return normalizeGender(a.gender) === 'F';
      if (S.prizeTab === 'SPECIAL') return Boolean(a.manual);
      return String(a.category || '').trim().toLowerCase() === String(S.prizeTab || '').trim().toLowerCase();
    });
    const activeMeta = !['ALL', 'OVERALL', 'WOMEN', 'SPECIAL'].includes(S.prizeTab) ? getCatRangeMeta(t, S.prizeTab) : null;
    const activeCount = activeMeta
      ? players.filter(p => (String(p.category || 'Open').trim() || 'Open').toLowerCase() === activeMeta.name.toLowerCase()).length
      : 0;
    return `
      <div class="tn-filter-bar" role="tablist" aria-label="Prize category tabs" style="margin-bottom:10px;">
        ${prizeTabs.map(pt => `<button type="button" role="tab" aria-selected="${S.prizeTab === pt.key}" class="tn-filter-chip ${pt.key === 'WOMEN' ? 'is-women' : ''} ${S.prizeTab === pt.key ? 'is-active' : ''}" data-action="prize-tab" data-tab="${esc(pt.key)}">${esc(pt.label)}</button>`).join('')}
      </div>
      ${activeMeta ? `
        <div class="tn-notice ok" style="margin:0 0 10px;">
          <strong>${esc(activeMeta.name)}</strong> · ${esc(formatCategoryRangeLabel(activeMeta))} · ${activeCount} player${activeCount === 1 ? '' : 's'}
          ${onePrize ? ' · Open championship winners are skipped so category medals go to the next eligible players.' : ''}
        </div>
      ` : (onePrize ? `<p class="tn-meta" style="margin:0 0 10px;font-size:0.78rem;">Rule: <strong>One main prize per player</strong> — Open champions are skipped for age-category medals so medals pass to the next eligible players.</p>` : '')}
      <div class="tn-tablewrap"><table class="tn-table tn-standings-table">
        <thead><tr><th class="num">Ord</th><th>Prize</th><th>Category</th><th>Award</th><th>Winner</th><th class="num">Open Rk</th><th class="num">Pts</th></tr></thead>
        <tbody>${filtered.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:16px;color:var(--text-secondary);">No prizes listed for this category yet.</td></tr>` : filtered.map(a => {
          const sp = a.spec || getAwardColorSpec(a.color);
          const rowCls = a.status === 'awarded' ? 'tn-award-row' : '';
          const rowSty = a.status === 'awarded' ? `background:${sp.bg};color:${sp.fg};` : '';
          return `<tr class="${rowCls}" style="${rowSty}">
            <td class="num">${a.priority}</td>
            <td><strong>${esc(a.label)}</strong></td>
            <td><span class="tn-cat-chip">${esc(a.category || 'Overall')}</span></td>
            <td>${esc(awardTypeLabel[a.awardType] || 'Trophy')}</td>
            <td>${a.winner ? `<button type="button" class="tn-player-link" data-action="view-player" data-player-id="${esc(a.winner.player.id)}"><strong>${esc(a.winner.player.name)}</strong>${isFemalePlayer(a.winner.player) ? ' <span class="tn-w-badge">W</span>' : ''}</button>` : '<span class="tn-aw-not-awarded">Not awarded</span>'}</td>
            <td class="num">${a.winner ? a.winner.rank : '—'}</td>
            <td class="num">${a.winner ? a.winner.points : '—'}</td>
          </tr>`;
        }).join('')}</tbody></table></div>`;
  }

  async function exportExcel() {
    if (!S.data) return;
    const { tournament: t, players, games } = S.data;
    await exportFullTournamentExcel(t, players, games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter });
  }

  function qrModalHtml(t) {
    if (!S.showQr) return '';
    const url = `${window.location.origin}${window.location.pathname}#/live?t=${encodeURIComponent(t.id)}`;
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}`;
    return `<div class="tn-modal-backdrop" data-action="close-qr-bg">
      <div class="tn-modal" style="max-width:380px;text-align:center;" role="dialog" aria-modal="true" aria-label="QR Code">
        <div class="tn-row" style="justify-content:space-between;align-items:center;"><h3 style="margin:0;">Share &amp; QR Code</h3><button type="button" class="tn-btn sm" data-action="close-qr">Close</button></div>
        <div style="display:flex;justify-content:center;padding:10px;background:#fff;border-radius:14px;">
          <img src="${qrSrc}" alt="Tournament QR Code" width="220" height="220" />
        </div>
        <input class="tn-input" readonly value="${esc(url)}" />
        <button type="button" class="tn-btn primary" data-action="copy-qr-url">Copy Live Link</button>
      </div>
    </div>`;
  }

  function detailView() {
    if (!S.data) return `${head('Tournament', '')}${err()}<div class="tn-empty">${S.loading ? 'Loading...' : 'Tournament not found.'}</div>
      <p><button class="tn-btn" data-action="back">All tournaments</button></p>`;
    const { tournament: t, players, games } = S.data;
    const rounds = Array.from({ length: t.currentRound }, (_, i) => i + 1);
    const cats = getCats(t, players);
    const finished = t.status === 'finished';
    const gamesUpTo = S.round > 0 && S.round < t.currentRound ? games.filter(g => g.round <= S.round) : games;

    const searchFilteredPlayers = S.search.trim() ? players.filter(matchSearch) : players;

    const viewTitles = {
      starting: 'Starting rank',
      alpha: 'Alphabetical list',
      stats: 'Tournament statistics',
      crosstable: `Final Ranking crosstable (${t.currentRound} rounds)`,
      pairings: `Pairings / Results — Round ${S.round}`,
      ranking: finished && (!S.round || S.round === t.currentRound) ? 'Final Ranking' : `Ranking list after Round ${S.round || t.currentRound}`,
      prizes: 'Prize List & Ceremony Sheet',
      officials: 'Arbiters, Organizing Officials & Appeals Committee'
    };

    let bodyHtml = '';
    if (S.view === 'starting') bodyHtml = startingOrAlphaHtml(players, false);
    else if (S.view === 'alpha') bodyHtml = startingOrAlphaHtml(players, true);
    else if (S.view === 'stats') bodyHtml = statsHtml(t, players, games);
    else if (S.view === 'crosstable') bodyHtml = crosstableHtml(t, players, games);
    else if (S.view === 'prizes') bodyHtml = prizesHtml(t, players, games);
    else if (S.view === 'officials') bodyHtml = officialsHtml(t);
    else if (S.view === 'pairings') {
      bodyHtml = rounds.length
        ? boardsHtml(players, games, S.round || t.currentRound, false, { tournament: t, categoryFilter: S.catFilter, searchQuery: S.search, letterFilter: S.letterFilter })
        : '<div class="tn-empty">Pairings appear after Round 1 is published.</div>';
    } else {
      bodyHtml = standingsHtml(players, gamesUpTo, finished && (!S.round || S.round === t.currentRound), {
        tournament: t,
        categoryFilter: S.catFilter,
        genderFilter: S.genderFilter,
        awardsFilter: S.awardsFilter,
        searchQuery: S.search,
        letterFilter: S.letterFilter
      });
    }

    const linkCls = (active) => `tn-cr-link${active ? ' is-current' : ''}`;

    return `
      <div class="tn-head" style="margin-bottom:8px;">
        <button class="tn-btn sm" data-action="back">← All Tournaments</button>
        <div class="tn-row" style="gap:6px;">
          ${statusPill(t)}
          <a href="#/my-tournaments" class="tn-btn sm" style="text-decoration:none;">My Player Profile</a>
        </div>
      </div>

      <div class="tn-cr-navbox">
        <h1 class="tn-cr-heading">${esc(t.name)}</h1>
        <p class="tn-cr-stamp">Last update ${esc(fmtUpdateStamp(t.publishedAt || t.updatedAt))}${t.arbiter ? ` · Chief Arbiter: ${esc(t.arbiter)}` : ''}</p>
        <table class="tn-cr-meta-grid">
          <tbody>
            <tr>
              <th>Category</th>
              <td>
                <button type="button" class="${linkCls(S.catFilter === 'ALL' && S.genderFilter === 'ALL')}" data-action="cat-filter" data-cat="ALL">All</button>
                ${cats.map(c => `, <button type="button" class="${linkCls(S.catFilter === c)}" data-action="cat-filter" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
                , <button type="button" class="${linkCls(S.genderFilter === 'F')}" data-action="gender-filter" data-gender="${S.genderFilter === 'F' ? 'ALL' : 'F'}">Women (W)</button>
              </td>
            </tr>
            <tr>
              <th>Parameters</th>
              <td>
                <button type="button" class="${linkCls(S.showDetails)}" data-action="toggle-details">${S.showDetails ? 'Hide tournament details' : 'Show tournament details'}</button>
              </td>
            </tr>
            <tr>
              <th>Lists</th>
              <td>
                <button type="button" class="${linkCls(S.view === 'starting')}" data-action="set-view" data-view="starting">Starting rank</button>,
                <button type="button" class="${linkCls(S.view === 'alpha')}" data-action="set-view" data-view="alpha">Alphabetical list</button>,
                <button type="button" class="${linkCls(S.view === 'stats')}" data-action="set-view" data-view="stats">Statistics</button>,
                <button type="button" class="${linkCls(S.view === 'crosstable')}" data-action="set-view" data-view="crosstable">Ranking crosstable</button>,
                <button type="button" class="${linkCls(S.view === 'prizes')}" data-action="set-view" data-view="prizes">Prize list</button>${(Array.isArray(t.arbiters) && t.arbiters.length > 0) ? `,
                <button type="button" class="${linkCls(S.view === 'officials')}" data-action="set-view" data-view="officials">Officials &amp; Contacts</button>` : ''}
              </td>
            </tr>
            ${rounds.length ? `
              <tr>
                <th>Board Pairings</th>
                <td>${rounds.map(r => `<button type="button" class="${linkCls(S.view === 'pairings' && S.round === r)}" data-action="pick-pair-rd" data-round="${r}">Rd.${r}${r === t.currentRound ? `/${t.roundsTotal}` : ''}</button>`).join(', ')}, <button type="button" class="tn-cr-link" data-action="jump-not-paired">not paired</button></td>
              </tr>
              <tr>
                <th>Ranking list after</th>
                <td>${rounds.map(r => `<button type="button" class="${linkCls(S.view === 'ranking' && S.round === r)}" data-action="pick-rank-rd" data-round="${r}">Rd.${r}</button>`).join(', ')}</td>
              </tr>
            ` : ''}
            <tr>
              <th>Excel &amp; Print</th>
              <td>
                <button type="button" class="tn-cr-link" data-action="export-xlsx">Export All to Excel (.xlsx)</button>,
                <button type="button" class="tn-cr-link" data-action="export-xlsx-ranking">Ranking Excel</button>,
                ${rounds.length ? `<button type="button" class="tn-cr-link" data-action="export-xlsx-round">Rd.${S.round || t.currentRound} Pairings Excel</button>,` : ''}
                <button type="button" class="tn-cr-link" data-action="pdf-standings">Standings PDF</button>,
                ${rounds.length ? `<button type="button" class="tn-cr-link" data-action="pdf-round">Rd.${S.round || t.currentRound} Pairings PDF</button>,` : ''}
                <button type="button" class="tn-cr-link" data-action="pdf-prize-sheet">Prize Sheet PDF</button>,
                <button type="button" class="tn-cr-link" data-action="open-qr">QR-Code</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      ${S.showDetails ? `
        <div class="tn-card" style="padding:12px 16px;">
          <div class="tn-cr-kpis">
            <div class="tn-cr-kpi"><span>Venue / City</span><strong>${esc([t.venue, t.city].filter(Boolean).join(', ') || 'Nintavur')}</strong></div>
            <div class="tn-cr-kpi"><span>Dates</span><strong>${esc([t.startDate, t.endDate && t.endDate !== t.startDate ? t.endDate : ''].filter(Boolean).join(' to ') || '—')}</strong></div>
            <div class="tn-cr-kpi"><span>Time Control</span><strong>${esc(t.timeControl || '—')}</strong></div>
            <div class="tn-cr-kpi"><span>Format</span><strong>${t.tournamentMode === 'category' ? 'Separate Categories' : 'One Open Swiss'}</strong></div>
            <div class="tn-cr-kpi"><span>Tiebreaks</span><strong>Pts · BH · SB · Wins</strong></div>
            <div class="tn-cr-kpi"><span>Rating System</span><strong>${t.fideRated ? 'FIDE Rated' : 'NCU (1200, K40/20)'}</strong></div>
          </div>
          <div style="margin-top:10px;">${arbitersStripHtml(t)}</div>
        </div>
      ` : ''}

      ${(Array.isArray(t.arbiters) && t.arbiters.length > 0 && S.view !== 'officials') ? `<div class="tn-card" style="padding:10px 14px;">${arbitersStripHtml(t)}</div>` : ''}
      ${t.revisedAt ? `<div class="tn-revised-banner" role="status"><span>Pairings revised</span><span style="font-weight:500;">${esc(t.revisedNote || 'Latest round updated')}</span></div>` : ''}
      ${err()}

      <div class="tn-cr-searchbar" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div class="tn-row" style="gap:8px;align-items:center;">
          <label class="tn-st-desk" for="tn-pub-search">Search player</label>
          <input id="tn-pub-search" type="search" class="tn-input" style="max-width:300px;min-height:34px;" value="${esc(S.search)}" placeholder="Search name, #, school or FIDE ID..." />
          ${(S.search || S.letterFilter !== 'ALL') ? `<button type="button" class="tn-btn sm" data-action="clear-search">Clear</button>` : ''}
        </div>
        ${(() => {
          const letters = [...new Set((players || []).map(p => String(p?.name || '').trim().charAt(0).toUpperCase()).filter(ch => /^[A-Z0-9]$/.test(ch)))].sort();
          if (letters.length <= 1) return '';
          return `<div class="tn-filter-bar" role="group" aria-label="Filter by first letter" style="margin:0;gap:3px;">
            <button type="button" class="tn-filter-chip ${S.letterFilter === 'ALL' ? 'is-active' : ''}" data-action="letter-filter" data-letter="ALL" style="padding:2px 8px;min-height:26px;font-size:0.74rem;">All</button>
            ${letters.map(ch => `<button type="button" class="tn-filter-chip ${S.letterFilter === ch ? 'is-active' : ''}" data-action="letter-filter" data-letter="${ch}" style="padding:2px 7px;min-height:26px;font-size:0.74rem;min-width:26px;">${ch}</button>`).join('')}
          </div>`;
        })()}
      </div>

      <div class="tn-card" style="padding:14px;">
        <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;">${esc(viewTitles[S.view] || 'Results')}</h3>
          ${S.view === 'ranking' ? `<div class="tn-row" style="gap:5px;">
            <button type="button" class="tn-filter-chip ${S.awardsFilter === 'ALL' ? 'is-active' : ''}" data-action="awards-filter" data-val="ALL">All</button>
            <button type="button" class="tn-filter-chip is-gold ${S.awardsFilter === 'TOP3' ? 'is-active' : ''}" data-action="awards-filter" data-val="TOP3">Top 1–3</button>
          </div>` : ''}
        </div>
        ${S.view !== 'prizes' && S.view !== 'stats' && S.view !== 'officials' && cats.length > 0 ? `
          <div class="tn-filter-bar" role="group" aria-label="Age category filter" style="margin-bottom:8px;">
            <button type="button" class="tn-filter-chip ${S.catFilter === 'ALL' && S.genderFilter === 'ALL' ? 'is-active' : ''}" data-action="cat-filter" data-cat="ALL">All (Open)</button>
            ${cats.map(c => {
              const rm = getCatRangeMeta(t, c);
              const tip = rm ? formatCategoryRangeLabel(rm) : '';
              return `<button type="button" class="tn-filter-chip ${S.catFilter === c ? 'is-active' : ''}" data-action="cat-filter" data-cat="${esc(c)}" title="${esc(tip)}">${esc(c)}</button>`;
            }).join('')}
            <button type="button" class="tn-filter-chip is-women ${S.genderFilter === 'F' ? 'is-active' : ''}" data-action="gender-filter" data-gender="${S.genderFilter === 'F' ? 'ALL' : 'F'}">Women (W)</button>
          </div>
        ` : ''}
        ${S.view !== 'prizes' && S.view !== 'stats' && S.view !== 'officials' && S.catFilter !== 'ALL' ? (() => {
          const rm = getCatRangeMeta(t, S.catFilter);
          const cnt = players.filter(p => (String(p.category || 'Open').trim() || 'Open') === S.catFilter).length;
          return `<div class="tn-notice ok" style="margin:0 0 10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <div>
              <strong>${esc(S.catFilter)}</strong>
              ${rm ? ` · <span>Eligibility: <strong>${esc(formatCategoryRangeLabel(rm))}</strong></span>` : ''}
              · <span>${cnt} player${cnt === 1 ? '' : 's'}</span>
            </div>
            <button type="button" class="tn-btn sm" data-action="cat-filter" data-cat="ALL">Show All</button>
          </div>`;
        })() : ''}
        ${bodyHtml}
      </div>

      <p class="tn-updated">${t.status === 'live' ? 'Auto-refreshes every 10s. ' : ''}${S.updated ? `Last checked ${clock(S.updated)}.` : ''}</p>
      ${qrModalHtml(t)}`;
  }

  function draw() {
    lastSig = computeSig();
    const modal = S.id && S.data ? playerProfileModalHtml(S.viewingPlayerId, S.data.players, S.data.games, S.data.tournament, { clickableOpponents: true, showPrivateContact: false }) : '';
    container.innerHTML = `<div class="tn-page">${S.id ? detailView() : listView()}${modal}</div>`;
  }

  function onInput(e) {
    if (e.target?.id === 'tn-pub-search') {
      S.search = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-pub-search');
      if (inp) { inp.focus(); if (typeof pos === 'number') inp.setSelectionRange(pos, pos); }
    }
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === 'view-player') { S.viewingPlayerId = el.dataset.playerId || null; draw(); return; }
    if (a === 'close-player-modal') { S.viewingPlayerId = null; draw(); return; }
    if (a === 'close-player-modal-bg') { if (e.target === el) { S.viewingPlayerId = null; draw(); } return; }
    if (a === 'open') { S.id = el.dataset.id; S.data = null; S.round = 0; S.view = 'ranking'; S.catFilter = 'ALL'; S.genderFilter = 'ALL'; S.awardsFilter = 'ALL'; S.prizeTab = 'ALL'; S.search = ''; S.showDetails = false; S.loading = true; history.replaceState(null, '', `#/live?t=${S.id}`); draw(); refresh(true); }
    if (a === 'back') { S.id = ''; S.data = null; S.tab = 'events'; S.loading = true; history.replaceState(null, '', '#/live'); draw(); refresh(true); }
    if (a === 'tab') { S.tab = el.dataset.tab; if (!S.id) { S.loading = true; refresh(true); } draw(); }
    if (a === 'set-view') { S.view = el.dataset.view; draw(); }
    if (a === 'pick-pair-rd') { S.view = 'pairings'; S.round = Number(el.dataset.round); draw(); }
    if (a === 'jump-not-paired') {
      S.view = 'pairings';
      S.round = S.round || S.data?.tournament?.currentRound || 1;
      draw();
      setTimeout(() => document.getElementById('tn-not-paired')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
      return;
    }
    if (a === 'pick-rank-rd') { S.view = 'ranking'; S.round = Number(el.dataset.round); draw(); }
    if (a === 'toggle-details') { S.showDetails = !S.showDetails; draw(); }
    if (a === 'clear-search') { S.search = ''; S.letterFilter = 'ALL'; draw(); }
    if (a === 'letter-filter') { S.letterFilter = el.dataset.letter || 'ALL'; draw(); }
    if (a === 'cat-filter') { S.catFilter = el.dataset.cat || 'ALL'; if (S.catFilter === 'ALL') S.genderFilter = 'ALL'; draw(); }
    if (a === 'prize-tab') { S.prizeTab = el.dataset.tab || 'ALL'; draw(); }
    if (a === 'gender-filter') { S.genderFilter = el.dataset.gender || 'ALL'; draw(); }
    if (a === 'awards-filter') { S.awardsFilter = el.dataset.val || 'ALL'; draw(); }
    if (a === 'open-qr') { S.showQr = true; draw(); }
    if (a === 'close-qr') { S.showQr = false; draw(); }
    if (a === 'close-qr-bg') { if (e.target === el) { S.showQr = false; draw(); } return; }
    if (a === 'copy-qr-url' && S.data) {
      const url = `${window.location.origin}${window.location.pathname}#/live?t=${encodeURIComponent(S.data.tournament.id)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      el.textContent = 'Copied!';
    }
    if (a === 'export-xlsx') exportExcel().catch(() => {});
    if (a === 'export-xlsx-ranking' && S.data) exportRankingListExcel(S.data.tournament, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, upToRound: S.round || 0 }).catch(() => {});
    if (a === 'export-xlsx-round' && S.data) exportRoundPairingsExcel(S.data.tournament, S.data.players, S.data.games, S.round || S.data.tournament.currentRound, { categoryFilter: S.catFilter }).catch(() => {});
    if (a === 'pdf-prize-sheet' && S.data) exportPrizeSheetPdf(S.data.tournament, S.data.players, S.data.games);
    if (a === 'pdf-standings' && S.data) exportStandingsPdf(S.data.tournament, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter });
    if (a === 'pdf-round' && S.data) exportRoundPairingsPdf(S.data.tournament, S.data.players, S.data.games, S.round || S.data.tournament.currentRound, S.catFilter);
  }

  function onVisibilityChange() {
    if (!document.hidden && !stopped) refresh(false);
  }

  function start() {
    clearInterval(timer);
    timer = setInterval(() => { if (!document.hidden && !stopped) refresh(false); }, REFRESH_MS);
  }

  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  document.addEventListener('visibilitychange', onVisibilityChange);
  draw(); refresh(true); start();

  return function cleanup() {
    stopped = true; clearInterval(timer);
    container.removeEventListener('click', onClick);
    container.removeEventListener('input', onInput);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
