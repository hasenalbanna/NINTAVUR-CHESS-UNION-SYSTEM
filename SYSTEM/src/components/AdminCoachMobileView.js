// ==========================================================================
// NINTAVUR CHESS UNION — SUPER ADMIN PERSONAL COACH & MOBILE QUICK-MARK HUB
// Keeps Super Admin full system access across ALL branches (including newly
// created ones) while giving mobile access to own Coach Profile, safe single-
// profile Access Gmail editing, self Coach attendance, & student attendance.
// ==========================================================================
import { escapeHtml, formatCurrency, formatSimpleDate as formatPureDate, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader } from '../utils/uiSystem.js';
import { analyzeAndRankCoaches, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import { renderInternationalFlagsBadgeHtml, renderChessCreatorBadgeHtml } from '../utils/internationalFlags.js';
import { computeCoachWalletLedger, getCoachDailyRateForBranch } from '../utils/coachPayrollEngine.js';
import { openCoachPublicProfileModal, openCoachPortfolioEditorModal } from './CoachPublicProfileModal.js';
import { openCoachAttendanceRequestWhatsApp, COACH_ATTENDANCE_REQUEST_WA_DISPLAY, COACH_ATTENDANCE_SUPER_ADMIN_EMAIL } from './CoachProfileSection.js';

let selectedCoachAttBranchId = '';
let selectedStuAttBranchId = '';
let selectedAttDate = new Date().toISOString().slice(0, 10);
let selectedTimeFrom = '16:00';
let selectedTimeTo = '18:00';
let selectedTeaches = '';
let stuSearchText = '';

function resolveAdminLinkedCoach(store) {
  const coaches = (Array.isArray(store?.coaches) ? store.coaches : []).filter(c => c && c.name);
  if (coaches.length === 0) return { coach: null, coaches };

  let pinnedId = '';
  try { pinnedId = localStorage.getItem('ncu_admin_pinned_coach_id') || ''; } catch (_) {}
  if (pinnedId) {
    const pinned = coaches.find(c => String(c.id) === String(pinnedId));
    if (pinned) return { coach: pinned, coaches };
  }

  const email = String(store?.currentUser?.email || '').toLowerCase().trim();
  const byEmail = coaches.find(c =>
    String(c.email || '').toLowerCase().trim() === email ||
    (Array.isArray(c.accessEmails) && c.accessEmails.some(ae => String(ae || '').toLowerCase().trim() === email))
  );
  if (byEmail) return { coach: byEmail, coaches };

  const byBanna = coaches.find(c => /banna/i.test(String(c.name || '')));
  if (byBanna) return { coach: byBanna, coaches };

  return { coach: coaches[0], coaches };
}

export function renderAdminCoachMobileView(container, store) {
  if (!container || !store) return;

  const isSuper = Boolean(!store.isBranchAdmin?.() && (store.isSuperAdmin?.() || store.currentUser?.role === 'admin'));
  const canMarkCoachAttendance = Boolean(store.canMarkCoachAttendance?.());
  if (!isSuper) {
    container.innerHTML = `<div class="ds-page">${renderEmptyState({ icon: 'lock', title: 'Super Admin Only', description: 'This view is reserved for the Super Admin account.' })}</div>`;
    return;
  }

  const branches = Array.isArray(store.branches) ? store.branches : [];
  const students = Array.isArray(store.customers) ? store.customers : [];
  const schedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const coachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const coachPays = Array.isArray(store.coachPayments) ? store.coachPayments : [];
  const attSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const currency = store.settings?.currency || 'LKR';

  const { coach, coaches } = resolveAdminLinkedCoach(store);
  if (!selectedCoachAttBranchId || !branches.some(b => String(b.id) === String(selectedCoachAttBranchId))) {
    selectedCoachAttBranchId = coach?.branchId || branches[0]?.id || '';
  }
  if (!selectedStuAttBranchId || !branches.some(b => String(b.id) === String(selectedStuAttBranchId))) {
    selectedStuAttBranchId = selectedCoachAttBranchId || branches[0]?.id || '';
  }

  const { byId: rankMap } = analyzeAndRankCoaches(coaches, coachLogs, attSessions);
  const rankEntry = coach ? rankMap.get(String(coach.id)) : null;
  const stats = rankEntry?.stats || null;
  const wallet = coach ? computeCoachWalletLedger(coach, branches, coachLogs, coachPays, {}, null, { deletedIds: store.settings?.deletedIds || null, classSchedules: Array.isArray(store.classSchedules) ? store.classSchedules : null }) : null;

  const activeCoachBr = branches.find(b => String(b.id) === String(selectedCoachAttBranchId)) || branches[0] || null;
  const activeStuBr = branches.find(b => String(b.id) === String(selectedStuAttBranchId)) || branches[0] || null;
  const branchRateToday = coach && activeCoachBr ? getCoachDailyRateForBranch(activeCoachBr, coach) : 0;

  const myRecentLogs = coach
    ? coachLogs.filter(l => l && String(l.coachId) === String(coach.id)).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 8)
    : [];

  const branchStudents = activeStuBr
    ? students.filter(s => s && !s.archived && s.status !== 'Left' && (String(s.branchId || '') === String(activeStuBr.id) || String(s.branchName || '').toLowerCase().trim() === String(activeStuBr.name || '').toLowerCase().trim()))
    : [];
  const filteredBranchStudents = branchStudents.filter(s => {
    const q = stuSearchText.trim().toLowerCase();
    if (!q) return true;
    return `${s.name || ''} ${s.studentNo || ''}`.toLowerCase().includes(q);
  });

  const existingStuSession = activeStuBr
    ? attSessions.find(s => s && String(s.date) === selectedAttDate && String(s.branchId) === String(activeStuBr.id) && !s.isSpecialClass)
    : null;
  const stuRecordsMap = existingStuSession?.records || {};

  container.innerHTML = `
    <div class="ds-page" style="max-width:980px;margin:0 auto;display:flex;flex-direction:column;gap:16px;padding-bottom:96px;">
      ${renderPageHeader({
        title: 'My Profile & Quick Attendance',
        description: 'Super Admin mobile & desktop workspace — all-branch control stays active while managing your personal Coach Profile, extra login Gmail, self-attendance, and student attendance.',
        breadcrumbs: ['Super Admin', 'My Coach & Quick Mark'],
        actionsHtml: `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="acm-coach-select" class="ds-select" style="width:auto;min-width:190px;height:38px;font-size:13px;" title="Select your Coach profile">
              ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${coach && String(c.id) === String(coach.id) ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.post || 'Coach')})</option>`).join('')}
            </select>
          </div>
        `
      })}

      ${!coach ? renderEmptyState({
        icon: 'user',
        title: 'No Coach Profiles Found',
        description: 'Add your Coach profile in Coaches first so you can link it here.'
      }) : `
        <!-- 1. Personal Profile & Safe Access Email Card -->
        <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:14px;min-width:0;flex:1;">
              ${(coach.photoUrl || coach.photo)
                ? `<img src="${escapeHtml(coach.photoUrl || coach.photo)}" alt="${escapeHtml(coach.name)}" style="width:68px;height:68px;border-radius:18px;object-fit:cover;border:2px solid var(--border);flex-shrink:0;" />`
                : `<div style="width:68px;height:68px;border-radius:18px;background:var(--action-bg);color:var(--action-text);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:22px;flex-shrink:0;">${escapeHtml(coach.name.slice(0, 2).toUpperCase())}</div>`
              }
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <h2 style="margin:0;font-size:20px;font-weight:700;color:var(--text-primary);">${escapeHtml(coach.name)}</h2>
                  ${rankEntry?.rank ? `<span class="ds-badge primary">Rank #${rankEntry.rank}</span>` : ''}
                  <span class="ds-badge success">All Branches (${branches.length})</span>
                </div>
                <div style="margin-top:4px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  ${renderStarRatingHtml(stats?.adminRatingStars || 1, { size: 13 })}
                  ${renderChessCreatorBadgeHtml(coach, { compact: true })}
                  ${renderInternationalFlagsBadgeHtml(coach.internationalCountries, { compact: true, maxVisible: 5 })}
                  <span class="ds-caption ds-num">${stats?.presentDays || 0} classes · Wallet Earned: <b>${escapeHtml(formatCurrency(wallet?.earnedAllTimeLkr || 0, currency))}</b></span>
                </div>
                <div class="ds-caption" style="margin-top:4px;">
                  Primary Email: <b>${escapeHtml(coach.email || 'Not set')}</b>
                  ${Array.isArray(coach.accessEmails) && coach.accessEmails.length > 0 ? ` · Extra Access Gmail: <b>${escapeHtml(coach.accessEmails.join(', '))}</b>` : ''}
                </div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" id="acm-open-public-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('eye', { size: 14 })}<span>View FIDE Profile</span></button>
              <button type="button" id="acm-edit-portfolio-btn" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('edit', { size: 14 })}<span>Edit Photo, Portfolio &amp; Gmail</span></button>
            </div>
          </div>

          <!-- Safe Single-Profile Email Accessor Quick Form -->
          <form id="acm-email-form" style="padding:12px 14px;border-radius:14px;background:var(--surface-raised);border:1px solid var(--border);display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:end;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Profile Primary Gmail</label>
              <input id="acm-primary-email" type="email" class="ds-input" value="${escapeHtml(coach.email || '')}" placeholder="profile@gmail.com" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Add Another Gmail Accessor (Safe · Only This Profile)</label>
              <input id="acm-extra-emails" type="text" class="ds-input" value="${escapeHtml(Array.isArray(coach.accessEmails) ? coach.accessEmails.join(', ') : '')}" placeholder="second.email@gmail.com" />
            </div>
            <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm" style="height:40px;">${Icon('check', { size: 14 })}<span>Save My Profile Emails</span></button>
          </form>
        </section>

        <!-- 2. Mobile 1-Tap Self Coach Attendance (Works Across ALL Branches) -->
        <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:700;color:var(--text-primary);">Mark My Coach Attendance</h3>
              <p class="ds-caption" style="margin:2px 0 0;">Instant attendance across all ${branches.length} branches (auto-calculates Rs. ${branchRateToday.toLocaleString()}/day for selected branch).</p>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch</label>
              <select id="acm-att-branch" class="ds-select">
                ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(b.id) === String(selectedCoachAttBranchId) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Date</label>
              <input id="acm-att-date" type="date" class="ds-input ds-num" value="${escapeHtml(selectedAttDate)}" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">From Time</label>
              <input id="acm-att-from" type="time" class="ds-input ds-num" value="${escapeHtml(selectedTimeFrom)}" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">To Time</label>
              <input id="acm-att-to" type="time" class="ds-input ds-num" value="${escapeHtml(selectedTimeTo)}" />
            </div>
          </div>

          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Class Topic / Notes</label>
            <input id="acm-att-teaches" type="text" class="ds-input" value="${escapeHtml(selectedTeaches || coach.specialization || 'Chess Coaching & Tactics')}" placeholder="e.g., Endgame Theory & Rapid Practice" />
          </div>

          ${canMarkCoachAttendance ? `
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
              <button type="button" id="acm-mark-present-btn" class="ds-btn ds-btn-primary" style="min-height:46px;background:var(--success,#137a48);color:#ffffff;">
                ${Icon('check-circle', { size: 15 })}<span>Present</span>
              </button>
              <button type="button" id="acm-mark-half-btn" class="ds-btn ds-btn-secondary" style="min-height:46px;background:rgba(245,158,11,0.16);border-color:#f59e0b;color:#d97706;font-weight:700;" title="Half Day divides daily rate by 2">
                ${Icon('clock', { size: 15 })}<span>Half Day (÷2)</span>
              </button>
              <button type="button" id="acm-mark-unpaid-btn" class="ds-btn ds-btn-secondary" style="min-height:46px;background:rgba(109,40,217,0.12);border-color:#7c3aed;color:#6d28d9;font-weight:700;" title="Present without salary (Rs. 0)">
                ${Icon('check', { size: 15 })}<span>Unpaid (Rs. 0)</span>
              </button>
              <button type="button" id="acm-mark-absent-btn" class="ds-btn ds-btn-secondary" style="min-height:46px;color:var(--danger,#c02b22);">
                ${Icon('x', { size: 15 })}<span>Absent</span>
              </button>
            </div>
          ` : `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px;border-radius:12px;background:rgba(37,211,102,0.08);border:1px solid rgba(37,211,102,0.32);">
              <div class="ds-caption">Only Super Admin (<b>${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}</b>) can mark coach attendance.</div>
              <button type="button" id="acm-req-att-wa-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="background:#25D366;border-color:#1ebe5d;color:#ffffff;font-weight:700;">
                ${Icon('message-circle', { size: 14 })}<span>Request Attendance (${COACH_ATTENDANCE_REQUEST_WA_DISPLAY})</span>
              </button>
            </div>
          `}

          ${myRecentLogs.length > 0 ? `
            <div style="display:flex;gap:8px;overflow-x:auto;padding-top:4px;">
              ${myRecentLogs.map(l => `
                <div style="min-width:165px;padding:9px 11px;border-radius:12px;background:var(--surface-raised);border:1px solid var(--border);flex-shrink:0;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong class="ds-num" style="font-size:12px;">${escapeHtml(formatPureDate(l.date))}</strong>
                    <span class="ds-badge ${l.status === 'Present' ? 'success' : l.status === 'Half Day' ? 'warning' : l.status === 'Present (Unpaid)' ? 'neutral' : 'danger'}" style="font-size:10px;${l.status === 'Present (Unpaid)' ? 'background:rgba(109,40,217,0.14);color:#6d28d9;border:1px solid rgba(109,40,217,0.35);' : ''}">${escapeHtml(l.status === 'Present (Unpaid)' ? 'Unpaid' : l.status)}</span>
                  </div>
                  <div class="ds-caption" style="margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(l.branchName || 'Branch')}</div>
                  ${l.earnedAmountLkr > 0 ? `<div class="ds-num" style="font-size:11px;font-weight:700;color:var(--success);margin-top:2px;">+Rs. ${Number(l.earnedAmountLkr).toLocaleString()}</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
        </section>

        <!-- 3. Mobile 1-Tap Branch Student Attendance -->
        <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:700;color:var(--text-primary);">Quick Student Attendance (${escapeHtml(activeStuBr?.name || 'Branch')})</h3>
              <p class="ds-caption" style="margin:2px 0 0;">Tap Present or Absent directly on mobile for ${escapeHtml(formatPureDate(selectedAttDate))}.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <select id="acm-stu-branch" class="ds-select" style="width:auto;min-width:170px;height:36px;font-size:12.5px;">
                ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(b.id) === String(selectedStuAttBranchId) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
              </select>
              <input id="acm-stu-search" type="text" class="ds-input" value="${escapeHtml(stuSearchText)}" placeholder="Filter student..." style="width:150px;height:36px;font-size:12.5px;" />
            </div>
          </div>

          ${filteredBranchStudents.length === 0 ? `
            <div class="ds-caption" style="padding:16px;text-align:center;background:var(--surface-raised);border-radius:12px;">No active students found in this branch.</div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${filteredBranchStudents.slice(0, 40).map(st => {
                const curSt = stuRecordsMap[st.id] || '';
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:14px;background:var(--surface-raised);border:1px solid var(--border);flex-wrap:wrap;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-weight:700;font-size:13.5px;color:var(--text-primary);">${escapeHtml(st.name)}</div>
                      <div class="ds-caption ds-num">${escapeHtml(st.studentNo || '')} · NCU ${Number(st.rating) || 1200}</div>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="ds-btn ds-btn-sm acm-stu-mark-btn ${curSt === 'Present' ? 'ds-btn-primary' : 'ds-btn-secondary'}" data-sid="${escapeHtml(st.id)}" data-val="Present" style="${curSt === 'Present' ? 'background:#16a34a;border-color:#16a34a;color:#fff;' : ''}">Present</button>
                      <button type="button" class="ds-btn ds-btn-sm acm-stu-mark-btn ${curSt === 'Absent' ? 'ds-btn-primary' : 'ds-btn-secondary'}" data-sid="${escapeHtml(st.id)}" data-val="Absent" style="${curSt === 'Absent' ? 'background:#dc2626;border-color:#dc2626;color:#fff;' : ''}">Absent</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>
      `}
    </div>
  `;

  container.querySelector('#acm-coach-select')?.addEventListener('change', (e) => {
    try { localStorage.setItem('ncu_admin_pinned_coach_id', e.target.value || ''); } catch (_) {}
    renderAdminCoachMobileView(container, store);
  });
  container.querySelector('#acm-open-public-btn')?.addEventListener('click', () => {
    if (coach) openCoachPublicProfileModal(coach.id, store);
  });
  container.querySelector('#acm-edit-portfolio-btn')?.addEventListener('click', () => {
    if (coach) openCoachPortfolioEditorModal(coach, store, () => renderAdminCoachMobileView(container, store));
  });

  container.querySelector('#acm-email-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!coach) return;
    const primaryEm = String(container.querySelector('#acm-primary-email')?.value || '').trim().toLowerCase();
    const extraList = String(container.querySelector('#acm-extra-emails')?.value || '')
      .split(/[,\s;]+/)
      .map(s => s.trim().toLowerCase())
      .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    store.saveCoach?.({
      ...coach,
      email: primaryEm,
      accessEmails: extraList
    });
    showToast(`Saved login email settings exclusively for ${coach.name}!`, 'success');
    renderAdminCoachMobileView(container, store);
  });

  container.querySelector('#acm-att-branch')?.addEventListener('change', (e) => {
    selectedCoachAttBranchId = e.target.value || '';
    renderAdminCoachMobileView(container, store);
  });
  container.querySelector('#acm-att-date')?.addEventListener('change', (e) => {
    selectedAttDate = e.target.value || new Date().toISOString().slice(0, 10);
    renderAdminCoachMobileView(container, store);
  });
  container.querySelector('#acm-stu-branch')?.addEventListener('change', (e) => {
    selectedStuAttBranchId = e.target.value || '';
    renderAdminCoachMobileView(container, store);
  });
  container.querySelector('#acm-stu-search')?.addEventListener('input', (e) => {
    stuSearchText = e.target.value || '';
    renderAdminCoachMobileView(container, store);
    const inp = container.querySelector('#acm-stu-search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(stuSearchText.length, stuSearchText.length); } catch (_) {} }
  });

  const markSelfCoach = async (status) => {
    if (!canMarkCoachAttendance) {
      showToast(`Only Super Admin (${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}) can mark coach attendance.`, 'warning');
      return;
    }
    if (!coach || !activeCoachBr) return;
    selectedAttDate = container.querySelector('#acm-att-date')?.value || selectedAttDate;
    selectedTimeFrom = container.querySelector('#acm-att-from')?.value || selectedTimeFrom;
    selectedTimeTo = container.querySelector('#acm-att-to')?.value || selectedTimeTo;
    selectedTeaches = container.querySelector('#acm-att-teaches')?.value?.trim() || coach.specialization || 'Chess Coaching';
    const rec = store.saveCoachAttendance?.({
      coachId: coach.id,
      coachName: coach.name,
      post: coach.post,
      branchId: activeCoachBr.id,
      branchName: activeCoachBr.name,
      date: selectedAttDate,
      timeFrom: selectedTimeFrom,
      timeTo: selectedTimeTo,
      teaches: selectedTeaches,
      status
    });
    if (rec) {
      try { if (rec._cloudSyncPromise) await rec._cloudSyncPromise; } catch (_) {}
      const earnMsg = rec.earnedAmountLkr > 0 ? ` (+Rs. ${Number(rec.earnedAmountLkr).toLocaleString()})` : '';
      showToast(`Marked ${coach.name} ${status} at ${activeCoachBr.name}${earnMsg}!`, status === 'Present' ? 'success' : 'info');
      renderAdminCoachMobileView(container, store);
    }
  };
  container.querySelector('#acm-mark-present-btn')?.addEventListener('click', () => markSelfCoach('Present'));
  container.querySelector('#acm-mark-half-btn')?.addEventListener('click', () => markSelfCoach('Half Day'));
  container.querySelector('#acm-mark-unpaid-btn')?.addEventListener('click', () => markSelfCoach('Present (Unpaid)'));
  container.querySelector('#acm-mark-absent-btn')?.addEventListener('click', () => markSelfCoach('Absent'));
  container.querySelector('#acm-req-att-wa-btn')?.addEventListener('click', () => {
    if (!coach) return;
    openCoachAttendanceRequestWhatsApp(coach, {
      activeBranch: activeCoachBr,
      date: container.querySelector('#acm-att-date')?.value || selectedAttDate,
      timeFrom: container.querySelector('#acm-att-from')?.value || selectedTimeFrom,
      timeTo: container.querySelector('#acm-att-to')?.value || selectedTimeTo,
      teaches: container.querySelector('#acm-att-teaches')?.value?.trim() || selectedTeaches || coach.specialization || '',
      requestedBy: store.currentUser?.name || store.currentUser?.email || coach.name
    });
  });

  container.querySelectorAll('.acm-stu-mark-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!activeStuBr) return;
      const sid = btn.dataset.sid;
      const val = btn.dataset.val;
      store.saveAttendanceSession?.({
        date: selectedAttDate,
        branchId: activeStuBr.id,
        branchName: activeStuBr.name,
        coachName: coach?.name || store.currentUser?.name || 'Super Admin',
        records: { [sid]: val }
      });
      showToast(`Marked student ${val} (${formatPureDate(selectedAttDate)})`, val === 'Present' ? 'success' : 'info');
      renderAdminCoachMobileView(container, store);
    });
  });
}
