// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED COACHES & PROFILE REQUESTS SUPER ADMIN HUB
// Centralizes:
// 1. All Student & Coach Name Change / Profile Change Requests (Pending + History)
// 2. Full Academy Coaches Directory (Search, Branch Filter, Add, Edit Everything, Delete)
// 3. Inline 360° Coach Profile & Super Admin Full Coach Editor Modal
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { openCoachPublicProfileModal } from './CoachPublicProfileModal.js';
import { Icon, renderPageHeader, renderEmptyState, bindSafeBackdropClose } from '../utils/uiSystem.js';
import { renderAdminNameRequestsBannerHtml, bindAdminNameRequestsHandlers, openProfilePhotoCropModal } from '../utils/profileSelfService.js';
import { analyzeAndRankCoaches, normalizeCoachStars, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import { getCoachDailyRateForBranch } from '../utils/coachPayrollEngine.js';
import { renderInternationalEditorSectionHtml, bindInternationalEditor, renderChessCreatorBadgeHtml, renderContentCreatorEditorHtml } from '../utils/internationalFlags.js';
import { COACH_SECTION_STYLES, renderCoachLuxuryCardHtml } from './CoachProfileSection.js';

let coachesSearchQuery = '';
let coachesBranchFilter = 'ALL';
let reqStatusFilter = 'ALL'; // 'ALL' | 'Pending' | 'Approved' | 'Rejected'
let reqRoleFilter = 'ALL'; // 'ALL' | 'coach' | 'student'

const FIDE_TITLE_OPTIONS = [
  'None / Executive Official',
  'ACM (Arena Candidate Master)',
  'AFM (Arena FIDE Master)',
  'AIM (Arena International Master)',
  'AGM (Arena Grandmaster)',
  'CM (Candidate Master)',
  'FM (FIDE Master)',
  'IM (International Master)',
  'GM (Grandmaster)',
  'WCM (Woman Candidate Master)',
  'WFM (Woman FIDE Master)',
  'WIM (Woman International Master)',
  'WGM (Woman Grandmaster)',
  'FI (FIDE Instructor)',
  'NI (National Instructor)',
  'DI (Developmental Instructor)',
  'FA (FIDE Arbiter)',
  'IA (International Arbiter)'
];

function openCoachFullEditModal(coach, store, onSaved) {
  document.getElementById('ch-edit-coach-modal')?.remove();
  const isNew = !coach;
  const c = coach || {
    name: '',
    post: 'FIDE Coach',
    fideTitle: 'FI (FIDE Instructor)',
    fideRating: '',
    fideId: '',
    email: '',
    phone: '',
    whatsapp: '',
    branchId: (store.branches || [])[0]?.id || '',
    branchName: (store.branches || [])[0]?.name || '',
    baseSalary: 1000,
    experienceYears: 1,
    specialization: 'Chess Coaching & Tactics',
    qualifications: '',
    towerFloor: 2,
    photoUrl: ''
  };
  let draftPhotoUrl = String(c.photoUrl || c.photo || '');
  const branches = Array.isArray(store.branches) ? store.branches : [];

  const backdrop = document.createElement('div');
  backdrop.id = 'ch-edit-coach-modal';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.74);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;';

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="${isNew ? 'Add New Coach' : 'Edit Coach Profile'}" style="width:100%;max-width:600px;max-height:90dvh;padding:0;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;">
      <div style="flex-shrink:0;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid var(--ds-border);background:var(--ds-surface);">
        <div>
          <h3 style="margin:0;font-size:17px;font-weight:900;color:var(--ds-text);">${isNew ? 'Add New Academy Coach' : `Edit Coach: ${escapeHtml(c.name)}`}</h3>
          <p class="ds-caption" style="margin:2px 0 0;">Super Admin full control — edit name, profile photo, FIDE title, branch, Gmail &amp; salary.</p>
        </div>
        <button type="button" id="ch-ec-close" class="ds-btn ds-btn-secondary" style="min-height:38px;padding:0 12px;border-radius:10px;font-weight:800;">${Icon('x', { size: 15 })}<span>Close</span></button>
      </div>

      <form id="ch-ec-form" style="display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden;">
        <div style="flex:1 1 auto;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px;">
          <!-- Profile Photo -->
          <div style="display:flex;align-items:center;gap:14px;padding:12px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);flex-wrap:wrap;">
            <div id="ch-ec-photo-prev" style="width:76px;height:76px;border-radius:16px;overflow:hidden;border:2px solid var(--ds-accent);background:#0f172a;display:flex;align-items:center;justify-content:center;color:#fde047;font-size:22px;font-weight:900;flex-shrink:0;">
              ${draftPhotoUrl ? `<img src="${escapeHtml(draftPhotoUrl)}" alt="Coach" style="width:100%;height:100%;object-fit:cover;" />` : escapeHtml(String(c.name || 'NC').slice(0, 2).toUpperCase())}
            </div>
            <div style="flex:1;min-width:180px;">
              <div style="font-size:13px;font-weight:800;color:var(--ds-text);">Coach Profile Picture</div>
              <div class="ds-caption" style="margin:2px 0 8px;">Crop &amp; fit portrait — updates visibly across all Student &amp; Coach views.</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <label for="ch-ec-photo-inp" class="ds-btn ds-btn-primary ds-btn-sm" style="cursor:pointer;">${Icon('camera', { size: 13 })}<span>${draftPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span></label>
                <input id="ch-ec-photo-inp" type="file" accept="image/*" style="display:none;" />
                <button type="button" id="ch-ec-photo-rm" class="ds-btn ds-btn-secondary ds-btn-sm" ${!draftPhotoUrl ? 'style="display:none;"' : ''}>Remove</button>
              </div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Full Name *</label>
              <input id="ch-ec-name" type="text" class="ds-input" required value="${escapeHtml(c.name || '')}" placeholder="e.g., AR. ABDUL ALTHAF" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Post / Role</label>
              <input id="ch-ec-post" type="text" class="ds-input" value="${escapeHtml(c.post || 'FIDE Coach')}" placeholder="FIDE Coach / Head Coach" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">FIDE / Arena Title</label>
              <select id="ch-ec-title" class="ds-select">
                ${FIDE_TITLE_OPTIONS.map(t => `<option value="${escapeHtml(t)}" ${c.fideTitle === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Assigned Branch</label>
              <select id="ch-ec-branch" class="ds-select">
                ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(c.branchId) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Primary Gmail / Portal Email</label>
              <input id="ch-ec-email" type="email" class="ds-input" value="${escapeHtml(c.email || '')}" placeholder="coach@gmail.com" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Extra Access Gmail(s) <span style="font-weight:500;">(Optional, comma-separated)</span></label>
              <input id="ch-ec-access-emails" type="text" class="ds-input" value="${escapeHtml(Array.isArray(c.accessEmails) ? c.accessEmails.join(', ') : '')}" placeholder="other.gmail@gmail.com" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Phone / WhatsApp</label>
              <input id="ch-ec-phone" type="text" class="ds-input" value="${escapeHtml(c.phone || c.whatsapp || '')}" placeholder="0771234567" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">FIDE Rating (Optional)</label>
              <input id="ch-ec-rating" type="number" class="ds-input ds-num" value="${Number(c.fideRating) > 0 ? Number(c.fideRating) : ''}" placeholder="Leave blank if unrated" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">FIDE ID</label>
              <input id="ch-ec-fideid" type="text" class="ds-input ds-num" value="${escapeHtml(c.fideId || '')}" placeholder="Optional FIDE ID" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Daily Rate / Class (LKR)</label>
              <input id="ch-ec-daily-rate" type="number" min="0" step="50" class="ds-input ds-num" value="${Number(c.dailyRateLkr) > 0 ? Number(c.dailyRateLkr) : ''}" placeholder="Branch default (Rs. ${getCoachDailyRateForBranch(branches.find(b => String(b.id) === String(c.branchId)), c) || 0})" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Base Salary (LKR)</label>
              <input id="ch-ec-salary" type="number" class="ds-input ds-num" value="${c.baseSalary ?? 1000}" min="0" step="500" />
            </div>
            <div style="grid-column:1/-1;">
              <label style="display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--ds-text);cursor:pointer;">
                <input id="ch-ec-sync-rate" type="checkbox" checked />
                <span>Sync updated Daily Rate to Salary Calculator, Dashboard accrued salary &amp; this month's Present/Half-Day logs</span>
              </label>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Experience (Years)</label>
              <input id="ch-ec-exp" type="number" class="ds-input ds-num" value="${c.experienceYears ?? 1}" min="0" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Super Admin Star Rating (0.5–5★)</label>
              <select id="ch-ec-stars" class="ds-select">
                ${[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(st => {
                  const full = Math.floor(st);
                  const half = (st % 1) >= 0.5 ? 1 : 0;
                  const empty = 5 - full - half;
                  const iconTxt = '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
                  const curVal = normalizeCoachStars(c.adminRatingStars, 1);
                  return `<option value="${st}" ${curVal === st ? 'selected' : ''}>${iconTxt} (${st.toFixed(1)} Stars)</option>`;
                }).join('')}
              </select>
            </div>
          </div>

          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Specialization / Teaches</label>
            <input id="ch-ec-spec" type="text" class="ds-input" value="${escapeHtml(c.specialization || '')}" placeholder="Opening Theory, Endgames, Beginner Coaching" />
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Qualifications / Bio</label>
            <textarea id="ch-ec-qual" class="ds-textarea" rows="2" placeholder="FIDE Instructor certifications, achievements...">${escapeHtml(c.qualifications || '')}</textarea>
          </div>
          <div style="padding:12px 14px;border-radius:14px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">
            <div style="grid-column:1/-1;font-size:12.5px;font-weight:700;color:var(--text-primary);">Payout Bank Account (Super Admin)</div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Bank Name</label>
              <input id="ch-ec-bank-name" type="text" class="ds-input" value="${escapeHtml(c.bankName || '')}" placeholder="e.g., Bank of Ceylon" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Bank Branch</label>
              <input id="ch-ec-bank-branch" type="text" class="ds-input" value="${escapeHtml(c.bankBranch || '')}" placeholder="e.g., Nintavur" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Account Holder</label>
              <input id="ch-ec-bank-holder" type="text" class="ds-input" value="${escapeHtml(c.accountHolderName || c.name || '')}" placeholder="Account holder name" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Account Number</label>
              <input id="ch-ec-bank-acct" type="text" class="ds-input ds-num" value="${escapeHtml(c.bankAccountNumber || '')}" placeholder="Account number" />
            </div>
          </div>
          ${renderInternationalEditorSectionHtml({ containerId: 'ch-ec-intl-editor', countries: c.internationalCountries || [], canEdit: true })}
          ${renderContentCreatorEditorHtml({ prefix: 'ch-ec-cc', isContentCreator: Boolean(c.isContentCreator), contentCreatorChannel: c.contentCreatorChannel || '', contentCreatorUrl: c.contentCreatorUrl || '', canEdit: true })}
        </div>

        <div style="flex-shrink:0;display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid var(--ds-border);background:var(--ds-surface);">
          <button type="button" id="ch-ec-cancel" class="ds-btn ds-btn-secondary">Cancel</button>
          <button type="submit" id="ch-ec-save" class="ds-btn ds-btn-primary">${Icon('check', { size: 14 })}<span>${isNew ? 'Create Coach' : 'Save Coach Changes'}</span></button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);

  const intlEditorCtrl = bindInternationalEditor(backdrop, {
    containerId: 'ch-ec-intl-editor',
    initialCountries: Array.isArray(c.internationalCountries) ? c.internationalCountries : []
  });

  const closeModal = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onEsc);
  bindSafeBackdropClose(backdrop, closeModal);
  backdrop.querySelector('#ch-ec-close')?.addEventListener('click', closeModal);
  backdrop.querySelector('#ch-ec-cancel')?.addEventListener('click', closeModal);

  backdrop.querySelector('#ch-ec-photo-inp')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      draftPhotoUrl = await openProfilePhotoCropModal(file, { title: 'Crop & Fit Coach Photo' });
      const prev = backdrop.querySelector('#ch-ec-photo-prev');
      if (prev) prev.innerHTML = `<img src="${escapeHtml(draftPhotoUrl)}" alt="Coach" style="width:100%;height:100%;object-fit:cover;" />`;
      const rm = backdrop.querySelector('#ch-ec-photo-rm');
      if (rm) rm.style.display = 'inline-flex';
    } catch (err) {
      if (err?.message !== 'CANCELLED') showToast(err?.message || 'Could not process photo.', 'error');
    }
  });
  backdrop.querySelector('#ch-ec-photo-rm')?.addEventListener('click', () => {
    draftPhotoUrl = '';
    const prev = backdrop.querySelector('#ch-ec-photo-prev');
    if (prev) prev.textContent = String(backdrop.querySelector('#ch-ec-name')?.value || 'NC').slice(0, 2).toUpperCase();
    const rm = backdrop.querySelector('#ch-ec-photo-rm');
    if (rm) rm.style.display = 'none';
  });

  backdrop.querySelector('#ch-ec-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = backdrop.querySelector('#ch-ec-name')?.value?.trim();
    if (!name) return showToast('Coach name is required.', 'error');
    const branchId = backdrop.querySelector('#ch-ec-branch')?.value || '';
    const branchObj = branches.find(b => String(b.id) === String(branchId));
    const ratingRaw = String(backdrop.querySelector('#ch-ec-rating')?.value || '').trim();
    const parsedRating = ratingRaw === '' ? '' : (Number(ratingRaw) > 0 ? Number(ratingRaw) : '');
    const phone = backdrop.querySelector('#ch-ec-phone')?.value?.trim() || '';
    const dailyRateRaw = String(backdrop.querySelector('#ch-ec-daily-rate')?.value ?? '').trim();
    const nextBaseSalary = Number(backdrop.querySelector('#ch-ec-salary')?.value) || 0;
    const syncRateChecked = Boolean(backdrop.querySelector('#ch-ec-sync-rate')?.checked);
    const parsedDailyRate = dailyRateRaw !== ''
      ? Math.max(0, Number(dailyRateRaw) || 0)
      : null;
    const curYm = new Date().toISOString().slice(0, 7);
    const payload = {
      ...c,
      name,
      post: backdrop.querySelector('#ch-ec-post')?.value?.trim() || 'FIDE Coach',
      fideTitle: backdrop.querySelector('#ch-ec-title')?.value || 'None / Executive Official',
      fideRating: parsedRating,
      fideId: backdrop.querySelector('#ch-ec-fideid')?.value?.trim() || '',
      email: backdrop.querySelector('#ch-ec-email')?.value?.trim().toLowerCase() || '',
      accessEmails: String(backdrop.querySelector('#ch-ec-access-emails')?.value || '')
        .split(/[,\s;]+/)
        .map(s => s.trim().toLowerCase())
        .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)),
      phone,
      whatsapp: phone,
      branchId,
      branchName: branchObj?.name || c.branchName || 'Main Academy',
      baseSalary: nextBaseSalary,
      dailyRateLkr: parsedDailyRate,
      applyDailyRateToLogs: syncRateChecked,
      syncDailyRateMonth: curYm,
      experienceYears: Number(backdrop.querySelector('#ch-ec-exp')?.value) || 0,
      adminRatingStars: normalizeCoachStars(backdrop.querySelector('#ch-ec-stars')?.value, 1),
      specialization: backdrop.querySelector('#ch-ec-spec')?.value?.trim() || '',
      qualifications: backdrop.querySelector('#ch-ec-qual')?.value?.trim() || '',
      bankName: backdrop.querySelector('#ch-ec-bank-name')?.value?.trim() || '',
      bankBranch: backdrop.querySelector('#ch-ec-bank-branch')?.value?.trim() || '',
      accountHolderName: backdrop.querySelector('#ch-ec-bank-holder')?.value?.trim() || '',
      bankAccountNumber: backdrop.querySelector('#ch-ec-bank-acct')?.value?.trim() || '',
      internationalCountries: intlEditorCtrl.getCountries(),
      isContentCreator: Boolean(backdrop.querySelector('#ch-ec-cc-enabled')?.checked),
      contentCreatorChannel: backdrop.querySelector('#ch-ec-cc-channel')?.value?.trim() || '',
      contentCreatorUrl: backdrop.querySelector('#ch-ec-cc-url')?.value?.trim() || '',
      photoUrl: draftPhotoUrl,
      photo: draftPhotoUrl,
      updatedAt: new Date().toISOString()
    };

    const saveBtn = backdrop.querySelector('#ch-ec-save');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
    const saved = isNew
      ? store.saveCoach?.(payload)
      : (typeof store.updateCoach === 'function' ? store.updateCoach(c.id, payload) : store.saveCoach?.(payload));
    try { if (saved?._cloudSyncPromise) await saved._cloudSyncPromise; } catch (_) {}
    showToast(`${isNew ? 'Created' : 'Saved'} coach "${name}"!`, 'success');
    closeModal();
    if (typeof onSaved === 'function') onSaved();
  });
}

export function renderCoachesManagementView(container, store, switchTab) {
  const coaches = Array.isArray(store.coaches) ? store.coaches.filter(c => c && c.name) : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const students = Array.isArray(store.customers) ? store.customers : [];
  const coachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const allRequests = (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
    .filter(Boolean)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const pendingReqs = allRequests.filter(r => r.status === 'Pending');
  const approvedReqs = allRequests.filter(r => r.status === 'Approved');
  const { ranked: rankedCoaches, byId: coachRankMap } = analyzeAndRankCoaches(coaches, coachLogs, store.attendanceSessions || []);
  const realRole = String(store.currentUser?.role || '').toLowerCase().trim();
  const isSuperAdmin = Boolean(
    !store.isBranchAdmin?.() &&
    store.currentUser &&
    (['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(realRole) || store.isSuperAdmin?.(store.currentUser.email))
  );
  const canManageCoaches = isSuperAdmin || !store.can || store.can('coaches.manage');

  const q = coachesSearchQuery.trim().toLowerCase();
  const filteredCoaches = coaches.filter(c => {
    if (coachesBranchFilter !== 'ALL') {
      const bIds = Array.isArray(c.branchIds) ? c.branchIds.map(String) : [];
      const matchB = String(c.branchId || '') === String(coachesBranchFilter) || bIds.includes(String(coachesBranchFilter));
      if (!matchB) return false;
    }
    if (!q) return true;
    return [c.name, c.email, c.phone, c.fideTitle, c.fideId, c.branchName, c.post, c.specialization]
      .some(v => String(v || '').toLowerCase().includes(q));
  });

  const filteredRequests = allRequests.filter(r => {
    if (reqStatusFilter !== 'ALL' && r.status !== reqStatusFilter) return false;
    if (reqRoleFilter !== 'ALL' && String(r.targetType || '').toLowerCase() !== reqRoleFilter) return false;
    return true;
  });

  container.innerHTML = `
    <div class="ds-page" style="display:flex;flex-direction:column;gap:16px;">
      <style>
        ${COACH_SECTION_STYLES}
        .ncu-ch-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .ncu-ch-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 14px;
        }
        .ncu-ch-req-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        .ncu-ch-req-table th {
          text-align: left;
          padding: 9px 10px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--ds-text-muted);
          border-bottom: 1px solid var(--ds-border);
          white-space: nowrap;
        }
        .ncu-ch-req-table td {
          padding: 10px;
          border-bottom: 1px solid var(--ds-border);
          color: var(--ds-text);
          vertical-align: middle;
        }
        @media (max-width: 900px) {
          .ncu-ch-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        }
        @media (max-width: 640px) {
          .ncu-ch-cards-grid { grid-template-columns: 1fr; }
        }
      </style>

      ${renderPageHeader({
        title: 'Coaches & Profile Change Requests',
        description: 'Super Admin control center for all Academy Coaches, their profiles, editing details, and approving Student & Coach name/profile change requests.',
        breadcrumbs: ['Main', 'Coaches & Requests'],
        actionsHtml: `
          ${canManageCoaches ? `
            <button type="button" id="ch-add-coach-btn" class="ds-btn ds-btn-primary ds-btn-sm">
              ${Icon('user-plus', { size: 15 })}<span>+ Add New Coach</span>
            </button>
          ` : ''}
          ${isSuperAdmin ? `
            <button type="button" id="ch-open-salary-calc-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('wallet', { size: 15 })}<span>Salary Calculator</span>
            </button>
          ` : ''}
          <button type="button" id="ch-open-branches-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('building', { size: 15 })}<span>Branches &amp; Attendance</span>
          </button>
        `
      })}

      <!-- KPI Strip -->
      <div class="ncu-ch-kpi-grid">
        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption">Total Coaches</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:var(--ds-text);margin-top:2px;">${coaches.length}</div>
          <div class="ds-caption" style="margin-top:2px;">Across ${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}</div>
        </div>
        <div class="ds-card" style="padding:14px 16px;${pendingReqs.length > 0 ? 'border:1.5px solid rgba(245,158,11,0.55);' : ''}">
          <div class="ds-caption">Pending Name / Profile Requests</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:${pendingReqs.length > 0 ? '#d97706' : 'var(--ds-text)'};margin-top:2px;">${pendingReqs.length}</div>
          <div class="ds-caption" style="margin-top:2px;">${pendingReqs.length > 0 ? 'Awaiting Super Admin review' : 'All caught up'}</div>
        </div>
        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption">Approved Profile Changes</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:#10b981;margin-top:2px;">${approvedReqs.length}</div>
          <div class="ds-caption" style="margin-top:2px;">${allRequests.length} total requests</div>
        </div>
        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption">Logged Coaching Sessions</div>
          <div class="ds-num" style="font-size:24px;font-weight:900;color:var(--ds-accent);margin-top:2px;">${coachLogs.filter(l => l.status === 'Present').length}</div>
          <div class="ds-caption" style="margin-top:2px;">Verified attendance records</div>
        </div>
      </div>

      <!-- 1. Pending Name & Profile Change Requests Banner (1-click Approve / Reject) -->
      ${renderAdminNameRequestsBannerHtml(allRequests, 'ALL')}

      <!-- 1B. Coach Performance & Ranking Analyzer Leaderboard -->
      <section class="ds-card" style="padding:18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:700;color:var(--ds-text);">Coach Performance &amp; Ranking Analyzer</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Live ranking scored from Coaching Class Attendance Days + Tournaments/Arbiting/Awards Experience + Super Admin 1–5 Star Rating.</p>
          </div>
          <span class="ds-badge primary" style="font-size:12px;">${rankedCoaches.length} Ranked Coaches</span>
        </div>

        ${rankedCoaches.length === 0 ? `
          <div style="padding:18px;text-align:center;border-radius:12px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">No active coaches to rank yet.</div>
        ` : `
          <div style="overflow-x:auto;">
            <table class="ncu-ch-req-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Coach</th>
                  <th>Classes Presented</th>
                  <th>Tournaments / Arbited / Awards</th>
                  <th>${isSuperAdmin ? 'Admin Rating (Click ★)' : 'Admin Stars'}</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                ${rankedCoaches.map(item => {
                  const co = item.coach;
                  const st = item.stats;
                  return `
                    <tr class="ncu-ch-rank-row" data-coach-id="${escapeHtml(co.id)}" style="${canManageCoaches ? 'cursor:pointer;' : ''}" title="${canManageCoaches ? 'Click to open editable Coach Profile & Attendance' : ''}">
                      <td>
                        <span style="display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:26px;padding:0 8px;border-radius:9999px;background:${item.rank === 1 ? 'var(--warning)' : 'var(--action-bg)'};color:${item.rank === 1 ? '#111113' : 'var(--action-text)'};font-weight:800;font-size:12px;">#${item.rank}</span>
                      </td>
                      <td>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          <div style="font-weight:700;color:var(--ds-text);">${escapeHtml(co.name)}</div>
                          ${renderChessCreatorBadgeHtml(co, { compact: true })}
                        </div>
                        <div class="ds-caption">${escapeHtml(co.branchName || 'Academy')} · ${escapeHtml(st.tierLabel)}</div>
                      </td>
                      <td class="ds-num">
                        <strong>${st.presentDays} days</strong>
                        <div class="ds-caption">${st.attendanceRatePct}% rate (${st.presentHours}h)</div>
                      </td>
                      <td class="ds-num">
                        <span>${st.tournamentsPlayedCount} played · ${st.tournamentsArbitedCount} arbited · ${st.awardsCount} awards</span>
                        <div class="ds-caption">${st.experienceYears} yrs exp</div>
                      </td>
                      <td>
                        ${renderStarRatingHtml(st.adminRatingStars, { interactive: isSuperAdmin, coachId: co.id, size: 15 })}
                      </td>
                      <td class="ds-num">
                        <strong style="font-size:14px;">${st.totalScore}</strong>
                        <div class="ds-caption">pts</div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>

      <!-- 2. Complete Name & Profile Change Requests History -->
      <section class="ds-card" style="padding:16px 18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">All Name, Bank &amp; Profile Change Requests (${filteredRequests.length})</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Review, approve, or reject name change &amp; coach bank account requests from Coaches and Students.</p>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${['ALL', 'Pending', 'Approved', 'Rejected'].map(st => `
              <button type="button" class="ds-btn ds-btn-sm ${reqStatusFilter === st ? 'ds-btn-primary' : 'ds-btn-secondary'} ch-req-status-btn" data-st="${st}">
                ${st === 'ALL' ? 'All Status' : st}
              </button>
            `).join('')}
            <select id="ch-req-role-select" class="ds-input" style="width:auto;min-width:120px;height:32px;font-size:12px;padding:0 10px;">
              <option value="ALL" ${reqRoleFilter === 'ALL' ? 'selected' : ''}>All Roles</option>
              <option value="coach" ${reqRoleFilter === 'coach' ? 'selected' : ''}>Coaches Only</option>
              <option value="student" ${reqRoleFilter === 'student' ? 'selected' : ''}>Students Only</option>
            </select>
          </div>
        </div>

        ${filteredRequests.length === 0 ? `
          <div style="padding:20px;text-align:center;border-radius:12px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">
            No name or profile change requests match this filter yet.
          </div>
        ` : `
          <div style="overflow-x:auto;">
            <table class="ncu-ch-req-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Current Name</th>
                  <th>Requested Name</th>
                  <th>Branch / Email</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRequests.map(req => {
                  const isPend = req.status === 'Pending';
                  const isApp = req.status === 'Approved';
                  const badgeCls = isPend ? 'warning' : (isApp ? 'success' : 'danger');
                  const dtStr = req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                  const isBankReq = req.requestKind === 'bank_account';
                  return `
                    <tr>
                      <td>
                        <span class="ds-badge ${req.targetType === 'coach' ? 'warning' : 'primary'}" style="text-transform:capitalize;">${escapeHtml(req.targetType || 'member')}</span>
                        ${isBankReq ? `<div style="margin-top:3px;"><span class="ds-badge info" style="font-size:10px;">Bank Account</span></div>` : ''}
                      </td>
                      <td style="font-weight:700;">${escapeHtml(req.currentName || '—')}</td>
                      <td style="font-weight:800;color:var(--ds-accent);">${escapeHtml(req.requestedName || '—')}${isBankReq && req.accountHolderName ? `<div class="ds-caption" style="font-weight:600;">Holder: ${escapeHtml(req.accountHolderName)}</div>` : ''}${req.reason ? `<div class="ds-caption" style="font-weight:500;">${escapeHtml(req.reason)}</div>` : ''}</td>
                      <td>
                        <div style="font-size:12px;font-weight:600;">${escapeHtml(req.branchName || 'Academy')}</div>
                        <div class="ds-caption">${escapeHtml(req.requesterEmail || '')}</div>
                      </td>
                      <td class="ds-caption ds-num">${dtStr}</td>
                      <td><span class="ds-badge ${badgeCls}">${escapeHtml(req.status || 'Pending')}</span></td>
                      <td>
                        ${isPend ? `
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="ds-btn ds-btn-primary ds-btn-sm ch-req-approve-btn" data-req-id="${escapeHtml(req.id)}" style="background:#16a34a;border-color:#16a34a;">Approve</button>
                            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm ch-req-reject-btn" data-req-id="${escapeHtml(req.id)}" style="color:#dc2626;">Reject</button>
                          </div>
                        ` : `<span class="ds-caption">${escapeHtml(req.reviewedBy || 'Reviewed')}</span>`}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>

      <!-- 3. All Academy Coaches Directory -->
      <section class="ds-card" style="padding:16px 18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Academy Coaches &amp; Faculty (${filteredCoaches.length})</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Click any coach card to view their 360° profile, or click Edit to modify name, photo, FIDE title, branch &amp; salary right here.</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="position:relative;min-width:210px;">
              <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--ds-text-muted);display:flex;pointer-events:none;">${Icon('search', { size: 14 })}</span>
              <input type="text" id="ch-coach-search" class="ds-input" value="${escapeHtml(coachesSearchQuery)}" placeholder="Search coach, FIDE, email..." style="padding-left:34px !important;height:34px;font-size:12.5px;" />
            </div>
            <select id="ch-branch-filter" class="ds-input" style="width:auto;min-width:150px;height:34px;font-size:12.5px;">
              <option value="ALL" ${coachesBranchFilter === 'ALL' ? 'selected' : ''}>All Branches (${branches.length})</option>
              ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${coachesBranchFilter === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        ${filteredCoaches.length === 0 ? renderEmptyState({
          icon: 'award',
          title: coaches.length === 0 ? 'No Coaches Added Yet' : 'No Matching Coaches',
          description: coaches.length === 0
            ? 'Add your first FIDE Coach or Instructor to assign branches, attendance, and portal access.'
            : 'Try clearing your search or selecting All Branches.'
        }) : `
          <div class="ncu-ch-cards-grid">
            ${filteredCoaches.map(c => renderCoachLuxuryCardHtml(c, branches, students, coachLogs, { canEditCoaches: canManageCoaches, canRateCoaches: isSuperAdmin, rank: coachRankMap.get(String(c.id))?.rank || null, attendanceSessions: store.attendanceSessions || [] })).join('')}
          </div>
        `}
      </section>
    </div>
  `;

  // Bind pending name-change banner buttons
  bindAdminNameRequestsHandlers(container, store, () => renderCoachesManagementView(container, store, switchTab));

  // Bind table Approve / Reject buttons
  container.querySelectorAll('.ch-req-approve-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.reqId;
      if (!id) return;
      btn.disabled = true;
      try {
        await store.resolveProfileChangeRequest(id, 'Approved');
        showToast('Name change approved & profile updated!', 'success');
        renderCoachesManagementView(container, store, switchTab);
      } catch (err) {
        showToast(err?.message || 'Could not approve request.', 'error');
        btn.disabled = false;
      }
    });
  });
  container.querySelectorAll('.ch-req-reject-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.reqId;
      if (!id) return;
      btn.disabled = true;
      try {
        await store.resolveProfileChangeRequest(id, 'Rejected');
        showToast('Name change request rejected.', 'info');
        renderCoachesManagementView(container, store, switchTab);
      } catch (err) {
        showToast(err?.message || 'Could not reject request.', 'error');
        btn.disabled = false;
      }
    });
  });

  // Filters
  container.querySelectorAll('.ch-req-status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      reqStatusFilter = btn.dataset.st || 'ALL';
      renderCoachesManagementView(container, store, switchTab);
    });
  });
  container.querySelector('#ch-req-role-select')?.addEventListener('change', (e) => {
    reqRoleFilter = e.target.value || 'ALL';
    renderCoachesManagementView(container, store, switchTab);
  });
  container.querySelector('#ch-branch-filter')?.addEventListener('change', (e) => {
    coachesBranchFilter = e.target.value || 'ALL';
    renderCoachesManagementView(container, store, switchTab);
  });
  container.querySelector('#ch-coach-search')?.addEventListener('input', (e) => {
    coachesSearchQuery = e.target.value || '';
    renderCoachesManagementView(container, store, switchTab);
    const inp = container.querySelector('#ch-coach-search');
    if (inp) {
      inp.focus();
      const len = inp.value.length;
      try { inp.setSelectionRange(len, len); } catch (_) {}
    }
  });

  // Add New Coach opens full Super Admin modal right here
  container.querySelector('#ch-add-coach-btn')?.addEventListener('click', () => {
    openCoachFullEditModal(null, store, () => renderCoachesManagementView(container, store, switchTab));
  });
  container.querySelector('#ch-open-branches-btn')?.addEventListener('click', () => {
    if (typeof switchTab === 'function') switchTab('branches_coaches');
  });
  container.querySelector('#ch-open-salary-calc-btn')?.addEventListener('click', () => {
    if (typeof switchTab === 'function') switchTab('salary_calculator');
  });

  // Super Admin interactive 1–5 Star Rating handler
  container.querySelectorAll('.ncu-star-rate-btn[data-coach-star]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!isSuperAdmin) return showToast('Only Super Admin can change Coach star ratings.', 'error');
      const cid = btn.dataset.coachId;
      const stars = normalizeCoachStars(btn.dataset.coachStar, 1);
      const updated = store.setCoachAdminRating?.(cid, stars);
      if (updated) {
        showToast(`Rated ${updated.name} ${stars.toFixed(1)}/5 stars!`, 'success');
        renderCoachesManagementView(container, store, switchTab);
      }
    });
  });

  // Clicking a Coach ranking row or luxury card directs Admin straight into the editable 360° Coach Profile
  const openEditableOrPublicCoach = (cid) => {
    if (!cid) return;
    if (canManageCoaches && typeof switchTab === 'function') {
      switchTab('branches_coaches', { subTab: 'coaches', coachId: cid });
    } else {
      openCoachPublicProfileModal(cid, store);
    }
  };

  container.querySelectorAll('.ncu-ch-rank-row[data-coach-id]').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      openEditableOrPublicCoach(row.dataset.coachId);
    });
  });

  container.querySelectorAll('.ncu-coa-lux-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      const cid = card.dataset.id || card.dataset.coachId;
      openEditableOrPublicCoach(cid);
    });
  });
  // Clicking WhatsApp icon on a Coach card opens WhatsApp
  container.querySelectorAll('.coa-wa-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rawPhone = String(btn.dataset.phone || '').replace(/\D/g, '');
      if (!rawPhone) return showToast('No WhatsApp / phone number saved for this coach yet.', 'info');
      const intl = rawPhone.startsWith('0') ? `94${rawPhone.slice(1)}` : rawPhone;
      window.open(`https://wa.me/${intl}`, '_blank', 'noopener');
    });
  });
  // Clicking Edit icon on a Coach card opens the full Super Admin Edit Modal right here
  container.querySelectorAll('.bc-edit-coach-btn, .coa-edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cid = btn.dataset.id;
      const co = coaches.find(x => String(x.id) === String(cid));
      if (co) {
        openCoachFullEditModal(co, store, () => renderCoachesManagementView(container, store, switchTab));
      }
    });
  });
  // Clicking Delete icon on a Coach card permanently deletes via store.deleteCoach
  container.querySelectorAll('.bc-del-coach-btn, .coa-del-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cid = btn.dataset.id;
      const co = coaches.find(x => String(x.id) === String(cid));
      if (!co) return;
      if (!confirm(`Delete coach "${co.name}" permanently?`)) return;
      const ok = store.deleteCoach?.(co.id);
      if (ok) {
        showToast(`Deleted coach "${co.name}".`, 'info');
        renderCoachesManagementView(container, store, switchTab);
      }
    });
  });
}
