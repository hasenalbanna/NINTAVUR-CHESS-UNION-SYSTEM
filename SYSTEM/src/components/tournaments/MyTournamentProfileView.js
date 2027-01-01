// Classic, standalone Tournament Player Profile page (#/my-tournaments).
// Works for external non-branch tournament players signing in by email AND branch students/coaches.
// Allows players to view all opponents played, NCU rating (1200 start, K=40 / K=20), prizes, and upload their photo.

import './tournament-hosting.css';
import { profileApi } from './tournamentApi.js';
import { computePlayerCard, K_NEW, SETTLE_AFTER } from '../../utils/tournamentEngine.js';
import { esc, statusPill, tournamentMeta } from './tournamentParts.js';
import { playerAvatarHtml, renderPlayerCardBodyHtml } from './TournamentPlayerProfileModal.js';

function resizeImageToDataUrl(file, maxDim = 320, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format. Use JPEG, PNG or WebP.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL('image/webp', quality);
        if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', quality);
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function renderMyTournamentProfileView(container, options = {}) {
  const cachedProfile = profileApi.readCache?.();
  const S = {
    loading: !cachedProfile,
    busy: false,
    error: '',
    notice: '',
    profile: cachedProfile || null,
    selectedIdx: 0
  };
  let stopped = false;

  async function load() {
    if (!S.profile) { S.loading = true; }
    S.error = ''; draw();
    try {
      S.profile = await profileApi.get();
      if (S.selectedIdx >= (S.profile.entries?.length || 0)) S.selectedIdx = 0;
    } catch (e) {
      if (!S.profile) S.error = e.message || 'Could not load your tournament profile.';
    }
    S.loading = false;
    if (!stopped) draw();
  }

  function draw() {
    if (S.loading) {
      container.innerHTML = `<div class="tn-page"><div class="tn-empty">Loading your tournament player profile...</div></div>`;
      return;
    }
    if (S.error && !S.profile) {
      container.innerHTML = `<div class="tn-page"><div class="tn-notice error">${esc(S.error)}</div>
        <a href="#/live" class="tn-btn primary">Browse Live Tournaments</a></div>`;
      return;
    }

    const p = S.profile || {};
    const entries = Array.isArray(p.entries) ? p.entries : [];
    const arbList = Array.isArray(p.arbiterAssignments) ? p.arbiterAssignments : [];
    const kNow = (Number(p.ratedGames) || 0) < SETTLE_AFTER ? K_NEW : 20;
    const totalPrizes = entries.reduce((sum, ent) => {
      const card = computePlayerCard(ent.playerId, ent.players, ent.games, ent.tournament);
      return sum + (card?.prizesWon?.length || 0);
    }, 0);

    const active = entries[S.selectedIdx] || null;
    const activeCard = active ? computePlayerCard(active.playerId, active.players, active.games, active.tournament) : null;

    container.innerHTML = `
      <div class="tn-page tn-my-profile-page">
        <div class="tn-cr-banner">
          <div class="tn-cr-banner-left">
            ${playerAvatarHtml({ name: p.name, photoUrl: p.photoUrl }, 'xl')}
            <div>
              <span class="tn-cr-eyebrow">Nintavur Chess Union · Official Player Passport</span>
              <h1 class="tn-cr-banner-name">${esc(p.name || p.email || 'Tournament Player')}</h1>
              <p class="tn-cr-banner-sub">${esc(p.email || '')} · ${p.isBranchMember ? 'NCU Branch Member' : 'Tournament Participant'}</p>
              <div class="tn-row" style="margin-top:10px;gap:8px;">
                <label class="tn-btn sm tn-cr-gold-btn" style="cursor:pointer;">
                  ${S.busy ? 'Uploading...' : (p.photoUrl ? 'Change Photo' : 'Upload My Photo')}
                  <input type="file" accept="image/jpeg,image/png,image/webp" id="tn-my-photo-file" style="display:none;" ${S.busy ? 'disabled' : ''} />
                </label>
                ${p.photoUrl ? `<button type="button" class="tn-btn sm" data-action="remove-photo" ${S.busy ? 'disabled' : ''}>Remove Photo</button>` : ''}
                <a href="#/live" class="tn-btn sm" style="text-decoration:none;">Live Tournaments ↗</a>
                ${options.onBack ? `<button type="button" class="tn-btn sm" data-action="back">Back</button>` : ''}
              </div>
            </div>
          </div>
          <div class="tn-cr-banner-stats">
            <div class="tn-cr-bstat"><span>NCU Rating</span><strong>${p.ncuRating || 1200}</strong><small>K=${kNow} (${p.ratedGames || 0} games)</small></div>
            <div class="tn-cr-bstat"><span>Tournaments</span><strong>${entries.length}</strong><small>${totalPrizes} prize${totalPrizes === 1 ? '' : 's'} won</small></div>
          </div>
        </div>

        ${S.error ? `<div class="tn-notice error">${esc(S.error)}</div>` : ''}
        ${S.notice ? `<div class="tn-notice ok">${esc(S.notice)}</div>` : ''}

        ${arbList.length ? `
          <div class="tn-card">
            <h3 style="margin:0 0 8px;">My Arbiter Assignments (Board-Scoped Result Entry)</h3>
            ${arbList.map(ar => {
              const t = ar.tournament;
              const arbChips = (ar.arbiters || []).map(a => {
                const rng = a.boardFrom ? `Boards ${a.boardFrom}${a.boardTo && Number(a.boardTo) !== Number(a.boardFrom) ? `–${a.boardTo}` : ''}` : 'All Boards';
                return `<span class="tn-arb-chip"><strong>${esc(a.title ? `${a.title} ` : '')}${esc(a.name)}</strong> ${esc(a.role || 'Arbiter')} · ${esc(a.category || 'All')} · ${esc(rng)}</span>`;
              }).join(' ');
              const gRows = (ar.games || []).map(g => `
                <tr>
                  <td class="num"><strong>${g.board}</strong></td>
                  <td><span class="tn-cat-chip">${esc(g.category || 'Open')}</span></td>
                  <td><strong>${esc(g.white?.name || '-')}</strong></td>
                  <td style="text-align:center;">
                    ${t.status === 'finished' ? `<strong>${esc(g.result || '—')}</strong>` : `
                      <div class="tn-res-seg">
                        ${[['1-0', '1–0'], ['1/2-1/2', '½'], ['0-1', '0–1'], ['1F-0F', '1F–0F'], ['0F-0F', '0F–0F'], ['0F-1F', '0F–1F']].map(([rv, rl]) =>
                          `<button type="button" data-action="arb-set-res" data-tid="${esc(t.id)}" data-gid="${esc(g.id)}" data-res="${rv}" aria-pressed="${g.result === rv}" title="${rv.includes('F') ? 'Forfeit — 0F marks player absent (not paired next round)' : rv}">${rl}</button>`
                        ).join('')}
                      </div>
                    `}
                  </td>
                  <td><strong>${esc(g.black?.name || '-')}</strong></td>
                </tr>
              `).join('');
              return `
                <div style="margin-bottom:14px;padding:12px;border-radius:14px;background:var(--surface-raised);border:1px solid var(--border);">
                  <div class="tn-row" style="justify-content:space-between;margin-bottom:8px;">
                    <div><strong>${esc(t.name)}</strong> <span class="tn-meta">· Round ${t.currentRound}/${t.roundsTotal}</span></div>
                    ${statusPill(t)}
                  </div>
                  <div class="tn-arb-strip">${arbChips}</div>
                  ${gRows ? `<div class="tn-tablewrap"><table class="tn-table"><thead><tr><th class="num">Bo.</th><th>Cat</th><th>White</th><th style="text-align:center;">Result</th><th>Black</th></tr></thead><tbody>${gRows}</tbody></table></div>` : '<div class="tn-empty">No assigned boards in the current round yet.</div>'}
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${entries.length === 0 && arbList.length === 0 ? `
          <div class="tn-card">
            <h3>No tournament registrations linked to ${esc(p.email)} yet</h3>
            <p class="tn-meta">When the Nintavur Chess Union admin registers you in a tournament using <strong>${esc(p.email)}</strong>, your official player passport, opponents history, prizes, and NCU rating progress (starting from 1200 with FIDE K=40 / K=20) will appear here automatically.</p>
          </div>
        ` : (entries.length ? `
          <div class="tn-steps" role="tablist" aria-label="My tournaments">
            ${entries.map((ent, idx) => `<button type="button" role="tab" data-action="select-entry" data-idx="${idx}" aria-current="${idx === S.selectedIdx}">${esc(ent.tournament?.name || 'Tournament')}</button>`).join('')}
          </div>
          ${active && activeCard ? `
            <div class="tn-card">
              <div class="tn-row" style="justify-content:space-between;margin-bottom:12px;">
                <div>
                  <h3 style="margin:0;">${esc(active.tournament.name)}</h3>
                  <p class="tn-meta" style="margin:2px 0 0;">${tournamentMeta(active.tournament)}</p>
                </div>
                <div class="tn-row">
                  ${statusPill(active.tournament)}
                  ${active.tournament.publishedAt ? `<a class="tn-btn sm" href="#/live?t=${esc(active.tournament.id)}">Public Results ↗</a>` : '<span class="tn-pill">Awaiting Publish</span>'}
                </div>
              </div>
              ${renderPlayerCardBodyHtml(activeCard, { clickableOpponents: false })}
            </div>
          ` : ''}
        ` : '')}
      </div>
    `;
  }

  async function onChange(e) {
    if (e.target?.id !== 'tn-my-photo-file') return;
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    S.busy = true; S.error = ''; S.notice = ''; draw();
    try {
      const dataUrl = await resizeImageToDataUrl(f, 320, 0.82);
      const res = await profileApi.uploadPhoto(dataUrl);
      if (S.profile) S.profile.photoUrl = res.photoUrl;
      S.notice = 'Photo updated! It appears on your player passport (and updates publicly the next time the admin publishes results).';
    } catch (err) {
      S.error = err.message || 'Could not upload photo.';
    }
    S.busy = false;
    if (!stopped) draw();
  }

  async function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === 'select-entry') { S.selectedIdx = Number(el.dataset.idx) || 0; draw(); }
    if (a === 'arb-set-res') {
      const tid = el.dataset.tid;
      const gid = el.dataset.gid;
      const resVal = el.dataset.res;
      S.busy = true; S.error = ''; S.notice = '';
      try {
        await profileApi.arbiterSetResult(tid, gid, resVal);
        S.notice = 'Result saved & logged!';
        await load();
      } catch (err) {
        S.error = err.message || 'Could not save result.';
        S.busy = false;
        if (!stopped) draw();
      }
      return;
    }
    if (a === 'back' && typeof options.onBack === 'function') options.onBack();
    if (a === 'remove-photo') {
      if (!confirm('Remove your tournament profile photo?')) return;
      S.busy = true; S.error = ''; S.notice = ''; draw();
      try {
        await profileApi.uploadPhoto('');
        if (S.profile) S.profile.photoUrl = '';
        S.notice = 'Photo removed.';
      } catch (err) {
        S.error = err.message || 'Could not remove photo.';
      }
      S.busy = false;
      if (!stopped) draw();
    }
  }

  container.addEventListener('change', onChange);
  container.addEventListener('click', onClick);
  load();

  return () => {
    stopped = true;
    container.removeEventListener('change', onChange);
    container.removeEventListener('click', onClick);
  };
}
