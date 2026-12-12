// ==========================================================================
// NINTAVUR CHESS UNION — STUDENTS, PARENTS & FIDE DIRECTORY + 360 PROFILE
// Reference SaaS Implementation • Zero Emojis • Accessible • Light & Dark
// ==========================================================================
import { showToast, escapeHtml, formatCurrency, formatDate } from '../utils/helpers.js';
import { openInvoiceModal } from './InvoiceModal.js';
import { cloudflareFetchFidePlayer, isCloudflareConfigured } from '../store/cloudflareService.js';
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

export function detectCustomerGender(customerOrTitle) {
  const g = typeof customerOrTitle === 'object' ? (customerOrTitle?.gender || '') : '';
  const isGirl = /girl|female|mrs|ms|miss/i.test(String(g || customerOrTitle || ''));
  return isGirl
    ? { gender: 'female', label: 'Girl', color: '#be185d', badgeBg: '#fdf2f8', badgeColor: '#be185d' }
    : { gender: 'male', label: 'Boy', color: '#1d4ed8', badgeBg: '#eff6ff', badgeColor: '#1d4ed8' };
}

let activeStudentId = null;
let activeProfileTab = 'overview'; // 'overview' | 'fees' | 'attendance' | 'tournaments' | 'contacts' | 'notes'
let searchQuery = '';
let filterBranch = 'ALL';
let filterBatch = 'ALL';
let filterStatus = 'ALL'; // 'ALL' | 'active' | 'inactive' | 'fees_due'
let viewMode = 'table'; // 'table' | 'cards'
let currentPage = 1;
let pageSize = 10;
let selectedIds = new Set();
let showStudentDrawer = false;
let editingStudentId = null;
let openRowMenuId = null;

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
  const matchedCoach = coaches.find(c => c.id === student.coachId)
    || coaches.find(c => {
      const br = branches.find(b => b.id === student.branchId || b.name === student.branchName);
      return br && (c.id === br.headCoachId || c.branchId === br.id);
    })
    || coaches.find(c => student.coachName && c.name && student.coachName.includes(c.name));
  if (matchedCoach) {
    const title = matchedCoach.fideTitle && matchedCoach.fideTitle !== 'None / Executive Official'
      ? matchedCoach.fideTitle.split(' ')[0] + ' '
      : '';
    return `${title}${matchedCoach.name}`;
  }
  const raw = String(student.coachName || '').trim();
  if (raw && raw !== 'FM Kavindu Perera') return raw;
  return 'Unassigned';
}

function getStudentRealSessions(student, attendanceSessions = []) {
  if (!student || !Array.isArray(attendanceSessions)) return [];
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
      rows.push({
        date: String(sess.date || sess.createdAt || '').slice(0, 10),
        topic: sess.topic || sess.groupName || 'Training Session',
        branchName: sess.branchName || student.branchName || '',
        status: String(status),
        present: stLower === 'present' || stLower === 'late' || stLower === 'excused'
      });
    }
  });
  return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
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
          <div style="font-size:13px;font-weight:700;color:var(--ds-text);">Baseline ELO: <span class="ds-num">${currentRating}</span></div>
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

  const students = Array.isArray(store.customers) ? store.customers : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];
  const orders = Array.isArray(store.orders) ? store.orders : [];

  // ==========================================================================
  // 1. 360-DEGREE STUDENT PROFILE VIEW (With Tabs & Charts)
  // ==========================================================================
  const activeStudent = activeStudentId ? students.find(s => s.id === activeStudentId) : null;
  if (activeStudent) {
    const belt = getBeltBadgeFromRating(activeStudent.rating || 1200);
    const realCoachName = resolveRealStudentCoach(activeStudent, branches, coaches);
    const stuOrders = orders.filter(o => o.customerId === activeStudent.id || (o.customer?.phone && o.customer.phone === activeStudent.phone));
    const orderIdSet = new Set(stuOrders.map(o => o.id));
    const feePayments = Array.isArray(activeStudent.feePayments) ? activeStudent.feePayments : [];
    const unlinkedMonthlyPaidSum = feePayments
      .filter(fp => fp && fp.status !== 'Free' && !(fp.orderId && orderIdSet.has(fp.orderId)))
      .reduce((sum, fp) => sum + (Number(fp.amount) || 0), 0);
    const ordersPaidSum = stuOrders.reduce((sum, o) => sum + (Number(o.advancePayment || o.grandTotal) || 0), 0);
    const totalPaid = ordersPaidSum + unlinkedMonthlyPaidSum;
    const totalBalance = stuOrders.reduce((sum, o) => sum + (Number(o.balancePayment) || 0), 0);
    const feeLedgerCount = stuOrders.length + feePayments.filter(fp => !(fp?.orderId && orderIdSet.has(fp.orderId))).length;
    const isMonthlyDue = activeStudent.feeStatus === 'Due';
    const tournamentsPlayed = Array.isArray(activeStudent.tournamentsPlayed) ? activeStudent.tournamentsPlayed : [];
    const achievements = Array.isArray(activeStudent.achievements) ? activeStudent.achievements : [];
    const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
    const stuSessions = getStudentRealSessions(activeStudent, allAttSessions);
    const realTotalClasses = stuSessions.length;
    const realPresentClasses = stuSessions.filter(s => s.present).length;
    const realAbsentClasses = Math.max(0, realTotalClasses - realPresentClasses);
    const effectiveAttPct = realTotalClasses > 0
      ? Math.round((realPresentClasses / realTotalClasses) * 100)
      : Math.max(0, Math.min(100, Number(activeStudent.attendancePct ?? 0)));
    const attVis = getAttendanceVisual(effectiveAttPct);

    container.innerHTML = `
      <div class="ds-page">
        ${renderPageHeader({
          title: escapeHtml(activeStudent.name),
          description: `${escapeHtml(activeStudent.studentNo || 'NCU-STU')} · ${escapeHtml(activeStudent.branchName || 'Main Academy')} · Coach: ${escapeHtml(realCoachName)}`,
          breadcrumbs: ['People', 'Students', escapeHtml(activeStudent.name)],
          actionsHtml: `
            <button id="stu-back-dir" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('chevron-left', { size: 14 })}<span>All Students</span></button>
            <button id="stu-prof-wa-report" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('message-circle', { size: 14 })}<span>Message Parent</span></button>
            <button id="stu-prof-bill" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('wallet', { size: 14 })}<span>Record Payment</span></button>
            <button id="stu-prof-edit" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('edit', { size: 14 })}<span>Edit Student</span></button>
          `
        })}

        <!-- Profile Summary Banner Card -->
        <div class="ds-card" style="margin-bottom:20px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
            <div style="display:flex;align-items:center;gap:16px;min-width:0;">
              ${activeStudent.photoUrl
                ? `<img src="${escapeHtml(activeStudent.photoUrl)}" alt="${escapeHtml(activeStudent.name)}" style="width:56px;height:56px;border-radius:14px;object-fit:cover;border:1.5px solid var(--ds-border);flex-shrink:0;" />`
                : `<div style="width:56px;height:56px;border-radius:14px;background:var(--ds-accent-soft);border:1px solid var(--ds-accent-border);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;flex-shrink:0;">${getInitials(activeStudent.name)}</div>`
              }
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                  ${renderBadge({ text: activeStudent.studentNo || 'NCU-STU', variant: 'primary' })}
                  ${renderBadge({ text: `FIDE ${activeStudent.fideId || 'Pending'}`, variant: 'neutral' })}
                  ${renderBadge({ text: `${(belt.title || belt.label || 'Rated').trim()} · ELO ${activeStudent.rating || 1200}`, variant: 'info', icon: 'trophy' })}
                  ${renderBadge({ text: totalBalance > 0 ? 'Fees Due' : 'Active', variant: totalBalance > 0 ? 'warning' : 'success' })}
                </div>
                <div class="ds-caption">
                  Batch: <b>${escapeHtml(activeStudent.batch || 'Foundation')}</b> · Category: <b>${escapeHtml(activeStudent.ageCategory || 'U12')}</b> · School: <b>${escapeHtml(activeStudent.school || 'Not specified')}</b>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:20px;flex-wrap:wrap;">
              <div>
                <div class="ds-caption">Attendance</div>
                <div class="ds-num" style="font-size:20px;font-weight:700;color:${attVis.color};">${attVis.val}%</div>
              </div>
              <div>
                <div class="ds-caption">Tournament Pts</div>
                <div class="ds-num" style="font-size:20px;font-weight:700;color:var(--ds-text);">${activeStudent.tournamentPoints ?? 0}</div>
              </div>
              <div>
                <div class="ds-caption">Fees Paid</div>
                <div class="ds-num" style="font-size:20px;font-weight:700;color:var(--ds-success);">${formatCurrency(totalPaid)}</div>
              </div>
            </div>
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div class="ds-tabs" role="tablist">
              ${[
                { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
                { id: 'fees', label: `Fees & Payments (${feeLedgerCount})`, icon: 'wallet' },
                { id: 'attendance', label: 'Attendance', icon: 'calendar-check' },
                { id: 'tournaments', label: `Tournaments (${tournamentsPlayed.length})`, icon: 'trophy' },
                { id: 'contacts', label: 'Parents & Contacts', icon: 'phone' },
                { id: 'notes', label: 'Notes', icon: 'file-text' }
              ].map(t => `
                <button type="button" role="tab" class="ds-tab stu-prof-tab ${activeProfileTab === t.id ? 'is-active' : ''}" data-ptab="${t.id}">
                  ${Icon(t.icon, { size: 14 })}<span>${t.label}</span>
                </button>
              `).join('')}
            </div>
            <button id="stu-prof-sms-report" class="ds-btn ds-btn-ghost ds-btn-sm">${Icon('message-square', { size: 14 })}<span>Send SMS Report</span></button>
          </div>
        </div>

        ${activeProfileTab === 'overview' ? (() => {
          const nowD = new Date();
          const curYr = nowD.getFullYear();
          const curMoIdx = nowD.getMonth();
          const mLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
          const fpMap = new Map(feePayments.map(fp => [fp.month, fp]));
          const enrollRaw = activeStudent.enrolledDate || activeStudent.createdAt || `${curYr}-01-01`;
          const ed = new Date(enrollRaw);
          const startMoIdx = (!isNaN(ed.getTime()) && ed.getFullYear() === curYr) ? ed.getMonth() : 0;

          let paidMoCount = 0;
          let freeMoCount = 0;
          let dueMoCount = 0;
          const monthCells = mLabels.map((lbl, mIdx) => {
            const ym = `${curYr}-${String(mIdx + 1).padStart(2, '0')}`;
            const fp = fpMap.get(ym);
            const isFuture = mIdx > curMoIdx;
            const isBeforeEnroll = mIdx < startMoIdx;
            let status = 'Upcoming';
            if (fp) {
              status = fp.status === 'Free' ? 'Free' : 'Paid';
            } else if (!isFuture && !isBeforeEnroll) {
              status = (mIdx === curMoIdx && activeStudent.feeStatus === 'Paid') ? 'Paid'
                : (mIdx === curMoIdx && activeStudent.feeStatus === 'Free') ? 'Free' : 'Due';
            } else if (isBeforeEnroll) {
              status = 'Pre-Enroll';
            }
            if (status === 'Paid') paidMoCount++;
            else if (status === 'Free') freeMoCount++;
            else if (status === 'Due') dueMoCount++;
            return { lbl, ym, status, fp, isFuture, isBeforeEnroll };
          });

          const totalElapsedMo = Math.max(1, paidMoCount + freeMoCount + dueMoCount);
          const ringR = 42;
          const ringC = 2 * Math.PI * ringR; // ~263.89

          const attPct = Math.max(0, Math.min(100, Number(attVis.val) || 0));
          const attDash = (attPct / 100) * ringC;
          const classesAtt = realPresentClasses;
          const classesTotal = realTotalClasses;

          const feePaidDash = (paidMoCount / totalElapsedMo) * ringC;
          const feeFreeDash = (freeMoCount / totalElapsedMo) * ringC;
          const feeDueDash = (dueMoCount / totalElapsedMo) * ringC;
          const feePct = Math.round(((paidMoCount + freeMoCount) / totalElapsedMo) * 100);

          const trnMaxPts = tournamentsPlayed.reduce((s, t) => s + (Number(t.maxPoints) || 7), 0);
          const trnEarnedPts = tournamentsPlayed.reduce((s, t) => s + (Number(t.points) || 0), 0);
          const winRatePct = trnMaxPts > 0 ? Math.min(100, Math.round((trnEarnedPts / trnMaxPts) * 100)) : 0;
          const winDash = (winRatePct / 100) * ringC;

          const classicalVal = Number(activeStudent.rating) || 0;
          const rapidVal = (Number(activeStudent.rapidRating) > 0 && (activeStudent.hasCustomRatings || activeStudent.rapidRating !== classicalVal || tournamentsPlayed.length > 0)) ? Number(activeStudent.rapidRating) : (Number(activeStudent.rapidRating) || 0);
          const blitzVal = (Number(activeStudent.blitzRating) > 0 && (activeStudent.hasCustomRatings || activeStudent.blitzRating !== classicalVal || tournamentsPlayed.length > 0)) ? Number(activeStudent.blitzRating) : (Number(activeStudent.blitzRating) || 0);
          const puzzleVal = (Number(activeStudent.puzzleRating) > 0 && (activeStudent.hasCustomRatings || activeStudent.puzzleRating !== 1400 || activeStudent.fideId || tournamentsPlayed.length > 0))
            ? Number(activeStudent.puzzleRating)
            : 0;

          const ratingsBar = [
            { label: 'Classical', val: classicalVal, color: '#2563eb' },
            { label: 'Rapid', val: rapidVal, color: '#10b981' },
            { label: 'Blitz', val: blitzVal, color: '#f59e0b' },
            { label: 'Puzzles', val: puzzleVal, color: '#8b5cf6' }
          ];

          return `
          <!-- Visual Round Donut Graphs Row -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-bottom:16px;">
            <!-- Round Graph 1: Attendance Donut -->
            <div class="ds-card" style="display:flex;align-items:center;gap:16px;">
              <svg viewBox="0 0 110 110" style="width:104px;height:104px;flex-shrink:0;">
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="var(--ds-border)" stroke-width="11" />
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="${attVis.color}" stroke-width="11" stroke-linecap="round"
                  stroke-dasharray="${attDash.toFixed(1)} ${ringC.toFixed(1)}" transform="rotate(-90 55 55)" />
                <text x="55" y="53" text-anchor="middle" font-size="18" font-weight="800" fill="var(--ds-text)">${attPct}%</text>
                <text x="55" y="67" text-anchor="middle" font-size="9" font-weight="600" fill="var(--ds-text-muted)">ATTENDANCE</text>
              </svg>
              <div style="min-width:0;flex:1;">
                <div style="font-size:13.5px;font-weight:700;color:var(--ds-text);margin-bottom:4px;">Class Attendance</div>
                <div class="ds-caption" style="margin-bottom:8px;">Present vs. total classes held</div>
                <div style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
                  <div style="display:flex;justify-content:space-between;"><span style="color:var(--ds-text-muted);">&#9679; Present</span><strong style="color:#059669;">${pluralize(classesAtt, 'class', 'classes')}</strong></div>
                  <div style="display:flex;justify-content:space-between;"><span style="color:var(--ds-text-muted);">&#9679; Absent</span><strong style="color:#dc2626;">${pluralize(realAbsentClasses, 'class', 'classes')}</strong></div>
                </div>
              </div>
            </div>

            <!-- Round Graph 2: Monthly Fee Settlement Donut -->
            <div class="ds-card" style="display:flex;align-items:center;gap:16px;">
              <svg viewBox="0 0 110 110" style="width:104px;height:104px;flex-shrink:0;">
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="var(--ds-border)" stroke-width="11" />
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="#10b981" stroke-width="11"
                  stroke-dasharray="${feePaidDash.toFixed(1)} ${ringC.toFixed(1)}" transform="rotate(-90 55 55)" />
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="#8b5cf6" stroke-width="11"
                  stroke-dasharray="${feeFreeDash.toFixed(1)} ${ringC.toFixed(1)}" stroke-dashoffset="${(-feePaidDash).toFixed(1)}" transform="rotate(-90 55 55)" />
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="#ef4444" stroke-width="11"
                  stroke-dasharray="${feeDueDash.toFixed(1)} ${ringC.toFixed(1)}" stroke-dashoffset="${(-(feePaidDash + feeFreeDash)).toFixed(1)}" transform="rotate(-90 55 55)" />
                <text x="55" y="53" text-anchor="middle" font-size="18" font-weight="800" fill="var(--ds-text)">${feePct}%</text>
                <text x="55" y="67" text-anchor="middle" font-size="9" font-weight="600" fill="var(--ds-text-muted)">${paidMoCount + freeMoCount}/${totalElapsedMo} MOS</text>
              </svg>
              <div style="min-width:0;flex:1;">
                <div style="font-size:13.5px;font-weight:700;color:var(--ds-text);margin-bottom:4px;">Monthly Fee Status (${curYr})</div>
                <div style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
                  <div style="display:flex;justify-content:space-between;"><span style="color:#059669;">&#9679; Paid Months</span><strong>${paidMoCount}</strong></div>
                  <div style="display:flex;justify-content:space-between;"><span style="color:#7c3aed;">&#9679; Free / Waiver</span><strong>${freeMoCount}</strong></div>
                  <div style="display:flex;justify-content:space-between;"><span style="color:#dc2626;">&#9679; Unpaid / Due</span><strong>${dueMoCount}</strong></div>
                </div>
              </div>
            </div>

            <!-- Round Graph 3: Tournament & ELO Mastery Donut -->
            <div class="ds-card" style="display:flex;align-items:center;gap:14px;">
              <svg viewBox="0 0 110 110" style="width:104px;height:104px;flex-shrink:0;">
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="var(--ds-border)" stroke-width="11" />
                <circle cx="55" cy="55" r="${ringR}" fill="none" stroke="#2563eb" stroke-width="11" stroke-linecap="round"
                  stroke-dasharray="${winDash.toFixed(1)} ${ringC.toFixed(1)}" transform="rotate(-90 55 55)" />
                <text x="55" y="53" text-anchor="middle" font-size="18" font-weight="800" fill="var(--ds-text)">${winRatePct}%</text>
                <text x="55" y="67" text-anchor="middle" font-size="9" font-weight="600" fill="var(--ds-text-muted)">${trnMaxPts > 0 ? 'SCORE RATE' : '0 EVENTS'}</text>
              </svg>
              <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:5px;">
                <div style="font-size:13.5px;font-weight:700;color:var(--ds-text);">ELO Breakdown</div>
                ${ratingsBar.map(rb => `
                  <div style="display:flex;align-items:center;gap:6px;font-size:11px;">
                    <span style="width:52px;color:var(--ds-text-muted);">${rb.label}</span>
                    <div style="flex:1;height:6px;border-radius:99px;background:var(--ds-border);overflow:hidden;">
                      <div style="width:${rb.val > 0 ? Math.min(100, Math.round((rb.val / 2400) * 100)) : 0}%;height:100%;background:${rb.color};"></div>
                    </div>
                    <strong class="ds-num" style="width:34px;text-align:right;color:var(--ds-text);">${rb.val > 0 ? rb.val : '—'}</strong>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- 12-Month Interactive Monthly Fee Tracker -->
          <div class="ds-card" style="margin-bottom:16px;">
            <div class="ds-card-header" style="flex-wrap:wrap;margin-bottom:12px;">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip">${Icon('calendar', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Monthly Fee Payment Tracker (${curYr})</h3>
                  <div class="ds-caption">Click Paid, Free, or Due on any month to update student's monthly fee ledger</div>
                </div>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:11.5px;">
                <span style="padding:2px 8px;border-radius:99px;background:rgba(16,185,129,0.14);color:#059669;font-weight:700;">Paid: ${paidMoCount}</span>
                <span style="padding:2px 8px;border-radius:99px;background:rgba(139,92,246,0.14);color:#7c3aed;font-weight:700;">Free: ${freeMoCount}</span>
                <span style="padding:2px 8px;border-radius:99px;background:rgba(239,68,68,0.12);color:#dc2626;font-weight:700;">Due: ${dueMoCount}</span>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;">
              ${monthCells.map(mc => {
                const isPaid = mc.status === 'Paid';
                const isFree = mc.status === 'Free';
                const isDue = mc.status === 'Due';
                const bdr = isPaid ? 'rgba(16,185,129,0.45)' : isFree ? 'rgba(139,92,246,0.45)' : isDue ? 'rgba(239,68,68,0.45)' : 'var(--ds-border)';
                const bg = isPaid ? 'rgba(16,185,129,0.08)' : isFree ? 'rgba(139,92,246,0.08)' : isDue ? 'rgba(239,68,68,0.07)' : 'var(--ds-surface-2)';
                const fg = isPaid ? '#059669' : isFree ? '#7c3aed' : isDue ? '#dc2626' : 'var(--ds-text-muted)';
                return `
                  <div style="border:1px solid ${bdr};background:${bg};border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:5px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="font-size:12px;color:var(--ds-text);">${mc.lbl} ${curYr}</strong>
                      <span style="font-size:10px;font-weight:700;color:${fg};">${mc.status}</span>
                    </div>
                    <div class="ds-num" style="font-size:11px;color:var(--ds-text-muted);">
                      ${isPaid ? formatCurrency(mc.fp?.amount || activeStudent.monthlyFee || 4500) : isFree ? 'Waived (Rs. 0)' : isDue ? formatCurrency(activeStudent.monthlyFee || 4500) : '—'}
                    </div>
                    <div style="display:flex;gap:3px;margin-top:2px;">
                      <button type="button" class="stu-month-fee-action" data-month="${mc.ym}" data-status="Paid" style="flex:1;font-size:9.5px;font-weight:700;padding:2px 0;border-radius:5px;border:1px solid #10b981;background:${isPaid ? '#10b981' : 'transparent'};color:${isPaid ? '#fff' : '#059669'};cursor:pointer;">Paid</button>
                      <button type="button" class="stu-month-fee-action" data-month="${mc.ym}" data-status="Free" style="flex:1;font-size:9.5px;font-weight:700;padding:2px 0;border-radius:5px;border:1px solid #8b5cf6;background:${isFree ? '#8b5cf6' : 'transparent'};color:${isFree ? '#fff' : '#7c3aed'};cursor:pointer;">Free</button>
                      <button type="button" class="stu-month-fee-action" data-month="${mc.ym}" data-status="Due" style="flex:1;font-size:9.5px;font-weight:700;padding:2px 0;border-radius:5px;border:1px solid #ef4444;background:${isDue ? '#ef4444' : 'transparent'};color:${isDue ? '#fff' : '#dc2626'};cursor:pointer;">Due</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-bottom:16px;">
            <div class="ds-card">
              <div class="ds-card-header">
                <div class="ds-card-title-wrap">
                  <span class="ds-icon-chip">${Icon('trending-up', { size: 16 })}</span>
                  <div>
                    <h3 class="ds-section-title">FIDE Rating Progression</h3>
                    <div class="ds-caption">6-month ELO trajectory</div>
                  </div>
                </div>
                ${renderBadge({ text: `Current ${activeStudent.rating || 1200}`, variant: 'primary' })}
              </div>
              ${renderRatingSparklineSvg(activeStudent, tournamentsPlayed)}
            </div>
            <div class="ds-card">
              <div class="ds-card-header">
                <div class="ds-card-title-wrap">
                  <span class="ds-icon-chip success">${Icon('calendar-check', { size: 16 })}</span>
                  <div>
                    <h3 class="ds-section-title">Monthly Attendance</h3>
                    <div class="ds-caption">Class participation rate</div>
                  </div>
                </div>
                ${renderBadge({ text: `${attVis.val}% Overall`, variant: attVis.val >= 90 ? 'success' : attVis.val >= 75 ? 'warning' : 'danger' })}
              </div>
              ${renderAttendanceBarSvg(stuSessions)}
            </div>
          </div>

          <div class="ds-card">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip warning">${Icon('award', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Achievements, Medals &amp; Titles (${achievements.length})</h3>
                  <div class="ds-caption">Synced from tournaments and coach awards</div>
                </div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:100%;">
                <input id="stu-new-ach-input" class="ds-input" placeholder="Award new achievement..." style="flex:1;min-width:160px;max-width:240px;height:32px;" />
                <button id="stu-add-ach-btn" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('plus', { size: 14 })}<span>Add</span></button>
              </div>
            </div>
            ${achievements.length === 0 ? renderEmptyState({
              icon: 'award',
              title: 'No achievements recorded yet',
              description: 'Add a medal or title above, or sync results from Tournaments.'
            }) : `
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${achievements.map(a => renderBadge({ text: escapeHtml(a), variant: 'warning', icon: 'award' })).join('')}
              </div>
            `}
          </div>
        `; })() : ''}

        ${activeProfileTab === 'fees' ? `
          <div class="ds-card" style="margin-bottom:16px;">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip ${isMonthlyDue ? 'warning' : 'success'}">${Icon('calendar-check', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Monthly Branch Fee Status</h3>
                  <div class="ds-caption">
                    Monthly Fee: <b>${formatCurrency(activeStudent.monthlyFee || 4500)}</b> ·
                    Times Paid: <b>${feePayments.length + stuOrders.length}</b> ·
                    Total Paid So Far: <b style="color:var(--ds-success);">${formatCurrency(totalPaid)}</b> ·
                    Last Paid: <b>${activeStudent.lastFeePaidDate ? new Date(activeStudent.lastFeePaidDate).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not recorded yet'}</b>
                  </div>
                </div>
              </div>
              <button id="stu-prof-fee-toggle" type="button" class="ds-btn ds-btn-sm" style="background:${isMonthlyDue ? '#10b981' : 'rgba(239,68,68,0.12)'};color:${isMonthlyDue ? '#ffffff' : '#dc2626'};border:1px solid ${isMonthlyDue ? '#10b981' : '#ef4444'};font-weight:700;">
                ${Icon(isMonthlyDue ? 'check' : 'alert-circle', { size: 14 })}
                <span>${isMonthlyDue ? 'Mark Monthly Fee Paid' : 'Paid (Click to Mark Due)'}</span>
              </button>
            </div>
            ${feePayments.length === 0 ? `
              <div class="ds-caption" style="padding:8px 0;">No monthly fee entries recorded yet. Click "Mark Monthly Fee Paid" above or in the Branch view to log this month's fee.</div>
            ` : `
              <div class="ds-table-wrap">
                <table class="ds-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Date &amp; Time Paid</th>
                      <th>Method</th>
                      <th class="is-num">Amount Paid</th>
                      <th class="is-num">Invoice</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${feePayments.map((fp, fpIdx) => `
                      <tr>
                        <td class="ds-num" style="font-weight:700;">${escapeHtml(fp.month || '-')}</td>
                        <td class="ds-caption">${fp.date ? new Date(fp.date).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                        <td>${escapeHtml(fp.method || 'Cash')}</td>
                        <td class="is-num" style="font-weight:700;color:var(--ds-success);">${formatCurrency(fp.amount || 0)}</td>
                        <td class="is-num">
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm stu-mfee-print" data-fp-idx="${fpIdx}">${Icon('printer', { size: 13 })}<span>Invoice</span></button>
                          <button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-mfee-wa" data-fp-idx="${fpIdx}" title="Send WhatsApp Receipt">${Icon('message-circle', { size: 14 })}</button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>

          <div class="ds-card">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip success">${Icon('receipt', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">POS Fee Receipts &amp; Invoices</h3>
                  <div class="ds-caption">Monthly fee: ${formatCurrency(activeStudent.monthlyFee || 4500)} · Balance due: ${formatCurrency(totalBalance)}</div>
                </div>
              </div>
              <button id="stu-prof-bill-tab" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('plus', { size: 14 })}<span>New Fee Payment</span></button>
            </div>
            ${stuOrders.length === 0 ? renderEmptyState({
              icon: 'receipt',
              title: 'No fee receipts yet',
              description: 'Bill monthly class fees or tournament entries from POS.'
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
                        <td class="ds-num" style="font-weight:600;">#${escapeHtml(o.invoiceNumber)}</td>
                        <td class="ds-caption">${formatDate(o.date || o.createdAt)}</td>
                        <td>${escapeHtml(o.paymentMethod || 'Cash')}</td>
                        <td class="is-num" style="font-weight:600;">${formatCurrency(o.grandTotal || 0)}</td>
                        <td>${renderBadge({ text: o.paymentStatus || 'Paid', variant: (o.balancePayment || 0) > 0 ? 'warning' : 'success' })}</td>
                        <td class="is-num">
                          <button class="ds-btn ds-btn-secondary ds-btn-sm stu-view-inv" data-oid="${escapeHtml(o.id)}">${Icon('eye', { size: 14 })}<span>Invoice</span></button>
                          <button class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-inv" data-oid="${escapeHtml(o.id)}" title="Send WhatsApp Receipt" aria-label="Send WhatsApp Receipt">${Icon('message-circle', { size: 14 })}</button>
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
          <div class="ds-card">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip success">${Icon('calendar-check', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Attendance History &amp; Analytics</h3>
                  <div class="ds-caption">Recorded attendance: ${attVis.val}% (${realPresentClasses}/${realTotalClasses} classes)</div>
                </div>
              </div>
            </div>
            ${renderAttendanceBarSvg(stuSessions)}
            ${stuSessions.length > 0 ? `
              <div style="margin-top:14px;display:flex;flex-direction:column;gap:6px;">
                ${stuSessions.slice(0, 12).map(s => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:8px;background:var(--ds-surface-2);font-size:12.5px;">
                    <div>
                      <strong style="color:var(--ds-text);">${escapeHtml(s.topic)}</strong>
                      <div class="ds-caption">${escapeHtml(s.date)} · ${escapeHtml(s.branchName)}</div>
                    </div>
                    ${renderBadge({ text: escapeHtml(s.status), variant: s.present ? 'success' : 'danger' })}
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${activeProfileTab === 'tournaments' ? `
          <div class="ds-card">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip">${Icon('trophy', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Tournaments Played (${tournamentsPlayed.length})</h3>
                  <div class="ds-caption">Cumulative score: ${activeStudent.tournamentPoints ?? 0} points · Includes Academy &amp; FIDE-rated events</div>
                </div>
              </div>
              <button type="button" id="stu-sync-fide-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Fetch official FIDE rating & rated tournaments">
                ${Icon('refresh', { size: 13 })}<span>Sync from FIDE</span>
              </button>
            </div>
            ${tournamentsPlayed.length === 0 ? renderEmptyState({
              icon: 'trophy',
              title: 'No tournaments played yet',
              description: 'Enroll this student in Tournaments & Pairings to track results automatically.'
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
                        <td style="font-weight:600;">${escapeHtml(tp.tournamentName)}</td>
                        <td class="ds-caption">${escapeHtml(tp.date || '')}</td>
                        <td class="is-num" style="font-weight:600;color:var(--ds-accent);">${tp.points}</td>
                        <td class="is-num">${tp.rank ? `#${tp.rank}` : '-'}</td>
                        <td>${tp.achievement ? renderBadge({ text: escapeHtml(tp.achievement), variant: 'warning', icon: 'award' }) : '-'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        ` : ''}

        ${activeProfileTab === 'contacts' ? `
          <div class="ds-card">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip info">${Icon('phone', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Parent &amp; Guardian Contacts</h3>
                  <div class="ds-caption">Used for WhatsApp &amp; SMS receipts and attendance alerts</div>
                </div>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;">
              <div><div class="ds-caption">Parent / Guardian</div><div style="font-weight:600;margin-top:2px;">${escapeHtml(activeStudent.parentName || 'Not specified')}</div></div>
              <div><div class="ds-caption">Primary Phone</div><div class="ds-num" style="font-weight:600;margin-top:2px;">${escapeHtml(activeStudent.parentPhone || activeStudent.phone || 'Not specified')}</div></div>
              <div><div class="ds-caption">WhatsApp Number</div><div class="ds-num" style="font-weight:600;margin-top:2px;color:var(--ds-success);">${escapeHtml(activeStudent.whatsappPhone || activeStudent.parentPhone || 'Not specified')}</div></div>
              <div><div class="ds-caption">Residential Address</div><div style="font-weight:500;margin-top:2px;">${escapeHtml(activeStudent.address || 'Not specified')}</div></div>
            </div>
          </div>
        ` : ''}

        ${activeProfileTab === 'notes' ? `
          <div class="ds-card">
            <div class="ds-card-header">
              <div class="ds-card-title-wrap">
                <span class="ds-icon-chip neutral">${Icon('file-text', { size: 16 })}</span>
                <div>
                  <h3 class="ds-section-title">Coach &amp; Academy Notes</h3>
                  <div class="ds-caption">Private training observations and remarks</div>
                </div>
              </div>
            </div>
            <textarea id="stu-notes-area" class="ds-textarea" placeholder="Add training notes, opening repertoire focus, or parent follow-up remarks...">${escapeHtml(activeStudent.notes || '')}</textarea>
            <div style="margin-top:12px;display:flex;justify-content:flex-end;">
              <button id="stu-save-notes-btn" class="ds-btn ds-btn-primary ds-btn-sm">Save Notes</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    container.querySelector('#stu-back-dir')?.addEventListener('click', () => {
      activeStudentId = null;
      renderCustomersView(container, store, switchTab);
    });
    container.querySelectorAll('.stu-prof-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        activeProfileTab = tab.dataset.ptab;
        renderCustomersView(container, store, switchTab);
      });
    });
    container.querySelector('#stu-prof-edit')?.addEventListener('click', () => {
      editingStudentId = activeStudent.id;
      showStudentDrawer = true;
      activeStudentId = null;
      renderCustomersView(container, store, switchTab);
    });
    const openPosBill = () => {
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
    container.querySelectorAll('.stu-month-fee-action').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof store.setStudentMonthlyFeeStatus !== 'function') return;
        const ym = btn.dataset.month;
        const status = btn.dataset.status;
        const res = store.setStudentMonthlyFeeStatus(activeStudent.id, status, { month: ym });
        showToast(`${activeStudent.name} (${ym}) marked as ${status}.`, status === 'Paid' ? 'success' : 'info');
        renderCustomersView(container, store, switchTab);
        if (status === 'Paid' && res?.order) openInvoiceModal(res.order, store);
      });
    });
    container.querySelector('#stu-prof-fee-toggle')?.addEventListener('click', () => {
      if (typeof store.setStudentMonthlyFeeStatus !== 'function') return;
      const nextStatus = activeStudent.feeStatus === 'Due' ? 'Paid' : 'Due';
      const res = store.setStudentMonthlyFeeStatus(activeStudent.id, nextStatus);
      showToast(nextStatus === 'Paid' ? `Monthly fee marked Paid for ${activeStudent.name}.` : `Monthly fee marked Due for ${activeStudent.name}.`, nextStatus === 'Paid' ? 'success' : 'info');
      renderCustomersView(container, store, switchTab);
      if (nextStatus === 'Paid' && res?.order) openInvoiceModal(res.order, store);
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
        const dtStr = fp.date ? new Date(fp.date).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        sendWhatsAppToStudent(activeStudent, `*NINTAVUR CHESS UNION — FEE RECEIPT*\nStudent: *${activeStudent.name}* (${activeStudent.studentNo || ''})\nMonth: *${fp.month || '-'}*\nAmount Paid: *${formatCurrency(fp.amount || 0)}*\nPaid On: ${dtStr}\nMethod: ${fp.method || 'Cash'}\nStatus: *PAID*`);
      });
    });
    container.querySelector('#stu-prof-wa-report')?.addEventListener('click', () => {
      sendWhatsAppToStudent(activeStudent, buildStudentProgressReportMessage(activeStudent, store));
    });
    container.querySelector('#stu-prof-sms-report')?.addEventListener('click', () => {
      sendSmsToStudent(activeStudent, buildStudentProgressReportMessage(activeStudent, store));
    });
    container.querySelector('#stu-add-ach-btn')?.addEventListener('click', () => {
      const val = container.querySelector('#stu-new-ach-input')?.value?.trim();
      if (!val) return showToast('Enter an achievement title.', 'error');
      const next = [...(activeStudent.achievements || []), val];
      store.saveStudent({ ...activeStudent, achievements: next });
      showToast('Achievement added to student profile.', 'success');
      renderCustomersView(container, store, switchTab);
    });
    container.querySelector('#stu-sync-fide-btn')?.addEventListener('click', async () => {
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
    });
    container.querySelector('#stu-save-notes-btn')?.addEventListener('click', () => {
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
        if (ord) sendWhatsAppToStudent(activeStudent, `NINTAVUR CHESS UNION\nReceipt #${ord.invoiceNumber}\nAmount: ${formatCurrency(ord.grandTotal || 0)}\nThank you!`);
      });
    });
    return;
  }

  // ==========================================================================
  // 2. STUDENTS DIRECTORY VIEW (Reference SaaS Table + Cards + Drawer)
  // ==========================================================================
  const filtered = students.filter(s => {
    const q = searchQuery.trim().toLowerCase();
    const matchesQ = !q ||
      String(s.name || '').toLowerCase().includes(q) ||
      String(s.studentNo || '').toLowerCase().includes(q) ||
      String(s.fideId || '').toLowerCase().includes(q) ||
      String(s.parentName || '').toLowerCase().includes(q) ||
      String(s.phone || s.parentPhone || '').toLowerCase().includes(q);
    const matchesBranch = filterBranch === 'ALL' || s.branchId === filterBranch;
    const matchesBatch = filterBatch === 'ALL' || s.batch === filterBatch;
    const isDue = hasFeesDue(s, orders);
    const isInactive = s.status === 'Inactive' || s.archived === true;
    const matchesStatus =
      filterStatus === 'ALL' ||
      (filterStatus === 'active' && !isInactive) ||
      (filterStatus === 'inactive' && isInactive) ||
      (filterStatus === 'fees_due' && isDue);
    return matchesQ && matchesBranch && matchesBatch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (currentPage > totalPages) currentPage = totalPages;
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const avgRating = students.length ? Math.round(students.reduce((a, s) => a + (Number(s.rating) || 1200), 0) / students.length) : 1200;
  const avgAttendance = students.length ? Math.round(students.reduce((a, s) => a + (Number(s.attendancePct ?? 100)), 0) / students.length) : 100;
  const ratedCount = students.filter(s => s.fideId).length;
  const feesDueCount = students.filter(s => hasFeesDue(s, orders)).length;

  const editingStudent = editingStudentId ? students.find(s => s.id === editingStudentId) : null;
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
  const hasActiveFilters = Boolean(searchQuery.trim() || filterBranch !== 'ALL' || filterBatch !== 'ALL' || filterStatus !== 'ALL');

  container.innerHTML = `
    <div class="ds-page">
      ${renderPageHeader({
        title: 'Students',
        description: 'Manage academy enrollments, FIDE ratings, attendance, and parent contacts.',
        breadcrumbs: ['People', 'Students'],
        actionsHtml: `
          <button id="stu-help-btn" type="button" class="ds-btn ds-btn-ghost ds-btn-icon" title="Tracks Student No, Official FIDE ID, Parent/WhatsApp contacts, Attendance %, and Tournament Achievements." aria-label="Help about students directory">
            ${Icon('help-circle', { size: 17 })}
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
        ${renderStatCard({
          id: 'stu-kpi-fees-due',
          label: 'Fees due',
          value: pluralize(feesDueCount, 'student'),
          delta: filterStatus === 'fees_due' ? 'Filter active' : 'Click to filter',
          deltaType: feesDueCount > 0 ? 'down' : 'neutral',
          icon: 'wallet',
          accent: feesDueCount > 0 ? 'warning' : 'neutral',
          clickable: true
        })}
      </div>

      <!-- Filter Bar -->
      <div class="ds-card" style="padding:12px 16px;margin-bottom:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <div style="position:relative;flex:1;min-width:240px;">
          <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--ds-text-muted);pointer-events:none;display:flex;">
            ${Icon('search', { size: 16 })}
          </span>
          <input id="stu-search" class="ds-input" value="${escapeHtml(searchQuery)}" placeholder="Search by name, student no, FIDE ID, parent..." style="height:40px;padding-left:36px;" />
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
          <option value="active" ${filterStatus === 'active' ? 'selected' : ''}>Active</option>
          <option value="inactive" ${filterStatus === 'inactive' ? 'selected' : ''}>Inactive</option>
          <option value="fees_due" ${filterStatus === 'fees_due' ? 'selected' : ''}>Fees due</option>
        </select>

        ${hasActiveFilters ? `
          <button id="stu-clear-filters" type="button" class="ds-btn ds-btn-ghost ds-btn-sm" style="color:var(--ds-accent);">Clear filters</button>
        ` : ''}

        <div style="margin-left:auto;display:flex;align-items:center;gap:10px;">
          <span class="ds-caption ds-num" style="font-weight:500;">${pluralize(filtered.length, 'student')}</span>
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
          ${pageItems.map(s => {
            const att = getAttendanceVisual(s.attendancePct ?? 100);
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
                  ${renderBadge({ text: `ELO ${s.rating || 1200}`, variant: 'primary' })}
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
                  <div class="ds-caption">Branch: <b style="color:var(--ds-text);">${escapeHtml(s.branchName || '-')}</b></div>
                  <div class="ds-caption">Attendance: <b style="color:${att.color};">${att.val}%</b></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--ds-border);">
                  <span class="ds-caption">${s.tournamentsPlayed?.length || 0} events · ${s.tournamentPoints ?? 0} pts</span>
                  <div style="display:flex;gap:4px;" onclick="event.stopPropagation()">
                    <button class="ds-btn ds-btn-secondary ds-btn-sm stu-open-btn" data-id="${escapeHtml(s.id)}">View profile</button>
                    <button class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-btn" data-id="${escapeHtml(s.id)}" title="Send WhatsApp Report" aria-label="Send WhatsApp Report">${Icon('message-circle', { size: 15 })}</button>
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
                <th style="width:40px;"><input type="checkbox" id="stu-select-all" aria-label="Select all students on page" ${pageItems.length && pageItems.every(s => selectedIds.has(s.id)) ? 'checked' : ''} /></th>
                <th>Student</th>
                <th>FIDE &amp; ELO</th>
                <th>Branch &amp; Coach</th>
                <th>Parent &amp; WhatsApp</th>
                <th>Attendance</th>
                <th>Tournaments</th>
                <th class="is-num">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.map(s => {
                const att = getAttendanceVisual(s.attendancePct ?? 100);
                const phone = s.whatsappPhone || s.parentPhone || s.phone || '';
                const evCount = s.tournamentsPlayed?.length || 0;
                return `
                  <tr class="stu-table-row" data-id="${escapeHtml(s.id)}" style="height:56px;cursor:pointer;">
                    <td onclick="event.stopPropagation()">
                      <input type="checkbox" class="stu-row-check" data-id="${escapeHtml(s.id)}" aria-label="Select ${escapeHtml(s.name)}" ${selectedIds.has(s.id) ? 'checked' : ''} />
                    </td>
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
                      <div class="ds-caption" style="display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(s.coachName || '-')}">
                        ${Icon('user', { size: 11 })}<span>${escapeHtml(s.coachName || 'Unassigned')}</span>
                      </div>
                    </td>
                    <td>
                      <div style="font-weight:500;">${escapeHtml(s.parentName || '-')}</div>
                      <div style="display:flex;align-items:center;gap:6px;" onclick="event.stopPropagation()">
                        <span class="ds-caption ds-num">${escapeHtml(phone || 'No phone')}</span>
                        ${phone ? `<button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-btn" data-id="${escapeHtml(s.id)}" style="width:24px;height:24px;color:var(--ds-success);" title="Open WhatsApp chat" aria-label="Message parent on WhatsApp">${Icon('message-circle', { size: 13 })}</button>` : ''}
                      </div>
                    </td>
                    <td>
                      <div style="display:inline-flex;align-items:center;gap:8px;padding:4px 9px;border-radius:999px;background:${att.bg};border:1px solid ${att.border};">
                        <div style="width:38px;height:5px;border-radius:999px;background:rgba(148,163,184,0.28);overflow:hidden;">
                          <div style="width:${att.val}%;height:100%;background:${att.color};border-radius:999px;"></div>
                        </div>
                        <span class="ds-num" style="font-size:11.5px;font-weight:600;color:${att.color};">${att.val}%</span>
                      </div>
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:5px;font-weight:500;">
                        ${Icon('trophy', { size: 13, color: 'var(--ds-warning)' })}
                        <span>${pluralize(evCount, 'event')}</span>
                      </div>
                      <div class="ds-caption ds-num">${s.tournamentPoints ?? 0} pts · ${pluralize(s.achievements?.length || 0, 'award')}</div>
                    </td>
                    <td class="is-num" onclick="event.stopPropagation()" style="position:relative;">
                      <div style="display:inline-flex;align-items:center;gap:4px;">
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm stu-open-btn" data-id="${escapeHtml(s.id)}">View profile</button>
                        <button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-wa-btn" data-id="${escapeHtml(s.id)}" title="Send WhatsApp Report" aria-label="Send WhatsApp Report">${Icon('message-circle', { size: 15 })}</button>
                        <button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-sms-btn" data-id="${escapeHtml(s.id)}" title="Send SMS Report" aria-label="Send SMS Report">${Icon('message-square', { size: 15 })}</button>
                        <button type="button" class="ds-btn ds-btn-ghost ds-btn-icon stu-menu-btn" data-id="${escapeHtml(s.id)}" title="More actions" aria-label="More student actions">${Icon('more-horizontal', { size: 15 })}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}

      <!-- Pagination -->
      ${filtered.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="ds-caption">Rows per page</span>
            <select id="stu-page-size" class="ds-select" style="width:auto;height:30px;padding:0 8px;">
              ${[10, 25, 50].map(sz => `<option value="${sz}" ${pageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="ds-caption ds-num">Page ${currentPage} of ${totalPages}</span>
            <button id="stu-prev-page" class="ds-btn ds-btn-secondary ds-btn-sm" ${currentPage <= 1 ? 'disabled' : ''}>${Icon('chevron-left', { size: 14 })}</button>
            <button id="stu-next-page" class="ds-btn ds-btn-secondary ds-btn-sm" ${currentPage >= totalPages ? 'disabled' : ''}>${Icon('chevron-right', { size: 14 })}</button>
          </div>
        </div>
      ` : ''}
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
                  <label class="ds-caption" style="display:block;margin-bottom:4px;">Current FIDE / ELO Rating</label>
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
                    <label class="ds-caption" style="margin:0;">Assigned Coach</label>
                    <button type="button" id="sf-toggle-new-coach" style="background:none;border:none;padding:0;font-size:11px;font-weight:700;color:var(--ds-accent);cursor:pointer;">+ New Coach</button>
                  </div>
                  <select id="sf-coach" class="ds-select">
                    ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${editingStudent?.coachId === c.id ? 'selected' : ''}>${escapeHtml((c.fideTitle ? c.fideTitle.split(' ')[0] + ' ' : '') + c.name)}</option>`).join('')}
                    <option value="__NEW__">+ Create New Coach...</option>
                  </select>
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
                      <option value="IM (International Master)">IM (International Master)</option>
                      <option value="GM (Grandmaster)">GM (Grandmaster)</option>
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
                  <input id="sf-fee" type="number" class="ds-input ds-num" value="${editingStudent?.monthlyFee || 4500}" />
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
  container.querySelector('#stu-empty-add')?.addEventListener('click', () => openDrawer(null));
  container.querySelector('#stu-drawer-close')?.addEventListener('click', closeDrawer);
  container.querySelector('#sf-cancel-btn')?.addEventListener('click', closeDrawer);
  bindSafeBackdropClose(container.querySelector('#stu-drawer-backdrop'), closeDrawer);

  container.querySelector('#sf-photo-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const dataInput = container.querySelector('#sf-photo-data');
        const prev = container.querySelector('#sf-photo-preview');
        const clr = container.querySelector('#sf-photo-clear');
        if (dataInput) dataInput.value = dataUrl;
        if (prev) prev.innerHTML = `<img src="${dataUrl}" alt="Preview" style="width:100%;height:100%;object-fit:cover;" />`;
        if (clr) clr.style.display = 'inline-flex';
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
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

  // Inline Quick Create Branch & Coach (Connected across entire system)
  const brSelect = container.querySelector('#sf-branch');
  const brBox = container.querySelector('#sf-new-branch-box');
  const openNewBranchBox = () => {
    if (brBox) {
      brBox.style.display = 'block';
      container.querySelector('#sf-new-br-name')?.focus();
    }
  };
  container.querySelector('#sf-toggle-new-branch')?.addEventListener('click', openNewBranchBox);
  brSelect?.addEventListener('change', () => {
    if (brSelect.value === '__NEW__') openNewBranchBox();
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

  const coaSelect = container.querySelector('#sf-coach');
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

  container.querySelector('#sf-save-btn')?.addEventListener('click', async () => {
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
      monthlyFee: Number(container.querySelector('#sf-fee')?.value) || 4500,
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
    searchQuery = e.target.value;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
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

  const clearAllFilters = () => {
    searchQuery = '';
    filterBranch = 'ALL';
    filterBatch = 'ALL';
    filterStatus = 'ALL';
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  };
  container.querySelector('#stu-clear-filters')?.addEventListener('click', clearAllFilters);
  container.querySelector('#stu-empty-clear')?.addEventListener('click', clearAllFilters);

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

  container.querySelector('#stu-page-size')?.addEventListener('change', (e) => {
    pageSize = Number(e.target.value) || 10;
    currentPage = 1;
    renderCustomersView(container, store, switchTab);
  });
  container.querySelector('#stu-prev-page')?.addEventListener('click', () => {
    if (currentPage > 1) { currentPage--; renderCustomersView(container, store, switchTab); }
  });
  container.querySelector('#stu-next-page')?.addEventListener('click', () => {
    if (currentPage < totalPages) { currentPage++; renderCustomersView(container, store, switchTab); }
  });

  const openProfile = (id) => {
    activeStudentId = id;
    activeProfileTab = 'overview';
    openRowMenuId = null;
    renderCustomersView(container, store, switchTab);
  };

  container.querySelectorAll('.stu-table-row, .stu-row-card, .stu-open-btn').forEach(el => {
    el.addEventListener('click', () => openProfile(el.dataset.id));
  });
  container.querySelectorAll('.stu-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => openDrawer(btn.dataset.id));
  });
  container.querySelectorAll('.stu-bill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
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
      const stuId = btn.dataset.id;
      const wasOpen = openRowMenuId === stuId && Boolean(document.getElementById('stu-floating-row-menu'));
      closeFloatingRowMenu();
      if (wasOpen) return;

      const stu = students.find(s => s.id === stuId);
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
        <button type="button" class="ds-cmdk-item" data-act="archive" style="color:var(--ds-danger);"><span>${Icon('archive', { size: 14 })} Archive</span></button>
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

      const onOutsideClick = () => {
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
      }, 0);
    });
  });
  container.querySelectorAll('.stu-wa-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const stu = students.find(s => s.id === btn.dataset.id);
      if (stu) sendWhatsAppToStudent(stu, buildStudentProgressReportMessage(stu, store));
    });
  });
  container.querySelectorAll('.stu-sms-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const stu = students.find(s => s.id === btn.dataset.id);
      if (stu) sendSmsToStudent(stu, buildStudentProgressReportMessage(stu, store));
    });
  });
}
