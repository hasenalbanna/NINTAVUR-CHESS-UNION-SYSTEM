import './tournament-hosting.css';
import { publicApi } from './tournamentApi.js';
import { esc, statusPill, tournamentMeta, boardsHtml, standingsHtml } from './tournamentParts.js';

const REFRESH_MS = 10000;

/**
 * Public live results. No login.
 *   renderPublicLiveTournamentView(container, { tournamentId })
 * Link format: #/live?t=<tournamentId>   (without t= it shows the list)
 * Returns a cleanup function - call it when the user leaves the page.
 */
export function renderPublicLiveTournamentView(container, options = {}) {
  const S = { id: options.tournamentId || '', list: [], data: null, tab: 'standings', round: 0, error: '', updated: null, loading: true };
  let timer = null;
  let stopped = false;

  const clock = d => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  async function refresh() {
    try {
      if (S.id) {
        const data = await publicApi.get(S.id);
        const prevLatest = S.data?.tournament.currentRound || 0;
        S.data = data;
        const latest = data.tournament.currentRound;
        if (!S.round || S.round === prevLatest) S.round = latest;      // follow the newest round unless the viewer picked an older one
      } else if (S.tab === 'ratings') {
        S.ratings = (await publicApi.ratings()).ratings;
      } else {
        S.list = (await publicApi.list()).tournaments;
      }
      S.error = ''; S.updated = new Date();
    } catch (e) { S.error = e.message; }
    S.loading = false;
    if (!stopped) draw();
  }

  function listView() {
    const tabs = `<div class="tn-steps"><button data-action="tab" data-tab="events" aria-current="${S.tab !== 'ratings'}">Tournaments</button>
      <button data-action="tab" data-tab="ratings" aria-current="${S.tab === 'ratings'}">NCU rating list</button></div>`;
    if (S.tab === 'ratings') {
      const rows = (S.ratings || []).map((r, i) => `<tr><td class="num">${i + 1}</td><td>${esc(r.name)}</td><td class="num">${r.rating}</td><td class="num">${r.games}</td></tr>`).join('');
      return `${head('NCU rating list', 'Ratings earned in tournaments hosted by Nintavur Chess Union.')}${tabs}${err()}
        ${rows ? `<div class="tn-card"><div class="tn-tablewrap"><table class="tn-table"><thead><tr><th class="num">#</th><th>Player</th><th class="num">Rating</th><th class="num">Games</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
          : (S.loading ? '<div class="tn-empty">Loading...</div>' : '<div class="tn-empty">No ratings yet. They appear after the first finished tournament.</div>')}`;
    }
    const cards = S.list.map(t => `<button class="tn-item" data-action="open" data-id="${t.id}">
      <div class="tn-row" style="justify-content:space-between"><strong>${esc(t.name)}</strong>${statusPill(t)}</div>
      <span class="tn-meta">${tournamentMeta(t)}</span>
      <span class="tn-meta">${t.playerCount} players \u00b7 round ${t.currentRound} of ${t.roundsTotal}</span></button>`).join('');
    return `${head('Tournaments', 'Follow pairings, results and standings as they happen.')}${tabs}${err()}
      ${cards ? `<div class="tn-list">${cards}</div>` : (S.loading ? '<div class="tn-empty">Loading...</div>' : '<div class="tn-empty">No tournaments to show yet.</div>')}`;
  }

  const head = (title, sub) => `<div class="tn-head"><div><h1 class="tn-title">${esc(title)}</h1><p class="tn-sub">${esc(sub)}</p></div></div>`;
  const err = () => S.error ? `<div class="tn-notice error" role="alert">${esc(S.error)} We will keep trying.</div>` : '';

  function detailView() {
    if (!S.data) return `${head('Tournament', '')}${err()}<div class="tn-empty">${S.loading ? 'Loading...' : 'Tournament not found.'}</div>
      <p><button class="tn-btn" data-action="back">All tournaments</button></p>`;
    const { tournament: t, players, games } = S.data;
    const rounds = Array.from({ length: t.currentRound }, (_, i) => i + 1);
    const finished = t.status === 'finished';
    const body = S.tab === 'boards'
      ? `<div class="tn-card"><div class="tn-row" style="margin-bottom:14px">${rounds.map(r =>
        `<button class="tn-btn ${r === S.round ? 'primary' : ''}" data-action="round" data-round="${r}">Round ${r}</button>`).join('') || '<span class="tn-meta">Pairings appear when round 1 starts.</span>'}</div>
        ${rounds.length ? boardsHtml(players, games, S.round, false) : ''}</div>`
      : `<div class="tn-card"><h3>Standings${t.currentRound ? ` after round ${t.currentRound}` : ''}</h3>${standingsHtml(players, games, finished)}</div>`;
    return `
      <div class="tn-head"><button class="tn-btn" data-action="back">All tournaments</button>${statusPill(t)}</div>
      <h1 class="tn-title">${esc(t.name)}</h1>
      <p class="tn-sub">${tournamentMeta(t)} \u00b7 ${players.length} players \u00b7 round ${t.currentRound} of ${t.roundsTotal}</p>
      <div style="height:16px"></div>
      <div class="tn-steps">
        <button data-action="tab" data-tab="standings" aria-current="${S.tab !== 'boards'}">Standings</button>
        <button data-action="tab" data-tab="boards" aria-current="${S.tab === 'boards'}">Pairings and results</button></div>
      ${err()}${body}
      <p class="tn-updated">${t.status === 'live' ? 'Updates by itself every 10 seconds. ' : ''}${S.updated ? `Last updated ${clock(S.updated)}.` : ''}</p>`;
  }

  function draw() {
    container.innerHTML = `<div class="tn-page">${S.id ? detailView() : listView()}</div>`;
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === 'open') { S.id = el.dataset.id; S.data = null; S.round = 0; S.tab = 'standings'; S.loading = true; history.replaceState(null, '', `#/live?t=${S.id}`); draw(); refresh(); }
    if (a === 'back') { S.id = ''; S.data = null; S.tab = 'events'; S.loading = true; history.replaceState(null, '', '#/live'); draw(); refresh(); }
    if (a === 'tab') { S.tab = el.dataset.tab; if (!S.id) { S.loading = true; refresh(); } draw(); }
    if (a === 'round') { S.round = Number(el.dataset.round); draw(); }
  }

  function start() {
    clearInterval(timer);
    timer = setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
  }

  container.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !stopped) refresh(); });
  draw(); refresh(); start();

  return function cleanup() {
    stopped = true; clearInterval(timer);
    container.removeEventListener('click', onClick);
  };
}
