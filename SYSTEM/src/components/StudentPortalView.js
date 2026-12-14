// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED STUDENT PORTAL & ANALYTICS
// 3-Column Bento Info • Paired Analytics vs Branch Avg • 5-Tile KPI Strip •
// Interactive GitHub Heatmap • Pill Tabs • Edit Profile, Photo & Name Request
// ==========================================================================
import { escapeHtml, formatCurrency, showToast } from '../utils/helpers.js';
import { getBeltBadgeFromRating } from '../utils/chessAcademyEngine.js';
import { Icon, renderBadge, renderEmptyState } from '../utils/uiSystem.js';
import {
  getStudentFeeMonthEntries,
  getStudentMonthlyAttendanceData,
  formatYmLabel
} from '../utils/academyMetrics.js';
import { openPortalEditProfileModal, openNameChangeRequestModal, compressProfilePhotoFile } from '../utils/profileSelfService.js';
import {
  PORTAL_ANALYTICS_STYLES,
  formatPureDate,
  renderFiveMetricTilesHtml,
  renderComparisonChartCardHtml,
  renderRecentActivityCardHtml,
  renderAttendanceHeatmapCardHtml,
  bindHeatmapReadout,
  renderProgressiveSkeletonSlot,
  runProgressiveStages
} from '../utils/portalAnalytics.js';

let activeStudentPortalTab = 'attendance'; // 'attendance' | 'fees' | 'schedule'

function getStudentInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function renderStudentPortalView(container, store, opts = {}) {
  const immediate = Boolean(opts?.immediate);
  const user = store.currentUser || {};
  const preview = store.viewAsPreview?.mode === 'student' ? store.viewAsPreview : null;
  const student = store.getMyStudentProfile ? store.getMyStudentProfile() : null;
  const currency = store.settings?.currency || 'LKR';

  const todayIso = new Date().toISOString().split('T')[0];
  const allStudents = Array.isArray(store.customers) ? store.customers : [];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];

  const studentBranch = student
    ? branches.find(b => b.id === student.branchId || b.name === student.branchName)
    : null;
  const branchCoachList = student
    ? coaches.filter(c =>
        (studentBranch?.headCoachId && c.id === studentBranch.headCoachId) ||
        (studentBranch?.id && c.branchId === studentBranch.id) ||
        (student.branchId && c.branchId === student.branchId) ||
        (student.branchName && c.branchName && c.branchName.trim().toLowerCase() === String(student.branchName).trim().toLowerCase())
      )
    : [];
  const primaryCoach = branchCoachList[0] || coaches.find(c => c.id === student?.coachId) || null;
  const resolvedCoachesText = branchCoachList.length > 0
    ? branchCoachList.map(c => (c.fideTitle && c.fideTitle !== 'None / Executive Official' ? `${c.fideTitle.split(' ')[0]} ${c.name}` : c.name)).join(', ')
    : (student?.coachName && student.coachName !== 'FM Kavindu Perera' ? student.coachName : '');

  const mySchedules = student
    ? allSchedules
        .filter(cs => {
          const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
          if (isSpec) {
            return Array.isArray(cs.studentIds) && cs.studentIds.some(id => String(id) === String(student.id));
          }
          if (Array.isArray(cs.studentIds) && cs.studentIds.length > 0) {
            return cs.studentIds.some(id => String(id) === String(student.id));
          }
          return (
            (student.branchId && String(cs.branchId || '') === String(student.branchId)) ||
            (student.branchName && String(cs.branchName || '').toLowerCase().trim() === String(student.branchName).toLowerCase().trim())
          );
        })
        .sort((a, b) => `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`))
    : [];

  const upcomingSchedules = mySchedules.filter(cs => !cs.date || cs.date >= todayIso);
  const pastSchedules = mySchedules.filter(cs => cs.date && cs.date < todayIso).reverse().slice(0, 6);

  const myOrders = student
    ? (store.orders || []).filter(o =>
        String(o.customerId || '') === String(student.id) ||
        String(o.studentId || '') === String(student.id) ||
        (student.email && String(o.customerEmail || '').toLowerCase().trim() === String(student.email).toLowerCase().trim())
      )
    : [];

  const attMetrics = getStudentMonthlyAttendanceData(student, allAttSessions, allSchedules, new Date(), branches);
  const attendanceEvents = attMetrics.events || [];
  const monthlyBreakdown = [...(attMetrics.monthlyBreakdown || [])].reverse();
  const realTotalAtt = attMetrics.total;
  const realPresentAtt = attMetrics.present;
  const realAbsentAtt = attMetrics.absent;
  const realAttPct = attMetrics.pct;

  const feeSummary = student ? getStudentFeeMonthEntries(student) : { entries: [], paidCount: 0, freeCount: 0, frozenCount: 0, dueCount: 0, coveragePct: 100, enrolledYM: '' };
  const belt = getBeltBadgeFromRating(student?.rating || 1200);
  const curFeeStatus = String(student?.feeStatus || 'Paid');
  const isPaid = curFeeStatus.toLowerCase() === 'paid' || curFeeStatus.toLowerCase() === 'free';
  const isFrozenStatus = curFeeStatus.toLowerCase() === 'frozen';

  // Recent Activity Feed
  const recentActivityItems = [
    ...attendanceEvents.slice(0, 5).map(ev => ({
      date: ev.date,
      title: `${ev.topic || 'Chess Training'}${ev.isSpecialClass ? ' (Special)' : ''}`,
      sub: `${ev.branchName || student?.branchName || 'Academy'}${ev.present ? ` · ${ev.hours}h logged` : ''}`,
      status: ev.status || (ev.present ? 'Present' : 'Absent')
    })),
    ...myOrders.slice(0, 2).map(ord => ({
      date: String(ord.date || '').slice(0, 10),
      title: `Receipt ${ord.invoiceNumber || ord.invoiceNo || ord.id || ''}`,
      sub: `${formatCurrency(ord.grandTotal || ord.total || ord.amount || 0, currency)} · ${ord.paymentMethod || 'Paid'}`,
      status: 'Paid'
    }))
  ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const upcomingdated = upcomingSchedules.filter(cs => cs.date);
  const nextUpcomingClass = upcomingdated[0] || upcomingSchedules[0] || null;

  const supportPhone = String(store.settings?.companyPhone || store.settings?.phone || primaryCoach?.phone || '').replace(/\D/g, '');
  const myNameRequests = student
    ? (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
        .filter(r => r && r.targetType === 'student' && String(r.targetId) === String(student.id))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    : [];
  const latestPendingReq = myNameRequests.find(r => r.status === 'Pending') || null;

  container.innerHTML = `
    <style>
      ${PORTAL_ANALYTICS_STYLES}
      .ncu-sp-root { padding: 14px 18px 48px; max-width: 1320px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
      .ncu-sp-hero {
        background: linear-gradient(135deg, #07131f 0%, #0b2434 55%, #071722 100%);
        border: 1.5px solid rgba(52, 211, 153, 0.35);
      }
      .ncu-sp-ice-chip {
        background: linear-gradient(135deg, rgba(14,116,144,0.28), rgba(56,189,248,0.16));
        border: 1px solid rgba(125,211,252,0.55); color: #0284c7;
      }
      [data-theme="dark"] .ncu-sp-ice-chip { color: #7dd3fc; }
      @media (max-width: 768px) {
        .ncu-sp-root { padding: 8px 8px 72px !important; width: 100% !important; box-sizing: border-box !important; gap: 12px !important; }
      }
    </style>

    <div class="ncu-sp-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,rgba(16,185,129,0.16),rgba(14,165,233,0.14));border:1px solid rgba(16,185,129,0.45);color:var(--ds-text);">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            ${Icon('eye', { size: 16, color: '#10b981' })}
            <span>Admin Preview Mode — Viewing Student Portal as <strong>${escapeHtml(student?.name || preview.name || 'Student')}</strong></span>
          </div>
          <button type="button" id="sp-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('x', { size: 14 })}<span>Exit to Admin View</span>
          </button>
        </div>
      ` : ''}

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <h1 style="margin:0;font-size:22px;font-weight:800;color:var(--ds-text);">${student ? `Welcome, ${escapeHtml(student.name)}` : 'Student Portal'}</h1>
          <p class="ds-caption" style="margin:3px 0 0;">
            ${student
              ? `${escapeHtml(student.studentNo || 'NCU Student')} • ${escapeHtml(student.branchName || 'Nintavur Chess Union')} • Joined ${escapeHtml(formatYmLabel(feeSummary.enrolledYM))} • ${escapeHtml(user.email || student.email || '')}`
              : `Signed in as ${escapeHtml(user.email || 'Student')} • Personal Profile & Class Timetable`}
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${supportPhone ? `
            <a href="https://wa.me/${escapeHtml(supportPhone)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-sm" style="background:#16a34a;color:#fff;border:none;text-decoration:none;">
              ${Icon('message-circle', { size: 14, color: '#fff' })}<span>Contact Support</span>
            </a>
          ` : ''}
          ${student ? `
            <label for="sp-direct-photo-input" id="sp-direct-photo-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
              ${Icon('camera', { size: 14 })}<span>${(student.photoUrl || student.photo) ? 'Change Photo' : 'Add Photo'}</span>
            </label>
            <input id="sp-direct-photo-input" type="file" accept="image/*" style="display:none;" />
            <button type="button" id="sp-edit-profile-btn" class="ds-btn ds-btn-primary ds-btn-sm">
              ${Icon('edit', { size: 14 })}<span>Edit Profile &amp; Photo</span>
            </button>
            <button type="button" id="sp-req-name-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('send', { size: 14 })}<span>Request Name Change</span>
            </button>
          ` : ''}
          ${!preview && user.authProvider === 'company' ? `
            <button id="sp-change-pwd-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('lock', { size: 14 })}<span>Change Password</span>
            </button>
          ` : ''}
        </div>
      </div>

      ${latestPendingReq ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);font-size:13px;color:var(--ds-text);flex-wrap:wrap;">
          <div>
            <strong>Name Change Pending Admin Review:</strong> Requested change from <em>${escapeHtml(latestPendingReq.currentName)}</em> to <strong>"${escapeHtml(latestPendingReq.requestedName)}"</strong>.
          </div>
          <span class="ds-badge warning">Pending Admin Approval</span>
        </div>
      ` : ''}

      ${!student ? `
        <div class="ds-card" style="padding:36px;text-align:center;">
          ${renderEmptyState({
            icon: 'user',
            title: 'Student Profile Not Linked Yet',
            description: `Your email (${escapeHtml(user.email || 'N/A')}) is active for Student Portal access, but no matching student profile has been synced yet. Please contact Nintavur Chess Union administration to link your profile.`
          })}
        </div>
      ` : `
        <!-- Beautiful Hero Banner matching Internship Dashboard Reference -->
        <section class="ncu-portal-hero ncu-sp-hero" aria-label="Student summary banner">
          <div class="ncu-hero-left">
            <button type="button" id="sp-hero-photo-btn" class="ncu-hero-avatar" title="Upload or change profile photo" style="border:2px solid rgba(52,211,153,0.65);background:linear-gradient(135deg,#059669,#0284c7);">
              <div style="width:100%;height:100%;border-radius:16px;overflow:hidden;display:flex;align-items:center;justify-content:center;">
                ${(student.photoUrl || student.photo)
                  ? `<img src="${escapeHtml(student.photoUrl || student.photo)}" alt="${escapeHtml(student.name)}" style="width:100%;height:100%;object-fit:cover;" />`
                  : `<span style="font-size:26px;font-weight:900;color:#fff;">${escapeHtml(getStudentInitials(student.name))}</span>`
                }
              </div>
              <span style="position:absolute;bottom:-4px;right:-4px;width:24px;height:24px;border-radius:999px;background:#10b981;border:2px solid #07131f;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);" title="Add or change photo">${Icon('camera', { size: 12, color: '#fff' })}</span>
            </button>
            <div class="ncu-hero-meta">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#6ee7b7;">Welcome Back · Academy Player</div>
              <h2 class="ncu-hero-name">${escapeHtml(student.name)}</h2>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;font-size:12px;color:#cbd5e1;">
                <span style="padding:2px 9px;border-radius:999px;background:rgba(255,255,255,0.1);font-weight:700;">${escapeHtml(student.studentNo || 'NCU-STU')}</span>
                <span style="padding:2px 9px;border-radius:999px;background:rgba(16,185,129,0.18);color:#6ee7b7;font-weight:700;">ELO ${Number(student.rating) || 1200}</span>
                <span style="padding:2px 9px;border-radius:999px;background:rgba(56,189,248,0.16);color:#7dd3fc;font-weight:700;">${attMetrics.dailyHours}h/day · ${attMetrics.monthHours}h this mo</span>
              </div>
            </div>
          </div>

          <!-- Right Side Coach & Branch Assignment Box -->
          <div class="ncu-hero-right" style="background:rgba(15,23,42,0.68);border:1px solid rgba(52,211,153,0.4);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <span style="font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#6ee7b7;">Assigned Coaches &amp; Fee</span>
              <span style="padding:2px 8px;border-radius:6px;background:${isFrozenStatus ? 'rgba(56,189,248,0.2)' : isPaid ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.22)'};font-size:10.5px;font-weight:800;color:${isFrozenStatus ? '#7dd3fc' : isPaid ? '#6ee7b7' : '#fca5a5'};">${isFrozenStatus ? 'Frozen (Ice)' : escapeHtml(curFeeStatus)}</span>
            </div>
            <div style="font-size:13.5px;font-weight:800;color:#fff;">${escapeHtml(resolvedCoachesText || 'Branch Faculty')}</div>
            <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">${escapeHtml(student.branchName || 'Main Branch')}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,0.1);font-size:11px;color:#94a3b8;">
              <span>Joined <strong style="color:#fff;">${escapeHtml(formatYmLabel(feeSummary.enrolledYM))}</strong></span>
              <span style="color:#6ee7b7;font-weight:700;">${escapeHtml((belt?.title || student.beltLevel || 'Foundation').trim())}</span>
            </div>
          </div>
        </section>

        ${nextUpcomingClass ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,rgba(37,99,235,0.13),rgba(16,185,129,0.11));border:1px solid rgba(59,130,246,0.35);color:var(--ds-text);">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <span class="ds-icon-chip primary" style="width:32px;height:32px;border-radius:9px;flex-shrink:0;">${Icon('bell', { size: 15 })}</span>
              <div style="min-width:0;">
                <div style="font-size:12px;font-weight:800;color:var(--ds-text);display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span>Upcoming Class Reminder</span>
                  <span class="ds-badge ${nextUpcomingClass.date === todayIso ? 'success' : 'primary'}" style="font-size:10px;">${nextUpcomingClass.date === todayIso ? 'TODAY' : (nextUpcomingClass.date ? escapeHtml(formatPureDate(nextUpcomingClass.date)) : 'Recurring')}</span>
                </div>
                <div class="ds-caption" style="margin-top:2px;font-size:11.5px;">
                  <strong>Place:</strong> ${escapeHtml(nextUpcomingClass.branchName || student.branchName || 'Main Branch')}
                  &nbsp;·&nbsp; <strong>Time:</strong> <span class="ds-num">${escapeHtml(nextUpcomingClass.startTime || 'TBA')}${nextUpcomingClass.endTime ? ` – ${escapeHtml(nextUpcomingClass.endTime)}` : ''}</span>
                  &nbsp;·&nbsp; <strong>Batch:</strong> ${escapeHtml(nextUpcomingClass.groupName || student.batch || 'Chess Class')}
                </div>
              </div>
            </div>
            ${upcomingSchedules.length > 1 ? `<span class="ds-badge neutral" style="font-size:10.5px;">+${upcomingSchedules.length - 1} more scheduled</span>` : ''}
          </div>
        ` : ''}

        <!-- Progressive Slots (0ms Hero Frame -> 30ms Bento/KPIs -> 140ms Recent/Tabs -> 320ms Heavy Peer Baseline & Heatmap) -->
        <div id="sp-slot-bento">${immediate ? '' : renderProgressiveSkeletonSlot('bento')}</div>
        <div id="sp-slot-analytics" class="ncu-analytics-row">
          <div id="sp-slot-chart">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
          <div id="sp-slot-recent">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
        </div>
        <div id="sp-slot-tiles">${immediate ? '' : renderProgressiveSkeletonSlot('tiles')}</div>
        <div id="sp-slot-heatmap">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
        <div id="sp-slot-tabs">${immediate ? '' : renderProgressiveSkeletonSlot('table')}</div>
      `}
    </div>

    <div id="sp-pwd-modal" class="hidden" style="position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,0.65);display:none;align-items:center;justify-content:center;padding:16px;">
      <div class="ds-card" style="width:100%;max-width:420px;padding:24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:16px;font-weight:800;">Change Student Password</h3>
          <button type="button" id="sp-pwd-close" class="ds-btn ds-btn-secondary ds-btn-sm">Close</button>
        </div>
        <form id="sp-pwd-form" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="ds-caption" style="display:block;margin-bottom:4px;">Current Password</label>
            <input type="password" id="sp-cur-pwd" class="ds-input" required />
          </div>
          <div>
            <label class="ds-caption" style="display:block;margin-bottom:4px;">New Password (min 8 chars, mixed case + number)</label>
            <input type="password" id="sp-new-pwd" class="ds-input" required minlength="8" />
          </div>
          <div id="sp-pwd-err" style="font-size:12px;color:var(--ds-danger);display:none;"></div>
          <button type="submit" class="ds-btn ds-btn-primary">Update Password</button>
        </form>
      </div>
    </div>
  `;

  container.querySelector('#sp-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  const openStuEdit = () => {
    if (!student) return;
    openPortalEditProfileModal({
      type: 'student',
      record: student,
      store,
      onSaved: () => renderStudentPortalView(container, store, { immediate: true })
    });
  };
  const openStuNameReq = () => {
    if (!student) return;
    openNameChangeRequestModal({
      type: 'student',
      record: student,
      store,
      onSubmitted: () => renderStudentPortalView(container, store, { immediate: true })
    });
  };

  container.querySelector('#sp-edit-profile-btn')?.addEventListener('click', openStuEdit);
  container.querySelector('#sp-hero-photo-btn')?.addEventListener('click', () => {
    const fileInput = container.querySelector('#sp-direct-photo-input');
    if (fileInput) fileInput.click();
    else openStuEdit();
  });
  container.querySelector('#sp-direct-photo-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;
    try {
      showToast('Uploading student photo...', 'info');
      const dataUrl = await compressProfilePhotoFile(file);
      await store.updateOwnPortalProfile('student', student.id, { photoUrl: dataUrl, photo: dataUrl });
      showToast('Profile photo updated!', 'success');
      renderStudentPortalView(container, store, { immediate: true });
    } catch (err) {
      showToast(err?.message || 'Could not upload photo.', 'error');
    }
  });
  container.querySelector('#sp-req-name-btn')?.addEventListener('click', openStuNameReq);

  const pwdModal = container.querySelector('#sp-pwd-modal');
  container.querySelector('#sp-change-pwd-btn')?.addEventListener('click', () => {
    if (pwdModal) {
      pwdModal.classList.remove('hidden');
      pwdModal.style.display = 'flex';
    }
  });
  container.querySelector('#sp-pwd-close')?.addEventListener('click', () => {
    if (pwdModal) {
      pwdModal.classList.add('hidden');
      pwdModal.style.display = 'none';
    }
  });
  container.querySelector('#sp-pwd-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = container.querySelector('#sp-cur-pwd')?.value || '';
    const nxt = container.querySelector('#sp-new-pwd')?.value || '';
    const errEl = container.querySelector('#sp-pwd-err');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
    try {
      await store.changeOwnPassword(cur, nxt);
      showToast('Password updated successfully!', 'success');
      if (pwdModal) {
        pwdModal.classList.add('hidden');
        pwdModal.style.display = 'none';
      }
      e.target.reset();
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || 'Failed to update password.';
        errEl.style.display = 'block';
      }
    }
  });

  if (!student) return;

  const hydrateBentoAndTiles = () => {
    const bentoSlot = container.querySelector('#sp-slot-bento');
    if (bentoSlot) {
      bentoSlot.innerHTML = `
        <div class="ncu-3bento ${immediate ? '' : 'ncu-stream-in'}">
          <!-- Card 1: Personal Information -->
          <section class="ds-card ncu-bento-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="ds-icon-chip primary" style="width:28px;height:28px;border-radius:8px;">${Icon('user', { size: 14 })}</span>
                <h3 style="margin:0;font-size:14px;font-weight:800;color:var(--ds-text);">Personal Information</h3>
              </div>
              <button type="button" id="sp-card-edit-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-size:11px;padding:3px 9px;min-height:26px;">Edit</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;font-size:12px;">
              <div class="ncu-bento-2col">
                <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <div style="min-width:0;">
                    <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">Name</div>
                    <div style="font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(student.name)}</div>
                  </div>
                  <button type="button" id="sp-card-namereq-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-size:10px;padding:2px 6px;min-height:22px;flex-shrink:0;">Rename</button>
                </div>
                <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);min-width:0;">
                  <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">Email</div>
                  <div style="font-weight:600;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(student.email || user.email || '')}">${escapeHtml(student.email || user.email || 'Not linked')}</div>
                </div>
                <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">School</div>
                  <div style="font-weight:600;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(student.school || 'Not specified')}</div>
                </div>
                <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">FIDE ID / ELO</div>
                  <div style="font-weight:600;color:var(--ds-text);" class="ds-num">${escapeHtml(student.fideId || 'Pending')} · ${Number(student.rating) || 1200}</div>
                </div>
                <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">Phone / WA</div>
                  <div style="font-weight:600;color:var(--ds-text);">${escapeHtml(student.whatsappPhone || student.phone || 'Not set')}</div>
                </div>
                <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">Age / Gender</div>
                  <div style="font-weight:600;color:var(--ds-text);">${Number(student.age) || '-'} yrs · ${escapeHtml(student.gender || 'Player')}</div>
                </div>
              </div>
              <div style="padding:7px 9px;border-radius:8px;background:var(--ds-surface-2);">
                <div class="ds-caption" style="font-size:9.5px;text-transform:uppercase;">Guardian Contact</div>
                <div style="font-weight:600;color:var(--ds-text);">${student.parentName ? `${escapeHtml(student.parentName)} · ` : ''}${escapeHtml(student.parentPhone || student.phone || 'Not on file')}</div>
              </div>
            </div>
          </section>

          <!-- Card 2: Enrollment & Class Hours Progress -->
          <section class="ds-card ncu-bento-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <span class="ds-icon-chip success" style="width:28px;height:28px;border-radius:8px;">${Icon('calendar-check', { size: 14 })}</span>
                <h3 style="margin:0;font-size:14px;font-weight:800;color:var(--ds-text);">Training &amp; Attendance Period</h3>
              </div>
              <div class="ncu-bento-2col">
                <div style="padding:8px 10px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;">ENROLLED MONTH</div>
                  <div style="font-weight:700;font-size:12px;color:var(--ds-text);margin-top:2px;">${escapeHtml(formatYmLabel(feeSummary.enrolledYM))}</div>
                </div>
                <div style="padding:8px 10px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;">BRANCH TARGET</div>
                  <div style="font-weight:700;font-size:12px;color:var(--ds-text);margin-top:2px;" class="ds-num">${attMetrics.monthTargetHours > 0 ? `${attMetrics.monthTargetHours}h / month` : 'By Class Count'}</div>
                </div>
                <div style="padding:8px 10px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;">BATCH GROUP</div>
                  <div style="font-weight:700;font-size:12px;color:var(--ds-text);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(student.batch || 'Regular')}</div>
                </div>
                <div style="padding:8px 10px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption" style="font-size:9.5px;">DAILY RATE</div>
                  <div style="font-weight:800;font-size:12px;color:#10b981;margin-top:2px;" class="ds-num">${attMetrics.dailyHours} hrs / day</div>
                </div>
              </div>
            </div>

            <div class="ncu-mini-4strip">
              <div><div class="ds-num" style="font-size:15px;font-weight:900;color:#059669;">${realTotalAtt}</div><div style="font-size:9px;font-weight:800;color:var(--ds-text-muted);">HELD</div></div>
              <div><div class="ds-num" style="font-size:15px;font-weight:900;color:#2563eb;">${realPresentAtt}</div><div style="font-size:9px;font-weight:800;color:var(--ds-text-muted);">PRESENT</div></div>
              <div><div class="ds-num" style="font-size:15px;font-weight:900;color:#7c3aed;">${attMetrics.monthHours}h</div><div style="font-size:9px;font-weight:800;color:var(--ds-text-muted);">THIS MO</div></div>
              <div><div class="ds-num" style="font-size:15px;font-weight:900;color:#059669;">${realAttPct}%</div><div style="font-size:9px;font-weight:800;color:var(--ds-text-muted);">RATE</div></div>
            </div>
          </section>

          <!-- Card 3: Class Assignments & Upcoming Sessions -->
          <section class="ds-card ncu-bento-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="ds-icon-chip" style="width:28px;height:28px;border-radius:8px;background:rgba(59,130,246,0.14);color:#2563eb;">${Icon('calendar', { size: 14 })}</span>
                  <h3 style="margin:0;font-size:14px;font-weight:800;color:var(--ds-text);">Class Timetable</h3>
                </div>
                <span class="ds-badge primary" style="font-size:10px;">${upcomingSchedules.length} upcoming</span>
              </div>
              ${upcomingSchedules.length === 0 ? `
                <div style="padding:16px 12px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:12px;text-align:center;">
                  No upcoming dated sessions posted yet for <strong>${escapeHtml(student.branchName || 'your branch')}</strong>.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${upcomingSchedules.slice(0, 3).map(cs => {
                    const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 11px;border-radius:10px;background:var(--ds-surface-2);border:1px solid ${isSpec ? 'rgba(139,92,246,0.4)' : 'var(--ds-border)'};">
                        <div style="min-width:0;">
                          <div style="font-weight:700;font-size:12.5px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(cs.groupName || student.batch || 'Chess Training')}</div>
                          <div class="ds-caption ds-num" style="font-size:11px;">${cs.date ? escapeHtml(formatPureDate(cs.date)) : 'Recurring'} · ${escapeHtml(cs.startTime || 'TBA')}${cs.endTime ? `–${escapeHtml(cs.endTime)}` : ''} · ${escapeHtml(cs.branchName || student.branchName || 'Main')}</div>
                        </div>
                        <span class="ds-badge ${isSpec ? 'warning' : cs.date === todayIso ? 'success' : 'neutral'}" style="font-size:10px;">${isSpec ? 'Special' : cs.date === todayIso ? 'Today' : 'Scheduled'}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </div>
            ${studentBranch?.schedule ? `
              <div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--ds-surface-2);font-size:11.5px;color:var(--ds-text-muted);">
                <strong>Weekly Timings:</strong> ${escapeHtml(studentBranch.schedule)}
              </div>
            ` : ''}
          </section>
        </div>
      `;
      bentoSlot.querySelector('#sp-card-edit-btn')?.addEventListener('click', openStuEdit);
      bentoSlot.querySelector('#sp-card-namereq-btn')?.addEventListener('click', openStuNameReq);
    }

    const tilesSlot = container.querySelector('#sp-slot-tiles');
    if (tilesSlot) {
      tilesSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderFiveMetricTilesHtml([
        { themeClass: 'ncu-tile-obsidian', icon: 'calendar', label: 'Classes Held', value: realTotalAtt, sub: 'Branch & Special Sessions' },
        { themeClass: 'ncu-tile-sky', icon: 'calendar-check', label: 'Upcoming Classes', value: upcomingSchedules.length, sub: student.batch || 'Regular Batch' },
        { themeClass: 'ncu-tile-indigo', icon: 'check-circle', label: 'Attended', value: realPresentAtt, sub: `${realAttPct}% Attendance Rate` },
        { themeClass: 'ncu-tile-violet', icon: 'clock', label: 'Total Hours', value: `${attMetrics.totalHours}h`, sub: `${attMetrics.monthHours}h This Month` },
        { themeClass: 'ncu-tile-emerald', icon: isFrozenStatus ? 'snowflake' : 'wallet', label: 'Monthly Fee', value: isFrozenStatus ? 'Frozen (Ice)' : curFeeStatus, sub: `${feeSummary.paidCount} paid · ${feeSummary.dueCount} due` }
      ])}</div>`;
    }
  };

  const hydrateRecentAndTabs = () => {
    const recentSlot = container.querySelector('#sp-slot-recent');
    if (recentSlot) {
      recentSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderRecentActivityCardHtml({
        title: 'Recent Activity',
        items: recentActivityItems
      })}</div>`;
    }

    const tabsSlot = container.querySelector('#sp-slot-tabs');
    if (tabsSlot) {
      tabsSlot.innerHTML = `
        <div class="${immediate ? '' : 'ncu-stream-in'}" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:center;">
            <div class="ncu-pill-tabs" role="tablist" aria-label="Student portal detail sections">
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'attendance' ? 'is-active' : ''}" data-sp-tab="attendance">
                ${Icon('calendar-check', { size: 14 })}<span>Attendance History</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'fees' ? 'is-active' : ''}" data-sp-tab="fees">
                ${Icon('wallet', { size: 14 })}<span>Monthly Fees (${feeSummary.entries.length})</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeStudentPortalTab === 'schedule' ? 'is-active' : ''}" data-sp-tab="schedule">
                ${Icon('user', { size: 14 })}<span>Timetable &amp; Full Profile</span>
              </button>
            </div>
          </div>

          ${activeStudentPortalTab === 'attendance' ? `
            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Daily Attendance History</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">All branch classes happened vs your attended sessions (${realPresentAtt}/${realTotalAtt})</p>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);color:#059669;font-size:11.5px;font-weight:800;" class="ds-num">PRESENT ${realPresentAtt}</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);color:#dc2626;font-size:11.5px;font-weight:800;" class="ds-num">ABSENT ${realAbsentAtt}</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(37,99,235,0.12);border:1px solid rgba(37,99,235,0.3);color:#2563eb;font-size:11.5px;font-weight:800;" class="ds-num">RATE ${realAttPct}%</span>
                </div>
              </div>

              ${monthlyBreakdown.length > 0 ? `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px;">
                  ${monthlyBreakdown.map(mb => `
                    <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;">
                        <span>${escapeHtml(mb.monthLabel)}</span>
                        <span class="ds-num" style="color:${mb.pct >= 90 ? '#059669' : '#2563eb'};">${mb.pct}%</span>
                      </div>
                      <div class="ds-caption ds-num" style="margin-top:3px;">${mb.attendedCount}/${mb.totalClassesInMonth} classes · ${mb.hours}h${mb.targetHours > 0 ? ` / ${mb.targetHours}h` : ''}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${attendanceEvents.length === 0 ? `
                <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;text-align:center;">
                  No attendance sessions recorded yet.
                </div>
              ` : `
                <div class="ncu-table-wrap">
                  <table class="ncu-hist-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class / Topic</th>
                        <th class="ncu-hide-sm">Branch</th>
                        <th>Hrs</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${attendanceEvents.map(att => `
                        <tr>
                          <td class="ds-num" style="font-weight:700;white-space:nowrap;">${escapeHtml(formatPureDate(att.date))}</td>
                          <td>
                            <div style="font-weight:700;">${escapeHtml(att.topic)}</div>
                            <div class="ds-caption">${escapeHtml(att.branchName)}${att.isSpecialClass ? ' · Special' : ''}</div>
                          </td>
                          <td class="ncu-hide-sm">${escapeHtml(att.branchName)}</td>
                          <td class="ds-num" style="font-weight:700;">${att.present ? `${att.hours}h` : '—'}</td>
                          <td>${renderBadge({ text: att.status || (att.present ? 'Present' : 'Absent'), variant: att.present ? 'success' : 'danger' })}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </section>
          ` : ''}

          ${activeStudentPortalTab === 'fees' ? `
            <section class="ds-card" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">My Monthly Fees (Joined ${escapeHtml(formatYmLabel(feeSummary.enrolledYM))})</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Active months since enrollment, previous months &amp; frozen ice months</p>
                </div>
                <span class="ds-caption ds-num" style="font-weight:800;">${feeSummary.paidCount} paid${feeSummary.frozenCount > 0 ? ` · ${feeSummary.frozenCount} frozen` : ''} · ${feeSummary.dueCount} due</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:16px;">
                ${feeSummary.entries.map(cell => `
                  <div class="${cell.isFrozen ? 'ncu-sp-ice-chip' : ''}" style="padding:10px 12px;border-radius:11px;border:1px solid ${cell.isFrozen ? 'rgba(125,211,252,0.6)' : cell.isPaid ? 'var(--ds-success-border)' : cell.isFree ? 'rgba(139,92,246,0.4)' : 'var(--ds-danger-border)'};background:${cell.isFrozen ? '' : cell.isPaid ? 'var(--ds-success-bg)' : cell.isFree ? 'rgba(139,92,246,0.12)' : 'var(--ds-danger-bg)'};">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:var(--ds-text);">
                      <span>${escapeHtml(cell.monthLabel)}</span>
                      ${cell.isFrozen ? Icon('snowflake', { size: 12 }) : ''}
                    </div>
                    <div style="font-size:12px;font-weight:800;margin-top:4px;color:${cell.isFrozen ? '#0284c7' : cell.isPaid ? '#059669' : cell.isFree ? '#7c3aed' : '#dc2626'};">
                      ${cell.isFrozen ? 'Frozen (Ice)' : escapeHtml(cell.status)}
                    </div>
                    <div class="ds-caption ds-num" style="margin-top:2px;">
                      ${cell.isPaid ? formatCurrency(cell.amount, currency) : cell.isFrozen ? 'Rs. 0 (Ice)' : cell.isFree ? 'Waived (Rs. 0)' : formatCurrency(student.monthlyFee || 4500, currency)}
                    </div>
                  </div>
                `).join('')}
              </div>

              ${myOrders.length > 0 ? `
                <div>
                  <div style="font-size:13px;font-weight:800;margin-bottom:8px;color:var(--ds-text);">Payment Receipts</div>
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    ${myOrders.slice(0, 8).map(ord => `
                      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:9px;background:var(--ds-surface-2);font-size:12.5px;">
                        <div>
                          <div style="font-weight:700;color:var(--ds-text);">${escapeHtml(ord.invoiceNumber || ord.invoiceNo || ord.id || 'Receipt')}</div>
                          <div class="ds-caption">${ord.date ? escapeHtml(formatPureDate(ord.date)) : ''} • ${escapeHtml(ord.paymentMethod || 'Paid')}</div>
                        </div>
                        <div class="ds-num" style="font-weight:800;color:var(--ds-text);">${formatCurrency(ord.grandTotal || ord.total || ord.amount || 0, currency)}</div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </section>
          ` : ''}

          ${activeStudentPortalTab === 'schedule' ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
              <section class="ds-card" style="padding:20px;">
                <h3 style="margin:0 0 12px;font-size:15.5px;font-weight:800;color:var(--ds-text);">Full Class Timetable</h3>
                ${mySchedules.length === 0 ? `
                  <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">No scheduled sessions yet.</div>
                ` : `
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    ${mySchedules.map(cs => {
                      const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
                      return `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                          <div>
                            <div style="font-weight:700;font-size:13px;">${escapeHtml(cs.groupName || 'Chess Class')}${isSpec ? ' · Special' : ''}</div>
                            <div class="ds-caption">${escapeHtml(cs.branchName || student.branchName || '')}${cs.coachName ? ` • ${escapeHtml(cs.coachName)}` : ''}</div>
                          </div>
                          <div style="text-align:right;">
                            <div class="ds-num" style="font-weight:700;font-size:12.5px;">${cs.date ? escapeHtml(formatPureDate(cs.date)) : 'Recurring'}</div>
                            <div class="ds-num" style="font-size:11.5px;color:var(--ds-accent);font-weight:700;">${escapeHtml(cs.startTime || 'TBA')}${cs.endTime ? ` – ${escapeHtml(cs.endTime)}` : ''}</div>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                `}
              </section>

              <section class="ds-card" style="padding:20px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                  <h3 style="margin:0;font-size:15.5px;font-weight:800;color:var(--ds-text);">Extended Profile &amp; Bio</h3>
                  <button type="button" id="sp-tab-edit-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Edit Details</button>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px;">
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);">
                    <div class="ds-caption">Classical / Rapid / Blitz</div>
                    <div class="ds-num" style="font-weight:700;margin-top:2px;">${Number(student.rating) || 1200} / ${Number(student.rapidRating) || '-'} / ${Number(student.blitzRating) || '-'}</div>
                  </div>
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);">
                    <div class="ds-caption">Date of Birth / Category</div>
                    <div style="font-weight:700;margin-top:2px;">${escapeHtml(student.dob || 'Not set')} · ${escapeHtml(student.ageCategory || 'N/A')}</div>
                  </div>
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Home Address</div>
                    <div style="font-weight:600;margin-top:2px;">${escapeHtml(student.address || 'Not specified')}</div>
                  </div>
                  <div style="padding:9px 10px;border-radius:8px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Player Bio &amp; Chess Goals</div>
                    <div style="color:var(--ds-text-muted);margin-top:2px;line-height:1.45;">${escapeHtml(student.bio || 'No bio added yet — click Edit Details to customize your profile.')}</div>
                  </div>
                </div>
                ${myNameRequests.length > 0 ? `
                  <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--ds-border);display:flex;flex-direction:column;gap:5px;">
                    <div class="ds-caption" style="font-weight:700;">Name Change Request History</div>
                    ${myNameRequests.slice(0, 4).map(r => `
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:6px 9px;border-radius:8px;background:var(--ds-surface-2);">
                        <span>${escapeHtml(r.currentName)} &rarr; <strong>${escapeHtml(r.requestedName)}</strong></span>
                        <span class="ds-badge ${r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}" style="font-size:10px;">${escapeHtml(r.status)}</span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </section>
            </div>
          ` : ''}
        </div>
      `;
      tabsSlot.querySelectorAll('[data-sp-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeStudentPortalTab = btn.dataset.spTab || 'attendance';
          renderStudentPortalView(container, store, { immediate: true });
        });
      });
      tabsSlot.querySelector('#sp-tab-edit-btn')?.addEventListener('click', openStuEdit);
    }
  };

  const hydrateHeavyChartsAndHeatmap = () => {
    const peerStudents = allStudents.filter(s => s && s.status !== 'Left' && (
      (student.branchId && s.branchId === student.branchId) ||
      (student.branchName && s.branchName && s.branchName.trim().toLowerCase() === String(student.branchName).trim().toLowerCase())
    ));
    const baselinePool = peerStudents.length > 0 ? peerStudents : [student];
    const peerStats = baselinePool.map(ps => {
      const m = getStudentMonthlyAttendanceData(ps, allAttSessions, allSchedules, new Date(), branches);
      const f = getStudentFeeMonthEntries(ps);
      const hrsTargetPct = m.monthTargetHours > 0
        ? Math.min(100, Math.round((m.monthHours / m.monthTargetHours) * 100))
        : m.pct;
      return { att: m.pct, hrsPct: hrsTargetPct, feePct: f.coveragePct };
    });
    const branchAvgAtt = peerStats.length > 0 ? Math.round(peerStats.reduce((s, p) => s + p.att, 0) / peerStats.length) : realAttPct;
    const myHrsTargetPct = attMetrics.monthTargetHours > 0
      ? Math.min(100, Math.round((attMetrics.monthHours / attMetrics.monthTargetHours) * 100))
      : realAttPct;
    const branchAvgHrsPct = peerStats.length > 0 ? Math.round(peerStats.reduce((s, p) => s + p.hrsPct, 0) / peerStats.length) : myHrsTargetPct;
    const branchAvgFeePct = peerStats.length > 0 ? Math.round(peerStats.reduce((s, p) => s + p.feePct, 0) / peerStats.length) : feeSummary.coveragePct;

    const heatmapDays = new Map();
    attendanceEvents.forEach(ev => {
      if (!ev?.date) return;
      const stKey = ev.present ? (ev.isSpecialClass ? 'special' : 'present') : 'absent';
      const tip = `${ev.topic || 'Chess Class'} (${ev.present ? `${ev.hours}h` : ev.status})`;
      const prev = heatmapDays.get(ev.date);
      if (!prev) {
        heatmapDays.set(ev.date, { status: stKey, tooltip: tip });
      } else {
        heatmapDays.set(ev.date, {
          status: prev.status === 'present' || stKey === 'present' ? 'present' : stKey,
          tooltip: `${prev.tooltip} | ${tip}`
        });
      }
    });

    const chartSlot = container.querySelector('#sp-slot-chart');
    if (chartSlot) {
      chartSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderComparisonChartCardHtml({
        title: 'Attendance & Progress Analytics',
        baselineName: 'Branch Avg',
        youName: 'You',
        metrics: [
          { label: 'Class Att.', avg: branchAvgAtt, you: realAttPct, hint: `${realPresentAtt}/${realTotalAtt} classes` },
          { label: 'Hours Goal', avg: branchAvgHrsPct, you: myHrsTargetPct, hint: attMetrics.monthTargetHours > 0 ? `${attMetrics.monthHours}/${attMetrics.monthTargetHours}h` : `${attMetrics.monthHours}h` },
          { label: 'Fee Coverage', avg: branchAvgFeePct, you: feeSummary.coveragePct, hint: `${feeSummary.paidCount}/${feeSummary.entries.length} mos` }
        ],
        baselineNote: `Branch average baseline: ${baselinePool.length} active student${baselinePool.length === 1 ? '' : 's'} in ${student.branchName || 'your branch'}`
      })}</div>`;
    }

    const heatmapSlot = container.querySelector('#sp-slot-heatmap');
    if (heatmapSlot) {
      heatmapSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderAttendanceHeatmapCardHtml({
        title: 'Daily Attendance Activity Heatmap',
        subtitle: `Visualize your attended classes from start date across ${student.branchName || 'Nintavur Chess Union'}`,
        summaryPill: `${realPresentAtt} attended`,
        dayMap: heatmapDays,
        startDate: student.enrolledDate || (student.createdAt ? String(student.createdAt).slice(0, 10) : '')
      })}</div>`;
      bindHeatmapReadout(heatmapSlot);
    }
  };

  runProgressiveStages(container, [
    { delayMs: 30, run: hydrateBentoAndTiles },
    { delayMs: 140, run: hydrateRecentAndTabs },
    { delayMs: 320, run: hydrateHeavyChartsAndHeatmap }
  ], immediate);
}
