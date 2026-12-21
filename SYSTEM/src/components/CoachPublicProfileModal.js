// ==========================================================================
// NINTAVUR CHESS UNION — FIDE-STYLE PUBLIC COACH PROFILE & PORTFOLIO MODAL
// Visible to Students, Coaches, Branch Admins & Public Directory View
// Strictly hides private contact numbers, salaries, and internal payroll data
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { analyzeAndRankCoaches, coachMatchesRecord, computeCoachStats, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import {
  normalizeInternationalCountries,
  renderInternationalFlagsBadgeHtml,
  renderInternationalEditorSectionHtml,
  bindInternationalEditor,
  renderChessCreatorBadgeHtml,
  renderContentCreatorEditorHtml
} from '../utils/internationalFlags.js';

const FOA_TITLES = [
  'None',
  'ACM (Arena Candidate Master)',
  'AFM (Arena FIDE Master)',
  'AIM (Arena International Master)',
  'AGM (Arena Grandmaster)'
];

const FIDE_TITLES = [
  'None',
  'FI (FIDE Instructor)',
  'NI (National Instructor)',
  'DI (Developmental Instructor)',
  'FA (FIDE Arbiter)',
  'IA (International Arbiter)',
  'NA (National Arbiter)',
  'CM (Candidate Master)',
  'FM (FIDE Master)',
  'IM (International Master)',
  'GM (Grandmaster)',
  'WCM',
  'WFM',
  'WIM',
  'WGM'
];

const MODAL_CSS = `
#ncu-coach-public-modal {
  position: fixed;
  inset: 0;
  z-index: 10050;
  background: rgba(12, 12, 14, 0.65);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  box-sizing: border-box;
  font-family: var(--font-sans, 'Inter Tight Variable', sans-serif);
  --fp-canvas: var(--canvas, #d4d5d8);
  --fp-card: var(--surface, #e6e7ea);
  --fp-subcard: var(--surface-raised, #f2f3f5);
  --fp-border: var(--border, #d0d2d7);
  --fp-text: var(--text-primary, #0e0e10);
  --fp-muted: var(--text-secondary, #4f515a);
  --fp-navy: var(--action-bg, #111113);
  --fp-shadow: none;
}
.ncu-fp-shell {
  width: 100%;
  max-width: 1080px;
  max-height: 92vh;
  background: var(--fp-canvas);
  color: var(--fp-text);
  border: 1px solid var(--fp-border);
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ncu-fp-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: var(--fp-card);
  border-bottom: 1px solid var(--fp-border);
  color: var(--fp-text);
  flex-shrink: 0;
}
.ncu-fp-topbar-row1 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}
.ncu-fp-topbar-lead {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  flex: 1 1 auto;
}
.ncu-fp-topbar-kicker {
  font-size: 12px;
  font-weight: 600;
  color: var(--fp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ncu-fp-topbar-name {
  margin: 1px 0 0;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--fp-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ncu-fp-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.ncu-fp-topbar-actions .ui-btn {
  min-height: 36px;
  padding: 0 12px;
  font-size: 12.5px;
  white-space: nowrap;
}
.ncu-fp-mobile-close {
  display: none;
}
.ncu-fp-link-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 11px;
  border-radius: 9999px;
  background: var(--fp-subcard);
  border: 1px solid var(--fp-border);
  color: var(--fp-text);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  transition: background 150ms ease, color 150ms ease;
}
.ncu-fp-link-chip:hover {
  background: var(--action-bg, #111113);
  color: var(--action-text, #ffffff);
  border-color: var(--action-bg, #111113);
}
.ncu-fp-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px 20px 24px;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
.ncu-fp-left {
  background: var(--fp-card);
  border: 1px solid var(--fp-border);
  border-radius: 18px;
  padding: 16px;
  box-shadow: var(--fp-shadow);
}
.ncu-fp-photo {
  width: 100%;
  aspect-ratio: 4 / 4.2;
  border-radius: 14px;
  overflow: hidden;
  background: linear-gradient(145deg, #1e293b, #0f172a);
  border: 1px solid var(--fp-border);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);
}
.ncu-fp-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.ncu-fp-ratings {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 12px 4px;
  border-top: 1px solid var(--fp-border);
  border-bottom: 1px solid var(--fp-border);
  margin-bottom: 14px;
  text-align: center;
}
.ncu-fp-r-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: var(--fp-subcard);
  color: var(--fp-navy);
  margin: 0 auto 4px;
}
html[data-theme="dark"] #ncu-coach-public-modal .ncu-fp-r-icon,
body.dark-theme #ncu-coach-public-modal .ncu-fp-r-icon {
  color: #60a5fa;
}
.ncu-fp-r-val {
  font-size: 15px;
  font-weight: 800;
  color: var(--fp-text);
  line-height: 1.2;
}
.ncu-fp-r-lbl {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--fp-muted);
  margin-top: 2px;
}
.ncu-fp-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12.5px;
}
.ncu-fp-meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding-bottom: 7px;
  border-bottom: 1px dashed var(--fp-border);
}
.ncu-fp-meta-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.ncu-fp-meta-lbl {
  color: var(--fp-muted);
  font-weight: 600;
  font-size: 12px;
  flex-shrink: 0;
}
.ncu-fp-meta-val {
  color: var(--fp-text);
  font-weight: 700;
  text-align: right;
  word-break: break-word;
}
.ncu-fp-right {
  background: var(--fp-card);
  border: 1px solid var(--fp-border);
  border-radius: 18px;
  padding: 16px 18px;
  box-shadow: var(--fp-shadow);
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.ncu-fp-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: nowrap;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  border-bottom: 1px solid var(--fp-border);
  padding-bottom: 12px;
}
.ncu-fp-tabs::-webkit-scrollbar {
  display: none;
}
.ncu-fp-tab {
  border: 1px solid var(--fp-border);
  background: var(--fp-subcard);
  color: var(--fp-muted);
  padding: 7px 13px;
  border-radius: 9999px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: all 0.16s ease;
}
.ncu-fp-tab:hover {
  background: var(--fp-canvas);
  color: var(--fp-text);
}
.ncu-fp-tab.active {
  background: var(--action-bg, #111113);
  color: var(--action-text, #ffffff);
  border-color: var(--action-bg, #111113);
}
.ncu-fp-stat-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.ncu-fp-stat-card {
  background: var(--fp-subcard);
  border: 1px solid var(--fp-border);
  border-radius: 14px;
  padding: 12px 14px;
}
/* LinkedIn-style Experience Sections & Timeline Rows */
.ncu-li-section {
  background: var(--fp-subcard);
  border: 1px solid var(--fp-border);
  border-radius: 16px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ncu-li-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 4px;
}
.ncu-li-sec-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--fp-text);
  letter-spacing: -0.01em;
}
.ncu-li-sec-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--fp-muted);
}
.ncu-li-list {
  display: flex;
  flex-direction: column;
}
.ncu-li-row {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 9px 0;
  border-bottom: 1px solid var(--fp-border);
}
.ncu-li-row:last-child {
  border-bottom: none;
  padding-bottom: 2px;
}
.ncu-li-emblem {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--fp-card);
  border: 1px solid var(--fp-border);
  color: var(--fp-text);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}
.ncu-li-content {
  flex: 1;
  min-width: 0;
}
.ncu-li-title-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ncu-li-item-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--fp-text);
  line-height: 1.3;
  word-break: break-word;
}
.ncu-li-item-date {
  font-size: 12px;
  font-weight: 500;
  color: var(--fp-muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ncu-li-item-sub {
  font-size: 13px;
  color: var(--fp-muted);
  line-height: 1.4;
  margin-top: 2px;
}
.ncu-li-thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 7px;
}
.ncu-li-thumb {
  width: 64px;
  height: 46px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--fp-border);
  cursor: pointer;
  transition: transform 0.15s ease;
}
.ncu-li-thumb:hover {
  transform: scale(1.05);
}
.ncu-fp-item-card {
  background: var(--fp-subcard);
  border: 1px solid var(--fp-border);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ncu-fp-photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ncu-fp-thumb {
  width: 82px;
  height: 60px;
  object-fit: cover;
  border-radius: 9px;
  border: 1px solid var(--fp-border);
  cursor: pointer;
  transition: transform 0.16s ease;
}
.ncu-fp-thumb:hover {
  transform: scale(1.04);
}
@media (max-width: 820px) {
  #ncu-coach-public-modal { padding: 6px; }
  .ncu-fp-shell { max-height: 95vh; border-radius: 20px; }
  .ncu-fp-topbar {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 14px;
  }
  .ncu-fp-topbar-name { font-size: 17px; }
  .ncu-fp-mobile-close { display: inline-flex; flex-shrink: 0; }
  .ncu-fp-desktop-close { display: none; }
  .ncu-fp-topbar-actions {
    width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    gap: 6px;
  }
  .ncu-fp-topbar-actions::-webkit-scrollbar { display: none; }
  .ncu-fp-topbar-actions .ui-btn {
    min-height: 32px;
    padding: 0 11px;
    font-size: 12px;
  }
  .ncu-fp-body { grid-template-columns: 1fr; padding: 12px; gap: 12px; }
  .ncu-fp-left { padding: 14px; }
  .ncu-fp-right { padding: 14px; gap: 10px; }
  .ncu-fp-photo { max-width: 175px; margin: 0 auto 12px; }
  .ncu-fp-stat-cards { grid-template-columns: 1fr; gap: 8px; }
  .ncu-li-section { padding: 12px 14px; }
}
`;

function ensureStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('ncu-coach-public-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'ncu-coach-public-style';
    document.head.appendChild(el);
  }
  el.textContent = MODAL_CSS;
}

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || 'C') + (parts[1]?.[0] || '')).toUpperCase();
}

function canEditCoachPortfolio(coach, store) {
  if (!coach || !store) return false;
  if (store.viewAsPreview) return false;
  if (typeof store.isSuperAdmin === 'function' && store.isSuperAdmin()) return true;
  if (typeof store.isAdmin === 'function' && store.isAdmin() && !(typeof store.isBranchAdmin === 'function' && store.isBranchAdmin())) return true;
  const myCoach = typeof store.getMyCoachProfile === 'function' ? store.getMyCoachProfile() : null;
  if (myCoach && String(myCoach.id) === String(coach.id)) return true;
  return false;
}

function openImageLightbox(src, caption = '') {
  const lb = document.createElement('div');
  lb.style.cssText = 'position:fixed;inset:0;z-index:10120;background:rgba(2,6,23,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;cursor:zoom-out;';
  lb.innerHTML = `
    <img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}" style="max-width:94vw;max-height:84vh;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,0.7);border:1px solid rgba(251,191,36,0.35);" />
    ${caption ? `<div style="margin-top:12px;color:#f8fafc;font-size:13px;font-weight:700;">${escapeHtml(caption)}</div>` : ''}
  `;
  lb.onclick = () => lb.remove();
  document.body.appendChild(lb);
}

function compressPhotoFile(file, maxDim = 1100, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function openCoachPublicProfileModal(coachIdOrObj, store, opts = {}) {
  if (typeof document === 'undefined' || !store) return;
  ensureStyles();

  const coachId = typeof coachIdOrObj === 'string' ? coachIdOrObj : coachIdOrObj?.id;
  const freshCoach = (Array.isArray(store.coaches) ? store.coaches : []).find(c => c && String(c.id) === String(coachId))
    || (typeof coachIdOrObj === 'object' ? coachIdOrObj : null);
  if (!freshCoach) return;

  document.getElementById('ncu-coach-public-modal')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'ncu-coach-public-modal';

  let activeTab = opts.initialTab || 'info';

  const render = () => {
    const c = (Array.isArray(store.coaches) ? store.coaches : []).find(x => x && String(x.id) === String(freshCoach.id)) || freshCoach;
    const branches = Array.isArray(store.branches) ? store.branches : [];
    const br = branches.find(b => b && String(b.id) === String(c.branchId));
    const branchName = br?.name || c.branchName || 'Nintavur Chess Union HQ';
    const photoSrc = c.photoUrl || c.photo || c.avatarDataUrl || '';

    const stdRating = Number(c.standardRating || c.fideRating) > 0 ? Number(c.standardRating || c.fideRating) : 'Unrated';
    const rapRating = Number(c.rapidRating) > 0 ? Number(c.rapidRating) : 'Unrated';
    const blzRating = Number(c.blitzRating) > 0 ? Number(c.blitzRating) : 'Unrated';
    const fideId = c.fideId || '—';
    const federation = c.federation || 'Sri Lanka';
    const birthYear = c.birthYear || '—';
    const gender = c.gender || '—';
    const fideTitle = (c.fideTitle && c.fideTitle !== 'None / Executive Official') ? c.fideTitle : 'None';
    const foaTitle = c.foaTitle || 'None';
    const expYears = Number(c.experienceYears) > 0 ? `${Number(c.experienceYears)} Years` : 'Active Coach';
    const postLabel = c.post || c.roleTitle || 'FIDE Coach';

    const tournamentsPlayed = Array.isArray(c.tournamentsPlayed) ? c.tournamentsPlayed : [];
    const tournamentsArbited = Array.isArray(c.tournamentsArbited) ? c.tournamentsArbited : [];
    const leadershipRoles = Array.isArray(c.leadershipRoles) ? c.leadershipRoles : [];
    const schoolsPlayed = Array.isArray(c.schoolsPlayed) ? c.schoolsPlayed : [];
    const awards = Array.isArray(c.awards) ? c.awards : [];
    const internationalCountries = normalizeInternationalCountries(c.internationalCountries);
    const editable = canEditCoachPortfolio(c, store);

    const { byId } = analyzeAndRankCoaches(store.coaches || [], store.coachAttendanceLogs || [], store.attendanceSessions || []);
    const rankedItem = byId.get(String(c.id)) || { rank: null, stats: computeCoachStats(c, store.coachAttendanceLogs || [], store.attendanceSessions || []) };
    const coachStats = rankedItem.stats;
    const coachRank = rankedItem.rank;

    const cleanFideNum = String(c.fideId || '').replace(/[^\d]/g, '');
    const rawFideUrl = String(c.fideProfileUrl || '').trim();
    const fideProfileUrl = rawFideUrl ? (/^https?:\/\//i.test(rawFideUrl) ? rawFideUrl : `https://${rawFideUrl}`) : (cleanFideNum ? `https://ratings.fide.com/profile/${cleanFideNum}` : '');
    const lichessId = String(c.lichessId || '').trim().replace(/^@/, '');
    const lichessUrl = lichessId ? ( /^https?:\/\//i.test(lichessId) ? lichessId : `https://lichess.org/@/${encodeURIComponent(lichessId)}` ) : '';
    const chessComId = String(c.chessComId || '').trim().replace(/^@/, '');
    const chessComUrl = chessComId ? ( /^https?:\/\//i.test(chessComId) ? chessComId : `https://www.chess.com/member/${encodeURIComponent(chessComId)}` ) : '';
    const foaUrl = String(c.foaUrl || '').trim();
    const normalizedFoaUrl = foaUrl ? (/^https?:\/\//i.test(foaUrl) ? foaUrl : `https://${foaUrl}`) : '';

    const formatYearRange = (it) => {
      const sy = String(it.startYear || '').trim();
      const ey = String(it.endYear || '').trim();
      if (sy && ey) return `${sy} – ${ey}`;
      if (sy) return `${sy} – Present`;
      return String(it.year || '').trim();
    };

    const renderGalleryList = (items, emptyTitle, emptyHint, roleLabel = 'Result / Notes', iconName = 'award') => {
      if (!items.length) {
        return `
          <div style="text-align:center;padding:26px 16px;border:1px dashed var(--fp-border);border-radius:14px;color:var(--fp-muted);">
            <div style="font-size:14.5px;font-weight:600;color:var(--fp-text);margin-bottom:4px;">${escapeHtml(emptyTitle)}</div>
            <div style="font-size:13px;">${escapeHtml(emptyHint)}</div>
            ${editable ? `<button type="button" class="ui-btn ui-btn--primary ncu-fp-open-editor" style="margin-top:12px;">+ Add entry &amp; photos</button>` : ''}
          </div>
        `;
      }
      return `
        <div class="ncu-li-list">
          ${items.map((it) => {
            const photos = Array.isArray(it.photos) ? it.photos.filter(Boolean) : (it.photoUrl ? [it.photoUrl] : []);
            const yrSpan = formatYearRange(it);
            return `
              <div class="ncu-li-row">
                <div class="ncu-li-emblem">${Icon(iconName, { size: 16 })}</div>
                <div class="ncu-li-content">
                  <div class="ncu-li-title-line">
                    <span class="ncu-li-item-title">${escapeHtml(it.name || 'Untitled')}</span>
                    ${yrSpan ? `<span class="ncu-li-item-date">${escapeHtml(yrSpan)}</span>` : ''}
                  </div>
                  ${it.detail ? `<div class="ncu-li-item-sub">${escapeHtml(it.detail)}</div>` : ''}
                  ${photos.length ? `
                    <div class="ncu-li-thumbs">
                      ${photos.map((pUrl) => `<img src="${escapeHtml(pUrl)}" alt="${escapeHtml(it.name || '')}" class="ncu-li-thumb" data-lightbox-src="${escapeHtml(pUrl)}" data-lightbox-cap="${escapeHtml(it.name || '')}" />`).join('')}
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    };

    const renderLinkedInSection = (title, items, iconName) => {
      if (!items.length) return '';
      return `
        <section class="ncu-li-section">
          <div class="ncu-li-sec-head">
            <h3 class="ncu-li-sec-title">${escapeHtml(title)}</h3>
            <span class="ncu-li-sec-count">${items.length}</span>
          </div>
          ${renderGalleryList(items, '', '', '', iconName)}
        </section>
      `;
    };

    let tabContentHtml = '';
    if (activeTab === 'info') {
      tabContentHtml = `
        <div class="ncu-fp-stat-cards">
          <div class="ncu-fp-stat-card">
            <div style="font-size:11.5px;font-weight:700;color:var(--fp-muted);margin-bottom:4px;">Academy Rank</div>
            <div style="font-size:18px;font-weight:800;color:var(--fp-text);display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              ${coachRank ? `<span>#${coachRank}</span>` : ''}
              <span style="font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:9999px;background:var(--fp-card);border:1px solid var(--fp-border);">${escapeHtml(coachStats.tierLabel)}</span>
            </div>
            <div style="font-size:12px;color:var(--fp-muted);margin-top:4px;">
              <strong style="color:var(--fp-text);">${coachStats.presentDays}</strong> classes (${coachStats.attendanceRatePct}%)
            </div>
          </div>
          <div class="ncu-fp-stat-card">
            <div style="font-size:11.5px;font-weight:700;color:var(--fp-muted);margin-bottom:4px;">Rating &amp; Tenure</div>
            <div style="margin-bottom:2px;">${renderStarRatingHtml(coachStats.adminRatingStars, { size: 15 })}</div>
            <div style="font-size:12px;color:var(--fp-muted);margin-top:4px;">
              ${escapeHtml(expYears)} · ${escapeHtml(c.specialization || 'Chess Coaching')}
            </div>
          </div>
          <div class="ncu-fp-stat-card">
            <div style="font-size:11.5px;font-weight:700;color:var(--fp-muted);margin-bottom:4px;">Chess Record</div>
            <div style="font-size:17px;font-weight:800;color:var(--fp-text);">${tournamentsPlayed.length} <span style="font-size:12.5px;font-weight:600;color:var(--fp-muted);">Played</span> · ${tournamentsArbited.length} <span style="font-size:12.5px;font-weight:600;color:var(--fp-muted);">Arbited</span></div>
            <div style="font-size:12px;color:var(--fp-muted);margin-top:4px;">${leadershipRoles.length} Roles · ${awards.length} Awards</div>
          </div>
        </div>

        <section class="ncu-li-section">
          <div class="ncu-li-sec-head">
            <h3 class="ncu-li-sec-title">About</h3>
          </div>
          <div style="font-size:13.5px;line-height:1.55;color:var(--fp-text);white-space:pre-line;">
            ${escapeHtml(c.bio || c.qualifications || `${c.name} serves as ${postLabel} at ${branchName} (${expYears} of chess experience).`)}
          </div>
        </section>

        ${(() => {
          const donList = Array.isArray(store.ncuFundDonations) ? store.ncuFundDonations : [];
          const donatedTotal = donList
            .filter(d => d && coachMatchesRecord(d, c))
            .reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);
          return donatedTotal > 0 ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:9999px;background:rgba(19,122,72,0.12);border:1px solid rgba(19,122,72,0.35);color:var(--success,#137a48);font-size:12px;font-weight:700;">
                ♥ NCU Fund Contributor · Donated Rs. ${donatedTotal.toLocaleString()}
              </span>
            </div>
          ` : '';
        })()}
        ${(c.isContentCreator || internationalCountries.length) ? `
          <section class="ncu-li-section">
            <div class="ncu-li-sec-head">
              <h3 class="ncu-li-sec-title">Badges &amp; International Coaching</h3>
              ${internationalCountries.length ? `<span class="ncu-li-sec-count">${internationalCountries.length} ${internationalCountries.length === 1 ? 'Country' : 'Countries'}</span>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding-top:2px;">
              ${renderChessCreatorBadgeHtml(c, { compact: false })}
              ${internationalCountries.length ? renderInternationalFlagsBadgeHtml(internationalCountries, { compact: false }) : ''}
            </div>
          </section>
        ` : ''}

        ${renderLinkedInSection('Experience & Leadership Roles', leadershipRoles, 'users')}
        ${renderLinkedInSection('Tournaments Played', tournamentsPlayed, 'trophy')}
        ${renderLinkedInSection('Tournaments Arbited', tournamentsArbited, 'shield')}
        ${renderLinkedInSection('Schools & Teams Represented', schoolsPlayed, 'chess-knight')}
        ${renderLinkedInSection('Honours & Awards', awards, 'award')}
      `;
    } else if (activeTab === 'played') {
      tabContentHtml = `<section class="ncu-li-section"><div class="ncu-li-sec-head"><h3 class="ncu-li-sec-title">Tournaments Played</h3><span class="ncu-li-sec-count">${tournamentsPlayed.length}</span></div>${renderGalleryList(
        tournamentsPlayed,
        'No Tournaments Played Added Yet',
        'Tournament history and event photos will appear here once added.',
        'Result / Venue',
        'trophy'
      )}</section>`;
    } else if (activeTab === 'arbited') {
      tabContentHtml = `<section class="ncu-li-section"><div class="ncu-li-sec-head"><h3 class="ncu-li-sec-title">Tournaments Arbited</h3><span class="ncu-li-sec-count">${tournamentsArbited.length}</span></div>${renderGalleryList(
        tournamentsArbited,
        'No Arbited Tournaments Added Yet',
        'Tournaments officiated / arbited and photos will appear here once added.',
        'Arbiter Role',
        'shield'
      )}</section>`;
    } else if (activeTab === 'leadership') {
      tabContentHtml = `<section class="ncu-li-section"><div class="ncu-li-sec-head"><h3 class="ncu-li-sec-title">Experience &amp; Leadership Roles</h3><span class="ncu-li-sec-count">${leadershipRoles.length}</span></div>${renderGalleryList(
        leadershipRoles,
        'No Leadership Roles Added Yet',
        'Club leadership, captaincy, committee roles, and start–end years will appear here.',
        'Organization / Scope',
        'users'
      )}</section>`;
    } else if (activeTab === 'schools') {
      tabContentHtml = `<section class="ncu-li-section"><div class="ncu-li-sec-head"><h3 class="ncu-li-sec-title">Schools &amp; Teams Represented</h3><span class="ncu-li-sec-count">${schoolsPlayed.length}</span></div>${renderGalleryList(
        schoolsPlayed,
        'No Schools Added Yet',
        'Schools represented as a player or coach and school chess photos will appear here.',
        'Achievements / Role',
        'chess-knight'
      )}</section>`;
    } else if (activeTab === 'attendance') {
      const coachAttendanceLogs = (Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [])
        .filter(l => coachMatchesRecord(l, c))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      tabContentHtml = `
        <div class="ncu-fp-stat-cards">
          <div class="ncu-fp-stat-card">
            <div style="font-size:12px;font-weight:700;color:var(--fp-muted);margin-bottom:6px;">Days Present</div>
            <div style="font-size:22px;font-weight:800;color:var(--success,#137a48);">${coachStats.presentDays} <span style="font-size:13px;font-weight:600;">days</span></div>
          </div>
          <div class="ncu-fp-stat-card">
            <div style="font-size:12px;font-weight:700;color:var(--fp-muted);margin-bottom:6px;">Attendance Rate</div>
            <div style="font-size:22px;font-weight:800;color:var(--fp-text);">${coachStats.attendanceRatePct}%</div>
          </div>
          <div class="ncu-fp-stat-card">
            <div style="font-size:12px;font-weight:700;color:var(--fp-muted);margin-bottom:6px;">Hours Taught</div>
            <div style="font-size:22px;font-weight:800;color:var(--info,#2456c9);">${coachStats.presentHours}h</div>
          </div>
        </div>
        ${coachAttendanceLogs.length === 0 ? `
          <div style="text-align:center;padding:28px 16px;border:1px dashed var(--fp-border);border-radius:16px;color:var(--fp-muted);">
            <div style="font-size:14.5px;font-weight:600;color:var(--fp-text);margin-bottom:4px;">No Attendance Sessions Logged Yet</div>
            <div style="font-size:13px;">Attendance records marked for ${escapeHtml(c.name)} across branches will appear here.</div>
          </div>
        ` : `
          <section class="ncu-li-section">
            <div class="ncu-li-sec-head">
              <h3 class="ncu-li-sec-title">Coaching Sessions</h3>
              <span class="ncu-li-sec-count">${coachAttendanceLogs.length}</span>
            </div>
            <div class="ncu-li-list">
              ${coachAttendanceLogs.map(l => {
                const isPres = l.status === 'Present';
                const isUnpaid = l.status === 'Present (Unpaid)';
                const isHalf = l.status === 'Half Day';
                return `
                  <div class="ncu-li-row" style="align-items:center;">
                    <div style="flex:1;min-width:0;">
                      <div style="font-weight:700;font-size:13.5px;color:var(--fp-text);">${escapeHtml(l.teaches || l.topic || c.specialization || 'Chess Coaching Session')}</div>
                      <div style="font-size:12px;color:var(--fp-muted);margin-top:2px;">${escapeHtml(String(l.date || '').slice(0, 10))} · ${escapeHtml(l.branchName || branchName)}${(l.timeFrom || l.timeTo) ? ` · ${escapeHtml(l.timeFrom || '')}–${escapeHtml(l.timeTo || '')}` : ''}</div>
                    </div>
                    <span style="padding:3px 10px;border-radius:9999px;font-size:11.5px;font-weight:700;flex-shrink:0;background:${isPres ? 'rgba(19,122,72,0.14)' : isUnpaid ? 'rgba(109,40,217,0.14)' : isHalf ? 'rgba(245,158,11,0.18)' : 'rgba(192,43,34,0.14)'};color:${isPres ? 'var(--success,#137a48)' : isUnpaid ? '#6d28d9' : isHalf ? 'var(--warning,#8a5a00)' : 'var(--danger,#c02b22)'};">${escapeHtml(isUnpaid ? 'Present · Unpaid' : (l.status || 'Present'))}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        `}
      `;
    } else if (activeTab === 'awards') {
      tabContentHtml = `<section class="ncu-li-section"><div class="ncu-li-sec-head"><h3 class="ncu-li-sec-title">Honours &amp; Awards</h3><span class="ncu-li-sec-count">${awards.length}</span></div>${renderGalleryList(
        awards,
        'No Awards & Honours Added Yet',
        'Medals, FIDE certificates, and national awards with photos can be added here.',
        'Award / Recognition',
        'award'
      )}</section>`;
    }

    overlay.innerHTML = `
      <div class="ncu-fp-shell" role="dialog" aria-modal="true" aria-label="${escapeHtml(c.name)} Coach Profile">
        <div class="ncu-fp-topbar">
          <div class="ncu-fp-topbar-row1">
            <div class="ncu-fp-topbar-lead">
              <span class="ui-list-icon">${Icon('chess-knight', { size: 18 })}</span>
              <div style="min-width:0;flex:1;">
                <div class="ncu-fp-topbar-kicker">Nintavur Chess Union · Coach Profile</div>
                <h2 class="ncu-fp-topbar-name">${escapeHtml(c.name)}</h2>
              </div>
            </div>
            <button type="button" id="ncu-fp-close-btn-mobile" class="ui-btn ui-btn--secondary ui-btn--icon ncu-fp-mobile-close" aria-label="Close profile">
              ${Icon('x', { size: 16 })}
            </button>
          </div>
          <div class="ncu-fp-topbar-actions">
            ${(store.isSuperAdmin?.() && !store.isBranchAdmin?.()) ? `
              <button type="button" id="ncu-fp-admin-edit-btn" class="ui-btn ui-btn--secondary">
                ${Icon('settings', { size: 14 })}<span>Admin Edit &amp; Attendance</span>
              </button>
            ` : ''}
            <button type="button" id="ncu-fp-export-pdf-btn" class="ui-btn ui-btn--secondary" title="Export full Coach Performance, Attendance, Classes & Tournaments PDF">
              ${Icon('file-text', { size: 14 })}<span>Export PDF</span>
            </button>
            ${editable ? `
              <button type="button" class="ui-btn ui-btn--primary ncu-fp-open-editor">
                ${Icon('edit', { size: 14 })}<span>Edit portfolio</span>
              </button>
            ` : ''}
            <button type="button" id="ncu-fp-close-btn" class="ui-btn ui-btn--secondary ui-btn--icon ncu-fp-desktop-close" aria-label="Close profile">
              ${Icon('x', { size: 16 })}
            </button>
          </div>
        </div>

        <div class="ncu-fp-body">
          <!-- LEFT FIDE-STYLE CARD -->
          <div class="ncu-fp-left">
            <div class="ncu-fp-photo">
              ${photoSrc
                ? `<img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(c.name)}" />`
                : `<div style="font-size:48px;font-weight:900;color:#fbbf24;">${escapeHtml(getInitials(c.name))}</div>`
              }
            </div>

            <div class="ncu-fp-ratings">
              <div>
                <div class="ncu-fp-r-icon">${Icon('award', { size: 15 })}</div>
                <div class="ncu-fp-r-val">${escapeHtml(String(stdRating))}</div>
                <div class="ncu-fp-r-lbl">Standard</div>
              </div>
              <div>
                <div class="ncu-fp-r-icon">${Icon('clock', { size: 15 })}</div>
                <div class="ncu-fp-r-val">${escapeHtml(String(rapRating))}</div>
                <div class="ncu-fp-r-lbl">Rapid</div>
              </div>
              <div>
                <div class="ncu-fp-r-icon">${Icon('zap', { size: 15 })}</div>
                <div class="ncu-fp-r-val">${escapeHtml(String(blzRating))}</div>
                <div class="ncu-fp-r-lbl">Blitz</div>
              </div>
            </div>

            <div class="ncu-fp-meta">
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">FIDE ID</span><span class="ncu-fp-meta-val">${escapeHtml(String(fideId))}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Federation</span><span class="ncu-fp-meta-val">${escapeHtml(federation)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">B-Year</span><span class="ncu-fp-meta-val">${escapeHtml(String(birthYear))}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Gender</span><span class="ncu-fp-meta-val">${escapeHtml(gender)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">FIDE Title</span><span class="ncu-fp-meta-val" style="color:var(--warning,#b45309);">${escapeHtml(fideTitle)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">FOA Title</span><span class="ncu-fp-meta-val" style="color:var(--info,#2456c9);">${escapeHtml(foaTitle)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Coach Rating</span><span class="ncu-fp-meta-val">${renderStarRatingHtml(coachStats.adminRatingStars, { size: 13 })}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Post</span><span class="ncu-fp-meta-val">${escapeHtml(postLabel)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Branch</span><span class="ncu-fp-meta-val">${escapeHtml(branchName)}</span></div>
              ${c.isContentCreator ? `<div class="ncu-fp-meta-row" style="flex-direction:column;align-items:flex-start;gap:6px;"><span class="ncu-fp-meta-lbl">Creator Badge</span><div>${renderChessCreatorBadgeHtml(c, { compact: true })}</div></div>` : ''}
              ${internationalCountries.length ? `<div class="ncu-fp-meta-row" style="flex-direction:column;align-items:flex-start;gap:6px;"><span class="ncu-fp-meta-lbl">Intl Students</span><div>${renderInternationalFlagsBadgeHtml(internationalCountries, { compact: true, maxVisible: 8 })}</div></div>` : ''}
            </div>

            ${(fideProfileUrl || lichessUrl || chessComUrl || normalizedFoaUrl) ? `
              <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--fp-border);display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:13px;font-weight:600;color:var(--fp-muted);">Connected Chess Profiles</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${fideProfileUrl ? `<a href="${escapeHtml(fideProfileUrl)}" target="_blank" rel="noopener noreferrer" class="ncu-fp-link-chip">${Icon('external-link', { size: 13 })}<span>FIDE Profile</span></a>` : ''}
                  ${lichessUrl ? `<a href="${escapeHtml(lichessUrl)}" target="_blank" rel="noopener noreferrer" class="ncu-fp-link-chip">${Icon('external-link', { size: 13 })}<span>Lichess</span></a>` : ''}
                  ${chessComUrl ? `<a href="${escapeHtml(chessComUrl)}" target="_blank" rel="noopener noreferrer" class="ncu-fp-link-chip">${Icon('external-link', { size: 13 })}<span>Chess.com</span></a>` : ''}
                  ${normalizedFoaUrl ? `<a href="${escapeHtml(normalizedFoaUrl)}" target="_blank" rel="noopener noreferrer" class="ncu-fp-link-chip">${Icon('external-link', { size: 13 })}<span>FIDE Arena</span></a>` : ''}
                </div>
              </div>
            ` : ''}
          </div>

          <!-- RIGHT FIDE-STYLE TABBED PANEL -->
          <div class="ncu-fp-right">
            <div class="ncu-fp-tabs" role="tablist">
              <button type="button" class="ncu-fp-tab ${activeTab === 'info' ? 'active' : ''}" data-fp-tab="info">Info &amp; Experience</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'attendance' ? 'active' : ''}" data-fp-tab="attendance">Attendance (${coachStats.presentDays})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'played' ? 'active' : ''}" data-fp-tab="played">Tournaments (${tournamentsPlayed.length})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'arbited' ? 'active' : ''}" data-fp-tab="arbited">Arbited (${tournamentsArbited.length})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'leadership' ? 'active' : ''}" data-fp-tab="leadership">Leadership (${leadershipRoles.length})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'schools' ? 'active' : ''}" data-fp-tab="schools">Schools (${schoolsPlayed.length})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'awards' ? 'active' : ''}" data-fp-tab="awards">Awards (${awards.length})</button>
            </div>
            ${tabContentHtml}
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('#ncu-fp-close-btn')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('#ncu-fp-close-btn-mobile')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('#ncu-fp-export-pdf-btn')?.addEventListener('click', async () => {
      const m = await import('../utils/academyExports.js');
      m.exportCoachFullReportPdf(c, store);
    });
    overlay.querySelector('#ncu-fp-admin-edit-btn')?.addEventListener('click', () => {
      overlay.remove();
      if (typeof window.switchTab === 'function') {
        window.switchTab('branches_coaches', { subTab: 'coaches', coachId: c.id });
      }
    });
    overlay.querySelectorAll('.ncu-fp-tab[data-fp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.fpTab;
        render();
      });
    });
    overlay.querySelectorAll('[data-lightbox-src]').forEach((img) => {
      img.addEventListener('click', () => openImageLightbox(img.dataset.lightboxSrc, img.dataset.lightboxCap || ''));
    });
    overlay.querySelectorAll('.ncu-fp-open-editor').forEach((btn) => {
      btn.addEventListener('click', () => {
        openCoachPortfolioEditorModal(c, store, () => render());
      });
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.body.appendChild(overlay);
  render();
}

export function openCoachPortfolioEditorModal(coachObj, store, onSaved) {
  if (typeof document === 'undefined' || !coachObj || !store) return;
  document.getElementById('ncu-coach-portfolio-modal')?.remove();

  const draft = {
    standardRating: coachObj.standardRating || coachObj.fideRating || '',
    rapidRating: coachObj.rapidRating || '',
    blitzRating: coachObj.blitzRating || '',
    fideId: coachObj.fideId || '',
    fideProfileUrl: coachObj.fideProfileUrl || '',
    lichessId: coachObj.lichessId || '',
    chessComId: coachObj.chessComId || '',
    foaUrl: coachObj.foaUrl || '',
    federation: coachObj.federation || 'Sri Lanka',
    birthYear: coachObj.birthYear || '',
    gender: coachObj.gender || 'Male',
    email: coachObj.email || '',
    accessEmailsText: Array.isArray(coachObj.accessEmails) ? coachObj.accessEmails.join(', ') : '',
    fideTitle: coachObj.fideTitle || 'None',
    foaTitle: coachObj.foaTitle || 'None',
    experienceYears: coachObj.experienceYears || '',
    bio: coachObj.bio || coachObj.qualifications || '',
    tournamentsPlayed: Array.isArray(coachObj.tournamentsPlayed) ? JSON.parse(JSON.stringify(coachObj.tournamentsPlayed)) : [],
    tournamentsArbited: Array.isArray(coachObj.tournamentsArbited) ? JSON.parse(JSON.stringify(coachObj.tournamentsArbited)) : [],
    leadershipRoles: Array.isArray(coachObj.leadershipRoles) ? JSON.parse(JSON.stringify(coachObj.leadershipRoles)) : [],
    schoolsPlayed: Array.isArray(coachObj.schoolsPlayed) ? JSON.parse(JSON.stringify(coachObj.schoolsPlayed)) : [],
    awards: Array.isArray(coachObj.awards) ? JSON.parse(JSON.stringify(coachObj.awards)) : [],
    internationalCountries: normalizeInternationalCountries(coachObj.internationalCountries),
    isContentCreator: Boolean(coachObj.isContentCreator),
    contentCreatorChannel: coachObj.contentCreatorChannel || '',
    contentCreatorUrl: coachObj.contentCreatorUrl || ''
  };

  const modal = document.createElement('div');
  modal.id = 'ncu-coach-portfolio-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:10090;background:rgba(2,6,23,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;font-family:Inter,system-ui,sans-serif;';

  const renderSectionList = (key, title, namePlaceholder, detailPlaceholder) => {
    const list = draft[key] || [];
    return `
      <div style="border:1px solid var(--border,#d0d2d7);background:var(--surface,#e6e7ea);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:13.5px;color:var(--text-primary,#0e0e10);">${escapeHtml(title)} (${list.length})</strong>
          <button type="button" class="ds-btn ds-btn-sm ds-btn-primary" data-add-list="${key}">+ Add</button>
        </div>
        ${list.map((it, idx) => {
          const photos = Array.isArray(it.photos) ? it.photos : [];
          return `
            <div style="background:var(--surface-raised,#f2f3f5);border:1px solid var(--border,#d0d2d7);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:grid;grid-template-columns:1fr 90px 90px auto;gap:8px;align-items:center;">
                <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="name" placeholder="${escapeHtml(namePlaceholder)}" value="${escapeHtml(it.name || '')}" />
                <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="startYear" placeholder="Start yr" value="${escapeHtml(it.startYear || it.year || '')}" />
                <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="endYear" placeholder="End yr" value="${escapeHtml(it.endYear || '')}" />
                <button type="button" class="ds-btn ds-btn-sm" data-del-list="${key}" data-idx="${idx}" style="border-color:var(--danger);color:var(--danger);">✕</button>
              </div>
              <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="detail" placeholder="${escapeHtml(detailPlaceholder)}" value="${escapeHtml(it.detail || '')}" />
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="ds-btn ds-btn-sm ds-btn-secondary" style="cursor:pointer;">
                  📷 Upload Photo
                  <input type="file" accept="image/*" style="display:none;" data-photo-list="${key}" data-idx="${idx}" />
                </label>
                ${photos.map((p, pIdx) => `
                  <div style="position:relative;display:inline-block;">
                    <img src="${escapeHtml(p)}" style="width:52px;height:40px;object-fit:cover;border-radius:6px;border:1px solid rgba(251,191,36,0.4);" />
                    <button type="button" data-del-photo="${key}" data-idx="${idx}" data-pidx="${pIdx}" style="position:absolute;top:-5px;right:-5px;width:18px;height:18px;border-radius:999px;border:none;background:#dc2626;color:#fff;font-size:10px;cursor:pointer;">×</button>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  const renderEditor = () => {
    const prevScroll = modal.querySelector('#ncu-pe-scroll-body')?.scrollTop || 0;
    modal.innerHTML = `
      <div style="width:100%;max-width:760px;max-height:90vh;background:var(--canvas,#d4d5d8);color:var(--text-primary,#0e0e10);border:1px solid var(--border,#d0d2d7);border-radius:20px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
        <div style="padding:14px 18px;background:var(--surface,#e6e7ea);border-bottom:1px solid var(--border,#d0d2d7);display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--warning,#b45309);">Coach FIDE Profile &amp; Portfolio</div>
            <h3 style="margin:2px 0 0;font-size:17px;font-weight:700;color:var(--text-primary);">Edit ${escapeHtml(coachObj.name)}</h3>
          </div>
          <button type="button" id="ncu-pe-close" style="width:32px;height:32px;border-radius:10px;border:1px solid var(--border);background:var(--surface-raised);color:var(--text-primary);cursor:pointer;">✕</button>
        </div>

        <div id="ncu-pe-scroll-body" style="flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
            <div><label style="font-size:11px;font-weight:700;">Standard Rating</label><input id="pe-std" type="number" class="ds-input" value="${escapeHtml(String(draft.standardRating))}" placeholder="e.g., 1419" /></div>
            <div><label style="font-size:11px;font-weight:700;">Rapid Rating</label><input id="pe-rap" type="number" class="ds-input" value="${escapeHtml(String(draft.rapidRating))}" placeholder="e.g., 1427" /></div>
            <div><label style="font-size:11px;font-weight:700;">Blitz Rating</label><input id="pe-blz" type="number" class="ds-input" value="${escapeHtml(String(draft.blitzRating))}" placeholder="e.g., 1470" /></div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
            <div><label style="font-size:11px;font-weight:700;">FIDE ID</label><input id="pe-fid" type="text" class="ds-input" value="${escapeHtml(draft.fideId)}" placeholder="e.g., 80808247" /></div>
            <div><label style="font-size:11px;font-weight:700;">Birth Year (B-Year)</label><input id="pe-byear" type="number" class="ds-input" value="${escapeHtml(String(draft.birthYear))}" placeholder="e.g., 2003" /></div>
            <div><label style="font-size:11px;font-weight:700;">Gender</label>
              <select id="pe-gender" class="ds-select">
                <option value="Male" ${draft.gender === 'Male' ? 'selected' : ''}>Male</option>
                <option value="Female" ${draft.gender === 'Female' ? 'selected' : ''}>Female</option>
              </select>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
            <div><label style="font-size:11px;font-weight:700;">FIDE Title</label>
              <select id="pe-ftitle" class="ds-select">
                ${FIDE_TITLES.map(t => `<option value="${escapeHtml(t)}" ${draft.fideTitle === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                ${draft.fideTitle && !FIDE_TITLES.includes(draft.fideTitle) ? `<option value="${escapeHtml(draft.fideTitle)}" selected>${escapeHtml(draft.fideTitle)}</option>` : ''}
              </select>
            </div>
            <div><label style="font-size:11px;font-weight:700;">FOA Title</label>
              <select id="pe-foa" class="ds-select">
                ${FOA_TITLES.map(t => `<option value="${escapeHtml(t)}" ${draft.foaTitle === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                ${draft.foaTitle && !FOA_TITLES.includes(draft.foaTitle) ? `<option value="${escapeHtml(draft.foaTitle)}" selected>${escapeHtml(draft.foaTitle)}</option>` : ''}
              </select>
            </div>
            <div><label style="font-size:11px;font-weight:700;">Experience (Years)</label><input id="pe-exp" type="number" min="0" class="ds-input" value="${escapeHtml(String(draft.experienceYears))}" placeholder="e.g., 5" /></div>
          </div>

          ${(store.isSuperAdmin?.() && !store.isBranchAdmin?.()) ? `
            <div style="border:1.5px solid rgba(37,99,235,0.38);border-radius:14px;padding:12px;background:var(--surface-raised);display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:13.5px;color:var(--text-primary);">Profile Accessor Gmail(s) — Super Admin Only</strong>
                <span class="ds-badge primary" style="font-size:11px;">Safe Single-Profile Access</span>
              </div>
              <p style="margin:0;font-size:12px;color:var(--text-secondary);">Safely edit this profile's login Gmail or add a second Gmail address to access <strong>${escapeHtml(coachObj.name)}</strong>'s Coach Portal without affecting your Super Admin account or any other profile.</p>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
                <div><label style="font-size:12.5px;font-weight:600;">Primary Gmail</label><input id="pe-email" type="email" class="ds-input" value="${escapeHtml(draft.email)}" placeholder="coach@gmail.com" /></div>
                <div><label style="font-size:12.5px;font-weight:600;">Extra Access Gmail (e.g. second email)</label><input id="pe-access-emails" type="text" class="ds-input" value="${escapeHtml(draft.accessEmailsText)}" placeholder="myother@gmail.com" /></div>
              </div>
            </div>
          ` : ''}

          <div style="border:1px solid var(--border);border-radius:14px;padding:12px;background:var(--surface-raised);display:flex;flex-direction:column;gap:10px;">
            <strong style="font-size:13.5px;color:var(--text-primary);">Connected Chess Platform Profiles</strong>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
              <div><label style="font-size:13px;font-weight:600;">FIDE Profile Link (optional)</label><input id="pe-fide-url" type="text" class="ds-input" value="${escapeHtml(draft.fideProfileUrl)}" placeholder="Auto from FIDE ID or URL" /></div>
              <div><label style="font-size:13px;font-weight:600;">Lichess Username / Link</label><input id="pe-lichess" type="text" class="ds-input" value="${escapeHtml(draft.lichessId)}" placeholder="e.g., grandmaster_lk" /></div>
              <div><label style="font-size:13px;font-weight:600;">Chess.com Username / Link</label><input id="pe-chesscom" type="text" class="ds-input" value="${escapeHtml(draft.chessComId)}" placeholder="e.g., player_lk" /></div>
              <div><label style="font-size:13px;font-weight:600;">FIDE Online Arena (FOA) Link</label><input id="pe-foa-url" type="text" class="ds-input" value="${escapeHtml(draft.foaUrl)}" placeholder="https://chessarena.com/profile/..." /></div>
            </div>
          </div>

          <div>
            <label style="font-size:13px;font-weight:600;">Coaching Experience &amp; Bio</label>
            <textarea id="pe-bio" class="ds-input" rows="3" style="height:auto;padding:10px 12px;" placeholder="Describe coaching experience, achievements, and specialties...">${escapeHtml(draft.bio)}</textarea>
          </div>

          ${renderInternationalEditorSectionHtml({
            containerId: 'pe-intl-editor',
            countries: draft.internationalCountries,
            canEdit: Boolean(store.isSuperAdmin?.() && !store.isBranchAdmin?.())
          })}
          ${renderContentCreatorEditorHtml({
            prefix: 'pe-cc',
            isContentCreator: Boolean(draft.isContentCreator),
            contentCreatorChannel: draft.contentCreatorChannel || '',
            contentCreatorUrl: draft.contentCreatorUrl || '',
            canEdit: Boolean(store.isSuperAdmin?.() && !store.isBranchAdmin?.())
          })}

          ${renderSectionList('tournamentsPlayed', 'Tournaments Played', 'Tournament Name (e.g., National Chess Championship)', 'Score / Place / Venue')}
          ${renderSectionList('tournamentsArbited', 'Tournaments Arbited', 'Event Name (e.g., Ampara District Open)', 'Role (e.g., Chief Arbiter / Deputy Arbiter)')}
          ${renderSectionList('leadershipRoles', 'Leadership Roles', 'Role / Position (e.g., Chief Coach, Club Captain)', 'Organization / Branch / Key Responsibilities')}
          ${renderSectionList('schoolsPlayed', 'Schools Played / Represented', 'School Name (e.g., Al Ashraq National School)', 'Achievements / Board / Role')}
          ${renderSectionList('awards', 'Awards, Medals & Honours', 'Award / Certificate Name (e.g., Best Coach 2026)', 'Awarded By / Championship / Details')}
        </div>

        <div style="padding:12px 18px;border-top:1px solid var(--ds-border,rgba(148,163,184,0.18));display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="ncu-pe-cancel" class="ds-btn ds-btn-sm">Cancel</button>
          <button type="button" id="ncu-pe-save" class="ds-btn ds-btn-sm ds-btn-primary">Save Chess Portfolio</button>
        </div>
      </div>
    `;

    const syncTopFields = () => {
      draft.standardRating = modal.querySelector('#pe-std')?.value || '';
      draft.rapidRating = modal.querySelector('#pe-rap')?.value || '';
      draft.blitzRating = modal.querySelector('#pe-blz')?.value || '';
      draft.fideId = modal.querySelector('#pe-fid')?.value || '';
      draft.fideProfileUrl = modal.querySelector('#pe-fide-url')?.value || '';
      draft.lichessId = modal.querySelector('#pe-lichess')?.value || '';
      draft.chessComId = modal.querySelector('#pe-chesscom')?.value || '';
      draft.foaUrl = modal.querySelector('#pe-foa-url')?.value || '';
      draft.birthYear = modal.querySelector('#pe-byear')?.value || '';
      draft.gender = modal.querySelector('#pe-gender')?.value || 'Male';
      draft.fideTitle = modal.querySelector('#pe-ftitle')?.value || 'None';
      draft.foaTitle = modal.querySelector('#pe-foa')?.value || 'None';
      draft.experienceYears = modal.querySelector('#pe-exp')?.value || '';
      draft.bio = modal.querySelector('#pe-bio')?.value || '';
      const emInp = modal.querySelector('#pe-email');
      if (emInp) draft.email = emInp.value.trim().toLowerCase();
      const accInp = modal.querySelector('#pe-access-emails');
      if (accInp) draft.accessEmailsText = accInp.value;
      modal.querySelectorAll('input[data-list]').forEach((inp) => {
        const list = draft[inp.dataset.list];
        const idx = Number(inp.dataset.idx);
        if (list && list[idx]) list[idx][inp.dataset.field] = inp.value;
      });
    };

    modal.querySelector('#ncu-pe-close').onclick = () => modal.remove();
    modal.querySelector('#ncu-pe-cancel').onclick = () => modal.remove();

    if (store.isSuperAdmin?.() && !store.isBranchAdmin?.()) {
      bindInternationalEditor(modal, {
        containerId: 'pe-intl-editor',
        initialCountries: draft.internationalCountries,
        onChange: (nextList) => { draft.internationalCountries = nextList; }
      });
    }

    modal.querySelectorAll('input[data-list]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const list = draft[inp.dataset.list];
        const idx = Number(inp.dataset.idx);
        if (list && list[idx]) list[idx][inp.dataset.field] = inp.value;
      });
    });

    modal.querySelectorAll('button[data-add-list]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncTopFields();
        draft[btn.dataset.addList].push({ name: '', year: '', detail: '', photos: [] });
        renderEditor();
      });
    });

    modal.querySelectorAll('button[data-del-list]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncTopFields();
        draft[btn.dataset.delList].splice(Number(btn.dataset.idx), 1);
        renderEditor();
      });
    });

    modal.querySelectorAll('button[data-del-photo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncTopFields();
        const item = draft[btn.dataset.delPhoto]?.[Number(btn.dataset.idx)];
        if (item && Array.isArray(item.photos)) {
          item.photos.splice(Number(btn.dataset.pidx), 1);
          renderEditor();
        }
      });
    });

    modal.querySelectorAll('input[data-photo-list]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files?.[0];
        if (!file) return;
        syncTopFields();
        try {
          const dataUrl = await compressPhotoFile(file, 1000, 0.84);
          const item = draft[inp.dataset.photoList]?.[Number(inp.dataset.idx)];
          if (item) {
            if (!Array.isArray(item.photos)) item.photos = [];
            item.photos.push(dataUrl);
            renderEditor();
          }
        } catch (err) {
          showToast('Could not process image file.', 'error');
        }
      });
    });

    modal.querySelector('#ncu-pe-save').onclick = async () => {
      const saveBtn = modal.querySelector('#ncu-pe-save');
      syncTopFields();
      const cleanList = (arr) => (arr || [])
        .map((it) => {
          const sy = String(it.startYear || it.year || '').trim();
          const ey = String(it.endYear || '').trim();
          return {
            name: String(it.name || '').trim(),
            year: sy && ey ? `${sy}–${ey}` : sy,
            startYear: sy,
            endYear: ey,
            detail: String(it.detail || '').trim(),
            photos: Array.isArray(it.photos) ? it.photos.filter(Boolean) : []
          };
        })
        .filter((it) => it.name || it.photos.length > 0);

      const emailEl = modal.querySelector('#pe-email');
      if (emailEl) draft.email = emailEl.value.trim().toLowerCase();
      const accEl = modal.querySelector('#pe-access-emails');
      if (accEl) draft.accessEmailsText = accEl.value;
      const cleanAccessEmails = String(draft.accessEmailsText || '')
        .split(/[,\s;]+/)
        .map(s => s.trim().toLowerCase())
        .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

      const stdNum = Number(draft.standardRating) > 0 ? Number(draft.standardRating) : '';
      const updated = {
        ...coachObj,
        ...(store.isSuperAdmin?.() && !store.isBranchAdmin?.() ? {
          email: String(draft.email || '').trim().toLowerCase(),
          accessEmails: cleanAccessEmails,
          internationalCountries: normalizeInternationalCountries(draft.internationalCountries),
          isContentCreator: Boolean(modal.querySelector('#pe-cc-enabled')?.checked),
          contentCreatorChannel: modal.querySelector('#pe-cc-channel')?.value?.trim() || '',
          contentCreatorUrl: modal.querySelector('#pe-cc-url')?.value?.trim() || ''
        } : {}),
        fideRating: stdNum !== '' ? stdNum : (coachObj.fideRating || ''),
        standardRating: stdNum,
        rapidRating: Number(draft.rapidRating) > 0 ? Number(draft.rapidRating) : '',
        blitzRating: Number(draft.blitzRating) > 0 ? Number(draft.blitzRating) : '',
        fideId: String(draft.fideId || '').trim(),
        fideProfileUrl: String(draft.fideProfileUrl || '').trim(),
        lichessId: String(draft.lichessId || '').trim(),
        chessComId: String(draft.chessComId || '').trim(),
        foaUrl: String(draft.foaUrl || '').trim(),
        federation: String(draft.federation || 'Sri Lanka').trim(),
        birthYear: String(draft.birthYear || '').trim(),
        gender: draft.gender || 'Male',
        fideTitle: draft.fideTitle === 'None' ? '' : draft.fideTitle,
        foaTitle: draft.foaTitle === 'None' ? '' : draft.foaTitle,
        experienceYears: Number(draft.experienceYears) > 0 ? Number(draft.experienceYears) : (coachObj.experienceYears || 0),
        bio: String(draft.bio || '').trim(),
        tournamentsPlayed: cleanList(draft.tournamentsPlayed),
        tournamentsArbited: cleanList(draft.tournamentsArbited),
        leadershipRoles: cleanList(draft.leadershipRoles),
        schoolsPlayed: cleanList(draft.schoolsPlayed),
        awards: cleanList(draft.awards)
      };

      try {
        if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving to Cloud...'; }
        const myOwnCoach = store.getMyCoachProfile?.();
        const isCoachSelfOrBranchOwn = Boolean(
          (store.isCoach?.() && !store.isAdmin?.()) ||
          (store.isBranchAdmin?.() && myOwnCoach && String(myOwnCoach.id) === String(coachObj.id))
        );
        if (isCoachSelfOrBranchOwn && typeof store.updateOwnPortalProfile === 'function') {
          await store.updateOwnPortalProfile('coach', coachObj.id, updated);
        } else if (typeof store.saveCoach === 'function') {
          const savedCoach = store.saveCoach(updated);
          if (!savedCoach) {
            throw new Error('You can only edit your own coach portfolio profile.');
          }
          const syncRes = await (savedCoach._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
          if (syncRes && syncRes.ok === false) {
            throw new Error(syncRes.error || 'Saved locally only — Cloud D1 sync failed.');
          }
        }
        showToast('Coach Chess Portfolio saved & synced to Cloud D1!', 'success');
        modal.remove();
        if (typeof onSaved === 'function') onSaved(updated);
      } catch (err) {
        showToast(err?.message || 'Could not save portfolio. Try fewer/smaller photos.', 'error');
        if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save Chess Portfolio'; }
      }
    };

    const nextScrollEl = modal.querySelector('#ncu-pe-scroll-body');
    if (nextScrollEl && prevScroll > 0) {
      nextScrollEl.scrollTop = prevScroll;
    }
  };

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  document.body.appendChild(modal);
  renderEditor();
}
