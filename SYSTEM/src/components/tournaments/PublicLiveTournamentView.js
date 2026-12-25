import './tournament-hosting.css';
import { publicApi } from './tournamentApi.js';
import { esc, statusPill, tournamentMeta, boardsHtml, standingsHtml, arbitersStripHtml } from './tournamentParts.js';
import { exportStandingsPdf, exportRoundPairingsPdf, exportPrizeSheetPdf } from '../../utils/tournamentPdfExport.js';
import { computeStandings, computePrizeAssignments, getAwardColorSpec, isFemalePlayer } from '../../utils/tournamentEngine.js';
import { playerProfileModalHtml } from './TournamentPlayerProfileModal.js';

const REFRESH_MS = 10000;

/**
 * Public live results page (#/live). No login required.
 * Shows all published tournaments (including Upcoming), FIDE single-view pairings table,
 * Age Category filters, Gold/Silver/Bronze medal highlights, Arbiters, and A4 PDF Export.
 */
export function renderPublicLiveTournamentView(container, options = {}) {
  const S = {
    id: options.tournamentId || '',
    list: [],
    ratings: [],
    data: null,
    tab: 'standings',
    round: 0,
    catFilter: 'ALL',
    genderFilter: 'ALL',
    awardsFilter: 'ALL',
    roundCatFilter: 'ALL',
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
    const cList = Array.isArray(t?.categories) ? t.categories : [];
    const fromP = (players || []).map(p => p.category || 'Open').filter(Boolean);
    return [...new Set([...cList, ...fromP])];
  }

  function computeSig() {
    if (S.id) {
      return `d|${S.id}|${S.tab}|${S.round}|${S.catFilter}|${S.genderFilter}|${S.awardsFilter}|${S.roundCatFilter}|${S.loading}|${S.error}|${S.data?.tournament?.updatedAt || ''}|${S.data?.tournament?.revisedAt || ''}|${(S.data?.games || []).map(g => `${g.id}:${g.result}`).join(',')}|${(S.data?.players || []).map(p => `${p.id}:${p.ratingBefore}:${p.ratingAfter}:${p.gender}:${p.withdrawn}`).join(',')}`;
    }
    if (S.tab === 'ratings') {
      return `r|${S.loading}|${S.error}|${(S.ratings || []).map(r => `${r.studentId}:${r.rating}:${r.games}`).join(',')}`;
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
          updEl.textContent = `${S.data.tournament.status === 'live' ? 'Updates every 10 seconds. ' : ''}Last updated ${clock(S.updated)}.`;
        }
      }
    }
  }

  function listView() {
    const tabs = `<div class="tn-steps"><button data-action="tab" data-tab="events" aria-current="${S.tab !== 'ratings'}">Tournaments</button>
      <button data-action="tab" data-tab="ratings" aria-current="${S.tab === 'ratings'}">NCU rating list</button></div>`;
    if (S.tab === 'ratings') {
      const rows = (S.ratings || []).map((r, i) => `<tr><td class="num">${i + 1}</td><td><strong>${esc(r.name)}</strong></td><td class="num"><strong>${r.rating}</strong></td><td class="num">${r.games}</td></tr>`).join('');
      return `${head('NCU Rating List', 'Official club ratings earned in tournaments hosted by Nintavur Chess Union.')}${tabs}${err()}
        ${rows ? `<div class="tn-card"><div class="tn-tablewrap"><table class="tn-table"><thead><tr><th class="num">#</th><th>Player</th><th class="num">Rating</th><th class="num">Games</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
          : (S.loading ? '<div class="tn-empty">Loading...</div>' : '<div class="tn-empty">No ratings yet. They appear after the first tournament update.</div>')}`;
    }
    const cards = S.list.map(t => `<button class="tn-item" data-action="open" data-id="${t.id}">
      <div class="tn-row" style="justify-content:space-between;width:100%;"><strong>${esc(t.name)}</strong>${statusPill(t)}</div>
      <span class="tn-meta">${tournamentMeta(t)}</span>
      <span class="tn-meta">${t.playerCount} players · round ${t.currentRound} of ${t.roundsTotal}</span></button>`).join('');
    return `${head('NCU Tournaments', 'Follow live pairings, results, age-category standings & medal winners.')}${tabs}${err()}
      ${cards ? `<div class="tn-list">${cards}</div>` : (S.loading ? '<div class="tn-empty">Loading...</div>' : '<div class="tn-empty">No tournaments published yet.</div>')}`;
  }

  const head = (title, sub) => `<div class="tn-head"><div><h1 class="tn-title">${esc(title)}</h1><p class="tn-sub">${esc(sub)}</p></div><a href="#/my-tournaments" class="tn-btn sm" style="text-decoration:none;">My Player Profile</a></div>`;
  const err = () => {
    if (!S.error) return '';
    if (/not been published yet/i.test(S.error)) {
      return `<div class="tn-notice warn" role="status">${esc(S.error)} Please check back once the admin publishes the results.</div>`;
    }
    return `<div class="tn-notice error" role="alert">${esc(S.error)} Retrying automatically...</div>`;
  };

  function detailView() {
    if (!S.data) return `${head('Tournament', '')}${err()}<div class="tn-empty">${S.loading ? 'Loading...' : 'Tournament not found.'}</div>
      <p><button class="tn-btn" data-action="back">All tournaments</button></p>`;
    const { tournament: t, players, games } = S.data;
    const rounds = Array.from({ length: t.currentRound }, (_, i) => i + 1);
    const cats = getCats(t, players);
    const finished = t.status === 'finished';

    const onePrize = t.onePrizePerPlayer !== undefined ? Boolean(t.onePrizePerPlayer) : true;
    const allStandings = computeStandings(players, games);
    const { assignments: prizeSlots } = computePrizeAssignments(allStandings, t.awards, t.tournamentMode, { onePrizePerPlayer: onePrize });
    const hasNotAwarded = prizeSlots.some(a => a.status === 'not_awarded');
    const body = S.tab === 'boards'
      ? `<div class="tn-card">
          <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
            <div class="tn-row">${rounds.map(r =>
              `<button class="tn-btn sm ${r === S.round ? 'primary' : ''}" data-action="round" data-round="${r}">Round ${r}</button>`).join('') || '<span class="tn-meta">Pairings appear when Round 1 starts.</span>'}</div>
            ${rounds.length ? `<button type="button" class="tn-btn sm" data-action="pdf-round">Export Round ${S.round} PDF (A4)</button>` : ''}
          </div>
          ${cats.length > 1 ? `<div class="tn-filter-bar">
            <button type="button" class="tn-filter-chip ${S.roundCatFilter === 'ALL' ? 'is-active' : ''}" data-action="round-cat" data-cat="ALL">All Categories</button>
            ${cats.map(c => `<button type="button" class="tn-filter-chip ${S.roundCatFilter === c ? 'is-active' : ''}" data-action="round-cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>` : ''}
          ${rounds.length ? boardsHtml(players, games, S.round, false, { tournament: t, categoryFilter: S.roundCatFilter }) : ''}
        </div>`
      : `<div class="tn-card">
          <div class="tn-row" style="justify-content:space-between;margin-bottom:10px;">
            <h3 style="margin:0;">${finished ? 'Final Standings' : `Standings${t.currentRound ? ` after Round ${t.currentRound}` : ''}`}</h3>
            <div class="tn-row">
              <button type="button" class="tn-btn sm" data-action="pdf-prize-sheet">Prize Sheet PDF (A4)</button>
              <button type="button" class="tn-btn sm" data-action="pdf-standings">Standings PDF (A4)</button>
              <button type="button" class="tn-btn sm" data-action="pdf-awards">Awards PDF (A4)</button>
            </div>
          </div>
          ${cats.length > 1 ? `<div class="tn-filter-bar">
            <button type="button" class="tn-filter-chip ${S.catFilter === 'ALL' ? 'is-active' : ''}" data-action="cat-filter" data-cat="ALL">All Categories</button>
            ${cats.map(c => `<button type="button" class="tn-filter-chip ${S.catFilter === c ? 'is-active' : ''}" data-action="cat-filter" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>` : ''}
          <div class="tn-filter-bar">
            <button type="button" class="tn-filter-chip ${S.genderFilter === 'ALL' ? 'is-active' : ''}" data-action="gender-filter" data-gender="ALL">All</button>
            <button type="button" class="tn-filter-chip is-women ${S.genderFilter === 'F' ? 'is-active' : ''}" data-action="gender-filter" data-gender="F">Women (W)</button>
            <button type="button" class="tn-filter-chip ${S.genderFilter === 'M' ? 'is-active' : ''}" data-action="gender-filter" data-gender="M">Men</button>
          </div>
          <div class="tn-filter-bar">
            <button type="button" class="tn-filter-chip ${S.awardsFilter === 'ALL' ? 'is-active' : ''}" data-action="awards-filter" data-val="ALL">All Players</button>
            <button type="button" class="tn-filter-chip is-gold ${S.awardsFilter === 'TOP3' ? 'is-active' : ''}" data-action="awards-filter" data-val="TOP3">Top 1–3 Prize Winners</button>
            <button type="button" class="tn-filter-chip is-gold ${S.awardsFilter === '1' ? 'is-active' : ''}" data-action="awards-filter" data-val="1">1st Gold</button>
            <button type="button" class="tn-filter-chip ${S.awardsFilter === '2' ? 'is-active' : ''}" data-action="awards-filter" data-val="2">2nd Silver</button>
            <button type="button" class="tn-filter-chip ${S.awardsFilter === '3' ? 'is-active' : ''}" data-action="awards-filter" data-val="3">3rd Bronze</button>
          </div>
          ${standingsHtml(players, games, finished, { tournament: t, categoryFilter: S.catFilter, genderFilter: S.genderFilter, awardsFilter: S.awardsFilter })}
          ${hasNotAwarded ? `<div style="margin-top:12px;">
            <div class="tn-meta" style="margin-bottom:6px;font-weight:700;">Unfilled prize slots (not awarded):</div>
            <div class="tn-row">${prizeSlots.filter(a => a.status === 'not_awarded').map(a => `<span class="tn-cat-chip tn-aw-not-awarded">${esc(a.label)} (${esc(a.category || 'Overall')}) — Not awarded</span>`).join('')}</div>
          </div>` : ''}
        </div>`;

    return `
      <div class="tn-head"><button class="tn-btn" data-action="back">← All Tournaments</button>${statusPill(t)}</div>
      <h1 class="tn-title">${esc(t.name)}</h1>
      <p class="tn-sub">${tournamentMeta(t)} · ${players.length} players · round ${t.currentRound} of ${t.roundsTotal}</p>
      <div style="height:10px"></div>
      ${t.revisedAt ? `<div class="tn-revised-banner" role="status"><span>Pairings revised</span><span style="font-weight:500;">${esc(t.revisedNote || 'Latest round updated')}${t.revisedAt ? ` · ${esc(new Date(t.revisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}` : ''}</span></div>` : ''}
      ${arbitersStripHtml(t)}
      <div class="tn-steps">
        <button data-action="tab" data-tab="standings" aria-current="${S.tab !== 'boards'}">Standings</button>
        <button data-action="tab" data-tab="boards" aria-current="${S.tab === 'boards'}">Pairings &amp; Results</button></div>
      ${err()}${body}
      <p class="tn-updated">${t.status === 'live' ? 'Updates every 10 seconds. ' : ''}${S.updated ? `Last updated ${clock(S.updated)}.` : ''}</p>`;
  }

  function draw() {
    lastSig = computeSig();
    const modal = S.id && S.data ? playerProfileModalHtml(S.viewingPlayerId, S.data.players, S.data.games, S.data.tournament, { clickableOpponents: true, showPrivateContact: false }) : '';
    container.innerHTML = `<div class="tn-page">${S.id ? detailView() : listView()}${modal}</div>`;
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === 'view-player') { S.viewingPlayerId = el.dataset.playerId || null; draw(); return; }
    if (a === 'close-player-modal') { S.viewingPlayerId = null; draw(); return; }
    if (a === 'close-player-modal-bg') { if (e.target === el) { S.viewingPlayerId = null; draw(); } return; }
    if (a === 'open') { S.id = el.dataset.id; S.data = null; S.round = 0; S.tab = 'standings'; S.catFilter = 'ALL'; S.genderFilter = 'ALL'; S.awardsFilter = 'ALL'; S.roundCatFilter = 'ALL'; S.loading = true; history.replaceState(null, '', `#/live?t=${S.id}`); draw(); refresh(true); }
    if (a === 'back') { S.id = ''; S.data = null; S.tab = 'events'; S.loading = true; history.replaceState(null, '', '#/live'); draw(); refresh(true); }
    if (a === 'tab') { S.tab = el.dataset.tab; if (!S.id) { S.loading = true; refresh(true); } draw(); }
    if (a === 'round') { S.round = Number(el.dataset.round); draw(); }
    if (a === 'cat-filter') { S.catFilter = el.dataset.cat || 'ALL'; draw(); }
    if (a === 'gender-filter') { S.genderFilter = el.dataset.gender || 'ALL'; draw(); }
    if (a === 'round-cat') { S.roundCatFilter = el.dataset.cat || 'ALL'; draw(); }
    if (a === 'awards-filter') { S.awardsFilter = el.dataset.val || 'ALL'; draw(); }
    if (a === 'pdf-prize-sheet' && S.data) exportPrizeSheetPdf(S.data.tournament, S.data.players, S.data.games);
    if (a === 'pdf-standings' && S.data) exportStandingsPdf(S.data.tournament, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter });
    if (a === 'pdf-awards' && S.data) exportStandingsPdf(S.data.tournament, S.data.players, S.data.games, { categoryFilter: S.catFilter, genderFilter: S.genderFilter, awardsOnly: true });
    if (a === 'pdf-round' && S.data) exportRoundPairingsPdf(S.data.tournament, S.data.players, S.data.games, S.round, S.roundCatFilter);
  }

  function onVisibilityChange() {
    if (!document.hidden && !stopped) refresh(false);
  }

  function start() {
    clearInterval(timer);
    timer = setInterval(() => { if (!document.hidden && !stopped) refresh(false); }, REFRESH_MS);
  }

  container.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', onVisibilityChange);
  draw(); refresh(true); start();

  return function cleanup() {
    stopped = true; clearInterval(timer);
    container.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
