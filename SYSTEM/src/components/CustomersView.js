// ==========================================================================
// NINTAVUR CHESS UNION — STUDENTS, PARENTS & FIDE DIRECTORY + 360 PROFILE
// Reference SaaS Implementation • Zero Emojis • Accessible • Light & Dark
// ==========================================================================
import { showToast, escapeHtml, formatCurrency, formatDate } from '../utils/helpers.js';
import { openInvoiceModal } from './InvoiceModal.js';
import { openStudentExcelImportModal } from './StudentExcelImportModal.js';
import { openMergeStudentsModal } from './MergeStudentsModal.js';
import { mountStudentSkillAnalytics, renderStudentSkillFooterBarHtml } from './StudentSkillAnalytics.js';
import { cloudflareFetchFidePlayer, isCloudflareConfigured } from '../store/cloudflareService.js';
import { renderAdminNameRequestsBannerHtml, bindAdminNameRequestsHandlers, openProfilePhotoCropModal } from '../utils/profileSelfService.js';
import { computeStudentNcuRating, openNcuRatingModal } from '../utils/ncuRatingEngine.js';
import {
  getBeltBadgeFromRating,
  buildStudentProgressReportMessage,
  sendWhatsAppToStudent,
  sendSmsToStudent
} from '../utils/chessAcademyEngine.js';
import {
  Icon,
  renderPageHeader,
  renderStatCard,
  renderBadge,
  renderEmptyState,
  bindSafeBackdropClose
} from '../utils/uiSystem.js';
import {
  ensureStudentProfileStyles,
  formatCompactRs,
  formatConsistentDate,
  StatCard,
  StatusChip,
  FeeTracker,
  renderFeeMonthPopoverHtml,
  renderAddPreviousMonthModalHtml,
  renderPinVerifyModalHtml,
  RatingChart,
  AttendanceChart,
  EmptyState,
  renderDeleteStudentModalHtml
} from './studentProfile/StudentProfileComponents.js';
import {
  getStudentFeeMonthEntries,
  getStudentMonthlyAttendanceData,
  getStudentEnrolledYM,
  formatYmLabel
} from '../utils/academyMetrics.js';

export function detectCustomerGender(customerOrTitle) {
  const g = typeof customerOrTitle === 'object' ? (customerOrTitle?.gender || '') : '';
  const isGirl = /girl|female|mrs|ms|miss/i.test(String(g || customerOrTitle || ''));
  return isGirl
    ? { gender: 'female', label: 'Girl', color: '#be185d', badgeBg: '#fdf2f8', badgeColor: '#be185d' }
    : { gender: 'male', label: 'Boy', color: '#1d4ed8', badgeBg: '#eff6ff', badgeColor: '#1d4ed8' };
}

let activeStudentId = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('ncu_stu_active_id') : null) || null;
let activeProfileTab = 'overview'; // 'overview' | 'fees' | 'attendance' | 'tournaments' | 'contacts' | 'notes'
let searchQuery = '';
let filterBranch = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('ncu_stu_filter_branch') : null) || 'ALL';
let filterBatch = 'ALL';
let filterStatus = 'ALL'; // 'ALL' | 'active' | 'inactive' | 'paid' | 'free' | 'fees_due'
let sortBy = 'DEFAULT'; // 'DEFAULT' | 'NAME_ASC' | 'MONEY_DESC' | 'MONEY_ASC' | 'FREE_FIRST' | 'PAID_FIRST' | 'DUE_FIRST'
let viewMode = 'table'; // 'table' | 'cards'
let selectedIds = new Set();
let showStudentDrawer = false;
let editingStudentId = null;
let openRowMenuId = null;
if (typeof window !== 'undefined' && !window.__ncuCustomersExitBound) {
  window.__ncuCustomersExitBound = true;
  window.addEventListener('ncu-exit-to-main-menu', () => {
    activeStudentId = null;
    showStudentDrawer = false;
    editingStudentId = null;
    openRowMenuId = null;
  });
}

function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hasFeesDue(student, orders) {
  const stuOrders = orders.filter(o => o.customerId === student.id || (o.customer?.phone && o.customer.phone === student.phone));
  return stuOrders.some(o => Number(o.balancePayment || 0) > 0) || student.feeStatus === 'Due';
}

function getAttendanceVisual(pct) {
  const val = Math.max(0, Math.min(100, Number(pct ?? 100)));
  if (val >= 90) {
    return { val, color: 'var(--ds-success)', bg: 'var(--ds-success-bg)', border: 'var(--ds-success-border)' };
  }
  if (val >= 75) {
    return { val, color: 'var(--ds-warning)', bg: 'var(--ds-warning-bg)', border: 'var(--ds-warning-border)' };
  }
  return { val, color: 'var(--ds-danger)', bg: 'var(--ds-danger-bg)', border: 'var(--ds-danger-border)' };
}

function resolveRealStudentCoach(student, branches = [], coaches = []) {
  if (!student) return 'Unassigned';
  const br = branches.find(b =>
    (student.branchId && b.id === student.branchId) ||
    (student.branchName && b.name && b.name.trim().toLowerCase() === String(student.branchName).trim().toLowerCase())
  ) || null;
  const normBrName = String(br?.name || student.branchName || '').trim().toLowerCase();

  const matched = [];
  const seen = new Set();
  const addCoach = (c) => {
    if (!c || !c.id || seen.has(c.id)) return;
    seen.add(c.id);
    matched.push(c);
  };

  if (br?.headCoachId) {
    addCoach(coaches.find(c => c.id === br.headCoachId));
  }
  coaches.forEach(c => {
    if (!c) return;
    const byId = (br?.id && c.branchId === br.id) || (student.branchId && c.branchId === student.branchId);
    const byName = normBrName && c.branchName && c.branchName.trim().toLowerCase() === normBrName;
    if (byId || byName) addCoach(c);
  });

  if (matched.length > 0) {
    return matched.map(c => {
      const title = c.fideTitle && c.fideTitle !== 'None / Executive Official'
        ? c.fideTitle.split(' ')[0] + ' '
        : '';
      return `${title}${c.name}`;
    }).join(', ');
  }

  const fallbackCoach = coaches.find(c => c.id === student.coachId);
  if (fallbackCoach) {
    const title = fallbackCoach.fideTitle && fallbackCoach.fideTitle !== 'None / Executive Official'
      ? fallbackCoach.fideTitle.split(' ')[0] + ' '
      : '';
    return `${title}${fallbackCoach.name}`;
  }
  const raw = String(student.coachName || '').trim();
  if (raw && raw !== 'FM Kavindu Perera') return raw;
  return 'Unassigned';
}

function getStudentRealSessions(student, attendanceSessions = []) {
  if (!student || !Array.isArray(attendanceSessions)) return [];
  const stuDailyHrs = Number(student.hoursPerDay ?? student.dailyHours) > 0 ? Number(student.hoursPerDay ?? student.dailyHours) : 2;
  const rows = [];
  attendanceSessions.forEach(sess => {
    if (!sess) return;
    let status = null;
    if (sess.records && typeof sess.records === 'object' && !Array.isArray(sess.records)) {
      if (sess.records[student.id] !== undefined) status = sess.records[student.id];
    } else if (Array.isArray(sess.records)) {
      const rec = sess.records.find(r => r && String(r.studentId || r.id || '') === String(student.id));
      if (rec) status = rec.status || (rec.present === false ? 'Absent' : 'Present');
    } else if (Array.isArray(sess.presentIds) && sess.presentIds.includes(student.id)) {
      status = 'Present';
    }
    if (status !== null) {
      const stLower = String(status).toLowerCase();
      const isPresent = stLower === 'present' || stLower === 'late' || stLower === 'excused';
      const loggedHrs = Number(sess.studentHours?.[student.id] ?? sess.durationHours);
      rows.push({
        date: String(sess.date || sess.createdAt || '').slice(0, 10),
        topic: sess.topic || sess.groupName || 'Training Session',
        branchName: sess.branchName || student.branchName || '',
        status: String(status),
        present: isPresent,
        hours: isPresent ? (loggedHrs > 0 ? loggedHrs : stuDailyHrs) : 0
      });
    }
  });
  return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function getStudentRealAttMetrics(student, attendanceSessions = [], monthPrefix = '', classSchedules = [], branches = []) {
  const res = getStudentMonthlyAttendanceData(student, attendanceSessions, classSchedules, new Date(), branches);
  if (monthPrefix) {
    const mEntry = (res.monthlyBreakdown || []).find(m => m.ym === monthPrefix);
    if (mEntry) {
      return { ...res, monthHours: mEntry.hours, monthTargetHours: mEntry.targetHours || res.monthTargetHours, monthPresentCount: mEntry.attendedCount, monthTotalClasses: mEntry.totalClassesInMonth };
    }
  }
  return res;
}

function renderRatingSparklineSvg(student, tournamentsPlayed = []) {
  const pts = [];
  if (Array.isArray(student?.ratingHistory)) {
    student.ratingHistory.forEach(item => {
      const val = Number(item?.rating);
      if (val > 0) pts.push({ label: String(item.label || item.date || '').slice(0, 7) || 'Log', val });
    });
  }
  if (pts.length === 0 && Array.isArray(tournamentsPlayed)) {
    const dated = tournamentsPlayed
      .filter(tp => Number(tp?.newRating || tp?.ratingAfter || tp?.elo) > 0)
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    dated.forEach(tp => {
      pts.push({
        label: String(tp.date || tp.tournamentName || 'Event').slice(0, 7),
        val: Number(tp.newRating || tp.ratingAfter || tp.elo)
      });
    });
  }
  const currentRating = Number(student?.rating) || 1200;
  if (pts.length < 2) {
    return `
      <div style="padding:18px 14px;border-radius:10px;background:var(--ds-surface-2);border:1px dashed var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-size:13px;font-weight:700;color:var(--ds-text);">Baseline NCU Rating: <span class="ds-num">${currentRating}</span></div>
          <div class="ds-caption" style="margin-top:3px;">No historical rating changes recorded yet (${tournamentsPlayed.length} tournament${tournamentsPlayed.length === 1 ? '' : 's'} logged).</div>
        </div>
        <span class="ds-caption ds-num" style="padding:3px 9px;border-radius:999px;border:1px solid var(--ds-border);font-weight:700;">Live System Data</span>
      </div>
    `;
  }
  const min = Math.min(...pts.map(p => p.val)) - 20;
  const max = Math.max(...pts.map(p => p.val)) + 20;
  const w = 360;
  const h = 110;
  const coords = pts.map((p, i) => {
    const x = 16 + (i / (pts.length - 1)) * (w - 32);
    const y = h - 18 - ((p.val - min) / Math.max(1, max - min)) * (h - 36);
    return { x: Math.round(x), y: Math.round(y), v: p.val, label: p.label };
  });
  const polyline = coords.map(c => `${c.x},${c.y}`).join(' ');
  const area = `${coords[0].x},${h - 14} ${polyline} ${coords[coords.length - 1].x},${h - 14}`;
  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:120px;display:block;">
      <defs>
        <linearGradient id="NCU-elo-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ds-accent)" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="var(--ds-accent)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line x1="16" y1="${h - 14}" x2="${w - 16}" y2="${h - 14}" stroke="var(--ds-border)" stroke-width="1"/>
      <polygon points="${area}" fill="url(#NCU-elo-grad)"/>
      <polyline points="${polyline}" fill="none" stroke="var(--ds-accent)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      ${coords.map(c => `
        <circle cx="${c.x}" cy="${c.y}" r="3.5" fill="var(--ds-surface)" stroke="var(--ds-accent)" stroke-width="2"/>
        <text x="${c.x}" y="${c.y - 8}" text-anchor="middle" font-size="9.5" fill="var(--ds-text-muted)" font-family="var(--ds-font)">${c.v}</text>
        <text x="${c.x}" y="${h - 2}" text-anchor="middle" font-size="9" fill="var(--ds-text-subtle)" font-family="var(--ds-font)">${escapeHtml(c.label)}</text>
      `).join('')}
    </svg>
  `;
}

function renderAttendanceBarSvg(stuSessions = []) {
  if (!Array.isArray(stuSessions) || stuSessions.length === 0) {
    return `
      <div style="padding:18px 14px;border-radius:10px;background:var(--ds-surface-2);border:1px dashed var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-size:13px;font-weight:700;color:var(--ds-text);">0 Attendance Sessions Recorded</div>
          <div class="ds-caption" style="margin-top:3px;">Mark student attendance in Branches &amp; Coaches to populate real monthly attendance bars.</div>
        </div>
        <span class="ds-caption ds-num" style="padding:3px 9px;border-radius:999px;border:1px solid var(--ds-border);font-weight:700;">Live System Data</span>
      </div>
    `;
  }
  const byMonth = new Map();
  stuSessions.forEach(s => {
    const ym = String(s.date || '').slice(0, 7);
    if (!ym) return;
    if (!byMonth.has(ym)) byMonth.set(ym, { total: 0, present: 0 });
    const entry = byMonth.get(ym);
    entry.total++;
    if (s.present) entry.present++;
  });
  const mNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const months = Array.from(byMonth.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([ym, stats]) => {
      const mIdx = Number(ym.slice(5, 7)) - 1;
      const label = mNames[mIdx] ? `${mNames[mIdx]} '${ym.slice(2, 4)}` : ym;
      return {
        label,
        v: Math.round((stats.present / Math.max(1, stats.total)) * 100),
        present: stats.present,
        total: stats.total
      };
    });
  return `
    <div style="display:flex;align-items:flex-end;gap:14px;height:110px;padding:10px 8px 0;">
      ${months.map(m => `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end;" title="${m.present}/${m.total} sessions present">
          <span class="ds-caption ds-num" style="font-weight:600;">${m.v}%</span>
          <div style="width:100%;max-width:34px;height:${Math.max(8, Math.round(m.v * 0.65))}px;border-radius:6px 6px 2px 2px;background:${m.v >= 90 ? 'var(--ds-success)' : m.v >= 75 ? 'var(--ds-warning)' : 'var(--ds-danger)'};opacity:0.85;"></div>
          <span class="ds-caption">${escapeHtml(m.label)}</span>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderCustomersView(container, store, switchTab = null, tabOptions = {}) {
  if (tabOptions && tabOptions.studentId) {
    activeStudentId = tabOptions.studentId;
    activeProfileTab = tabOptions.profileTab || 'overview';
  }

  const allStudentsRaw = Array.isArray(store.customers) ? store.customers : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];
  const orders = Array.isArray(store.orders) ? store.orders : [];
  const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const allClassSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const currentMonthYm = new Date().toISOString().slice(0, 7);

  const isCoachView = Boolean(store.isCoach?.() || store.currentUser?.role === 'coach');
  const isViewerMode = Boolean(store.isViewer?.() || store.currentUser?.role === 'viewer');
  const isStudentReadOnlyMode = isCoachView || isViewerMode;
  const realUserRole = String(store.currentUser?.role || '').toLowerCase().trim();
  const isSuperAdminUser = Boolean(
    !isStudentReadOnlyMode &&
    !store.isBranchAdmin?.() &&
    store.currentUser &&
    (['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(realUserRole) || store.isSuperAdmin?.(store.currentUser.email))
  );
  const canPreviewAsStudent = Boolean(
    !isStudentReadOnlyMode &&
    !store.isStudent?.() &&
    !store.isBranchAdmin?.() &&
    !store.viewAsPreview &&
    ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root', 'manager'].includes(realUserRole)
  );
  const canManageStudents = !isStudentReadOnlyMode && (!store.can || store.can('customers.manage'));
  const canBillStudents = !isStudentReadOnlyMode && (!store.can || store.can('pos.sell'));
  const canChatParents = !isStudentReadOnlyMode && (!store.can || store.can('customers.manage'));

  const myCoachObj = isCoachView ? store.getMyCoachProfile?.() : null;
  const myCoachBranch = myCoachObj
    ? branches.find(b => b.id === myCoachObj.branchId || (myCoachObj.branchName && b.name && b.name.toLowerCase().trim() === String(myCoachObj.branchName).toLowerCase().trim()))
    : null;
  const students = isCoachView && myCoachObj
    ? allStudentsRaw.filter(s =>
        (myCoachBranch && (s.branchId === myCoachBranch.id || s.branchName === myCoachBranch.name)) ||
        (myCoachObj.branchId && s.branchId === myCoachObj.branchId) ||
        s.coachId === myCoachObj.id
      )
    : allStudentsRaw;

  const openDeleteStudentConfirm = (stu) => {
    if (!stu || !isSuperAdminUser || isStudentReadOnlyMode) {
      return showToast('Only Super Admins can delete student records.', 'error');
    }
    ensureStudentProfileStyles();
    document.getElementById('sp-delete-stu-backdrop')?.remove();
    const wrap = document.createElement('div');
    wrap.innerHTML = renderDeleteStudentModalHtml({ studentName: stu.name, studentNo: stu.studentNo });
    const backdrop = wrap.firstElementChild;
    document.body.appendChild(backdrop);

    const closeDel = () => {
      document.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (e) => { if (e.key === 'Escape') closeDel(); };
    document.addEventListener('keydown', onEsc);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeDel(); });
    backdrop.querySelector('#sp-delete-stu-close')?.addEventListener('click', closeDel);
    backdrop.querySelector('#sp-delete-stu-cancel')?.addEventListener('click', closeDel);
    backdrop.querySelector('#sp-delete-stu-confirm')?.addEventListener('click', () => {
      closeDel();
      const ok = store.deleteCustomer?.(stu.id, `Deleted by Super Admin (${store.currentUser?.email || 'super_admin'})`);
      if (ok) {
        if (activeStudentId === stu.id) activeStudentId = null;
        selectedIds.delete(stu.id);
        showToast(`Deleted "${stu.name}" (moved to Recycle Bin).`, 'info');
        renderCustomersView(container, store, switchTab);
      }
    });
  };

  try {
    if (typeof sessionStorage !== 'undefined') {
      if (activeStudentId) sessionStorage.setItem('ncu_stu_active_id', String(activeStudentId));
      else sessionStorage.removeItem('ncu_stu_active_id');
      sessionStorage.setItem('ncu_stu_filter_branch', String(filterBranch || 'ALL'));
    }
  } catch (_) {}

  // ==========================================================================
  // 1. 360-DEGREE STUDENT PROFILE VIEW (With Tabs & Charts)
  // ==========================================================================
  const activeStudent = activeStudentId ? students.find(s => s.id === activeStudentId) : null;
  if (activeStudent) {
    if (isStudentReadOnlyMode && ['fees', 'contacts', 'notes'].includes(activeProfileTab)) {
      activeProfileTab = 'overview';
    }
    ensureStudentProfileStyles();
    const ncuRatingData = computeStudentNcuRating(activeStudent, store.tournaments || []);
    const mergedTournamentsMap = new Map();
    ncuRatingData.events.forEach(ev => {
      mergedTournamentsMap.set(String(ev.tournamentId || ev.name), {
        tournamentId: ev.tournamentId,
        tournamentName: ev.name,
        date: ev.date,
        category: ev.category,
        points: ev.points,
        maxPoints: ev.maxPoints,
        rank: ev.rank,
        achievement: ev.achievement,
        ratingBefore: ev.ratingBefore,
        ratingAfter: ev.ratingAfter,
        newRating: ev.ratingAfter,
        ratingChange: ev.delta > 0 ? `+${ev.delta}` : String(ev.delta)
      });
    });
    (Array.isArray(activeStudent.tournamentsPlayed) ? activeStudent.tournamentsPlayed : []).forEach(tp => {
      const k = String(tp?.tournamentId || tp?.tournamentName || '');
      if (k && !mergedTournamentsMap.has(k)) mergedTournamentsMap.set(k, tp);
    });
    const tournamentsPlayed = Array.from(mergedTournamentsMap.values());
    const belt = getBeltBadgeFromRating(ncuRatingData.currentRating || activeStudent.rating || 1200);
    const realCoachName = resolveRealStudentCoach(activeStudent, branches, coaches);
    const stuOrders = orders.filter(o => o.customerId === activeStudent.id || (o.customer?.phone && o.customer.phone === activeStudent.phone));
    const orderIdSet = new Set(stuOrders.map(o => o.id));
    const feePayments = (Array.isArray(activeStudent.feePayments) ? activeStudent.feePayments : [])
      .filter(fp => fp && !String(fp.id || '').startsWith('mfee-seed-'));
    const unlinkedMonthlyPaidSum = feePayments
      .filter(fp => fp && fp.status !== 'Free' && fp.status !== 'Frozen' && !fp.frozen && !(fp.orderId && orderIdSet.has(fp.orderId)))
      .reduce((sum, fp) => sum + (Number(fp.amount) || 0), 0);
    const ordersPaidSum = stuOrders.reduce((sum, o) => sum + (Number(o.advancePayment || o.grandTotal) || 0), 0);
    const totalPaid = ordersPaidSum + unlinkedMonthlyPaidSum;
    const totalBalance = stuOrders.reduce((sum, o) => sum + (Number(o.balancePayment) || 0), 0);
    const feeLedgerCount = stuOrders.length + feePayments.filter(fp => !(fp?.orderId && orderIdSet.has(fp.orderId))).length;
    const isMonthlyDue = activeStudent.feeStatus === 'Due';
    const achievements = Array.isArray(activeStudent.achievements) ? activeStudent.achievements : [];
    const allAttSessionsLocal = allAttSessions;
    const stuAtt = getStudentRealAttMetrics(activeStudent, allAttSessionsLocal, currentMonthYm, allClassSchedules, branches);
    const stuSessions = stuAtt.sessions;
    const stuMonthlyBreakdown = stuAtt.monthlyBreakdown || [];
    const realTotalClasses = stuAtt.total;
    const realPresentClasses = stuAtt.present;
    const realAbsentClasses = stuAtt.absent;
    const dailyHours = stuAtt.dailyHours;
    const monthHours = stuAtt.monthHours;
    const monthTargetHours = stuAtt.monthTargetHours || 0;
    const monthPresentCount = stuAtt.monthPresentCount;
    const effectiveAttPct = stuAtt.pct;
    const attVis = getAttendanceVisual(effectiveAttPct);

    const nowD = new Date();
    const curYr = nowD.getFullYear();
    const baseMonthlyFee = Number(activeStudent.monthlyFee) || 4500;
    const feeSummary = getStudentFeeMonthEntries(activeStudent, nowD);
    const monthCells = feeSummary.entries;
    const paidMoCount = feeSummary.paidCount;
    const freeMoCount = feeSummary.freeCount;
    const frozenMoCount = feeSummary.frozenCount;
    const dueMoCount = feeSummary.dueCount;
    const annualPaidTotal = feeSummary.totalPaidAmount;
    const enrolledLabel = formatYmLabel(feeSummary.enrolledYM);

    const hasPaidProtection = totalPaid > 0 || paidMoCount > 0 || (activeStudent.feeStatus === 'Paid');

    const triggerFideSync = async () => {
      if (!canManageStudents) return;
      const fid = String(activeStudent.fideId || '').replace(/\D/g, '');
      if (!fid) return showToast('Add an official FIDE ID to this student profile first (click Edit).', 'warning');
      if (!isCloudflareConfigured()) {
        window.open(`https://ratings.fide.com/profile/${encodeURIComponent(fid)}`, '_blank', 'noopener');
        return showToast('Cloudflare Worker not connected yet — opened official FIDE profile in a new tab. Once Cloudflare is connected, this button will auto-import ELO & tournaments.', 'info');
      }
      try {
        showToast(`Fetching FIDE #${fid}...`, 'info');
        const fide = await cloudflareFetchFidePlayer(fid);
        const existing = Array.isArray(activeStudent.tournamentsPlayed) ? [...activeStudent.tournamentsPlayed] : [];
        const existingNames = new Set(existing.map(t => String(t.tournamentName || '').toLowerCase().trim()));
        let addedCount = 0;
        (fide.tournaments || []).forEach(ft => {
          const key = String(ft.tournamentName || '').toLowerCase().trim();
          if (key && !existingNames.has(key)) {
            existingNames.add(key);
            existing.push({
              tournamentName: ft.tournamentName,
              date: ft.date || '',
              points: ft.games || 0,
              rank: '',
              achievement: ft.ratingChange ? `FIDE ${ft.ratingChange}` : 'FIDE Rated',
              source: 'FIDE'
            });
            addedCount++;
          }
        });
        store.saveStudent({
          ...activeStudent,
          rating: fide.rating || activeStudent.rating,
          fideTitle: fide.title || activeStudent.fideTitle,
          fideFederation: fide.federation || activeStudent.fideFederation,
          fideStandard: fide.standard || activeStudent.fideStandard,
          fideRapid: fide.rapid || activeStudent.fideRapid,
          fideBlitz: fide.blitz || activeStudent.fideBlitz,
          tournamentsPlayed: existing
        });
        showToast(`Synced FIDE #${fid}: ELO ${fide.rating} · Imported ${addedCount} FIDE tournaments!`, 'success');
        renderCustomersView(container, store, switchTab);
      } catch (err) {
        showToast(err.message || 'Could not sync from FIDE.', 'error');
      }
    };

    const requirePinThen = (title, subtitle, onUnlock) => {
      document.getElementById('sp-pin-modal-backdrop')?.remove();
      const wrap = document.createElement('div');
      wrap.innerHTML = renderPinVerifyModalHtml({ title, subtitle });
      const backdrop = wrap.firstElementChild;
      document.body.appendChild(backdrop);

      const pinInput = backdrop.querySelector('#sp-pin-verify-input');
      const errEl = backdrop.querySelector('#sp-pin-verify-err');
      const closeModal = () => {
        document.removeEventListener('keydown', onKeyDown);
        backdrop.remove();
      };
      const onKeyDown = (e) => {
        if (e.key === 'Escape') closeModal();
        else if (e.key === 'Enter') verifyAndRun();
      };
      const verifyAndRun = () => {
        const entered = String(pinInput?.value || '').trim();
        if (entered !== '1234') {
          if (errEl) {
            errEl.textContent = 'Incorrect PIN. Enter 1234 to modify paid student records.';
            errEl.style.display = 'block';
          }
          pinInput?.focus();
          return;
        }
        closeModal();
        onUnlock();
      };

      document.addEventListener('keydown', onKeyDown);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
      backdrop.querySelector('#sp-pin-modal-close')?.addEventListener('click', closeModal);
      backdrop.querySelector('#sp-pin-modal-cancel')?.addEventListener('click', closeModal);
      backdrop.querySelector('#sp-pin-modal-confirm')?.addEventListener('click', verifyAndRun);
      setTimeout(() => pinInput?.focus(), 30);
    };

    const openMonthFeePopover = (cell) => {
      if (!canManageStudents && !canBillStudents) return;
      document.getElementById('sp-fee-popover-backdrop')?.remove();
      const isProtectedPaid = cell.status === 'Paid';
      const defaultDate = cell.fp?.date ? String(cell.fp.date).slice(0, 10) : new Date().toISOString().slice(0, 10);
      const wrap = document.createElement('div');
      wrap.innerHTML = renderFeeMonthPopoverHtml({
        monthLabel: cell.monthLabel,
        monthShort: cell.monthShort,
        curYr: cell.year || curYr,
        currentStatus: cell.status,
        currentAmount: cell.fp?.amount || baseMonthlyFee,
        currentDateVal: defaultDate,
        isProtectedPaid,
        studentName: activeStudent.name
      });
      const backdrop = wrap.firstElementChild;
      document.body.appendChild(backdrop);

      let chosenStatus = (cell.status === 'Paid' || cell.status === 'Free' || cell.status === 'Frozen' || cell.status === 'Due') ? cell.status : 'Paid';
      const closePopover = () => {
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
      };
      const onKey = (e) => { if (e.key === 'Escape') closePopover(); };
      document.addEventListener('keydown', onKey);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closePopover(); });
      backdrop.querySelector('#sp-fee-popover-close')?.addEventListener('click', closePopover);
      backdrop.querySelector('#sp-fee-popover-cancel')?.addEventListener('click', closePopover);

      const syncChoicePills = (nextStatus) => {
        chosenStatus = nextStatus;
        backdrop.querySelectorAll('.sp-choice-pill').forEach(p => {
          const active = p.dataset.status === nextStatus;
          p.classList.toggle('is-selected', active);
          p.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      };

      backdrop.querySelectorAll('.sp-choice-pill').forEach(pill => {
        pill.addEventListener('click', () => syncChoicePills(pill.dataset.status));
      });

      backdrop.querySelector('#sp-fee-unfreeze-btn')?.addEventListener('click', () => {
        if (typeof store.setStudentMonthlyFeeStatus !== 'function') return;
        store.setStudentMonthlyFeeStatus(activeStudent.id, 'Due', {
          month: cell.ym,
          note: `Unfrozen (${cell.monthLabel})`
        });
        closePopover();
        showToast(`${activeStudent.name} (${cell.monthLabel}) unfrozen and marked Due.`, 'info');
        renderCustomersView(container, store, switchTab);
      });

      backdrop.querySelector('#sp-fee-popover-save')?.addEventListener('click', () => {
        if (typeof store.setStudentMonthlyFeeStatus !== 'function') return;
        if (isProtectedPaid) {
          const pinInput = backdrop.querySelector('#sp-fee-pin-input');
          const pinErr = backdrop.querySelector('#sp-fee-pin-err');
          if (String(pinInput?.value || '').trim() !== '1234') {
            if (pinErr) {
              pinErr.textContent = 'Incorrect PIN. Enter 1234 to modify a paid month.';
              pinErr.style.display = 'block';
            }
            pinInput?.focus();
            return;
          }
        }
        const amtVal = Number(backdrop.querySelector('#sp-fee-amount-input')?.value) || baseMonthlyFee;
        const dtVal = backdrop.querySelector('#sp-fee-date-input')?.value || '';
        const res = store.setStudentMonthlyFeeStatus(activeStudent.id, chosenStatus, {
          month: cell.ym,
          amount: amtVal,
          date: dtVal ? `${dtVal}T12:00:00` : undefined
        });
        closePopover();
        const msgSuffix = chosenStatus === 'Frozen' ? 'Frozen (Ice — Excluded from dues)' : chosenStatus;
        showToast(`${activeStudent.name} (${cell.monthLabel || cell.ym}) updated to ${msgSuffix}.`, chosenStatus === 'Paid' ? 'success' : 'info');
        renderCustomersView(container, store, switchTab);
        if (chosenStatus === 'Paid' && res?.order) openInvoiceModal(res.order, store);
      });
    };

    const openAddPreviousMonthModal = () => {
      if (!canManageStudents && !canBillStudents) return;
      document.getElementById('sp-prev-month-backdrop')?.remove();
      const [ey, em] = (feeSummary.enrolledYM || currentMonthYm).split('-').map(Number);
      const prevDt = new Date(ey, (em || 1) - 2, 1);
      const defaultPrev = `${prevDt.getFullYear()}-${String(prevDt.getMonth() + 1).padStart(2, '0')}`;
      const wrap = document.createElement('div');
      wrap.innerHTML = renderAddPreviousMonthModalHtml({
        studentName: activeStudent.name,
        defaultMonthVal: defaultPrev,
        monthlyFee: baseMonthlyFee
      });
      const backdrop = wrap.firstElementChild;
      document.body.appendChild(backdrop);

      const closeModal = () => {
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
      };
      const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
      document.addEventListener('keydown', onKey);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
      backdrop.querySelector('#sp-prev-month-close')?.addEventListener('click', closeModal);
      backdrop.querySelector('#sp-prev-month-cancel')?.addEventListener('click', closeModal);
      backdrop.querySelector('#sp-prev-month-save')?.addEventListener('click', () => {
        const ymVal = backdrop.querySelector('#sp-prev-month-input')?.value || '';
        const statusVal = backdrop.querySelector('#sp-prev-month-status')?.value || 'Due';
        const amtVal = Number(backdrop.querySelector('#sp-prev-month-amount')?.value) || baseMonthlyFee;
        if (!/^\d{4}-\d{2}$/.test(ymVal)) {
          return showToast('Please pick a valid month (YYYY-MM).', 'error');
        }
        const res = store.addStudentPreviousFeeMonth?.(activeStudent.id, ymVal, statusVal, { amount: amtVal });
        closeModal();
        showToast(`Added ${formatYmLabel(ymVal)} (${statusVal}) to ${activeStudent.name}.`, statusVal === 'Paid' ? 'success' : 'info');
        renderCustomersView(container, store, switchTab);
        if (statusVal === 'Paid' && res?.order) openInvoiceModal(res.order, store);
      });
    };

    const totalElapsedMo = Math.max(1, paidMoCount + freeMoCount + dueMoCount);
    const ringR = 40;
    const ringC = 2 * Math.PI * ringR;
    const attPct = Math.max(0, Math.min(100, Number(attVis.val) || 0));
    const attDash = (attPct / 100) * ringC;
    const feePct = Math.round(((paidMoCount + freeMoCount) / totalElapsedMo) * 100);
    const feePaidPct = Math.round((paidMoCount / totalElapsedMo) * 100);
    const feeFreePct = Math.round((freeMoCount / totalElapsedMo) * 100);
    const feeDuePct = Math.max(0, 100 - feePaidPct - feeFreePct);

    const trnMaxPts = tournamentsPlayed.reduce((s, t) => s + (Number(t.maxPoints) || 7), 0);
    const trnEarnedPts = tournamentsPlayed.reduce((s, t) => s + (Number(t.points) || 0), 0);
    const winRatePct = trnMaxPts > 0 ? Math.min(100, Math.round((trnEarnedPts / trnMaxPts) * 100)) : 0;

    const classicalVal = Number(ncuRatingData.currentRating || activeStudent.rating) || 1200;
    const rapidVal = (Number(activeStudent.rapidRating) > 0 && (activeStudent.hasCustomRatings || activeStudent.rapidRating !== classicalVal || tournamentsPlayed.length > 0)) ? Number(activeStudent.rapidRating) : (Number(activeStudent.rapidRating) || 0);
    const blitzVal = (Number(activeStudent.blitzRating) > 0 && (activeStudent.hasCustomRatings || activeStudent.blitzRating !== classicalVal || tournamentsPlayed.length > 0)) ? Number(activeStudent.blitzRating) : (Number(activeStudent.blitzRating) || 0);
    const puzzleVal = (Number(activeStudent.puzzleRating) > 0 && (activeStudent.hasCustomRatings || activeStudent.puzzleRating !== 1400 || activeStudent.fideId || tournamentsPlayed.length > 0))
      ? Number(activeStudent.puzzleRating)
      : 0;

    const ratingsBar = [
      { label: 'Classical', val: classicalVal },
      { label: 'Rapid', val: rapidVal },
      { label: 'Blitz', val: blitzVal },
      { label: 'Puzzles', val: puzzleVal }
    ];
    const maxElo = Math.max(2000, ...ratingsBar.map(r => r.val), 1200);
    const highestElo = Math.max(...ratingsBar.map(r => r.val));
    const storeCoaches = typeof store?.getCoaches === 'function' ? store.getCoaches() : (Array.isArray(store?.coaches) ? store.coaches : []);
    const coachList = String(realCoachName || '').split(',').map(x => x.trim()).filter(Boolean);
    const nameParts = String(activeStudent.name || 'Student').trim().split(/\s+/);
    const splitNameHtml = nameParts.length > 1
      ? `${escapeHtml(nameParts[0])} <span class="ui-page-title-muted">${escapeHtml(nameParts.slice(1).join(' '))}</span>`
      : escapeHtml(nameParts[0]);
    const coachesChipsHtml = (() => {
      if (coachList.length === 0) return '<span class="sp-caption">No coach assigned</span>';
      const maxVisible = 2;
      const renderChip = (cName, extraClass = '') => {
        const matched = storeCoaches.find(c => String(c?.name || '').trim().toLowerCase() === cName.toLowerCase());
        const avaHtml = matched?.photoUrl
          ? `<img src="${escapeHtml(matched.photoUrl)}" alt="${escapeHtml(cName)}" />`
          : escapeHtml(getInitials(cName));
        return `<span class="sp-coach-chip ${extraClass}" ${extraClass ? 'style="display:none;"' : ''}><span class="sp-coach-chip-ava">${avaHtml}</span><span>${escapeHtml(cName)}</span></span>`;
      };
      const visible = coachList.slice(0, maxVisible).map(n => renderChip(n)).join('');
      const hidden = coachList.slice(maxVisible).map(n => renderChip(n, 'is-extra-coach')).join('');
      const toggleBtn = coachList.length > maxVisible
        ? `<button type="button" id="sp-coaches-toggle" data-rest="${coachList.length - maxVisible}" data-expanded="0" class="sp-coaches-more-btn">+${coachList.length - maxVisible} more</button>`
        : '';
      return `${visible}${hidden}${toggleBtn}`;
    })();

    container.innerHTML = `
      <div class="ds-page sp-root">
        <div class="sp-back-row">
          <button type="button" id="stu-back-dir" class="sp-back-link">${Icon('chevron-left', { size: 15 })}<span>All Students</span></button>
          <span class="sp-breadcrumb-sep">/</span>
          <span>People</span>
          <span class="sp-breadcrumb-sep">/</span>
          <span>Student profile</span>
        </div>

        <!-- Single Profile Header Card (No duplicate name, no navy/checker hero) -->
        <section class="sp-header-card" aria-label="Student profile header">
          <div class="sp-header-top">
            <div class="sp-hero-identity">
              <div class="sp-avatar-circle">
                ${activeStudent.photoUrl
                  ? `<img src="${escapeHtml(activeStudent.photoUrl)}" alt="${escapeHtml(activeStudent.name)}" />`
                  : `<span>${escapeHtml(getInitials(activeStudent.name))}</span>`
                }
              </div>
              <div class="sp-hero-meta">
                <h1 class="sp-page-title">${splitNameHtml}</h1>
                <div class="sp-meta-strip">
                  <span>${escapeHtml(activeStudent.studentNo || 'NCU-STU')}</span>
                  <span>·</span>
                  <span>${escapeHtml((() => {
                    const enrs = Array.isArray(activeStudent.branchEnrollments) ? activeStudent.branchEnrollments : [];
                    if (enrs.length <= 1) return activeStudent.branchName || 'Main Academy';
                    return enrs.map(e => `${e.branchName || 'Branch'}${String(e.branchId) === String(activeStudent.branchId) ? ' (Home)' : ''}`).join(' · ');
                  })())}</span>
                  <span>·</span>
                  <span class="sp-status-dot-pill">
                    <span class="ui-status-dot ${totalBalance > 0 ? 'ui-status-dot--danger' : 'ui-status-dot--success'}"></span>
                    <span>${escapeHtml(totalBalance > 0 ? 'Fees Due' : 'Active')}</span>
                  </span>
                  <span>·</span>
                  <button type="button" class="ncu-open-rating-guide" style="background:none;border:none;padding:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline dotted;">${escapeHtml(`${(belt.title || belt.label || 'Rated').trim()} · NCU ${classicalVal}`)}</button>
                </div>
                <div class="sp-meta-strip">
                  <span>Batch: <strong>${escapeHtml(activeStudent.batch || 'Foundation')}</strong></span>
                  <span>·</span>
                  <span>Category: <strong>${escapeHtml(activeStudent.ageCategory || 'U12')}</strong></span>
                  <span>·</span>
                  <span>Daily: <strong>${dailyHours}h/day (${monthHours}h mo)</strong></span>
                </div>
                <div class="sp-coaches-row" id="sp-coaches-chips-wrap">
                  ${coachesChipsHtml}
                </div>
              </div>
            </div>

            <div class="sp-actions">
              <button type="button" id="stu-prof-export-pdf-btn" class="sp-btn" title="Export Student Performance, Attendance, Classes & Tournaments as PDF">${Icon('file-text', { size: 15 })}<span>Export PDF</span></button>
              ${canPreviewAsStudent ? `<button type="button" id="stu-prof-view-as-btn" class="sp-btn" title="Preview how this student sees the portal">${Icon('eye', { size: 15 })}<span>View as Student</span></button>` : ''}
              ${canChatParents ? `<button type="button" id="stu-prof-wa-report" class="sp-btn">${Icon('message-circle', { size: 15 })}<span>Message Parent</span></button>` : ''}
              ${canManageStudents ? `<button type="button" id="stu-prof-edit" class="sp-btn">${Icon(hasPaidProtection ? 'lock' : 'edit', { size: 15 })}<span>Edit Student</span></button>` : ''}
              ${canBillStudents ? `<button type="button" id="stu-prof-bill" class="sp-btn sp-btn-primary">${Icon('wallet', { size: 15 })}<span>Record Payment</span></button>` : ''}
              ${(isSuperAdminUser || canChatParents) ? `
                <div class="sp-more-wrap">
                  <button type="button" id="stu-more-actions-btn" class="sp-btn" aria-haspopup="menu" aria-expanded="false" aria-label="More student actions">
                    ${Icon('more-horizontal', { size: 16 })}<span>More</span>
                  </button>
                  <div id="stu-more-menu" class="sp-more-menu" role="menu">
                    ${isSuperAdminUser ? `<button type="button" id="stu-prof-promote-coach" class="sp-more-item" role="menuitem">${Icon('award', { size: 15 })}<span>${activeStudent.promotedToCoachId ? `Update Coach Rank (${escapeHtml(activeStudent.promotedCoachPost || 'Coach')})` : 'Promote to Coach'}</span></button>` : ''}
                    ${canChatParents ? `<button type="button" id="stu-prof-sms-report" class="sp-more-item" role="menuitem">${Icon('message-square', { size: 15 })}<span>Send SMS Report</span></button>` : ''}
                    ${isSuperAdminUser ? `<button type="button" id="stu-prof-delete" class="sp-more-item is-danger" role="menuitem">${Icon('trash', { size: 15 })}<span>Delete Student</span></button>` : ''}
                  </div>
                </div>
              ` : ''}
              ${isStudentReadOnlyMode ? `<span class="sp-status-dot-pill"><span class="ui-status-dot ui-status-dot--info"></span><span>Read-Only Attendance</span></span>` : ''}
            </div>
          </div>

          <!-- Compact Metric Stat Pills (Tournament Pts + Fees Paid / Monthly Hours) -->
          <div class="ui-pill-strip">
            <div class="ui-stat-pill">
              <span class="ui-stat-pill-icon">${Icon('trophy', { size: 15 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Tournament pts</span>
                <span class="ui-stat-pill-value">${activeStudent.tournamentPoints ?? 0} · ${pluralize(tournamentsPlayed.length, 'event', 'events')}</span>
              </span>
            </div>
            ${!isCoachView ? `
              <div class="ui-stat-pill">
                <span class="ui-stat-pill-icon">${Icon('wallet', { size: 15 })}</span>
                <span class="ui-stat-pill-meta">
                  <span class="ui-stat-pill-label">Fees paid</span>
                  <span class="ui-stat-pill-value">${formatCompactRs(totalPaid)} · ${totalBalance > 0 ? `${formatCompactRs(totalBalance)} due` : 'Settled'}</span>
                </span>
              </div>
            ` : `
              <div class="ui-stat-pill">
                <span class="ui-stat-pill-icon">${Icon('clock', { size: 15 })}</span>
                <span class="ui-stat-pill-meta">
                  <span class="ui-stat-pill-label">Monthly hours</span>
                  <span class="ui-stat-pill-value">${monthHours}h · ${monthPresentCount} ${monthPresentCount === 1 ? 'class' : 'classes'}</span>
                </span>
              </div>
            `}
            <div class="ui-stat-pill">
              <span class="ui-stat-pill-icon">${Icon('shield', { size: 15 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">FIDE ID</span>
                <span class="ui-stat-pill-value">${escapeHtml(activeStudent.fideId || 'Pending')}</span>
              </span>
            </div>
          </div>
        </section>

        <!-- Unified Segmented Control Tabs -->
        <nav class="sp-tabs-bar" aria-label="Student profile sections">
          <div class="ui-seg" role="tablist">
            ${[
              { id: 'overview', label: 'Overview', icon: 'layout-dashboard', count: 0 },
              ...(!isStudentReadOnlyMode ? [{ id: 'fees', label: 'Fees & Payments', icon: 'wallet', count: feeLedgerCount }] : []),
              { id: 'attendance', label: 'Attendance', icon: 'calendar-check', count: realTotalClasses },
              { id: 'skills', label: 'Skills & Level', icon: 'bar-chart-2', count: 0 },
              { id: 'tournaments', label: 'Tournaments', icon: 'trophy', count: tournamentsPlayed.length },
              ...(!isStudentReadOnlyMode ? [
                { id: 'contacts', label: 'Parents & Contacts', icon: 'phone', count: 0 },
                { id: 'notes', label: 'Notes', icon: 'file-text', count: 0 }
              ] : [])
            ].map(t => `
              <button
                type="button"
                role="tab"
                aria-selected="${activeProfileTab === t.id ? 'true' : 'false'}"
                class="ui-seg-btn stu-prof-tab ${activeProfileTab === t.id ? 'is-active' : ''}"
                data-ptab="${t.id}"
                style="display:inline-flex;align-items:center;gap:6px;min-height:36px;"
              >
                ${Icon(t.icon, { size: 14 })}
                <span>${t.label}</span>
                ${t.count > 0 ? `<span class="sp-tab-count">${t.count}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </nav>

        ${activeProfileTab === 'overview' ? `
          <div class="sp-grid-12">
            <!-- Row 1: Attendance Warm Gradient + Fee Green Gradient + ELO Vertical Bars -->
            <div class="sp-overview-hero-grid ${isCoachView ? 'is-coach-two-col' : ''}">
              <!-- Attendance: Warm gradient card -->
              <section class="ui-feature-card ui-feature-card--warm" aria-label="Class attendance overview">
                <div class="ui-feature-head">
                  <span class="ui-feature-label">Class attendance</span>
                  <span class="ui-feature-pill">${realTotalClasses > 0 ? `${realPresentClasses}/${realTotalClasses} classes` : `${monthHours}h mo`}</span>
                </div>
                <div class="ui-feature-metric">
                  <span class="ui-feature-metric-num">${attPct}</span>
                  <span class="ui-feature-metric-unit">%</span>
                </div>
                <div class="ui-feature-foot">
                  <div class="ui-feature-caption">
                    <span>${pluralize(realPresentClasses, 'day', 'days')} present · ${pluralize(realAbsentClasses, 'day', 'days')} absent</span>
                    <span>${monthHours}h this mo</span>
                  </div>
                  <div class="ui-feature-dashes" aria-hidden="true">
                    ${Array.from({ length: 10 }, (_, idx) => `<span class="ui-feature-dash ${(idx + 1) <= Math.round(attPct / 10) ? 'is-filled' : ''}"></span>`).join('')}
                  </div>
                </div>
              </section>

              ${!isCoachView ? `
                <!-- Fee status: Green gradient card -->
                <section class="ui-feature-card ui-feature-card--green" aria-label="Monthly fee settlement breakdown">
                  <div class="ui-feature-head">
                    <span class="ui-feature-label">Fee status (${curYr})</span>
                    <span class="ui-feature-pill">${dueMoCount > 0 ? `${dueMoCount} Due` : 'Settled'}</span>
                  </div>
                  <div class="ui-feature-metric">
                    <span class="ui-feature-metric-num">${feePct}</span>
                    <span class="ui-feature-metric-unit">%</span>
                  </div>
                  <div class="ui-feature-foot">
                    <div class="ui-feature-caption">
                      <span>${paidMoCount} Paid · ${freeMoCount} NCU CHILDS · ${dueMoCount} Due</span>
                      ${frozenMoCount > 0 ? `<span>${frozenMoCount} Frozen</span>` : `<span>${totalElapsedMo} mos tracked</span>`}
                    </div>
                    <div class="ui-feature-bar">
                      <div class="ui-feature-bar-fill" style="width:${Math.min(100, Math.max(4, feePct))}%;"></div>
                    </div>
                  </div>
                </section>
              ` : ''}

              <!-- NCU Rating Breakdown: Tall rounded vertical bars like usage chart -->
              <section class="sp-card sp-elo-card" aria-label="NCU rating breakdown">
                <div class="sp-card-header">
                  <div class="sp-card-title-group">
                    <h3 class="sp-section-title">NCU ratings</h3>
                    <p class="sp-caption">${trnMaxPts > 0 ? `Score rate: ${winRatePct}% (${pluralize(tournamentsPlayed.length, 'event', 'events')})` : 'Started at 1200 · NCU Member Rating'}</p>
                  </div>
                  <button type="button" class="sp-tooltip-trigger ncu-open-rating-guide" title="Click for NCU Rating calculation & FIDE guide" aria-label="Explain NCU and FIDE ratings">
                    ${Icon('info', { size: 14 })}
                  </button>
                </div>
                <div class="ui-bar-chart" style="height:172px;">
                  ${ratingsBar.map(rb => {
                    const pctH = rb.val > 0 ? Math.max(22, Math.min(100, Math.round((rb.val / maxElo) * 100))) : 16;
                    const isPeak = rb.val > 0 && rb.val === highestElo;
                    return `
                      <div class="ui-bar-col">
                        <div class="ui-bar-track" style="height:126px;" title="${escapeHtml(`${rb.label}: ${rb.val > 0 ? rb.val : 'Unrated'}`)}">
                          <div class="ui-bar-fill ${isPeak ? 'is-active' : ''}" style="height:${pctH}%;"></div>
                        </div>
                        <span class="ui-bar-lbl">${escapeHtml(rb.label)}</span>
                        <span class="ui-bar-lbl" style="color:var(--text-primary);font-weight:600;">${rb.val > 0 ? rb.val : '—'}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </section>
            </div>

            <!-- Row 2: Monthly Fee Tracker (Joined Onward + Freeze Ice + Add Previous Month) -->
            ${!isStudentReadOnlyMode ? FeeTracker({
              monthCells,
              enrolledLabel,
              curYr,
              monthlyFee: baseMonthlyFee,
              paidCount: paidMoCount,
              freeCount: freeMoCount,
              frozenCount: frozenMoCount,
              dueCount: dueMoCount,
              totalPaidAmount: annualPaidTotal
            }) : ''}

            <!-- Row 3: NCU & FIDE Rating Progression & Monthly Attendance Charts -->
            <section class="sp-card sp-col-6" aria-label="NCU and FIDE rating progression">
              <div class="sp-card-header">
                <div class="sp-card-title-group">
                  <h3 class="sp-section-title">${Icon('trending-up', { size: 17 })}<span>NCU &amp; FIDE Rating Progression</span></h3>
                  <p class="sp-caption">NCU rating trajectory across recorded NCU &amp; online tournaments</p>
                </div>
                ${StatusChip({ status: 'Paid', label: `NCU ${classicalVal}` })}
              </div>
              ${RatingChart({ student: activeStudent, tournamentsPlayed })}
            </section>

            <section class="sp-card sp-col-6" aria-label="Monthly attendance chart">
              <div class="sp-card-header">
                <div class="sp-card-title-group">
                  <h3 class="sp-section-title">${Icon('calendar-check', { size: 17 })}<span>Monthly Attendance</span></h3>
                  <p class="sp-caption">Recorded participation vs 90% target benchmark</p>
                </div>
                ${StatusChip({ status: attVis.val >= 90 ? 'Paid' : realTotalClasses === 0 ? 'Neutral' : 'Due', label: `${attVis.val}% Overall` })}
              </div>
              ${AttendanceChart({ stuSessions, monthlyBreakdown: stuMonthlyBreakdown, dailyHours })}
            </section>

            <!-- Row 4: Achievements -->
            <section class="sp-card sp-col-12" aria-label="Achievements and titles">
              <div class="sp-card-header">
                <div class="sp-card-title-group">
                  <h3 class="sp-section-title">${Icon('award', { size: 17 })}<span>Achievements, Medals &amp; Titles${achievements.length > 0 ? ` (${achievements.length})` : ''}</span></h3>
                  <p class="sp-caption">Synced from tournaments and coach awards</p>
                </div>
                ${canManageStudents ? `
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <input id="stu-new-ach-input" class="sp-input" placeholder="Award new achievement..." style="width:220px;min-height:34px;padding:4px 10px;" />
                    <button type="button" id="stu-add-ach-btn" class="sp-btn sp-btn-sm sp-btn-primary">${Icon('plus', { size: 14 })}<span>Add</span></button>
                  </div>
                ` : ''}
              </div>
              ${achievements.length === 0 ? EmptyState({
                icon: 'award',
                title: 'No achievements recorded yet',
                description: 'Add a medal or title above, or log results in Tournaments & Pairings.'
              }) : `
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  ${achievements.map(a => StatusChip({ status: 'Paid', label: a })).join('')}
                </div>
              `}
            </section>
          </div>
        ` : ''}

        ${activeProfileTab === 'fees' ? `
          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('calendar-check', { size: 17 })}<span>Monthly Branch Fee Status</span></h3>
                <p class="sp-caption">
                  Monthly Fee: <strong>${formatCompactRs(baseMonthlyFee)}</strong> ·
                  Times Paid: <strong>${feePayments.length + stuOrders.length}</strong> ·
                  Total Paid: <strong style="color:var(--sp-paid);">${formatCompactRs(totalPaid)}</strong> ·
                  Last Paid: <strong>${activeStudent.lastFeePaidDate ? formatConsistentDate(activeStudent.lastFeePaidDate) : 'Not recorded'}</strong>
                </p>
              </div>
              <button id="stu-prof-fee-toggle" type="button" class="sp-btn sp-btn-sm ${isMonthlyDue ? 'sp-btn-primary' : ''}">
                ${Icon(isMonthlyDue ? 'check' : 'lock', { size: 14 })}
                <span>${isMonthlyDue ? 'Mark Monthly Fee Paid' : 'Paid (Click to Mark Due)'}</span>
              </button>
            </div>
            ${feePayments.length === 0 ? EmptyState({
              icon: 'wallet',
              title: 'No monthly fee entries recorded yet',
              description: 'Mark this month paid above or click any month cell inside Overview -> Monthly Fee Tracker.'
            }) : `
              <div class="ds-table-wrap">
                <table class="ds-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Date Paid</th>
                      <th>Method</th>
                      <th class="is-num">Amount Paid</th>
                      <th class="is-num">Invoice</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${feePayments.map((fp, fpIdx) => `
                      <tr>
                        <td data-label="Month" class="ds-num" style="font-weight:700;">${escapeHtml(fp.month || '-')}</td>
                        <td data-label="Date Paid" class="sp-caption">${formatConsistentDate(fp.date)}</td>
                        <td data-label="Method">${escapeHtml(fp.method || 'Cash')}</td>
                        <td data-label="Amount Paid" class="is-num" style="font-weight:700;color:var(--sp-paid);">${formatCompactRs(fp.amount || 0)}</td>
                        <td data-label="Invoice" class="is-num">
                          <button type="button" class="sp-btn sp-btn-sm stu-mfee-print" data-fp-idx="${fpIdx}">${Icon('printer', { size: 13 })}<span>Invoice</span></button>
                          <button type="button" class="sp-btn sp-btn-sm stu-mfee-wa" data-fp-idx="${fpIdx}" title="Send WhatsApp Receipt" aria-label="Send WhatsApp Receipt">${Icon('message-circle', { size: 14 })}</button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>

          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('receipt', { size: 17 })}<span>POS Fee Receipts &amp; Invoices</span></h3>
                <p class="sp-caption">Monthly fee: ${formatCompactRs(baseMonthlyFee)} · Balance due: ${formatCompactRs(totalBalance)}</p>
              </div>
              <button type="button" id="stu-prof-bill-tab" class="sp-btn sp-btn-primary sp-btn-sm">${Icon('plus', { size: 14 })}<span>New Fee Payment</span></button>
            </div>
            ${stuOrders.length === 0 ? EmptyState({
              icon: 'receipt',
              title: 'No fee receipts yet',
              description: 'Bill monthly class fees or tournament entries from POS.',
              ctaId: 'stu-empty-pos-cta',
              ctaLabel: 'Open POS Billing'
            }) : `
              <div class="ds-table-wrap">
                <table class="ds-table">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Date</th>
                      <th>Method</th>
                      <th class="is-num">Total</th>
                      <th>Status</th>
                      <th class="is-num">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${stuOrders.map(o => `
                      <tr>
                        <td data-label="Invoice" class="ds-num" style="font-weight:600;">#${escapeHtml(o.invoiceNumber)}</td>
                        <td data-label="Date" class="sp-caption">${formatConsistentDate(o.date || o.createdAt)}</td>
                        <td data-label="Method">${escapeHtml(o.paymentMethod || 'Cash')}</td>
                        <td data-label="Total" class="is-num" style="font-weight:600;">${formatCompactRs(o.grandTotal || 0)}</td>
                        <td data-label="Status">${StatusChip({ status: (o.balancePayment || 0) > 0 ? 'Due' : 'Paid', label: o.paymentStatus || 'Paid' })}</td>
                        <td data-label="Actions" class="is-num">
                          <button type="button" class="sp-btn sp-btn-sm stu-view-inv" data-oid="${escapeHtml(o.id)}">${Icon('eye', { size: 14 })}<span>Invoice</span></button>
                          <button type="button" class="sp-btn sp-btn-sm stu-wa-inv" data-oid="${escapeHtml(o.id)}" title="Send WhatsApp Receipt" aria-label="Send WhatsApp Receipt">${Icon('message-circle', { size: 14 })}</button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        ` : ''}

        ${activeProfileTab === 'attendance' ? `
          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('clock', { size: 17 })}<span>Daily Class Hours &amp; Monthly Total</span></h3>
                <p class="sp-caption">${canManageStudents ? 'Default class duration is 2 hours per day. Edit below to update monthly total hours.' : `Logged duration: ${dailyHours} hours per day (Admin managed).`}</p>
              </div>
              <span class="sp-hours-pill">${monthHours}h${monthTargetHours > 0 ? ` / ${monthTargetHours}h target` : ''} (${currentMonthYm}) · ${monthPresentCount} ${monthPresentCount === 1 ? 'day' : 'days'}</span>
            </div>
            ${canManageStudents ? `
              <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;">
                <div class="sp-field" style="width:180px;">
                  <label for="stu-att-daily-hours">Hours Per Day</label>
                  <input id="stu-att-daily-hours" type="number" min="0.5" max="12" step="0.5" class="sp-input" value="${dailyHours}" />
                </div>
                <button type="button" id="stu-save-hours-btn" class="sp-btn sp-btn-primary">${Icon('check', { size: 15 })}<span>Save Daily Hours</span></button>
                <div class="sp-caption" style="padding-bottom:10px;">
                  Total Hours This Month: <strong>${monthHours} hrs</strong> · All-Time Logged: <strong>${stuAtt.totalHours} hrs</strong>
                </div>
              </div>
            ` : `
              <div class="sp-caption">
                Hours Per Day: <strong>${dailyHours} hrs/day</strong> · Total Hours This Month: <strong>${monthHours} hrs</strong> · All-Time Logged: <strong>${stuAtt.totalHours} hrs</strong>
              </div>
            `}
          </div>

          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('calendar-check', { size: 17 })}<span>Attendance History &amp; Monthly Class Analytics</span></h3>
                <p class="sp-caption">Attended ${realPresentClasses} of ${realTotalClasses} classes happened in tracked months (${attVis.val}% · ${stuAtt.totalHours} hrs total)</p>
              </div>
            </div>
            ${AttendanceChart({ stuSessions, monthlyBreakdown: stuMonthlyBreakdown, dailyHours })}
            ${stuMonthlyBreakdown.length > 0 ? `
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-top:8px;">
                ${[...stuMonthlyBreakdown].reverse().map(mb => `
                  <div style="padding:12px 14px;border-radius:var(--radius-row);background:var(--surface-raised);display:flex;flex-direction:column;gap:4px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <strong style="font-size:13.5px;color:var(--sp-text);">${escapeHtml(mb.monthLabel)}</strong>
                      ${StatusChip({ status: mb.pct >= 90 ? 'Paid' : mb.pct >= 60 ? 'Free' : 'Due', label: `${mb.pct}%` })}
                    </div>
                    <div class="sp-caption">
                      Attended <strong>${mb.attendedCount}</strong> of <strong>${mb.totalClassesInMonth}</strong> ${mb.totalClassesInMonth === 1 ? 'class' : 'classes'} · <strong>${mb.hours}h</strong>${mb.targetHours > 0 ? ` / <strong>${mb.targetHours}h target</strong>` : ''}
                    </div>
                    ${mb.specialCount > 0 ? `<div class="sp-caption" style="color:var(--sp-free);">Includes ${mb.specialCount} Special ${mb.specialCount === 1 ? 'Class' : 'Classes'}</div>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}
            ${stuSessions.length > 0 ? `
              <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
                ${stuSessions.slice(0, 24).map(s => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:var(--radius-row);background:var(--surface-raised);font-size:14px;">
                    <div>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <strong style="color:var(--sp-text);">${escapeHtml(s.topic)}</strong>
                        ${s.isSpecialClass ? `<span style="font-size:13px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--info-soft);color:var(--info);">Special Class</span>` : ''}
                      </div>
                      <div class="sp-caption">${formatConsistentDate(s.date)} · ${escapeHtml(s.branchName)}${s.present ? ` · ${s.hours}h` : ''}</div>
                    </div>
                    ${StatusChip({ status: s.present ? 'Paid' : 'Due', label: s.status })}
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${activeProfileTab === 'tournaments' ? `
          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('trophy', { size: 17 })}<span>Tournaments Played${tournamentsPlayed.length > 0 ? ` (${tournamentsPlayed.length})` : ''}</span></h3>
                <p class="sp-caption">Cumulative score: ${activeStudent.tournamentPoints ?? 0} points · Academy &amp; FIDE-rated events</p>
              </div>
              ${canManageStudents ? `
                <button type="button" id="stu-sync-fide-btn" class="sp-btn sp-btn-sm" title="Fetch official FIDE rating and rated tournaments">
                  ${Icon('refresh', { size: 14 })}<span>Sync from FIDE</span>
                </button>
              ` : ''}
            </div>
            ${tournamentsPlayed.length === 0 ? EmptyState({
              icon: 'trophy',
              title: 'No tournaments played yet',
              description: canManageStudents ? 'Enroll this student in Tournaments & Pairings to track results automatically.' : 'Tournament results recorded by administration appear here.',
              ...(canManageStudents ? { ctaId: 'stu-empty-trn-cta', ctaLabel: 'Add tournament' } : {})
            }) : `
              <div class="ds-table-wrap">
                <table class="ds-table">
                  <thead>
                    <tr>
                      <th>Tournament</th>
                      <th>Date</th>
                      <th class="is-num">Points</th>
                      <th class="is-num">Rank</th>
                      <th>Achievement</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tournamentsPlayed.map(tp => `
                      <tr>
                        <td data-label="Tournament" style="font-weight:600;">${escapeHtml(tp.tournamentName)}</td>
                        <td data-label="Date" class="sp-caption">${formatConsistentDate(tp.date)}</td>
                        <td data-label="Points" class="is-num" style="font-weight:600;color:var(--text-primary);">${tp.points}</td>
                        <td data-label="Rank" class="is-num">${tp.rank ? `#${tp.rank}` : '-'}</td>
                        <td data-label="Achievement">${tp.achievement ? StatusChip({ status: 'Paid', label: tp.achievement }) : '-'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        ` : ''}

        ${activeProfileTab === 'contacts' ? `
          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('phone', { size: 17 })}<span>Parent &amp; Guardian Contacts</span></h3>
                <p class="sp-caption">Used for WhatsApp &amp; SMS receipts and attendance alerts</p>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px;">
              <div><div class="sp-caption">Parent / Guardian</div><div class="sp-body" style="font-weight:600;margin-top:4px;">${escapeHtml(activeStudent.parentName || 'Not specified')}</div></div>
              <div><div class="sp-caption">Primary Phone</div><div class="sp-body" style="font-weight:600;margin-top:4px;">${escapeHtml(activeStudent.parentPhone || activeStudent.phone || 'Not specified')}</div></div>
              <div><div class="sp-caption">WhatsApp Number</div><div class="sp-body" style="font-weight:600;margin-top:4px;color:var(--sp-paid);">${escapeHtml(activeStudent.whatsappPhone || activeStudent.parentPhone || 'Not specified')}</div></div>
              <div><div class="sp-caption">Residential Address</div><div class="sp-body" style="font-weight:500;margin-top:4px;">${escapeHtml(activeStudent.address || 'Not specified')}</div></div>
            </div>
          </div>
        ` : ''}

        ${activeProfileTab === 'skills' ? `
          <div id="stu-prof-skills-host"></div>
        ` : ''}

        ${activeProfileTab === 'notes' ? `
          <div class="sp-card">
            <div class="sp-card-header">
              <div class="sp-card-title-group">
                <h3 class="sp-section-title">${Icon('file-text', { size: 17 })}<span>Coach &amp; Academy Notes</span></h3>
                <p class="sp-caption">Private training observations and remarks</p>
              </div>
            </div>
            <textarea id="stu-notes-area" class="ds-textarea" placeholder="Add training notes, opening repertoire focus, or parent follow-up remarks...">${escapeHtml(activeStudent.notes || '')}</textarea>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" id="stu-save-notes-btn" class="sp-btn sp-btn-primary sp-btn-sm">Save Notes</button>
            </div>
          </div>
        ` : ''}

        ${activeProfileTab !== 'skills' ? renderStudentSkillFooterBarHtml(activeStudent) : ''}

        <!-- Mobile Sticky Bottom Action Bar -->
        ${!isStudentReadOnlyMode ? `
          <div class="sp-mob-sticky-bar" role="region" aria-label="Student quick actions">
            ${canChatParents ? `<button type="button" class="sp-btn sp-mob-act-wa" style="min-height:44px;flex:1;">${Icon('message-circle', { size: 16 })}<span>Message</span></button>` : ''}
            ${canManageStudents ? `<button type="button" class="sp-btn sp-mob-act-edit" style="min-height:44px;flex:1;">${Icon(hasPaidProtection ? 'lock' : 'edit', { size: 16 })}<span>Edit</span></button>` : ''}
            ${isSuperAdminUser ? `<button type="button" class="sp-btn sp-mob-act-del" aria-label="Delete Student" title="Delete Student" style="min-width:44px;min-height:44px;padding:0 12px;color:var(--danger);background:transparent;">${Icon('trash', { size: 16 })}</button>` : ''}
            ${canBillStudents ? `<button type="button" class="sp-btn sp-btn-primary sp-mob-act-bill" style="min-height:44px;flex:1.25;">${Icon('wallet', { size: 16 })}<span>Record Payment</span></button>` : ''}
          </div>
        ` : ''}
        <style>
          .sp-mob-sticky-bar { display: none; }
          @media (max-width: 768px) {
            .sp-mob-sticky-bar {
              position: fixed;
              left: 12px;
              right: 12px;
              bottom: 84px;
              z-index: 950;
              display: flex;
              align-items: center;
              gap: 8px;
              padding: 8px;
              border-radius: var(--radius-pill);
              background: var(--surface);
              box-shadow: var(--shadow-float);
            }
          }
        </style>
      </div>
    `;

    container.querySelector('.sp-mob-act-wa')?.addEventListener('click', () => container.querySelector('#stu-prof-wa-report')?.click());
    container.querySelector('.sp-mob-act-edit')?.addEventListener('click', () => container.querySelector('#stu-prof-edit')?.click());
    container.querySelector('.sp-mob-act-del')?.addEventListener('click', () => container.querySelector('#stu-prof-delete')?.click());
    container.querySelector('.sp-mob-act-bill')?.addEventListener('click', () => container.querySelector('#stu-prof-bill')?.click());

    container.querySelector('#stu-more-actions-btn')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const menu = container.querySelector('#stu-more-menu');
      const btn = ev.currentTarget;
      if (!menu) return;
      const next = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', next);
      btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    });
    container.addEventListener('click', (ev) => {
      if (ev.target?.closest?.('.sp-more-wrap')) return;
      const menu = container.querySelector('#stu-more-menu');
      const btn = container.querySelector('#stu-more-actions-btn');
      if (menu?.classList.contains('is-open')) {
        menu.classList.remove('is-open');
        btn?.setAttribute('aria-expanded', 'false');
      }
    });

    container.querySelector('#stu-back-dir')?.addEventListener('click', () => {
      activeStudentId = null;
      renderCustomersView(container, store, switchTab);
    });
    container.querySelectorAll('.ncu-open-rating-guide').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openNcuRatingModal(activeStudent, store);
      });
    });
    container.querySelector('#sp-coaches-toggle')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget;
      const expanded = btn.dataset.expanded === '1';
      container.querySelectorAll('.sp-coach-chip.is-extra-coach').forEach((chip) => {
        chip.style.display = expanded ? 'none' : 'inline-flex';
      });
      btn.dataset.expanded = expanded ? '0' : '1';
      btn.textContent = expanded ? `+${btn.dataset.rest || ''} more` : 'Show less';
    });
    container.querySelectorAll('.stu-prof-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        activeProfileTab = tab.dataset.ptab;
        renderCustomersView(container, store, switchTab);
      });
    });
    container.querySelectorAll('.ncu-jump-skills-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeProfileTab = 'skills';
        renderCustomersView(container, store, switchTab);
      });
    });
    const skillsHost = container.querySelector('#stu-prof-skills-host');
    if (skillsHost) {
      mountStudentSkillAnalytics(skillsHost, store, activeStudent, {
        forceReadOnly: false
      });
    }
    container.querySelector('#stu-prof-edit')?.addEventListener('click', () => {
      if (!canManageStudents) return;
      const openDrawer = () => {
        editingStudentId = activeStudent.id;
        showStudentDrawer = true;
        activeStudentId = null;
        renderCustomersView(container, store, switchTab);
      };
      if (hasPaidProtection) {
        requirePinThen(
          'Unlock Paid Student Profile',
          'Paid fee records exist on this profile. Enter PIN (1234) to edit student details.',
          openDrawer
        );
      } else {
        openDrawer();
      }
    });
    container.querySelector('#stu-prof-promote-coach')?.addEventListener('click', () => {
      if (!isSuperAdminUser) return;
      const branchesList = Array.isArray(store.branches) ? store.branches : [];
      const backdrop = document.createElement('div');
      backdrop.style.cssText = 'position:fixed;inset:0;z-index:99995;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
      backdrop.innerHTML = `
        <div class="ds-card" role="dialog" aria-modal="true" style="width:100%;max-width:460px;padding:20px;border-radius:18px;background:var(--ds-surface);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div>
              <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">Promote Student to Coach</h3>
              <p class="ds-caption" style="margin:2px 0 0;"><strong>${escapeHtml(activeStudent.name)}</strong> keeps all student history &amp; gains a linked Coach profile.</p>
            </div>
            <button type="button" id="pm-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Coaching Rank / Post *</label>
            <select id="pm-post" class="ds-select">
              ${['Junior Coach', 'Assistant Coach', 'FIDE Coach', 'Senior Coach', 'Head Coach'].map(r => `<option value="${r}" ${activeStudent.promotedCoachPost === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch</label>
              <select id="pm-branch" class="ds-select">
                ${branchesList.map(b => `<option value="${escapeHtml(b.id)}" ${String(activeStudent.branchId) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Custom Daily Rate (Rs.)</label>
              <input id="pm-rate" type="number" min="0" step="50" class="ds-input ds-num" value="0" placeholder="e.g. 150 or 300" />
            </div>
          </div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;padding:8px 10px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="pm-senior" /><span>♛ Also Senior Player</span></label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="pm-teacher" /><span>🎓 Also NCU Teacher</span></label>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" id="pm-cancel" class="ds-btn ds-btn-secondary">Cancel</button>
            <button type="button" id="pm-save" class="ds-btn ds-btn-primary">${Icon('award', { size: 15 })}<span>Confirm Promotion</span></button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
      const close = () => backdrop.remove();
      backdrop.addEventListener('click', (ev) => { if (ev.target === backdrop) close(); });
      backdrop.querySelector('#pm-close')?.addEventListener('click', close);
      backdrop.querySelector('#pm-cancel')?.addEventListener('click', close);
      backdrop.querySelector('#pm-save')?.addEventListener('click', () => {
        const post = backdrop.querySelector('#pm-post')?.value || 'Junior Coach';
        const branchId = backdrop.querySelector('#pm-branch')?.value || activeStudent.branchId;
        const rateRaw = backdrop.querySelector('#pm-rate')?.value;
        const res = store.promoteStudentToCoach?.(activeStudent.id, {
          post,
          branchId,
          dailyRateLkr: rateRaw !== '' && rateRaw !== undefined ? Math.max(0, Number(rateRaw) || 0) : 0,
          isSeniorPlayer: Boolean(backdrop.querySelector('#pm-senior')?.checked),
          isNcuTeacher: Boolean(backdrop.querySelector('#pm-teacher')?.checked)
        });
        close();
        if (res?.coach) {
          showToast(`Promoted "${activeStudent.name}" to ${post} (Rs. ${Math.max(0, Number(rateRaw) || 0)}/day)!`, 'success');
          renderCustomersView(container, store, switchTab);
        }
      });
    });

    container.querySelector('#stu-prof-view-as-btn')?.addEventListener('click', () => {
      if (!canPreviewAsStudent) return;
      store.setViewAsPreview?.({ mode: 'student', studentId: activeStudent.id, name: activeStudent.name });
      showToast(`Previewing Student Portal as "${activeStudent.name}".`, 'info');
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('student_portal');
      else if (typeof switchTab === 'function') switchTab('student_portal');
    });
    container.querySelector('#stu-prof-delete')?.addEventListener('click', () => {
      openDeleteStudentConfirm(activeStudent);
    });
    container.querySelector('#stu-prof-export-pdf-btn')?.addEventListener('click', async () => {
      const m = await import('../utils/academyExports.js');
      m.exportStudentFullReportPdf(activeStudent, store);
    });
    container.querySelector('#stu-save-hours-btn')?.addEventListener('click', () => {
      if (!canManageStudents) return;
      const nextHrs = Math.max(0.5, Number(container.querySelector('#stu-att-daily-hours')?.value) || 2);
      const applyHours = () => {
        store.saveStudent({ ...activeStudent, hoursPerDay: nextHrs });
        showToast(`Updated daily class duration to ${nextHrs} hrs/day for ${activeStudent.name}.`, 'success');
        renderCustomersView(container, store, switchTab);
      };
      if (hasPaidProtection) {
        requirePinThen(
          'Unlock Paid Student Profile',
          'Paid fee records exist on this profile. Enter PIN (1234) to update daily class hours.',
          applyHours
        );
      } else {
        applyHours();
      }
    });

    const openPosBill = () => {
      if (!canBillStudents) return;
      const draft = store.getPosDraft();
      draft.cxName = activeStudent.name;
      draft.cxPhone = activeStudent.whatsappPhone || activeStudent.parentPhone || activeStudent.phone || '';
      draft.cxAddress = activeStudent.address || '';
      draft.activeCustomerRecord = activeStudent;
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('shop_pos');
      else if (typeof switchTab === 'function') switchTab('shop_pos');
    };
    container.querySelector('#stu-prof-bill')?.addEventListener('click', openPosBill);
    container.querySelector('#stu-prof-bill-tab')?.addEventListener('click', openPosBill);
    container.querySelector('#stu-empty-pos-cta')?.addEventListener('click', openPosBill);
    container.querySelector('#stu-empty-trn-cta')?.addEventListener('click', () => {
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('tournaments');
      else if (typeof switchTab === 'function') switchTab('tournaments');
    });

    container.querySelector('#sp-add-prev-month-btn')?.addEventListener('click', openAddPreviousMonthModal);
    container.querySelectorAll('.sp-month-cell-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        const cell = monthCells[Number(btn.dataset.monthIdx)] || monthCells.find(c => c.ym === btn.dataset.ym);
        if (cell) openMonthFeePopover(cell);
      });
    });

    container.querySelectorAll('.sp-chart-hover-dot, .sp-chart-hover-bar').forEach(el => {
      const showTip = () => {
        const tip = container.querySelector(`#${el.dataset.target}`);
        if (!tip) return;
        tip.textContent = el.dataset.tip || '';
        tip.classList.add('is-visible');
      };
      const hideTip = () => {
        const tip = container.querySelector(`#${el.dataset.target}`);
        if (tip) tip.classList.remove('is-visible');
      };
      el.addEventListener('mouseenter', showTip);
      el.addEventListener('focus', showTip);
      el.addEventListener('mouseleave', hideTip);
      el.addEventListener('blur', hideTip);
    });

    container.querySelector('#stu-prof-fee-toggle')?.addEventListener('click', () => {
      if ((!canManageStudents && !canBillStudents) || typeof store.setStudentMonthlyFeeStatus !== 'function') return;
      const nextStatus = activeStudent.feeStatus === 'Due' ? 'Paid' : 'Due';
      const applyToggle = () => {
        const res = store.setStudentMonthlyFeeStatus(activeStudent.id, nextStatus);
        showToast(nextStatus === 'Paid' ? `Monthly fee marked Paid for ${activeStudent.name}.` : `Monthly fee marked Due for ${activeStudent.name}.`, nextStatus === 'Paid' ? 'success' : 'info');
        renderCustomersView(container, store, switchTab);
        if (nextStatus === 'Paid' && res?.order) openInvoiceModal(res.order, store);
      };
      if (!isMonthlyDue && nextStatus === 'Due') {
        requirePinThen(
          'Confirm Reverting Paid Fee',
          'This monthly fee is currently marked Paid. Enter PIN (1234) to revert it to Due.',
          applyToggle
        );
      } else {
        applyToggle();
      }
    });

    container.querySelectorAll('.stu-mfee-print').forEach(btn => {
      btn.addEventListener('click', () => {
        const fp = feePayments[Number(btn.dataset.fpIdx)];
        const ord = store.getOrCreateMonthlyFeeOrder?.(activeStudent.id, fp);
        if (ord) openInvoiceModal(ord, store);
      });
    });
    container.querySelectorAll('.stu-mfee-wa').forEach(btn => {
      btn.addEventListener('click', () => {
        const fp = feePayments[Number(btn.dataset.fpIdx)];
        if (!fp) return;
        const dtStr = fp.date ? formatConsistentDate(fp.date) : '';
        sendWhatsAppToStudent(activeStudent, `*NINTAVUR CHESS UNION — FEE RECEIPT*\nStudent: *${activeStudent.name}* (${activeStudent.studentNo || ''})\nMonth: *${fp.month || '-'}*\nAmount Paid: *${formatCompactRs(fp.amount || 0)}*\nPaid On: ${dtStr}\nMethod: ${fp.method || 'Cash'}\nStatus: *PAID*`);
      });
    });
    container.querySelector('#stu-prof-wa-report')?.addEventListener('click', () => {
      if (!canChatParents) return;
      sendWhatsAppToStudent(activeStudent, buildStudentProgressReportMessage(activeStudent, store));
    });
    container.querySelector('#stu-prof-sms-report')?.addEventListener('click', () => {
      if (!canChatParents) return;
      sendSmsToStudent(activeStudent, buildStudentProgressReportMessage(activeStudent, store));
    });
    container.querySelector('#stu-add-ach-btn')?.addEventListener('click', () => {
      if (!canManageStudents) return;
      const val = container.querySelector('#stu-new-ach-input')?.value?.trim();
      if (!val) return showToast('Enter an achievement title.', 'error');
      const next = [...(activeStudent.achievements || []), val];
      store.saveStudent({ ...activeStudent, achievements: next });
      showToast('Achievement added to student profile.', 'success');
      renderCustomersView(container, store, switchTab);
    });
    container.querySelector('#stu-sync-fide-btn')?.addEventListener('click', triggerFideSync);
    container.querySelector('#stu-chart-sync-fide')?.addEventListener('click', triggerFideSync);
    container.querySelector('#stu-save-notes-btn')?.addEventListener('click', () => {
      if (!canManageStudents) return;
      const notes = container.querySelector('#stu-notes-area')?.value || '';
      store.saveStudent({ ...activeStudent, notes });
      showToast('Student notes saved.', 'success');
    });
    container.querySelectorAll('.stu-view-inv').forEach(btn => {
      btn.addEventListener('click', () => {
        const ord = orders.find(o => o.id === btn.dataset.oid);
        if (ord) openInvoiceModal(ord, store);
      });
    });
    container.querySelectorAll('.stu-wa-inv').forEach(btn => {
      btn.addEventListener('click', () => {
        const ord = orders.find(o => o.id === btn.dataset.oid);
        if (ord) sendWhatsAppToStudent(activeStudent, `NINTAVUR CHESS UNION\nReceipt #${ord.invoiceNumber}\nAmount: ${formatCompactRs(ord.grandTotal || 0)}\nThank you!`);
      });
    });
    return;
  }

  // ==========================================================================
  // 2. STUDENTS DIRECTORY VIEW (Reference SaaS Table + Cards + Drawer)
  // ==========================================================================
  const filtered = students.filter(s => {
    const q = searchQuery.trim().toLowerCase();
    const digitsQ = q.replace(/\D/g, '');
    const altDigitsQ = digitsQ.startsWith('0') && digitsQ.length > 1 ? digitsQ.slice(1) : digitsQ;
    const phoneHaystack = `${s.phone || ''} ${s.parentPhone || ''} ${s.whatsappPhone || ''}`;
    const phoneDigits = phoneHaystack.replace(/\D/g, '');
    const textHaystack = `${s.name || ''} ${s.studentNo || ''} ${s.fideId || ''} ${s.parentName || ''} ${s.email || ''} ${phoneHaystack}`.toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const matchesQ = !q ||
      tokens.every(tok => textHaystack.includes(tok)) ||
      (digitsQ.length >= 2 && (phoneDigits.includes(digitsQ) || (altDigitsQ && phoneDigits.includes(altDigitsQ))));
    const matchesBranch = filterBranch === 'ALL' || s.branchId === filterBranch;
    const matchesBatch = filterBatch === 'ALL' || s.batch === filterBatch;
    const isDue = hasFeesDue(s, orders);
    const isFrozenStu = s.feeStatus === 'Frozen';
    const isFreeStu = s.feeStatus === 'Free';
    const isPaidStu = !isFreeStu && !isFrozenStu && !isDue;
    const isInactive = s.status === 'Inactive' || s.archived === true;
    const matchesStatus =
      filterStatus === 'ALL' ||
      (filterStatus === 'active' && !isInactive) ||
      (filterStatus === 'inactive' && isInactive) ||
      (filterStatus === 'paid' && isPaidStu) ||
      (filterStatus === 'free' && isFreeStu) ||
      (filterStatus === 'frozen' && isFrozenStu) ||
      (filterStatus === 'fees_due' && isDue);
    return matchesQ && matchesBranch && matchesBatch && matchesStatus;
  });

  if (sortBy !== 'DEFAULT') {
    const getFeeMoney = (s) => ((s.feeStatus === 'Free' || s.feeStatus === 'Frozen') ? 0 : (Number(s.monthlyFee) || 4500));
    const getFeeCat = (s) => (s.feeStatus === 'Free' ? 'Free' : s.feeStatus === 'Frozen' ? 'Frozen' : hasFeesDue(s, orders) ? 'Due' : 'Paid');
    const rankMap = sortBy === 'FREE_FIRST'
      ? { Free: 0, Paid: 1, Frozen: 2, Due: 3 }
      : sortBy === 'PAID_FIRST'
        ? { Paid: 0, Free: 1, Frozen: 2, Due: 3 }
        : sortBy === 'DUE_FIRST'
          ? { Due: 0, Paid: 1, Free: 2, Frozen: 3 }
          : null;
    filtered.sort((a, b) => {
      if (sortBy === 'NAME_ASC') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortBy === 'MONEY_DESC') return getFeeMoney(b) - getFeeMoney(a);
      if (sortBy === 'MONEY_ASC') return getFeeMoney(a) - getFeeMoney(b);
      if (rankMap) {
        const diff = (rankMap[getFeeCat(a)] ?? 9) - (rankMap[getFeeCat(b)] ?? 9);
        return diff !== 0 ? diff : getFeeMoney(b) - getFeeMoney(a);
      }
      return 0;
    });
  }

  const filteredTotalMoney = filtered.reduce((sum, s) => sum + ((s.feeStatus === 'Free' || s.feeStatus === 'Frozen') ? 0 : (Number(s.monthlyFee) || 4500)), 0);

  const avgRating = students.length ? Math.round(students.reduce((a, s) => a + (Number(s.rating) || 1200), 0) / students.length) : 1200;
  const attMetricsMap = new Map(students.map(s => [s.id, getStudentRealAttMetrics(s, allAttSessions, currentMonthYm, allClassSchedules, branches)]));
  const avgAttendance = students.length
    ? Math.round(students.reduce((a, s) => a + (attMetricsMap.get(s.id)?.pct ?? 0), 0) / students.length)
    : 0;
  const ratedCount = students.filter(s => s.fideId).length;
  const feesDueCount = students.filter(s => hasFeesDue(s, orders)).length;

  if (isStudentReadOnlyMode) showStudentDrawer = false;
  const editingStudent = (!isStudentReadOnlyMode && editingStudentId) ? students.find(s => s.id === editingStudentId) : null;
  const linkedPortalUser = editingStudent
    ? (store.users || []).find(u =>
        String(u.role || '').toLowerCase() === 'student' &&
        (u.studentId === editingStudent.id || (editingStudent.email && (u.email || '').toLowerCase() === String(editingStudent.email).toLowerCase()))
      )
    : null;
  const portalEnabledDefault = editingStudent
    ? (linkedPortalUser ? linkedPortalUser.active !== false : (editingStudent.portalEnabled !== false && Boolean(editingStudent.email)))
    : true;
  const portalGoogleDefault = linkedPortalUser
    ? linkedPortalUser.allow_google !== false
    : (editingStudent ? editingStudent.portalAllowGoogle !== false : true);
  const hasActiveFilters = Boolean(searchQuery.trim() || filterBranch !== 'ALL' || filterBatch !== 'ALL' || filterStatus !== 'ALL' || sortBy !== 'DEFAULT');

  container.innerHTML = `
    <style>
      .stu-mob-only { display: none; }
      .stu-desk-only { display: block; }
      .stu-page-wrap { padding-bottom: 96px; }
      .stu-m-title-block { padding: 4px 2px 12px; }
      .stu-m-title { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; color: var(--ds-text); line-height: 1.15; }
      .stu-m-subtitle { margin: 4px 0 0; font-size: 13px; font-weight: 500; color: var(--ds-text-muted); }
      .stu-m-search-card {
        background: var(--ds-surface, #ffffff);
        border-radius: 22px;
        padding: 8px 8px 8px 14px;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 14px;
      }
      html[data-theme="dark"] .stu-m-search-card { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35); border: 1px solid rgba(255,255,255,0.08); }
      .stu-m-search-input {
        flex: 1; min-width: 0; height: 44px; border: none !important; background: transparent !important;
        font-size: 14px; font-weight: 500; color: var(--ds-text); outline: none; padding: 0 4px;
      }
      .stu-m-add-round {
        width: 44px; height: 44px; min-width: 44px; border-radius: 999px; border: none;
        background: var(--ds-accent, #2563eb); color: #ffffff;
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        box-shadow: 0 6px 16px rgba(37, 99, 235, 0.32); transition: transform 0.16s ease, box-shadow 0.16s ease;
      }
      .stu-m-add-round:active { transform: scale(0.93); }
      .stu-m-act-round {
        width: 44px; height: 44px; min-width: 44px; border-radius: 999px; border: none;
        background: var(--ds-surface, #ffffff); color: var(--ds-text-muted);
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        transition: transform 0.16s ease;
      }
      .stu-m-act-round:active { transform: scale(0.93); }
      html[data-theme="dark"] .stu-m-act-round { background: rgba(255,255,255,0.08); }
      .stu-m-stats-row {
        display: flex; gap: 10px; overflow-x: auto; padding: 2px 2px 12px; scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }
      .stu-m-stats-row::-webkit-scrollbar { display: none; }
      .stu-m-stat-chip {
        flex: 0 0 auto; min-width: 112px; min-height: 62px; padding: 10px 14px; border-radius: 20px;
        background: var(--ds-surface, #ffffff); border: none; text-align: left;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.05);
        display: flex; align-items: center; gap: 10px; transition: transform 0.16s ease, box-shadow 0.16s ease;
      }
      html[data-theme="dark"] .stu-m-stat-chip { box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32); border: 1px solid rgba(255,255,255,0.07); }
      .stu-m-stat-chip.is-clickable { cursor: pointer; }
      .stu-m-stat-chip.is-clickable:active { transform: scale(0.96); }
      .stu-m-stat-chip.is-active-due { box-shadow: 0 0 0 2px #ef4444, 0 8px 18px rgba(239, 68, 68, 0.18); }
      .stu-m-stat-ico {
        width: 34px; height: 34px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .stu-m-pills-row {
        display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 0 2px 12px; scrollbar-width: none;
      }
      .stu-m-pills-row::-webkit-scrollbar { display: none; }
      .stu-m-pill {
        flex: 0 0 auto; min-height: 44px; padding: 0 15px; border-radius: 999px; border: none;
        background: var(--ds-surface, #ffffff); color: var(--ds-text-secondary, #475569);
        font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05); transition: all 0.18s ease;
      }
      .stu-m-pill:active { transform: scale(0.95); }
      .stu-m-pill.is-selected {
        background: var(--action-bg); color: var(--action-text); border-color: var(--action-bg);
      }
      html[data-theme="dark"] .stu-m-pill { background: var(--surface-raised); color: var(--text-secondary); }
      html[data-theme="dark"] .stu-m-pill.is-selected { background: var(--action-bg); color: var(--action-text); }
      .stu-m-list { display: flex; flex-direction: column; gap: 10px; }
      .stu-m-list.is-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .stu-m-card {
        background: var(--surface); border-radius: 20px; padding: 14px;
        border: 1px solid var(--border); cursor: pointer;
        display: flex; align-items: center; gap: 12px; min-height: 74px; min-width: 0;
        transition: transform 0.16s ease, box-shadow 0.16s ease;
      }
      .stu-m-card:active { transform: scale(0.98); }
      html[data-theme="dark"] .stu-m-card { box-shadow: 0 8px 24px rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.08); }
      .stu-m-list.is-grid .stu-m-card { flex-direction: column; align-items: flex-start; gap: 8px; padding: 12px; }
      .stu-m-avatar {
        width: 46px; height: 46px; min-width: 46px; border-radius: 16px; object-fit: cover;
        background: var(--ds-accent-soft, rgba(37,99,235,0.12)); color: var(--ds-accent, #2563eb);
        display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px; flex-shrink: 0;
      }
      .stu-m-empty {
        background: var(--ds-surface, #ffffff); border-radius: 24px; padding: 34px 20px; text-align: center;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
      }
      @media (max-width: 768px) {
        .stu-mob-only { display: block !important; }
        .stu-desk-only { display: none !important; }
        .stu-page-wrap { padding: 4px 12px 104px !important; }
      }
    </style>

    <div class="ds-page stu-page-wrap">
      <!-- MOBILE-FIRST STUDENTS DIRECTORY (<= 768px) -->
      <div class="stu-mob-only">
        <div class="stu-m-title-block">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <h1 class="stu-m-title">${isCoachView ? 'Students' : 'Students'}</h1>
              <p class="stu-m-subtitle">${pluralize(students.length, 'student')} · ${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}</p>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="stu-m-act-round stu-m-view-toggle" data-mode="${viewMode === 'cards' ? 'table' : 'cards'}" aria-label="Switch list or grid view" title="${viewMode === 'cards' ? 'Switch to List' : 'Switch to Grid'}">
                ${Icon(viewMode === 'cards' ? 'list' : 'grid', { size: 18 })}
              </button>
              ${!isStudentReadOnlyMode ? `
                <button type="button" id="stu-m-actions-btn" class="stu-m-act-round" aria-label="Student actions menu" title="Actions">
                  ${Icon('more-vertical', { size: 18 })}
                </button>
              ` : ''}
            </div>
          </div>
        </div>

        ${renderAdminNameRequestsBannerHtml(store.profileChangeRequests, 'student')}

        <!-- White Rounded Search Card + Round Accent Register Button -->
        <div class="stu-m-search-card">
          <span style="color:var(--ds-text-muted);display:inline-flex;flex-shrink:0;">${Icon('search', { size: 18 })}</span>
          <input id="stu-m-search" class="stu-m-search-input" value="${escapeHtml(searchQuery)}" placeholder="Search name, contact, FIDE ID..." aria-label="Search students by name, contact number, or FIDE ID" />
          ${searchQuery ? `<button type="button" id="stu-m-search-clear" style="width:34px;height:34px;border:none;background:transparent;color:var(--ds-text-muted);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;" aria-label="Clear search">${Icon('x', { size: 16 })}</button>` : ''}
          ${!isStudentReadOnlyMode ? `
            <button type="button" id="stu-m-add-btn" class="stu-m-add-round" aria-label="Register Student" title="Register Student">
              ${Icon('plus', { size: 20, color: '#ffffff' })}
            </button>
          ` : ''}
        </div>

        <!-- Horizontally Scrollable White Stat Chips -->
        <div class="stu-m-stats-row" role="region" aria-label="Student summary stats">
          <div class="stu-m-stat-chip">
            <span class="stu-m-stat-ico" style="background:rgba(37,99,235,0.12);color:#2563eb;">${Icon('users', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:var(--ds-text);line-height:1.1;">${students.length}</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Total</div>
            </div>
          </div>
          <div class="stu-m-stat-chip">
            <span class="stu-m-stat-ico" style="background:rgba(14,165,233,0.12);color:#0284c7;">${Icon('trophy', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:var(--ds-text);line-height:1.1;">${avgRating}</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Avg FIDE</div>
            </div>
          </div>
          <div class="stu-m-stat-chip">
            <span class="stu-m-stat-ico" style="background:rgba(16,185,129,0.12);color:#059669;">${Icon('calendar-check', { size: 16 })}</span>
            <div>
              <div class="ds-num" style="font-size:17px;font-weight:800;color:var(--ds-text);line-height:1.1;">${avgAttendance}%</div>
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Attendance</div>
            </div>
          </div>
          ${!isCoachView ? `
            <button type="button" id="stu-m-kpi-fees-due" class="stu-m-stat-chip is-clickable ${filterStatus === 'fees_due' ? 'is-active-due' : ''}" aria-pressed="${filterStatus === 'fees_due' ? 'true' : 'false'}" aria-label="Filter by fees due (${feesDueCount} students)">
              <span class="stu-m-stat-ico" style="background:rgba(239,68,68,0.12);color:#dc2626;">${Icon('wallet', { size: 16 })}</span>
              <div>
                <div class="ds-num" style="font-size:17px;font-weight:800;color:${feesDueCount > 0 ? '#dc2626' : 'var(--ds-text)'};line-height:1.1;">${feesDueCount}</div>
                <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Fees due</div>
              </div>
            </button>
          ` : ''}
        </div>

        <!-- Horizontal Filter Pills + Filters Bottom Sheet Trigger -->
        <div class="stu-m-pills-row" role="tablist" aria-label="Quick student filters">
          <button type="button" class="stu-m-pill ${filterStatus === 'ALL' && filterBranch === 'ALL' ? 'is-selected' : ''}" data-m-status="ALL">All</button>
          <button type="button" class="stu-m-pill ${filterStatus === 'active' ? 'is-selected' : ''}" data-m-status="active">Active</button>
          ${!isCoachView ? `<button type="button" class="stu-m-pill ${filterStatus === 'fees_due' ? 'is-selected' : ''}" data-m-status="fees_due">Fees due (${feesDueCount})</button>` : ''}
          ${branches.length > 0 ? `
            <button type="button" id="stu-m-branch-pill" class="stu-m-pill ${filterBranch !== 'ALL' ? 'is-selected' : ''}">
              ${Icon('building', { size: 14 })}<span>${filterBranch !== 'ALL' ? escapeHtml((branches.find(b => b.id === filterBranch)?.name || 'Branch').slice(0, 14)) : 'Branch'}</span>
            </button>
          ` : ''}
          <button type="button" id="stu-m-filters-btn" class="stu-m-pill ${(filterBatch !== 'ALL' || sortBy !== 'DEFAULT' || ['paid','free','frozen','inactive'].includes(filterStatus)) ? 'is-selected' : ''}" aria-label="Open batch and sort filters">
            ${Icon('sliders', { size: 14 })}<span>Filters</span>
          </button>
        </div>

        <!-- Mobile Student Cards / Empty State -->
        ${!store.isCloudSynced && students.length === 0 ? `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="ncu-skel" style="height:76px;border-radius:22px;"></div>
            <div class="ncu-skel" style="height:76px;border-radius:22px;"></div>
            <div class="ncu-skel" style="height:76px;border-radius:22px;"></div>
          </div>
        ` : filtered.length === 0 ? `
          <div class="stu-m-empty">
            <div style="width:60px;height:60px;margin:0 auto 12px;border-radius:20px;background:rgba(37,99,235,0.1);color:var(--ds-accent,#2563eb);display:flex;align-items:center;justify-content:center;">
              ${Icon('chess-knight', { size: 30 })}
            </div>
            <h3 style="margin:0 0 6px;font-size:18px;font-weight:800;color:var(--ds-text);">${students.length === 0 ? 'No students yet' : 'No matches'}</h3>
            <p style="margin:0 0 18px;font-size:13px;color:var(--ds-text-muted);">${students.length === 0 ? 'Add your first chess academy student to start tracking attendance, FIDE ratings, and fees.' : 'No students match your current search or filter settings.'}</p>
            ${students.length === 0 && !isStudentReadOnlyMode
              ? `<button type="button" id="stu-m-empty-add" class="ds-btn ds-btn-primary" style="min-height:44px;border-radius:14px;padding:0 20px;">Add your first student</button>`
              : `<button type="button" id="stu-m-empty-clear" class="ds-btn ds-btn-primary" style="min-height:44px;border-radius:14px;padding:0 20px;">Clear filters</button>`
            }
          </div>
        ` : `
          <div class="stu-m-list ${viewMode === 'cards' ? 'is-grid' : ''}">
            ${filtered.map(s => {
              const isFree = s.feeStatus === 'Free';
              const isFrozen = s.feeStatus === 'Frozen';
              const isDue = !isFree && !isFrozen && hasFeesDue(s, orders);
              const tagBg = isFree ? '#7c3aed' : isFrozen ? '#0284c7' : isDue ? '#dc2626' : '#16a34a';
              const tagCol = '#ffffff';
              const tagTxt = isFree ? 'NCU CHILDS' : isFrozen ? 'Frozen' : isDue ? 'Due' : 'Paid';
              const canQuickFee = !isCoachView && !isStudentReadOnlyMode && (canManageStudents || canBillStudents);
              return `
                <article class="stu-m-card stu-row-card" data-id="${escapeHtml(s.id)}" role="button" tabindex="0" aria-label="Open ${escapeHtml(s.name)} profile">
                  ${s.photoUrl
                    ? `<img src="${escapeHtml(s.photoUrl)}" alt="${escapeHtml(s.name)}" class="stu-m-avatar" />`
                    : `<div class="stu-m-avatar">${escapeHtml(getInitials(s.name))}</div>`
                  }
                  <div style="min-width:0;flex:1;width:100%;">
                    <div style="font-size:15px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px;font-size:12px;color:var(--ds-text-muted);">
                      <span class="ds-num" style="font-weight:700;color:var(--ds-text);">★ ${Number(s.rating) || 1200}</span>
                      <span>·</span>
                      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px;">${escapeHtml(s.batch || 'Foundation')}</span>
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;${viewMode === 'cards' ? 'width:100%;justify-content:space-between;margin-top:2px;' : ''}">
                    ${!isCoachView ? `
                      <button type="button" class="${canQuickFee ? 'stu-quick-fee-btn' : ''}" data-id="${escapeHtml(s.id)}" ${canQuickFee ? 'title="Tap to mark Paid / update fee status"' : 'disabled'} style="padding:5px 11px;border-radius:999px;border:none;font-size:11.5px;font-weight:800;background:${tagBg};color:${tagCol};cursor:${canQuickFee ? 'pointer' : 'default'};box-shadow:0 2px 6px rgba(0,0,0,0.12);">${isDue ? '⏱ ' : !isFree && !isFrozen ? '✓ ' : ''}${tagTxt}</button>
                    ` : ''}
                    <span style="color:var(--ds-text-muted);display:inline-flex;">${Icon('chevron-right', { size: 16 })}</span>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
          <div style="text-align:center;margin-top:12px;font-size:12px;font-weight:600;color:var(--ds-text-muted);">
            Showing all ${filtered.length} ${filtered.length === 1 ? 'student' : 'students'}
          </div>
        `}
      </div>

      <!-- DESKTOP DIRECTORY (preserved cleanly for > 768px) -->
      <div class="stu-desk-only">
      ${renderPageHeader({
        title: isCoachView ? 'Students & Attendance' : 'Students',
        description: isCoachView ? 'Read-only student roster, ratings, and real branch attendance.' : 'Manage academy enrollments, FIDE ratings, attendance, and parent contacts.',
        breadcrumbs: isCoachView ? ['Coach Portal', 'Students & Attendance'] : ['People', 'Students'],
        actionsHtml: isStudentReadOnlyMode ? `
          <span class="ds-badge primary" style="font-size:11px;font-weight:700;">Read-Only Attendance</span>
        ` : `
          <button id="stu-help-btn" type="button" class="ds-btn ds-btn-ghost ds-btn-icon" title="Tracks Student No, Official FIDE ID, Parent/WhatsApp contacts, Attendance %, and Tournament Achievements." aria-label="Help about students directory">
            ${Icon('help-circle', { size: 17 })}
          </button>
          <button id="stu-import-excel-btn" type="button" class="ds-btn ds-btn-secondary" style="border-color:rgba(16,185,129,0.45);color:#10b981;">
            ${Icon('upload', { size: 15 })}<span>Import Excel</span>
          </button>
          <button id="stu-merge-dup-btn" type="button" class="ds-btn ds-btn-secondary" title="Merge mistakenly duplicated student profiles with field-by-field selection">
            ${Icon('layers', { size: 15 })}<span>Merge Duplicates</span>
          </button>
          <button id="stu-export-btn" type="button" class="ds-btn ds-btn-secondary">
            ${Icon('download', { size: 15 })}<span>Export</span>
          </button>
          <button id="stu-toggle-form" type="button" class="ds-btn ds-btn-primary">
            ${Icon('plus', { size: 15 })}<span>Register Student</span>
          </button>
        `
      })}

      <!-- KPI StatCards -->
      ${renderAdminNameRequestsBannerHtml(store.profileChangeRequests, 'student')}
      <div class="ds-kpi-grid">
        ${renderStatCard({
          label: 'Total students',
          value: pluralize(students.length, 'student'),
          delta: `${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}`,
          icon: 'users',
          accent: 'primary'
        })}
        ${renderStatCard({
          label: 'Average FIDE rating',
          value: avgRating,
          delta: `${ratedCount} FIDE rated`,
          deltaType: 'up',
          icon: 'trophy',
          accent: 'info'
        })}
        ${renderStatCard({
          label: 'Average attendance',
          value: `${avgAttendance}%`,
          delta: avgAttendance >= 90 ? 'On target' : 'Needs attention',
          deltaType: avgAttendance >= 90 ? 'up' : 'neutral',
          icon: 'calendar-check',
          accent: 'success'
        })}
        ${!isCoachView ? renderStatCard({
          id: 'stu-kpi-fees-due',
          label: 'Fees due',
          value: pluralize(feesDueCount, 'student'),
          delta: filterStatus === 'fees_due' ? 'Filter active' : 'Click to filter',
          deltaType: feesDueCount > 0 ? 'down' : 'neutral',
          icon: 'wallet',
          accent: feesDueCount > 0 ? 'warning' : 'neutral',
          clickable: true
        }) : ''}
      </div>

      <!-- Filter Bar -->
      <div class="ds-card" style="padding:12px 16px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <div style="position:relative;flex:1;min-width:240px;">
          <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--ds-text-muted);pointer-events:none;display:flex;">
            ${Icon('search', { size: 16 })}
          </span>
          <input id="stu-search" class="ds-input" value="${escapeHtml(searchQuery)}" placeholder="Search players by name, letters, contact number, FIDE ID..." style="height:40px;padding-left:36px;" />
        </div>

        <select id="stu-filter-branch" class="ds-select" style="height:40px;width:auto;min-width:170px;" aria-label="Filter by branch">
          <option value="ALL">All branches</option>
          ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${filterBranch === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
        </select>

        <select id="stu-filter-batch" class="ds-select" style="height:40px;width:auto;min-width:170px;" aria-label="Filter by batch">
          <option value="ALL">All batches</option>
          <option value="Beginner / Foundation" ${filterBatch === 'Beginner / Foundation' ? 'selected' : ''}>Beginner / Foundation</option>
          <option value="Intermediate / FIDE Rated" ${filterBatch === 'Intermediate / FIDE Rated' ? 'selected' : ''}>Intermediate / FIDE Rated</option>
          <option value="Advanced / Master Squad" ${filterBatch === 'Advanced / Master Squad' ? 'selected' : ''}>Advanced / Master Squad</option>
        </select>

        <select id="stu-filter-status" class="ds-select" style="height:40px;width:auto;min-width:140px;" aria-label="Filter by status">
          <option value="ALL" ${filterStatus === 'ALL' ? 'selected' : ''}>All status</option>
          ${!isCoachView ? `
            <option value="paid" ${filterStatus === 'paid' ? 'selected' : ''}>Paid Only</option>
            <option value="free" ${filterStatus === 'free' ? 'selected' : ''}>NCU CHILDS</option>
            <option value="frozen" ${filterStatus === 'frozen' ? 'selected' : ''}>Frozen (Ice)</option>
            <option value="fees_due" ${filterStatus === 'fees_due' ? 'selected' : ''}>Fees due</option>
          ` : ''}
          <option value="active" ${filterStatus === 'active' ? 'selected' : ''}>Active</option>
          <option value="inactive" ${filterStatus === 'inactive' ? 'selected' : ''}>Inactive</option>
        </select>

        <select id="stu-sort" class="ds-select" style="height:40px;width:auto;min-width:165px;" aria-label="Sort players">
          <option value="DEFAULT" ${sortBy === 'DEFAULT' ? 'selected' : ''}>Sort: Default</option>
          ${!isCoachView ? `
            <option value="MONEY_DESC" ${sortBy === 'MONEY_DESC' ? 'selected' : ''}>Money: High → Low</option>
            <option value="MONEY_ASC" ${sortBy === 'MONEY_ASC' ? 'selected' : ''}>Money: Low → High</option>
            <option value="FREE_FIRST" ${sortBy === 'FREE_FIRST' ? 'selected' : ''}>NCU CHILDS First</option>
            <option value="PAID_FIRST" ${sortBy === 'PAID_FIRST' ? 'selected' : ''}>Paid Students First</option>
            <option value="DUE_FIRST" ${sortBy === 'DUE_FIRST' ? 'selected' : ''}>Fees Due First</option>
          ` : ''}
          <option value="NAME_ASC" ${sortBy === 'NAME_ASC' ? 'selected' : ''}>Name (A → Z)</option>
        </select>

        ${hasActiveFilters ? `
          <button id="stu-clear-filters" type="button" class="ds-btn ds-btn-ghost ds-btn-sm" style="color:var(--ds-accent);">Clear filters</button>
        ` : ''}

        <div style="margin-left:auto;display:flex;align-items:center;gap:10px;">
          <span class="ds-caption ds-num" style="font-weight:600;">${pluralize(filtered.length, 'student')}${!isCoachView ? ` · ${formatCompactRs(filteredTotalMoney)}` : ''}</span>
          <div class="ds-tabs" style="padding:3px;">
            <button type="button" class="ds-tab ${viewMode === 'table' ? 'is-active' : ''}" id="stu-view-table" title="Table view" aria-label="Table view" style="height:28px;padding:0 8px;">${Icon('list', { size: 15 })}</button>
            <button type="button" class="ds-tab ${viewMode === 'cards' ? 'is-active' : ''}" id="stu-view-cards" title="Card view" aria-label="Card view" style="height:28px;padding:0 8px;">${Icon('grid', { size: 15 })}</button>
          </div>
        </div>
      </div>

      ${selectedIds.size > 0 ? `
        <div class="ds-card" style="padding:10px 16px;margin-bottom:14px;background:var(--ds-accent-soft);border-color:var(--ds-accent-border);display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <span style="font-size:13px;font-weight:600;color:var(--ds-accent-text);">${pluralize(selectedIds.size, 'student')} selected</span>
          <div style="display:flex;gap:8px;">
            <button id="stu-bulk-wa" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('message-circle', { size: 14 })}<span>Message selected</span></button>
            <button id="stu-bulk-export" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('download', { size: 14 })}<span>Export selected</span></button>
            <button id="stu-bulk-clear" class="ds-btn ds-btn-ghost ds-btn-sm">Clear</button>
          </div>
        </div>
      ` : ''}

      <!-- Directory Content -->
      ${filtered.length === 0 ? renderEmptyState({
        icon: 'chess-knight',
        title: 'No students match your filters',
        description: 'Try adjusting your search query, branch, batch, or status filter.',
        actionHtml: hasActiveFilters ? `<button id="stu-empty-clear" class="ds-btn ds-btn-primary ds-btn-sm">Clear filters</button>` : `<button id="stu-empty-add" class="ds-btn ds-btn-primary ds-btn-sm">Register Student</button>`
      }) : viewMode === 'cards' ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;">
          ${filtered.map(s => {
            const stuM = attMetricsMap.get(s.id) || { pct: 0, total: 0, present: 0, dailyHours: 2, monthHours: 0 };
            const att = stuM.total > 0 ? getAttendanceVisual(stuM.pct) : { val: 0, color: 'var(--ds-text-muted)', bg: 'var(--ds-surface-2)', border: 'var(--ds-border)' };
            return `
              <div class="ds-card stu-row-card" data-id="${escapeHtml(s.id)}" style="cursor:pointer;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    ${s.photoUrl
                      ? `<img src="${escapeHtml(s.photoUrl)}" alt="${escapeHtml(s.name)}" style="width:38px;height:38px;border-radius:10px;object-fit:cover;border:1px solid var(--ds-border);flex-shrink:0;" />`
                      : `<div style="width:38px;height:38px;border-radius:10px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px;flex-shrink:0;">${getInitials(s.name)}</div>`
                    }
                    <div style="min-width:0;">
                      <div class="stu-name-text" style="font-weight:600;font-size:14px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</div>
                      <div class="ds-caption">${escapeHtml(s.studentNo || 'PKCA')} · ${escapeHtml(s.ageCategory || 'U12')}</div>
                    </div>
                  </div>
                  ${renderBadge({ text: `NCU ${s.rating || 1200}`, variant: 'primary' })}
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
                  <div class="ds-caption">Branch: <b style="color:var(--ds-text);">${escapeHtml(s.branchName || '-')}</b></div>
                  <div class="ds-caption">Attendance: <b style="color:${att.color};">${stuM.total > 0 ? `${att.val}% (${stuM.monthHours}h mo)` : `0% (${stuM.dailyHours}h/d)`}</b></div>
                  ${!isCoachView ? `
                    <div class="ds-caption">Fee Status: <b style="color:${s.feeStatus === 'Free' ? '#7c3aed' : s.feeStatus === 'Frozen' ? '#0284c7' : hasFeesDue(s, orders) ? '#dc2626' : '#059669'};">${s.feeStatus === 'Free' ? 'NCU CHILDS' : s.feeStatus === 'Frozen' ? 'Frozen (Ice)' : hasFeesDue(s, orders) ? 'Due' : 'Paid'}</b></div>
                    <div class="ds-caption">Monthly Fee: <b class="ds-num">${(s.feeStatus === 'Free' || s.feeStatus === 'Frozen') ? 'Rs. 0' : formatCompactRs(Number(s.monthlyFee) || 4500)}</b></div>
                  ` : `
                    <div class="ds-caption">Present / Total: <b class="ds-num">${stuM.present}/${stuM.total}</b></div>
                    <div class="ds-caption">Daily Hours: <b class="ds-num">${stuM.dailyHours}h/day</b></div>
                  `}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--ds-border);">
                  <span class="ds-caption">${s.tournamentsPlayed?.length || 0} events · ${s.tournamentPoints ?? 0} pts</span>
                  <div style="display:flex;gap:4px;" onclick="event.stopPropagation()">
                    <button class="ds-btn ds-btn-secondary ds-btn-sm stu-open-btn" data-id="${escapeHtml(s.id)}">${isCoachView ? 'View Attendance' : 'View profile'}</button>
                    ${canChatParents ? `<button class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-btn" data-id="${escapeHtml(s.id)}" title="Send WhatsApp Report" aria-label="Send WhatsApp Report">${Icon('message-circle', { size: 15 })}</button>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="ds-table-wrap">
          <table class="ds-table">
            <thead>
              <tr>
                ${!isStudentReadOnlyMode ? `<th style="width:40px;"><input type="checkbox" id="stu-select-all" aria-label="Select all students" ${filtered.length && filtered.every(s => selectedIds.has(s.id)) ? 'checked' : ''} /></th>` : ''}
                <th>Student</th>
                <th>FIDE &amp; NCU</th>
                <th>Branch &amp; Coach</th>
                ${!isStudentReadOnlyMode ? '<th>Parent &amp; WhatsApp</th>' : ''}
                <th>Attendance</th>
                <th>${isCoachView ? 'Tournaments' : 'Tournaments &amp; Fee'}</th>
                <th class="is-num">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => {
                const stuM = attMetricsMap.get(s.id) || { pct: 0, total: 0, present: 0, dailyHours: 2, monthHours: 0 };
                const att = stuM.total > 0 ? getAttendanceVisual(stuM.pct) : { val: 0, color: 'var(--ds-text-muted)', bg: 'var(--ds-surface-2)', border: 'var(--ds-border)' };
                const phone = s.whatsappPhone || s.parentPhone || s.phone || '';
                const evCount = s.tournamentsPlayed?.length || 0;
                const stuCoachLabel = resolveRealStudentCoach(s, branches, coaches);
                return `
                  <tr class="stu-table-row" data-id="${escapeHtml(s.id)}" style="height:56px;cursor:pointer;">
                    ${!isStudentReadOnlyMode ? `
                      <td onclick="event.stopPropagation()">
                        <input type="checkbox" class="stu-row-check" data-id="${escapeHtml(s.id)}" aria-label="Select ${escapeHtml(s.name)}" ${selectedIds.has(s.id) ? 'checked' : ''} />
                      </td>
                    ` : ''}
                    <td>
                      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                        ${s.photoUrl
                          ? `<img src="${escapeHtml(s.photoUrl)}" alt="${escapeHtml(s.name)}" style="width:34px;height:34px;border-radius:9px;object-fit:cover;border:1px solid var(--ds-border);flex-shrink:0;" />`
                          : `<div style="width:34px;height:34px;border-radius:9px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:600;font-size:12px;flex-shrink:0;">${getInitials(s.name)}</div>`
                        }
                        <div style="min-width:0;">
                          <div class="stu-name-text" style="font-weight:500;font-size:13.5px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</div>
                          <div class="ds-caption ds-num">${escapeHtml(s.studentNo || 'PKCA')} · ${escapeHtml(s.ageCategory || 'U12')}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="ds-num" style="font-weight:600;font-size:13.5px;display:flex;align-items:center;gap:4px;">
                        <span>${s.rating || 1200}</span>
                        ${Number(s.rating) >= 1200 ? Icon('arrow-up-right', { size: 13, color: 'var(--ds-success)' }) : ''}
                      </div>
                      <div class="ds-caption ds-num">FIDE ${escapeHtml(s.fideId || 'Pending')}</div>
                    </td>
                    <td style="max-width:190px;">
                      <div style="font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(s.branchName || '-')}">${escapeHtml(s.branchName || '-')}</div>
                      <div class="ds-caption" style="display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(stuCoachLabel)}">
                        ${Icon('user', { size: 11 })}<span>${escapeHtml(stuCoachLabel)}</span>
                      </div>
                    </td>
                    ${!isStudentReadOnlyMode ? `
                      <td>
                        <div style="font-weight:500;">${escapeHtml(s.parentName || '-')}</div>
                        <div style="display:flex;align-items:center;gap:6px;" onclick="event.stopPropagation()">
                          <span class="ds-caption ds-num">${escapeHtml(phone || 'No phone')}</span>
                          ${phone ? `<button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-btn" data-id="${escapeHtml(s.id)}" style="width:24px;height:24px;color:var(--ds-success);" title="Open WhatsApp chat" aria-label="Message parent on WhatsApp">${Icon('message-circle', { size: 13 })}</button>` : ''}
                        </div>
                      </td>
                    ` : ''}
                    <td>
                      <div style="display:inline-flex;align-items:center;gap:8px;padding:4px 9px;border-radius:999px;background:${att.bg};border:1px solid ${att.border};">
                        <div style="width:38px;height:5px;border-radius:999px;background:rgba(148,163,184,0.28);overflow:hidden;">
                          <div style="width:${att.val}%;height:100%;background:${att.color};border-radius:999px;"></div>
                        </div>
                        <span class="ds-num" style="font-size:11.5px;font-weight:600;color:${att.color};">${att.val}%</span>
                      </div>
                      <div class="ds-caption ds-num" style="margin-top:2px;">${stuM.monthHours}h mo · ${stuM.dailyHours}h/day</div>
                    </td>
                    <td>
                      ${!isCoachView ? (() => {
                        const isFree = s.feeStatus === 'Free';
                        const isFrozen = s.feeStatus === 'Frozen';
                        const isDue = !isFree && !isFrozen && hasFeesDue(s, orders);
                        const pillBg = isFree ? '#7c3aed' : isFrozen ? '#0284c7' : isDue ? '#dc2626' : '#16a34a';
                        const pillIcon = isFree ? '★' : isFrozen ? '❄' : isDue ? '⏱' : '✓';
                        const pillLbl = isFree ? 'NCU CHILDS' : isFrozen ? 'Frozen' : isDue ? 'Due' : 'Paid';
                        const feeAmtTxt = (isFree || isFrozen) ? 'Rs. 0' : formatCompactRs(Number(s.monthlyFee) || 4500);
                        const canQuickFee = !isStudentReadOnlyMode && (canManageStudents || canBillStudents);
                        return `
                          <button type="button" class="${canQuickFee ? 'stu-quick-fee-btn' : ''}" data-id="${escapeHtml(s.id)}" ${canQuickFee ? 'title="Click to confirm Paid / update monthly fee"' : 'disabled'} style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;border:none;background:${pillBg};color:#ffffff;font-size:11.5px;font-weight:800;cursor:${canQuickFee ? 'pointer' : 'default'};box-shadow:0 2px 6px rgba(0,0,0,0.12);transition:transform 0.14s ease,opacity 0.14s ease;">
                            <span>${pillIcon} ${pillLbl}</span>
                            <span class="ds-num" style="opacity:0.95;font-weight:700;">${feeAmtTxt}</span>
                          </button>
                        `;
                      })() : ''}
                      <div class="ds-caption ds-num" style="${!isCoachView ? 'margin-top:4px;' : 'font-weight:600;'}">${pluralize(evCount, 'event')} · ${s.tournamentPoints ?? 0} pts</div>
                    </td>
                    <td class="is-num" style="position:relative;">
                      <div style="display:inline-flex;align-items:center;gap:4px;">
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm stu-open-btn" data-id="${escapeHtml(s.id)}">${isCoachView ? 'View Attendance' : 'View profile'}</button>
                        ${canChatParents ? `<button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-btn" data-id="${escapeHtml(s.id)}" title="Send WhatsApp Report" aria-label="Send WhatsApp Report">${Icon('message-circle', { size: 15 })}</button>` : ''}
                        ${canChatParents ? `<button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-sms-btn" data-id="${escapeHtml(s.id)}" title="Send SMS Report" aria-label="Send SMS Report">${Icon('message-square', { size: 15 })}</button>` : ''}
                        ${!isStudentReadOnlyMode ? `<button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-menu-btn" data-id="${escapeHtml(s.id)}" title="More actions" aria-label="More student actions">${Icon('more-horizontal', { size: 15 })}</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}

      <!-- Continuous List Summary -->
      ${filtered.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;">
          <span class="ds-caption ds-num" style="font-weight:600;">Showing all ${filtered.length} ${filtered.length === 1 ? 'student' : 'students'}</span>
        </div>
      ` : ''}
      </div>
    </div>

    <!-- Register / Edit Student Right Drawer -->
    ${showStudentDrawer ? `
      <div id="stu-drawer-backdrop" style="position:fixed;inset:0;z-index:99980;background:rgba(9,13,22,0.52);backdrop-filter:blur(3px);display:flex;justify-content:flex-end;">
        <div role="dialog" aria-modal="true" aria-label="${editingStudent ? 'Edit Student' : 'Register Student'}" style="width:min(540px,100vw);height:100%;background:var(--ds-surface);border-left:1px solid var(--ds-border);display:flex;flex-direction:column;box-shadow:var(--ds-shadow-lg);">
          <div style="padding:18px 22px;border-bottom:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;">
            <div>
              <h2 class="ds-section-title">${editingStudent ? `Edit Student: ${escapeHtml(editingStudent.name)}` : 'Register New Student'}</h2>
              <div class="ds-caption">Complete student, chess rating, parent contact, and branch details</div>
            </div>
            <button id="stu-drawer-close" type="button" class="ds-btn ds-btn-ghost ds-btn-icon" aria-label="Close drawer">${Icon('x', { size: 18 })}</button>
          </div>

          <div style="flex:1;overflow-y:auto;padding:20px 22px;display:flex;flex-direction:column;gap:20px;">
            <div>
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ds-text-muted);margin-bottom:10px;">Student Profile Picture</div>
              <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
                <div id="sf-photo-preview" style="width:60px;height:60px;border-radius:14px;background:var(--ds-surface-2);border:1.5px dashed var(--ds-border-strong);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;font-weight:700;color:var(--ds-text-muted);">
                  ${editingStudent?.photoUrl
                    ? `<img src="${escapeHtml(editingStudent.photoUrl)}" alt="Preview" style="width:100%;height:100%;object-fit:cover;" />`
                    : `${editingStudent ? getInitials(editingStudent.name) : Icon('user', { size: 22 })}`
                  }
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <label for="sf-photo-input" class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
                      ${Icon('upload', { size: 13 })}
                      <span>Upload Photo</span>
                    </label>
                    <input id="sf-photo-input" type="file" accept="image/*" style="display:none;" />
                    <button id="sf-photo-clear" type="button" class="ds-btn ds-btn-ghost ds-btn-sm" style="color:var(--ds-danger);${editingStudent?.photoUrl ? '' : 'display:none;'}">Remove</button>
                  </div>
                  <div class="ds-caption">JPG or PNG · Auto-resized for fast local storage</div>
                </div>
                <input type="hidden" id="sf-photo-data" value="${escapeHtml(editingStudent?.photoUrl || '')}" />
              </div>
            </div>

            <div>
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ds-text-muted);margin-bottom:10px;">Student Details</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Student No</label>
                  <input id="sf-no" class="ds-input ds-num" value="${escapeHtml(editingStudent?.studentNo || store.getNextStudentNumber())}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Student Full Name *</label>
                  <input id="sf-name" class="ds-input" value="${escapeHtml(editingStudent?.name || '')}" placeholder="e.g. Mohamed Ayaan" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Age Category</label>
                  <select id="sf-agecat" class="ds-select">
                    ${['U8', 'U10', 'U12', 'U14', 'U15', 'U18', 'Open'].map(ac => `<option ${editingStudent?.ageCategory === ac ? 'selected' : ''}>${ac}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">School</label>
                  <input id="sf-school" class="ds-input" value="${escapeHtml(editingStudent?.school || '')}" placeholder="School name" />
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ds-text-muted);margin-bottom:10px;">Chess Details</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Official FIDE ID</label>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input id="sf-fide" class="ds-input ds-num" value="${escapeHtml(editingStudent?.fideId || '')}" placeholder="e.g. 9945102" style="flex:1;min-width:0;" />
                    <button type="button" id="sf-sync-fide-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Lookup FIDE Player" style="white-space:nowrap;">${Icon('refresh', { size: 12 })}<span>FIDE</span></button>
                  </div>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">NCU Rating (Default 1200)</label>
                  <input id="sf-rating" type="number" class="ds-input ds-num" value="${editingStudent?.rating || 1200}" />
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ds-text-muted);margin-bottom:10px;">Parent / Guardian</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Parent / Guardian Name</label>
                  <input id="sf-parent" class="ds-input" value="${escapeHtml(editingStudent?.parentName || '')}" placeholder="Parent Full Name" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Contact / Parent Phone *</label>
                  <input id="sf-phone" class="ds-input ds-num" value="${escapeHtml(editingStudent?.parentPhone || editingStudent?.phone || '')}" placeholder="0771234567" />
                </div>
                <div style="grid-column:span 2;">
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">WhatsApp Number</label>
                  <input id="sf-wa" class="ds-input ds-num" value="${escapeHtml(editingStudent?.whatsappPhone || editingStudent?.parentPhone || '')}" placeholder="0771234567" />
                </div>
                <div style="grid-column:span 2;">
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Home Address</label>
                  <input id="sf-address" class="ds-input" value="${escapeHtml(editingStudent?.address || '')}" placeholder="Complete residential address" />
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ds-text-muted);margin-bottom:10px;">Student Portal Login Access</div>
              <div style="padding:12px 14px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div style="grid-column:span 2;">
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Student Login Email</label>
                  <input id="sf-email" type="email" class="ds-input" value="${escapeHtml(editingStudent?.email || linkedPortalUser?.email || '')}" placeholder="student@email.com (can view ONLY own profile &amp; class times)" />
                </div>
                <div style="grid-column:span 2;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ds-text);">
                    <input type="checkbox" id="sf-portal-enabled" ${portalEnabledDefault ? 'checked' : ''} />
                    <span>Allow Student Portal Login</span>
                  </label>
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;color:var(--ds-text-muted);">
                    <input type="checkbox" id="sf-portal-google" ${portalGoogleDefault ? 'checked' : ''} />
                    <span>Allow Google Sign-In</span>
                  </label>
                </div>
                <div style="grid-column:span 2;">
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Portal Password ${linkedPortalUser ? '(leave blank to keep current password)' : '(min 8 chars, mixed case + digit — optional if Google Sign-In enabled)'}</label>
                  <input id="sf-portal-password" type="password" class="ds-input" autocomplete="new-password" placeholder="${linkedPortalUser ? '•••••••• (unchanged if blank)' : 'e.g. NcuStudent#2026'}" />
                </div>
                <div style="grid-column:span 2;font-size:11.5px;color:var(--ds-text-muted);line-height:1.4;">
                  ${linkedPortalUser
                    ? `Portal Status: <strong style="color:var(--ds-text);">${linkedPortalUser.active !== false ? 'Active Student Access' : 'Disabled'}</strong> • Restricted strictly to this student's profile &amp; class timetable.`
                    : `When enabled with an email, this student can sign in to view only their own profile, ratings, fee receipts, and class times.`}
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:var(--ds-text-muted);margin-bottom:10px;">Academy &amp; Fees</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <label class="ds-caption" style="margin:0;">Academy Branch</label>
                    <button type="button" id="sf-toggle-new-branch" style="background:none;border:none;padding:0;font-size:11px;font-weight:700;color:var(--ds-accent);cursor:pointer;">+ New Branch</button>
                  </div>
                  <select id="sf-branch" class="ds-select">
                    ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${editingStudent?.branchId === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                    <option value="__NEW__">+ Create New Branch...</option>
                  </select>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <label class="ds-caption" style="margin:0;">Branch Coaches (Auto-Synced)</label>
                    <button type="button" id="sf-toggle-new-coach" style="background:none;border:none;padding:0;font-size:11px;font-weight:700;color:var(--ds-accent);cursor:pointer;">+ New Coach</button>
                  </div>
                  <select id="sf-coach" class="ds-select">
                    ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${editingStudent?.coachId === c.id ? 'selected' : ''}>${escapeHtml((c.fideTitle ? c.fideTitle.split(' ')[0] + ' ' : '') + c.name)}</option>`).join('')}
                    <option value="__NEW__">+ Create New Coach...</option>
                  </select>
                  <div id="sf-branch-coaches-hint" style="font-size:10.5px;color:var(--ds-text-muted);margin-top:3px;">All coaches in the selected branch apply automatically.</div>
                </div>

                <!-- Inline Quick Create Branch -->
                <div id="sf-new-branch-box" style="display:none;grid-column:span 2;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);">
                  <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);margin-bottom:8px;">Create &amp; Connect New Academy Branch</div>
                  <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px;margin-bottom:8px;">
                    <input id="sf-new-br-name" class="ds-input" placeholder="Branch Name (e.g. Negombo Knights Branch)" />
                    <input id="sf-new-br-city" class="ds-input" placeholder="City (e.g. Negombo)" />
                  </div>
                  <div style="display:flex;justify-content:flex-end;gap:6px;">
                    <button type="button" id="sf-cancel-new-branch" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
                    <button type="button" id="sf-save-new-branch" class="ds-btn ds-btn-primary ds-btn-sm">Create &amp; Select Branch</button>
                  </div>
                </div>

                <!-- Inline Quick Create Coach -->
                <div id="sf-new-coach-box" style="display:none;grid-column:span 2;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border-strong);">
                  <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);margin-bottom:8px;">Create &amp; Assign New Coach</div>
                  <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px;margin-bottom:8px;">
                    <input id="sf-new-coa-name" class="ds-input" placeholder="Coach Full Name" />
                    <select id="sf-new-coa-title" class="ds-select">
                      <option value="FI (FIDE Instructor)">FI (FIDE Instructor)</option>
                      <option value="FM (FIDE Master)">FM (FIDE Master)</option>
                      <option value="WFM (Woman FIDE Master)">WFM (Woman FIDE Master)</option>
                      <option value="CM (Candidate Master)">CM (Candidate Master)</option>
                      <option value="IM (International Master)">IM (International Master)</option>
                      <option value="GM (Grandmaster)">GM (Grandmaster)</option>
                      <option value="AGM (Arena Grandmaster)">AGM (Arena Grandmaster)</option>
                      <option value="AIM (Arena International Master)">AIM (Arena International Master)</option>
                      <option value="AFM (Arena FIDE Master)">AFM (Arena FIDE Master)</option>
                      <option value="ACM (Arena Candidate Master)">ACM (Arena Candidate Master)</option>
                      <option value="NI (National Instructor)">NI (National Instructor)</option>
                    </select>
                  </div>
                  <div style="display:flex;justify-content:flex-end;gap:6px;">
                    <button type="button" id="sf-cancel-new-coach" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
                    <button type="button" id="sf-save-new-coach" class="ds-btn ds-btn-primary ds-btn-sm">Create &amp; Select Coach</button>
                  </div>
                </div>

                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Batch / Level</label>
                  <select id="sf-batch" class="ds-select">
                    ${['Beginner / Foundation', 'Intermediate / FIDE Rated', 'Advanced / Master Squad'].map(bt => `<option ${editingStudent?.batch === bt ? 'selected' : ''}>${bt}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Monthly Fee (LKR)</label>
                  <input id="sf-fee" type="number" min="0" class="ds-input ds-num" value="${editingStudent?.monthlyFee !== undefined && editingStudent?.monthlyFee !== null ? Math.max(0, Number(editingStudent.monthlyFee) || 0) : 0}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Hours Per Day (Default: 2 hours)</label>
                  <input id="sf-hours-per-day" type="number" min="0.5" max="12" step="0.5" class="ds-input ds-num" value="${Number(editingStudent?.hoursPerDay ?? editingStudent?.dailyHours) || 2}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Joined / Enrolled Date</label>
                  <input id="sf-enrolled-date" type="date" class="ds-input ds-num" value="${escapeHtml((editingStudent?.enrolledDate || editingStudent?.createdAt || new Date().toISOString()).slice(0, 10))}" />
                </div>
                <div style="grid-column:span 2;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                    <label class="ds-caption" style="margin:0;font-weight:700;color:var(--ds-text);">Add Previous Months (Optional — before Joined Date)</label>
                  </div>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <input type="month" id="sf-prev-month-picker" class="ds-input" style="flex:1;min-width:150px;" />
                    <button type="button" id="sf-prev-month-add-btn" class="ds-btn ds-btn-secondary ds-btn-sm">+ Add Month</button>
                  </div>
                  <div id="sf-prev-months-list" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
                    ${(Array.isArray(editingStudent?.addedFeeMonths) ? editingStudent.addedFeeMonths : []).map(ym => `
                      <span class="ds-badge neutral sf-prev-chip" data-ym="${escapeHtml(ym)}" style="gap:6px;">
                        <span>${escapeHtml(formatYmLabel(ym))}</span>
                        <button type="button" class="sf-prev-chip-del" data-ym="${escapeHtml(ym)}" style="border:none;background:none;color:var(--ds-danger);cursor:pointer;padding:0;font-weight:800;">&times;</button>
                      </span>
                    `).join('')}
                  </div>
                  <input type="hidden" id="sf-prev-months-val" value="${escapeHtml(JSON.stringify(Array.isArray(editingStudent?.addedFeeMonths) ? editingStudent.addedFeeMonths : []))}" />
                </div>
              </div>
            </div>
            <div id="sf-form-error" style="display:none;padding:10px 12px;border-radius:8px;background:var(--ds-danger-bg);border:1px solid var(--ds-danger-border);color:var(--ds-danger);font-size:12.5px;"></div>
          </div>

          <div style="padding:14px 22px;border-top:1px solid var(--ds-border);display:flex;justify-content:flex-end;gap:10px;background:var(--ds-surface);">
            <button id="sf-cancel-btn" type="button" class="ds-btn ds-btn-secondary">Cancel</button>
            <button id="sf-save-btn" type="button" class="ds-btn ds-btn-primary">Save Student</button>
          </div>
        </div>
      </div>
    ` : ''}
  `;

  // Event Bindings
  const openDrawer = (stuId = null) => {
    if (!canManageStudents) return;
    editingStudentId = stuId;
    showStudentDrawer = true;
    openRowMenuId = null;
    renderCustomersView(container, store, switchTab);
  };
  const closeDrawer = () => {
    showStudentDrawer = false;
    editingStudentId = null;
    renderCustomersView(container, store, switchTab);
  };

  container.querySelector('#stu-toggle-form')?.addEventListener('click', () => openDrawer(null));
  container.querySelector('#stu-import-excel-btn')?.addEventListener('click', () => {
    openStudentExcelImportModal(store, {
      defaultBranchId: filterBranch !== 'ALL' ? filterBranch : '',
      onImported: () => renderCustomersView(container, store, switchTab, tabOptions)
    });
  });
  container.querySelector('#stu-merge-dup-btn')?.addEventListener('click', () => {
    openMergeStudentsModal(store, {
      onMerged: () => renderCustomersView(container, store, switchTab, tabOptions)
    });
  });
  container.querySelector('#stu-empty-add')?.addEventListener('click', () => openDrawer(null));
  container.querySelector('#stu-drawer-close')?.addEventListener('click', closeDrawer);
  container.querySelector('#sf-cancel-btn')?.addEventListener('click', closeDrawer);
  bindSafeBackdropClose(container.querySelector('#stu-drawer-backdrop'), closeDrawer);

  container.querySelector('#sf-photo-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const dataUrl = await openProfilePhotoCropModal(file, { title: 'Crop & Fit Student Photo', maxSize: 420 });
      const dataInput = container.querySelector('#sf-photo-data');
      const prev = container.querySelector('#sf-photo-preview');
      const clr = container.querySelector('#sf-photo-clear');
      if (dataInput) dataInput.value = dataUrl;
      if (prev) prev.innerHTML = `<img src="${dataUrl}" alt="Preview" style="width:100%;height:100%;object-fit:cover;" />`;
      if (clr) clr.style.display = 'inline-flex';
    } catch (err) {
      if (err?.message !== 'CANCELLED') {
        showToast(err?.message || 'Could not process student image.', 'error');
      }
    }
  });

  container.querySelector('#sf-photo-clear')?.addEventListener('click', () => {
    const dataInput = container.querySelector('#sf-photo-data');
    const prev = container.querySelector('#sf-photo-preview');
    const clr = container.querySelector('#sf-photo-clear');
    const fileInput = container.querySelector('#sf-photo-input');
    if (dataInput) dataInput.value = '';
    if (fileInput) fileInput.value = '';
    if (prev) prev.innerHTML = Icon('user', { size: 22 });
    if (clr) clr.style.display = 'none';
  });

  const prevMonthsHidden = container.querySelector('#sf-prev-months-val');
  const prevMonthsList = container.querySelector('#sf-prev-months-list');
  const prevMonthPicker = container.querySelector('#sf-prev-month-picker');
  const syncPrevMonthChips = (arr) => {
    const clean = Array.from(new Set(arr.filter(m => /^\d{4}-\d{2}$/.test(String(m))))).sort();
    if (prevMonthsHidden) prevMonthsHidden.value = JSON.stringify(clean);
    if (prevMonthsList) {
      prevMonthsList.innerHTML = clean.map(ym => `
        <span class="ds-badge neutral sf-prev-chip" data-ym="${escapeHtml(ym)}" style="gap:6px;">
          <span>${escapeHtml(formatYmLabel(ym))}</span>
          <button type="button" class="sf-prev-chip-del" data-ym="${escapeHtml(ym)}" style="border:none;background:none;color:var(--ds-danger);cursor:pointer;padding:0;font-weight:800;">&times;</button>
        </span>
      `).join('');
      prevMonthsList.querySelectorAll('.sf-prev-chip-del').forEach(btn => {
        btn.addEventListener('click', () => {
          syncPrevMonthChips(clean.filter(x => x !== btn.dataset.ym));
        });
      });
    }
  };
  if (prevMonthsList) {
    prevMonthsList.querySelectorAll('.sf-prev-chip-del').forEach(btn => {
      btn.addEventListener('click', () => {
        try {
          const cur = JSON.parse(prevMonthsHidden?.value || '[]');
          syncPrevMonthChips(Array.isArray(cur) ? cur.filter(x => x !== btn.dataset.ym) : []);
        } catch (_) {}
      });
    });
  }
  container.querySelector('#sf-prev-month-add-btn')?.addEventListener('click', () => {
    const val = prevMonthPicker?.value || '';
    if (!/^\d{4}-\d{2}$/.test(val)) return showToast('Select a month (YYYY-MM) to add.', 'error');
    try {
      const cur = JSON.parse(prevMonthsHidden?.value || '[]');
      syncPrevMonthChips([...(Array.isArray(cur) ? cur : []), val]);
      if (prevMonthPicker) prevMonthPicker.value = '';
    } catch (_) {}
  });

  // Inline Quick Create Branch & Coach (Connected across entire system)
  const brSelect = container.querySelector('#sf-branch');
  const brBox = container.querySelector('#sf-new-branch-box');
  const openNewBranchBox = () => {
    if (brBox) {
      brBox.style.display = 'block';
      container.querySelector('#sf-new-br-name')?.focus();
    }
  };
  const coaSelect = container.querySelector('#sf-coach');
  const updateBranchCoachesHint = () => {
    const selBr = branches.find(b => b.id === brSelect?.value);
    const brCoaches = selBr
      ? coaches.filter(c => c.id === selBr.headCoachId || c.branchId === selBr.id || (c.branchName && c.branchName.trim().toLowerCase() === selBr.name.trim().toLowerCase()))
      : [];
    const hintEl = container.querySelector('#sf-branch-coaches-hint');
    if (hintEl) {
      hintEl.textContent = brCoaches.length > 0
        ? `Auto-applies (${brCoaches.length}): ${brCoaches.map(c => (c.fideTitle && c.fideTitle !== 'None / Executive Official' ? c.fideTitle.split(' ')[0] + ' ' : '') + c.name).join(', ')}`
        : 'All coaches in the selected branch apply automatically.';
    }
    if (coaSelect && brCoaches[0] && coaSelect.value !== '__NEW__') {
      coaSelect.value = brCoaches[0].id;
    }
  };
  updateBranchCoachesHint();
  container.querySelector('#sf-toggle-new-branch')?.addEventListener('click', openNewBranchBox);
  brSelect?.addEventListener('change', () => {
    if (brSelect.value === '__NEW__') openNewBranchBox();
    else updateBranchCoachesHint();
  });
  container.querySelector('#sf-cancel-new-branch')?.addEventListener('click', () => {
    if (brBox) brBox.style.display = 'none';
    if (brSelect && brSelect.value === '__NEW__' && branches[0]) brSelect.value = branches[0].id;
  });
  container.querySelector('#sf-save-new-branch')?.addEventListener('click', () => {
    const bName = container.querySelector('#sf-new-br-name')?.value?.trim();
    const bCity = container.querySelector('#sf-new-br-city')?.value?.trim() || 'Sri Lanka';
    if (!bName) return showToast('Please enter the new branch name.', 'error');
    const coachIdVal = container.querySelector('#sf-coach')?.value;
    const createdBr = store.saveBranch({
      name: bName,
      city: bCity,
      address: bCity,
      headCoachId: coachIdVal && coachIdVal !== '__NEW__' ? coachIdVal : undefined
    });
    if (brSelect && createdBr) {
      const newOpt = document.createElement('option');
      newOpt.value = createdBr.id;
      newOpt.textContent = createdBr.name;
      const createOpt = brSelect.querySelector('option[value="__NEW__"]');
      if (createOpt) brSelect.insertBefore(newOpt, createOpt);
      else brSelect.appendChild(newOpt);
      brSelect.value = createdBr.id;
    }
    if (brBox) brBox.style.display = 'none';
    showToast(`Branch "${createdBr.name}" created & connected across the system!`, 'success');
  });

  const coaBox = container.querySelector('#sf-new-coach-box');
  const openNewCoachBox = () => {
    if (coaBox) {
      coaBox.style.display = 'block';
      container.querySelector('#sf-new-coa-name')?.focus();
    }
  };
  container.querySelector('#sf-toggle-new-coach')?.addEventListener('click', openNewCoachBox);
  coaSelect?.addEventListener('change', () => {
    if (coaSelect.value === '__NEW__') openNewCoachBox();
  });
  container.querySelector('#sf-cancel-new-coach')?.addEventListener('click', () => {
    if (coaBox) coaBox.style.display = 'none';
    if (coaSelect && coaSelect.value === '__NEW__' && coaches[0]) coaSelect.value = coaches[0].id;
  });
  container.querySelector('#sf-save-new-coach')?.addEventListener('click', () => {
    const cName = container.querySelector('#sf-new-coa-name')?.value?.trim();
    const cTitle = container.querySelector('#sf-new-coa-title')?.value || 'FI (FIDE Instructor)';
    if (!cName) return showToast('Please enter the new coach name.', 'error');
    const brIdVal = brSelect?.value;
    const createdCoa = store.saveCoach({
      name: cName,
      fideTitle: cTitle,
      branchId: brIdVal && brIdVal !== '__NEW__' ? brIdVal : undefined
    });
    if (coaSelect && createdCoa) {
      const newOpt = document.createElement('option');
      newOpt.value = createdCoa.id;
      newOpt.textContent = (createdCoa.fideTitle ? createdCoa.fideTitle.split(' ')[0] + ' ' : '') + createdCoa.name;
      const createOpt = coaSelect.querySelector('option[value="__NEW__"]');
      if (createOpt) coaSelect.insertBefore(newOpt, createOpt);
      else coaSelect.appendChild(newOpt);
      coaSelect.value = createdCoa.id;
    }
    if (coaBox) coaBox.style.display = 'none';
    showToast(`Coach "${createdCoa.name}" created & assigned!`, 'success');
  });

  container.querySelector('#stu-help-btn')?.addEventListener('click', () => {
    showToast('Tracks Student No, Official FIDE ID, Parent/WhatsApp contacts, Attendance %, and Tournament Achievements.', 'info', 4500);
  });

  container.querySelector('#stu-kpi-fees-due')?.addEventListener('click', () => {
    filterStatus = filterStatus === 'fees_due' ? 'ALL' : 'fees_due';
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });

  let isSavingStudentProfile = false;
  container.querySelector('#sf-save-btn')?.addEventListener('click', async () => {
    if (isSavingStudentProfile) return;
    const sfSaveBtn = container.querySelector('#sf-save-btn');
    const name = container.querySelector('#sf-name')?.value?.trim();
    const rawPhone = container.querySelector('#sf-phone')?.value?.trim() || '';
    const email = (container.querySelector('#sf-email')?.value?.trim() || '').toLowerCase();
    const portalEnabled = Boolean(container.querySelector('#sf-portal-enabled')?.checked);
    const portalAllowGoogle = Boolean(container.querySelector('#sf-portal-google')?.checked);
    const portalPassword = container.querySelector('#sf-portal-password')?.value?.trim() || '';
    const errEl = container.querySelector('#sf-form-error');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
    if (!name) {
      if (errEl) { errEl.style.display = 'block'; errEl.textContent = 'Student full name is required.'; }
      return;
    }
    if (!rawPhone) {
      if (errEl) { errEl.style.display = 'block'; errEl.textContent = 'Contact / parent phone number is required.'; }
      return;
    }
    if (portalEnabled && !email && portalPassword) {
      if (errEl) { errEl.style.display = 'block'; errEl.textContent = 'Enter a Student Login Email to assign a portal password.'; }
      return;
    }
    isSavingStudentProfile = true;
    const origSfLabel = sfSaveBtn ? sfSaveBtn.textContent : '';
    if (sfSaveBtn) { sfSaveBtn.disabled = true; sfSaveBtn.textContent = 'Saving...'; }
    try {
      const cleanPhone = rawPhone.replace(/[^\d+]/g, '');
      const previousEmail = editingStudent?.email || linkedPortalUser?.email || '';
      const saved = store.saveStudent({
        id: editingStudentId || undefined,
        studentNo: container.querySelector('#sf-no')?.value?.trim(),
        name,
        fideId: container.querySelector('#sf-fide')?.value?.trim(),
        rating: Number(container.querySelector('#sf-rating')?.value) || 1200,
        branchId: container.querySelector('#sf-branch')?.value,
        coachId: container.querySelector('#sf-coach')?.value,
        batch: container.querySelector('#sf-batch')?.value,
        ageCategory: container.querySelector('#sf-agecat')?.value,
        parentName: container.querySelector('#sf-parent')?.value?.trim(),
        parentPhone: cleanPhone,
        phone: cleanPhone,
        whatsappPhone: (container.querySelector('#sf-wa')?.value?.trim() || cleanPhone).replace(/[^\d+]/g, ''),
        email,
        portalEnabled: portalEnabled && Boolean(email),
        portalAllowGoogle,
        monthlyFee: (() => {
          const raw = container.querySelector('#sf-fee')?.value;
          return raw !== undefined && raw !== '' ? Math.max(0, Number(raw) || 0) : 0;
        })(),
        hoursPerDay: Math.max(0.5, Number(container.querySelector('#sf-hours-per-day')?.value) || 2),
        enrolledDate: container.querySelector('#sf-enrolled-date')?.value || undefined,
        addedFeeMonths: (() => {
          try {
            const parsed = JSON.parse(container.querySelector('#sf-prev-months-val')?.value || '[]');
            return Array.isArray(parsed) ? parsed : [];
          } catch (_) { return []; }
        })(),
        photoUrl: container.querySelector('#sf-photo-data')?.value ?? (editingStudent?.photoUrl || ''),
        school: container.querySelector('#sf-school')?.value?.trim(),
        address: container.querySelector('#sf-address')?.value?.trim()
      });
      editingStudentId = saved.id;
      activeStudentId = saved.id;

      if (email || linkedPortalUser) {
        try {
          const res = await store.syncStudentPortalAccount(saved, {
            previousEmail,
            portalEnabled: portalEnabled && Boolean(email),
            password: portalPassword,
            allowGoogle: portalAllowGoogle
          });
          if (res?.status === 'created') {
            showToast(`Student "${saved.name}" saved & portal login created for ${saved.email}.`, 'success');
          } else if (res?.status === 'updated') {
            showToast(`Student "${saved.name}" & portal access updated (${saved.email}).`, 'success');
          } else if (res?.status === 'disabled') {
            showToast(`Student "${saved.name}" saved (portal access disabled).`, 'info');
          } else {
            showToast(`Student "${saved.name}" (${saved.studentNo}) saved.`, 'success');
          }
        } catch (portalErr) {
          if (errEl) {
            errEl.style.display = 'block';
            errEl.textContent = `Student profile saved, but portal login setup needs attention: ${portalErr.message}`;
          }
          showToast(portalErr.message || 'Portal login setup failed.', 'warning');
          return;
        }
      } else {
        showToast(`Student "${saved.name}" (${saved.studentNo}) saved.`, 'success');
      }

      showStudentDrawer = false;
      editingStudentId = null;
      renderCustomersView(container, store, switchTab);
    } finally {
      isSavingStudentProfile = false;
      if (sfSaveBtn && sfSaveBtn.isConnected) {
        sfSaveBtn.disabled = false;
        sfSaveBtn.textContent = origSfLabel;
      }
    }
  });

  container.querySelector('#sf-sync-fide-btn')?.addEventListener('click', async () => {
    const fid = String(container.querySelector('#sf-fide')?.value || '').replace(/\D/g, '');
    if (!fid) return showToast('Enter a numeric FIDE ID first.', 'warning');
    if (!isCloudflareConfigured()) {
      window.open(`https://ratings.fide.com/profile/${encodeURIComponent(fid)}`, '_blank', 'noopener');
      return showToast('Cloudflare Worker not connected yet — opened FIDE profile in a new tab.', 'info');
    }
    try {
      showToast(`Looking up FIDE #${fid}...`, 'info');
      const fide = await cloudflareFetchFidePlayer(fid);
      const nameEl = container.querySelector('#sf-name');
      const ratingEl = container.querySelector('#sf-rating');
      if (nameEl && !nameEl.value.trim() && fide.name) nameEl.value = fide.name;
      if (ratingEl && fide.rating) ratingEl.value = fide.rating;
      showToast(`Found ${fide.name} (ELO ${fide.rating}${fide.federation ? ' · ' + fide.federation : ''})`, 'success');
    } catch (err) {
      showToast(err.message || 'FIDE lookup failed.', 'error');
    }
  });

  container.querySelector('#stu-search')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart || 0;
    searchQuery = e.target.value;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
    const nextInp = container.querySelector('#stu-search');
    if (nextInp) {
      nextInp.focus();
      try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
    }
  });
  container.querySelector('#stu-filter-branch')?.addEventListener('change', (e) => {
    filterBranch = e.target.value;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-filter-batch')?.addEventListener('change', (e) => {
    filterBatch = e.target.value;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-filter-status')?.addEventListener('change', (e) => {
    filterStatus = e.target.value;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-sort')?.addEventListener('change', (e) => {
    sortBy = e.target.value || 'DEFAULT';
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });

  const clearAllFilters = () => {
    searchQuery = '';
    filterBranch = 'ALL';
    filterBatch = 'ALL';
    filterStatus = 'ALL';
    sortBy = 'DEFAULT';
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  };
  container.querySelector('#stu-clear-filters')?.addEventListener('click', clearAllFilters);
  container.querySelector('#stu-empty-clear')?.addEventListener('click', clearAllFilters);
  container.querySelector('#stu-m-empty-clear')?.addEventListener('click', clearAllFilters);
  container.querySelector('#stu-m-empty-add')?.addEventListener('click', () => container.querySelector('#stu-toggle-form')?.click());
  container.querySelector('#stu-m-add-btn')?.addEventListener('click', () => container.querySelector('#stu-toggle-form')?.click());
  container.querySelector('#stu-m-kpi-fees-due')?.addEventListener('click', () => {
    filterStatus = filterStatus === 'fees_due' ? 'ALL' : 'fees_due';
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-m-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
    const inp = container.querySelector('#stu-m-search');
    if (inp) { inp.focus(); inp.setSelectionRange(searchQuery.length, searchQuery.length); }
  });
  container.querySelector('#stu-m-search-clear')?.addEventListener('click', () => {
    searchQuery = '';
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });
  container.querySelectorAll('.stu-m-pill[data-m-status]').forEach(btn => {
    btn.addEventListener('click', () => {
      const st = btn.dataset.mStatus || 'ALL';
      if (st === 'ALL') { filterStatus = 'ALL'; filterBranch = 'ALL'; }
      else { filterStatus = filterStatus === st ? 'ALL' : st; }
      currentPage = 1;
      renderCustomersView(container, store, switchTab);
    });
  });
  container.querySelector('.stu-m-view-toggle')?.addEventListener('click', (e) => {
    viewMode = e.currentTarget.dataset.mode === 'cards' ? 'cards' : 'table';
    renderCustomersView(container, store, switchTab);
  });

  // Mobile Filters Bottom Sheet (Branch, Batch, Status, Sort)
  const openStudentFiltersSheet = () => {
    document.getElementById('stu-filters-sheet-backdrop')?.remove();
    const sheet = document.createElement('div');
    sheet.id = 'stu-filters-sheet-backdrop';
    sheet.className = 'ncu-bs-backdrop';
    sheet.innerHTML = `
      <div class="ncu-bs-sheet" role="dialog" aria-modal="true" aria-label="Student filters">
        <div class="ncu-bs-handle"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <h3 style="margin:0;font-size:18px;font-weight:800;color:var(--ds-text);">Filters &amp; Sort</h3>
          <button type="button" id="stu-bs-close" class="ds-btn ds-btn-ghost ds-btn-icon" style="min-width:44px;min-height:44px;" aria-label="Close filters">${Icon('x', { size: 18 })}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:6px;">Branch</label>
            <select id="stu-bs-branch" class="ds-select" style="height:44px;border-radius:14px;">
              <option value="ALL">All branches</option>
              ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${filterBranch === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:6px;">Batch / Level</label>
            <select id="stu-bs-batch" class="ds-select" style="height:44px;border-radius:14px;">
              <option value="ALL">All batches</option>
              <option value="Beginner / Foundation" ${filterBatch === 'Beginner / Foundation' ? 'selected' : ''}>Beginner / Foundation</option>
              <option value="Intermediate / FIDE Rated" ${filterBatch === 'Intermediate / FIDE Rated' ? 'selected' : ''}>Intermediate / FIDE Rated</option>
              <option value="Advanced / Master Squad" ${filterBatch === 'Advanced / Master Squad' ? 'selected' : ''}>Advanced / Master Squad</option>
            </select>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:6px;">Status &amp; Fee</label>
            <select id="stu-bs-status" class="ds-select" style="height:44px;border-radius:14px;">
              <option value="ALL" ${filterStatus === 'ALL' ? 'selected' : ''}>All status</option>
              ${!isCoachView ? `
                <option value="paid" ${filterStatus === 'paid' ? 'selected' : ''}>Paid Only</option>
                <option value="free" ${filterStatus === 'free' ? 'selected' : ''}>NCU CHILDS</option>
                <option value="frozen" ${filterStatus === 'frozen' ? 'selected' : ''}>Frozen (Ice)</option>
                <option value="fees_due" ${filterStatus === 'fees_due' ? 'selected' : ''}>Fees due</option>
              ` : ''}
              <option value="active" ${filterStatus === 'active' ? 'selected' : ''}>Active</option>
              <option value="inactive" ${filterStatus === 'inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:6px;">Sort By</label>
            <select id="stu-bs-sort" class="ds-select" style="height:44px;border-radius:14px;">
              <option value="DEFAULT" ${sortBy === 'DEFAULT' ? 'selected' : ''}>Default Order</option>
              ${!isCoachView ? `
                <option value="MONEY_DESC" ${sortBy === 'MONEY_DESC' ? 'selected' : ''}>Money: High → Low</option>
                <option value="MONEY_ASC" ${sortBy === 'MONEY_ASC' ? 'selected' : ''}>Money: Low → High</option>
                <option value="FREE_FIRST" ${sortBy === 'FREE_FIRST' ? 'selected' : ''}>NCU CHILDS First</option>
                <option value="PAID_FIRST" ${sortBy === 'PAID_FIRST' ? 'selected' : ''}>Paid First</option>
                <option value="DUE_FIRST" ${sortBy === 'DUE_FIRST' ? 'selected' : ''}>Fees Due First</option>
              ` : ''}
              <option value="NAME_ASC" ${sortBy === 'NAME_ASC' ? 'selected' : ''}>Name (A → Z)</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:20px;">
          <button type="button" id="stu-bs-reset" class="ds-btn ds-btn-secondary" style="flex:1;min-height:46px;border-radius:14px;">Reset</button>
          <button type="button" id="stu-bs-apply" class="ds-btn ds-btn-primary" style="flex:1.5;min-height:46px;border-radius:14px;">Apply</button>
        </div>
      </div>
    `;
    document.body.appendChild(sheet);
    const close = () => sheet.remove();
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
    sheet.querySelector('#stu-bs-close')?.addEventListener('click', close);
    sheet.querySelector('#stu-bs-reset')?.addEventListener('click', () => { close(); clearAllFilters(); });
    sheet.querySelector('#stu-bs-apply')?.addEventListener('click', () => {
      filterBranch = sheet.querySelector('#stu-bs-branch')?.value || 'ALL';
      filterBatch = sheet.querySelector('#stu-bs-batch')?.value || 'ALL';
      filterStatus = sheet.querySelector('#stu-bs-status')?.value || 'ALL';
      sortBy = sheet.querySelector('#stu-bs-sort')?.value || 'DEFAULT';
      currentPage = 1;
      close();
      renderCustomersView(container, store, switchTab);
    });
  };
  container.querySelector('#stu-m-filters-btn')?.addEventListener('click', openStudentFiltersSheet);
  container.querySelector('#stu-m-branch-pill')?.addEventListener('click', openStudentFiltersSheet);

  // Mobile Actions Bottom Sheet (Export CSV, Help, Register)
  container.querySelector('#stu-m-actions-btn')?.addEventListener('click', () => {
    document.getElementById('stu-actions-sheet-backdrop')?.remove();
    const sheet = document.createElement('div');
    sheet.id = 'stu-actions-sheet-backdrop';
    sheet.className = 'ncu-bs-backdrop';
    sheet.innerHTML = `
      <div class="ncu-bs-sheet" role="dialog" aria-modal="true" aria-label="Student actions">
        <div class="ncu-bs-handle"></div>
        <h3 style="margin:0 0 12px;font-size:17px;font-weight:800;color:var(--ds-text);">Student Actions</h3>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" id="stu-act-bs-add" class="ds-btn ds-btn-primary" style="justify-content:flex-start;min-height:46px;border-radius:14px;">${Icon('plus', { size: 17 })}<span>Register New Student</span></button>
          <button type="button" id="stu-act-bs-export" class="ds-btn ds-btn-secondary" style="justify-content:flex-start;min-height:46px;border-radius:14px;">${Icon('download', { size: 17 })}<span>Export Students CSV (${filtered.length})</span></button>
          <button type="button" id="stu-act-bs-help" class="ds-btn ds-btn-secondary" style="justify-content:flex-start;min-height:46px;border-radius:14px;">${Icon('help-circle', { size: 17 })}<span>About Students Directory</span></button>
        </div>
      </div>
    `;
    document.body.appendChild(sheet);
    const close = () => sheet.remove();
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
    sheet.querySelector('#stu-act-bs-add')?.addEventListener('click', () => { close(); container.querySelector('#stu-toggle-form')?.click(); });
    sheet.querySelector('#stu-act-bs-export')?.addEventListener('click', () => { close(); exportCsv(filtered); });
    sheet.querySelector('#stu-act-bs-help')?.addEventListener('click', () => { close(); container.querySelector('#stu-help-btn')?.click(); });
  });

  container.querySelector('#stu-view-table')?.addEventListener('click', () => {
    viewMode = 'table';
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-view-cards')?.addEventListener('click', () => {
    viewMode = 'cards';
    renderCustomersView(container, store, switchTab);
  });

  const exportCsv = (rows) => {
    const headers = ['Student No', 'Name', 'FIDE ID', 'ELO', 'Branch', 'Coach', 'Parent', 'Phone', 'Attendance %', 'Points'];
    const lines = [headers.join(',')].concat(rows.map(s => [
      s.studentNo || '', s.name || '', s.fideId || '', s.rating || 1200,
      s.branchName || '', s.coachName || '', s.parentName || '',
      s.whatsappPhone || s.parentPhone || s.phone || '', s.attendancePct ?? 100, s.tournamentPoints ?? 0
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nintavur-chess-union-students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showToast(`Exported ${pluralize(rows.length, 'student')}.`, 'success');
  };
  container.querySelector('#stu-export-btn')?.addEventListener('click', () => exportCsv(filtered));
  container.querySelector('#stu-bulk-export')?.addEventListener('click', () => exportCsv(students.filter(s => selectedIds.has(s.id))));

  container.querySelector('#stu-select-all')?.addEventListener('change', (e) => {
    if (e.target.checked) pageItems.forEach(s => selectedIds.add(s.id));
    else pageItems.forEach(s => selectedIds.delete(s.id));
    renderCustomersView(container, store, switchTab);
  });
  container.querySelectorAll('.stu-row-check').forEach(cb => {
    cb.addEventListener('change', (e) => {
      if (e.target.checked) selectedIds.add(cb.dataset.id);
      else selectedIds.delete(cb.dataset.id);
      renderCustomersView(container, store, switchTab);
    });
  });
  container.querySelector('#stu-bulk-clear')?.addEventListener('click', () => {
    selectedIds.clear();
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-bulk-wa')?.addEventListener('click', () => {
    const first = students.find(s => selectedIds.has(s.id));
    if (first) sendWhatsAppToStudent(first, buildStudentProgressReportMessage(first, store));
  });

  const openProfile = (id) => {
    activeStudentId = id;
    activeProfileTab = 'overview';
    openRowMenuId = null;
    renderCustomersView(container, store, switchTab);
  };

  container.querySelectorAll('.stu-table-row, .stu-row-card').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.stu-quick-fee-btn, .stu-menu-btn, .stu-wa-btn, .stu-sms-btn, .stu-open-btn, .stu-row-check, button, input, a')) return;
      openProfile(el.dataset.id);
    });
  });
  container.querySelectorAll('.stu-open-btn').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      openProfile(el.dataset.id);
    });
  });
  container.querySelectorAll('.stu-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => openDrawer(btn.dataset.id));
  });

  // Quick Confirm Fee Payment modal directly from Students list Paid/Due badge
  container.querySelectorAll('.stu-quick-fee-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isStudentReadOnlyMode || (!canManageStudents && !canBillStudents)) return;
      const stu = students.find(x => String(x.id) === String(btn.dataset.id));
      if (!stu || typeof store.setStudentMonthlyFeeStatus !== 'function') return;

      document.getElementById('stu-quick-fee-modal')?.remove();
      const nowD = new Date();
      const curYM = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}`;
      const todayIso = nowD.toISOString().slice(0, 10);
      const curMonthLbl = formatYmLabel(curYM);
      const isCurrentlyFree = stu.feeStatus === 'Free';
      const isCurrentlyFrozen = stu.feeStatus === 'Frozen';
      const isCurrentlyDue = !isCurrentlyFree && !isCurrentlyFrozen && hasFeesDue(stu, orders);
      const isProtectedPaid = !isCurrentlyDue && !isCurrentlyFree && !isCurrentlyFrozen;
      const baseAmt = Number(stu.monthlyFee) || 4500;
      let chosenStatus = isCurrentlyDue ? 'Paid' : 'Paid';

      const backdrop = document.createElement('div');
      backdrop.id = 'stu-quick-fee-modal';
      backdrop.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;';
      backdrop.innerHTML = `
        <div class="ds-card" role="dialog" aria-modal="true" aria-label="Confirm Student Fee Payment" style="width:100%;max-width:420px;padding:20px;border-radius:20px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div>
              <div class="ds-caption" style="font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--ds-accent);">Monthly Fee Confirmation · ${escapeHtml(curMonthLbl)}</div>
              <h3 style="margin:3px 0 0;font-size:17px;font-weight:900;color:var(--ds-text);">${escapeHtml(stu.name)}</h3>
              <div class="ds-caption">${escapeHtml(stu.branchName || 'Academy')} · ${escapeHtml(stu.studentNo || '')}</div>
            </div>
            <button type="button" id="sqf-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
            ${[
              { k: 'Paid', lbl: '✓ Paid', bg: '#16a34a' },
              { k: 'Due', lbl: '⏱ Due', bg: '#dc2626' },
              { k: 'Free', lbl: '★ NCU CHILDS', bg: '#7c3aed' },
              { k: 'Frozen', lbl: '❄ Ice', bg: '#0284c7' }
            ].map(opt => `
              <button type="button" class="sqf-status-btn" data-st="${opt.k}" style="min-height:38px;border-radius:11px;border:2px solid ${chosenStatus === opt.k ? opt.bg : 'var(--ds-border)'};background:${chosenStatus === opt.k ? opt.bg : 'var(--ds-surface-2)'};color:${chosenStatus === opt.k ? '#ffffff' : 'var(--ds-text)'};font-size:12px;font-weight:800;cursor:pointer;">${opt.lbl}</button>
            `).join('')}
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Amount (Rs.)</label>
              <input type="number" id="sqf-amount" class="ds-input ds-num" value="${baseAmt}" min="0" step="100" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Payment Date</label>
              <input type="date" id="sqf-date" class="ds-input" value="${todayIso}" />
            </div>
          </div>

          ${isProtectedPaid ? `
            <div style="padding:10px 12px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);">
              <label class="ds-caption" style="display:block;font-weight:800;color:#b45309;margin-bottom:4px;">🔒 Already Paid — Enter Admin PIN (1234) to modify</label>
              <input type="password" id="sqf-pin" class="ds-input" placeholder="Enter PIN 1234" inputmode="numeric" />
              <div id="sqf-pin-err" style="display:none;color:#dc2626;font-size:11.5px;font-weight:700;margin-top:4px;"></div>
            </div>
          ` : ''}

          <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;border-top:1px solid var(--ds-border);">
            <button type="button" id="sqf-cancel" class="ds-btn ds-btn-secondary">Cancel</button>
            <button type="button" id="sqf-confirm" class="ds-btn ds-btn-primary" style="background:#16a34a;border-color:#16a34a;color:#fff;font-weight:800;">
              ${Icon('check', { size: 15, color: '#fff' })}<span id="sqf-confirm-lbl">Confirm Paid</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const closeModal = () => {
        document.removeEventListener('keydown', onEsc);
        backdrop.remove();
      };
      const onEsc = (ev) => { if (ev.key === 'Escape') closeModal(); };
      document.addEventListener('keydown', onEsc);
      backdrop.addEventListener('click', (ev) => { if (ev.target === backdrop) closeModal(); });
      backdrop.querySelector('#sqf-close')?.addEventListener('click', closeModal);
      backdrop.querySelector('#sqf-cancel')?.addEventListener('click', closeModal);

      const colorMap = { Paid: '#16a34a', Due: '#dc2626', Free: '#7c3aed', Frozen: '#0284c7' };
      const syncStatusBtns = () => {
        backdrop.querySelectorAll('.sqf-status-btn').forEach(b => {
          const active = b.dataset.st === chosenStatus;
          const col = colorMap[b.dataset.st] || '#2563eb';
          b.style.background = active ? col : 'var(--ds-surface-2)';
          b.style.borderColor = active ? col : 'var(--ds-border)';
          b.style.color = active ? '#ffffff' : 'var(--ds-text)';
        });
        const cBtn = backdrop.querySelector('#sqf-confirm');
        const cLbl = backdrop.querySelector('#sqf-confirm-lbl');
        if (cBtn) {
          cBtn.style.background = colorMap[chosenStatus] || '#16a34a';
          cBtn.style.borderColor = colorMap[chosenStatus] || '#16a34a';
        }
        if (cLbl) cLbl.textContent = `Confirm ${chosenStatus === 'Free' ? 'NCU CHILDS' : chosenStatus}`;
      };
      backdrop.querySelectorAll('.sqf-status-btn').forEach(b => {
        b.addEventListener('click', () => {
          chosenStatus = b.dataset.st || 'Paid';
          syncStatusBtns();
        });
      });

      backdrop.querySelector('#sqf-confirm')?.addEventListener('click', () => {
        if (isProtectedPaid) {
          const pinVal = String(backdrop.querySelector('#sqf-pin')?.value || '').trim();
          const pinErr = backdrop.querySelector('#sqf-pin-err');
          if (pinVal !== '1234') {
            if (pinErr) {
              pinErr.textContent = 'Incorrect PIN. Enter 1234 to modify a paid status.';
              pinErr.style.display = 'block';
            }
            backdrop.querySelector('#sqf-pin')?.focus();
            return;
          }
        }
        const amt = Number(backdrop.querySelector('#sqf-amount')?.value) || baseAmt;
        const dt = backdrop.querySelector('#sqf-date')?.value || todayIso;
        const res = store.setStudentMonthlyFeeStatus(stu.id, chosenStatus, {
          month: curYM,
          amount: amt,
          date: dt ? `${dt}T12:00:00` : undefined
        });
        closeModal();
        showToast(`${stu.name} (${curMonthLbl}) marked ${chosenStatus}!`, chosenStatus === 'Paid' ? 'success' : 'info');
        renderCustomersView(container, store, switchTab);
        if (chosenStatus === 'Paid' && res?.order) openInvoiceModal(res.order, store);
      });
    });
  });
  container.querySelectorAll('.stu-bill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!canBillStudents) return;
      const stu = students.find(s => s.id === btn.dataset.id);
      if (!stu) return;
      const draft = store.getPosDraft();
      draft.cxName = stu.name;
      draft.cxPhone = stu.whatsappPhone || stu.parentPhone || stu.phone || '';
      draft.cxAddress = stu.address || '';
      draft.activeCustomerRecord = stu;
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('shop_pos');
      else if (typeof switchTab === 'function') switchTab('shop_pos');
    });
  });
  container.querySelectorAll('.stu-archive-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!canManageStudents) return;
      const stu = students.find(s => s.id === btn.dataset.id);
      if (stu) {
        store.saveStudent({ ...stu, status: 'Inactive', archived: true });
        openRowMenuId = null;
        showToast(`Archived ${stu.name}.`, 'info');
        renderCustomersView(container, store, switchTab);
      }
    });
  });
  document.getElementById('stu-floating-row-menu')?.remove();

  const closeFloatingRowMenu = () => {
    document.getElementById('stu-floating-row-menu')?.remove();
    openRowMenuId = null;
  };

  container.querySelectorAll('.stu-menu-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isStudentReadOnlyMode) return;
      const stuId = btn.dataset.id;
      const wasOpen = openRowMenuId === stuId && Boolean(document.getElementById('stu-floating-row-menu'));
      closeFloatingRowMenu();
      if (wasOpen) return;

      const stu = students.find(s => String(s.id) === String(stuId));
      if (!stu) return;
      openRowMenuId = stuId;

      const rect = btn.getBoundingClientRect();
      const menu = document.createElement('div');
      menu.id = 'stu-floating-row-menu';
      menu.className = 'ds-card';
      menu.style.cssText = 'position:fixed;z-index:99995;width:190px;padding:6px;box-shadow:0 14px 36px rgba(2,6,23,0.38);text-align:left;visibility:hidden;';
      menu.innerHTML = `
        <button type="button" class="ds-cmdk-item" data-act="view"><span>${Icon('eye', { size: 14 })} View profile</span></button>
        <button type="button" class="ds-cmdk-item" data-act="edit"><span>${Icon('edit', { size: 14 })} Edit student</span></button>
        <button type="button" class="ds-cmdk-item" data-act="bill"><span>${Icon('wallet', { size: 14 })} Record payment</span></button>
        <button type="button" class="ds-cmdk-item" data-act="wa"><span>${Icon('message-circle', { size: 14 })} Send WhatsApp</span></button>
        <button type="button" class="ds-cmdk-item" data-act="archive" style="color:var(--ds-warning,#d97706);"><span>${Icon('archive', { size: 14 })} Archive</span></button>
        ${isSuperAdminUser ? `<button type="button" class="ds-cmdk-item" data-act="delete" style="color:var(--ds-danger,#dc2626);"><span>${Icon('trash', { size: 14 })} Delete student</span></button>` : ''}
      `;
      document.body.appendChild(menu);

      const mH = menu.offsetHeight || 195;
      const mW = menu.offsetWidth || 190;
      const openAbove = rect.bottom + mH + 12 > window.innerHeight && rect.top - mH - 8 > 8;
      const topPos = openAbove ? Math.max(8, rect.top - mH - 6) : Math.min(window.innerHeight - mH - 8, rect.bottom + 6);
      const leftPos = Math.max(8, Math.min(window.innerWidth - mW - 8, rect.right - mW));
      menu.style.top = `${Math.round(topPos)}px`;
      menu.style.left = `${Math.round(leftPos)}px`;
      menu.style.visibility = 'visible';

      menu.addEventListener('click', (ev) => ev.stopPropagation());
      menu.querySelector('[data-act="view"]')?.addEventListener('click', () => {
        closeFloatingRowMenu();
        openProfile(stu.id);
      });
      menu.querySelector('[data-act="edit"]')?.addEventListener('click', () => {
        closeFloatingRowMenu();
        openDrawer(stu.id);
      });
      menu.querySelector('[data-act="bill"]')?.addEventListener('click', () => {
        closeFloatingRowMenu();
        const draft = store.getPosDraft();
        draft.cxName = stu.name;
        draft.cxPhone = stu.whatsappPhone || stu.parentPhone || stu.phone || '';
        draft.cxAddress = stu.address || '';
        draft.activeCustomerRecord = stu;
        if (typeof window.__navigateToTab === 'function') window.__navigateToTab('shop_pos');
        else if (typeof switchTab === 'function') switchTab('shop_pos');
      });
      menu.querySelector('[data-act="wa"]')?.addEventListener('click', () => {
        closeFloatingRowMenu();
        sendWhatsAppToStudent(stu, buildStudentProgressReportMessage(stu, store));
      });
      menu.querySelector('[data-act="archive"]')?.addEventListener('click', () => {
        closeFloatingRowMenu();
        store.saveStudent({ ...stu, status: 'Inactive', archived: true });
        showToast(`Archived ${stu.name}.`, 'info');
        renderCustomersView(container, store, switchTab);
      });
      menu.querySelector('[data-act="delete"]')?.addEventListener('click', () => {
        closeFloatingRowMenu();
        openDeleteStudentConfirm(stu);
      });

      const onOutsideClick = (ev) => {
        if (menu.contains(ev.target) || btn.contains(ev.target)) return;
        closeFloatingRowMenu();
        document.removeEventListener('click', onOutsideClick);
        window.removeEventListener('keydown', onEsc);
      };
      const onEsc = (kev) => {
        if (kev.key === 'Escape') {
          closeFloatingRowMenu();
          document.removeEventListener('click', onOutsideClick);
          window.removeEventListener('keydown', onEsc);
        }
      };
      setTimeout(() => {
        document.addEventListener('click', onOutsideClick);
        window.addEventListener('keydown', onEsc);
      }, 30);
    });
  });
  container.querySelectorAll('.stu-wa-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!canChatParents) return;
      const stu = students.find(s => s.id === btn.dataset.id);
      if (stu) sendWhatsAppToStudent(stu, buildStudentProgressReportMessage(stu, store));
    });
  });
  container.querySelectorAll('.stu-sms-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!canChatParents) return;
      const stu = students.find(s => s.id === btn.dataset.id);
      if (stu) sendSmsToStudent(stu, buildStudentProgressReportMessage(stu, store));
    });
  });
  bindAdminNameRequestsHandlers(container, store, () => renderCustomersView(container, store, switchTab));
}
