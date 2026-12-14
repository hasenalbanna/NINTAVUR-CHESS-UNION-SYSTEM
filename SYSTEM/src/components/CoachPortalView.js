// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED COACH PORTAL UI
// Real Branch Classes Happened • Coach Attendance (From – To) • Admin-Defined Payroll
// ==========================================================================
import { escapeHtml, formatCurrency, showToast } from '../utils/helpers.js';
import { Icon, renderBadge, renderEmptyState, renderStatCard } from '../utils/uiSystem.js';
import { getStudentMonthlyAttendanceData, formatYmLabel } from '../utils/academyMetrics.js';
import { openPortalEditProfileModal, openNameChangeRequestModal } from '../utils/profileSelfService.js';
import { openChangePasswordModal } from './ChangePasswordModal.js';

let selectedCoachMonthFilter = 'ALL';

function getCoachInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatPureDate(dateStr) {
  if (!dateStr) return '—';
  const clean = String(dateStr).slice(0, 10);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(clean) ? new Date(`${clean}T00:00:00`) : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return clean;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

function computeDurationHours(fromStr, toStr) {
  if (!fromStr || !toStr || !/^\d{2}:\d{2}/.test(fromStr) || !/^\d{2}:\d{2}/.test(toStr)) return 0;
  const [fh, fm] = fromStr.split(':').map(Number);
  const [th, tm] = toStr.split(':').map(Number);
  const diffMin = (th * 60 + tm) - (fh * 60 + fm);
  return diffMin > 0 ? Math.round((diffMin / 60) * 10) / 10 : 0;
}

export function renderCoachPortalView(container, store, switchTab = null) {
  const user = store.currentUser || {};
  const preview = store.viewAsPreview?.mode === 'coach' ? store.viewAsPreview : null;
  const coach = store.getMyCoachProfile ? store.getMyCoachProfile() : null;
  const currency = store.settings?.currency || 'LKR';
  const todayIso = new Date().toISOString().split('T')[0];
  const curMonthYm = todayIso.slice(0, 7);

  const branches = Array.isArray(store.branches) ? store.branches : [];
  const allStudents = Array.isArray(store.customers) ? store.customers : [];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const allCoachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const allCoachPayments = Array.isArray(store.coachPayments) ? store.coachPayments : [];

  const assignedBranch = coach
    ? branches.find(b => b.id === coach.branchId || (coach.branchName && b.name && b.name.toLowerCase().trim() === coach.branchName.toLowerCase().trim()))
    : null;
  const branchLabel = assignedBranch?.name || coach?.branchName || 'Nintavur Chess Union HQ';

  const matchesCoachBranch = (item) => {
    if (!item || !coach) return false;
    if (coach.branchId && item.branchId && String(item.branchId) === String(coach.branchId)) return true;
    if (assignedBranch?.id && item.branchId && String(item.branchId) === String(assignedBranch.id)) return true;
    const iName = String(item.branchName || '').toLowerCase().trim();
    const bName = String(assignedBranch?.name || coach.branchName || '').toLowerCase().trim();
    return Boolean(iName && bName && iName === bName);
  };

  const myBranchStudents = coach
    ? allStudents.filter(s =>
        (assignedBranch && (s.branchId === assignedBranch.id || s.branchName === assignedBranch.name)) ||
        (coach.branchId && s.branchId === coach.branchId) ||
        s.coachId === coach.id
      )
    : [];

  const mySchedules = coach
    ? allSchedules
        .filter(cs => cs.coachId === coach.id || matchesCoachBranch(cs))
        .sort((a, b) => `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`))
    : [];

  const upcomingSchedules = mySchedules.filter(cs => !cs.date || cs.date >= todayIso);
  const mySpecialSchedules = mySchedules.filter(cs => cs.isSpecialClass || cs.classType === 'special');

  // Include any students manually assigned to this coach's Special Classes
  const myStudentMap = new Map(myBranchStudents.map(s => [String(s.id), s]));
  mySpecialSchedules.forEach(sc => {
    (Array.isArray(sc.studentIds) ? sc.studentIds : []).forEach(sid => {
      if (!myStudentMap.has(String(sid))) {
        const stObj = allStudents.find(x => String(x.id) === String(sid));
        if (stObj) myStudentMap.set(String(stObj.id), stObj);
      }
    });
  });
  const myStudents = Array.from(myStudentMap.values());

  // Build unified list of ALL classes that happened in this coach's branch(es) + From-To time & Coach attendance status
  const myLogs = coach ? allCoachLogs.filter(l => l && l.coachId === coach.id) : [];
  const logBySchedId = new Map();
  const logByDateKey = new Map();
  myLogs.forEach(l => {
    if (l.scheduleId && !logBySchedId.has(String(l.scheduleId))) logBySchedId.set(String(l.scheduleId), l);
    if (l.date) {
      const k = `${String(l.date).slice(0, 10)}__${String(l.branchId || '')}`;
      if (!logByDateKey.has(k)) logByDateKey.set(k, l);
    }
  });

  const branchClassDays = [];
  const seenKey = new Set();

  // 1. Scheduled classes in this branch up to today (plus any class with a coach log)
  mySchedules.forEach(cs => {
    if (!cs.date) return;
    const matchedLog = (cs.id && logBySchedId.get(String(cs.id))) || logByDateKey.get(`${cs.date}__${cs.branchId || ''}`) || null;
    if (cs.date > todayIso && !matchedLog) return;
    const k = `${cs.date}__${cs.id || cs.startTime || ''}`;
    if (seenKey.has(k)) return;
    seenKey.add(k);

    const timeFrom = matchedLog?.timeFrom || cs.startTime || '';
    const timeTo = matchedLog?.timeTo || cs.endTime || '';
    const status = matchedLog ? (matchedLog.status || 'Present') : 'Not Marked';
    branchClassDays.push({
      date: cs.date,
      ym: cs.date.slice(0, 7),
      scheduleId: cs.id,
      branchId: cs.branchId || assignedBranch?.id || '',
      branchName: cs.branchName || branchLabel,
      title: matchedLog?.topic || matchedLog?.curriculum || cs.groupName || 'Branch Chess Class',
      isSpecialClass: Boolean(cs.isSpecialClass || cs.classType === 'special'),
      timeFrom,
      timeTo,
      hours: status === 'Present' ? (computeDurationHours(timeFrom, timeTo) || 2) : 0,
      status
    });
  });

  // 2. Any branch attendanceSessions not already represented by a schedule above
  if (coach) {
    allAttSessions.forEach(sess => {
      if (!sess || !sess.date || !matchesCoachBranch(sess)) return;
      const dClean = String(sess.date).slice(0, 10);
      if (sess.scheduleId && branchClassDays.some(b => String(b.scheduleId) === String(sess.scheduleId))) return;
      if (branchClassDays.some(b => b.date === dClean && (!sess.isSpecialClass && !b.isSpecialClass))) return;
      const matchedLog = (sess.scheduleId && logBySchedId.get(String(sess.scheduleId))) || logByDateKey.get(`${dClean}__${sess.branchId || ''}`) || null;
      const timeFrom = matchedLog?.timeFrom || '09:00';
      const timeTo = matchedLog?.timeTo || '11:00';
      const status = matchedLog ? (matchedLog.status || 'Present') : 'Not Marked';
      branchClassDays.push({
        date: dClean,
        ym: dClean.slice(0, 7),
        scheduleId: sess.scheduleId || '',
        branchId: sess.branchId || assignedBranch?.id || '',
        branchName: sess.branchName || branchLabel,
        title: matchedLog?.topic || sess.topic || 'Branch Training Session',
        isSpecialClass: Boolean(sess.isSpecialClass || sess.classType === 'special'),
        timeFrom,
        timeTo,
        hours: status === 'Present' ? (computeDurationHours(timeFrom, timeTo) || 2) : 0,
        status
      });
    });

    // 3. Any standalone coach logs not matching a schedule/session above
    myLogs.forEach(l => {
      const dClean = String(l.date || '').slice(0, 10);
      if (!dClean) return;
      if (l.scheduleId && branchClassDays.some(b => String(b.scheduleId) === String(l.scheduleId))) return;
      if (branchClassDays.some(b => b.date === dClean)) return;
      const status = l.status || 'Present';
      branchClassDays.push({
        date: dClean,
        ym: dClean.slice(0, 7),
        scheduleId: l.scheduleId || '',
        branchId: l.branchId || assignedBranch?.id || '',
        branchName: l.branchName || branchLabel,
        title: l.topic || l.curriculum || coach.specialization || 'Coaching Session',
        isSpecialClass: false,
        timeFrom: l.timeFrom || '',
        timeTo: l.timeTo || '',
        hours: status === 'Present' ? (computeDurationHours(l.timeFrom, l.timeTo) || 2) : 0,
        status
      });
    });
  }

  branchClassDays.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const availableMonths = Array.from(new Set(branchClassDays.map(c => c.ym).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  if (selectedCoachMonthFilter !== 'ALL' && !availableMonths.includes(selectedCoachMonthFilter)) {
    selectedCoachMonthFilter = 'ALL';
  }
  const filteredClassDays = selectedCoachMonthFilter === 'ALL'
    ? branchClassDays
    : branchClassDays.filter(c => c.ym === selectedCoachMonthFilter);

  const branchTotalClasses = filteredClassDays.length;
  const coachAttendedCount = filteredClassDays.filter(c => c.status === 'Present').length;
  const coachAbsentCount = filteredClassDays.filter(c => c.status === 'Absent').length;
  const totalTeachingHours = Math.round(filteredClassDays.reduce((s, c) => s + (Number(c.hours) || 0), 0) * 10) / 10;
  const coachAttPct = branchTotalClasses > 0 ? Math.round((coachAttendedCount / branchTotalClasses) * 100) : 0;

  // Real Admin-Defined Payroll ONLY (zero assumptions)
  const myPayrollRecords = coach
    ? allCoachPayments
        .filter(p => p && (p.coachId === coach.id || (p.coachName && coach.name && p.coachName.toLowerCase().trim() === coach.name.toLowerCase().trim())))
        .sort((a, b) => String(b.month || b.date || '').localeCompare(String(a.month || a.date || '')))
    : [];
  const totalPayrollAllTime = myPayrollRecords.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const activePayrollMonth = selectedCoachMonthFilter !== 'ALL' ? selectedCoachMonthFilter : curMonthYm;
  const activeMonthPayrollTotal = myPayrollRecords
    .filter(p => (p.month || String(p.date || '').slice(0, 7)) === activePayrollMonth)
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);

  const floorNum = coach ? (Number(coach.towerFloor) >= 1 && Number(coach.towerFloor) <= 5 ? Number(coach.towerFloor) : 2) : 2;
  const yearVal = coach?.createdAt ? String(coach.createdAt).slice(0, 4) : String(new Date().getFullYear());
  const canTakeAttendance = !preview && (!store.hasPermission || store.hasPermission('branches_coaches'));
  const myNameRequests = coach
    ? (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
        .filter(r => r && r.targetType === 'coach' && String(r.targetId) === String(coach.id))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    : [];
  const latestPendingReq = myNameRequests.find(r => r.status === 'Pending') || null;

  container.innerHTML = `
    <style>
      .ncu-cp-root { padding: 8px 14px 40px; max-width: 1320px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
      .ncu-cp-hero {
        position: relative; overflow: hidden; border-radius: 18px; padding: 22px 24px;
        background: linear-gradient(135deg, #090e1a 0%, #111b33 55%, #0b1324 100%);
        border: 1.5px solid rgba(212, 175, 99, 0.45); color: #f8fafc;
        box-shadow: 0 22px 48px -14px rgba(2, 6, 23, 0.55);
        display: grid; grid-template-columns: minmax(0, 1fr) 185px; gap: 20px; align-items: center;
      }
      .ncu-cp-photo {
        width: 185px; height: 215px; border-radius: 14px; overflow: hidden;
        border: 1.5px solid rgba(212, 175, 99, 0.55); background: #0f172a;
        display: flex; align-items: center; justify-content: center;
      }
      .ncu-cp-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .ncu-cp-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 16px; align-items: start; }
      @media (max-width: 820px) {
        .ncu-cp-root { padding: 6px 6px 72px; gap: 10px; }
        .ncu-cp-hero { grid-template-columns: 1fr; padding: 16px; }
        .ncu-cp-photo { width: 130px; height: 155px; margin: 0 auto; }
        .ncu-cp-grid { grid-template-columns: 1fr; }
      }
    </style>

    <div class="ncu-cp-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 14px;border-radius:12px;background:linear-gradient(90deg,rgba(217,119,6,0.18),rgba(245,158,11,0.12));border:1px solid rgba(245,158,11,0.45);color:var(--ds-text);">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            ${Icon('eye', { size: 16, color: '#f59e0b' })}
            <span>Admin Preview Mode — Viewing Coach Portal as <strong>${escapeHtml(coach?.name || preview.name || 'Coach')}</strong></span>
          </div>
          <button type="button" id="cp-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('x', { size: 14 })}<span>Exit to Admin View</span>
          </button>
        </div>
      ` : ''}

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <h1 style="margin:0;font-size:22px;font-weight:800;color:var(--ds-text);">${coach ? `Welcome, ${escapeHtml(coach.name)}` : 'Coach Portal'}</h1>
          <p class="ds-caption" style="margin:2px 0 0;">
            ${coach
              ? `${escapeHtml(coach.post || 'FIDE Coach')} • ${escapeHtml(branchLabel)} • ${escapeHtml(coach.email || user.email || '')}`
              : `Signed in as ${escapeHtml(user.email || 'Coach')}`}
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${renderBadge({ text: `Coach Portal · Floor ${floorNum}`, variant: 'primary' })}
          ${coach ? `
            <button type="button" id="cp-edit-profile-btn" class="ds-btn ds-btn-primary ds-btn-sm">
              ${Icon('edit', { size: 14 })}<span>Edit Profile &amp; Photo</span>
            </button>
            <button type="button" id="cp-req-name-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('send', { size: 14 })}<span>Request Name Change</span>
            </button>
          ` : ''}
          ${!preview && user.authProvider === 'company' ? `
            <button type="button" id="cp-change-pwd-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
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

      ${!coach ? `
        <div class="ds-card" style="padding:36px;text-align:center;">
          ${renderEmptyState({
            icon: 'chess-king',
            title: 'Coach Profile Not Linked Yet',
            description: `No coach record matches "${escapeHtml(user.email || 'this account')}". Ask an Admin to add this email to your Coach profile in Branches & Coaches.`
          })}
        </div>
      ` : `
        <!-- Signature Luxury Coach Hero Banner -->
        <section class="ncu-cp-hero" aria-label="Coach Profile Overview">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0;">
            <div>
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#e2c179;">Nintavur Chess Union · Coach &amp; Leadership Portal</div>
              <h2 style="margin:6px 0 0;font-size:26px;font-weight:900;color:#ffffff;text-transform:uppercase;line-height:1.12;">${escapeHtml(coach.name)}</h2>
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:8px;font-size:12.5px;font-weight:700;color:#cbd5e1;">
                <span>${escapeHtml((coach.post || 'FIDE Coach').toUpperCase())}</span>
                <span>• ${escapeHtml(yearVal)}</span>
                <span style="color:#fbbf24;">&#9733; ${Number(coach.fideRating) || 2000} ELO</span>
                <span style="padding:2px 9px;border-radius:999px;background:rgba(212,175,99,0.18);border:1px solid rgba(212,175,99,0.45);color:#f5d58b;">Tower Floor ${floorNum}</span>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding-top:12px;border-top:1px solid rgba(212,175,99,0.22);font-size:12px;">
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Branch Assignment</div><div style="font-weight:700;color:#fff;margin-top:2px;">${escapeHtml(branchLabel)}</div></div>
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Teaches / Curriculum</div><div style="font-weight:700;color:#fcd34d;margin-top:2px;">${escapeHtml(coach.specialization || 'Chess Coaching')}</div></div>
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">FIDE Title &amp; ID</div><div style="font-weight:700;color:#fff;margin-top:2px;">${escapeHtml(coach.fideTitle || 'FI')}${coach.fideId ? ` · #${escapeHtml(coach.fideId)}` : ''}</div></div>
              <div><div style="color:#94a3b8;font-size:10px;text-transform:uppercase;font-weight:700;">Branch Classes Attended</div><div style="font-weight:700;color:#7dd3fc;margin-top:2px;">${coachAttendedCount} / ${branchTotalClasses} (${coachAttPct}% · ${totalTeachingHours}h)</div></div>
            </div>
          </div>

          <div class="ncu-cp-photo" style="position:relative;">
            ${coach.photoUrl
              ? `<img src="${escapeHtml(coach.photoUrl)}" alt="${escapeHtml(coach.name)}" />`
              : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:12px;">
                   <div style="width:68px;height:68px;border-radius:999px;background:rgba(212,175,99,0.2);border:1.5px solid rgba(212,175,99,0.55);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#e2c179;">${escapeHtml(getCoachInitials(coach.name))}</div>
                   <span style="font-size:11px;color:#94a3b8;">FIDE Official</span>
                 </div>`
            }
            <button type="button" id="cp-hero-photo-btn" style="position:absolute;bottom:8px;left:8px;right:8px;padding:5px 8px;border-radius:8px;border:1px solid rgba(212,175,99,0.55);background:rgba(9,14,26,0.86);color:#f5d58b;font-size:11px;font-weight:800;cursor:pointer;">
              Change Photo
            </button>
          </div>
        </section>

        <!-- Coach Portal KPI Cards (100% Real Data, Zero Assumptions) -->
        <div class="ds-kpi-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
          ${renderStatCard({
            label: 'Branch Classes Happened',
            value: `${coachAttendedCount} / ${branchTotalClasses}`,
            delta: `${coachAttPct}% attended · ${totalTeachingHours}h`,
            deltaType: coachAttPct >= 80 ? 'up' : 'neutral',
            icon: 'calendar-check',
            accent: 'primary'
          })}
          ${renderStatCard({
            label: 'Upcoming Classes',
            value: String(upcomingSchedules.length),
            delta: `${mySpecialSchedules.length} Special ${mySpecialSchedules.length === 1 ? 'Class' : 'Classes'}`,
            icon: 'calendar',
            accent: 'primary'
          })}
          ${renderStatCard({
            label: 'My Students',
            value: String(myStudents.length),
            delta: branchLabel,
            icon: 'users',
            accent: 'success'
          })}
          ${renderStatCard({
            label: `Payroll (${formatYmLabel(activePayrollMonth)})`,
            value: formatCurrency(activeMonthPayrollTotal, currency),
            delta: myPayrollRecords.length > 0
              ? `All-Time: ${formatCurrency(totalPayrollAllTime, currency)}`
              : 'Set by Admin',
            deltaType: activeMonthPayrollTotal > 0 ? 'up' : 'neutral',
            icon: 'wallet',
            accent: activeMonthPayrollTotal > 0 ? 'success' : 'warning'
          })}
        </div>

        <div class="ncu-cp-grid">
          <div style="display:flex;flex-direction:column;gap:16px;">
            <!-- Branch Classes Happened + Coach Attendance + Each Day From-To Time -->
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Branch Classes &amp; Coach Attendance (From – To)</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">All classes happened in <strong>${escapeHtml(branchLabel)}</strong> · Attended <strong>${coachAttendedCount}</strong> of <strong>${branchTotalClasses}</strong> (${totalTeachingHours}h taught)</p>
                </div>
                <select id="cp-month-filter" class="ds-select" style="height:32px;width:auto;min-width:135px;font-size:12px;">
                  <option value="ALL" ${selectedCoachMonthFilter === 'ALL' ? 'selected' : ''}>All Months (${branchClassDays.length})</option>
                  ${availableMonths.map(ym => `<option value="${escapeHtml(ym)}" ${selectedCoachMonthFilter === ym ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))}</option>`).join('')}
                </select>
              </div>
              ${filteredClassDays.length === 0 ? `
                <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">
                  No branch classes happened yet for this filter.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;">
                  ${filteredClassDays.map(cls => {
                    const timeRange = (cls.timeFrom && cls.timeTo)
                      ? `From ${cls.timeFrom} – To ${cls.timeTo}`
                      : (cls.timeFrom || 'Time Not Logged');
                    const badgeVar = cls.status === 'Present' ? 'success' : cls.status === 'Absent' ? 'danger' : 'warning';
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid ${cls.isSpecialClass ? 'rgba(139,92,246,0.4)' : 'var(--ds-border)'};flex-wrap:wrap;">
                        <div style="min-width:0;flex:1;">
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(cls.title)}</strong>
                            ${cls.isSpecialClass ? `<span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(139,92,246,0.14);color:#7c3aed;">Special Class</span>` : ''}
                          </div>
                          <div class="ds-caption ds-num" style="margin-top:3px;">
                            ${escapeHtml(formatPureDate(cls.date))} · ${escapeHtml(cls.branchName)}
                          </div>
                          <div style="display:inline-flex;align-items:center;gap:5px;margin-top:5px;padding:2px 8px;border-radius:6px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);color:#059669;font-size:11.5px;font-weight:700;" class="ds-num">
                            ${Icon('clock', { size: 12 })}
                            <span>${escapeHtml(timeRange)}${cls.hours > 0 ? ` · ${cls.hours}h` : ''}</span>
                          </div>
                        </div>
                        ${renderBadge({ text: cls.status, variant: badgeVar })}
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </section>

            <!-- Scheduled & Special Classes (Upcoming) -->
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Scheduled &amp; Special Classes</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Upcoming teaching schedule (${upcomingSchedules.length})</p>
                </div>
                ${canTakeAttendance ? `
                  <button type="button" id="cp-open-att-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                    ${Icon('calendar-check', { size: 14 })}<span>Take Attendance</span>
                  </button>
                ` : ''}
              </div>
              ${upcomingSchedules.length === 0 ? `
                <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:13px;">
                  No upcoming dated classes scheduled yet.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${upcomingSchedules.slice(0, 10).map(cs => {
                    const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
                    const stuCount = Array.isArray(cs.studentIds) ? cs.studentIds.length : myBranchStudents.length;
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 13px;border-radius:10px;background:var(--ds-surface-2);border:1px solid ${isSpec ? 'rgba(139,92,246,0.4)' : 'var(--ds-border)'};flex-wrap:wrap;">
                        <div>
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(cs.groupName || 'Chess Class')}</strong>
                            ${isSpec ? `<span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(139,92,246,0.14);color:#7c3aed;">Special Class</span>` : ''}
                            ${cs.date === todayIso ? renderBadge({ text: 'Today', variant: 'success' }) : ''}
                          </div>
                          <div class="ds-caption" style="margin-top:2px;">${escapeHtml(cs.branchName || branchLabel)} · ${stuCount} students</div>
                        </div>
                        <div style="display:flex;align-items:center;gap:10px;">
                          <div style="text-align:right;">
                            <div class="ds-num" style="font-weight:700;font-size:12.5px;">${cs.date ? escapeHtml(formatPureDate(cs.date)) : 'Recurring'}</div>
                            <div class="ds-num" style="font-size:11.5px;color:var(--ds-accent);font-weight:600;">From ${escapeHtml(cs.startTime || '—')}${cs.endTime ? ` – To ${escapeHtml(cs.endTime)}` : ''}</div>
                          </div>
                          ${canTakeAttendance ? `
                            <button type="button" class="cp-class-att-btn ds-btn ds-btn-secondary ds-btn-sm" data-branch-id="${escapeHtml(cs.branchId || assignedBranch?.id || '')}" data-date="${escapeHtml(cs.date || todayIso)}" data-class-id="${escapeHtml(cs.id)}">Open →</button>
                          ` : ''}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </section>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <!-- Full Coach Details & Credentials Card -->
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Coach Profile &amp; Credentials</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Complete faculty profile details &amp; contact directory</p>
                </div>
                <button type="button" id="cp-card-edit-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
                  ${Icon('edit', { size: 13 })}<span>Edit Details</span>
                </button>
              </div>
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-size:12.5px;">
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div>
                    <div class="ds-caption">Registered Name (Admin Managed)</div>
                    <div style="font-weight:800;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.name)}</div>
                  </div>
                  <button type="button" id="cp-card-namereq-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-size:11px;">Request Name Change</button>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Staff / Coach Code</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.code || coach.id || 'NCU-STAFF')}</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Designation &amp; Floor</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.post || 'FIDE Coach')} · Floor ${floorNum}</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption">Phone / Mobile</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.phone || 'Not set')}</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption">WhatsApp</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.whatsapp || coach.phone || 'Not set')}</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption">FIDE Title &amp; ID</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.fideTitle || 'FI')}${coach.fideId ? ` · #${escapeHtml(coach.fideId)}` : ''}</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);">
                  <div class="ds-caption">FIDE Rating &amp; Experience</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${Number(coach.fideRating) || 2000} ELO · ${Number(coach.experienceYears) || 5} yrs</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;">
                  <div class="ds-caption">Email &amp; Assigned Branch</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.email || user.email || 'Not linked')} · ${escapeHtml(branchLabel)}</div>
                </div>
                <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;">
                  <div class="ds-caption">Teaches / Curriculum</div>
                  <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.specialization || 'Chess Coaching & Union Administration')}</div>
                </div>
                ${coach.qualifications ? `
                  <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Certifications &amp; Qualifications</div>
                    <div style="font-weight:600;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.qualifications)}</div>
                  </div>
                ` : ''}
                ${coach.availability ? `
                  <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Teaching Availability</div>
                    <div style="font-weight:600;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.availability)}</div>
                  </div>
                ` : ''}
                ${coach.address ? `
                  <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">City / Address</div>
                    <div style="font-weight:600;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.address)}</div>
                  </div>
                ` : ''}
                ${coach.bio ? `
                  <div style="padding:9px 11px;border-radius:9px;background:var(--ds-surface-2);grid-column:span 2;">
                    <div class="ds-caption">Bio / Coaching Notes</div>
                    <div style="color:var(--ds-text-muted);line-height:1.45;margin-top:2px;">${escapeHtml(coach.bio)}</div>
                  </div>
                ` : ''}
              </div>
              ${myNameRequests.length > 0 ? `
                <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--ds-border);display:flex;flex-direction:column;gap:5px;">
                  <div class="ds-caption" style="font-weight:700;">Name Change Request History</div>
                  ${myNameRequests.slice(0, 3).map(r => `
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:6px 9px;border-radius:8px;background:var(--ds-surface-2);">
                      <span>${escapeHtml(r.currentName)} &rarr; <strong>${escapeHtml(r.requestedName)}</strong></span>
                      <span class="ds-badge ${r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}" style="font-size:10px;">${escapeHtml(r.status)}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </section>

            <!-- Admin-Defined Monthly Payroll Card (No Estimated Assumptions) -->
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Admin-Defined Monthly Payroll</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Exact payouts recorded by Administration by month</p>
                </div>
                <span class="ds-badge success ds-num">Total: ${escapeHtml(formatCurrency(totalPayrollAllTime, currency))}</span>
              </div>
              ${myPayrollRecords.length === 0 ? `
                <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);border:1px dashed var(--ds-border);color:var(--ds-text-muted);font-size:13px;">
                  No payroll has been defined or paid by Admin yet. Once Administration records monthly payroll in <strong>Branches → Payroll</strong>, your exact monthly payouts and totals appear here.
                </div>
              ` : `
                <div style="display:flex;flex-direction:column;gap:8px;max-height:290px;overflow-y:auto;">
                  ${myPayrollRecords.map(p => {
                    const moKey = p.month || String(p.date || '').slice(0, 7);
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);flex-wrap:wrap;">
                        <div>
                          <div style="font-weight:800;font-size:13.5px;color:var(--ds-text);">${escapeHtml(formatYmLabel(moKey))}</div>
                          <div class="ds-caption">${p.date ? escapeHtml(formatPureDate(p.date)) : ''} · ${escapeHtml(p.method || 'Bank Transfer')}${p.note ? ` · ${escapeHtml(p.note)}` : ''}</div>
                        </div>
                        <div style="text-align:right;">
                          <div class="ds-num" style="font-weight:800;font-size:14px;color:var(--ds-success);">${escapeHtml(formatCurrency(Number(p.amount) || 0, currency))}</div>
                          <span style="font-size:10px;font-weight:800;color:#059669;">PAID BY ADMIN</span>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </section>

            <!-- My Students Roster -->
            <section class="ds-card" style="padding:18px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Students Under Coaching (${myStudents.length})</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Live branch roster, ELO &amp; monthly attendance</p>
                </div>
                <input type="text" id="cp-stu-search" class="ds-input" placeholder="Search student..." style="height:32px;width:165px;font-size:12px;" />
              </div>
              ${myStudents.length === 0 ? `
                <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:13px;">
                  No students assigned yet.
                </div>
              ` : `
                <div id="cp-stu-list" style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;">
                  ${myStudents.map(st => {
                    const att = getStudentMonthlyAttendanceData(st, allAttSessions, allSchedules, new Date(), branches);
                    const initials = getCoachInitials(st.name);
                    return `
                      <div class="cp-stu-row" data-search="${escapeHtml(String(st.name || '').toLowerCase())} ${escapeHtml(String(st.studentNo || '').toLowerCase())}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                          ${st.photoUrl
                            ? `<img src="${escapeHtml(st.photoUrl)}" alt="${escapeHtml(st.name)}" style="width:34px;height:34px;border-radius:9px;object-fit:cover;" />`
                            : `<div style="width:34px;height:34px;border-radius:9px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">${escapeHtml(initials)}</div>`
                          }
                          <div style="min-width:0;">
                            <div style="font-weight:700;font-size:13px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(st.name)}</div>
                            <div class="ds-caption ds-num">${escapeHtml(st.studentNo || '')} · ELO ${Number(st.rating) || 1200} · ${att.pct}% att</div>
                          </div>
                        </div>
                        <span class="ds-badge ${st.feeStatus === 'Frozen' ? 'info' : st.feeStatus === 'Due' ? 'danger' : 'success'}" style="font-size:11px;">${escapeHtml(st.feeStatus || 'Due')}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </section>
          </div>
        </div>
      `}
    </div>
  `;

  container.querySelector('#cp-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  const openCoachEdit = () => {
    if (!coach) return;
    openPortalEditProfileModal({
      type: 'coach',
      record: coach,
      store,
      onSaved: () => renderCoachPortalView(container, store, switchTab)
    });
  };
  const openCoachNameReq = () => {
    if (!coach) return;
    openNameChangeRequestModal({
      type: 'coach',
      record: coach,
      store,
      onSubmitted: () => renderCoachPortalView(container, store, switchTab)
    });
  };

  container.querySelector('#cp-edit-profile-btn')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-hero-photo-btn')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-card-edit-btn')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-req-name-btn')?.addEventListener('click', openCoachNameReq);
  container.querySelector('#cp-card-namereq-btn')?.addEventListener('click', openCoachNameReq);
  container.querySelector('#cp-change-pwd-btn')?.addEventListener('click', () => openChangePasswordModal(store));

  container.querySelector('#cp-month-filter')?.addEventListener('change', (e) => {
    selectedCoachMonthFilter = e.target.value || 'ALL';
    renderCoachPortalView(container, store, switchTab);
  });

  container.querySelector('#cp-open-att-btn')?.addEventListener('click', () => {
    const nav = switchTab || window.__navigateToTab;
    if (typeof nav === 'function') {
      nav('branches_coaches', { subTab: 'attendance', branchId: assignedBranch?.id || coach?.branchId || '' });
    }
  });

  container.querySelectorAll('.cp-class-att-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const nav = switchTab || window.__navigateToTab;
      if (typeof nav === 'function') {
        nav('branches_coaches', {
          subTab: 'attendance',
          branchId: btn.dataset.branchId || assignedBranch?.id || '',
          date: btn.dataset.date || todayIso,
          classId: btn.dataset.classId || 'ALL'
        });
      }
    });
  });

  container.querySelector('#cp-stu-search')?.addEventListener('input', (e) => {
    const q = String(e.target.value || '').trim().toLowerCase();
    container.querySelectorAll('.cp-stu-row').forEach(row => {
      row.style.display = (!q || (row.dataset.search || '').includes(q)) ? 'flex' : 'none';
    });
  });
}
