import './tournament-hosting.css';
import { adminApi } from './tournamentApi.js';
import { esc, statusPill, tournamentMeta, boardsHtml, standingsHtml, downloadText } from './tournamentParts.js';
import { generateSwissRound, tournamentToTRF } from '../../utils/tournamentEngine.js';

/**
 * Admin screen for hosting NCU Tournaments & managing NCU Player Ratings.
 *   renderTournamentHostingView(container, { getStudents, isAdmin, onRatingUpdated })
 */
export function renderTournamentHostingView(container, options = {}) {
  const getStudents = options.getStudents || (() => []);
  const canAdjustRatings = Boolean(options.isAdmin);
  const onRatingUpdated = typeof options.onRatingUpdated === 'function' ? options.onRatingUpdated : null;
  const S = {
    screen: 'list', homeTab: 'events', list: [], ratingsList: [], ratingQuery: '',
    data: null, tab: 'players', round: 1, editingPlayerId: null,
    draft: [], notice: null, busy: false, loading: true, ratingsLoading: false, editing: false
  };

  const say = (text, kind = 'error') => { S.notice = text ? { text, kind } : null; };
  const publicLink = id => `${location.origin}${location.pathname}#/live?t=${id}`;

  async function run(fn) {
    S.busy = true; say(null); draw();
    try { await fn(); } catch (e) { say(e.message || 'Something went wrong.'); }
    S.busy = false; draw();
  }

  async function loadList() {
    S.loading = true; draw();
    try { S.list = (await adminApi.list()).tournaments; } catch (e) { say(e.message); }
    S.loading = false; draw();
  }

  async function loadRatings() {
    S.ratingsLoading = true; draw();
    try {
      const res = await adminApi.ratings();
      S.ratingsList = Array.isArray(res?.ratings) ? res.ratings : [];
    } catch (e) { say(e.message); }
    S.ratingsLoading = false; draw();
  }

  async function applyRatingChange(payload) {
    await run(async () => {
      const res = await adminApi.adjustRating(payload);
      const sign = res.delta >= 0 ? `+${res.delta}` : String(res.delta);
      say(`Updated ${res.name}'s NCU rating: ${res.previousRating} → ${res.rating} (${sign}).`, 'ok');
      if (onRatingUpdated) onRatingUpdated(res);
      if (S.screen === 'detail' && S.data?.tournament?.id) {
        S.data = await adminApi.get(S.data.tournament.id);
        S.draft = S.data.players.map(p => ({ ...p }));
      }
      if (S.homeTab === 'ratings') {
        const resList = await adminApi.ratings();
        S.ratingsList = Array.isArray(resList?.ratings) ? resList.ratings : S.ratingsList;
      }
    });
  }

  async function open(id) {
    await run(async () => {
      S.data = await adminApi.get(id);
      S.screen = 'detail';
      S.draft = S.data.players.map(p => ({ ...p }));
      S.round = Math.max(1, S.data.tournament.currentRound);
      S.tab = S.data.tournament.currentRound > 0 ? 'rounds' : 'players';
    });
  }

  const setData = d => { S.data = d; S.draft = d.players.map(p => ({ ...p })); };

  /* ------------------------------ views ------------------------------ */

  function notice() {
    return S.notice ? `<div class="tn-notice ${S.notice.kind}" role="status">${esc(S.notice.text)}</div>` : '';
  }

  function mergedRatingsList() {
    const map = new Map();
    for (const r of (S.ratingsList || [])) {
      if (!r?.studentId) continue;
      map.set(String(r.studentId), { ...r });
    }
    for (const m of (getStudents() || [])) {
      const id = String(m?.id || '');
      if (!id) continue;
      const prev = map.get(id);
      if (prev) {
        if (!prev.studentNo && m.studentNo) prev.studentNo = m.studentNo;
        if (!prev.branchName && m.branchName) prev.branchName = m.branchName;
        if (!prev.memberType && m.memberType) prev.memberType = m.memberType;
      } else {
        map.set(id, {
          studentId: id,
          name: m.name || 'Member',
          memberType: m.memberType || 'Member',
          studentNo: m.studentNo || m.memberType || '',
          branchName: m.branchName || 'NCU',
          rating: Number(m.rating) || 1200,
          games: 0,
          updatedAt: ''
        });
      }
    }
    return [...map.values()].sort((a, b) => (Number(b.rating) - Number(a.rating)) || String(a.name || '').localeCompare(String(b.name || '')));
  }

  function ratingsView() {
    const q = String(S.ratingQuery || '').trim().toLowerCase();
    const list = mergedRatingsList().filter(r =>
      !q || [r.name, r.studentNo, r.branchName, r.memberType].some(v => String(v || '').toLowerCase().includes(q))
    );
    return `
      <div class="tn-card">
        <div class="tn-head" style="margin-bottom:14px;">
          <div>
            <h3 style="margin:0;">NCU Player Ratings (${list.length})</h3>
            <p class="tn-meta" style="margin:4px 0 0;">Everyone in the system (Students, Coaches, CEO &amp; Staff).${canAdjustRatings ? ' Admin can manually increase or set any player’s rating here without affecting any other profile details.' : ' Only Admin can manually adjust player ratings.'}</p>
          </div>
          <div class="tn-row">
            <input type="search" class="tn-input" id="tn-rating-search" value="${esc(S.ratingQuery)}" placeholder="Search player, coach, CEO, branch..." style="width:250px;" />
            <button type="button" class="tn-btn" data-action="refresh-ratings" ${S.ratingsLoading || S.busy ? 'disabled' : ''}>Refresh</button>
          </div>
        </div>
        ${S.ratingsLoading && list.length === 0 ? '<div class="tn-empty">Loading player ratings...</div>' : list.length === 0 ? '<div class="tn-empty">No matching players found.</div>' : `
          <div class="tn-tablewrap">
            <table class="tn-table">
              <thead>
                <tr>
                  <th class="num">#</th>
                  <th>Player</th>
                  <th>Role / Branch</th>
                  <th class="num">Games</th>
                  <th class="num">NCU Rating</th>
                  ${canAdjustRatings ? '<th>Manual Rating Adjustment (Admin)</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${list.map((r, i) => `
                  <tr data-rating-row="${esc(r.studentId)}">
                    <td class="num">${i + 1}</td>
                    <td><strong>${esc(r.name)}</strong></td>
                    <td><span class="tn-rt">${esc(r.memberType || 'Member')}${r.studentNo && r.studentNo !== r.memberType ? ` · ${esc(r.studentNo)}` : ''}${r.branchName ? ` · ${esc(r.branchName)}` : ''}</span></td>
                    <td class="num">${Number(r.games) || 0}</td>
                    <td class="num"><strong>${Number(r.rating) || 1200}</strong></td>
                    ${canAdjustRatings ? `
                      <td>
                        <div class="tn-row" style="gap:6px;flex-wrap:nowrap;">
                          <button type="button" class="tn-btn" style="min-height:34px;padding:0 10px;font-size:12.5px;" data-action="boost-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" data-delta="10" ${S.busy ? 'disabled' : ''}>+10</button>
                          <button type="button" class="tn-btn" style="min-height:34px;padding:0 10px;font-size:12.5px;" data-action="boost-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" data-delta="25" ${S.busy ? 'disabled' : ''}>+25</button>
                          <button type="button" class="tn-btn" style="min-height:34px;padding:0 10px;font-size:12.5px;" data-action="boost-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" data-delta="50" ${S.busy ? 'disabled' : ''}>+50</button>
                          <input type="number" min="100" max="3500" class="tn-input tn-rating-custom-inp" data-sid="${esc(r.studentId)}" value="${Number(r.rating) || 1200}" style="width:88px;min-height:34px;padding:0 8px;font-size:13px;" aria-label="Set exact rating for ${esc(r.name)}" />
                          <button type="button" class="tn-btn primary" style="min-height:34px;padding:0 12px;font-size:12.5px;" data-action="set-rating" data-sid="${esc(r.studentId)}" data-name="${esc(r.name)}" ${S.busy ? 'disabled' : ''}>Set</button>
                        </div>
                      </td>
                    ` : ''}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function listView() {
    const cards = S.list.map(t => `
      <button class="tn-item" data-action="open" data-id="${t.id}">
        <div class="tn-row" style="justify-content:space-between"><strong>${esc(t.name)}</strong>${statusPill(t)}</div>
        <span class="tn-meta">${tournamentMeta(t) || 'No dates yet'}</span>
        <span class="tn-meta">${t.playerCount} players \u00b7 round ${t.currentRound} of ${t.roundsTotal}</span>
      </button>`).join('');
    return `
      <div class="tn-head">
        <div><h1 class="tn-title">NCU Tournaments</h1>
        <p class="tn-sub">Host a tournament, enter results round by round, and share live results. Players earn NCU ratings automatically${canAdjustRatings ? ' or via Admin rating adjustments' : ''}.</p></div>
        <div class="tn-row">
          <a class="tn-btn" href="#/live" style="display:inline-flex;align-items:center;text-decoration:none;">Live Results Page</a>
          <button class="tn-btn primary" data-action="new">New tournament</button>
        </div>
      </div>
      <div class="tn-steps" role="tablist">
        <button type="button" data-action="home-tab" data-tab="events" aria-current="${S.homeTab !== 'ratings'}">Tournaments (${S.list.length})</button>
        <button type="button" data-action="home-tab" data-tab="ratings" aria-current="${S.homeTab === 'ratings'}">NCU Player Ratings (${mergedRatingsList().length})</button>
      </div>
      ${notice()}
      ${S.homeTab === 'ratings' ? ratingsView() : `
        ${S.editing ? detailsForm(null) : ''}
        ${S.loading ? '<div class="tn-empty">Loading...</div>'
          : cards ? `<div class="tn-list">${cards}</div>`
          : '<div class="tn-empty">No tournaments yet. Choose New tournament to start your first one.</div>'}
      `}`;
  }

  function detailsForm(t) {
    const v = t || { name: '', city: '', startDate: '', endDate: '', roundsTotal: 5, timeControl: '', arbiter: '', federation: 'SRI', fideRated: false };
    return `<form class="tn-card" data-form="details">
      <h3>${t ? 'Tournament details' : 'New tournament'}</h3>
      <div class="tn-grid">
        <label class="tn-field">Name<input class="tn-input" name="name" value="${esc(v.name)}" required placeholder="NCU Monthly Open"></label>
        <label class="tn-field">City or venue<input class="tn-input" name="city" value="${esc(v.city)}" placeholder="Nintavur"></label>
        <label class="tn-field">Start date<input class="tn-input" type="date" name="startDate" value="${esc(v.startDate)}"></label>
        <label class="tn-field">End date<input class="tn-input" type="date" name="endDate" value="${esc(v.endDate)}"></label>
        <label class="tn-field">Number of rounds<input class="tn-input" type="number" min="1" max="15" name="roundsTotal" value="${v.roundsTotal}"></label>
        <label class="tn-field">Time control<input class="tn-input" name="timeControl" value="${esc(v.timeControl)}" placeholder="15 min + 5 sec"></label>
        <label class="tn-field">Chief arbiter<input class="tn-input" name="arbiter" value="${esc(v.arbiter)}" placeholder="Surname, First name"></label>
      </div>
      <div class="tn-row" style="margin-top:14px">
        <label class="tn-check"><input type="checkbox" name="fideRated" ${v.fideRated ? 'checked' : ''}> This event will be reported to FIDE through the federation</label>
      </div>
      <div class="tn-row" style="margin-top:14px">
        <button class="tn-btn primary" type="submit" ${S.busy ? 'disabled' : ''}>${t ? 'Save details' : 'Create tournament'}</button>
        ${t ? '' : '<button class="tn-btn" type="button" data-action="cancel-new">Cancel</button>'}
      </div></form>`;
  }

  function nextStep() {
    const { tournament: t, players, games } = S.data;
    const roundGames = games.filter(g => g.round === t.currentRound);
    const pending = roundGames.filter(g => !g.result).length;
    let text = '', action = '', label = '';
    if (t.status === 'finished') text = 'This tournament is finished. Download the FIDE file or share the results link.';
    else if (players.length < 2) text = 'Step 1: add the players.';
    else if (t.currentRound === 0) { text = 'Players are saved. Create the pairings for round 1.'; action = 'make-round'; label = 'Create round 1'; }
    else if (pending > 0) text = `Round ${t.currentRound}: enter the results. ${pending} game${pending > 1 ? 's' : ''} still open.`;
    else if (t.currentRound < t.roundsTotal) { text = `Round ${t.currentRound} is complete. Create round ${t.currentRound + 1}.`; action = 'make-round'; label = `Create round ${t.currentRound + 1}`; }
    else { text = 'All rounds are complete. Finish the tournament to update NCU ratings.'; action = 'go-finish'; label = 'Go to finish'; }
    return `<div class="tn-next"><p>${esc(text)}</p>${action ? `<button class="tn-btn" data-action="${action}" ${S.busy ? 'disabled' : ''}>${label}</button>` : ''}</div>`;
  }

  function playersTab() {
    const { tournament: t } = S.data;
    const locked = t.currentRound > 0;
    const members = getStudents();
    const taken = new Set(S.draft.map(p => p.studentId).filter(Boolean));
    const options = members.filter(s => !taken.has(s.id))
      .sort((a, b) => String(a.memberType || '').localeCompare(String(b.memberType || '')) || String(a.name).localeCompare(String(b.name)))
      .map(s => `<option value="${esc(s.id)}">${esc(s.name)} — [${esc(s.memberType || 'Member')}${s.branchName ? ` · ${esc(s.branchName)}` : ''}]</option>`).join('');

    const editingPlayer = S.editingPlayerId ? S.draft.find(x => String(x.id) === String(S.editingPlayerId)) : null;

    const rows = S.draft.map((p, i) => {
      const displayRating = Number(p.ratingAfter ?? p.ratingBefore ?? 1200);
      const isTmp = String(p.id || '').startsWith('tmp-');
      const roleTag = p.studentId ? (members.find(m => String(m.id) === String(p.studentId))?.memberType || 'member') : 'tournament only';
      return `<tr>
        <td class="num">${p.startNo || i + 1}</td>
        <td class="${p.withdrawn ? 'tn-out' : ''}"><strong>${esc(p.name)}</strong> <span class="tn-rt">${esc(roleTag)}${p.fideId ? ` · FIDE ${esc(p.fideId)}` : ''}</span></td>
        <td class="num"><strong>${displayRating}</strong></td>
        <td>${esc(p.club || '')}</td>
        <td class="num">
          <div class="tn-row" style="justify-content:flex-end;gap:6px;flex-wrap:nowrap;">
            ${canAdjustRatings ? `
              <button type="button" class="tn-btn" style="min-height:32px;padding:0 10px;font-size:12px;" data-action="boost-tp-rating" data-pid="${esc(p.id)}" data-index="${i}" data-sid="${esc(p.studentId || '')}" data-name="${esc(p.name)}" data-delta="10" ${S.busy ? 'disabled' : ''}>+10</button>
              <button type="button" class="tn-btn" style="min-height:32px;padding:0 10px;font-size:12px;" data-action="boost-tp-rating" data-pid="${esc(p.id)}" data-index="${i}" data-sid="${esc(p.studentId || '')}" data-name="${esc(p.name)}" data-delta="25" ${S.busy ? 'disabled' : ''}>+25</button>
              <button type="button" class="tn-btn" style="min-height:32px;padding:0 10px;font-size:12px;" data-action="edit-tp-rating" data-pid="${esc(p.id)}" data-index="${i}" data-sid="${esc(p.studentId || '')}" data-cur="${displayRating}" data-name="${esc(p.name)}" ${S.busy ? 'disabled' : ''}>Set</button>
            ` : ''}
            <button type="button" class="tn-btn" style="min-height:32px;padding:0 10px;font-size:12px;" data-action="edit-tp-info" data-pid="${esc(p.id)}" ${S.busy ? 'disabled' : ''}>Edit</button>
            ${locked ? `<button type="button" class="tn-btn" style="min-height:32px;padding:0 10px;font-size:12px;" data-action="withdraw" data-id="${p.id}" ${S.busy ? 'disabled' : ''}>${p.withdrawn ? 'Return' : 'Withdraw'}</button>` : ''}
            <button type="button" class="tn-btn danger" style="min-height:32px;padding:0 10px;font-size:12px;" data-action="${isTmp ? 'remove-player' : 'delete-tp-player'}" data-pid="${esc(p.id)}" data-name="${esc(p.name)}" data-index="${i}" ${S.busy ? 'disabled' : ''}>Delete</button>
          </div>
        </td></tr>`;
    }).join('');

    const editBox = editingPlayer ? `
      <form class="tn-card" data-form="edit-player" data-pid="${esc(editingPlayer.id)}" style="border-color:var(--info,#2456c9);">
        <h3>Edit Tournament Player (Tournament Copy Only)</h3>
        <p class="tn-meta" style="margin:0 0 12px;">Changes here apply ONLY inside this tournament — they do not change any student or coach profile outside.</p>
        <div class="tn-grid">
          <label class="tn-field">Player Name<input class="tn-input" name="name" value="${esc(editingPlayer.name)}" required /></label>
          <label class="tn-field">Club / Branch / School<input class="tn-input" name="club" value="${esc(editingPlayer.club || '')}" /></label>
          <label class="tn-field">FIDE ID<input class="tn-input" name="fideId" value="${esc(editingPlayer.fideId || '')}" /></label>
          <label class="tn-field">FIDE Rating<input class="tn-input" type="number" min="0" name="fideRating" value="${Number(editingPlayer.fideRating) || 0}" /></label>
        </div>
        <div class="tn-row" style="margin-top:12px;">
          <button type="submit" class="tn-btn primary" ${S.busy ? 'disabled' : ''}>Save Player Changes</button>
          <button type="button" class="tn-btn" data-action="cancel-edit-tp">Cancel</button>
        </div>
      </form>
    ` : '';

    const adders = locked ? '' : `
      <div class="tn-card"><h3>Add players (Students, Coaches, CEO &amp; Guests)</h3>
        <div class="tn-row">
          <select class="tn-input" id="tn-student" style="max-width:420px"><option value="">Choose a Student, Coach, CEO or Staff member...</option>${options}</select>
          <button class="tn-btn primary" type="button" data-action="add-student">Add to tournament</button>
        </div>
        <form data-form="outsider" style="margin-top:16px">
          <p class="tn-meta" style="margin:0 0 8px">External / Visitor Player? Add a player for this tournament only. They start at NCU rating 1200 and are completely isolated from academy students &amp; coaches.</p>
          <div class="tn-grid">
            <label class="tn-field">Name<input class="tn-input" name="name" required></label>
            <label class="tn-field">Club or school<input class="tn-input" name="club"></label>
            <label class="tn-field">Gender<select class="tn-input" name="gender"><option value="">Not set</option><option value="male">Male</option><option value="female">Female</option></select></label>
            <label class="tn-field">Birth date<input class="tn-input" type="date" name="birthDate"></label>
            <label class="tn-field">FIDE ID (if any)<input class="tn-input" name="fideId"></label>
            <label class="tn-field">FIDE rating (if any)<input class="tn-input" type="number" min="0" name="fideRating"></label>
          </div>
          <div style="margin-top:12px"><button class="tn-btn" type="submit">Add player</button></div>
        </form></div>`;

    return `${editBox}${adders}
      <div class="tn-card"><h3>Players (${S.draft.length})</h3>
        ${rows ? `<div class="tn-tablewrap"><table class="tn-table"><thead><tr><th class="num">#</th><th>Player</th><th class="num">NCU rating</th><th>Club</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
          : '<div class="tn-empty">No players yet.</div>'}
        ${locked ? '' : `<div style="margin-top:14px"><button class="tn-btn primary" data-action="save-players" ${S.busy || S.draft.length < 2 ? 'disabled' : ''}>Save players</button></div>`}
      </div>`;
  }

  function roundsTab() {
    const { tournament: t, players, games } = S.data;
    if (t.currentRound === 0) return '<div class="tn-empty">No rounds yet. Save the players, then create round 1.</div>';
    const tabs = Array.from({ length: t.currentRound }, (_, i) => i + 1).map(r =>
      `<button class="tn-btn ${r === S.round ? 'primary' : ''}" data-action="pick-round" data-round="${r}">Round ${r}</button>`).join('');
    const canUndo = S.round === t.currentRound && t.status !== 'finished' &&
      !games.some(g => g.round === S.round && g.result && g.result !== 'bye');
    return `<div class="tn-card"><div class="tn-row" style="margin-bottom:14px">${tabs}</div>
      ${boardsHtml(players, games, S.round, t.status !== 'finished')}
      ${canUndo ? '<div style="margin-top:14px"><button class="tn-btn danger" data-action="undo-round">Delete this round and pair again</button></div>' : ''}</div>`;
  }

  function standingsTab() {
    const { tournament: t, players, games } = S.data;
    return `<div class="tn-card"><h3>Standings</h3>${standingsHtml(players, games, t.status === 'finished')}</div>`;
  }

  function finishTab() {
    const { tournament: t, games } = S.data;
    const open = games.filter(g => !g.result).length;
    const finished = t.status === 'finished';
    const link = publicLink(t.id);
    return `
      <div class="tn-card"><h3>Share the live results</h3>
        <p class="tn-meta" style="margin-top:0">Anyone with this link can watch pairings, results and standings update live. No login needed.</p>
        <div class="tn-row"><input class="tn-input" style="max-width:520px" readonly value="${esc(link)}" id="tn-link">
        <button class="tn-btn" data-action="copy-link">Copy link</button></div></div>
      <div class="tn-card"><h3>Finish and update NCU ratings</h3>
        ${finished ? '<div class="tn-notice ok">Finished. NCU ratings were updated for the students in this tournament.</div>'
          : `<p class="tn-meta" style="margin-top:0">${open > 0 ? `${open} game${open > 1 ? 's' : ''} still have no result.` : 'All games have results. Finishing locks the results and updates ratings. This cannot be undone.'}</p>
          <button class="tn-btn primary" data-action="finish" ${S.busy || open > 0 || t.currentRound < 1 ? 'disabled' : ''}>Finish tournament</button>`}</div>
      <div class="tn-card"><h3>FIDE results file (TRF)</h3>
        <p class="tn-meta" style="margin-top:0">Give this file to the Sri Lanka Chess Federation rating officer. Only the federation can submit it to FIDE, and the event must be registered with FIDE before it starts. The file uses FIDE ratings and IDs, not NCU ratings.</p>
        <button class="tn-btn" data-action="trf" ${S.data.games.length ? '' : 'disabled'}>Download TRF file</button></div>
      <div class="tn-card"><h3>Delete tournament</h3>
        <button class="tn-btn danger" data-action="delete">Delete this tournament</button></div>`;
  }

  function detailView() {
    const { tournament: t } = S.data;
    const tabs = [['players', 'Players'], ['rounds', 'Rounds'], ['standings', 'Standings'], ['finish', 'Finish and share'], ['details', 'Details']];
    const body = { players: playersTab, rounds: roundsTab, standings: standingsTab, finish: finishTab, details: () => detailsForm(t) }[S.tab]();
    return `
      <div class="tn-head">
        <div><button class="tn-btn" data-action="back">All tournaments</button></div>
        <div class="tn-row">${statusPill(t)}</div>
      </div>
      <h1 class="tn-title">${esc(t.name)}</h1>
      <p class="tn-sub">${tournamentMeta(t)}</p>
      <div style="height:16px"></div>
      ${nextStep()}
      <div class="tn-steps" role="tablist">${tabs.map(([k, l]) =>
        `<button role="tab" data-action="tab" data-tab="${k}" aria-current="${S.tab === k}">${l}</button>`).join('')}</div>
      ${notice()}${body}`;
  }

  function draw() {
    container.innerHTML = `<div class="tn-page">${S.screen === 'list' ? listView() : detailView()}</div>`;
  }

  /* ----------------------------- actions ----------------------------- */

  const formData = form => Object.fromEntries(new FormData(form).entries());

  container.addEventListener('submit', async e => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    const d = formData(form);

    if (kind === 'details') {
      await run(async () => {
        const payload = { ...d, fideRated: form.elements.fideRated.checked, id: S.data?.tournament?.id };
        const saved = await adminApi.save(payload);
        S.editing = false;
        if (S.screen === 'detail') { S.data = saved; say('Details saved.', 'ok'); } else { await open(saved.tournament.id); }
      });
    } else if (kind === 'outsider') {
      S.draft.push({ id: `tmp-${Date.now()}`, name: d.name.trim(), studentId: '', club: d.club, gender: d.gender,
        birthDate: d.birthDate, fideId: d.fideId, fideRating: Number(d.fideRating) || 0, ratingBefore: 1200 });
      form.reset(); draw();
    } else if (kind === 'edit-player') {
      const pid = form.dataset.pid;
      const isTmp = String(pid || '').startsWith('tmp-');
      if (isTmp) {
        const tp = S.draft.find(x => String(x.id) === String(pid));
        if (tp) {
          tp.name = d.name.trim();
          tp.club = d.club.trim();
          tp.fideId = d.fideId.trim();
          tp.fideRating = Number(d.fideRating) || 0;
        }
        S.editingPlayerId = null;
        say('Tournament player updated.', 'ok');
        draw();
      } else {
        await run(async () => {
          setData(await adminApi.editPlayer(S.data.tournament.id, pid, {
            name: d.name.trim(),
            club: d.club.trim(),
            fideId: d.fideId.trim(),
            fideRating: Number(d.fideRating) || 0
          }));
          S.editingPlayerId = null;
          say('Tournament player details updated (tournament only).', 'ok');
        });
      }
    }
  });

  container.addEventListener('input', (e) => {
    if (e.target?.id === 'tn-rating-search') {
      S.ratingQuery = e.target.value || '';
      const pos = e.target.selectionStart;
      draw();
      const inp = document.getElementById('tn-rating-search');
      if (inp) {
        inp.focus();
        if (typeof pos === 'number') inp.setSelectionRange(pos, pos);
      }
    }
  });

  container.addEventListener('click', async e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const t = S.data?.tournament;

    switch (a) {
      case 'home-tab':
        S.homeTab = el.dataset.tab === 'ratings' ? 'ratings' : 'events';
        say(null);
        if (S.homeTab === 'ratings' && S.ratingsList.length === 0) await loadRatings();
        else draw();
        break;
      case 'refresh-ratings':
        await loadRatings();
        break;
      case 'boost-rating':
        await applyRatingChange({ studentId: el.dataset.sid, name: el.dataset.name, delta: Number(el.dataset.delta) || 10 });
        break;
      case 'set-rating': {
        const sid = el.dataset.sid;
        const row = el.closest('tr');
        const inp = row?.querySelector('.tn-rating-custom-inp');
        const val = Number(inp?.value);
        if (!Number.isFinite(val) || val < 100 || val > 3500) {
          say('Enter a valid rating between 100 and 3500.', 'warn');
          draw();
          break;
        }
        await applyRatingChange({ studentId: sid, name: el.dataset.name, newRating: val });
        break;
      }
      case 'boost-tp-rating': {
        const pid = el.dataset.pid;
        const idx = Number(el.dataset.index);
        const sid = el.dataset.sid || '';
        const dVal = Number(el.dataset.delta) || 10;
        if (String(pid).startsWith('tmp-')) {
          if (S.draft[idx]) S.draft[idx].ratingBefore = Math.min(3500, Math.max(100, (Number(S.draft[idx].ratingBefore) || 1200) + dVal));
          if (sid) await applyRatingChange({ studentId: sid, name: el.dataset.name, delta: dVal });
          else { say(`Updated ${el.dataset.name || 'player'} draft rating (+${dVal}).`, 'ok'); draw(); }
        } else {
          await applyRatingChange({ tournamentId: t?.id, playerId: pid, studentId: sid || undefined, name: el.dataset.name, delta: dVal });
        }
        break;
      }
      case 'edit-tp-rating': {
        const pid = el.dataset.pid;
        const idx = Number(el.dataset.index);
        const sid = el.dataset.sid || '';
        const cur = Number(el.dataset.cur) || 1200;
        const raw = prompt(`Set new NCU Rating for ${el.dataset.name || 'Player'} (current: ${cur}):`, String(cur));
        if (raw === null) break;
        const nextVal = Number(raw);
        if (!Number.isFinite(nextVal) || nextVal < 100 || nextVal > 3500) {
          say('Enter a valid rating between 100 and 3500.', 'warn');
          draw();
          break;
        }
        if (String(pid).startsWith('tmp-')) {
          if (S.draft[idx]) S.draft[idx].ratingBefore = Math.round(nextVal);
          if (sid) await applyRatingChange({ studentId: sid, name: el.dataset.name, newRating: Math.round(nextVal) });
          else { say(`Set ${el.dataset.name || 'player'} draft rating to ${Math.round(nextVal)}.`, 'ok'); draw(); }
        } else {
          await applyRatingChange({ tournamentId: t?.id, playerId: pid, studentId: sid || undefined, name: el.dataset.name, newRating: Math.round(nextVal) });
        }
        break;
      }
      case 'edit-tp-info':
        S.editingPlayerId = el.dataset.pid || null;
        draw();
        break;
      case 'cancel-edit-tp':
        S.editingPlayerId = null;
        draw();
        break;
      case 'delete-tp-player': {
        const pName = el.dataset.name || 'this player';
        if (confirm(`Delete "${pName}" from this tournament only?\n\nTheir student or coach profile outside this tournament will NOT be affected.`)) {
          await run(async () => {
            setData(await adminApi.deletePlayer(t.id, el.dataset.pid));
            say(`Removed "${pName}" from this tournament only.`, 'ok');
          });
        }
        break;
      }
      case 'new': S.editing = true; draw(); break;
      case 'cancel-new': S.editing = false; draw(); break;
      case 'open': open(el.dataset.id); break;
      case 'back': S.screen = 'list'; S.data = null; say(null); loadList(); break;
      case 'tab': S.tab = el.dataset.tab; say(null); draw(); break;
      case 'pick-round': S.round = Number(el.dataset.round); draw(); break;
      case 'go-finish': S.tab = 'finish'; draw(); break;
      case 'copy-link':
        try { await navigator.clipboard.writeText(publicLink(t.id)); say('Link copied.', 'ok'); }
        catch { document.getElementById('tn-link')?.select(); say('Press Ctrl+C to copy the link.', 'warn'); }
        draw(); break;

      case 'add-student': {
        const id = document.getElementById('tn-student')?.value;
        const s = getStudents().find(x => x.id === id);
        if (!s) break;
        S.draft.push({ id: `tmp-${Date.now()}`, name: s.name, studentId: s.id, club: s.branchName || 'NCU',
          gender: s.gender || '', birthDate: s.dob || '', fideId: s.fideId || '',
          fideRating: Number(s.fideRating || s.classicalRating) || 0, ratingBefore: Number(s.rating) || 1200 });
        draw(); break;
      }
      case 'remove-player': S.draft.splice(Number(el.dataset.index), 1); draw(); break;
      case 'save-players':
        run(async () => { setData(await adminApi.savePlayers(t.id, S.draft)); say('Players saved. Ratings were checked from the NCU rating list.', 'ok'); });
        break;
      case 'withdraw': {
        const p = S.data.players.find(x => x.id === el.dataset.id);
        run(async () => setData(await adminApi.withdraw(t.id, p.id, !p.withdrawn)));
        break;
      }

      case 'make-round':
        run(async () => {
          const round = t.currentRound + 1;
          const { pairings, warnings } = generateSwissRound(S.data.players, S.data.games, round);
          if (!pairings.length) throw new Error(warnings[0] || 'Could not create pairings.');
          setData(await adminApi.saveRound(t.id, round, pairings));
          S.tab = 'rounds'; S.round = round;
          if (warnings.length) say(warnings.join(' '), 'warn');
        });
        break;
      case 'undo-round':
        if (confirm(`Delete round ${S.round}? Pairings will be removed so you can create them again.`)) {
          run(async () => { setData(await adminApi.removeRound(t.id, S.round)); S.round = Math.max(1, S.data.tournament.currentRound); });
        }
        break;
      case 'result': {
        const g = S.data.games.find(x => x.id === el.dataset.game);
        const next = g.result === el.dataset.result ? '' : el.dataset.result;
        run(async () => setData(await adminApi.setResult(t.id, g.id, next)));
        break;
      }
      case 'finish':
        if (confirm('Finish this tournament? Results are locked and NCU ratings are updated.')) {
          run(async () => { setData(await adminApi.finish(t.id)); S.tab = 'standings'; say('Tournament finished. NCU ratings updated.', 'ok'); });
        }
        break;
      case 'trf': {
        const { text, warnings } = tournamentToTRF(S.data.tournament, S.data.players, S.data.games);
        const file = `${S.data.tournament.name.replace(/[^\w-]+/g, '_')}.trf`;
        downloadText(file, text);
        say(warnings.length ? `File downloaded. Check before sending: ${warnings.slice(0, 3).join('; ')}${warnings.length > 3 ? '...' : ''}` : 'File downloaded.', warnings.length ? 'warn' : 'ok');
        draw(); break;
      }
      case 'delete':
        if (confirm('Delete this tournament and all its games? This cannot be undone.')) {
          run(async () => { await adminApi.remove(t.id); S.screen = 'list'; S.data = null; await loadList(); });
        }
        break;
    }
  });

  loadList();
}
