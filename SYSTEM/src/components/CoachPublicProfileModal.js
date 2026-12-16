// ==========================================================================
// NINTAVUR CHESS UNION — FIDE-STYLE PUBLIC COACH PROFILE & PORTFOLIO MODAL
// Visible to Students, Coaches, Branch Admins & Public Directory View
// Strictly hides private contact numbers, salaries, and internal payroll data
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';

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
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  box-sizing: border-box;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}
.ncu-fp-shell {
  width: 100%;
  max-width: 1040px;
  max-height: 92vh;
  background: var(--ds-surface, #0f172a);
  color: var(--ds-text, #f8fafc);
  border: 1px solid var(--ds-border, rgba(148,163,184,0.22));
  border-radius: 20px;
  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ncu-fp-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 22px;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(30, 58, 138, 0.88));
  border-bottom: 1px solid rgba(212, 175, 55, 0.3);
  color: #ffffff;
}
.ncu-fp-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 22px 26px;
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}
.ncu-fp-left {
  background: var(--ds-card-bg, rgba(15, 23, 42, 0.65));
  border: 1px solid var(--ds-border, rgba(148,163,184,0.2));
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 10px 28px rgba(2, 6, 23, 0.14);
}
.ncu-fp-photo {
  width: 100%;
  aspect-ratio: 4 / 4.4;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(145deg, #1e293b, #0f172a);
  border: 1px solid rgba(212, 175, 55, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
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
  gap: 8px;
  padding: 12px 6px;
  border-top: 1px solid var(--ds-border, rgba(148,163,184,0.16));
  border-bottom: 1px solid var(--ds-border, rgba(148,163,184,0.16));
  margin-bottom: 14px;
  text-align: center;
}
.ncu-fp-r-val {
  font-size: 17px;
  font-weight: 900;
  color: var(--ds-text, #f8fafc);
  line-height: 1.15;
  margin-top: 4px;
}
.ncu-fp-r-lbl {
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ds-text-muted, #94a3b8);
  margin-top: 2px;
}
.ncu-fp-meta {
  display: flex;
  flex-direction: column;
  gap: 9px;
  font-size: 12.5px;
}
.ncu-fp-meta-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}
.ncu-fp-meta-lbl {
  color: var(--ds-text-muted, #94a3b8);
  font-weight: 600;
  font-size: 12px;
  flex-shrink: 0;
}
.ncu-fp-meta-val {
  color: var(--ds-text, #f8fafc);
  font-weight: 700;
  text-align: right;
  word-break: break-word;
}
.ncu-fp-right {
  background: var(--ds-card-bg, rgba(15, 23, 42, 0.5));
  border: 1px solid var(--ds-border, rgba(148,163,184,0.2));
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.ncu-fp-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--ds-border, rgba(148,163,184,0.16));
  padding-bottom: 12px;
}
.ncu-fp-tab {
  border: 1px solid rgba(59, 130, 246, 0.25);
  background: #1e293b;
  color: #e2e8f0;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.16s ease;
}
.ncu-fp-tab:hover {
  background: #2563eb;
  color: #ffffff;
}
.ncu-fp-tab.active {
  background: #ffffff;
  color: #0f172a;
  border-color: #2563eb;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.22);
}
.ncu-fp-stat-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.ncu-fp-stat-card {
  background: var(--ds-surface, rgba(255,255,255,0.04));
  border: 1px solid var(--ds-border, rgba(148,163,184,0.2));
  border-radius: 12px;
  padding: 14px;
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.08);
}
.ncu-fp-item-card {
  background: var(--ds-surface, rgba(255,255,255,0.04));
  border: 1px solid var(--ds-border, rgba(148,163,184,0.2));
  border-radius: 14px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ncu-fp-photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 8px;
}
.ncu-fp-thumb {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid var(--ds-border, rgba(148,163,184,0.25));
  cursor: pointer;
  transition: transform 0.16s ease;
}
.ncu-fp-thumb:hover {
  transform: scale(1.03);
}
@media (max-width: 820px) {
  #ncu-coach-public-modal { padding: 8px; }
  .ncu-fp-body { grid-template-columns: 1fr; padding: 14px; gap: 14px; }
  .ncu-fp-photo { max-width: 220px; margin: 0 auto 12px; }
  .ncu-fp-stat-cards { grid-template-columns: 1fr; }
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
    const schoolsPlayed = Array.isArray(c.schoolsPlayed) ? c.schoolsPlayed : [];
    const editable = canEditCoachPortfolio(c, store);

    const renderGalleryList = (items, emptyTitle, emptyHint, roleLabel = 'Result / Notes') => {
      if (!items.length) {
        return `
          <div style="text-align:center;padding:34px 16px;border:1px dashed var(--ds-border,rgba(148,163,184,0.28));border-radius:14px;color:var(--ds-text-muted,#94a3b8);">
            <div style="font-size:14px;font-weight:700;color:var(--ds-text,#f8fafc);margin-bottom:4px;">${escapeHtml(emptyTitle)}</div>
            <div style="font-size:12px;">${escapeHtml(emptyHint)}</div>
            ${editable ? `<button type="button" class="ds-btn ds-btn-primary ds-btn-sm ncu-fp-open-editor" style="margin-top:12px;">+ Add Entry &amp; Photos</button>` : ''}
          </div>
        `;
      }
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${items.map((it) => {
            const photos = Array.isArray(it.photos) ? it.photos.filter(Boolean) : (it.photoUrl ? [it.photoUrl] : []);
            return `
              <div class="ncu-fp-item-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                  <div>
                    <div style="font-size:14.5px;font-weight:800;color:var(--ds-text,#f8fafc);">${escapeHtml(it.name || 'Untitled')}</div>
                    ${it.detail ? `<div style="font-size:12px;color:var(--ds-text-muted,#94a3b8);margin-top:2px;"><strong>${escapeHtml(roleLabel)}:</strong> ${escapeHtml(it.detail)}</div>` : ''}
                  </div>
                  ${it.year ? `<span style="padding:3px 10px;border-radius:999px;background:rgba(59,130,246,0.16);color:#60a5fa;font-size:11px;font-weight:800;">${escapeHtml(it.year)}</span>` : ''}
                </div>
                ${photos.length ? `
                  <div class="ncu-fp-photo-grid">
                    ${photos.map((pUrl) => `<img src="${escapeHtml(pUrl)}" alt="${escapeHtml(it.name || '')}" class="ncu-fp-thumb" data-lightbox-src="${escapeHtml(pUrl)}" data-lightbox-cap="${escapeHtml(it.name || '')}" />`).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    };

    let tabContentHtml = '';
    if (activeTab === 'info') {
      tabContentHtml = `
        <div class="ncu-fp-stat-cards">
          <div class="ncu-fp-stat-card">
            <div style="font-size:12px;font-weight:800;color:var(--ds-text-muted,#94a3b8);margin-bottom:8px;">Coaching Experience</div>
            <div style="font-size:20px;font-weight:900;color:#38bdf8;">${escapeHtml(expYears)}</div>
            <div style="font-size:11.5px;color:var(--ds-text-muted,#94a3b8);margin-top:4px;">${escapeHtml(c.specialization || 'Chess Coaching & Strategy')}</div>
          </div>
          <div class="ncu-fp-stat-card">
            <div style="font-size:12px;font-weight:800;color:var(--ds-text-muted,#94a3b8);margin-bottom:8px;">Tournaments Played</div>
            <div style="font-size:20px;font-weight:900;color:#fbbf24;">${tournamentsPlayed.length}</div>
            <div style="font-size:11.5px;color:var(--ds-text-muted,#94a3b8);margin-top:4px;">Rated &amp; Championship Events</div>
          </div>
          <div class="ncu-fp-stat-card">
            <div style="font-size:12px;font-weight:800;color:var(--ds-text-muted,#94a3b8);margin-bottom:8px;">Arbiter &amp; Schools</div>
            <div style="font-size:20px;font-weight:900;color:#34d399;">${tournamentsArbited.length} <span style="font-size:12px;font-weight:700;">Arbited</span></div>
            <div style="font-size:11.5px;color:var(--ds-text-muted,#94a3b8);margin-top:4px;">${schoolsPlayed.length} ${schoolsPlayed.length === 1 ? 'School' : 'Schools'} Represented</div>
          </div>
        </div>

        <div class="ncu-fp-item-card">
          <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#fbbf24;">About &amp; Coaching Experience</div>
          <div style="font-size:13px;line-height:1.65;color:var(--ds-text,#e2e8f0);white-space:pre-line;">
            ${escapeHtml(c.bio || c.qualifications || `${c.name} serves as ${postLabel} at ${branchName} (${expYears} of chess experience).`)}
          </div>
        </div>
      `;
    } else if (activeTab === 'played') {
      tabContentHtml = renderGalleryList(
        tournamentsPlayed,
        'No Tournaments Played Added Yet',
        'Tournament history and event photos will appear here once added.',
        'Result / Venue'
      );
    } else if (activeTab === 'arbited') {
      tabContentHtml = renderGalleryList(
        tournamentsArbited,
        'No Arbited Tournaments Added Yet',
        'Tournaments officiated / arbited and photos will appear here once added.',
        'Arbiter Role'
      );
    } else if (activeTab === 'schools') {
      tabContentHtml = renderGalleryList(
        schoolsPlayed,
        'No Schools Added Yet',
        'Schools represented as a player or coach and school chess photos will appear here.',
        'Achievements / Role'
      );
    }

    overlay.innerHTML = `
      <div class="ncu-fp-shell" role="dialog" aria-modal="true" aria-label="${escapeHtml(c.name)} Coach Profile">
        <div class="ncu-fp-topbar">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;">
            <div style="width:40px;height:40px;border-radius:12px;background:rgba(251,191,36,0.16);border:1px solid rgba(251,191,36,0.45);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${Icon('chess-knight', { size: 22, color: '#fbbf24' })}
            </div>
            <div style="min-width:0;">
              <div style="font-size:10.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#fcd34d;">Nintavur Chess Union · Official Coach Profile</div>
              <h2 style="margin:2px 0 0;font-size:20px;font-weight:900;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</h2>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            ${editable ? `
              <button type="button" class="ds-btn ds-btn-sm ncu-fp-open-editor" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;border:none;font-weight:700;">
                ${Icon('edit', { size: 13 })}<span>Edit Portfolio</span>
              </button>
            ` : ''}
            <button type="button" id="ncu-fp-close-btn" style="width:34px;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;" aria-label="Close profile">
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
                <div style="font-size:16px;">♜</div>
                <div class="ncu-fp-r-val">${escapeHtml(String(stdRating))}</div>
                <div class="ncu-fp-r-lbl">Standard</div>
              </div>
              <div>
                <div style="font-size:16px;">⏱</div>
                <div class="ncu-fp-r-val">${escapeHtml(String(rapRating))}</div>
                <div class="ncu-fp-r-lbl">Rapid</div>
              </div>
              <div>
                <div style="font-size:16px;">⚡</div>
                <div class="ncu-fp-r-val">${escapeHtml(String(blzRating))}</div>
                <div class="ncu-fp-r-lbl">Blitz</div>
              </div>
            </div>

            <div class="ncu-fp-meta">
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">FIDE ID</span><span class="ncu-fp-meta-val">${escapeHtml(String(fideId))}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Federation</span><span class="ncu-fp-meta-val">🇱🇰 ${escapeHtml(federation)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">B-Year</span><span class="ncu-fp-meta-val">${escapeHtml(String(birthYear))}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Gender</span><span class="ncu-fp-meta-val">${escapeHtml(gender)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">FIDE Title</span><span class="ncu-fp-meta-val" style="color:#fbbf24;">${escapeHtml(fideTitle)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">FOA Title</span><span class="ncu-fp-meta-val" style="color:#38bdf8;">${escapeHtml(foaTitle)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Post</span><span class="ncu-fp-meta-val">${escapeHtml(postLabel)}</span></div>
              <div class="ncu-fp-meta-row"><span class="ncu-fp-meta-lbl">Branch</span><span class="ncu-fp-meta-val">${escapeHtml(branchName)}</span></div>
            </div>
          </div>

          <!-- RIGHT FIDE-STYLE TABBED PANEL -->
          <div class="ncu-fp-right">
            <div class="ncu-fp-tabs" role="tablist">
              <button type="button" class="ncu-fp-tab ${activeTab === 'info' ? 'active' : ''}" data-fp-tab="info">Info &amp; Experience</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'played' ? 'active' : ''}" data-fp-tab="played">Tournaments Played (${tournamentsPlayed.length})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'arbited' ? 'active' : ''}" data-fp-tab="arbited">Tournaments Arbited (${tournamentsArbited.length})</button>
              <button type="button" class="ncu-fp-tab ${activeTab === 'schools' ? 'active' : ''}" data-fp-tab="schools">Schools Played (${schoolsPlayed.length})</button>
            </div>
            ${tabContentHtml}
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('#ncu-fp-close-btn')?.addEventListener('click', () => overlay.remove());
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
    federation: coachObj.federation || 'Sri Lanka',
    birthYear: coachObj.birthYear || '',
    gender: coachObj.gender || 'Male',
    fideTitle: coachObj.fideTitle || 'None',
    foaTitle: coachObj.foaTitle || 'None',
    experienceYears: coachObj.experienceYears || '',
    bio: coachObj.bio || coachObj.qualifications || '',
    tournamentsPlayed: Array.isArray(coachObj.tournamentsPlayed) ? JSON.parse(JSON.stringify(coachObj.tournamentsPlayed)) : [],
    tournamentsArbited: Array.isArray(coachObj.tournamentsArbited) ? JSON.parse(JSON.stringify(coachObj.tournamentsArbited)) : [],
    schoolsPlayed: Array.isArray(coachObj.schoolsPlayed) ? JSON.parse(JSON.stringify(coachObj.schoolsPlayed)) : []
  };

  const modal = document.createElement('div');
  modal.id = 'ncu-coach-portfolio-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:10090;background:rgba(2,6,23,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;font-family:Inter,system-ui,sans-serif;';

  const renderSectionList = (key, title, namePlaceholder, detailPlaceholder) => {
    const list = draft[key] || [];
    return `
      <div style="border:1px solid var(--ds-border,rgba(148,163,184,0.22));border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:13px;color:#fbbf24;">${escapeHtml(title)} (${list.length})</strong>
          <button type="button" class="ds-btn ds-btn-sm ds-btn-primary" data-add-list="${key}">+ Add</button>
        </div>
        ${list.map((it, idx) => {
          const photos = Array.isArray(it.photos) ? it.photos : [];
          return `
            <div style="background:rgba(255,255,255,0.03);border:1px solid var(--ds-border,rgba(148,163,184,0.16));border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:grid;grid-template-columns:1fr 90px auto;gap:8px;align-items:center;">
                <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="name" placeholder="${escapeHtml(namePlaceholder)}" value="${escapeHtml(it.name || '')}" />
                <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="year" placeholder="Year" value="${escapeHtml(it.year || '')}" />
                <button type="button" class="ds-btn ds-btn-sm" data-del-list="${key}" data-idx="${idx}" style="background:rgba(239,68,68,0.18);color:#fca5a5;border:1px solid rgba(239,68,68,0.35);">✕</button>
              </div>
              <input type="text" class="ds-input" data-list="${key}" data-idx="${idx}" data-field="detail" placeholder="${escapeHtml(detailPlaceholder)}" value="${escapeHtml(it.detail || '')}" />
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="ds-btn ds-btn-sm" style="cursor:pointer;background:rgba(59,130,246,0.18);color:#93c5fd;border:1px solid rgba(59,130,246,0.35);">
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
    modal.innerHTML = `
      <div style="width:100%;max-width:760px;max-height:90vh;background:var(--ds-surface,#0f172a);color:var(--ds-text,#f8fafc);border:1px solid var(--ds-border,rgba(148,163,184,0.28));border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.6);">
        <div style="padding:14px 18px;border-bottom:1px solid var(--ds-border,rgba(148,163,184,0.18));display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#fbbf24;">Coach FIDE Profile &amp; Portfolio</div>
            <h3 style="margin:2px 0 0;font-size:16px;font-weight:800;">Edit ${escapeHtml(coachObj.name)}</h3>
          </div>
          <button type="button" id="ncu-pe-close" style="width:30px;height:30px;border-radius:8px;border:1px solid var(--ds-border,rgba(148,163,184,0.25));background:transparent;color:var(--ds-text,#fff);cursor:pointer;">✕</button>
        </div>

        <div style="flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px;">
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

          <div>
            <label style="font-size:11px;font-weight:700;">Coaching Experience &amp; Bio</label>
            <textarea id="pe-bio" class="ds-input" rows="3" style="height:auto;padding:8px 10px;" placeholder="Describe coaching experience, achievements, and specialties...">${escapeHtml(draft.bio)}</textarea>
          </div>

          ${renderSectionList('tournamentsPlayed', 'Tournaments Played', 'Tournament Name (e.g., National Chess Championship)', 'Score / Place / Venue')}
          ${renderSectionList('tournamentsArbited', 'Tournaments Arbited', 'Event Name (e.g., Ampara District Open)', 'Role (e.g., Chief Arbiter / Deputy Arbiter)')}
          ${renderSectionList('schoolsPlayed', 'Schools Played / Represented', 'School Name (e.g., Al Ashraq National School)', 'Achievements / Board / Role')}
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
      draft.birthYear = modal.querySelector('#pe-byear')?.value || '';
      draft.gender = modal.querySelector('#pe-gender')?.value || 'Male';
      draft.fideTitle = modal.querySelector('#pe-ftitle')?.value || 'None';
      draft.foaTitle = modal.querySelector('#pe-foa')?.value || 'None';
      draft.experienceYears = modal.querySelector('#pe-exp')?.value || '';
      draft.bio = modal.querySelector('#pe-bio')?.value || '';
    };

    modal.querySelector('#ncu-pe-close').onclick = () => modal.remove();
    modal.querySelector('#ncu-pe-cancel').onclick = () => modal.remove();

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

    modal.querySelector('#ncu-pe-save').onclick = () => {
      syncTopFields();
      const cleanList = (arr) => (arr || [])
        .map((it) => ({
          name: String(it.name || '').trim(),
          year: String(it.year || '').trim(),
          detail: String(it.detail || '').trim(),
          photos: Array.isArray(it.photos) ? it.photos.filter(Boolean) : []
        }))
        .filter((it) => it.name || it.photos.length > 0);

      const stdNum = Number(draft.standardRating) > 0 ? Number(draft.standardRating) : '';
      const updated = {
        ...coachObj,
        fideRating: stdNum !== '' ? stdNum : (coachObj.fideRating || ''),
        standardRating: stdNum,
        rapidRating: Number(draft.rapidRating) > 0 ? Number(draft.rapidRating) : '',
        blitzRating: Number(draft.blitzRating) > 0 ? Number(draft.blitzRating) : '',
        fideId: String(draft.fideId || '').trim(),
        federation: String(draft.federation || 'Sri Lanka').trim(),
        birthYear: String(draft.birthYear || '').trim(),
        gender: draft.gender || 'Male',
        fideTitle: draft.fideTitle === 'None' ? '' : draft.fideTitle,
        foaTitle: draft.foaTitle === 'None' ? '' : draft.foaTitle,
        experienceYears: Number(draft.experienceYears) > 0 ? Number(draft.experienceYears) : (coachObj.experienceYears || 0),
        bio: String(draft.bio || '').trim(),
        tournamentsPlayed: cleanList(draft.tournamentsPlayed),
        tournamentsArbited: cleanList(draft.tournamentsArbited),
        schoolsPlayed: cleanList(draft.schoolsPlayed)
      };

      if (typeof store.saveCoach === 'function') {
        store.saveCoach(updated);
      }
      showToast('Coach Chess Portfolio saved!', 'success');
      modal.remove();
      if (typeof onSaved === 'function') onSaved(updated);
    };
  };

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  document.body.appendChild(modal);
  renderEditor();
}
