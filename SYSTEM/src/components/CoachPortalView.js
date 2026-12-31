// ==========================================================================
// NINTAVUR CHESS UNION — DEDICATED COACH PORTAL & ANALYTICS
// Real Branch Classes • Paired Analytics vs Coaches Avg • 5-Tile KPI Strip •
// Interactive GitHub Heatmap • From-To History • Admin-Defined Payroll
// ==========================================================================
import { escapeHtml, formatCurrency } from '../utils/helpers.js';
import { Icon, renderBadge, renderEmptyState } from '../utils/uiSystem.js';
import { getStudentMonthlyAttendanceData, formatYmLabel } from '../utils/academyMetrics.js';
import { openPortalEditProfileModal, openNameChangeRequestModal, openBankAccountModal, openPayoutProofLightbox, getPortalHeroGradient } from '../utils/profileSelfService.js';
import { renderNcuDonationFooterVaultHtml, bindNcuDonationFooterVault, getNcuFundSummary } from './NcuFundsView.js';
import { openCoachPublicProfileModal, openCoachPortfolioEditorModal } from './CoachPublicProfileModal.js';
import { analyzeAndRankCoaches, coachMatchesRecord, renderStarRatingHtml } from '../utils/coachAnalyzer.js';
import { renderInternationalFlagsBadgeHtml, renderChessCreatorBadgeHtml } from '../utils/internationalFlags.js';
import { computeCoachWalletLedger, getCoachDailyRateForBranch, getCoachLogClassLinkStatus, resolveCoachLogEarning } from '../utils/coachPayrollEngine.js';
import { openCoachAttendanceRequestWhatsApp, COACH_ATTENDANCE_REQUEST_WA_DISPLAY } from './CoachProfileSection.js';
import { openChangePasswordModal } from './ChangePasswordModal.js';
import { openStudentSkillsModal } from './StudentSkillAnalytics.js';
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

let selectedCoachMonthFilter = 'ALL';
let activeCoachPortalTab = 'attendance'; // 'attendance' | 'payroll' | 'students' | 'competition'
let showAllCoachHistory = false;
let selectedWalletMonth = 'ALL';
let selectedWalletBranch = 'ALL';
let selectedWalletCategory = 'ALL';

function getCoachInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function computeDurationHours(fromStr, toStr) {
  if (!fromStr || !toStr || !/^\d{2}:\d{2}/.test(fromStr) || !/^\d{2}:\d{2}/.test(toStr)) return 0;
  const [fh, fm] = fromStr.split(':').map(Number);
  const [th, tm] = toStr.split(':').map(Number);
  const diffMin = (th * 60 + tm) - (fh * 60 + fm);
  return diffMin > 0 ? Math.round((diffMin / 60) * 10) / 10 : 0;
}

function getCoachAssignedBranches(coach, branches = [], allCoachLogs = []) {
  if (!coach) return [];
  const list = Array.isArray(branches) ? branches.filter(Boolean) : [];
  const logs = Array.isArray(allCoachLogs) ? allCoachLogs.filter(l => coachMatchesRecord(l, coach)) : [];
  const idSet = new Set();
  const nameSet = new Set();
  if (coach.branchId) idSet.add(String(coach.branchId));
  if (Array.isArray(coach.branchIds)) coach.branchIds.forEach(id => { if (id) idSet.add(String(id)); });
  if (coach.branchName) nameSet.add(String(coach.branchName).toLowerCase().trim());
  logs.forEach(l => {
    if (l.branchId) idSet.add(String(l.branchId));
    if (l.branchName) nameSet.add(String(l.branchName).toLowerCase().trim());
  });
  const matched = list.filter(b => {
    const bId = String(b.id || '');
    const bName = String(b.name || '').toLowerCase().trim();
    const hasHead = String(b.headCoachId || '') === String(coach.id);
    const hasInList = Array.isArray(b.coachIds) && b.coachIds.map(String).includes(String(coach.id));
    return hasHead || hasInList || (bId && idSet.has(bId)) || (bName && nameSet.has(bName));
  });
  return matched;
}

function buildCoachBranchClassDays(coach, allSchedules, allAttSessions, allCoachLogs, assignedBranchesInput, branchLabel, todayIso, deletedIds = null) {
  if (!coach) return [];
  const assignedList = Array.isArray(assignedBranchesInput)
    ? assignedBranchesInput.filter(Boolean)
    : (assignedBranchesInput ? [assignedBranchesInput] : []);
  const branchIdSet = new Set(assignedList.map(b => String(b.id || '')).filter(Boolean));
  const branchNameSet = new Set(assignedList.map(b => String(b.name || '').toLowerCase().trim()).filter(Boolean));
  if (coach.branchId) branchIdSet.add(String(coach.branchId));
  if (Array.isArray(coach.branchIds)) coach.branchIds.forEach(id => { if (id) branchIdSet.add(String(id)); });
  if (coach.branchName) branchNameSet.add(String(coach.branchName).toLowerCase().trim());

  const myLogs = allCoachLogs.filter(l => {
    if (!coachMatchesRecord(l, coach)) return false;
    return !getCoachLogClassLinkStatus(l, deletedIds, null).isDeleted;
  });
  myLogs.forEach(l => {
    if (l.branchId) branchIdSet.add(String(l.branchId));
    if (l.branchName) branchNameSet.add(String(l.branchName).toLowerCase().trim());
  });

  const branchNameById = new Map(assignedList.map(b => [String(b.id || ''), b.name || '']));
  const resolveBranchName = (bId, bName) => bName || (bId && branchNameById.get(String(bId))) || branchLabel || 'Nintavur Chess Union HQ';

  const matchesCoachBranch = (item) => {
    if (!item) return false;
    if (item.branchId && branchIdSet.has(String(item.branchId))) return true;
    const iName = String(item.branchName || '').toLowerCase().trim();
    return Boolean(iName && branchNameSet.has(iName));
  };

  const mySchedules = allSchedules
    .filter(cs => String(cs.coachId || '') === String(coach.id) || matchesCoachBranch(cs))
    .sort((a, b) => `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`));

  const logBySchedId = new Map();
  const unscheduledLogByDateBranchKey = new Map();
  const anyLogByDateBranchKey = new Map();
  myLogs.forEach(l => {
    const dStr = String(l.date || '').slice(0, 10);
    const bKey = String(l.branchId || '').trim();
    const bNameKey = String(l.branchName || '').toLowerCase().trim();
    if (l.scheduleId) {
      if (!logBySchedId.has(String(l.scheduleId))) logBySchedId.set(String(l.scheduleId), l);
    } else if (dStr) {
      const k = `${dStr}__${bKey}`;
      if (!unscheduledLogByDateBranchKey.has(k)) unscheduledLogByDateBranchKey.set(k, l);
    }
    if (dStr) {
      if (bKey && !anyLogByDateBranchKey.has(`${dStr}__${bKey}`)) anyLogByDateBranchKey.set(`${dStr}__${bKey}`, l);
      if (bNameKey && !anyLogByDateBranchKey.has(`${dStr}__n:${bNameKey}`)) anyLogByDateBranchKey.set(`${dStr}__n:${bNameKey}`, l);
    }
  });

  const rows = [];
  const seenKey = new Set();

  mySchedules.forEach(cs => {
    if (!cs.date) return;
    const matchedLog = (cs.id && logBySchedId.get(String(cs.id)))
      || unscheduledLogByDateBranchKey.get(`${cs.date}__${cs.branchId || ''}`)
      || anyLogByDateBranchKey.get(`${cs.date}__${cs.branchId || ''}`)
      || (cs.branchName && anyLogByDateBranchKey.get(`${cs.date}__n:${String(cs.branchName).toLowerCase().trim()}`))
      || null;
    if (cs.date > todayIso && !matchedLog) return;
    const k = `${cs.date}__${cs.branchId || ''}__${cs.id || cs.startTime || ''}`;
    if (seenKey.has(k)) return;
    seenKey.add(k);

    const timeFrom = matchedLog?.timeFrom || cs.startTime || '';
    const timeTo = matchedLog?.timeTo || cs.endTime || '';
    const status = matchedLog ? (matchedLog.status || 'Present') : 'Not Marked';
    rows.push({
      date: cs.date,
      ym: cs.date.slice(0, 7),
      scheduleId: cs.id,
      branchId: cs.branchId || assignedList[0]?.id || '',
      branchName: resolveBranchName(cs.branchId, cs.branchName),
      title: matchedLog?.topic || matchedLog?.curriculum || cs.groupName || 'Branch Chess Class',
      isSpecialClass: Boolean(cs.isSpecialClass || cs.classType === 'special'),
      timeFrom,
      timeTo,
      hours: (status === 'Present' || status === 'Present (Unpaid)')
        ? (Number(matchedLog?.hours) > 0 ? Number(matchedLog.hours) : (computeDurationHours(timeFrom, timeTo) || 2))
        : (status === 'Half Day' ? Math.round(((computeDurationHours(timeFrom, timeTo) || 2) / 2) * 10) / 10 : 0),
      status,
      dailyRateLkr: matchedLog?.dailyRateLkr,
      earnedAmountLkr: matchedLog?.earnedAmountLkr,
      penaltyAmountLkr: matchedLog?.penaltyAmountLkr,
      penaltyReason: matchedLog?.penaltyReason,
      logId: matchedLog?.id || ''
    });
  });

  allAttSessions.forEach(sess => {
    if (!sess || !sess.date || !matchesCoachBranch(sess)) return;
    if (sess.scheduleId && getCoachLogClassLinkStatus({ scheduleId: sess.scheduleId }, deletedIds, null).isDeleted) return;
    const dClean = String(sess.date).slice(0, 10);
    if (sess.scheduleId && rows.some(b => String(b.scheduleId) === String(sess.scheduleId))) return;
    if (rows.some(b => b.date === dClean && String(b.branchId || '') === String(sess.branchId || '') && (!sess.isSpecialClass && !b.isSpecialClass))) return;
    const matchedLog = (sess.scheduleId && logBySchedId.get(String(sess.scheduleId))) || unscheduledLogByDateBranchKey.get(`${dClean}__${sess.branchId || ''}`) || null;
    const timeFrom = matchedLog?.timeFrom || '09:00';
    const timeTo = matchedLog?.timeTo || '11:00';
    const status = matchedLog ? (matchedLog.status || 'Present') : 'Not Marked';
    rows.push({
      date: dClean,
      ym: dClean.slice(0, 7),
      scheduleId: sess.scheduleId || '',
      branchId: sess.branchId || assignedList[0]?.id || '',
      branchName: resolveBranchName(sess.branchId, sess.branchName),
      title: matchedLog?.topic || sess.topic || 'Branch Training Session',
      isSpecialClass: Boolean(sess.isSpecialClass || sess.classType === 'special'),
      timeFrom,
      timeTo,
      hours: (status === 'Present' || status === 'Present (Unpaid)')
        ? (Number(matchedLog?.hours) > 0 ? Number(matchedLog.hours) : (computeDurationHours(timeFrom, timeTo) || 2))
        : (status === 'Half Day' ? Math.round(((computeDurationHours(timeFrom, timeTo) || 2) / 2) * 10) / 10 : 0),
      status,
      dailyRateLkr: matchedLog?.dailyRateLkr,
      earnedAmountLkr: matchedLog?.earnedAmountLkr,
      penaltyAmountLkr: matchedLog?.penaltyAmountLkr,
      penaltyReason: matchedLog?.penaltyReason,
      logId: matchedLog?.id || ''
    });
  });

  myLogs.forEach(l => {
    const dClean = String(l.date || '').slice(0, 10);
    if (!dClean) return;
    const isAlreadyMarkedRow = (b) => b.status === 'Present' || b.status === 'Half Day' || b.status === 'Present (Unpaid)' || b.status === 'Absent';
    if (l.scheduleId && rows.some(b => String(b.scheduleId) === String(l.scheduleId) && b.date === dClean && isAlreadyMarkedRow(b))) return;
    if (rows.some(b => b.date === dClean && String(b.branchId || '') === String(l.branchId || '') && isAlreadyMarkedRow(b))) return;
    // Upgrade any matching 'Not Marked' placeholder row instead of hiding the Present/Half Day/Unpaid/Absent log
    const unmarkedIdx = rows.findIndex(b =>
      !isAlreadyMarkedRow(b) &&
      ((l.scheduleId && String(b.scheduleId) === String(l.scheduleId) && b.date === dClean) || (b.date === dClean && (!l.branchId || !b.branchId || String(b.branchId) === String(l.branchId))))
    );
    const status = l.status || 'Present';
    const hrs = (status === 'Present' || status === 'Half Day' || status === 'Present (Unpaid)')
      ? (Number(l.hours) > 0 ? Number(l.hours) : (status === 'Half Day' ? Math.round(((computeDurationHours(l.timeFrom, l.timeTo) || 2) / 2) * 10) / 10 : (computeDurationHours(l.timeFrom, l.timeTo) || 2)))
      : 0;
    if (unmarkedIdx >= 0) {
      rows[unmarkedIdx] = {
        ...rows[unmarkedIdx],
        timeFrom: l.timeFrom || rows[unmarkedIdx].timeFrom || '',
        timeTo: l.timeTo || rows[unmarkedIdx].timeTo || '',
        hours: hrs,
        status,
        dailyRateLkr: l.dailyRateLkr,
        earnedAmountLkr: l.earnedAmountLkr,
        penaltyAmountLkr: l.penaltyAmountLkr,
        penaltyReason: l.penaltyReason,
        logId: l.id || ''
      };
      return;
    }
    rows.push({
      date: dClean,
      ym: dClean.slice(0, 7),
      scheduleId: l.scheduleId || '',
      branchId: l.branchId || assignedList[0]?.id || '',
      branchName: resolveBranchName(l.branchId, l.branchName),
      title: l.teaches || l.topic || l.curriculum || coach.specialization || 'Coaching Session',
      isSpecialClass: false,
      timeFrom: l.timeFrom || '',
      timeTo: l.timeTo || '',
      hours: hrs,
      status,
      dailyRateLkr: l.dailyRateLkr,
      earnedAmountLkr: l.earnedAmountLkr,
      penaltyAmountLkr: l.penaltyAmountLkr,
      penaltyReason: l.penaltyReason,
      logId: l.id || ''
    });
  });

  // Deduplicate identical schedule/session rows on same date + branch + topic + startTime (keep marked over Not Marked)
  const dedupedMap = new Map();
  const statusRank = (s) => (s === 'Present' || s === 'Half Day' || s === 'Present (Unpaid)' || s === 'Absent') ? 2 : 1;
  rows.forEach(r => {
    const key = `${r.date}|${String(r.branchId || r.branchName || '').toLowerCase()}|${String(r.title || '').toLowerCase().trim()}|${String(r.timeFrom || '').trim()}`;
    const prev = dedupedMap.get(key);
    if (!prev || statusRank(r.status) > statusRank(prev.status)) {
      dedupedMap.set(key, r);
    }
  });
  return Array.from(dedupedMap.values()).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function renderCoachPortalView(container, store, switchTab = null, opts = {}) {
  const immediate = Boolean(opts?.immediate);
  const user = store.currentUser || {};
  const preview = store.viewAsPreview?.mode === 'coach' ? store.viewAsPreview : null;
  const coach = store.getMyCoachProfile ? store.getMyCoachProfile() : null;
  const currency = store.settings?.currency || 'LKR';
  const todayIso = new Date().toISOString().split('T')[0];
  const curMonthYm = todayIso.slice(0, 7);

  const branches = Array.isArray(store.branches) ? store.branches : [];
  const allCoaches = Array.isArray(store.coaches) ? store.coaches : [];
  const allStudents = Array.isArray(store.customers) ? store.customers : [];
  const allSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const allCoachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const allAttSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const allCoachPayments = Array.isArray(store.coachPayments) ? store.coachPayments : [];

  const assignedBranches = getCoachAssignedBranches(coach, branches, allCoachLogs);
  const assignedBranch = assignedBranches[0] || null;
  const assignedBranchIds = new Set(assignedBranches.map(b => String(b.id || '')).filter(Boolean));
  const assignedBranchNames = new Set(assignedBranches.map(b => String(b.name || '').toLowerCase().trim()).filter(Boolean));
  if (coach?.branchId) assignedBranchIds.add(String(coach.branchId));
  if (Array.isArray(coach?.branchIds)) coach.branchIds.forEach(id => { if (id) assignedBranchIds.add(String(id)); });
  if (coach?.branchName) assignedBranchNames.add(String(coach.branchName).toLowerCase().trim());
  const branchLabel = assignedBranches.length > 0
    ? assignedBranches.map(b => b.name).filter(Boolean).join(' · ')
    : (coach?.branchName || 'Nintavur Chess Union HQ');

  const matchesCoachBranch = (item) => {
    if (!item || !coach) return false;
    if (item.branchId && assignedBranchIds.has(String(item.branchId))) return true;
    const iName = String(item.branchName || '').toLowerCase().trim();
    return Boolean(iName && assignedBranchNames.has(iName));
  };

  const myBranchStudents = coach
    ? allStudents.filter(s =>
        matchesCoachBranch(s) ||
        String(s.coachId || '') === String(coach.id)
      )
    : [];

  const mySchedules = coach
    ? allSchedules
        .filter(cs => cs.coachId === coach.id || matchesCoachBranch(cs))
        .sort((a, b) => `${a.date || ''} ${a.startTime || ''}`.localeCompare(`${b.date || ''} ${b.startTime || ''}`))
    : [];

  const upcomingSchedules = mySchedules.filter(cs => !cs.date || cs.date >= todayIso);
  const nextUpcomingClass = upcomingSchedules.filter(cs => cs.date)[0] || upcomingSchedules[0] || null;
  const mySpecialSchedules = mySchedules.filter(cs => cs.isSpecialClass || cs.classType === 'special');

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

  const deletedIdsMap = store.settings?.deletedIds && typeof store.settings.deletedIds === 'object' ? store.settings.deletedIds : null;
  const branchClassDays = buildCoachBranchClassDays(coach, allSchedules, allAttSessions, allCoachLogs, assignedBranches, branchLabel, todayIso, deletedIdsMap);
  const branchClassDatesOnly = [
    ...allSchedules.filter(cs => cs && cs.date && cs.date <= todayIso && (cs.coachId === coach?.id || matchesCoachBranch(cs))).map(cs => String(cs.date).slice(0, 10)),
    ...allAttSessions.filter(sess => sess && sess.date && sess.date <= todayIso && matchesCoachBranch(sess)).map(sess => String(sess.date).slice(0, 10)),
    ...branchClassDays.filter(cls => cls.date && cls.date <= todayIso).map(cls => String(cls.date).slice(0, 10))
  ].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  const branchFirstClassDate = branchClassDatesOnly[0]
    || (assignedBranch?.createdAt ? String(assignedBranch.createdAt).slice(0, 10) : '')
    || (coach?.createdAt ? String(coach.createdAt).slice(0, 10) : '');
  const availableMonths = Array.from(new Set(branchClassDays.map(c => c.ym).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  if (selectedCoachMonthFilter !== 'ALL' && !availableMonths.includes(selectedCoachMonthFilter)) {
    selectedCoachMonthFilter = 'ALL';
  }
  const filteredClassDays = selectedCoachMonthFilter === 'ALL'
    ? branchClassDays
    : branchClassDays.filter(c => c.ym === selectedCoachMonthFilter);

  const branchTotalClasses = filteredClassDays.length;
  const coachAttendedCount = filteredClassDays.reduce((sum, c) => sum + ((c.status === 'Present' || c.status === 'Present (Unpaid)') ? 1 : (c.status === 'Half Day' ? 0.5 : 0)), 0);
  const coachAbsentCount = filteredClassDays.filter(c => c.status === 'Absent').length;
  const totalTeachingHours = Math.round(filteredClassDays.reduce((s, c) => s + (Number(c.hours) || 0), 0) * 10) / 10;
  const coachAttPct = branchTotalClasses > 0 ? Math.min(100, Math.round((coachAttendedCount / branchTotalClasses) * 100)) : 0;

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

  // Recent Activity Feed combining real class logs & admin payroll
  const recentActivityItems = [
    ...branchClassDays.slice(0, 5).map(cls => ({
      date: cls.date,
      title: `${cls.title}${cls.isSpecialClass ? ' (Special)' : ''}`,
      sub: `${(cls.timeFrom && cls.timeTo) ? `From ${cls.timeFrom} – To ${cls.timeTo}` : 'Scheduled Session'} · ${cls.branchName}`,
      status: cls.status
    })),
    ...myPayrollRecords.slice(0, 2).map(p => ({
      date: String(p.date || '').slice(0, 10) || `${p.month || curMonthYm}-01`,
      title: `Payroll Paid (${formatYmLabel(p.month || String(p.date || '').slice(0, 7))})`,
      sub: `${formatCurrency(Number(p.amount) || 0, currency)} · ${p.method || 'Admin Payroll'}`,
      status: 'Paid'
    }))
  ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const floorNum = coach ? (Number(coach.towerFloor) >= 1 && Number(coach.towerFloor) <= 5 ? Number(coach.towerFloor) : 2) : 2;
  const yearVal = coach?.createdAt ? String(coach.createdAt).slice(0, 4) : String(new Date().getFullYear());
  const canTakeAttendance = false;
  const supportPhone = String(store.settings?.companyPhone || store.settings?.phone || '').replace(/\D/g, '');
  const myNameRequests = coach
    ? (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : [])
        .filter(r => r && r.targetType === 'coach' && String(r.targetId) === String(coach.id))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    : [];
  const latestPendingReq = myNameRequests.find(r => r.status === 'Pending') || null;

  const coachHeroBg = coach ? getPortalHeroGradient('coach', coach) : 'linear-gradient(135deg, #090e1a 0%, #101e36 55%, #0c172b 100%)';

  const coachPhoto = coach?.photoUrl || coach?.photo || '';
  const firstStudentPhoto = myStudents.find(s => s.photoUrl || s.photo)?.photoUrl || myStudents.find(s => s.photo)?.photo || '';
  const { byId: coachRankMap } = analyzeAndRankCoaches(Array.isArray(store.coaches) ? store.coaches : [], allCoachLogs, allAttSessions);
  const myRankEntry = coach ? coachRankMap.get(String(coach.id)) : null;
  const myRankNum = myRankEntry?.rank || null;
  const myStars = myRankEntry?.stats?.adminRatingStars ?? Math.max(0.5, Math.min(5, Math.round((Number(coach?.adminRatingStars) || 1) * 2) / 2));
  const myAnalyzerScore = myRankEntry?.stats?.totalScore || 0;

  container.innerHTML = `
    <style>
      ${PORTAL_ANALYTICS_STYLES}
    </style>

    <div class="pp-shell">
      ${preview ? `
        <div class="pp-banner">
          <div style="display:flex;align-items:center;gap:8px;font-weight:600;">
            <span class="ui-status-dot ui-status-dot--warning"></span>
            <span>Admin preview mode — viewing Coach Portal as <strong>${escapeHtml(coach?.name || preview.name || 'Coach')}</strong></span>
          </div>
          <button type="button" id="cp-exit-preview-btn" class="ui-btn ui-btn--primary" style="min-height:36px;padding:0 14px;">
            ${Icon('x', { size: 14 })}<span>Exit preview</span>
          </button>
        </div>
      ` : ''}

      ${latestPendingReq ? `
        <div class="pp-banner">
          <div>
            <strong>Name change pending admin review:</strong> Requested change from <em>${escapeHtml(latestPendingReq.currentName)}</em> to <strong>"${escapeHtml(latestPendingReq.requestedName)}"</strong>.
          </div>
          <span class="ds-badge warning">Pending Approval</span>
        </div>
      ` : ''}

      ${!coach ? `
        <div class="pp-card" style="padding:36px;text-align:center;">
          ${renderEmptyState({
            icon: 'chess-king',
            title: 'Coach Profile Not Linked Yet',
            description: `No coach record matches "${escapeHtml(user.email || 'this account')}". Ask an Admin to add this email to your Coach profile in Branches & Coaches.`
          })}
        </div>
      ` : `
        <!-- 1. TOP CAPSULE HEADER BAR (Matching Reference Screenshot) -->
        <header class="pp-topbar">
          <button type="button" id="cp-top-profile-chip" class="pp-user-chip" title="Edit coach profile & photo">
            <span class="pp-user-chip-av">
              ${coachPhoto
                ? `<img src="${escapeHtml(coachPhoto)}" alt="${escapeHtml(coach.name)}" />`
                : escapeHtml(getCoachInitials(coach.name))}
            </span>
            <span class="pp-user-chip-text">
              <span class="pp-user-chip-title">${escapeHtml(coach.post || 'FIDE Coach')}</span>
              <span class="pp-user-chip-sub">${escapeHtml(coach.fideTitle && coach.fideTitle !== 'None / Executive Official' ? coach.fideTitle.split(' ')[0] : 'NCU')} · ${Number(coach.experienceYears) || 5} yrs exp</span>
            </span>
          </button>

          <div class="pp-topbar-actions">
            <button type="button" id="cp-jump-cal-btn" class="pp-circle-btn" title="Attendance Calendar" aria-label="Jump to Attendance Calendar">
              ${Icon('bar-chart-2', { size: 18 })}
            </button>
            <button type="button" id="cp-edit-profile-btn" class="pp-circle-btn" title="Coach Profile Settings" aria-label="Coach Profile Settings">
              ${Icon('settings', { size: 18 })}
              ${latestPendingReq ? '<span class="pp-circle-btn-dot"></span>' : ''}
            </button>
          </div>
        </header>

        <!-- 2. SECTION HEADING + SOLID ACTION PILL -->
        <div class="pp-section-bar">
          <h1 class="pp-section-heading">Coach <span>profile</span></h1>
          <div class="pp-mode-group">
            <button type="button" id="cp-add-exp-btn" class="pp-solid-pill" title="Enter your tournaments played, arbiting, leadership, schools & awards">
              ${Icon('plus', { size: 14 })}
              <span>Add tournaments &amp; awards</span>
            </button>
            <button type="button" id="cp-export-pdf-btn" class="pp-mode-icon-btn" title="Export Full Coach Report as PDF (Performance, Attendance, Classes & Tournaments)" aria-label="Export Full PDF Report">
              ${Icon('file-text', { size: 16 })}
            </button>
            <button type="button" id="cp-fide-portfolio-btn" class="pp-mode-icon-btn" title="View Public FIDE Portfolio" aria-label="View Public Portfolio">
              ${Icon('trophy', { size: 16 })}
            </button>
            ${supportPhone ? `
              <a href="https://wa.me/${escapeHtml(supportPhone)}" target="_blank" rel="noopener noreferrer" class="pp-mode-icon-btn" title="Contact Admin on WhatsApp" aria-label="Contact Admin">
                ${Icon('message-circle', { size: 17 })}
              </a>
            ` : `
              <button type="button" id="cp-req-name-btn" class="pp-mode-icon-btn" title="Request Name Change" aria-label="Request Name Change">
                ${Icon('edit-3', { size: 16 })}
              </button>
            `}
          </div>
        </div>

        <!-- 3. MAIN SHOWCASE CARD + SIDE SUMMARY STACK -->
        <div class="pp-showcase-grid">
          <section class="pp-showcase-card" aria-label="Coach profile card">
            <!-- Large Rounded Portrait Hero -->
            <div class="pp-portrait-box">
              ${coachPhoto
                ? `<img src="${escapeHtml(coachPhoto)}" alt="${escapeHtml(coach.name)}" class="pp-portrait-bg-img" />`
                : `<div class="pp-portrait-fallback"><span class="pp-portrait-initials">${escapeHtml(getCoachInitials(coach.name))}</span></div>`}
              <div class="pp-portrait-scrim"></div>

              <div class="pp-portrait-top">
                <button type="button" id="cp-hero-photo-btn" class="pp-cam-btn" title="Upload or change portrait photo">
                  ${Icon('camera', { size: 13 })}
                  <span>Photo</span>
                </button>
                <span class="pp-glass-pill">
                  <span>${escapeHtml(coach.fideTitle && coach.fideTitle !== 'None / Executive Official' ? coach.fideTitle : (coach.post || 'FIDE Coach'))}</span>
                  ${Icon('award', { size: 13 })}
                </span>
              </div>

              <div class="pp-portrait-bottom">
                <div class="pp-portrait-identity">
                  <h2 class="pp-portrait-name">${escapeHtml(coach.name)}</h2>
                  <div class="pp-portrait-sub">
                    <span>${escapeHtml(branchLabel)} · FIDE ${escapeHtml(coach.fideId || 'N/A')}${myRankNum ? ` · Rank #${myRankNum}` : ''}</span>
                  </div>
                  <div style="margin-top:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <div style="display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:9999px;background:rgba(17,17,19,0.65);color:#ffffff;">
                      ${renderStarRatingHtml(myStars, { size: 12, showLabel: false })}
                      <span style="font-size:11px;font-weight:700;">${Number(myStars).toFixed(1)} ★ · ${myAnalyzerScore} pts</span>
                    </div>
                    ${renderChessCreatorBadgeHtml(coach, { compact: true })}
                    ${renderInternationalFlagsBadgeHtml(coach.internationalCountries, { compact: true, maxVisible: 5 })}
                  </div>
                </div>
                <div class="pp-portrait-stat">
                  <div class="pp-portrait-stat-val">${coachAttPct}%</div>
                  <div class="pp-portrait-stat-lbl">${coachAttendedCount}/${branchTotalClasses} cls</div>
                </div>
              </div>
            </div>

            <!-- 3-Column Tabular Metrics Row -->
            <div class="pp-tri-stats">
              <div class="pp-tri-cell">
                <span class="pp-tri-label">${Icon('calendar', { size: 12 })}<span>Classes</span></span>
                <span class="pp-tri-value">${branchTotalClasses}</span>
              </div>
              <div class="pp-tri-cell">
                <span class="pp-tri-label">${Icon('clock', { size: 12 })}<span>Hours</span></span>
                <span class="pp-tri-value">${totalTeachingHours}h</span>
              </div>
              <div class="pp-tri-cell">
                <span class="pp-tri-label">${Icon('users', { size: 12 })}<span>Students</span></span>
                <span class="pp-tri-value">${myStudents.length}</span>
              </div>
            </div>

            <!-- 4-Tile Rounded Square Visual Strip -->
            <div class="pp-thumb-strip">
              <button type="button" class="pp-thumb-tile" data-cp-jump="payroll" title="Admin Payroll">
                <span class="pp-thumb-tile-top">${Icon('wallet', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${escapeHtml(formatCurrency(activeMonthPayrollTotal, currency).replace(/^LKR\s*/i, ''))}</div>
                  <div class="pp-thumb-tile-lbl">Payroll</div>
                </div>
              </button>

              <button type="button" class="pp-thumb-tile ${firstStudentPhoto ? 'has-media' : ''}" data-cp-jump="students" title="My Students">
                ${firstStudentPhoto ? `<img src="${escapeHtml(firstStudentPhoto)}" alt="Students" class="pp-thumb-tile-img" /><div class="pp-thumb-tile-scrim"></div>` : ''}
                <span class="pp-thumb-tile-top">${Icon('users', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${myStudents.length}</div>
                  <div class="pp-thumb-tile-lbl">Students</div>
                </div>
              </button>

              <button type="button" class="pp-thumb-tile" data-cp-jump="attendance" title="Attendance & From-To History">
                <span class="pp-thumb-tile-top">${Icon('check-circle', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${coachAttPct}%</div>
                  <div class="pp-thumb-tile-lbl">Attended</div>
                </div>
              </button>

              <button type="button" class="pp-thumb-tile" id="cp-thumb-portfolio-btn" title="Open Public FIDE Portfolio">
                <span class="pp-thumb-tile-top">${Icon('trophy', { size: 15 })}</span>
                <div class="pp-thumb-tile-foot">
                  <div class="pp-thumb-tile-val">${Number(coach.experienceYears) || 5} yrs</div>
                  <div class="pp-thumb-tile-lbl">Portfolio</div>
                </div>
              </button>
            </div>

            <!-- Bottom Pill Action Bar (••• | Accent Circle | Primary Pill | Lock Circle) -->
            <div class="pp-action-bar">
              <button type="button" id="cp-more-settings-btn" class="pp-action-circle" title="Edit Profile & Name Request" aria-label="More coach options">
                ${Icon('more-horizontal', { size: 18 })}
              </button>
              <button type="button" id="cp-quick-portfolio-circle" class="pp-action-circle pp-action-circle--accent" title="FIDE Profile & Portfolio" aria-label="Open FIDE Portfolio">
                ${Icon('check', { size: 18 })}
              </button>
              <button type="button" id="cp-jump-students-btn" class="pp-cta-pill">
                <span>My students (${myStudents.length})</span>
              </button>
              <button type="button" id="cp-change-pwd-btn" class="pp-action-circle" title="Change Password" aria-label="Change Password">
                ${Icon('lock', { size: 16 })}
              </button>
            </div>
          </section>

          <!-- Right Column (Desktop) / Stacked Below (Mobile): Upcoming Class, Payroll & Details -->
          <div class="pp-side-stack">
            ${nextUpcomingClass ? `
              <div class="pp-upcoming-glow">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
                  <span class="ui-list-icon">${Icon('bell', { size: 16 })}</span>
                  <div style="min-width:0;">
                    <div style="font-size:14px;font-weight:600;color:var(--text-primary);display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span>Upcoming class</span>
                      <span class="ds-badge ${nextUpcomingClass.date === todayIso ? 'success' : 'warning'}" style="font-size:11px;">${nextUpcomingClass.date === todayIso ? 'Today' : (nextUpcomingClass.date ? escapeHtml(formatPureDate(nextUpcomingClass.date)) : 'Recurring')}</span>
                    </div>
                    <div class="ui-caption" style="margin-top:3px;">
                      <strong>${escapeHtml(nextUpcomingClass.branchName || branchLabel)}</strong>
                      &nbsp;·&nbsp; <span class="ds-num">${escapeHtml(nextUpcomingClass.startTime || 'TBA')}${nextUpcomingClass.endTime ? ` – ${escapeHtml(nextUpcomingClass.endTime)}` : ''}</span>
                      &nbsp;·&nbsp; ${escapeHtml(nextUpcomingClass.groupName || 'Branch Class')}
                    </div>
                  </div>
                </div>
                ${upcomingSchedules.length > 1 ? `<span class="ds-badge neutral" style="font-size:11px;">+${upcomingSchedules.length - 1} more</span>` : ''}
              </div>
            ` : ''}

            <!-- Payroll Summary Card -->
            <section class="pp-card">
              <div class="pp-card-head">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="ui-stat-pill-icon">${Icon('wallet', { size: 15 })}</span>
                  <div>
                    <h3 class="pp-card-title">Monthly payroll</h3>
                    <div class="ui-caption">${escapeHtml(formatYmLabel(activePayrollMonth))} · Admin verified</div>
                  </div>
                </div>
                <span class="ds-badge success ds-num">${myPayrollRecords.length} payouts</span>
              </div>
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div style="font-size:28px;font-weight:600;color:var(--text-primary);font-variant-numeric:tabular-nums;letter-spacing:-0.02em;">
                  ${escapeHtml(formatCurrency(activeMonthPayrollTotal, currency))}
                </div>
                <div class="ui-caption">
                  All-time: <strong class="ds-num" style="color:var(--text-primary);">${escapeHtml(formatCurrency(totalPayrollAllTime, currency))}</strong>
                </div>
              </div>
            </section>

            <!-- Coach Credentials & Contact Card -->
            <section class="pp-card">
              <div class="pp-card-head">
                <h3 class="pp-card-title">Coach details</h3>
                <button type="button" id="cp-card-namereq-btn" class="ui-btn ui-btn--secondary" style="min-height:32px;padding:0 12px;font-size:12px;">
                  Request rename
                </button>
              </div>
              <div class="ui-list">
                <div class="ui-list-row" style="cursor:default;">
                  <span class="ui-list-icon">${Icon('building', { size: 15 })}</span>
                  <div class="ui-list-main">
                    <div class="ui-list-title">${escapeHtml(branchLabel)}</div>
                    <div class="ui-list-meta">Assigned branch${assignedBranches.length > 1 ? 'es' : ''}</div>
                  </div>
                </div>
                <div class="ui-list-row" style="cursor:default;">
                  <span class="ui-list-icon">${Icon('mail', { size: 15 })}</span>
                  <div class="ui-list-main">
                    <div class="ui-list-title">${escapeHtml(coach.email || user.email || 'Not linked')}</div>
                    <div class="ui-list-meta">FIDE ID ${escapeHtml(coach.fideId || 'N/A')} · ${Number(coach.experienceYears) || 5} yrs experience</div>
                  </div>
                </div>
              </div>
              ${(() => {
                const cFideNum = String(coach.fideId || '').replace(/[^\d]/g, '');
                const cFideUrl = coach.fideProfileUrl || (cFideNum ? `https://ratings.fide.com/profile/${cFideNum}` : '');
                const cLichess = String(coach.lichessId || '').trim().replace(/^@/, '');
                const cLichessUrl = cLichess ? (/^https?:\/\//i.test(cLichess) ? cLichess : `https://lichess.org/@/${encodeURIComponent(cLichess)}`) : '';
                const cChessCom = String(coach.chessComId || '').trim().replace(/^@/, '');
                const cChessComUrl = cChessCom ? (/^https?:\/\//i.test(cChessCom) ? cChessCom : `https://www.chess.com/member/${encodeURIComponent(cChessCom)}`) : '';
                const cFoa = String(coach.foaUrl || '').trim();
                const cFoaUrl = cFoa ? (/^https?:\/\//i.test(cFoa) ? cFoa : `https://${cFoa}`) : '';
                const links = [
                  cFideUrl && { label: 'FIDE Profile', url: cFideUrl },
                  cLichessUrl && { label: 'Lichess', url: cLichessUrl },
                  cChessComUrl && { label: 'Chess.com', url: cChessComUrl },
                  cFoaUrl && { label: 'FIDE Online Arena', url: cFoaUrl }
                ].filter(Boolean);
                const leadCount = Array.isArray(coach.leadershipRoles) ? coach.leadershipRoles.length : 0;
                const playedCount = Array.isArray(coach.tournamentsPlayed) ? coach.tournamentsPlayed.length : 0;
                const arbCount = Array.isArray(coach.tournamentsArbited) ? coach.tournamentsArbited.length : 0;
                return `
                  <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:4px;">
                    ${links.map(l => `<a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="ui-btn ui-btn--secondary" style="min-height:36px;padding:0 12px;font-size:13px;text-decoration:none;">${Icon('external-link', { size: 13 })}<span>${escapeHtml(l.label)}</span></a>`).join('')}
                    ${links.length === 0 ? `<button type="button" class="ui-btn ui-btn--secondary" style="min-height:36px;font-size:13px;" onclick="document.getElementById('cp-fide-portfolio-btn')?.click()">+ Connect FIDE / Lichess / Chess.com / FOA</button>` : ''}
                  </div>
                  ${(() => {
                    const fundSum = getNcuFundSummary(store, coach);
                    return `
                      <div class="ui-caption" style="padding-top:2px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span>Portfolio: <strong>${playedCount}</strong> tournaments · <strong>${arbCount}</strong> arbited · <strong>${leadCount}</strong> leadership roles</span>
                        ${fundSum.coachTotalDonated > 0 ? `<span class="ds-badge success" style="font-size:11px;">♥ NCU Fund Donated: Rs. ${fundSum.coachTotalDonated.toLocaleString()}</span>` : ''}
                      </div>
                    `;
                  })()}
                `;
              })()}
            </section>
          </div>
        </div>

        <!-- Progressive Slots (Instant Frame Paint -> Upcoming -> KPIs -> Tabs -> Analytics -> Calendar -> Map) -->
        <div id="cp-slot-bento"></div>
        <div id="cp-slot-tiles">${immediate ? '' : renderProgressiveSkeletonSlot('tiles')}</div>
        <div id="cp-slot-tabs">${immediate ? '' : renderProgressiveSkeletonSlot('table')}</div>
        <div id="cp-slot-analytics" class="ncu-analytics-row">
          <div id="cp-slot-chart">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
          <div id="cp-slot-recent">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
        </div>
        <div id="cp-slot-heatmap">${immediate ? '' : renderProgressiveSkeletonSlot('heatmap')}</div>
        <div id="cp-slot-map"></div>
        ${renderNcuDonationFooterVaultHtml({ store, coach })}
      `}
      <div class="ui-caption" style="text-align:center;padding:6px 0 8px;">
        NCU Donation Vault · Nintavur Chess Union · Created by <strong style="color:var(--text-primary);">MOYLOXOR SYNDICATE</strong>
      </div>
    </div>
  `;

  if (coach) {
    container.__ncuCpBankCtx = { coach, store, switchTab };
    if (!container.__ncuCpBankDelegated) {
      container.__ncuCpBankDelegated = true;
      container.addEventListener('click', (e) => {
        const ctx = container.__ncuCpBankCtx;
        if (!ctx?.coach) return;
        const bankBtn = e.target?.closest?.('#cp-bank-setup-btn');
        if (bankBtn && container.contains(bankBtn)) {
          e.preventDefault();
          openBankAccountModal({
            coach: ctx.coach,
            store: ctx.store,
            onDone: () => renderCoachPortalView(container, ctx.store, ctx.switchTab, { immediate: true })
          });
          return;
        }
        const proofBtn = e.target?.closest?.('.cp-view-proof-btn');
        if (proofBtn && container.contains(proofBtn)) {
          e.preventDefault();
          openPayoutProofLightbox(proofBtn.dataset.proof || '', proofBtn.dataset.title || 'Salary Payout Proof');
        }
      });
    }
    bindNcuDonationFooterVault(container, {
      store,
      coach,
      switchTab,
      onDonated: () => renderCoachPortalView(container, store, switchTab, { immediate: true })
    });
  }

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
      onSaved: () => renderCoachPortalView(container, store, switchTab, { immediate: true })
    });
  };
  const openCoachNameReq = () => {
    if (!coach) return;
    openNameChangeRequestModal({
      type: 'coach',
      record: coach,
      store,
      onSubmitted: () => renderCoachPortalView(container, store, switchTab, { immediate: true })
    });
  };

  const openCoachPortfolio = () => {
    if (coach) openCoachPublicProfileModal(coach.id, store);
  };
  const openCoachAddExperience = () => {
    if (coach) {
      openCoachPortfolioEditorModal(coach, store, () => {
        renderCoachPortalView(container, store, switchTab, { immediate: true });
      });
    }
  };
  container.querySelector('#cp-add-exp-btn')?.addEventListener('click', openCoachAddExperience);
  container.querySelector('#cp-export-pdf-btn')?.addEventListener('click', async () => {
    if (!coach) return;
    const m = await import('../utils/academyExports.js');
    m.exportCoachFullReportPdf(coach, store);
  });
  container.querySelector('#cp-fide-portfolio-btn')?.addEventListener('click', openCoachPortfolio);
  container.querySelector('#cp-thumb-portfolio-btn')?.addEventListener('click', openCoachPortfolio);
  container.querySelector('#cp-quick-portfolio-circle')?.addEventListener('click', openCoachPortfolio);
  container.querySelector('#cp-edit-profile-btn')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-hero-photo-btn')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-top-profile-chip')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-more-settings-btn')?.addEventListener('click', openCoachEdit);
  container.querySelector('#cp-req-name-btn')?.addEventListener('click', openCoachNameReq);
  container.querySelector('#cp-card-namereq-btn')?.addEventListener('click', openCoachNameReq);
  container.querySelector('#cp-jump-cal-btn')?.addEventListener('click', () => {
    container.querySelector('#cp-slot-heatmap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  container.querySelectorAll('[data-cp-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.cpJump;
      if (targetTab) {
        activeCoachPortalTab = targetTab;
        renderCoachPortalView(container, store, switchTab, { immediate: true });
        setTimeout(() => container.querySelector('#cp-slot-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      }
    });
  });
  container.querySelector('#cp-jump-students-btn')?.addEventListener('click', () => {
    activeCoachPortalTab = 'students';
    renderCoachPortalView(container, store, switchTab, { immediate: true });
    setTimeout(() => container.querySelector('#cp-slot-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  });
  container.querySelector('#cp-change-pwd-btn')?.addEventListener('click', () => openChangePasswordModal(store));

  if (!coach) return;

  const openCoachStudentAttendanceModal = (st) => {
    if (!st) return;
    document.getElementById('cp-stu-att-modal')?.remove();
    const att = getStudentMonthlyAttendanceData(st, allAttSessions, allSchedules, new Date(), branches);
    const events = att.events || [];
    const monthly = [...(att.monthlyBreakdown || [])].reverse();
    const initials = getCoachInitials(st.name);

    const backdrop = document.createElement('div');
    backdrop.id = 'cp-stu-att-modal';
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:2600;background:rgba(15,23,42,0.72);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:14px;';
    backdrop.innerHTML = `
      <div class="ds-card" role="dialog" aria-modal="true" aria-label="Student Attendance Details" style="width:100%;max-width:660px;max-height:90vh;overflow-y:auto;padding:20px;border-radius:18px;display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;">
            ${st.photoUrl
              ? `<img src="${escapeHtml(st.photoUrl)}" alt="${escapeHtml(st.name)}" style="width:46px;height:46px;border-radius:12px;object-fit:cover;flex-shrink:0;" />`
              : `<div style="width:46px;height:46px;border-radius:12px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;flex-shrink:0;">${escapeHtml(initials)}</div>`
            }
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">${escapeHtml(st.name)}</h3>
                <span class="ds-badge neutral" style="font-size:10px;">Read-Only Attendance</span>
              </div>
              <div class="ds-caption ds-num" style="margin-top:2px;">
                ${escapeHtml(st.studentNo || 'NCU-STU')} · ${escapeHtml(st.branchName || branchLabel)} · ${escapeHtml(st.ageCategory || 'U12')} · NCU ${Number(st.rating) || 1200}
              </div>
            </div>
          </div>
          <button type="button" id="cp-stu-att-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;">
          <div style="padding:10px;border-radius:10px;background:var(--ds-surface-2);text-align:center;">
            <div class="ds-caption" style="font-size:10px;">ATTENDANCE</div>
            <div class="ds-num" style="font-size:18px;font-weight:900;color:${att.pct >= 90 ? '#059669' : att.pct >= 75 ? '#d97706' : '#dc2626'};margin-top:2px;">${att.pct}%</div>
          </div>
          <div style="padding:10px;border-radius:10px;background:var(--ds-surface-2);text-align:center;">
            <div class="ds-caption" style="font-size:10px;">PRESENT</div>
            <div class="ds-num" style="font-size:18px;font-weight:900;color:#059669;margin-top:2px;">${att.present}/${att.total}</div>
          </div>
          <div style="padding:10px;border-radius:10px;background:var(--ds-surface-2);text-align:center;">
            <div class="ds-caption" style="font-size:10px;">ABSENT</div>
            <div class="ds-num" style="font-size:18px;font-weight:900;color:#dc2626;margin-top:2px;">${att.absent}</div>
          </div>
          <div style="padding:10px;border-radius:10px;background:var(--ds-surface-2);text-align:center;">
            <div class="ds-caption" style="font-size:10px;">MONTH HOURS</div>
            <div class="ds-num" style="font-size:18px;font-weight:900;color:#2563eb;margin-top:2px;">${att.monthHours}h</div>
          </div>
        </div>

        ${monthly.length > 0 ? `
          <div>
            <div class="ds-caption" style="font-weight:800;text-transform:uppercase;margin-bottom:6px;">Monthly Attendance Breakdown</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;">
              ${monthly.map(mb => `
                <div style="padding:9px 11px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="font-size:12.5px;">${escapeHtml(mb.monthLabel)}</strong>
                    <span class="ds-badge ${mb.pct >= 90 ? 'success' : mb.pct >= 60 ? 'warning' : 'danger'}" style="font-size:10px;">${mb.pct}%</span>
                  </div>
                  <div class="ds-caption ds-num" style="margin-top:3px;">Attended ${mb.attendedCount}/${mb.totalClassesInMonth} · ${mb.hours}h</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div>
          <div class="ds-caption" style="font-weight:800;text-transform:uppercase;margin-bottom:6px;">Session Attendance History (${events.length})</div>
          ${events.length === 0 ? `
            <div style="padding:18px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:12.5px;">
              No class attendance sessions recorded yet for this student.
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:6px;max-height:250px;overflow-y:auto;">
              ${events.slice(0, 30).map(ev => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:12.5px;color:var(--ds-text);">${escapeHtml(ev.topic || 'Branch Chess Class')}${ev.isSpecialClass ? ' · Special' : ''}</div>
                    <div class="ds-caption ds-num">${escapeHtml(formatPureDate(ev.date))} · ${escapeHtml(ev.branchName || branchLabel)}${ev.present ? ` · ${ev.hours}h` : ''}</div>
                  </div>
                  ${renderBadge({ text: ev.status || (ev.present ? 'Present' : 'Absent'), variant: ev.present ? 'success' : 'danger' })}
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" id="cp-stu-skills-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:700;">
            ${Icon('bar-chart-2', { size: 14 })}<span>Skills &amp; Level Syllabus</span>
          </button>
          <button type="button" id="cp-stu-att-done" class="ds-btn ds-btn-secondary ds-btn-sm">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => {
      document.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (ev) => { if (ev.key === 'Escape') close(); };
    document.addEventListener('keydown', onEsc);
    backdrop.addEventListener('click', (ev) => { if (ev.target === backdrop) close(); });
    backdrop.querySelector('#cp-stu-att-close')?.addEventListener('click', close);
    backdrop.querySelector('#cp-stu-att-done')?.addEventListener('click', close);
    backdrop.querySelector('#cp-stu-skills-btn')?.addEventListener('click', () => {
      close();
      openStudentSkillsModal(store, st.id);
    });
  };

  const hydrateBentoAndTiles = () => {
    const bentoSlot = container.querySelector('#cp-slot-bento');
    if (bentoSlot) {
      bentoSlot.innerHTML = upcomingSchedules.length > 0 ? `
        <section class="ds-card ${immediate ? '' : 'ncu-stream-in'}" style="padding:14px 16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="ds-icon-chip" style="width:26px;height:26px;border-radius:8px;background:rgba(139,92,246,0.14);color:#7c3aed;">${Icon('calendar', { size: 13 })}</span>
              <h3 style="margin:0;font-size:13.5px;font-weight:800;color:var(--ds-text);">Upcoming Classes (${upcomingSchedules.length})</h3>
            </div>
            <span class="ds-caption">${escapeHtml(branchLabel)}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;">
            ${upcomingSchedules.slice(0, 3).map(cs => {
              const isSpec = Boolean(cs.isSpecialClass || cs.classType === 'special');
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:12px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(cs.groupName || 'Chess Class')}</div>
                    <div class="ds-caption ds-num" style="font-size:10.5px;">${cs.date ? escapeHtml(formatPureDate(cs.date)) : 'Recurring'} · ${escapeHtml(cs.startTime || '')}${cs.endTime ? `–${escapeHtml(cs.endTime)}` : ''}</div>
                  </div>
                  <span class="ds-badge ${isSpec ? 'warning' : 'primary'}" style="font-size:10px;">${isSpec ? 'Special' : 'Scheduled'}</span>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : '';
    }

    const tilesSlot = container.querySelector('#cp-slot-tiles');
    if (tilesSlot) {
      const allDonations = Array.isArray(store.ncuFundDonations) ? store.ncuFundDonations : [];
      const walletCurMo = computeCoachWalletLedger(coach, branches, allCoachLogs, allCoachPayments, { month: activePayrollMonth }, allDonations, { deletedIds: deletedIdsMap, classSchedules: allSchedules });
      const walletAll = computeCoachWalletLedger(coach, branches, allCoachLogs, allCoachPayments, {}, allDonations, { deletedIds: deletedIdsMap, classSchedules: allSchedules });
      tilesSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderFiveMetricTilesHtml([
        { themeClass: 'ncu-tile-obsidian', icon: 'calendar', label: 'Branch Classes', value: branchTotalClasses, sub: 'Classes Happened' },
        { themeClass: 'ncu-tile-sky', icon: 'calendar-check', label: 'Upcoming Classes', value: upcomingSchedules.length, sub: `${mySpecialSchedules.length} Special Classes` },
        { themeClass: 'ncu-tile-indigo', icon: 'check-circle', label: 'Coach Attended', value: coachAttendedCount, sub: `${coachAttPct}% Attendance Rate` },
        { themeClass: 'ncu-tile-violet', icon: 'clock', label: 'Hours Taught', value: `${totalTeachingHours}h`, sub: 'Logged From–To Hours' },
        { themeClass: 'ncu-tile-emerald', icon: 'wallet', label: `Wallet Earned (${formatYmLabel(activePayrollMonth)})`, value: formatCurrency(walletCurMo.earnedFilteredLkr || activeMonthPayrollTotal, currency), sub: `Paid: ${formatCurrency(walletAll.paidAllTimeLkr, currency)} · Due: ${formatCurrency(walletAll.balanceAllTimeLkr, currency)}` }
      ])}</div>`;
    }
  };

  const hydrateRecentAndTabs = () => {
    const recentSlot = container.querySelector('#cp-slot-recent');
    if (recentSlot) {
      recentSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderRecentActivityCardHtml({
        title: 'Recent Activity',
        items: recentActivityItems
      })}</div>`;
    }

    const tabsSlot = container.querySelector('#cp-slot-tabs');
    if (tabsSlot) {
      tabsSlot.innerHTML = `
        <div class="${immediate ? '' : 'ncu-stream-in'}" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:center;">
            <div class="ncu-pill-tabs" role="tablist" aria-label="Coach workspace sections">
              <button type="button" class="ncu-pill-tab ${activeCoachPortalTab === 'attendance' ? 'is-active' : ''}" data-cp-tab="attendance">
                ${Icon('calendar-check', { size: 14 })}<span>Class &amp; From–To History</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeCoachPortalTab === 'payroll' ? 'is-active' : ''}" data-cp-tab="payroll">
                ${Icon('wallet', { size: 14 })}<span>My Payroll Wallet</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeCoachPortalTab === 'students' ? 'is-active' : ''}" data-cp-tab="students">
                ${Icon('users', { size: 14 })}<span>My Students (${myStudents.length})</span>
              </button>
              <button type="button" class="ncu-pill-tab ${activeCoachPortalTab === 'competition' ? 'is-active' : ''}" data-cp-tab="competition">
                ${Icon('trophy', { size: 14 })}<span>Coach Ranking</span>
              </button>
            </div>
          </div>

          ${activeCoachPortalTab === 'attendance' ? (() => {
            const getEarnedForClassRow = (cls) => {
              if (!cls) return { amount: 0, rate: 0, statusKind: 'none' };
              const brObj = branches.find(b => b && String(b.id) === String(cls.branchId || ''))
                || branches.find(b => b && cls.branchName && String(b.name || '').toLowerCase().trim() === String(cls.branchName).toLowerCase().trim())
                || null;
              const earn = resolveCoachLogEarning({
                date: cls.date,
                status: cls.status,
                dailyRateLkr: cls.dailyRateLkr,
                earnedAmountLkr: cls.earnedAmountLkr,
                penaltyAmountLkr: cls.penaltyAmountLkr,
                penaltyReason: cls.penaltyReason
              }, brObj, coach, cls.ym);
              if (cls.status === 'Present') return { amount: earn.amount, rate: earn.baseRate, penaltyAmount: earn.penaltyAmount, penaltyReason: earn.penaltyReason, statusKind: 'present' };
              if (cls.status === 'Half Day') return { amount: earn.amount, rate: earn.baseRate, penaltyAmount: earn.penaltyAmount, penaltyReason: earn.penaltyReason, statusKind: 'half' };
              if (cls.status === 'Present (Unpaid)') return { amount: 0, rate: 0, penaltyAmount: 0, penaltyReason: '', statusKind: 'unpaid' };
              return { amount: 0, rate: earn.baseRate, penaltyAmount: 0, penaltyReason: '', statusKind: 'none' };
            };
            const rowEarnedList = filteredClassDays.map(cls => ({ cls, earn: getEarnedForClassRow(cls) }));
            const totalFilteredEarned = rowEarnedList.reduce((sum, x) => sum + (Number(x.earn.amount) || 0), 0);
            return `
            <section class="ds-card" style="padding:18px 20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Branch Classes &amp; Coach Attendance History</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Every class held in <strong>${escapeHtml(branchLabel)}</strong> with exact From–To times &amp; daily earnings</p>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);color:#059669;font-size:11.5px;font-weight:800;" class="ds-num">PRESENT ${coachAttendedCount}</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);color:#dc2626;font-size:11.5px;font-weight:800;" class="ds-num">ABSENT ${coachAbsentCount}</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(37,99,235,0.12);border:1px solid rgba(37,99,235,0.3);color:#2563eb;font-size:11.5px;font-weight:800;" class="ds-num">RATE ${coachAttPct}%</span>
                  <span style="padding:5px 10px;border-radius:8px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.38);color:#d97706;font-size:11.5px;font-weight:800;" class="ds-num">EARNED ${escapeHtml(formatCurrency(totalFilteredEarned, currency))}</span>
                  <select id="cp-month-filter" class="ds-select" style="height:32px;width:auto;min-width:135px;font-size:12px;">
                    <option value="ALL" ${selectedCoachMonthFilter === 'ALL' ? 'selected' : ''}>All Months (${branchClassDays.length})</option>
                    ${availableMonths.map(ym => `<option value="${escapeHtml(ym)}" ${selectedCoachMonthFilter === ym ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))}</option>`).join('')}
                  </select>
                  <button type="button" id="cp-req-att-wa-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:32px;background:#25D366;border-color:#1ebe5d;color:#ffffff;font-weight:700;" title="Request Super Admin to mark your attendance on WhatsApp (${COACH_ATTENDANCE_REQUEST_WA_DISPLAY})">
                    ${Icon('message-circle', { size: 13 })}<span>Request Attendance</span>
                  </button>
                </div>
              </div>
              ${filteredClassDays.length === 0 ? `
                <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;text-align:center;">
                  No branch classes happened yet for this filter.
                </div>
              ` : (() => {
                const visibleRows = showAllCoachHistory ? rowEarnedList : rowEarnedList.slice(0, 3);
                const hasMore = rowEarnedList.length > 3;
                return `
                <div class="ncu-table-wrap" style="${showAllCoachHistory ? 'max-height:440px;overflow-y:auto;' : ''}">
                  <table class="ncu-hist-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class / Topic</th>
                        <th>From</th>
                        <th>To</th>
                        <th class="ncu-hide-sm">Dur.</th>
                        <th>Status</th>
                        <th style="text-align:right;">Earned</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${visibleRows.map(({ cls, earn }) => {
                        const isUnpaid = cls.status === 'Present (Unpaid)';
                        const badgeVar = cls.status === 'Present' ? 'success' : cls.status === 'Absent' ? 'danger' : 'warning';
                        const badgeHtml = isUnpaid
                          ? `<span class="ds-badge" style="background:rgba(124,58,237,0.16);color:#8b5cf6;border:1px solid rgba(124,58,237,0.38);">Present · Unpaid (Rs. 0)</span>`
                          : renderBadge({ text: cls.status, variant: badgeVar });
                        const earnedHtml = earn.statusKind === 'present'
                          ? `<div class="ds-num" style="font-weight:800;color:${earn.amount > 0 ? '#10b981' : 'var(--ds-text-muted)'};">${escapeHtml(formatCurrency(earn.amount, currency))}</div>${earn.penaltyAmount > 0 ? `<div style="font-size:10px;font-weight:800;color:#ef4444;">Penalty −${escapeHtml(formatCurrency(earn.penaltyAmount, currency))}</div>` : ''}`
                          : earn.statusKind === 'half'
                            ? `<div class="ds-num" style="font-weight:800;color:#f59e0b;" title="Half day (50% of ${escapeHtml(formatCurrency(earn.rate, currency))})">${escapeHtml(formatCurrency(earn.amount, currency))} <span style="font-size:10px;opacity:0.8;">(÷2)</span></div>${earn.penaltyAmount > 0 ? `<div style="font-size:10px;font-weight:800;color:#ef4444;">Penalty −${escapeHtml(formatCurrency(earn.penaltyAmount, currency))}</div>` : ''}`
                            : earn.statusKind === 'unpaid'
                              ? `<span class="ds-num" style="font-weight:700;color:#8b5cf6;">${escapeHtml(formatCurrency(0, currency))}</span>`
                              : `<span style="color:var(--ds-text-muted);font-weight:600;">—</span>`;
                        return `
                          <tr>
                            <td class="ds-num" style="font-weight:700;white-space:nowrap;">${escapeHtml(formatPureDate(cls.date))}</td>
                            <td>
                              <div style="font-weight:700;">${escapeHtml(cls.title)}</div>
                              <div class="ds-caption">${escapeHtml(cls.branchName)}${cls.isSpecialClass ? ' · Special' : ''}${cls.hours > 0 ? ` · ${cls.hours}h` : ''}</div>
                              ${earn.penaltyAmount > 0 ? `<div style="margin-top:4px;display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);color:#ef4444;font-size:10.5px;font-weight:700;">Penalty −Rs. ${earn.penaltyAmount.toLocaleString()}${earn.penaltyReason ? `: ${escapeHtml(earn.penaltyReason)}` : ''}</div>` : ''}
                            </td>
                            <td class="ds-num" style="color:#059669;font-weight:700;">${escapeHtml(cls.timeFrom || '—')}</td>
                            <td class="ds-num" style="color:#d97706;font-weight:700;">${escapeHtml(cls.timeTo || '—')}</td>
                            <td class="ds-num ncu-hide-sm" style="font-weight:700;">${cls.hours > 0 ? `${cls.hours}h` : '—'}</td>
                            <td>
                              ${badgeHtml}
                              ${cls.status === 'Not Marked' ? `
                                <div style="margin-top:4px;">
                                  <button type="button" class="cp-row-req-wa-btn" data-date="${escapeHtml(cls.date || '')}" data-branch="${escapeHtml(cls.branchName || branchLabel)}" data-from="${escapeHtml(cls.timeFrom || '')}" data-to="${escapeHtml(cls.timeTo || '')}" data-title="${escapeHtml(cls.title || '')}" style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;border:1px solid #1ebe5d;background:#25D366;color:#ffffff;font-size:10.5px;font-weight:700;cursor:pointer;white-space:nowrap;">
                                    ${Icon('message-circle', { size: 11 })}<span>Request WA</span>
                                  </button>
                                </div>
                              ` : ''}
                            </td>
                            <td style="text-align:right;white-space:nowrap;">${earnedHtml}</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
                ${hasMore ? `
                  <div style="display:flex;justify-content:center;padding-top:12px;">
                    <button type="button" id="cp-toggle-all-history-btn" class="ds-btn ds-btn-secondary" style="border-radius:999px;padding:0 22px;height:38px;font-weight:800;font-size:12.5px;gap:6px;">
                      <span>${showAllCoachHistory ? 'Close All · Show Top 3 ↑' : `View All (${rowEarnedList.length}) ↓`}</span>
                    </button>
                  </div>
                ` : ''}
                `;
              })()}
            </section>
          `;
          })() : ''}

          ${activeCoachPortalTab === 'payroll' ? (() => {
            const wallet = computeCoachWalletLedger(coach, branches, allCoachLogs, allCoachPayments, {
              month: selectedWalletMonth,
              branchId: selectedWalletBranch,
              category: selectedWalletCategory
            }, Array.isArray(store.ncuFundDonations) ? store.ncuFundDonations : [], { deletedIds: deletedIdsMap, classSchedules: allSchedules });
            const allWalletMonths = Array.from(new Set([...(wallet.months || []), curMonthYm])).sort((a, b) => b.localeCompare(a));
            const walletCats = Array.from(new Set(['Class Attendance', 'Admin Payout', ...(wallet.allItems || []).map(x => x.category)]));
            const myRateBranches = (assignedBranches.length > 0 ? assignedBranches : branches.filter(b => getCoachDailyRateForBranch(b, coach) > 0)).filter(Boolean);
            return `
            <section class="ds-card" style="padding:18px 20px;display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">My Coach Salary Wallet &amp; Monthly Payroll</h3>
                    <span class="ds-badge primary" style="font-size:10.5px;">Private · Visible Only To You</span>
                  </div>
                  <p class="ds-caption" style="margin:2px 0 0;">Automatic daily earnings from your attended classes across branches + payouts settled by Super Admin.</p>
                </div>
                <span class="ds-badge success ds-num">All-Time Earned: ${escapeHtml(formatCurrency(wallet.earnedAllTimeLkr, currency))}</span>
              </div>

              <!-- Private Wallet 4 Summary Tiles -->
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">
                <div style="padding:12px 14px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div class="ds-caption">Classes Attended (${selectedWalletMonth === 'ALL' ? 'All Time' : escapeHtml(formatYmLabel(selectedWalletMonth))})</div>
                  <div class="ds-num" style="font-size:22px;font-weight:800;color:var(--ds-text);margin-top:3px;">${wallet.presentDaysFiltered} days</div>
                </div>
                <div style="padding:12px 14px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div class="ds-caption">Earned From Attendance</div>
                  <div class="ds-num" style="font-size:22px;font-weight:800;color:#0284c7;margin-top:3px;">${escapeHtml(formatCurrency(wallet.earnedFilteredLkr, currency))}</div>
                </div>
                <div style="padding:12px 14px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div class="ds-caption">Paid By Admin</div>
                  <div class="ds-num" style="font-size:22px;font-weight:800;color:#059669;margin-top:3px;">${escapeHtml(formatCurrency(wallet.paidFilteredLkr, currency))}</div>
                </div>
                <div style="padding:12px 14px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div class="ds-caption">Wallet Balance Payable</div>
                  <div class="ds-num" style="font-size:22px;font-weight:800;color:${wallet.balanceAllTimeLkr > 0 ? '#d97706' : '#059669'};margin-top:3px;">${escapeHtml(formatCurrency(selectedWalletMonth === 'ALL' ? wallet.balanceAllTimeLkr : wallet.balanceFilteredLkr, currency))}</div>
                </div>
              </div>

              ${(() => {
                const hasBank = Boolean(String(coach.bankAccountNumber || '').trim());
                const pendingBankReq = (Array.isArray(store.profileChangeRequests) ? store.profileChangeRequests : []).find(
                  r => r && r.requestKind === 'bank_account' && String(r.targetId) === String(coach.id) && r.status === 'Pending'
                );
                return `
                  <div style="padding:12px 14px;border-radius:14px;background:var(--ds-surface-2);border:1px solid ${hasBank ? 'var(--ds-border)' : 'rgba(245,158,11,0.45)'};display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                    <div style="min-width:0;flex:1;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span style="font-size:13px;font-weight:800;color:var(--ds-text);">Payout Bank Account</span>
                        ${hasBank ? `<span class="ds-badge success" style="font-size:10px;">✓ Saved on File</span>` : `<span class="ds-badge warning" style="font-size:10px;">First-Time Setup Available</span>`}
                        ${pendingBankReq ? `<span class="ds-badge warning" style="font-size:10px;">Change Pending Admin Approval</span>` : ''}
                      </div>
                      ${hasBank ? `
                        <div class="ds-caption ds-num" style="margin-top:3px;">
                          <b>${escapeHtml(coach.bankName || 'Bank')}</b>${coach.bankBranch ? ` · ${escapeHtml(coach.bankBranch)}` : ''} · Acct: <b>${escapeHtml(coach.bankAccountNumber)}</b> · ${escapeHtml(coach.accountHolderName || coach.name || '')}
                        </div>
                      ` : `
                        <div class="ds-caption" style="margin-top:3px;">
                          Add your bank account details yourself for the first time so Super Admin can send payouts directly. Any future change after saving requires Admin approval.
                        </div>
                      `}
                    </div>
                    <button type="button" id="cp-bank-setup-btn" class="ds-btn ${hasBank ? 'ds-btn-secondary' : 'ds-btn-primary'} ds-btn-sm" style="flex-shrink:0;">
                      ${Icon(hasBank ? 'edit-3' : 'plus', { size: 13 })}<span>${hasBank ? 'Request Change (Admin Approval)' : 'Add Bank Account (First Time)'}</span>
                    </button>
                  </div>
                `;
              })()}

              ${myRateBranches.length > 0 ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <span class="ds-caption" style="font-weight:700;">Your Branch Daily Rates:</span>
                  ${myRateBranches.map(b => {
                    const r = getCoachDailyRateForBranch(b, coach);
                    return `<span class="ds-badge neutral ds-num" style="font-size:11.5px;">${escapeHtml(b.name)}: <b>Rs. ${r.toLocaleString()}/day</b></span>`;
                  }).join('')}
                </div>
              ` : ''}

              <!-- Month, Branch & Category Filters -->
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select id="cp-wallet-month" class="ds-select" style="width:auto;min-width:150px;height:36px;font-size:12.5px;">
                  <option value="ALL" ${selectedWalletMonth === 'ALL' ? 'selected' : ''}>All Months</option>
                  ${allWalletMonths.map(ym => `<option value="${escapeHtml(ym)}" ${selectedWalletMonth === ym ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))}</option>`).join('')}
                </select>
                <select id="cp-wallet-branch" class="ds-select" style="width:auto;min-width:170px;height:36px;font-size:12.5px;">
                  <option value="ALL" ${selectedWalletBranch === 'ALL' ? 'selected' : ''}>All Branches</option>
                  ${(wallet.branchesUsed || []).map(b => `<option value="${escapeHtml(b.id)}" ${selectedWalletBranch === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                </select>
                <select id="cp-wallet-cat" class="ds-select" style="width:auto;min-width:165px;height:36px;font-size:12.5px;">
                  <option value="ALL" ${selectedWalletCategory === 'ALL' ? 'selected' : ''}>All Categories</option>
                  ${walletCats.map(cat => `<option value="${escapeHtml(cat)}" ${selectedWalletCategory === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
                </select>
              </div>

              ${wallet.items.length === 0 ? `
                <div style="padding:22px;border-radius:12px;background:var(--ds-surface-2);border:1px dashed var(--ds-border);color:var(--ds-text-muted);font-size:13px;text-align:center;">
                  No salary earnings or payouts match the selected Month / Branch / Category yet.
                </div>
              ` : `
                <div class="ncu-table-wrap">
                  <table class="ncu-hist-table">
                    <thead>
                      <tr>
                        <th>Date / Month</th>
                        <th>Branch</th>
                        <th>Category</th>
                        <th>Class / Details</th>
                        <th>Rate / Method</th>
                        <th style="text-align:right;">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${wallet.items.map(it => {
                        const isEarn = it.type === 'earning';
                        const isDeduct = it.type === 'deduction';
                        const isDonation = it.type === 'donation';
                        return `
                          <tr>
                            <td class="ds-num" style="font-weight:700;white-space:nowrap;">${escapeHtml(formatPureDate(it.date))}</td>
                            <td style="font-weight:600;">${escapeHtml(it.branchName)}</td>
                            <td><span class="ds-badge ${isEarn ? 'primary' : (isDeduct ? 'danger' : (isDonation ? 'info' : 'success'))}" style="font-size:10.5px;">${escapeHtml(it.category)}</span></td>
                            <td>
                              <div style="font-weight:600;">${escapeHtml(it.title)}</div>
                              ${it.timeRange ? `<div class="ds-caption ds-num">${escapeHtml(it.timeRange)}</div>` : ''}
                            </td>
                            <td class="ds-caption ds-num">
                              <div>${escapeHtml(it.method)}</div>
                              ${it.proofImage ? `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm cp-view-proof-btn" data-proof="${escapeHtml(it.proofImage)}" data-title="${escapeHtml(it.title || 'Salary Payout Proof')}" style="margin-top:4px;min-height:24px;height:24px;padding:0 8px;font-size:10.5px;">${Icon('image', { size: 11 })}<span>View Proof</span></button>` : ''}
                            </td>
                            <td class="ds-num" style="text-align:right;font-weight:800;color:${isEarn ? '#0284c7' : ((isDeduct || isDonation) ? '#dc2626' : '#059669')};white-space:nowrap;">
                              ${isEarn ? '+' : ((isDeduct || isDonation) ? '−' : '')}${escapeHtml(formatCurrency(it.amount, currency))}
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </section>
            `;
          })() : ''}

          ${activeCoachPortalTab === 'students' ? `
            <section class="ds-card" style="padding:18px 20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Students &amp; Attendance (${myStudents.length})</h3>
                    <span class="ds-badge neutral" style="font-size:10px;">Read-Only</span>
                  </div>
                  <p class="ds-caption" style="margin:2px 0 0;">Tap any student to view their attendance &amp; class hours</p>
                </div>
                <input type="text" id="cp-stu-search" class="ds-input" placeholder="Search student name or ID..." style="height:34px;width:210px;font-size:12px;" />
              </div>
              ${myStudents.length === 0 ? `
                <div style="padding:20px;border-radius:10px;background:var(--ds-surface-2);text-align:center;color:var(--ds-text-muted);font-size:13px;">
                  No students assigned yet.
                </div>
              ` : `
                <div id="cp-stu-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;">
                  ${myStudents.map(st => {
                    const att = getStudentMonthlyAttendanceData(st, allAttSessions, allSchedules, new Date(), branches);
                    const initials = getCoachInitials(st.name);
                    const attVar = att.pct >= 90 ? 'success' : att.pct >= 75 ? 'warning' : 'danger';
                    return `
                      <button type="button" class="cp-stu-row" data-stu-id="${escapeHtml(st.id)}" data-search="${escapeHtml(String(st.name || '').toLowerCase())} ${escapeHtml(String(st.studentNo || '').toLowerCase())}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);cursor:pointer;text-align:left;width:100%;">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                          ${st.photoUrl
                            ? `<img src="${escapeHtml(st.photoUrl)}" alt="${escapeHtml(st.name)}" style="width:36px;height:36px;border-radius:9px;object-fit:cover;flex-shrink:0;" />`
                            : `<div style="width:36px;height:36px;border-radius:9px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;flex-shrink:0;">${escapeHtml(initials)}</div>`
                          }
                          <div style="min-width:0;">
                            <div style="font-weight:700;font-size:13px;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(st.name)}</div>
                            <div class="ds-caption ds-num">${escapeHtml(st.studentNo || '')} · NCU ${Number(st.rating) || 1200} · ${att.present}/${att.total} (${att.monthHours}h)</div>
                          </div>
                        </div>
                        <span class="ds-badge ${attVar} ds-num" style="font-size:11px;flex-shrink:0;">${att.pct}% Att</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              `}
            </section>
          ` : ''}

          ${activeCoachPortalTab === 'competition' ? (() => {
            const rankings = allCoaches.map(ch => {
              const chBranches = getCoachAssignedBranches(ch, branches, allCoachLogs);
              const chLabel = chBranches.map(b => b.name).filter(Boolean).join(' · ') || ch.branchName || '';
              const days = buildCoachBranchClassDays(ch, allSchedules, allAttSessions, allCoachLogs, chBranches, chLabel, todayIso, deletedIdsMap);
              const total = days.length;
              const attended = days.reduce((s, d) => s + ((d.status === 'Present' || d.status === 'Present (Unpaid)') ? 1 : (d.status === 'Half Day' ? 0.5 : 0)), 0);
              const hours = Math.round(days.reduce((s, d) => s + (Number(d.hours) || 0), 0) * 10) / 10;
              const attPct = total > 0 ? Math.round((attended / total) * 100) : 0;
              const stars = Math.max(1, Math.min(5, Number(ch.adminStarRating ?? ch.starRating ?? 1)));
              const expCount = (Array.isArray(ch.chessExperience) ? ch.chessExperience.length : 0) + (Array.isArray(ch.tournamentExperience) ? ch.tournamentExperience.length : 0) + (Array.isArray(ch.qualifications) ? ch.qualifications.length : 0);
              const score = Math.round((attended * 10) + (hours * 3) + (attPct * 0.6) + (stars * 18) + (expCount * 6));
              return { coach: ch, attended, total, hours, attPct, stars, expCount, score };
            }).sort((a, b) => b.score - a.score || b.attended - a.attended || b.attPct - a.attPct);
            const topScore = Math.max(1, rankings[0]?.score || 1);
            const myRankIdx = rankings.findIndex(r => String(r.coach.id) === String(coach?.id));
            return `
              <section class="ds-card" style="padding:18px 20px;display:flex;flex-direction:column;gap:14px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <div>
                    <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">NCU Coaches Competition Leaderboard</h3>
                    <p class="ds-caption" style="margin:2px 0 0;">Live ranking based on attended days (incl. Present · Unpaid), hours taught, admin stars &amp; chess experience.</p>
                  </div>
                  ${myRankIdx >= 0 ? `<span class="ds-badge warning ds-num" style="font-size:12px;font-weight:800;">🏆 Your Rank: #${myRankIdx + 1} of ${rankings.length}</span>` : ''}
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${rankings.map((r, i) => {
                    const isMe = String(r.coach.id) === String(coach?.id);
                    const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
                    const pct = Math.max(8, Math.round((r.score / topScore) * 100));
                    const barColor = i === 0 ? 'linear-gradient(90deg,#f59e0b,#eab308)' : (i === 1 ? 'linear-gradient(90deg,#94a3b8,#cbd5e1)' : (i === 2 ? 'linear-gradient(90deg,#c2410c,#fb923c)' : 'linear-gradient(90deg,#2563eb,#60a5fa)'));
                    return `
                      <div style="padding:11px 13px;border-radius:14px;background:${isMe ? 'rgba(245,158,11,0.1)' : 'var(--ds-surface-2)'};border:1px solid ${isMe ? 'rgba(245,158,11,0.55)' : 'var(--ds-border)'};display:flex;flex-direction:column;gap:7px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                            <span style="font-size:${i < 3 ? '20px' : '13px'};font-weight:900;min-width:30px;text-align:center;color:var(--ds-text);">${medal}</span>
                            ${r.coach.photoUrl
                              ? `<img src="${escapeHtml(r.coach.photoUrl)}" alt="${escapeHtml(r.coach.name)}" style="width:36px;height:36px;border-radius:999px;object-fit:cover;border:2px solid ${i === 0 ? '#eab308' : 'var(--ds-border)'};flex-shrink:0;" />`
                              : `<div style="width:36px;height:36px;border-radius:999px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;flex-shrink:0;">${escapeHtml(getCoachInitials(r.coach.name))}</div>`
                            }
                            <div style="min-width:0;flex:1;">
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(r.coach.name)}</strong>
                                ${isMe ? `<span class="ds-badge warning" style="font-size:10px;">YOU</span>` : ''}
                                ${r.coach.isSeniorPlayer ? `<span class="ds-badge neutral" style="font-size:9.5px;">♛ Senior</span>` : ''}
                                ${r.coach.isNcuTeacher ? `<span class="ds-badge neutral" style="font-size:9.5px;">🎓 Teacher</span>` : ''}
                              </div>
                              <div class="ds-caption ds-num" style="font-size:11px;">${r.attended} days (${r.attPct}%) · ${r.hours}h · ★ ${r.stars} · ${r.expCount} exp/quals</div>
                            </div>
                          </div>
                          <span class="ds-num" style="font-size:16px;font-weight:900;color:${i === 0 ? '#d97706' : 'var(--ds-text)'};">${r.score} pts</span>
                        </div>
                        <div style="height:6px;border-radius:999px;background:rgba(148,163,184,0.2);overflow:hidden;">
                          <div style="width:${pct}%;height:100%;border-radius:999px;background:${barColor};transition:width 0.35s ease;"></div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </section>
            `;
          })() : ''}

          <!-- 5-Pillar Student Skills Coaching Footer -->
          <section class="ds-card" style="padding:16px 18px;border-radius:16px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div>
                <h4 style="margin:0;font-size:14px;font-weight:800;color:var(--ds-text);">Student Chess Skills Pillars (Coach Tracking Footer)</h4>
                <div class="ds-caption">Tap any pillar to jump straight into My Students and tick off each student's progress.</div>
              </div>
              <span class="ds-badge primary ds-num" style="font-size:10.5px;">5 Core Pillars</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
              ${[
                { icon: 'compass', title: '1. Opening Theory', sub: 'Development & principles', tone: '#2563eb' },
                { icon: 'layers', title: '2. Middlegame Plans', sub: 'Strategy & pawn structure', tone: '#7c3aed' },
                { icon: 'award', title: '3. Endgame Mastery', sub: 'King activity & mates', tone: '#059669' },
                { icon: 'zap', title: '4. Tactics & Puzzles', sub: 'Pins, forks & calculation', tone: '#d97706' },
                { icon: 'trophy', title: '5. Analysis & Games', sub: 'Notation & tournament prep', tone: '#dc2626' }
              ].map(p => `
                <button type="button" class="cp-skill-pillar-btn" style="text-align:left;padding:10px 12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);cursor:pointer;display:flex;flex-direction:column;gap:3px;transition:border-color 0.15s ease;">
                  <div style="display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;color:var(--ds-text);">
                    <span style="color:${p.tone};display:inline-flex;">${Icon(p.icon, { size: 14 })}</span>
                    <span>${escapeHtml(p.title)}</span>
                  </div>
                  <div class="ds-caption" style="font-size:10.5px;">${escapeHtml(p.sub)}</div>
                </button>
              `).join('')}
            </div>
          </section>
        </div>
      `;

      tabsSlot.querySelector('#cp-req-att-wa-btn')?.addEventListener('click', () => {
        openCoachAttendanceRequestWhatsApp(coach, {
          branchName: branchLabel,
          date: new Date().toISOString().slice(0, 10),
          requestedBy: coach?.name || store.currentUser?.name || 'Coach'
        });
      });
      tabsSlot.querySelectorAll('.cp-row-req-wa-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          openCoachAttendanceRequestWhatsApp(coach, {
            branchName: btn.dataset.branch || branchLabel,
            date: btn.dataset.date || new Date().toISOString().slice(0, 10),
            timeFrom: btn.dataset.from || '',
            timeTo: btn.dataset.to || '',
            teaches: btn.dataset.title || '',
            statusHint: 'Not Marked',
            requestedBy: coach?.name || store.currentUser?.name || 'Coach'
          });
        });
      });
      tabsSlot.querySelectorAll('.cp-skill-pillar-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCoachPortalTab = 'students';
          renderCoachPortalView(container, store, switchTab, { immediate: true });
        });
      });

      tabsSlot.querySelectorAll('[data-cp-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCoachPortalTab = btn.dataset.cpTab || 'attendance';
          renderCoachPortalView(container, store, switchTab, { immediate: true });
        });
      });
      tabsSlot.querySelector('#cp-month-filter')?.addEventListener('change', (e) => {
        selectedCoachMonthFilter = e.target.value || 'ALL';
        renderCoachPortalView(container, store, switchTab, { immediate: true });
      });
      tabsSlot.querySelector('#cp-toggle-all-history-btn')?.addEventListener('click', () => {
        showAllCoachHistory = !showAllCoachHistory;
        renderCoachPortalView(container, store, switchTab, { immediate: true });
      });
      tabsSlot.querySelector('#cp-wallet-month')?.addEventListener('change', (e) => {
        selectedWalletMonth = e.target.value || 'ALL';
        renderCoachPortalView(container, store, switchTab, { immediate: true });
      });
      tabsSlot.querySelector('#cp-wallet-branch')?.addEventListener('change', (e) => {
        selectedWalletBranch = e.target.value || 'ALL';
        renderCoachPortalView(container, store, switchTab, { immediate: true });
      });
      tabsSlot.querySelector('#cp-wallet-cat')?.addEventListener('change', (e) => {
        selectedWalletCategory = e.target.value || 'ALL';
        renderCoachPortalView(container, store, switchTab, { immediate: true });
      });
      tabsSlot.querySelector('#cp-stu-search')?.addEventListener('input', (e) => {
        const q = String(e.target.value || '').trim().toLowerCase();
        tabsSlot.querySelectorAll('.cp-stu-row').forEach(row => {
          row.style.display = (!q || (row.dataset.search || '').includes(q)) ? 'flex' : 'none';
        });
      });
      tabsSlot.querySelectorAll('.cp-stu-row[data-stu-id]').forEach(row => {
        row.addEventListener('click', () => {
          const st = myStudents.find(x => String(x.id) === String(row.dataset.stuId));
          if (st) openCoachStudentAttendanceModal(st);
        });
      });
    }
  };

  // Heaviest Piece Last (~340ms): Cross-coach peer comparison & 22-week calendar heatmap
  const hydrateHeavyChartsAndHeatmap = () => {
    const coachRates = allCoaches.map(ch => {
      const chBranches = getCoachAssignedBranches(ch, branches, allCoachLogs);
      const chLabel = chBranches.map(b => b.name).filter(Boolean).join(' · ') || ch.branchName || '';
      const days = buildCoachBranchClassDays(ch, allSchedules, allAttSessions, allCoachLogs, chBranches, chLabel, todayIso, deletedIdsMap);
      const total = days.length;
      const pres = days.reduce((s, d) => s + ((d.status === 'Present' || d.status === 'Present (Unpaid)') ? 1 : (d.status === 'Half Day' ? 0.5 : 0)), 0);
      return {
        pct: total > 0 ? Math.round((pres / total) * 100) : 0,
        hrsPct: total > 0 ? Math.min(100, Math.round((days.reduce((s, d) => s + (Number(d.hours) || 0), 0) / Math.max(1, total * 2)) * 100)) : 0
      };
    });
    const avgAllCoachesAtt = coachRates.length > 0
      ? Math.round(coachRates.reduce((s, x) => s + x.pct, 0) / coachRates.length)
      : coachAttPct;
    const myHoursTargetRatio = branchTotalClasses > 0
      ? Math.min(100, Math.round((totalTeachingHours / Math.max(1, branchTotalClasses * 2)) * 100))
      : 0;
    const avgAllCoachesHrsRatio = coachRates.length > 0
      ? Math.round(coachRates.reduce((s, x) => s + x.hrsPct, 0) / coachRates.length)
      : myHoursTargetRatio;

    const stuMetrics = myStudents.map(st => getStudentMonthlyAttendanceData(st, allAttSessions, allSchedules, new Date(), branches));
    const myStudentsAvgAtt = stuMetrics.length > 0
      ? Math.round(stuMetrics.reduce((s, m) => s + (Number(m.pct) || 0), 0) / stuMetrics.length)
      : 0;
    const academyStuMetrics = allStudents.map(st => getStudentMonthlyAttendanceData(st, allAttSessions, allSchedules, new Date(), branches));
    const academyStudentsAvgAtt = academyStuMetrics.length > 0
      ? Math.round(academyStuMetrics.reduce((s, m) => s + (Number(m.pct) || 0), 0) / academyStuMetrics.length)
      : myStudentsAvgAtt;

    const heatmapDays = new Map();
    branchClassDays.forEach(cls => {
      const isPresent = cls.status === 'Present' || cls.status === 'Present (Unpaid)';
      const isHalf = cls.status === 'Half Day';
      const statusKey = isPresent
        ? (cls.isSpecialClass ? 'special' : 'present')
        : (isHalf ? 'half' : 'absent');
      const timeTxt = (cls.timeFrom && cls.timeTo) ? `${cls.timeFrom}–${cls.timeTo}` : (cls.timeFrom || 'Time N/A');
      const note = `${cls.branchName ? `${cls.branchName} · ` : ''}${cls.title} (${timeTxt}) · ${cls.status}`;
      const sessionObj = {
        branchName: cls.branchName || branchLabel || 'Branch',
        title: cls.title || 'Chess Class',
        timeTxt,
        status: cls.status || 'Absent',
        isPresent,
        isHalf,
        isSpecial: Boolean(cls.isSpecialClass)
      };
      const existing = heatmapDays.get(cls.date);
      if (!existing) {
        heatmapDays.set(cls.date, { status: statusKey, tooltip: note, sessions: [sessionObj] });
      } else {
        const nextSessions = [...existing.sessions, sessionObj];
        const hasPres = nextSessions.some(x => x.isPresent);
        const hasHalf = nextSessions.some(x => x.isHalf);
        const hasAbs = nextSessions.some(x => !x.isPresent && !x.isHalf);
        const combinedStatus = ((hasPres || hasHalf) && hasAbs)
          ? 'mixed'
          : (hasHalf ? 'half' : (hasPres ? (nextSessions.every(x => x.isSpecial) ? 'special' : 'present') : 'absent'));
        heatmapDays.set(cls.date, {
          status: combinedStatus,
          tooltip: `${existing.tooltip} | ${note}`,
          sessions: nextSessions
        });
      }
    });

    // Also include future upcoming scheduled classes as glowing calendar cells
    upcomingSchedules.forEach(cs => {
      if (!cs?.date || cs.date <= todayIso) return;
      const dIso = String(cs.date).slice(0, 10);
      const timeTxt = (cs.startTime && cs.endTime) ? `${cs.startTime}–${cs.endTime}` : (cs.startTime || 'Scheduled');
      const brName = cs.branchName || branchLabel || 'Branch';
      const titleTxt = cs.groupName || cs.topic || 'Scheduled Chess Class';
      const note = `${brName} · ${titleTxt} (${timeTxt}) · Upcoming`;
      const sessObj = {
        branchName: brName,
        title: titleTxt,
        timeTxt,
        status: 'Upcoming',
        isPresent: false,
        isUpcoming: true,
        isSpecial: Boolean(cs.isSpecialClass || cs.classType === 'special')
      };
      const existing = heatmapDays.get(dIso);
      if (!existing) {
        heatmapDays.set(dIso, { status: 'upcoming', tooltip: note, sessions: [sessObj] });
      } else {
        heatmapDays.set(dIso, {
          status: existing.status === 'upcoming' ? 'upcoming' : existing.status,
          tooltip: `${existing.tooltip} | ${note}`,
          sessions: [...(existing.sessions || []), sessObj]
        });
      }
    });

    const chartSlot = container.querySelector('#cp-slot-chart');
    if (chartSlot) {
      chartSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderComparisonChartCardHtml({
        title: 'Attendance & Teaching Performance',
        baselineName: 'Academy Avg',
        youName: 'You',
        metrics: [
          { label: 'Class Att.', avg: avgAllCoachesAtt, you: coachAttPct, hint: `${coachAttendedCount}/${branchTotalClasses} days` },
          { label: 'Hours Load', avg: avgAllCoachesHrsRatio, you: myHoursTargetRatio, hint: `${totalTeachingHours}h taught` },
          { label: 'Student Att.', avg: academyStudentsAvgAtt, you: myStudentsAvgAtt, hint: `${myStudents.length} students` }
        ],
        baselineNote: `Live baseline across ${allCoaches.length} registered coaches & ${allStudents.length} active students`
      })}</div>`;
    }

    const heatmapSlot = container.querySelector('#cp-slot-heatmap');
    if (heatmapSlot) {
      heatmapSlot.innerHTML = `<div class="${immediate ? '' : 'ncu-stream-in'}">${renderAttendanceHeatmapCardHtml({
        title: 'Coaching Attendance Calendar',
        subtitle: `Monthly attendance across ${branchLabel}`,
        summaryPill: `${coachAttendedCount} / ${branchTotalClasses} attended`,
        dayMap: heatmapDays,
        startDate: branchFirstClassDate,
        startLabel: '1st Branch Class',
        maxWeeks: 52
      })}</div>`;
      bindHeatmapReadout(heatmapSlot);
    }

    const mapSlot = container.querySelector('#cp-slot-map');
    const coachMapBranches = assignedBranches.length > 0 ? assignedBranches : branches.slice(0, 1);
    if (mapSlot && coachMapBranches.length > 0) {
      import('./BranchLocationMap.js').then(({ mountBranchLocationMap }) => {
        if (!mapSlot.isConnected) return;
        mountBranchLocationMap(mapSlot, {
          store,
          branches: coachMapBranches,
          selectedBranchId: coachMapBranches[0].id,
          canEdit: false,
          compact: true
        });
      }).catch(() => {});
    }
  };

  runProgressiveStages(container, [
    { delayMs: 30, run: hydrateBentoAndTiles },
    { delayMs: 140, run: hydrateRecentAndTabs },
    { delayMs: 320, run: hydrateHeavyChartsAndHeatmap }
  ], immediate);
}
