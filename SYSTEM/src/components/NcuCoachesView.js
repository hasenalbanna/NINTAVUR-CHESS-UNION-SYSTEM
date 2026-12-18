// ==========================================================================
// NINTAVUR CHESS UNION — AVAILABLE COACHES DIRECTORY (STUDENT & COACH VIEW)
// Executive Gold-Framed Cards • Read-Only Faculty Details Only
// Strictly hides Contact Numbers, Salaries/Payroll, and Profile Navigation
// ==========================================================================
import { escapeHtml } from '../utils/helpers.js';
import { Icon, renderEmptyState } from '../utils/uiSystem.js';
import { COACH_SECTION_STYLES } from './CoachProfileSection.js';
import { openCoachPublicProfileModal } from './CoachPublicProfileModal.js';
import { analyzeAndRankCoaches, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import { renderInternationalFlagsBadgeHtml, renderChessCreatorBadgeHtml } from '../utils/internationalFlags.js';

let coachSearchQuery = '';
let selectedCoachBranchId = 'ALL';

function getCoachInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || 'C') + (parts[1]?.[0] || '')).toUpperCase();
}

function renderDirectoryCoachCardHtml(c, branches, rankInfo = null) {
  const assignedBranch = (branches || []).find(b => b && b.id === c.branchId);
  const branchLabel = assignedBranch?.name || c.branchName || 'Nintavur Chess Union HQ';
  const postLabel = c.post || c.roleTitle || 'FIDE Coach';
  const floorNum = Number(c.towerFloor) >= 1 && Number(c.towerFloor) <= 5 ? Number(c.towerFloor) : 2;
  const ratingVal = Number(c.fideRating) > 0 ? Number(c.fideRating) : 0;
  const yearVal = String(c.createdAt || new Date().toISOString()).slice(0, 4) || String(new Date().getFullYear());
  const photoSrc = c.photoUrl || c.photo || '';
  const specialization = c.specialization || 'Chess Coaching & Strategy';
  const fideTitle = c.fideTitle && c.fideTitle !== 'None / Executive Official' ? c.fideTitle : '';
  const expYears = Number(c.experienceYears);
  const stats = rankInfo?.stats || {};
  const rankNum = rankInfo?.rank || null;
  const stars = Math.max(0.5, Math.min(5, Math.round((Number(c.adminRatingStars) || 1) * 2) / 2));
  const tourCount = (c.tournamentsPlayed?.length || 0) + (c.tournamentsArbited?.length || 0);

  return `
    <article class="ncu-coa-lux-card ncu-coa-dir-card" data-coach-id="${escapeHtml(c.id)}" role="button" tabindex="0" aria-label="View ${escapeHtml(c.name)} FIDE profile">
      <div class="ncu-coa-lux-left">
        <div>
          <div class="ncu-coa-lux-brand" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
            <span>Nintavur Chess Union · Floor ${floorNum}</span>
            ${rankNum ? `<span style="padding:2px 8px;border-radius:9999px;background:var(--action-bg);color:var(--action-text);font-size:11px;font-weight:700;">Rank #${rankNum}</span>` : ''}
          </div>
          <h4 class="ncu-coa-lux-name">${escapeHtml(c.name)}</h4>
          <div class="ncu-coa-lux-meta">
            <span>${escapeHtml(postLabel.toUpperCase())}</span>
            <span>${escapeHtml(yearVal)}</span>
            ${ratingVal > 0 ? `<span class="ncu-coa-lux-star">FIDE ${ratingVal}</span>` : ''}
          </div>
          <div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${renderStarRatingHtml(stars, { size: 13 })}
            ${renderChessCreatorBadgeHtml(c, { compact: true })}
            ${renderInternationalFlagsBadgeHtml(c.internationalCountries, { compact: true, maxVisible: 6 })}
            ${stats.presentDays > 0 ? `<span style="font-size:11.5px;font-weight:600;color:var(--success,#137a48);">${stats.presentDays}d taught</span>` : ''}
            ${tourCount > 0 ? `<span style="font-size:11.5px;font-weight:600;color:var(--text-secondary);">${tourCount} events</span>` : ''}
          </div>
          <div class="ncu-coa-lux-details-lbl">Details</div>
          <div class="ncu-coa-lux-lines">
            <div class="ncu-coa-lux-line">${Icon('building', { size: 11 })}<span>${escapeHtml(branchLabel)}</span></div>
            <div class="ncu-coa-lux-line">${Icon('award', { size: 11 })}<span>${escapeHtml(specialization)}</span></div>
            ${fideTitle ? `<div class="ncu-coa-lux-line">${Icon('trophy', { size: 11 })}<span>${escapeHtml(fideTitle)}${c.fideId ? ' · #' + escapeHtml(c.fideId) : ''}</span></div>` : ''}
            ${expYears > 0 ? `<div class="ncu-coa-lux-line">${Icon('clock', { size: 11 })}<span>${expYears} ${expYears === 1 ? 'Year' : 'Years'} Experience</span></div>` : ''}
          </div>
        </div>
        <div style="margin-top:10px;font-size:13px;font-weight:600;color:var(--info,#2456c9);display:inline-flex;align-items:center;gap:4px;white-space:nowrap;">
          <span>View Full Profile, Experience &amp; Stats →</span>
        </div>
      </div>

      <div class="ncu-coa-lux-right" style="justify-content:center;">
        <div class="ncu-coa-lux-photo" style="min-height:230px;">
          ${photoSrc
            ? `<img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(c.name)}" />`
            : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;text-align:center;">
                 <div style="width:52px;height:52px;border-radius:999px;background:rgba(212,175,99,0.18);border:1.5px solid rgba(212,175,99,0.55);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;color:#e2c179;">${escapeHtml(getCoachInitials(c.name))}</div>
               </div>`
          }
        </div>
      </div>
    </article>
  `;
}

export function renderNcuCoachesView(container, store) {
  if (!container || !store) return;

  const preview = store.viewAsPreview || null;
  const coaches = (Array.isArray(store.coaches) ? store.coaches : []).filter(c => c && c.name);
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const { byId: rankMap } = analyzeAndRankCoaches(coaches, store.coachAttendanceLogs || [], store.attendanceSessions || []);

  const q = coachSearchQuery.trim().toLowerCase();
  const filtered = coaches.filter(c => {
    if (selectedCoachBranchId !== 'ALL') {
      const assignedBr = branches.find(b => b.id === c.branchId);
      const bMatch = String(c.branchId || '') === String(selectedCoachBranchId) ||
        (assignedBr && String(assignedBr.id) === String(selectedCoachBranchId));
      if (!bMatch) return false;
    }
    if (!q) return true;
    const hay = `${c.name || ''} ${c.post || ''} ${c.branchName || ''} ${c.specialization || ''} ${c.fideTitle || ''} ${c.qualifications || ''}`.toLowerCase();
    return hay.includes(q);
  }).sort((a, b) => (rankMap.get(String(a.id))?.rank || 999) - (rankMap.get(String(b.id))?.rank || 999));

  container.innerHTML = `
    <style>
      ${COACH_SECTION_STYLES}
      .ncu-cd-root {
        padding: 14px 18px 80px;
        max-width: 1320px;
        width: 100%;
        box-sizing: border-box;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
      }
      .ncu-cd-root *, .ncu-cd-root *::before, .ncu-cd-root *::after { box-sizing: border-box; }
      .ncu-coa-dir-card { cursor: pointer !important; transition: transform 0.2s cubic-bezier(0.32, 0.72, 0, 1), box-shadow 0.2s ease !important; }
      .ncu-coa-dir-card:hover { transform: translateY(-3px) !important; box-shadow: 0 20px 44px rgba(0, 0, 0, 0.45) !important; }
      .ncu-cd-filter-bar {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        align-items: center;
        padding: 12px 14px;
      }
      @media (max-width: 768px) {
        .ncu-cd-root { padding: 10px 8px 86px !important; gap: 12px !important; }
        .ncu-cd-filter-bar { padding: 10px !important; gap: 8px !important; }
      }
    </style>

    <div class="ncu-cd-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);color:var(--ds-text);">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            ${Icon('eye', { size: 16, color: '#d97706' })}
            <span>Admin Preview Mode — Viewing Academy Coaches Directory as <strong>${escapeHtml(preview.name || 'Member')}</strong></span>
          </div>
          <button type="button" id="cd-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('x', { size: 14 })}<span>Exit to Admin View</span>
          </button>
        </div>
      ` : ''}

      <section style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;font-size:21px;font-weight:900;color:var(--ds-text);">Coaches &amp; Union Leadership</h2>
          <p class="ds-caption" style="margin:3px 0 0;">Available academy coaches, FIDE ratings, branches &amp; teaching specializations.</p>
        </div>
        <span class="ds-badge primary" style="font-size:12px;">${filtered.length} Available ${filtered.length === 1 ? 'Coach' : 'Coaches'}</span>
      </section>

      <section class="ds-card ncu-cd-filter-bar">
        <div style="flex:1;min-width:200px;">
          <input type="text" id="cd-search-input" class="ds-input" placeholder="Search coach name, specialty, FIDE title..." value="${escapeHtml(coachSearchQuery)}" />
        </div>
        <div style="min-width:190px;max-width:100%;">
          <select id="cd-branch-select" class="ds-select">
            <option value="ALL" ${selectedCoachBranchId === 'ALL' ? 'selected' : ''}>All Academy Branches</option>
            ${branches.map(b => `
              <option value="${escapeHtml(b.id)}" ${String(selectedCoachBranchId) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>
            `).join('')}
          </select>
        </div>
      </section>

      ${filtered.length === 0 ? `
        <div class="ds-card" style="padding:36px;">
          ${renderEmptyState({
            icon: 'award',
            title: 'No Coaches Found',
            description: coaches.length === 0
              ? 'No academy coaches have been listed yet.'
              : 'No coaches match your current search or branch filter.'
          })}
        </div>
      ` : `
        <div class="ncu-coa-grid">
          ${filtered.map(c => renderDirectoryCoachCardHtml(c, branches, rankMap.get(String(c.id)) || null)).join('')}
        </div>
      `}

      <div style="text-align:center;font-size:11px;color:var(--ds-text-muted);padding:4px 0 8px;">
        Nintavur Chess Union · Created by <strong style="color:var(--ds-text);">MOYLOXOR SYNDICATE</strong>
      </div>
    </div>
  `;

  container.querySelector('#cd-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  container.querySelector('#cd-search-input')?.addEventListener('input', (e) => {
    coachSearchQuery = e.target.value || '';
    renderNcuCoachesView(container, store);
    const inp = container.querySelector('#cd-search-input');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(coachSearchQuery.length, coachSearchQuery.length);
    }
  });

  container.querySelector('#cd-branch-select')?.addEventListener('change', (e) => {
    selectedCoachBranchId = e.target.value || 'ALL';
    renderNcuCoachesView(container, store);
  });

  container.querySelectorAll('.ncu-coa-dir-card[data-coach-id]').forEach((card) => {
    const open = () => openCoachPublicProfileModal(card.dataset.coachId, store);
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}
