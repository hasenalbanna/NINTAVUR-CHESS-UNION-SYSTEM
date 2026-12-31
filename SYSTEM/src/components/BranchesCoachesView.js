// ==========================================================================
// NINTAVUR CHESS UNION — BRANCHES, COACHES & TABLE ATTENDANCE VIEW
// ==========================================================================
import { store } from '../store/state.js';
import { showToast, escapeHtml } from '../utils/helpers.js';
import { sendWhatsAppToStudent, sendSmsToStudent } from '../utils/chessAcademyEngine.js';
import { Icon, renderPageHeader, bindSafeBackdropClose, resizeImageFileToDataUrl } from '../utils/uiSystem.js';
import { renderAdminNameRequestsBannerHtml, bindAdminNameRequestsHandlers, openProfilePhotoCropModal, compressProfilePhotoFile } from '../utils/profileSelfService.js';
import {
  COACH_SECTION_STYLES,
  renderCoachLuxuryCardHtml,
  renderCoachProfileViewHtml,
  renderBranchCoachesAttendanceTabHtml,
  buildCoachAttendanceWhatsAppMessage,
  openCoachAttendanceRequestWhatsApp,
  COACH_ATTENDANCE_SUPER_ADMIN_EMAIL,
  COACH_ATTENDANCE_REQUEST_WA_DISPLAY
} from './CoachProfileSection.js';
import { getStudentFeeMonthEntries, getStudentMonthlyAttendanceData, formatYmLabel, studentBelongsToBranch, getStudentBranchIds, getStudentBranchEnrollment, isStudentFreeForBranch } from '../utils/academyMetrics.js';
import { openMergeStudentsModal } from './MergeStudentsModal.js';
import { computeCoachWalletLedger, getCoachDailyRateForBranch } from '../utils/coachPayrollEngine.js';
import { renderInternationalEditorSectionHtml, bindInternationalEditor, renderContentCreatorEditorHtml } from '../utils/internationalFlags.js';

const BRANCH_CARD_MESH_PRESETS = [
  {
    key: 'sapphire',
    label: 'Royal Blue',
    swatch: '#1D4ED8',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.22) 0%, rgba(14,14,16,0.44) 100%), radial-gradient(circle at 18% 20%, #60A5FA 0%, transparent 56%), radial-gradient(circle at 82% 22%, #1D4ED8 0%, transparent 58%), radial-gradient(circle at 76% 85%, #1E3A8A 0%, transparent 62%), radial-gradient(circle at 20% 88%, #0F172A 0%, transparent 58%), #172554'
  },
  {
    key: 'ember',
    label: 'Warm Ember',
    swatch: '#E8401F',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.22) 0%, rgba(14,14,16,0.42) 100%), radial-gradient(circle at 18% 18%, #FF9A3D 0%, transparent 56%), radial-gradient(circle at 82% 24%, #3A0D0D 0%, transparent 58%), radial-gradient(circle at 75% 86%, #E8401F 0%, transparent 62%), radial-gradient(circle at 22% 88%, #B5171C 0%, transparent 60%), #7A1812'
  },
  {
    key: 'emerald',
    label: 'Emerald Pine',
    swatch: '#2FAE7A',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.44) 100%), radial-gradient(circle at 18% 20%, #4ADE80 0%, transparent 56%), radial-gradient(circle at 82% 22%, #2FAE7A 0%, transparent 58%), radial-gradient(circle at 76% 85%, #1C6B68 0%, transparent 62%), radial-gradient(circle at 20% 88%, #122B14 0%, transparent 58%), #143E2B'
  },
  {
    key: 'violet',
    label: 'Royal Violet',
    swatch: '#7C3AED',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.44) 100%), radial-gradient(circle at 18% 20%, #A78BFA 0%, transparent 56%), radial-gradient(circle at 82% 22%, #7C3AED 0%, transparent 58%), radial-gradient(circle at 76% 85%, #4C1D95 0%, transparent 62%), radial-gradient(circle at 20% 88%, #1E1B4B 0%, transparent 58%), #2E1065'
  },
  {
    key: 'crimson',
    label: 'Imperial Ruby',
    swatch: '#DC2626',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.44) 100%), radial-gradient(circle at 18% 20%, #FB7185 0%, transparent 56%), radial-gradient(circle at 82% 22%, #E11D48 0%, transparent 58%), radial-gradient(circle at 76% 85%, #881337 0%, transparent 62%), radial-gradient(circle at 20% 88%, #3B0712 0%, transparent 58%), #4C0519'
  },
  {
    key: 'teal',
    label: 'Ocean Teal',
    swatch: '#0D9488',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.44) 100%), radial-gradient(circle at 18% 20%, #2DD4BF 0%, transparent 56%), radial-gradient(circle at 82% 22%, #0F766E 0%, transparent 58%), radial-gradient(circle at 76% 85%, #115E59 0%, transparent 62%), radial-gradient(circle at 20% 88%, #042F2E 0%, transparent 58%), #134E4A'
  },
  {
    key: 'amber',
    label: 'Burnished Gold',
    swatch: '#D97706',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.26) 0%, rgba(14,14,16,0.46) 100%), radial-gradient(circle at 18% 20%, #FBBF24 0%, transparent 54%), radial-gradient(circle at 82% 22%, #B45309 0%, transparent 58%), radial-gradient(circle at 76% 85%, #78350F 0%, transparent 62%), radial-gradient(circle at 20% 88%, #271506 0%, transparent 58%), #451A03'
  },
  {
    key: 'indigo',
    label: 'Midnight Indigo',
    swatch: '#4F46E5',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.46) 100%), radial-gradient(circle at 18% 20%, #818CF8 0%, transparent 56%), radial-gradient(circle at 82% 22%, #4338CA 0%, transparent 58%), radial-gradient(circle at 76% 85%, #312E81 0%, transparent 62%), radial-gradient(circle at 20% 88%, #0F172A 0%, transparent 58%), #1E1B4B'
  },
  {
    key: 'magenta',
    label: 'Plum Berry',
    swatch: '#C026D3',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.44) 100%), radial-gradient(circle at 18% 20%, #E879F9 0%, transparent 56%), radial-gradient(circle at 82% 22%, #A21CAF 0%, transparent 58%), radial-gradient(circle at 76% 85%, #701A75 0%, transparent 62%), radial-gradient(circle at 20% 88%, #2E1065 0%, transparent 58%), #4A044E'
  },
  {
    key: 'obsidian',
    label: 'Slate Charcoal',
    swatch: '#475569',
    bg: 'linear-gradient(180deg, rgba(14,14,16,0.24) 0%, rgba(14,14,16,0.48) 100%), radial-gradient(circle at 18% 20%, #94A3B8 0%, transparent 54%), radial-gradient(circle at 82% 22%, #334155 0%, transparent 58%), radial-gradient(circle at 76% 85%, #1E293B 0%, transparent 62%), radial-gradient(circle at 20% 88%, #090D16 0%, transparent 58%), #0F172A'
  }
];

function resolveBranchMeshPreset(branch, fallbackIdx = 0) {
  const key = String(branch?.cardThemeKey || '').toLowerCase().trim();
  if (key) {
    const found = BRANCH_CARD_MESH_PRESETS.find(p => p.key === key);
    if (found) return found;
  }
  return BRANCH_CARD_MESH_PRESETS[fallbackIdx % BRANCH_CARD_MESH_PRESETS.length];
}

let _branchMapTeardown = null;

const BC_VIEW_STATE_KEY = 'ncu__bc_view_state';
function loadPersistedBcViewState() {
  try {
    const raw = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(BC_VIEW_STATE_KEY))
      || (typeof localStorage !== 'undefined' && localStorage.getItem(BC_VIEW_STATE_KEY));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}
function persistBcViewState() {
  try {
    const payload = JSON.stringify({
      activeSubTab,
      activeBranchSection,
      selectedBranchId,
      selectedDate,
      selectedClassId,
      selectedCoachProfileId
    });
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(BC_VIEW_STATE_KEY, payload);
    if (typeof localStorage !== 'undefined') localStorage.setItem(BC_VIEW_STATE_KEY, payload);
  } catch (_) {}
}
const _savedBcState = loadPersistedBcViewState();

let activeSubTab = ['branches', 'attendance', 'coaches'].includes(_savedBcState.activeSubTab) ? _savedBcState.activeSubTab : 'branches'; // 'branches' | 'attendance' | 'coaches'
let activeBranchSection = ['attendance', 'classes', 'coaches', 'payroll', 'history', 'prosuite', 'settings'].includes(_savedBcState.activeBranchSection) ? _savedBcState.activeBranchSection : 'attendance';
let attendanceStep = 'students'; // 'classes' | 'students'
let selectedBranchId = _savedBcState.selectedBranchId || null;
let selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(_savedBcState.selectedDate || '')) ? _savedBcState.selectedDate : new Date().toISOString().slice(0, 10);
let selectedClassId = _savedBcState.selectedClassId || 'ALL';
let activeFeatureCategory = 'ALL';
let showBranchForm = false;
let isReorderingBranches = false;
let editingBranchId = null;
let showCoachForm = false;
let editingCoachId = null;
let selectedCoachProfileId = _savedBcState.selectedCoachProfileId || null;
let selectedCoachProfileScheduleId = '';
let selectedBranchCoachScheduleMap = {};
let branchStudentSearch = '';
let branchFeeFilter = 'ALL'; // 'ALL' | 'Paid' | 'Free' | 'Due'
let branchStudentSort = 'DEFAULT'; // 'DEFAULT' | 'NAME_ASC' | 'MONEY_DESC' | 'MONEY_ASC' | 'FREE_FIRST' | 'PAID_FIRST' | 'DUE_FIRST'
let exportMonthYm = new Date().toISOString().slice(0, 7);

function getCoachesForBranch(coachesList, branch) {
  if (!branch) return [];
  const bId = String(branch.id || '');
  const bName = String(branch.name || '').toLowerCase().trim();
  const explicitIds = Array.isArray(branch.coachIds) ? branch.coachIds.map(String) : [];
  return (Array.isArray(coachesList) ? coachesList : []).filter(c => {
    if (!c) return false;
    const cid = String(c.id || '');
    const cBranchIds = Array.isArray(c.branchIds) ? c.branchIds.map(String) : [];
    return (
      (bId && String(c.branchId || '') === bId) ||
      (bId && cBranchIds.includes(bId)) ||
      (cid && explicitIds.includes(cid)) ||
      (branch.headCoachId && cid === String(branch.headCoachId)) ||
      (branch.headCoachName && c.name && String(c.name).toLowerCase().trim() === String(branch.headCoachName).toLowerCase().trim()) ||
      (bName && c.branchName && String(c.branchName).toLowerCase().trim() === bName)
    );
  });
}

function renderChessBackdropSvg(theme, uidKey) {
  const uid = `bg-${uidKey}`;
  return `
    <svg class="NCU-br-bg-svg" aria-hidden="true" viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="${uid}-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${theme.c1}"/>
          <stop offset="55%" stop-color="${theme.c2}"/>
          <stop offset="100%" stop-color="${theme.c3}"/>
        </linearGradient>
        <radialGradient id="${uid}-glow" cx="82%" cy="18%" r="65%">
          <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="${theme.glow}" stop-opacity="0"/>
        </radialGradient>
        <pattern id="${uid}-chk" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <rect width="19" height="19" fill="#ffffff" fill-opacity="0.08"/>
          <rect x="19" y="19" width="19" height="19" fill="#ffffff" fill-opacity="0.08"/>
        </pattern>
      </defs>
      <rect width="400" height="280" fill="url(#${uid}-bg)"/>
      <rect width="400" height="280" fill="url(#${uid}-chk)"/>
      <rect width="400" height="280" fill="url(#${uid}-glow)"/>
      <g fill="#ffffff" fill-opacity="0.18" transform="translate(220,28) scale(1.25)">${theme.pieceSvg}</g>
    </svg>
  `;
}

const BRANCH_CARD_THEMES = [
  {
    name: 'Sapphire Knight',
    c1: '#1e3a8a', c2: '#2563eb', c3: '#0f172a', glow: '#93c5fd',
    border: 'rgba(147, 197, 253, 0.50)',
    pieceSvg: '<path d="M95 170H25v-16h70v16zm-6-24H31l8-36-18-8 14-34 22-22 14-18 12 10-4 14 26 24-12 20-20-6-8 18 24 38z"/>'
  },
  {
    name: 'Emerald Queen',
    c1: '#064e3b', c2: '#059669', c3: '#06201b', glow: '#6ee7b7',
    border: 'rgba(110, 231, 183, 0.50)',
    pieceSvg: '<path d="M98 170H22v-16h76v16zm-8-24H30l-14-76 26 28 18-48 18 48 26-28-14 76z"/><circle cx="60" cy="36" r="9"/><circle cx="16" cy="60" r="7"/><circle cx="104" cy="60" r="7"/>'
  },
  {
    name: 'Imperial Rook',
    c1: '#4c1d95', c2: '#7c3aed', c3: '#1e1038', glow: '#d8b4fe',
    border: 'rgba(216, 180, 254, 0.50)',
    pieceSvg: '<path d="M98 170H22v-16h76v16zm-12-24H34l6-64-12-12V36h18v14h10V36h16v14h10V36h18v34l-12 12 6 64z"/>'
  },
  {
    name: 'Amber King',
    c1: '#78350f', c2: '#d97706', c3: '#1c1208', glow: '#fde68a',
    border: 'rgba(253, 230, 138, 0.50)',
    pieceSvg: '<path d="M54 20h12v14h14v12H66v14H54V46H40V34h14V20zm-24 150h60v-16H30v16zm6-24h48l12-62c-14-12-30-14-36-4-6-10-22-8-36 4l12 62z"/>'
  },
  {
    name: 'Crimson Bishop',
    c1: '#881337', c2: '#e11d48', c3: '#220914', glow: '#fda4af',
    border: 'rgba(253, 164, 175, 0.50)',
    pieceSvg: '<circle cx="60" cy="34" r="10"/><path d="M96 170H24v-16h72v16zm-10-24H34l10-34C28 96 28 66 60 48c32 18 32 48 16 64l10 34z"/>'
  },
  {
    name: 'Ocean Citadel',
    c1: '#164e63', c2: '#0891b2', c3: '#081b26', glow: '#a5f3fc',
    border: 'rgba(165, 243, 252, 0.50)',
    pieceSvg: '<path d="M94 170H26v-16h68v16zm-10-24H36l12-52c-10-8-14-20-10-32 4-12 16-20 22-20s18 8 22 20c4 12 0 24-10 32l12 52z"/>'
  },
];

function countUnpaidMonths(stu) {
  return getStudentFeeMonthEntries(stu).dueCount;
}

function getStudentDailyRateForBranch(stu, branch, sessionDayRate) {
  const fallbackRate = Math.max(0, Number(sessionDayRate) > 0 ? Number(sessionDayRate) : (Number(branch?.defaultDayFeeLkr) || 0));
  if (!stu) return fallbackRate;
  if (isStudentFreeForBranch(stu, branch)) return 0;
  // 1. Check branch-specific enrollment override first (multi-branch students have separate fees!)
  const enr = branch ? getStudentBranchEnrollment(stu, branch) : null;
  if (enr) {
    if (enr.feeStatus === 'Free') return 0;
    if (Number(enr.dailyFee) > 0) return Math.round(Number(enr.dailyFee));
  }
  // 2. Check home student dailyFee ONLY when > 0 and this is their home branch
  const isHomeBranch = !branch || !stu.branchId || String(stu.branchId) === String(branch.id);
  if (isHomeBranch && Number(stu.dailyFee) > 0) {
    return Math.round(Number(stu.dailyFee));
  }
  // 3. Otherwise use the active session rate or branch default Day Payment rate (e.g., Rs. 300/day)
  return fallbackRate;
}

function getStudentDailyPaymentSummary(stu, branch, sessions, monthYm) {
  const entries = [];
  if (!stu || !branch) {
    return { entries, monthDays: 0, monthTotal: 0, monthPaid: 0, monthDue: 0, monthDueDays: 0, totalDays: 0, totalAmount: 0, totalPaid: 0, totalDue: 0, dueDays: 0 };
  }
  const isFree = isStudentFreeForBranch(stu, branch);
  (Array.isArray(sessions) ? sessions : []).forEach(s => {
    if (!s || s.branchId !== branch.id) return;
    const rec = s.records?.[stu.id];
    if (rec !== 'Present' && rec !== 'Late') return;
    const savedEntry = s.dailyPaymentStatus?.[stu.id];
    const amt = isFree
      ? 0
      : (savedEntry && savedEntry.amount !== undefined && savedEntry.amount !== null && savedEntry.amount !== ''
          ? Math.max(0, Number(savedEntry.amount) || 0)
          : getStudentDailyRateForBranch(stu, branch, s.dayFeeRate));
    const status = isFree ? 'Free' : (savedEntry?.status === 'Paid' ? 'Paid' : 'Due');
    entries.push({
      sessionId: s.id,
      date: s.date || '',
      topic: s.topic || '',
      status,
      amount: amt,
      paidAt: savedEntry?.paidAt || '',
      method: savedEntry?.method || ''
    });
  });
  entries.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const ym = monthYm || new Date().toISOString().slice(0, 7);
  const monthEntries = entries.filter(e => String(e.date || '').startsWith(ym));
  const sum = (arr, fn) => arr.reduce((acc, x) => acc + fn(x), 0);
  return {
    entries,
    monthEntries,
    monthDays: monthEntries.length,
    monthTotal: sum(monthEntries, e => e.amount),
    monthPaid: sum(monthEntries, e => (e.status === 'Paid' ? e.amount : 0)),
    monthDue: sum(monthEntries, e => (e.status === 'Due' ? e.amount : 0)),
    monthDueDays: monthEntries.filter(e => e.status === 'Due' && e.amount > 0).length,
    totalDays: entries.length,
    totalAmount: sum(entries, e => e.amount),
    totalPaid: sum(entries, e => (e.status === 'Paid' ? e.amount : 0)),
    totalDue: sum(entries, e => (e.status === 'Due' ? e.amount : 0)),
    dueDays: entries.filter(e => e.status === 'Due' && e.amount > 0).length
  };
}

export function renderBranchesCoachesView(container, tabOptions = {}) {
  if (tabOptions.subTab) activeSubTab = tabOptions.subTab;
  if (tabOptions.openAddCoach) {
    activeSubTab = 'coaches';
    editingCoachId = null;
    selectedCoachProfileId = null;
    showCoachForm = true;
  }
  if (tabOptions.coachId) {
    activeSubTab = 'coaches';
    if (tabOptions.editCoach) {
      editingCoachId = tabOptions.coachId;
      showCoachForm = true;
    } else {
      selectedCoachProfileId = tabOptions.coachId;
    }
  }
  if (tabOptions.branchId) selectedBranchId = tabOptions.branchId;
  if (tabOptions.date) selectedDate = tabOptions.date;
  if (tabOptions.classId !== undefined) selectedClassId = tabOptions.classId;
  if (tabOptions.date || tabOptions.classId) {
    activeBranchSection = 'attendance';
    attendanceStep = 'students';
  }

  const savedBrOrder = Array.isArray(store.settings?.branchOrder) ? store.settings.branchOrder.map(String) : [];
  const brOrderIdx = (b) => {
    if (Number.isFinite(Number(b?.sortOrder))) return Number(b.sortOrder);
    const i = savedBrOrder.indexOf(String(b?.id || ''));
    return i >= 0 ? i : 9999;
  };
  const branches = (Array.isArray(store.branches) ? [...store.branches] : [])
    .filter(Boolean)
    .sort((a, b) => brOrderIdx(a) - brOrderIdx(b));
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];
  const students = Array.isArray(store.customers) ? store.customers : [];
  const sessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
  const coachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const classSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];

  const isBranchAdminUser = Boolean(store.isBranchAdmin?.());
  const canMarkCoachAttendance = Boolean(store.canMarkCoachAttendance?.());
  const realUserRole = String(store.currentUser?.role || '').toLowerCase().trim();
  const isSuperAdminUser = Boolean(
    !store.isViewer?.() &&
    !store.isStudent?.() &&
    !store.isCoach?.() &&
    !isBranchAdminUser &&
    store.currentUser &&
    (store.isSuperAdmin?.(store.currentUser.email) || ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(realUserRole))
  );
  if (!selectedBranchId || !branches.some(b => b.id === selectedBranchId)) {
    selectedBranchId = branches[0]?.id || null;
  }
  if (isBranchAdminUser && activeSubTab === 'coaches') {
    activeSubTab = 'attendance';
  }
  if (isBranchAdminUser && branches.length <= 1 && activeSubTab === 'branches') {
    activeSubTab = 'attendance';
  }
  if (isBranchAdminUser && ['payroll', 'prosuite', 'settings'].includes(activeBranchSection)) {
    activeBranchSection = 'attendance';
  }
  if (activeSubTab === 'attendance' && branches.length > 0 && selectedBranchId && !branches.some(b => b.id === selectedBranchId)) {
    selectedBranchId = branches[0]?.id || null;
  }
  if (branches.length > 0 || coaches.length > 0) {
    persistBcViewState();
  }

  const activeBranch = branches.find(b => b.id === selectedBranchId) || branches[0] || null;
  const allBranchStudents = activeBranch
    ? students.filter(s => studentBelongsToBranch(s, activeBranch))
    : students;

  const branchSchedules = (Array.isArray(store.classSchedules) ? store.classSchedules : [])
    .filter(c => (!activeBranch || c.branchId === activeBranch.id));
  const daySchedulesForBranch = branchSchedules.filter(c => c.date === selectedDate);
  const activeSchedule = selectedClassId !== 'ALL'
    ? branchSchedules.find(c => c.id === selectedClassId) || null
    : null;
  const isActiveSpecialClass = Boolean(activeSchedule && (activeSchedule.isSpecialClass || activeSchedule.classType === 'special'));
  const branchStudents = activeSchedule && Array.isArray(activeSchedule.studentIds)
    ? (isActiveSpecialClass
        ? (() => {
            const selSet = new Set(activeSchedule.studentIds.map(String));
            return students.filter(s => s && selSet.has(String(s.id)));
          })()
        : (activeSchedule.studentIds.length > 0
            ? (() => {
                const seen = new Set(allBranchStudents.map(s => s.id));
                const extra = students.filter(s => !seen.has(s.id) && activeSchedule.studentIds.includes(s.id));
                return [...allBranchStudents, ...extra];
              })()
            : allBranchStudents))
    : allBranchStudents;

  const existingSession = activeBranch
    ? (activeSchedule
        ? (sessions.find(s => s.scheduleId === activeSchedule.id) ||
            (!isActiveSpecialClass ? sessions.find(s => s.branchId === activeBranch.id && s.date === selectedDate && !s.isSpecialClass) : null))
        : sessions.find(s => s.branchId === activeBranch.id && s.date === selectedDate && !s.isSpecialClass))
    : null;

  // Build working attendance map for the selected date & branch ('' = unmarked)
  const attMap = {};
  branchStudents.forEach(s => {
    attMap[s.id] = existingSession?.records?.[s.id] || '';
  });

  const presentCount = Object.values(attMap).filter(v => v === 'Present' || v === 'Late').length;
  const absentCount = Object.values(attMap).filter(v => v === 'Absent').length;
  const isDailyPaymentBranch = activeBranch?.paymentMode === 'daily';
  const activeSessionDayRate = existingSession?.dayFeeRate !== undefined
    ? Math.max(0, Number(existingSession.dayFeeRate) || 0)
    : Math.max(0, Number(activeBranch?.defaultDayFeeLkr) || 0);
  const studentDailyPayMap = new Map(
    isDailyPaymentBranch
      ? branchStudents.map(s => [s.id, getStudentDailyPaymentSummary(s, activeBranch, sessions, exportMonthYm)])
      : []
  );
  const todayDayStats = isDailyPaymentBranch
    ? branchStudents.reduce((acc, stu) => {
        const st = attMap[stu.id] || '';
        if (st === 'Present' || st === 'Late') {
          acc.present += 1;
          const isFree = isStudentFreeForBranch(stu, activeBranch);
          const savedEntry = existingSession?.dailyPaymentStatus?.[stu.id];
          const amt = isFree ? 0 : (savedEntry && savedEntry.amount !== undefined && savedEntry.amount !== null && savedEntry.amount !== '' ? Math.max(0, Number(savedEntry.amount) || 0) : getStudentDailyRateForBranch(stu, activeBranch, activeSessionDayRate));
          const pStatus = isFree ? 'Free' : (savedEntry?.status === 'Paid' ? 'Paid' : 'Due');
          acc.expected += amt;
          if (pStatus === 'Paid') acc.collected += amt;
          else if (pStatus === 'Due' && amt > 0) { acc.due += amt; acc.dueCount += 1; }
        }
        return acc;
      }, { present: 0, expected: 0, collected: 0, due: 0, dueCount: 0 })
    : null;
  const monthDayStats = isDailyPaymentBranch
    ? branchStudents.reduce((acc, stu) => {
        const dSum = studentDailyPayMap.get(stu.id);
        if (dSum) {
          acc.days += dSum.monthDays;
          acc.total += dSum.monthTotal;
          acc.paid += dSum.monthPaid;
          acc.due += dSum.monthDue;
          acc.dueDays += dSum.monthDueDays;
        }
        return acc;
      }, { days: 0, total: 0, paid: 0, due: 0, dueDays: 0 })
    : null;
  const studentAttMetricsMap = new Map(
    branchStudents.map(s => [s.id, getStudentMonthlyAttendanceData(s, sessions, classSchedules, new Date(), branches, activeBranch?.id ? { branchId: activeBranch.id } : {})])
  );
  const avgAttPct = branchStudents.length
    ? Math.round(branchStudents.reduce((a, s) => a + (studentAttMetricsMap.get(s.id)?.pct ?? 0), 0) / branchStudents.length)
    : 0;

  // Split branch students into Left Side & Right Side for the Long Rectangular Face-to-Face Chess Table
  const leftSide = [];
  const rightSide = [];
  branchStudents.forEach((stu, idx) => {
    if (idx % 2 === 0) leftSide.push(stu);
    else rightSide.push(stu);
  });
  const pairCount = Math.max(leftSide.length, rightSide.length, activeBranch?.tablePairs || 4);

  const branchSessionsHistory = activeBranch
    ? sessions.filter(s => s.branchId === activeBranch.id).sort((a, b) => String(b.date).localeCompare(String(a.date)))
    : [];

  container.innerHTML = `
    <div class="ds-page" style="display:flex;flex-direction:column;gap:10px;">
      <style>
        .bc-top-tabs .bc-lbl-short { display: none; }
        @media (max-width: 768px) {
          .bc-top-tabs {
            display: flex !important;
            flex-wrap: nowrap !important;
            width: 100% !important;
            max-width: 100% !important;
            overflow-x: auto !important;
            gap: 4px !important;
          }
          .bc-top-tabs .ds-tab {
            flex: 1 1 auto !important;
            padding: 6px 6px !important;
            font-size: 10.5px !important;
            gap: 4px !important;
            justify-content: center !important;
            min-width: 0 !important;
          }
          .bc-top-tabs .bc-lbl-short { display: inline !important; }
          .bc-top-tabs .bc-lbl-full { display: none !important; }
          .bc-top-tabs .ds-tab svg {
            width: 12px !important;
            height: 12px !important;
            flex-shrink: 0 !important;
          }
        }
        ${COACH_SECTION_STYLES}
      </style>
      ${activeSubTab !== 'attendance' ? renderPageHeader({
        title: 'Branches, Coaches & Chess Tables',
        description: 'Manage academy branches, FIDE coaches, and mark face-to-face double-sided table attendance.',
        breadcrumbs: ['Main', 'Branches, Coaches & Tables'],
        actionsHtml: `
          <div class="ds-tabs bc-top-tabs">
            <button type="button" class="ds-tab ${activeSubTab === 'attendance' ? 'is-active' : ''}" id="bc-tab-attendance">${Icon('chess-board', { size: 14 })}<span class="bc-lbl-full">Table &amp; Attendance</span><span class="bc-lbl-short">Attendance</span></button>
            ${(!isBranchAdminUser || branches.length > 1) ? `<button type="button" class="ds-tab ${activeSubTab === 'branches' ? 'is-active' : ''}" id="bc-tab-branches">${Icon('building', { size: 14 })}<span>Branches (${branches.length})</span></button>` : ''}
            ${!isBranchAdminUser ? `<button type="button" class="ds-tab ${activeSubTab === 'coaches' ? 'is-active' : ''}" id="bc-tab-coaches">${Icon('users', { size: 14 })}<span class="bc-lbl-full">Coaches &amp; Leadership (${coaches.length})</span><span class="bc-lbl-short">Coaches (${coaches.length})</span></button>` : ''}
          </div>
        `
      }) : ''}

      ${activeSubTab === 'attendance' ? `
        <style>
          .pk-branch-sections {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .pk-branch-kpi-compact .ds-stat-card {
            padding: 10px 12px !important;
            min-height: 0 !important;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .pk-branch-kpi-compact .ds-stat-val {
            font-size: 17px !important;
            font-weight: 800 !important;
            margin-top: 2px !important;
          }
          @media (max-width: 768px) {
            .pk-branch-kpi-compact .ds-stat-card > div:nth-child(2) {
              flex-direction: row !important;
              flex-wrap: wrap !important;
              align-items: baseline !important;
              gap: 6px !important;
            }
            .pk-branch-kpi-compact .ds-stat-val {
              font-size: 14px !important;
            }
          }
          .pk-att-table {
            width: 100% !important;
          }
          .pk-att-table th,
          .pk-att-table td {
            padding: 8px 10px !important;
            vertical-align: middle !important;
          }
          .pk-att-table .att-lbl-full {
            display: inline !important;
          }
          .pk-branch-subtabs {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 4px;
            border-radius: 14px;
            background: var(--ds-surface-2);
            border: 1px solid var(--ds-border);
            width: 100%;
            box-sizing: border-box;
          }
          .pk-branch-subtab-btn {
            flex: 1 1 0;
            min-width: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 8px 8px;
            border-radius: 10px;
            border: 1px solid transparent;
            background: transparent;
            color: var(--ds-text-muted);
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
          }
          .pk-branch-subtab-btn.is-active {
            background: var(--ds-surface);
            color: var(--ds-text);
            border-color: var(--ds-border);
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"] {
            background: rgba(22, 163, 74, 0.12);
            color: #15803d;
            border-color: rgba(22, 163, 74, 0.28);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"] svg {
            color: #15803d;
            stroke: #15803d;
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"].is-active {
            background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
            color: #ffffff;
            border-color: #15803d;
            box-shadow: 0 4px 14px rgba(22, 163, 74, 0.32);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"].is-active svg {
            color: #ffffff;
            stroke: #ffffff;
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"] {
            background: rgba(234, 179, 8, 0.16);
            color: #a16207;
            border-color: rgba(234, 179, 8, 0.36);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"] svg {
            color: #a16207;
            stroke: #a16207;
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"].is-active {
            background: linear-gradient(135deg, #facc15 0%, #eab308 100%);
            color: #111113;
            border-color: #ca8a04;
            box-shadow: 0 4px 14px rgba(234, 179, 8, 0.32);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"].is-active svg {
            color: #111113;
            stroke: #111113;
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"] {
            background: rgba(124, 58, 237, 0.12);
            color: #6d28d9;
            border-color: rgba(124, 58, 237, 0.28);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"] svg {
            color: #6d28d9;
            stroke: #6d28d9;
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"].is-active {
            background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
            color: #ffffff;
            border-color: #6d28d9;
            box-shadow: 0 4px 14px rgba(124, 58, 237, 0.32);
          }
          .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"].is-active svg {
            color: #ffffff;
            stroke: #ffffff;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"]:not(.is-active),
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"]:not(.is-active) {
            background: rgba(74, 222, 148, 0.14);
            color: #4ade94;
            border-color: rgba(74, 222, 148, 0.32);
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"]:not(.is-active) svg,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"]:not(.is-active) svg {
            color: #4ade94;
            stroke: #4ade94;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"].is-active,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"].is-active {
            background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
            color: #ffffff;
            border-color: #22c55e;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"].is-active svg,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="attendance"].is-active svg {
            color: #ffffff;
            stroke: #ffffff;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"]:not(.is-active),
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"]:not(.is-active) {
            background: rgba(167, 139, 250, 0.15);
            color: #c4b5fd;
            border-color: rgba(167, 139, 250, 0.34);
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"]:not(.is-active) svg,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"]:not(.is-active) svg {
            color: #c4b5fd;
            stroke: #c4b5fd;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"].is-active,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"].is-active {
            background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
            color: #ffffff;
            border-color: #8b5cf6;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"].is-active svg,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="coaches"].is-active svg {
            color: #ffffff;
            stroke: #ffffff;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"]:not(.is-active),
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"]:not(.is-active) {
            background: rgba(250, 204, 21, 0.16);
            color: #fde047;
            border-color: rgba(250, 204, 21, 0.36);
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"]:not(.is-active) svg,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"]:not(.is-active) svg {
            color: #fde047;
            stroke: #fde047;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"].is-active,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"].is-active {
            background: linear-gradient(135deg, #facc15 0%, #eab308 100%);
            color: #111113;
            border-color: #fde047;
          }
          [data-theme="dark"] .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"].is-active svg,
          body.dark-theme .pk-branch-subtabs .pk-branch-subtab-btn[data-section="classes"].is-active svg {
            color: #111113;
            stroke: #111113;
          }
          @media (max-width: 768px) {
            .pk-branch-subtabs {
              padding: 3px !important;
              gap: 3px !important;
            }
            .pk-branch-subtab-btn {
              padding: 6px 3px !important;
              font-size: 10.5px !important;
              gap: 3px !important;
            }
            .pk-branch-subtab-btn svg {
              width: 12px !important;
              height: 12px !important;
            }
          }
          .pk-att-table .att-lbl-short {
            display: none !important;
          }
          .pk-att-table .att-stu-meta-short {
            display: none !important;
          }
          @media (max-width: 768px) {
            .pk-att-table-wrap {
              overflow-x: hidden !important;
              width: 100% !important;
            }
            .pk-att-table {
              table-layout: fixed !important;
              width: 100% !important;
              min-width: 0 !important;
              font-size: 10.5px !important;
            }
            .pk-att-table th,
            .pk-att-table td {
              padding: 6px 4px !important;
            }
            .pk-att-table th:nth-child(1),
            .pk-att-table td:nth-child(1) { width: 39% !important; }
            .pk-att-table th:nth-child(2),
            .pk-att-table td:nth-child(2) { width: 18% !important; text-align: center !important; }
            .pk-att-table th:nth-child(3),
            .pk-att-table td:nth-child(3) { width: 24% !important; text-align: center !important; }
            .pk-att-table th:nth-child(4),
            .pk-att-table td:nth-child(4) { width: 19% !important; text-align: right !important; }
            .pk-att-table th {
              font-size: 9px !important;
              letter-spacing: 0.02em !important;
              white-space: nowrap !important;
              overflow: hidden !important;
              text-overflow: ellipsis !important;
            }
            .pk-att-table .att-lbl-full,
            .pk-att-table .att-tick-btn,
            .pk-att-table .att-stu-avatar,
            .pk-att-table .att-stu-lifecycle-pill,
            .pk-att-table .att-stu-meta-full,
            .pk-att-table .att-stu-meta-short,
            .pk-att-table .att-stu-enrolled,
            .pk-att-table .att-fee-extra,
            .pk-att-table .att-lifecycle-btn {
              display: none !important;
            }
            .pk-att-table .att-lbl-short {
              display: inline !important;
            }
            .pk-att-table .att-stu-row-inner {
              gap: 4px !important;
            }
            .pk-att-table .att-stu-num {
              font-size: 10px !important;
              min-width: 12px !important;
            }
            .pk-att-table .att-open-profile-name {
              font-size: 11px !important;
              line-height: 1.25 !important;
              display: -webkit-box !important;
              -webkit-line-clamp: 2 !important;
              -webkit-box-orient: vertical !important;
              white-space: normal !important;
              overflow: hidden !important;
            }
            .pk-att-table .att-fee-cell-inner {
              align-items: center !important;
              justify-content: center !important;
            }
            .pk-att-table .att-status-btn {
              padding: 2px 5px !important;
              min-width: 22px !important;
              height: 22px !important;
              font-size: 10px !important;
              line-height: 1 !important;
            }
            .pk-att-table .att-fee-toggle-btn {
              padding: 2px 6px !important;
              font-size: 9.5px !important;
              line-height: 1.2 !important;
            }
            .pk-att-table .att-fee-print-btn {
              padding: 2px 4px !important;
              height: 21px !important;
              min-height: 21px !important;
            }
            .pk-att-table .att-act-wrap {
              gap: 3px !important;
              justify-content: flex-end !important;
            }
            .pk-att-table .att-act-wrap .ds-btn {
              padding: 3px 5px !important;
              min-height: 24px !important;
              height: 24px !important;
            }
            .pk-branch-subtabs {
              display: flex !important;
              flex-wrap: nowrap !important;
              overflow-x: auto !important;
              padding: 3px !important;
              gap: 3px !important;
              scrollbar-width: none;
            }
            .pk-branch-subtab-btn {
              flex: 1 0 auto !important;
              padding: 6px 8px !important;
              font-size: 10.5px !important;
              gap: 3px !important;
            }
            .pk-branch-subtab-btn svg {
              width: 12px !important;
              height: 12px !important;
            }
          }
          /* Chess Cover Hero Banner (Light & Dark Mode Fade) — Starts from very top */
          .ncu-br-cover {
            position: relative;
            margin: -12px 0 4px;
            border-radius: 0 0 22px 22px;
            overflow: hidden;
            min-height: 205px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 16px 20px 16px;
            background-image: url('/assets/ncu_branch_chess_cover.jpg?v=snow2');
            background-size: cover;
            background-position: center 42%;
            border-bottom: 1px solid var(--ds-border);
            box-shadow: 0 12px 32px rgba(2, 6, 23, 0.12);
          }
          .ncu-br-cover::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.08) 0%,
              rgba(248, 250, 252, 0.36) 52%,
              rgba(248, 250, 252, 0.92) 90%,
              var(--ds-bg, #f8fafc) 100%
            );
            pointer-events: none;
          }
          html[data-theme="dark"] .ncu-br-cover::before,
          body.dark-theme .ncu-br-cover::before {
            background: linear-gradient(
              180deg,
              rgba(2, 6, 23, 0.32) 0%,
              rgba(7, 11, 20, 0.66) 54%,
              rgba(7, 11, 20, 0.95) 90%,
              var(--ds-bg, #070b14) 100%
            );
          }
          .ncu-br-cover-content {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .ncu-br-cover-top {
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 10px;
          }
          .ncu-br-cover-title {
            margin: 2px 0 0;
            font-size: 20px;
            font-weight: 900;
            line-height: 1.15;
            color: var(--ds-text);
            text-shadow: 0 1px 10px rgba(255, 255, 255, 0.45);
          }
          html[data-theme="dark"] .ncu-br-cover-title,
          body.dark-theme .ncu-br-cover-title {
            color: #ffffff;
            text-shadow: 0 2px 14px rgba(0, 0, 0, 0.65);
          }
          .ncu-br-cover-controls {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px;
          }
          .ncu-br-mini-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
            gap: 10px;
            width: 100%;
          }
          .ncu-br-mini-grid .ds-stat-card {
            padding: 12px 14px !important;
            border-radius: 14px !important;
            min-width: 0;
            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
          }
          @media (max-width: 900px) {
            .ncu-br-mini-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          }
          @media (max-width: 640px) {
            .ncu-br-cover { margin: -10px 0 4px; min-height: 185px; padding: 12px 12px 12px; border-radius: 0 0 20px 20px; }
            .ncu-br-cover-title { font-size: 16.5px; }
          }
        </style>

        <div class="pk-branch-sections" style="width:100%;max-width:100%;min-width:0;overflow-x:hidden;">
        <!-- Chess Cover Hero Banner + Clean Branch Switcher -->
        <section class="ncu-br-cover" aria-label="Branch cover header">
          ${(!isBranchAdminUser || branches.length > 1) ? `
            <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <button type="button" id="bc-tab-branches" style="display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;background:rgba(15,23,42,0.68);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,0.22);color:#ffffff;font-size:11.5px;font-weight:700;cursor:pointer;">
                  ${Icon('chevron-left', { size: 13 })}<span>Branches (${branches.length})</span>
                </button>
                ${!isBranchAdminUser ? `
                  <button type="button" id="bc-tab-coaches" style="display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;background:rgba(15,23,42,0.58);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,0.2);color:#f1f5f9;font-size:11.5px;font-weight:700;cursor:pointer;">
                    ${Icon('users', { size: 13 })}<span>Coaches (${coaches.length})</span>
                  </button>
                ` : ''}
              </div>
            </div>
          ` : ''}
          <div class="ncu-br-cover-content">
            <div class="ncu-br-cover-top">
              <div style="min-width:0;">
                <div style="display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);color:#f8fafc;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">
                  <span>♟ Nintavur Chess Union</span>
                  ${activeBranch?.city ? `<span>· ${escapeHtml(activeBranch.city)}</span>` : ''}
                </div>
                <h2 class="ncu-br-cover-title">${escapeHtml(activeBranch?.name || 'Academy Branch')}</h2>
                <div class="ds-caption" style="margin-top:2px;font-weight:600;">
                  ${escapeHtml(activeBranch?.schedule || 'Scheduled Chess Classes')} · ${allBranchStudents.length} ${allBranchStudents.length === 1 ? 'Student' : 'Students'} · ${getCoachesForBranch(coaches, activeBranch).length} ${getCoachesForBranch(coaches, activeBranch).length === 1 ? 'Coach' : 'Coaches'}
                </div>
              </div>
              <div class="ncu-br-cover-controls">
                ${branches.length > 1 ? `
                  <select id="att-branch-select" class="input" style="min-width:165px;max-width:230px;height:32px;padding:0 10px;border-radius:8px;font-weight:700;font-size:12px;background:var(--ds-surface);color:var(--ds-text);">
                    ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${b.id === activeBranch?.id ? 'selected' : ''}>${escapeHtml(b.name)} (${students.filter(s => studentBelongsToBranch(s, b)).length})</option>`).join('')}
                  </select>
                ` : ''}
                <button type="button" id="att-date-picker-btn" class="input" style="display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 10px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap;width:auto;color:var(--ds-text);background:var(--ds-surface);" title="Open branch class calendar">
                  ${Icon('calendar', { size: 13 })}
                  <span class="ds-num">${escapeHtml(selectedDate)}</span>
                  ${daySchedulesForBranch.length > 0 ? `<span class="ds-num" style="font-size:10px;font-weight:800;padding:1px 6px;border-radius:999px;background:rgba(37,99,235,0.14);color:#2563eb;">${daySchedulesForBranch.length} cls</span>` : ''}
                </button>
                <select id="att-class-select" class="input" style="min-width:120px;max-width:185px;height:32px;padding:0 8px;border-radius:8px;font-weight:700;font-size:12px;background:var(--ds-surface);color:var(--ds-text);">
                  <option value="ALL" ${selectedClassId === 'ALL' ? 'selected' : ''}>All Groups (${allBranchStudents.length})</option>
                  ${branchSchedules.map(c => `<option value="${escapeHtml(c.id)}" ${selectedClassId === c.id ? 'selected' : ''}>${escapeHtml(c.groupName)} (${escapeHtml(c.startTime || '')})</option>`).join('')}
                </select>
                <button type="button" id="att-add-stu-top-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:32px;white-space:nowrap;background:linear-gradient(135deg,#0284c7,#2563eb);border:none;">
                  ${Icon('user-plus', { size: 13 })}<span>+ Add Student</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- 4 Compact Monochrome Chess-Pattern KPI Cards -->
        ${(() => {
          const enrolledCount = branchStudents.length;
          const cap = activeBranch?.capacity || 40;
          const capPct = Math.min(100, Math.round((enrolledCount / Math.max(1, cap)) * 100));
          const leftCount = branchStudents.filter(s => s.status === 'Left').length;
          const currentMonth = new Date().toISOString().slice(0, 7);
          const studentRealFeeMap = new Map(branchStudents.map(s => [s.id, getStudentFeeMonthEntries(s)]));
          const getCurMoStatus = (s) => {
            const sum = studentRealFeeMap.get(s.id);
            const curCell = sum?.entries?.find(e => e.ym === currentMonth);
            return curCell ? curCell.status : (s.feeStatus || 'Due');
          };
          const freeCount = branchStudents.filter(s => getCurMoStatus(s) === 'Free').length;
          const frozenStuCount = branchStudents.filter(s => getCurMoStatus(s) === 'Frozen').length;
          const totalUnpaidMonths = branchStudents.reduce((acc, s) => acc + (studentRealFeeMap.get(s.id)?.dueCount || 0), 0);
          const dueStudents = branchStudents.filter(s => getCurMoStatus(s) === 'Due');
          const paidStuCount = Math.max(0, enrolledCount - dueStudents.length - frozenStuCount);
          const branchCoaches = getCoachesForBranch(coaches, activeBranch);
          const coachPays = Array.isArray(store.coachPayments) ? store.coachPayments : [];
          const coachesPaidCount = branchCoaches.filter(c => coachPays.some(p => p.coachId === c.id && p.month === currentMonth)).length;
          const totalStipend = coachPays
            .filter(p => p.month === currentMonth && branchCoaches.some(c => c.id === p.coachId))
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
          return `
            <div class="ncu-br-mini-grid pk-branch-kpi-compact" style="margin:0;">
              <div class="ds-stat-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div class="ds-stat-label">Branch Enrollment</div>
                  <span style="font-size:10.5px;font-weight:700;color:#059669;">${enrolledCount - leftCount} Active</span>
                </div>
                <div class="ds-stat-val ds-num">${enrolledCount} <span style="font-size:12px;font-weight:600;color:var(--ds-text-muted);">/ ${cap} seats</span></div>
                <div style="height:4px;border-radius:99px;background:var(--ds-border);overflow:hidden;margin-top:4px;">
                  <div style="width:${capPct}%;height:100%;background:var(--ds-accent);"></div>
                </div>
              </div>

              <div class="ds-stat-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div class="ds-stat-label">Today's Attendance</div>
                  <span style="font-size:10.5px;font-weight:700;color:#7c3aed;">Avg ${avgAttPct}%</span>
                </div>
                <div style="display:flex;align-items:baseline;gap:10px;margin-top:2px;">
                  <span class="ds-stat-val ds-num" style="color:#10b981;margin:0;" id="att-present-kpi">${presentCount} Present</span>
                  <span class="ds-num" style="font-size:12px;font-weight:700;color:#ef4444;" id="att-absent-kpi">${absentCount} Absent</span>
                </div>
                <div style="font-size:10.5px;color:var(--ds-text-muted);margin-top:2px;">${(() => {
                  const curMo = new Date().toISOString().slice(0, 7);
                  const moTargetHrs = Number(activeBranch?.monthlyHoursTargets?.[curMo]) || Number(activeBranch?.defaultMonthlyTargetHours) || 0;
                  return moTargetHrs > 0
                    ? `Date: ${escapeHtml(selectedDate)} · Target: <b>${moTargetHrs}h/mo</b>`
                    : `Date: ${escapeHtml(selectedDate)}`;
                })()}</div>
              </div>

              <div class="ds-stat-card">
                ${isDailyPaymentBranch ? `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <div class="ds-stat-label" style="white-space:nowrap;">Day Payments (Rs. ${activeSessionDayRate.toLocaleString()}/d)</div>
                    ${todayDayStats.dueCount > 0 ? `<span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(239,68,68,0.14);color:#dc2626;">${todayDayStats.dueCount} Due</span>` : `<span style="font-size:10.5px;font-weight:700;color:#10b981;">Today Settled</span>`}
                  </div>
                  <div class="ds-stat-val ds-num" style="color:${todayDayStats.due > 0 ? '#f59e0b' : '#10b981'};">
                    Rs. ${todayDayStats.collected.toLocaleString()} <span style="font-size:11.5px;font-weight:600;color:var(--ds-text-muted);">/ ${todayDayStats.expected.toLocaleString()}</span>
                  </div>
                  <div class="ds-num" style="font-size:10.5px;color:${monthDayStats.due > 0 ? '#dc2626' : '#059669'};font-weight:600;margin-top:2px;">
                    ${escapeHtml(formatYmLabel(exportMonthYm))}: Rs. ${monthDayStats.paid.toLocaleString()} paid · Rs. ${monthDayStats.due.toLocaleString()} due (${monthDayStats.days}d)
                  </div>
                ` : `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <div class="ds-stat-label" style="white-space:nowrap;">Monthly Fees</div>
                    ${dueStudents.length > 0 ? `
                      <button type="button" id="att-remind-fee-due-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:22px;padding:0 7px;font-size:10px;border-color:var(--ds-warning-border);color:var(--ds-warning);font-weight:700;white-space:nowrap;">
                        ${Icon('bell', { size: 11 })}<span>Remind (${dueStudents.length})</span>
                      </button>
                    ` : `<span style="font-size:10.5px;font-weight:700;color:#10b981;">All Settled</span>`}
                  </div>
                  <div class="ds-stat-val ds-num" style="color:${dueStudents.length > 0 ? '#f59e0b' : '#10b981'};">
                    ${paidStuCount} Paid <span style="font-size:12px;font-weight:600;color:var(--ds-text-muted);">· ${dueStudents.length} Due</span>
                  </div>
                  <div style="font-size:10.5px;color:${totalUnpaidMonths > 0 ? '#ef4444' : '#10b981'};font-weight:600;margin-top:2px;">
                    ${totalUnpaidMonths} unpaid ${totalUnpaidMonths === 1 ? 'month' : 'months'} · ${freeCount} free${frozenStuCount > 0 ? ` · ${frozenStuCount} frozen` : ''}
                  </div>
                `}
              </div>

              ${!isBranchAdminUser ? `
                <div class="ds-stat-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <div class="ds-stat-label">Coach Payroll</div>
                    <span style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">${branchCoaches.length} coaches</span>
                  </div>
                  <div class="ds-stat-val ds-num">${coachesPaidCount} / ${branchCoaches.length} <span style="font-size:12px;font-weight:600;color:var(--ds-text-muted);">Paid</span></div>
                  <div style="font-size:10.5px;color:var(--ds-text-muted);margin-top:2px;">Stipends: <b style="color:var(--ds-text);">Rs. ${totalStipend.toLocaleString()}</b></div>
                </div>
              ` : ''}
            </div>
          `;
        })()}

        <!-- Selectable Category Tabs (renders only the active section below) -->
        <div class="pk-branch-subtabs" role="tablist" aria-label="Branch detail categories">
          <button type="button" role="tab" aria-selected="${activeBranchSection === 'attendance'}" class="pk-branch-subtab-btn ${activeBranchSection === 'attendance' ? 'is-active' : ''}" data-section="attendance">
            ${Icon('users', { size: 13 })}<span>Students (${branchStudents.length})</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeBranchSection === 'classes'}" class="pk-branch-subtab-btn ${activeBranchSection === 'classes' ? 'is-active' : ''}" data-section="classes">
            ${Icon('calendar', { size: 13 })}<span>Classes (${branchSchedules.length})</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeBranchSection === 'coaches'}" class="pk-branch-subtab-btn ${activeBranchSection === 'coaches' ? 'is-active' : ''}" data-section="coaches">
            ${Icon('award', { size: 13 })}<span>Coaches (${getCoachesForBranch(coaches, activeBranch).length})</span>
          </button>
          ${!isBranchAdminUser ? `
            <button type="button" role="tab" aria-selected="${activeBranchSection === 'payroll'}" class="pk-branch-subtab-btn ${activeBranchSection === 'payroll' ? 'is-active' : ''}" data-section="payroll">
              ${Icon('wallet', { size: 13 })}<span>Payroll</span>
            </button>
          ` : ''}
          <button type="button" role="tab" aria-selected="${activeBranchSection === 'history'}" class="pk-branch-subtab-btn ${activeBranchSection === 'history' ? 'is-active' : ''}" data-section="history">
            ${Icon('calendar-check', { size: 13 })}<span>History</span>
          </button>
          ${!isBranchAdminUser ? `
            <button type="button" role="tab" aria-selected="${activeBranchSection === 'prosuite'}" class="pk-branch-subtab-btn ${activeBranchSection === 'prosuite' ? 'is-active' : ''}" data-section="prosuite">
              ${Icon('sparkles', { size: 13 })}<span>Pro Suite</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeBranchSection === 'settings'}" class="pk-branch-subtab-btn ${activeBranchSection === 'settings' ? 'is-active' : ''}" data-section="settings">
              ${Icon('settings', { size: 13 })}<span>Branch Settings</span>
            </button>
          ` : ''}
        </div>

        ${activeBranchSection === 'classes' ? `
        <!-- CLASSES TAB: SCHEDULED CLASSES TABLE (FROM ACADEMY CALENDAR) -->
        <div class="ds-card" style="padding:14px 16px;margin:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div>
              <h3 class="ds-section-title" style="margin:0;">Scheduled Classes — ${escapeHtml(activeBranch?.name || 'Academy Branch')}</h3>
              <div class="ds-caption">Classes created in the Academy Calendar. Click any class row or Take Attendance to mark students Present / Absent.</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" id="att-create-class-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="background:linear-gradient(135deg,#eab308,#ca8a04);color:#111113;border:none;font-weight:800;">
                ${Icon('plus', { size: 13 })}<span>Create Class</span>
              </button>
              <button type="button" id="att-open-cal-from-classes" class="ds-btn ds-btn-secondary ds-btn-sm">
                ${Icon('calendar', { size: 13 })}<span>Schedule / Calendar</span>
              </button>
              <button type="button" id="att-open-general-students" class="ds-btn ds-btn-secondary ds-btn-sm">
                ${Icon('users', { size: 13 })}<span>Open All Students (${escapeHtml(selectedDate)})</span>
              </button>
            </div>
          </div>

          <!-- Monthly Student Table Export Bar (Every Branch) -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;margin-bottom:12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
            <div style="font-size:12px;font-weight:700;color:var(--ds-text);">Export Monthly Student Attendance Table — ${escapeHtml(activeBranch?.name || 'Branch')}</div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <input type="month" id="br-stu-export-month" class="ds-input ds-num" value="${escapeHtml(exportMonthYm)}" style="height:32px;width:142px;font-size:12px;" aria-label="Select month for student attendance export" />
              <button type="button" id="br-export-stu-pdf-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;font-size:11.5px;font-weight:700;">
                ${Icon('file-text', { size: 13 })}<span>Export PDF</span>
              </button>
              <button type="button" id="br-export-stu-xls-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;font-size:11.5px;font-weight:700;border-color:rgba(16,185,129,0.45);color:#059669;">
                ${Icon('download', { size: 13 })}<span>Export Excel</span>
              </button>
            </div>
          </div>

          ${branchSchedules.length === 0 ? `
            <div style="padding:24px;text-align:center;color:var(--ds-text-muted);border:1px dashed var(--ds-border);border-radius:12px;">
              No calendar classes scheduled for <b>${escapeHtml(activeBranch?.name || 'this branch')}</b> yet. Click <b>Create Class</b> or <b>Schedule / Calendar</b> to schedule a class.
            </div>
          ` : `
            <div class="ds-table-wrap" style="overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%;">
              <table class="ds-table" style="font-size:12.5px;width:100%;min-width:680px;">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Class / Group</th>
                    <th>Time</th>
                    <th>Coach</th>
                    <th>Students</th>
                    <th>Attendance</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${[...branchSchedules].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(cls => {
                    const isSpecialCls = Boolean(cls.isSpecialClass || cls.classType === 'special');
                    const clsSess = sessions.find(s => s.scheduleId === cls.id)
                      || (!isSpecialCls ? sessions.find(s => s.branchId === activeBranch?.id && s.date === cls.date && !s.isSpecialClass) : null);
                    const clsStuCount = isSpecialCls
                      ? (Array.isArray(cls.studentIds) ? cls.studentIds.length : 0)
                      : Math.max(allBranchStudents.length, Array.isArray(cls.studentIds) ? cls.studentIds.length : 0);
                    const clsPresent = clsSess ? Object.values(clsSess.records || {}).filter(v => v === 'Present' || v === 'Late').length : 0;
                    const clsTotal = clsSess ? Object.keys(clsSess.records || {}).length : clsStuCount;
                    const dayLabel = cls.date ? new Date(cls.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                    return `
                      <tr class="pk-class-schedule-row" data-class-id="${escapeHtml(cls.id)}" data-class-date="${escapeHtml(cls.date || selectedDate)}" style="cursor:pointer;">
                        <td class="ds-num" style="font-weight:700;white-space:nowrap;">${escapeHtml(dayLabel)}</td>
                        <td>
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <span style="font-weight:700;color:var(--ds-text);">${escapeHtml(cls.groupName || 'Chess Class')}</span>
                            ${isSpecialCls ? `<span style="font-size:10px;font-weight:800;padding:1px 7px;border-radius:999px;background:rgba(139,92,246,0.14);color:#7c3aed;border:1px solid rgba(139,92,246,0.35);">Special Class</span>` : ''}
                          </div>
                          ${cls.level ? `<div style="font-size:11px;color:var(--ds-text-muted);">${escapeHtml(cls.level)}</div>` : ''}
                        </td>
                        <td class="ds-num" style="white-space:nowrap;">${escapeHtml(cls.startTime || '—')}${cls.endTime ? ` – ${escapeHtml(cls.endTime)}` : ''}</td>
                        <td>${escapeHtml(cls.coachName || activeBranch?.headCoachName || 'Assigned Coach')}</td>
                        <td class="ds-num">${clsStuCount} ${isSpecialCls ? 'selected' : 'students'}</td>
                        <td>
                          ${clsSess
                            ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(16,185,129,0.14);color:#059669;">Saved · ${clsPresent}/${clsTotal} Present</span>`
                            : `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(245,158,11,0.14);color:#d97706;">Pending</span>`}
                        </td>
                        <td style="text-align:right;white-space:nowrap;">
                          <div style="display:inline-flex;align-items:center;gap:6px;justify-content:flex-end;" onclick="event.stopPropagation()">
                            <button type="button" class="ds-btn ds-btn-primary ds-btn-sm pk-open-class-att-btn" data-class-id="${escapeHtml(cls.id)}" data-class-date="${escapeHtml(cls.date || selectedDate)}">
                              Take Attendance →
                            </button>
                            <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-edit-class-btn" data-class-id="${escapeHtml(cls.id)}" title="Edit class date, time, name or coach" aria-label="Edit class" style="height:32px;padding:0 10px;">
                              ${Icon('edit', { size: 13 })}<span>Edit</span>
                            </button>
                            ${isSuperAdminUser ? `
                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm pk-del-class-btn" data-class-id="${escapeHtml(cls.id)}" title="Delete scheduled class (Super Admin Only)" aria-label="Delete scheduled class" style="height:32px;padding:0 9px;color:var(--danger,#c02b22);border-color:rgba(192,43,34,0.35);">
                                ${Icon('trash', { size: 13 })}
                              </button>
                            ` : ''}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
        ` : ''}

        ${activeBranchSection === 'attendance' ? `
        <!-- STUDENTS TAB: DIRECT BRANCH STUDENTS ATTENDANCE & MONTHLY FEE TABLE -->
        <div class="ds-card" style="padding:14px 16px;margin:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <h3 class="ds-section-title" style="margin:0;">Students — ${escapeHtml(activeBranch?.name || 'Academy Branch')}${activeSchedule ? ` · ${escapeHtml(activeSchedule.groupName)}` : ''} (${escapeHtml(selectedDate)})</h3>
                <div class="ds-caption">${(() => {
                  const brCoaches = getCoachesForBranch(coaches, activeBranch);
                  const names = brCoaches.map(c => (c.fideTitle && c.fideTitle !== 'None / Executive Official' ? `${c.fideTitle.split(' ')[0]} ${c.name}` : c.name)).join(', ');
                  const label = activeSchedule?.coachName || names || activeBranch?.headCoachName || 'Assigned Coach';
                  return `${brCoaches.length > 1 && !activeSchedule?.coachName ? 'Coaches' : 'Coach'}: <b>${escapeHtml(label)}</b>`;
                })()} · ${branchStudents.length} ${branchStudents.length === 1 ? 'student' : 'students'} · Tick Present / Absent or send WhatsApp reminders.</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" id="att-add-stu-classes-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="background:linear-gradient(135deg,#059669,#10b981);border:none;">
                ${Icon('user-plus', { size: 13 })}<span>+ Add Student</span>
              </button>
              <button type="button" id="att-add-existing-stu-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:rgba(37,99,235,0.45);color:#2563eb;font-weight:700;">
                ${Icon('users', { size: 13 })}<span>Add Previous Students</span>
              </button>
              <button type="button" id="att-import-excel-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:rgba(16,185,129,0.45);color:#10b981;">
                ${Icon('upload', { size: 13 })}<span>Import Excel</span>
              </button>
              <button type="button" id="att-back-to-classes" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:rgba(234,179,8,0.5);color:#b45309;font-weight:700;">
                ${Icon('calendar', { size: 13 })}<span>Classes (${branchSchedules.length})</span>
              </button>
              ${isActiveSpecialClass ? `
                <button type="button" id="att-edit-special-students-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:rgba(139,92,246,0.45);color:#7c3aed;font-weight:700;">
                  ${Icon('users', { size: 13 })}<span>Edit Special Class Students (${branchStudents.length})</span>
                </button>
              ` : ''}
              <button type="button" id="att-remind-absent-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:var(--ds-warning);border-color:rgba(245,158,11,0.35);">
                ${Icon('message-circle', { size: 14 })}
                <span>Remind Absent (<span id="att-absent-count-badge">${absentCount}</span>)</span>
              </button>
              <button type="button" id="att-remind-all-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="background:linear-gradient(135deg,#16a34a,#15803d);border:none;">
                ${Icon('send', { size: 14 })}
                <span>WhatsApp All (${branchStudents.length})</span>
              </button>
            </div>
          </div>

          <!-- Session Topic, All Present & Save Bar (Inside Students Attendance) -->
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;padding:8px 10px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
            <input type="text" id="att-topic-input" class="ds-input" value="${escapeHtml(existingSession?.topic || activeSchedule?.groupName || 'Tactical Combinations, Endgames & Practice Games')}" placeholder="Today's lesson topic..." style="flex:1;min-width:160px;height:32px;font-size:12px;" />
            <button type="button" id="att-mark-all-present" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;white-space:nowrap;">All Present</button>
            <button type="button" id="att-save-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:32px;white-space:nowrap;padding:0 14px;">Save Session</button>
            <div style="display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex-wrap:wrap;">
              <input type="month" id="br-stu-export-month" class="ds-input ds-num" value="${escapeHtml(exportMonthYm)}" style="height:32px;width:136px;font-size:11.5px;" aria-label="Select month for student attendance export" />
              <button type="button" id="br-export-stu-pdf-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;font-size:11.5px;white-space:nowrap;" title="Export Monthly Student Table as PDF">
                ${Icon('file-text', { size: 12 })}<span>PDF</span>
              </button>
              <button type="button" id="br-export-stu-xls-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:32px;font-size:11.5px;white-space:nowrap;border-color:rgba(16,185,129,0.45);color:#059669;" title="Export Monthly Student Table as Excel">
                ${Icon('download', { size: 12 })}<span>Excel</span>
              </button>
            </div>
          </div>

          ${isDailyPaymentBranch ? `
            <!-- Day Payment Summary & Session Rate Bar -->
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;padding:10px 12px;border-radius:12px;background:linear-gradient(135deg, rgba(16,185,129,0.08), rgba(14,165,233,0.06));border:1px solid rgba(16,185,129,0.28);">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:#059669;color:#ffffff;font-size:10.5px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">
                  ${Icon('wallet', { size: 11 })}<span>Day Payment Mode</span>
                </span>
                <div style="display:inline-flex;align-items:center;gap:5px;">
                  <label for="att-day-fee-input" class="ds-caption" style="font-weight:700;color:var(--ds-text);">Day Fee (Rs.):</label>
                  <input type="number" id="att-day-fee-input" min="0" step="50" class="ds-input ds-num" value="${activeSessionDayRate}" style="width:92px;height:30px;font-size:12px;font-weight:700;padding:0 8px;" />
                  <button type="button" id="att-day-fee-apply-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:30px;padding:0 10px;font-size:11.5px;font-weight:700;">Apply</button>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:11.5px;">
                <span class="ds-num" style="color:var(--ds-text);"><strong>Today:</strong> ${todayDayStats.present}P · Expected <b>Rs. ${todayDayStats.expected.toLocaleString()}</b></span>
                <span class="ds-num" style="color:#059669;font-weight:700;">Collected: Rs. ${todayDayStats.collected.toLocaleString()}</span>
                <span class="ds-num" style="color:${todayDayStats.due > 0 ? '#dc2626' : '#059669'};font-weight:700;">Due: Rs. ${todayDayStats.due.toLocaleString()}</span>
                <span class="ds-num" style="padding:3px 9px;border-radius:999px;background:var(--ds-surface);border:1px solid var(--ds-border);font-weight:700;color:var(--ds-text);">${escapeHtml(formatYmLabel(exportMonthYm))}: Rs. ${monthDayStats.total.toLocaleString()} (${monthDayStats.days}d · Due Rs. ${monthDayStats.due.toLocaleString()})</span>
                ${todayDayStats.dueCount > 0 ? `
                  <button type="button" id="att-day-pay-all-present-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:30px;padding:0 11px;font-size:11.5px;background:#059669;border:none;">
                    ${Icon('check', { size: 12 })}<span>Mark Present Paid (${todayDayStats.dueCount})</span>
                  </button>
                ` : ''}
              </div>
            </div>
          ` : ''}

          ${branchStudents.length === 0 ? `
            <div style="padding:20px;text-align:center;color:var(--ds-text-muted);border:1px dashed var(--ds-border);border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div>No students assigned to this branch or class group yet.</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                <button type="button" id="att-add-stu-empty-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                  ${Icon('user-plus', { size: 13 })}<span>+ Add New Student</span>
                </button>
                <button type="button" id="att-add-existing-stu-empty-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:rgba(37,99,235,0.45);color:#2563eb;font-weight:700;">
                  ${Icon('users', { size: 13 })}<span>Add Previous Students</span>
                </button>
                <button type="button" id="att-assign-existing-coa-empty-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-color:rgba(124,58,237,0.45);color:#7c3aed;font-weight:700;">
                  ${Icon('award', { size: 13 })}<span>Assign Available Coaches</span>
                </button>
              </div>
            </div>
          ` : `
            <!-- Player Search & Fee/Money Sort Toolbar -->
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
              <div style="position:relative;flex:1.4;min-width:210px;">
                <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--ds-text-muted);pointer-events:none;display:inline-flex;">${Icon('search', { size: 14 })}</span>
                <input
                  type="text"
                  id="att-stu-search"
                  class="ds-input"
                  value="${escapeHtml(branchStudentSearch)}"
                  placeholder="Search players by name, letters, phone number, or ID..."
                  aria-label="Search players by name, letters, or contact number"
                  style="width:100%;height:34px;padding-left:32px;padding-right:30px;font-size:12.5px;"
                />
                <button type="button" id="att-stu-search-clear" title="Clear search" aria-label="Clear player search" style="display:${branchStudentSearch ? 'inline-flex' : 'none'};position:absolute;right:6px;top:50%;transform:translateY(-50%);border:none;background:transparent;color:var(--ds-text-muted);cursor:pointer;padding:4px;">${Icon('x', { size: 13 })}</button>
              </div>
              <select id="att-stu-fee-filter" class="ds-select" aria-label="Filter players by fee status" style="height:34px;width:auto;min-width:145px;font-size:12px;">
                <option value="ALL" ${branchFeeFilter === 'ALL' ? 'selected' : ''}>All (Paid / NCU CHILDS / Frozen / Due)</option>
                <option value="Free" ${branchFeeFilter === 'Free' ? 'selected' : ''}>NCU CHILDS Only</option>
                <option value="Paid" ${branchFeeFilter === 'Paid' ? 'selected' : ''}>Paid Only</option>
                <option value="Frozen" ${branchFeeFilter === 'Frozen' ? 'selected' : ''}>Frozen (Ice) Only</option>
                <option value="Due" ${branchFeeFilter === 'Due' ? 'selected' : ''}>Due / Unpaid Only</option>
              </select>
              <select id="att-stu-sort" class="ds-select" aria-label="Sort players by money or fee status" style="height:34px;width:auto;min-width:165px;font-size:12px;">
                <option value="DEFAULT" ${branchStudentSort === 'DEFAULT' ? 'selected' : ''}>Sort: Default Order</option>
                <option value="MONEY_DESC" ${branchStudentSort === 'MONEY_DESC' ? 'selected' : ''}>Money: High → Low</option>
                <option value="MONEY_ASC" ${branchStudentSort === 'MONEY_ASC' ? 'selected' : ''}>Money: Low → High</option>
                <option value="FREE_FIRST" ${branchStudentSort === 'FREE_FIRST' ? 'selected' : ''}>NCU CHILDS First</option>
                <option value="PAID_FIRST" ${branchStudentSort === 'PAID_FIRST' ? 'selected' : ''}>Paid Students First</option>
                <option value="DUE_FIRST" ${branchStudentSort === 'DUE_FIRST' ? 'selected' : ''}>Due Students First</option>
                <option value="NAME_ASC" ${branchStudentSort === 'NAME_ASC' ? 'selected' : ''}>Name (A → Z)</option>
              </select>
              <span id="att-stu-search-count" class="ds-caption ds-num" style="padding:5px 10px;border-radius:999px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-weight:700;white-space:nowrap;">${branchStudents.length} players</span>
            </div>
            <div class="ds-table-wrap pk-att-table-wrap" style="overflow-x:auto;">
              <table class="ds-table pk-att-table" style="font-size:12.5px;">
                <thead>
                  <tr>
                    <th># · Student</th>
                    <th><span class="att-lbl-full">Status (P / A)</span><span class="att-lbl-short">P / A</span></th>
                    <th><span class="att-lbl-full">${isDailyPaymentBranch ? `Day Payment (Rs. ${activeSessionDayRate.toLocaleString()}/d)` : 'Monthly Fee'}</span><span class="att-lbl-short">${isDailyPaymentBranch ? 'Day Fee' : 'Fee'}</span></th>
                    <th><span class="att-lbl-full">Actions</span><span class="att-lbl-short">Act</span></th>
                  </tr>
                </thead>
                <tbody id="att-stu-tbody">
                  ${(() => {
                    const getEffectiveFeeStatus = (s) => (s.feeStatus === 'Free' ? 'Free' : s.feeStatus === 'Frozen' ? 'Frozen' : s.feeStatus === 'Due' ? 'Due' : 'Paid');
                    const getEffectiveFeeMoney = (s) => ((s.feeStatus === 'Free' || s.feeStatus === 'Frozen') ? 0 : (Number(s.monthlyFee) || 4500));
                    const orderedStudents = [...branchStudents].sort((a, b) => {
                      if (branchStudentSort === 'NAME_ASC') return String(a.name || '').localeCompare(String(b.name || ''));
                      if (branchStudentSort === 'MONEY_DESC') return getEffectiveFeeMoney(b) - getEffectiveFeeMoney(a);
                      if (branchStudentSort === 'MONEY_ASC') return getEffectiveFeeMoney(a) - getEffectiveFeeMoney(b);
                      const rankMap = branchStudentSort === 'FREE_FIRST'
                        ? { Free: 0, Paid: 1, Frozen: 2, Due: 3 }
                        : branchStudentSort === 'PAID_FIRST'
                          ? { Paid: 0, Free: 1, Frozen: 2, Due: 3 }
                          : branchStudentSort === 'DUE_FIRST'
                            ? { Due: 0, Paid: 1, Free: 2, Frozen: 3 }
                            : null;
                      if (rankMap) {
                        const diff = rankMap[getEffectiveFeeStatus(a)] - rankMap[getEffectiveFeeStatus(b)];
                        return diff !== 0 ? diff : getEffectiveFeeMoney(b) - getEffectiveFeeMoney(a);
                      }
                      return 0;
                    });
                    return orderedStudents;
                  })().map((stu, idx) => {
                    const st = attMap[stu.id] || '';
                    const isPresent = st === 'Present' || st === 'Late';
                    const isAbsent = st === 'Absent';
                    const stColor = isPresent ? '#10b981' : isAbsent ? '#ef4444' : '#94a3b8';
                    const liveAtt = studentAttMetricsMap.get(stu.id) || { pct: 0, monthHours: 0, monthTargetHours: 0 };
                    const realAttVal = liveAtt.pct;
                    const stuHrs = Number(stu.hoursPerDay ?? stu.dailyHours) || 2;
                    const hrsSummaryShort = liveAtt.monthTargetHours > 0
                      ? `${liveAtt.monthHours}/${liveAtt.monthTargetHours}h`
                      : `${stuHrs}h/d`;
                    const parentPhone = stu.whatsappPhone || stu.parentPhone || stu.phone || 'No WA';
                    const feeSummaryObj = getStudentFeeMonthEntries(stu);
                    const curCellObj = feeSummaryObj.entries.find(e => e.ym === new Date().toISOString().slice(0, 7));
                    const feeStateStr = curCellObj ? curCellObj.status : (stu.feeStatus === 'Free' ? 'Free' : stu.feeStatus === 'Frozen' ? 'Frozen' : stu.feeStatus === 'Paid' ? 'Paid' : 'Due');
                    const isFeeFree = feeStateStr === 'Free';
                    const isFeeFrozen = feeStateStr === 'Frozen';
                    const isFeeDue = feeStateStr === 'Due';
                    const unpaidMos = feeSummaryObj.dueCount;
                    const feeAmt = (() => {
                      const enr = activeBranch ? getStudentBranchEnrollment(stu, activeBranch) : null;
                      return Math.max(0, Number(enr?.monthlyFee ?? stu.monthlyFee ?? activeBranch?.defaultStudentFeeLkr ?? 0) || 0);
                    })();
                    const dailySum = isDailyPaymentBranch ? studentDailyPayMap.get(stu.id) : null;
                    const isBrFree = isStudentFreeForBranch(stu, activeBranch);
                    const stuDayRate = isDailyPaymentBranch ? getStudentDailyRateForBranch(stu, activeBranch, activeSessionDayRate) : 0;
                    const savedDayEntry = isDailyPaymentBranch ? existingSession?.dailyPaymentStatus?.[stu.id] : null;
                    const todayDayAmt = isDailyPaymentBranch
                      ? (isBrFree ? 0 : (Number(savedDayEntry?.amount) > 0 ? Math.max(0, Number(savedDayEntry.amount) || 0) : stuDayRate))
                      : 0;
                    const todayDayStatus = isDailyPaymentBranch
                      ? (isBrFree ? 'Free' : (savedDayEntry?.status === 'Paid' ? 'Paid' : 'Due'))
                      : '';
                    const rowFilterFeeStatus = isDailyPaymentBranch
                      ? (isBrFree ? 'Free' : (isPresent ? (todayDayStatus === 'Paid' ? 'Paid' : 'Due') : (dailySum?.monthDue > 0 ? 'Due' : 'Paid')))
                      : feeStateStr;
                    const effectiveMoney = isDailyPaymentBranch
                      ? (dailySum?.monthTotal || 0)
                      : ((isFeeFree || isFeeFrozen) ? 0 : feeAmt);
                    const lifecycle = stu.status || 'Active';
                    const enrolledDt = (stu.enrolledDate || stu.createdAt || '').slice(0, 10);
                    const initials = (stu.name || 'S').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
                    const searchHaystack = `${stu.name || ''} ${stu.studentNo || ''} ${stu.phone || ''} ${stu.parentPhone || ''} ${stu.whatsappPhone || ''} ${stu.parentName || ''} ${stu.fideId || ''}`.toLowerCase();
                    const searchDigits = `${stu.phone || ''}${stu.parentPhone || ''}${stu.whatsappPhone || ''}${stu.studentNo || ''}`.replace(/\D/g, '');
                    return `
                      <tr class="att-seat-card" data-student-id="${escapeHtml(stu.id)}" data-stu-name="${escapeHtml(String(stu.name || '').toLowerCase())}" data-fee-status="${rowFilterFeeStatus}" data-fee-amount="${effectiveMoney}" data-search-text="${escapeHtml(searchHaystack)}" data-search-digits="${escapeHtml(searchDigits)}">
                        <td>
                          <div class="att-stu-row-inner" style="display:flex;align-items:center;gap:7px;min-width:0;">
                            <span class="ds-num att-stu-num" style="font-weight:700;color:var(--ds-text-muted);min-width:14px;">${idx + 1}.</span>
                            <button type="button" class="att-tick-btn" data-stu="${escapeHtml(stu.id)}" title="${isPresent ? 'Marked Present — click to mark Absent' : isAbsent ? 'Marked Absent — click to mark Present' : 'Unmarked — click to mark Present'}" style="width:22px;height:22px;border-radius:6px;border:1.5px solid ${stColor};background:${isPresent ? '#10b981' : isAbsent ? 'rgba(239,68,68,0.12)' : 'transparent'};color:${isPresent ? '#fff' : stColor};display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;">
                              ${Icon(isPresent ? 'check' : isAbsent ? 'x' : 'minus', { size: 12, strokeWidth: 2.5 })}
                            </button>
                            ${stu.photoUrl
                              ? `<img class="att-stu-avatar" src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" style="width:28px;height:28px;border-radius:8px;object-fit:cover;border:1px solid var(--ds-border);flex-shrink:0;" />`
                              : `<div class="att-stu-avatar" style="width:28px;height:28px;border-radius:8px;background:var(--ds-accent-soft);color:var(--ds-accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10.5px;flex-shrink:0;">${escapeHtml(initials)}</div>`
                            }
                            <div style="min-width:0;flex:1;">
                              <div style="display:flex;align-items:center;gap:5px;min-width:0;">
                                <span class="att-open-profile att-open-profile-name" data-student-id="${escapeHtml(stu.id)}" style="font-weight:700;color:var(--ds-text);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(stu.name)}">${escapeHtml(stu.name)}</span>
                                <span class="att-stu-lifecycle-pill" style="font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:99px;background:${lifecycle === 'Left' ? 'rgba(239,68,68,0.12)' : lifecycle === 'Rejoined' ? 'rgba(59,130,246,0.12)' : 'rgba(16,185,129,0.12)'};color:${lifecycle === 'Left' ? '#dc2626' : lifecycle === 'Rejoined' ? '#2563eb' : '#059669'};">${escapeHtml(lifecycle)}</span>
                                ${getStudentBranchIds(stu).length > 1 ? `<span title="Enrolled in ${getStudentBranchIds(stu).length} branches (separate fees &amp; attendance)" style="font-size:9px;font-weight:800;padding:1px 5px;border-radius:99px;background:rgba(124,58,237,0.13);color:#6d28d9;white-space:nowrap;">${getStudentBranchIds(stu).length} Branches</span>` : ''}
                              </div>
                              <div class="ds-num att-stu-meta-full" style="font-size:10px;color:var(--ds-text-muted);white-space:nowrap;">${escapeHtml(stu.studentNo || 'NCU')} · NCU ${Number(stu.rating) || 1200} · ${realAttVal}% (${hrsSummaryShort}) · ${escapeHtml(parentPhone)}</div>
                              <div class="ds-num att-stu-meta-short">
                                <div>${escapeHtml(stu.studentNo || 'NCU')}</div>
                                <div>NCU ${Number(stu.rating) || 1200} · ${realAttVal}% · ${hrsSummaryShort}</div>
                                <div>${escapeHtml(parentPhone)}</div>
                                ${lifecycle === 'Left' && stu.leftDate ? `<div style="color:#dc2626;">Left: ${escapeHtml(stu.leftDate)}</div>` : lifecycle === 'Rejoined' && stu.rejoinedDate ? `<div style="color:#2563eb;">Rejoined: ${escapeHtml(stu.rejoinedDate)}</div>` : (enrolledDt ? `<div>Enr: ${escapeHtml(enrolledDt)}</div>` : '')}
                              </div>
                              ${lifecycle === 'Left' && stu.leftDate ? `<div class="att-stu-enrolled" style="font-size:9.5px;color:#dc2626;">Left: ${escapeHtml(stu.leftDate)}</div>` : lifecycle === 'Rejoined' && stu.rejoinedDate ? `<div class="att-stu-enrolled" style="font-size:9.5px;color:#2563eb;">Rejoined: ${escapeHtml(stu.rejoinedDate)}</div>` : (enrolledDt ? `<div class="att-stu-enrolled" style="font-size:9.5px;color:var(--ds-text-muted);">Enrolled: ${escapeHtml(enrolledDt)}</div>` : '')}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style="display:inline-flex;gap:3px;align-items:center;">
                            ${['Present', 'Absent'].map(opt => {
                              const shortLbl = opt === 'Present' ? 'P' : 'A';
                              const activeBg = opt === 'Present' ? '#10b981' : '#ef4444';
                              const inactiveBg = opt === 'Present' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.1)';
                              const inactiveBorder = opt === 'Present' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.45)';
                              const inactiveText = opt === 'Present' ? '#059669' : '#dc2626';
                              return `
                                <button type="button" class="att-status-btn" data-stu="${escapeHtml(stu.id)}" data-status="${opt}" title="${opt}" aria-pressed="${st === opt ? 'true' : 'false'}" style="padding:3px 7px;border-radius:6px;font-size:10.5px;font-weight:700;cursor:pointer;border:1px solid ${st === opt ? activeBg : inactiveBorder};background:${st === opt ? activeBg : inactiveBg};color:${st === opt ? '#fff' : inactiveText};">
                                  <span class="att-lbl-full" style="pointer-events:none;">${opt}</span><span class="att-lbl-short" style="pointer-events:none;">${shortLbl}</span>
                                </button>
                              `;
                            }).join('')}
                          </div>
                        </td>
                        <td>
                          ${isDailyPaymentBranch ? `
                            <div class="att-fee-cell-inner" style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">
                              <div style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap;">
                                ${isPresent ? (
                                  isBrFree
                                    ? `<button type="button" class="att-branch-free-toggle-btn" data-stu="${escapeHtml(stu.id)}" data-next="Due" title="Marked NCU CHILDS in ${escapeHtml(activeBranch.name)} only — click to switch to Paid Day Rate (does not affect other branches)" style="padding:3px 9px;border-radius:99px;font-size:10.5px;font-weight:700;cursor:pointer;border:1px solid #8b5cf6;background:rgba(139,92,246,0.14);color:#7c3aed;white-space:nowrap;">NCU CHILDS · Switch to Pay</button><span class="ds-num" style="font-size:10.5px;font-weight:700;color:#7c3aed;">Rs. 0</span>`
                                    : `<button type="button" class="att-day-pay-toggle-btn" data-stu="${escapeHtml(stu.id)}" data-amount="${todayDayAmt}" data-next="${todayDayStatus === 'Paid' ? 'Due' : 'Paid'}" title="${todayDayStatus === 'Paid' ? 'Marked Paid for today — click to mark Due' : `Click to mark today's fee (Rs. ${todayDayAmt.toLocaleString()}) Paid`}" style="padding:3px 9px;border-radius:99px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid ${todayDayStatus === 'Paid' ? '#10b981' : '#ef4444'};background:${todayDayStatus === 'Paid' ? '#10b981' : 'rgba(239,68,68,0.12)'};color:${todayDayStatus === 'Paid' ? '#ffffff' : '#dc2626'};white-space:nowrap;display:inline-flex;align-items:center;gap:4px;">
                                        ${todayDayStatus === 'Paid' ? `${Icon('check', { size: 11 })}<span>Paid Today</span>` : `<span class="att-lbl-full">Due · Pay Day</span><span class="att-lbl-short">Due</span>`}
                                      </button>
                                      <span class="ds-num" style="font-size:10.5px;font-weight:700;color:${todayDayStatus === 'Paid' ? '#059669' : '#dc2626'};white-space:nowrap;">Rs. ${todayDayAmt.toLocaleString()}</span>`
                                ) : `
                                  <span style="padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:600;background:var(--ds-surface-2);color:var(--ds-text-muted);border:1px solid var(--ds-border);white-space:nowrap;">${isAbsent ? 'Absent · Rs. 0' : `Rate Rs. ${stuDayRate.toLocaleString()}/d`}</span>
                                `}
                                <button type="button" class="att-day-pay-history-btn ds-btn ds-btn-secondary ds-btn-sm" data-stu="${escapeHtml(stu.id)}" title="View daily attendance & payment ledger" style="padding:3px 7px;height:24px;font-size:10.5px;">
                                  ${Icon('history', { size: 11 })}<span class="att-lbl-full">Days (${dailySum?.totalDays || 0})</span>
                                </button>
                              </div>
                              <div class="ds-num att-fee-extra" style="display:flex;gap:6px;flex-wrap:wrap;font-size:10px;font-weight:700;">
                                <span style="color:var(--ds-text-muted);">${escapeHtml(formatYmLabel(exportMonthYm).slice(0, 3))}: ${dailySum?.monthDays || 0}d · Total Rs. ${(dailySum?.monthTotal || 0).toLocaleString()}</span>
                                <span style="color:#059669;">Paid Rs. ${(dailySum?.monthPaid || 0).toLocaleString()}</span>
                                ${(dailySum?.monthDue || 0) > 0
                                  ? `<span style="color:#dc2626;">Due Rs. ${(dailySum?.monthDue || 0).toLocaleString()}</span>`
                                  : `<span style="color:#059669;">Settled</span>`}
                              </div>
                              ${(dailySum?.totalDue || 0) > (dailySum?.monthDue || 0) ? `
                                <span class="ds-num att-fee-extra" style="font-size:9.5px;font-weight:700;color:#dc2626;">All-time due: Rs. ${(dailySum.totalDue).toLocaleString()} (${dailySum.dueDays} ${dailySum.dueDays === 1 ? 'day' : 'days'})</span>
                              ` : ''}
                            </div>
                          ` : `
                          <div class="att-fee-cell-inner" style="display:flex;flex-direction:column;gap:3px;align-items:flex-start;">
                            <div style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap;">
                              <button type="button" class="att-fee-toggle-btn" data-stu="${escapeHtml(stu.id)}" title="${isFeeFree ? 'Marked NCU CHILDS — Click to edit' : isFeeFrozen ? 'Frozen (Ice — Absent month) — Click to unfreeze or edit' : isFeeDue ? `Monthly fee Rs. ${feeAmt.toLocaleString()} Due — Click to enter payment details & generate invoice` : `Paid${stu.lastFeePaidDate ? ' on ' + new Date(stu.lastFeePaidDate).toLocaleString() : ''} — Click to view details or edit`}" style="padding:3px 9px;border-radius:99px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid ${isFeeFree ? '#8b5cf6' : isFeeFrozen ? '#38bdf8' : isFeeDue ? '#ef4444' : '#10b981'};background:${isFeeFree ? 'rgba(139,92,246,0.14)' : isFeeFrozen ? 'linear-gradient(135deg, rgba(14,116,144,0.22), rgba(56,189,248,0.16))' : isFeeDue ? 'rgba(239,68,68,0.12)' : '#10b981'};color:${isFeeFree ? '#7c3aed' : isFeeFrozen ? '#0284c7' : isFeeDue ? '#dc2626' : '#ffffff'};white-space:nowrap;display:inline-flex;align-items:center;gap:4px;">
                                ${isFeeFree ? 'NCU CHILDS' : isFeeFrozen ? `${Icon('snowflake', { size: 11 })}<span>Frozen</span>` : isFeeDue ? '<span class="att-lbl-full">Due · Pay</span><span class="att-lbl-short">Due</span>' : 'Paid'}
                              </button>
                              <span class="ds-num" style="font-size:10.5px;font-weight:700;color:${isFeeFree ? '#7c3aed' : isFeeFrozen ? '#0284c7' : isFeeDue ? '#dc2626' : '#059669'};white-space:nowrap;">${(isFeeFree || isFeeFrozen) ? 'Rs. 0' : `Rs. ${feeAmt.toLocaleString()}`}</span>
                              <button type="button" class="att-fee-print-btn ds-btn ds-btn-secondary ds-btn-sm" data-stu="${escapeHtml(stu.id)}" title="Print / View Fee Invoice" style="padding:3px 7px;height:24px;font-size:10.5px;">
                                ${Icon('printer', { size: 11 })}
                                <span class="att-lbl-full">Invoice</span>
                              </button>
                            </div>
                            ${(() => {
                              const visibleMonths = feeSummaryObj.entries.slice(-6);
                              const chips = visibleMonths.map(entry => {
                                const bg = entry.isPaid ? 'rgba(16,185,129,0.14)' : entry.isFree ? 'rgba(139,92,246,0.14)' : entry.isFrozen ? 'rgba(14,165,233,0.18)' : 'rgba(239,68,68,0.12)';
                                const fg = entry.isPaid ? '#059669' : entry.isFree ? '#7c3aed' : entry.isFrozen ? '#0284c7' : '#dc2626';
                                const bdr = entry.isFrozen ? 'border:1px solid rgba(125,211,252,0.65);' : '';
                                return `<span title="${escapeHtml(`${entry.monthLabel}: ${entry.status === 'Free' ? 'NCU CHILDS' : entry.status}`)}" style="font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;background:${bg};color:${fg};${bdr}display:inline-flex;align-items:center;gap:2px;">${entry.isFrozen ? Icon('snowflake', { size: 8 }) : ''}${escapeHtml(entry.monthShort)}</span>`;
                              });
                              return `<div class="att-fee-extra" style="display:flex;gap:2px;flex-wrap:wrap;margin-top:2px;">${chips.join('')}</div>`;
                            })()}
                            ${unpaidMos > 0 ? `<span class="ds-num att-fee-extra" style="font-size:10px;font-weight:700;color:#dc2626;">${unpaidMos} ${unpaidMos === 1 ? 'month' : 'months'} unpaid</span>` : `<span class="ds-num att-fee-extra" style="font-size:10px;font-weight:700;color:${isFeeFrozen ? '#0284c7' : '#059669'};">${isFeeFrozen ? 'Frozen (Ice · All settled)' : 'All months settled'}</span>`}
                            ${!isFeeDue && !isFeeFree && stu.lastFeePaidDate ? `
                              <span class="ds-num att-fee-extra" style="font-size:10px;color:var(--ds-text-muted);white-space:nowrap;">
                                ${new Date(stu.lastFeePaidDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} · ${new Date(stu.lastFeePaidDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            ` : ''}
                          </div>
                          `}
                        </td>
                        <td>
                          <div class="att-act-wrap" style="display:inline-flex;gap:4px;align-items:center;">
                            <button type="button" class="att-open-profile ds-btn ds-btn-secondary ds-btn-sm" data-student-id="${escapeHtml(stu.id)}" title="Open Student Profile" style="padding:4px 7px;">
                              ${Icon('user', { size: 12 })}
                              <span class="att-lbl-full">Profile</span>
                            </button>
                            <button type="button" class="att-lifecycle-btn ds-btn ds-btn-secondary ds-btn-sm" data-stu="${escapeHtml(stu.id)}" data-action="${lifecycle === 'Left' ? 'rejoin' : 'left'}" title="${lifecycle === 'Left' ? 'Mark Student Rejoined' : 'Mark Student Left'}" style="padding:4px 7px;font-size:10.5px;color:${lifecycle === 'Left' ? '#2563eb' : '#dc2626'};">
                              <span>${lifecycle === 'Left' ? 'Rejoin' : 'Left'}</span>
                            </button>
                            <button type="button" class="att-wa-remind ds-btn ds-btn-sm" data-stu="${escapeHtml(stu.id)}" style="padding:0 10px;height:30px;min-height:30px;border-radius:999px;background:#25D366;border:1px solid #1ebe5d;color:#ffffff;font-weight:800;font-size:11.5px;display:inline-flex;align-items:center;gap:5px;box-shadow:0 3px 10px rgba(37,211,102,0.28);" title="${st === 'Absent' ? 'Send Absent Notice on WhatsApp' : (isDailyPaymentBranch ? (todayDayStatus === 'Paid' ? 'Send Paid Receipt on WhatsApp' : 'Send Due Reminder on WhatsApp') : 'Send WhatsApp Message to Parent')}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true" style="flex-shrink:0;"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .11 5.36.11 11.95c0 2.1.55 4.16 1.6 5.97L0 24l6.25-1.64a11.9 11.9 0 0 0 5.81 1.48h.01c6.58 0 11.94-5.36 11.94-11.95 0-3.19-1.24-6.19-3.49-8.41ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.71.97.99-3.61-.24-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.45 4.43-9.88 9.88-9.88 2.64 0 5.12 1.03 6.98 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.84-9.87 9.84Zm5.42-7.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01s-.52.07-.8.37c-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg>
                              <span class="att-lbl-full">${st === 'Absent' ? 'Absent' : (isDailyPaymentBranch ? (todayDayStatus === 'Paid' ? 'Paid WA' : (todayDayStatus === 'Due' ? 'Due WA' : 'WhatsApp')) : 'WhatsApp')}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                  <tr id="att-stu-search-empty" style="display:none;">
                    <td colspan="4" style="text-align:center;padding:20px;color:var(--ds-text-muted);font-size:12.5px;">
                      No matching players found. Try another name, letter, or contact number.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          `}
        </div>
        ` : ''}

        ${activeBranchSection === 'coaches' ? (() => {
          const lockedIds = [];
          const lockedEmails = [];
          if (isBranchAdminUser) {
            const myOwnCoach = store.getMyCoachProfile?.();
            if (myOwnCoach?.id) lockedIds.push(String(myOwnCoach.id));
            if (store.currentUser?.coachId) lockedIds.push(String(store.currentUser.coachId));
            if (store.currentUser?.email) lockedEmails.push(String(store.currentUser.email).toLowerCase().trim());
            (Array.isArray(store.users) ? store.users : []).forEach(u => {
              if (!u) return;
              const r = String(u.role || '').toLowerCase().trim();
              if (r === 'branch_admin' || (r !== 'admin' && Array.isArray(u.allowedBranchIds) && u.allowedBranchIds.length > 0)) {
                if (u.coachId) lockedIds.push(String(u.coachId));
                if (u.email) lockedEmails.push(String(u.email).toLowerCase().trim());
              }
            });
          }
          return renderBranchCoachesAttendanceTabHtml(getCoachesForBranch(coaches, activeBranch), activeBranch, selectedDate, coachLogs, classSchedules, selectedBranchCoachScheduleMap, {
            canOpenProfile: !isBranchAdminUser,
            canMarkCoachAttendance,
            lockedCoachIds: lockedIds,
            lockedCoachEmails: lockedEmails,
            exportMonthYm
          });
        })() : ''}

        ${activeBranchSection === 'payroll' ? `
        <!-- SECTION 2 (FULL WIDTH): PER-DAY SALARY RATES, AUTO ATTENDANCE PAYROLL & PAYOUT LEDGER -->
        <div class="ds-card" id="branch-coach-payroll-card" style="padding:16px 18px;margin:0;display:flex;flex-direction:column;gap:16px;">
          ${(() => {
            const branchCoaches = getCoachesForBranch(coaches, activeBranch);
            const curMonth = new Date().toISOString().slice(0, 7);
            const coachPays = Array.isArray(store.coachPayments) ? store.coachPayments : [];
            const allCoachLogsList = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
            const branchPayHistory = coachPays
              .filter(p => p && (p.branchId === activeBranch?.id || branchCoaches.some(c => c.id === p.coachId)))
              .sort((a, b) => String(b.month || b.date || '').localeCompare(String(a.month || a.date || '')));
            return `
              <div style="padding:14px 16px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <h3 style="margin:0;font-size:15px;font-weight:800;">Branch Coach Salary Per Day (LKR / Attended Class)</h3>
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm" onclick="window.switchTab && window.switchTab('salary_calculator')" style="min-height:28px;padding:2px 10px;font-size:11.5px;">Open Full Salary Calculator →</button>
                    </div>
                    <div class="ds-caption">When a coach is marked <strong>Present</strong> at ${escapeHtml(activeBranch?.name || 'this branch')}, this exact Rupee rate is automatically added to their private Coach Wallet.</div>
                  </div>
                  <button type="button" id="br-save-daily-rates-btn" class="ds-btn ds-btn-primary ds-btn-sm">
                    ${Icon('check', { size: 13 })}<span>Save Daily Rates</span>
                  </button>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;align-items:end;">
                  <div>
                    <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Default Branch Rate / Day (Rs.)</label>
                    <input id="br-default-daily-rate" type="number" min="0" step="100" class="ds-input ds-num" value="${Number(activeBranch?.coachDailyRateLkr) || 0}" placeholder="e.g. 2500" />
                  </div>
                  ${branchCoaches.map(c => {
                    const hasCustom = activeBranch?.coachBranchRates && activeBranch.coachBranchRates[c.id] !== undefined;
                    const cRateVal = hasCustom ? Number(activeBranch.coachBranchRates[c.id]) : '';
                    return `
                      <div>
                        <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">${escapeHtml(c.name)} Override (Rs./Day)</label>
                        <input type="number" min="0" step="100" class="ds-input ds-num br-coach-rate-inp" data-coach-id="${escapeHtml(c.id)}" value="${cRateVal}" placeholder="Default (${Number(activeBranch?.coachDailyRateLkr) || 0})" />
                      </div>
                    `;
                  }).join('')}
                </div>
                <label style="display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--ds-text);cursor:pointer;">
                  <input id="br-apply-existing-logs" type="checkbox" checked />
                  <span>Also apply updated per-day rates to existing Present attendance logs for ${escapeHtml(activeBranch?.name || 'this branch')}</span>
                </label>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div>
                  <h3 style="margin:0;font-size:15px;font-weight:800;">Coach Earnings &amp; Payouts (${formatYmLabel(curMonth)})</h3>
                  <div class="ds-caption">Automatic attendance earnings + Admin payouts synced securely to each coach's private Wallet.</div>
                </div>
              </div>
              ${branchCoaches.length === 0 ? `<p class="ds-caption" style="margin:0;">No coaches assigned to this branch yet.</p>` : `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;">
                  ${branchCoaches.map(c => {
                    const dailyRate = getCoachDailyRateForBranch(activeBranch, c);
                    const ncuDonations = Array.isArray(store.ncuFundDonations) ? store.ncuFundDonations : [];
                    const pOpts = { deletedIds: store.settings?.deletedIds || null, classSchedules: Array.isArray(store.classSchedules) ? store.classSchedules : null };
                    const moLedger = computeCoachWalletLedger(c, branches, allCoachLogsList, coachPays, { month: curMonth, branchId: activeBranch?.id }, ncuDonations, pOpts);
                    const allLedger = computeCoachWalletLedger(c, branches, allCoachLogsList, coachPays, {}, ncuDonations, pOpts);
                    const paidThisMonth = coachPays.filter(p => p.coachId === c.id && p.month === curMonth);
                    return `
                      <div style="padding:12px 14px;border:1px solid var(--ds-border);border-radius:12px;background:var(--ds-surface-2);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div style="min-width:0;flex:1;">
                          <div style="font-weight:800;font-size:13.5px;color:var(--ds-text);">${escapeHtml((c.fideTitle ? c.fideTitle.split(' ')[0] + ' ' : '') + c.name)}</div>
                          <div class="ds-caption ds-num" style="margin-top:2px;">
                            Rate: <b>Rs. ${dailyRate.toLocaleString()}/day</b> · ${moLedger.presentDaysFiltered} present (${formatYmLabel(curMonth)})
                          </div>
                          <div class="ds-caption ds-num">
                            Earned (${formatYmLabel(curMonth)}): <b style="color:#0284c7;">Rs. ${moLedger.earnedFilteredLkr.toLocaleString()}</b> · Paid: <b style="color:#059669;">Rs. ${moLedger.paidFilteredLkr.toLocaleString()}</b>
                          </div>
                          <div style="font-size:11.5px;font-weight:700;margin-top:3px;color:${allLedger.balanceAllTimeLkr > 0 ? '#d97706' : '#059669'};">
                            ${allLedger.balanceAllTimeLkr > 0 ? `Wallet Balance Due: Rs. ${allLedger.balanceAllTimeLkr.toLocaleString()}` : (paidThisMonth.length > 0 ? `Settled (${String(paidThisMonth[0].date).slice(0, 10)})` : 'Settled')}
                          </div>
                        </div>
                        <button type="button" class="ds-btn ds-btn-sm ${allLedger.balanceAllTimeLkr > 0 ? 'ds-btn-primary' : 'ds-btn-secondary'} branch-pay-coach-btn" data-coach-id="${escapeHtml(c.id)}" data-due-amt="${allLedger.balanceAllTimeLkr}">
                          ${Icon('wallet', { size: 13 })}<span>${allLedger.balanceAllTimeLkr > 0 ? 'Pay Balance' : 'Record Payout'}</span>
                        </button>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
              ${branchPayHistory.length > 0 ? `
                <div style="border-top:1px solid var(--ds-border);padding-top:12px;">
                  <div style="font-size:12.5px;font-weight:800;color:var(--ds-text);margin-bottom:8px;">Recorded Payroll &amp; Bonus History</div>
                  <div class="ds-table-wrap" style="overflow-x:auto;">
                    <table class="ds-table" style="font-size:12.5px;">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th>Coach</th>
                          <th>Category</th>
                          <th>Amount Paid</th>
                          <th>Method</th>
                          <th>Date</th>
                          <th>Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${branchPayHistory.slice(0, 25).map(p => `
                          <tr>
                            <td class="ds-num" style="font-weight:700;">${escapeHtml(formatYmLabel(p.month || String(p.date || '').slice(0, 7)))}</td>
                            <td style="font-weight:600;">${escapeHtml(p.coachName || 'Coach')}</td>
                            <td><span class="ds-badge neutral" style="font-size:10.5px;">${escapeHtml(p.category || 'Admin Payout')}</span></td>
                            <td class="ds-num" style="font-weight:800;color:#059669;">Rs. ${(Number(p.amount) || 0).toLocaleString()}</td>
                            <td>${escapeHtml(p.method || 'Bank Transfer')}</td>
                            <td class="ds-num ds-caption">${escapeHtml(String(p.date || '').slice(0, 10))}</td>
                            <td class="ds-caption">${escapeHtml(p.note || '—')}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                </div>
              ` : ''}
            `;
          })()}
        </div>
        ` : ''}

        ${activeBranchSection === 'prosuite' ? `
        <!-- 50+ Branch Operations & Pro Features Hub (Compact Scrollable Sidebar Card) -->
        <div class="ds-card" id="branch-50-features-hub" style="padding:12px 14px;border-radius:12px;">
          ${(() => {
            const BRANCH_50_FEATURES = [
              ['Attendance', 'Double-Sided Chess Table Attendance', 'Live'],
              ['Attendance', '1-Click Mark All Present', 'Action'],
              ['Attendance', 'Lesson Topic & Opening Log', 'Live'],
              ['Attendance', 'Date-Wise Session History Replay', 'Live'],
              ['Attendance', 'Class Group / Batch Filter', 'Live'],
              ['Attendance', 'Absentee Auto-Counter & Badge', 'Live'],
              ['Attendance', 'Table Seat Pairing Allocation', 'Ready'],
              ['Attendance', 'Late Arrival & Early Exit Notes', 'Ready'],
              ['Progress', 'Student FIDE / ELO Rating Monitor', 'Live'],
              ['Progress', 'Attendance % Health Indicator', 'Live'],
              ['Progress', 'Belt / Level Progression Tracking', 'Live'],
              ['Progress', 'Tournament Points Leaderboard Link', 'Live'],
              ['Progress', '360° Student Profile Quick-Jump', 'Action'],
              ['Progress', 'Tactical & Endgame Mastery Notes', 'Ready'],
              ['Progress', 'Puzzle Rating Growth Snapshot', 'Ready'],
              ['Progress', 'Coach Performance Feedback Log', 'Ready'],
              ['Lifecycle', 'Total Enrolled Student Counter', 'Live'],
              ['Lifecycle', 'Active vs Left Student Breakdown', 'Live'],
              ['Lifecycle', 'Left Date & Reason Recording', 'Action'],
              ['Lifecycle', 'Rejoined Student Tracking & Date', 'Action'],
              ['Lifecycle', 'Re-Join Count History Counter', 'Live'],
              ['Lifecycle', 'Alumni & Inactive Re-Engagement', 'Ready'],
              ['Lifecycle', 'Branch Capacity & Seat Utilization', 'Live'],
              ['Lifecycle', 'Inter-Branch Student Transfer', 'Ready'],
              ['Fees', 'Monthly Fee Paid / Due Status', 'Live'],
              ['Fees', 'Unpaid Months Counter per Student', 'Live'],
              ['Fees', 'Total Unpaid Months Branch Audit', 'Live'],
              ['Fees', 'Admin NCU CHILDS Designation', 'Action'],
              ['Fees', 'Exact Payment Date & Time Stamp', 'Live'],
              ['Fees', 'Auto-Generated Official A4 Invoice', 'Action'],
              ['Fees', 'StudentName_InvoiceNo PDF Export', 'Action'],
              ['Fees', 'Monthly Fee Due System Banner', 'Live'],
              ['Coaches', 'Branch Head Coach Assignment', 'Live'],
              ['Coaches', 'Assistant & Guest Coach Roster', 'Live'],
              ['Coaches', 'Coach Monthly Salary & Stipend', 'Live'],
              ['Coaches', '1-Click Coach Payout Recording', 'Action'],
              ['Coaches', 'Coach Payout Audit Trail', 'Live'],
              ['Coaches', 'Coach FIDE Title & Rating Display', 'Live'],
              ['Coaches', 'Substitute Coach Coverage Note', 'Ready'],
              ['Comms', 'WhatsApp Class Reminder (Single)', 'Action'],
              ['Comms', 'Bulk WhatsApp to All Branch Parents', 'Action'],
              ['Comms', 'Bulk WhatsApp Absentee Follow-Up', 'Action'],
              ['Comms', 'WhatsApp Fee Due Parent Reminder', 'Action'],
              ['Comms', 'WhatsApp Paid Receipt Dispatch', 'Action'],
              ['Comms', 'Copy-All Parent Notice Formatter', 'Action'],
              ['Operations', 'Chessboard Pairs & Clock Inventory', 'Live'],
              ['Operations', 'Branch Weekly Schedule Display', 'Live'],
              ['Operations', '3D Campus Building & Portal Sync', 'Live'],
              ['Operations', 'Branch Printable Roster Sheet', 'Action'],
              ['Operations', 'Branch Revenue vs Coach Cost KPI', 'Live'],
              ['Operations', 'Multi-Branch Quick Switcher', 'Live'],
              ['Operations', 'Offline-First Instant Local Save', 'Live']
            ];
            const cats = ['ALL', 'Attendance', 'Progress', 'Lifecycle', 'Fees', 'Coaches', 'Comms', 'Operations'];
            const visible = activeFeatureCategory === 'ALL' ? BRANCH_50_FEATURES : BRANCH_50_FEATURES.filter(f => f[0] === activeFeatureCategory);
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
                <div>
                  <h3 style="margin:0;font-size:15px;font-weight:800;">Branch Pro Suite (${BRANCH_50_FEATURES.length} Branch Features)</h3>
                  <div class="ds-caption">Complete operational toolkit connected to ${escapeHtml(activeBranch?.name || 'this branch')}.</div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${cats.map(cat => `<button type="button" class="ds-btn ds-btn-sm ${activeFeatureCategory === cat ? 'ds-btn-primary' : 'ds-btn-secondary'} branch-50-cat-btn" data-cat="${cat}">${cat}</button>`).join('')}
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;max-height:220px;overflow-y:auto;padding-right:4px;">
                ${visible.map(([cat, title, badge], i) => `
                  <div style="padding:7px 9px;border:1px solid var(--ds-border);border-radius:8px;background:var(--ds-surface-2);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div style="min-width:0;">
                      <div style="font-size:9.5px;font-weight:700;color:var(--ds-text-muted);text-transform:uppercase;">${i + 1}. ${cat}</div>
                      <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
                    </div>
                    <span style="font-size:9px;font-weight:700;padding:2px 6px;border-radius:99px;background:var(--ds-surface);border:1px solid var(--ds-border);color:var(--ds-text-muted);flex-shrink:0;">${badge}</span>
                  </div>
                `).join('')}
              </div>
            `;
          })()}
        </div>
        ` : ''}

        ${activeBranchSection === 'settings' && activeBranch ? (() => {
          const nowD = new Date();
          const ymForOffset = (off) => {
            const d = new Date(nowD.getFullYear(), nowD.getMonth() + off, 1);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          };
          const savedTargets = (activeBranch.monthlyHoursTargets && typeof activeBranch.monthlyHoursTargets === 'object')
            ? activeBranch.monthlyHoursTargets
            : {};
          const seedMonths = [ymForOffset(-1), ymForOffset(0), ymForOffset(1), ymForOffset(2)];
          const allTargetMonths = Array.from(new Set([...seedMonths, ...Object.keys(savedTargets)]))
            .filter(m => /^\d{4}-\d{2}$/.test(m))
            .sort();
          const curMoYm = ymForOffset(0);
          const calcMode = activeBranch.attendanceCalcMode || 'hours';
          const defMoTarget = Number(activeBranch.defaultMonthlyTargetHours) || 0;
          const activeCurTarget = Number(savedTargets[curMoYm]) > 0 ? Number(savedTargets[curMoYm]) : defMoTarget;
          return `
          <div style="display:flex;flex-direction:column;gap:14px;">
            <!-- Card 1: Monthly Target Hours & Attendance Calculation Engine -->
            <div class="ds-card" style="padding:18px 20px;border:1.5px solid var(--ds-accent-border);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="ds-icon-chip primary" style="width:38px;height:38px;border-radius:10px;">${Icon('clock', { size: 18 })}</div>
                  <div>
                    <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Monthly Total Hours &amp; Attendance Calculation</h3>
                    <p class="ds-caption" style="margin:2px 0 0;">Set expected total hours for each month. Every student's attendance % for that month calculates automatically against these target hours.</p>
                  </div>
                </div>
                <span class="ds-badge primary ds-num">${escapeHtml(formatYmLabel(curMoYm))}: ${activeCurTarget > 0 ? `${activeCurTarget} hrs Target` : 'By Classes Held'}</span>
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:14px;">
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Attendance % Formula</label>
                  <select id="br-set-calc-mode" class="ds-select">
                    <option value="hours" ${calcMode !== 'classes' ? 'selected' : ''}>Monthly Target Hours (Attended Hrs ÷ Month Hours)</option>
                    <option value="classes" ${calcMode === 'classes' ? 'selected' : ''}>Total Classes Held (Present ÷ Classes)</option>
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Default Monthly Target Hours (Optional Fallback)</label>
                  <input id="br-set-default-mo-hrs" type="number" min="0" max="200" step="0.5" class="ds-input ds-num" value="${defMoTarget}" placeholder="e.g. 16 (0 = classes held)" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Default Class Hours / Day</label>
                  <input id="br-set-daily-hrs" type="number" min="0.5" max="12" step="0.5" class="ds-input ds-num" value="${Number(activeBranch.defaultHoursPerDay) || 2}" />
                </div>
              </div>

              <div style="padding:12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                  <div>
                    <div style="font-size:13px;font-weight:800;color:var(--ds-text);">Per-Month Target Hours (${escapeHtml(activeBranch.name)})</div>
                    <div class="ds-caption">Example: If Dec 2026 = 16 hrs, a student with 8 hrs attended gets 50% attendance.</div>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <input type="month" id="br-set-add-month-ym" class="ds-input" style="height:32px;width:150px;" />
                    <input type="number" id="br-set-add-month-hrs" min="1" max="200" step="0.5" value="16" placeholder="Hrs" class="ds-input ds-num" style="height:32px;width:78px;" />
                    <button type="button" id="br-set-add-month-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('plus', { size: 13 })}<span>Add Month</span></button>
                  </div>
                </div>
                <div id="br-set-months-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px;">
                  ${allTargetMonths.map(ym => {
                    const hrsVal = Number(savedTargets[ym]) || '';
                    const isCur = ym === curMoYm;
                    return `
                      <div class="br-set-month-card" data-ym="${escapeHtml(ym)}" style="padding:10px 12px;border-radius:10px;background:var(--ds-surface);border:1px solid ${isCur ? 'var(--ds-accent)' : 'var(--ds-border)'};display:flex;flex-direction:column;gap:6px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;color:var(--ds-text);">
                          <span>${escapeHtml(formatYmLabel(ym))}</span>
                          ${isCur ? `<span style="font-size:10px;padding:1px 6px;border-radius:999px;background:var(--ds-accent-soft);color:var(--ds-accent);">Current</span>` : ''}
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;">
                          <input type="number" min="0" max="200" step="0.5" class="ds-input ds-num br-set-month-hrs-inp" data-ym="${escapeHtml(ym)}" value="${hrsVal}" placeholder="${defMoTarget > 0 ? defMoTarget + ' (default)' : 'e.g. 16'}" style="height:32px;flex:1;min-width:0;" />
                          <span class="ds-caption" style="font-weight:700;">hrs</span>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>

            <!-- Card 2: Branch Profile, Schedule, Capacity & Contact Settings -->
            <div class="ds-card" style="padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
                <div class="ds-icon-chip info" style="width:36px;height:36px;border-radius:10px;">${Icon('settings', { size: 17 })}</div>
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Branch General Settings &amp; Features</h3>
                  <p class="ds-caption" style="margin:2px 0 0;">Configure details, schedule, 3D chess table pairs &amp; default monthly fee for ${escapeHtml(activeBranch.name)}.</p>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch Name *</label>
                  <input id="br-set-name" class="ds-input" value="${escapeHtml(activeBranch.name || '')}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">City / Area</label>
                  <input id="br-set-city" class="ds-input" value="${escapeHtml(activeBranch.city || '')}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Phone / WhatsApp</label>
                  <input id="br-set-phone" class="ds-input ds-num" value="${escapeHtml(activeBranch.phone || '')}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Head Coach</label>
                  <select id="br-set-head-coach" class="ds-select">
                    <option value="">Auto / All Branch Coaches</option>
                    ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${activeBranch.headCoachId === c.id ? 'selected' : ''}>${escapeHtml((c.fideTitle ? c.fideTitle.split(' ')[0] + ' ' : '') + c.name)}</option>`).join('')}
                  </select>
                </div>
                <div style="grid-column:span 2;">
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Class Timings &amp; Days Schedule</label>
                  <input id="br-set-schedule" class="ds-input" value="${escapeHtml(activeBranch.schedule || 'Sat & Sun (8:30 AM – 12:30 PM)')}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Address</label>
                  <input id="br-set-address" class="ds-input" value="${escapeHtml(activeBranch.address || '')}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Student Capacity (Seats)</label>
                  <input id="br-set-cap" type="number" min="4" max="200" class="ds-input ds-num" value="${Number(activeBranch.capacity) || 32}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">3D Chess Table Pairs</label>
                  <input id="br-set-pairs" type="number" min="2" max="20" class="ds-input ds-num" value="${Number(activeBranch.tablePairs) || 6}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Monthly Revenue Target (LKR)</label>
                  <input id="br-set-target" type="number" min="0" step="1000" class="ds-input ds-num" value="${Number(activeBranch.monthlyTarget) || 150000}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Default Student Monthly Fee (LKR) *</label>
                  <input id="br-set-student-fee" type="number" min="0" step="100" class="ds-input ds-num" value="${Number(activeBranch.defaultStudentFeeLkr ?? 0)}" placeholder="e.g. 0, 1500 or 4500" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch Payment Mode *</label>
                  <select id="br-set-payment-mode" class="ds-select">
                    <option value="monthly" ${activeBranch.paymentMode !== 'daily' ? 'selected' : ''}>Monthly Fee (Fixed per month)</option>
                    <option value="daily" ${activeBranch.paymentMode === 'daily' ? 'selected' : ''}>Day Payment (Per attended day)</option>
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Default Day Payment Fee (LKR)</label>
                  <input id="br-set-day-fee" type="number" min="0" step="50" class="ds-input ds-num" value="${Number(activeBranch.defaultDayFeeLkr ?? 0)}" placeholder="e.g. 500 or 1000" />
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">
                <div id="br-set-day-mode-hint" style="display:${activeBranch.paymentMode === 'daily' ? 'block' : 'none'};padding:9px 12px;border-radius:10px;background:rgba(16,185,129,0.09);border:1px solid rgba(16,185,129,0.3);font-size:12px;color:#047857;font-weight:600;">
                  Day Payment Mode active: students are charged per attended class day. Admins can adjust each day's rate, mark Paid/Due daily, and see cumulative totals per student &amp; month.
                </div>
                <label style="display:inline-flex;align-items:center;gap:8px;padding:9px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ds-text);">
                  <input type="checkbox" id="br-set-apply-fee-students" />
                  <span>Update all existing students in <strong>${escapeHtml(activeBranch.name)}</strong> to use this Default Monthly Fee (NCU CHILDS stay Free)</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:8px;padding:9px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ds-text);">
                  <input type="checkbox" id="br-set-apply-day-fee-students" />
                  <span>Update all existing students in <strong>${escapeHtml(activeBranch.name)}</strong> to use this Default Day Payment Fee (NCU CHILDS stay Free)</span>
                </label>
              </div>

              ${(() => {
                const curPreset = resolveBranchMeshPreset(activeBranch, branches.findIndex(x => x.id === activeBranch.id));
                return `
                  <div style="margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                      <div>
                        <div style="font-size:13px;font-weight:800;color:var(--ds-text);">Branch Card Color Theme</div>
                        <div class="ds-caption">Choose the blurred mesh gradient style shown on this branch's directory card (editable only here).</div>
                      </div>
                      <span class="ds-badge neutral" id="br-set-theme-badge">${escapeHtml(curPreset.label)}</span>
                    </div>
                    <input type="hidden" id="br-set-theme-key" value="${escapeHtml(curPreset.key)}" />
                    <div id="br-set-card-theme-picker" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;">
                      ${BRANCH_CARD_MESH_PRESETS.map(p => {
                        const sel = p.key === curPreset.key;
                        return `
                          <button type="button" class="br-set-theme-opt" data-theme-key="${escapeHtml(p.key)}" data-theme-label="${escapeHtml(p.label)}" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:${p.bg};color:#ffffff;border:${sel ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.2)'};box-shadow:${sel ? '0 0 0 2px var(--action-bg,#111113)' : 'none'};cursor:pointer;font-size:12px;font-weight:700;text-align:left;min-height:42px;">
                            <span style="width:12px;height:12px;border-radius:9999px;background:${p.swatch};border:1.5px solid rgba(255,255,255,0.85);flex-shrink:0;"></span>
                            <span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.label)}</span>
                            ${sel ? '<span>✓</span>' : ''}
                          </button>
                        `;
                      }).join('')}
                    </div>
                  </div>
                `;
              })()}
              ${(() => {
                const brDefaultRate = Math.max(0, Number(activeBranch.coachDailyRateLkr) || 0);
                const brRateMap = activeBranch.coachBranchRates && typeof activeBranch.coachBranchRates === 'object' ? activeBranch.coachBranchRates : {};
                const brInstructors = getCoachesForBranch(coaches, activeBranch);
                const allAssignableInstructors = coaches.filter(c => c && c.name && !brInstructors.some(x => String(x.id) === String(c.id)));
                return `
                  <div style="margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                      <div>
                        <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Coach, Teacher &amp; Senior Player Daily Salary Rates</div>
                        <div class="ds-caption">Set a default rate for this branch and customize exact per-person pay (e.g., Junior Coach Rs. 150, Senior Coach Rs. 500, Volunteer Rs. 0).</div>
                      </div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <label class="ds-caption" style="font-weight:700;">Branch Default (Rs./day):</label>
                        <input id="br-set-coach-default-rate" type="number" min="0" step="50" class="ds-input ds-num" value="${brDefaultRate}" style="width:110px;height:34px;font-weight:800;" />
                      </div>
                    </div>

                    ${brInstructors.length === 0 ? `
                      <div class="ds-caption" style="padding:12px;text-align:center;border:1px dashed var(--ds-border);border-radius:10px;">
                        No coaches, teachers, or senior players assigned to this branch yet. Assign one below to set their daily pay.
                      </div>
                    ` : `
                      <div style="overflow-x:auto;border:1px solid var(--ds-border);border-radius:12px;background:var(--ds-surface);">
                        <table class="ds-table" style="font-size:12.5px;margin:0;">
                          <thead>
                            <tr>
                              <th>Instructor</th>
                              <th>Roles</th>
                              <th style="width:155px;">Custom Rate (Rs.)</th>
                              <th style="text-align:right;">Effective Daily Pay</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${brInstructors.map(c => {
                              const rawVal = brRateMap[String(c.id)];
                              const hasCustom = rawVal !== undefined && rawVal !== null && rawVal !== '' && Number.isFinite(Number(rawVal));
                              const effVal = hasCustom ? Math.max(0, Number(rawVal)) : brDefaultRate;
                              return `
                                <tr>
                                  <td>
                                    <div style="font-weight:800;color:var(--ds-text);">${escapeHtml(c.name)}</div>
                                    <div class="ds-caption" style="font-size:10.5px;">${escapeHtml(c.post || 'Coach')}</div>
                                  </td>
                                  <td>
                                    <div style="display:flex;gap:4px;flex-wrap:wrap;">
                                      <span class="ds-badge neutral" style="font-size:10px;">♟ ${escapeHtml(c.post || 'Coach')}</span>
                                      ${c.isSeniorPlayer ? `<span class="ds-badge warning" style="font-size:10px;">♛ Senior Player</span>` : ''}
                                      ${c.isNcuTeacher ? `<span class="ds-badge primary" style="font-size:10px;">🎓 Teacher</span>` : ''}
                                    </div>
                                  </td>
                                  <td>
                                    <input type="number" min="0" step="50" class="ds-input ds-num br-set-coach-rate-inp" data-cid="${escapeHtml(c.id)}" value="${hasCustom ? Math.max(0, Number(rawVal)) : ''}" placeholder="Default (${brDefaultRate})" style="height:32px;font-size:12px;font-weight:700;" />
                                  </td>
                                  <td style="text-align:right;white-space:nowrap;">
                                    <span class="ds-badge ${effVal === 0 ? 'neutral' : (hasCustom ? 'primary' : 'success')} ds-num" style="font-size:11px;font-weight:800;">
                                      Rs. ${effVal.toLocaleString()} · ${effVal === 0 ? 'Unpaid' : (hasCustom ? 'Custom' : 'Default')}
                                    </span>
                                  </td>
                                </tr>
                              `;
                            }).join('')}
                          </tbody>
                        </table>
                      </div>
                    `}

                    ${allAssignableInstructors.length > 0 ? `
                      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <select id="br-set-add-instructor-sel" class="ds-select" style="flex:1;min-width:220px;height:34px;font-size:12px;">
                          <option value="">+ Assign existing Coach / Senior Player / Teacher to teach here...</option>
                          ${allAssignableInstructors.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.post || 'Coach')}${c.isSeniorPlayer ? ' · Senior Player' : ''}${c.isNcuTeacher ? ' · Teacher' : ''})</option>`).join('')}
                        </select>
                        <button type="button" id="br-set-add-instructor-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:34px;">
                          ${Icon('user-plus', { size: 13 })}<span>Assign to Branch</span>
                        </button>
                      </div>
                    ` : ''}
                  </div>
                `;
              })()}

              <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;padding-top:12px;border-top:1px solid var(--ds-border);">
                <button type="button" id="br-set-save-btn" class="ds-btn ds-btn-primary">
                  ${Icon('check', { size: 15 })}<span>Save Branch Settings &amp; Recalculate Attendance</span>
                </button>
              </div>
            </div>

            ${(!store.isBranchAdmin?.() && store.can?.('users.manage')) ? (() => {
              const branchCoachesForAdmin = getCoachesForBranch(coaches, activeBranch);
              const assignedBranchAdmins = (store.users || []).filter(u =>
                u && u.active !== false && (
                  String(u.role || '').toLowerCase() === 'branch_admin' ||
                  (Array.isArray(u.allowedBranchIds) && u.allowedBranchIds.length > 0)
                ) && Array.isArray(u.allowedBranchIds) && u.allowedBranchIds.map(String).includes(String(activeBranch.id))
              );
              return `
                <!-- Card 3: Branch Admin Access (Gmail Full Control for THIS Branch Only) -->
                <div class="ds-card" style="padding:18px 20px;border:1.5px solid rgba(37,99,235,0.28);">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <div class="ds-icon-chip primary" style="width:36px;height:36px;border-radius:10px;">${Icon('shield', { size: 17 })}</div>
                      <div>
                        <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Branch Admin Access (Gmail) — ${escapeHtml(activeBranch.name)}</h3>
                        <p class="ds-caption" style="margin:2px 0 0;">Grant a coach or administrator full student, attendance, class &amp; fee management strictly for <strong>${escapeHtml(activeBranch.name)}</strong> only.</p>
                      </div>
                    </div>
                    <span class="ds-badge primary">${assignedBranchAdmins.length} Branch ${assignedBranchAdmins.length === 1 ? 'Admin' : 'Admins'}</span>
                  </div>

                  ${assignedBranchAdmins.length > 0 ? `
                    <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;">
                      ${assignedBranchAdmins.map(u => `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                          <div style="min-width:0;">
                            <div style="font-size:13px;font-weight:800;color:var(--ds-text);">${escapeHtml(u.name || 'Branch Admin')} <span class="ds-badge success" style="font-size:10px;margin-left:4px;">Branch Admin</span></div>
                            <div class="ds-caption">${escapeHtml(u.email)} · Google Sign-In ${u.allow_google !== false ? 'Enabled' : 'Disabled'} · Scoped to ${escapeHtml(activeBranch.name)}</div>
                          </div>
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm br-admin-revoke-btn" data-user-id="${escapeHtml(u.id)}" style="color:var(--ds-danger);border-color:var(--ds-danger-border);">
                            Remove Access
                          </button>
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}

                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;padding:12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                    <div>
                      <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Pick Coach in This Branch (optional)</label>
                      <select id="br-admin-coach-pick" class="ds-select">
                        <option value="">-- Enter Gmail manually or pick coach --</option>
                        ${(branchCoachesForAdmin.length > 0 ? branchCoachesForAdmin : coaches).map(c => `
                          <option value="${escapeHtml(c.id)}" data-name="${escapeHtml(c.name || '')}" data-email="${escapeHtml(c.email || '')}">${escapeHtml(c.name)}${c.email ? ' (' + escapeHtml(c.email) + ')' : ''}</option>
                        `).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch Admin Name *</label>
                      <input id="br-admin-name" class="ds-input" placeholder="e.g. AR. Abdul Althaf" />
                    </div>
                    <div>
                      <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Gmail Address *</label>
                      <input id="br-admin-email" type="email" class="ds-input" placeholder="coach@gmail.com" />
                    </div>
                    <div style="display:flex;align-items:flex-end;">
                      <button type="button" id="br-admin-grant-btn" class="ds-btn ds-btn-primary" style="width:100%;">
                        ${Icon('shield', { size: 14 })}<span>Grant Branch Admin</span>
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })() : ''}
          </div>
          `;
        })() : ''}

        ${activeBranchSection === 'history' ? `
        <!-- Date-Wise Participation History Table -->
        <div class="card" style="padding:18px 20px;border-radius:14px;">
          <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;">Date-Wise Class Participation Log (${escapeHtml(activeBranch?.name || '')})</h3>
          ${branchSessionsHistory.length === 0 ? `
            <p style="color:#64748b;font-size:13px;margin:0;">No attendance sessions recorded yet for this branch. Select a date above and click Save Attendance.</p>
          ` : `
            <div style="overflow-x:auto;">
              <table class="ds-table" style="font-size:13px;">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Lesson Topic</th>
                    <th>Coach</th>
                    <th>Participated</th>
                    <th>Absent</th>
                    <th>Rate</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${branchSessionsHistory.map(sess => {
                    const rate = sess.totalStudents ? Math.round((sess.presentCount / sess.totalStudents) * 100) : 0;
                    return `
                      <tr>
                        <td class="ds-num" style="font-weight:700;">${escapeHtml(sess.date)}</td>
                        <td>${escapeHtml(sess.topic || 'Chess Class')}</td>
                        <td>${escapeHtml(sess.coachName || '-')}</td>
                        <td class="ds-num" style="font-weight:700;color:var(--ds-text);">${sess.presentCount} / ${sess.totalStudents}</td>
                        <td class="ds-num" style="font-weight:600;color:${(sess.absentCount || 0) > 0 ? 'var(--ds-danger)' : 'var(--ds-text-muted)'};">${sess.absentCount || 0}</td>
                        <td class="ds-num"><span style="padding:2px 8px;border-radius:99px;background:var(--ds-surface-2);border:1px solid var(--ds-border);color:var(--ds-text);font-weight:700;font-size:11px;">${rate}%</span></td>
                        <td><button class="ds-btn ds-btn-secondary ds-btn-sm att-load-date" data-date="${escapeHtml(sess.date)}">Load</button></td>
                      </tr>
                    `;
                  }).join('')}
                  <tr id="att-stu-search-empty" style="display:none;">
                    <td colspan="4" style="text-align:center;padding:20px;color:var(--ds-text-muted);font-size:12.5px;">
                      No matching players found. Try another name, letter, or contact number.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          `}
        </div>
        ` : ''}
        </div> <!-- End .pk-branch-sections -->

      ` : ''}

      ${activeSubTab === 'branches' ? (() => {
        const editBranch = editingBranchId ? branches.find(x => x.id === editingBranchId) : null;
        return `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <!-- Branches Top Action Bar -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">Academy Branches (${branches.length})</h3>
              <div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">Pin exact branch locations in Nintavur, Sri Lanka or select a branch card below.</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${!isBranchAdminUser && branches.length > 1 ? `
                <button type="button" id="br-reorder-toggle-btn" class="ds-btn ${isReorderingBranches ? 'ds-btn-primary' : 'ds-btn-secondary'} ds-btn-sm" style="font-weight:700;">
                  ${Icon(isReorderingBranches ? 'check' : 'sliders', { size: 14 })}
                  <span>${isReorderingBranches ? 'Done Reordering' : 'Reorder'}</span>
                </button>
              ` : ''}
              <button type="button" id="br-toggle-form-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:700;">
                ${Icon('plus', { size: 14 })}
                <span>New Branch</span>
              </button>
            </div>
          </div>
          ${isReorderingBranches ? `
            <div style="padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.38);color:var(--ds-text);font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <span style="display:inline-flex;align-items:center;gap:7px;">${Icon('sparkles', { size: 15, color: '#d97706' })}<span>Reorder Mode Active — Drag any branch card (or tap ← / → on mobile) to arrange your preferred order.</span></span>
              <button type="button" id="br-reorder-done-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:28px;min-height:28px;font-size:11.5px;">Done</button>
            </div>
          ` : ''}

          <!-- Interactive Nintavur, Sri Lanka Branch Pinning Map -->
          <div id="bc-nintavur-map-root"></div>

          ${showBranchForm ? `
          <!-- Centered Modal Popup: Add / Edit Branch -->
          <div id="br-form-modal" class="NCU-modal-backdrop" style="position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;">
            <div class="ds-card" style="max-width:540px;width:100%;max-height:88vh;overflow-y:auto;padding:18px 20px;border-radius:16px;border:1px solid var(--ds-border);box-shadow:0 24px 60px rgba(0,0,0,0.35);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);" id="br-form-title">${editBranch ? `Edit Branch: ${escapeHtml(editBranch.name)}` : 'Create New Academy Branch'}</h3>
                  <p style="font-size:11.5px;color:var(--ds-text-muted);margin:3px 0 0;">Automatically spawns a dedicated 3D space with a double-sided chess table in the 3D Arena.</p>
                </div>
                <button type="button" id="br-cancel-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Close" aria-label="Close modal">${Icon('x', { size: 15 })}</button>
              </div>
              <input type="hidden" id="br-id" value="${escapeHtml(editBranch?.id || '')}" />
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Branch Name *</label>
                    <input id="br-name" class="input" value="${escapeHtml(editBranch?.name || '')}" placeholder="e.g., Negombo Knights Branch" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">City</label>
                    <input id="br-city" class="input" value="${escapeHtml(editBranch?.city || '')}" placeholder="e.g., Negombo" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Phone / WhatsApp</label>
                    <input id="br-phone" class="input" value="${escapeHtml(editBranch?.phone || '')}" placeholder="0771234567" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Head Coach</label>
                    <select id="br-coach" class="input" style="width:100%;padding:8px 10px;border-radius:8px;">
                      ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${editBranch?.headCoachId === c.id ? 'selected' : ''}>${escapeHtml(c.fideTitle ? c.fideTitle.split(' ')[0] + ' ' + c.name : c.name)}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div>
                  <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Address</label>
                  <input id="br-address" class="input" value="${escapeHtml(editBranch?.address || '')}" placeholder="Street address..." style="width:100%;padding:8px 10px;border-radius:8px;" />
                </div>
                <div>
                  <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Class Schedule</label>
                  <input id="br-schedule" class="input" value="${escapeHtml(editBranch?.schedule || 'Sat & Sun (8:30 AM – 12:30 PM)')}" style="width:100%;padding:8px 10px;border-radius:8px;" />
                </div>
                <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Table Pairs</label>
                    <input id="br-pairs" type="number" value="${editBranch?.tablePairs || 6}" min="2" max="20" class="input" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Capacity</label>
                    <input id="br-capacity" type="number" value="${editBranch?.capacity || 32}" class="input" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Target (LKR)</label>
                    <input id="br-target" type="number" value="${editBranch?.monthlyTarget || 150000}" class="input" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                </div>

                <!-- Assign / Transfer Existing Coaches & Students to This Branch -->
                <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:10px;">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
                      <label style="font-size:11px;font-weight:800;color:var(--ds-text);">Select / Transfer Existing Coaches (${coaches.length})</label>
                      <input type="text" id="br-transfer-coach-search" class="input" placeholder="Search coach..." style="height:26px;padding:2px 8px;font-size:11px;width:140px;" />
                    </div>
                    <div id="br-transfer-coaches-list" style="max-height:110px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding:4px;border-radius:8px;background:var(--ds-surface);border:1px solid var(--ds-border);">
                      ${coaches.length === 0 ? `<div class="ds-caption" style="padding:6px;text-align:center;">No existing coaches found.</div>` : coaches.map(c => {
                        const alreadyHere = Boolean(editBranch && getCoachesForBranch([c], editBranch).length > 0);
                        return `
                          <label class="br-transfer-coach-item" data-search="${escapeHtml(`${c.name || ''} ${c.branchName || ''} ${c.post || ''}`.toLowerCase())}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 7px;border-radius:6px;cursor:pointer;font-size:11.5px;">
                            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
                              <input type="checkbox" class="br-transfer-coach-chk" value="${escapeHtml(c.id)}" ${alreadyHere ? 'checked' : ''} />
                              <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</strong>
                            </span>
                            <span class="ds-caption" style="font-size:10px;white-space:nowrap;">${escapeHtml(c.branchName || 'HQ')}</span>
                          </label>
                        `;
                      }).join('')}
                    </div>
                  </div>

                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
                      <label style="font-size:11px;font-weight:800;color:var(--ds-text);">Select / Transfer Existing Students (${students.length})</label>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <button type="button" id="br-transfer-stu-all" class="ds-btn ds-btn-ghost ds-btn-sm" style="font-size:10px;padding:2px 6px;min-height:22px;">All</button>
                        <button type="button" id="br-transfer-stu-none" class="ds-btn ds-btn-ghost ds-btn-sm" style="font-size:10px;padding:2px 6px;min-height:22px;">Clear</button>
                        <input type="text" id="br-transfer-stu-search" class="input" placeholder="Search student..." style="height:26px;padding:2px 8px;font-size:11px;width:140px;" />
                      </div>
                    </div>
                    <div id="br-transfer-stu-list" style="max-height:135px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding:4px;border-radius:8px;background:var(--ds-surface);border:1px solid var(--ds-border);">
                      ${students.length === 0 ? `<div class="ds-caption" style="padding:6px;text-align:center;">No existing students found.</div>` : students.map(s => {
                        const alreadyHere = Boolean(editBranch && (s.branchId === editBranch.id || s.branchName === editBranch.name));
                        return `
                          <label class="br-transfer-stu-item" data-search="${escapeHtml(`${s.name || ''} ${s.studentNo || ''} ${s.branchName || ''}`.toLowerCase())}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 7px;border-radius:6px;cursor:pointer;font-size:11.5px;">
                            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
                              <input type="checkbox" class="br-transfer-stu-chk" value="${escapeHtml(s.id)}" ${alreadyHere ? 'checked' : ''} />
                              <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</strong>
                              <span class="ds-caption ds-num" style="font-size:10px;">${escapeHtml(s.studentNo || '')}</span>
                            </span>
                            <span class="ds-caption" style="font-size:10px;white-space:nowrap;">${escapeHtml(s.branchName || 'Unassigned')}</span>
                          </label>
                        `;
                      }).join('')}
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:8px;margin-top:6px;padding-top:10px;border-top:1px solid var(--ds-border);justify-content:flex-end;">
                  <button type="button" id="br-reset-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Clear</button>
                  <button type="button" id="br-save-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;">${editBranch ? 'Update Branch' : 'Save Branch'}</button>
                </div>
              </div>
            </div>
          </div>
          ` : ''}

          <!-- Blurred-Mesh 5-Per-Row Branches Directory Grid -->
          <style>
            .ncu-br-cards-grid {
              display: grid;
              grid-template-columns: repeat(5, minmax(0, 1fr));
              gap: 14px;
              width: 100%;
              box-sizing: border-box;
            }
            @media (max-width: 1279px) {
              .ncu-br-cards-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            }
            @media (max-width: 900px) {
              .ncu-br-cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
            }
            @media (max-width: 600px) {
              .ncu-br-cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
              .ncu-br-mesh-card { padding: 11px 9px !important; border-radius: 16px !important; gap: 8px !important; }
              .ncu-br-mesh-card h4 { font-size: 12.5px !important; line-height: 1.2 !important; }
              .ncu-br-mesh-icon-btn { width: 22px !important; height: 22px !important; }
              .ncu-br-mesh-stat { padding: 5px 5px !important; border-radius: 9px !important; }
              .ncu-br-mesh-stat > div:first-child { font-size: 9px !important; }
              .ncu-br-mesh-stat > div:last-child { font-size: 10.5px !important; }
            }
            @keyframes ncuBrJiggle {
              0% { transform: rotate(-1.1deg) translateY(0px); }
              25% { transform: rotate(0.9deg) translateY(-1px); }
              50% { transform: rotate(-0.8deg) translateY(0.5px); }
              75% { transform: rotate(1.1deg) translateY(-0.5px); }
              100% { transform: rotate(-1.1deg) translateY(0px); }
            }
            .ncu-br-mesh-card.is-jiggling {
              cursor: grab !important;
              animation: ncuBrJiggle 0.42s ease-in-out infinite;
              box-shadow: 0 10px 24px rgba(0,0,0,0.28), 0 0 0 2px rgba(250, 204, 21, 0.55);
            }
            .ncu-br-mesh-card.is-jiggling:nth-child(2n) { animation-delay: -0.14s; animation-duration: 0.46s; }
            .ncu-br-mesh-card.is-jiggling:nth-child(3n) { animation-delay: -0.27s; animation-duration: 0.39s; }
            .ncu-br-mesh-card.is-dragging { opacity: 0.48 !important; transform: scale(0.96) !important; animation: none !important; cursor: grabbing !important; }
            .ncu-br-mesh-card.is-drag-over { outline: 2.5px dashed #fde047 !important; outline-offset: 2px; transform: scale(1.02) !important; }
            @media (prefers-reduced-motion: reduce) {
              .ncu-br-mesh-card.is-jiggling { animation: none; }
            }
            .ncu-br-mesh-card {
              position: relative;
              border-radius: 22px;
              padding: 15px 14px;
              color: #ffffff;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              gap: 12px;
              min-width: 0;
              cursor: pointer;
              border: 1px solid rgba(255, 255, 255, 0.14);
              overflow: hidden;
              box-sizing: border-box;
              transition: transform 160ms ease, border-color 160ms ease;
            }
            .ncu-br-mesh-card:hover {
              transform: translateY(-2px);
              border-color: rgba(255, 255, 255, 0.36);
            }
            .ncu-br-mesh-icon-btn {
              width: 28px;
              height: 28px;
              border-radius: 9999px;
              border: 1px solid rgba(255, 255, 255, 0.22);
              background: rgba(14, 14, 16, 0.28);
              color: #ffffff;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              flex-shrink: 0;
              padding: 0;
              transition: background 140ms ease;
            }
            .ncu-br-mesh-icon-btn:hover {
              background: rgba(255, 255, 255, 0.22);
            }
            .ncu-br-mesh-icon-btn--del:hover {
              background: rgba(220, 38, 38, 0.72);
              border-color: rgba(254, 202, 202, 0.75);
            }
            .ncu-br-mesh-stat {
              background: rgba(14, 14, 16, 0.26);
              border: 1px solid rgba(255, 255, 255, 0.14);
              border-radius: 12px;
              padding: 7px 8px;
              min-width: 0;
            }
          </style>
          <div class="ncu-br-cards-grid">
            ${branches.map((b, idx) => {
              const preset = resolveBranchMeshPreset(b, idx);
              const bStudents = students.filter(s => studentBelongsToBranch(s, b));
              const bCoaches = getCoachesForBranch(coaches, b);
              const avgAtt = bStudents.length ? Math.round(bStudents.reduce((a, s) => a + (Number(s.attendancePct) || 0), 0) / bStudents.length) : 100;
              const isPinned = Number.isFinite(Number(b.locationLat)) && Number.isFinite(Number(b.locationLng)) && (Number(b.locationLat) !== 0 || Number(b.locationLng) !== 0);
              const cityLabel = isPinned
                ? (b.city || b.address || 'Nintavur, Sri Lanka')
                : 'Location not set';
              const isDailyBr = b.paymentMode === 'daily';
              let revEarned = 0;
              let revDue = 0;
              if (isDailyBr) {
                bStudents.forEach(s => {
                  const ds = getStudentDailyPaymentSummary(s, b, sessions, exportMonthYm);
                  revEarned += Number(ds.totalPaid) || 0;
                  revDue += Number(ds.totalDue) || 0;
                });
              } else {
                const defaultMonthly = Math.max(0, Number(b.defaultStudentFeeLkr ?? 0) || 0);
                bStudents.forEach(s => {
                  const feeSum = getStudentFeeMonthEntries(s);
                  revEarned += Number(feeSum.totalPaidAmount) || 0;
                  const stuFee = s.monthlyFee !== undefined && s.monthlyFee !== null ? Math.max(0, Number(s.monthlyFee) || 0) : defaultMonthly;
                  revDue += (Number(feeSum.dueCount) || 0) * stuFee;
                });
              }
              const fmtCardMoney = (val) => {
                const n = Math.max(0, Math.round(Number(val) || 0));
                if (n >= 1000000) return `Rs. ${(n / 1000000).toFixed(2)}M`;
                return `Rs. ${n.toLocaleString()}`;
              };
              const earnedExact = `Rs. ${Math.round(revEarned).toLocaleString()}`;
              const dueExact = `Rs. ${Math.round(revDue).toLocaleString()}`;
              return `
                <div class="ncu-br-mesh-card br-card-clickable ${isReorderingBranches ? 'is-jiggling' : ''}" data-id="${escapeHtml(b.id)}" data-idx="${idx}" draggable="${isReorderingBranches ? 'true' : 'false'}" style="background:${preset.bg};" title="${isReorderingBranches ? 'Drag to reorder' : `Click to open ${escapeHtml(b.name)}`}">
                  ${isReorderingBranches ? `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;padding:4px 6px;border-radius:10px;background:rgba(10,12,18,0.52);border:1px solid rgba(250,204,21,0.45);" onclick="event.stopPropagation()">
                      <span class="ui-num" style="font-size:10.5px;font-weight:800;color:#fde047;">#${idx + 1}</span>
                      <div style="display:inline-flex;gap:3px;">
                        <button type="button" class="ncu-br-mesh-icon-btn br-move-btn" data-id="${escapeHtml(b.id)}" data-dir="-1" ${idx === 0 ? 'disabled style="opacity:0.35;"' : ''} title="Move earlier">◀</button>
                        <button type="button" class="ncu-br-mesh-icon-btn br-move-btn" data-id="${escapeHtml(b.id)}" data-dir="1" ${idx === branches.length - 1 ? 'disabled style="opacity:0.35;"' : ''} title="Move later">▶</button>
                      </div>
                    </div>
                  ` : ''}
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;">
                    <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:rgba(255,255,255,0.88);padding:3px 8px;border-radius:9999px;background:rgba(14,14,16,0.28);border:1px solid rgba(255,255,255,0.18);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">
                      <span style="width:7px;height:7px;border-radius:9999px;background:${preset.swatch};flex-shrink:0;"></span>
                      <span class="ui-num">${escapeHtml(b.code || 'BR')} · ${avgAtt}%${isDailyBr ? ' · Day' : ''}</span>
                    </span>
                    <div style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;" onclick="event.stopPropagation()">
                      <button type="button" class="ncu-br-mesh-icon-btn br-add-stu-btn" data-id="${escapeHtml(b.id)}" title="Add student to branch" aria-label="Add student">${Icon('user-plus', { size: 13 })}</button>
                      <button type="button" class="ncu-br-mesh-icon-btn br-settings-btn" data-id="${escapeHtml(b.id)}" title="Branch settings" aria-label="Branch settings">${Icon('settings', { size: 13 })}</button>
                      <button type="button" class="ncu-br-mesh-icon-btn br-edit-btn" data-id="${escapeHtml(b.id)}" title="Edit branch" aria-label="Edit branch">${Icon('edit', { size: 13 })}</button>
                      ${isSuperAdminUser ? `<button type="button" class="ncu-br-mesh-icon-btn ncu-br-mesh-icon-btn--del br-del-btn" data-id="${escapeHtml(b.id)}" title="Delete branch (Super Admin Only)" aria-label="Delete branch">${Icon('trash', { size: 13 })}</button>` : ''}
                    </div>
                  </div>

                  <div style="min-width:0;">
                    <h4 style="margin:0;font-size:15.5px;font-weight:700;color:#ffffff;line-height:1.22;word-break:break-word;">${escapeHtml(b.name)}</h4>
                    <div style="display:flex;flex-direction:column;gap:3px;margin-top:6px;font-size:12px;color:rgba(255,255,255,0.82);min-width:0;">
                      <span style="display:inline-flex;align-items:center;gap:5px;min-width:0;"><span style="flex-shrink:0;">${Icon('map-pin', { size: 12 })}</span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(cityLabel)}</span></span>
                      <span style="display:inline-flex;align-items:center;gap:5px;min-width:0;"><span style="flex-shrink:0;">${Icon('award', { size: 12 })}</span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(b.headCoachName || 'Head Coach')}</span></span>
                    </div>
                  </div>

                  <div style="display:flex;flex-direction:column;gap:6px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.2);">
                    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;">
                      <div class="ncu-br-mesh-stat">
                        <div style="font-size:10.5px;color:rgba(255,255,255,0.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Students</div>
                        <div class="ui-num" style="font-size:13.5px;font-weight:700;color:#ffffff;margin-top:2px;">${bStudents.length}/${b.capacity || 32}</div>
                      </div>
                      <div class="ncu-br-mesh-stat">
                        <div style="font-size:10.5px;color:rgba(255,255,255,0.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Coaches</div>
                        <div class="ui-num" style="font-size:13.5px;font-weight:700;color:#ffffff;margin-top:2px;">${bCoaches.length}</div>
                      </div>
                      <div class="ncu-br-mesh-stat">
                        <div style="font-size:10.5px;color:rgba(255,255,255,0.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Boards</div>
                        <div class="ui-num" style="font-size:13.5px;font-weight:700;color:#ffffff;margin-top:2px;">${b.tablePairs || 6}</div>
                      </div>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
                      <div class="ncu-br-mesh-stat" style="background:rgba(16,185,129,0.18);border-color:rgba(110,231,183,0.32);" title="Revenue earned from student ${isDailyBr ? 'day payments' : 'monthly fees'}: ${earnedExact}">
                        <div style="font-size:10px;color:rgba(209,250,229,0.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Earned</div>
                        <div class="ui-num" style="font-size:12.5px;font-weight:800;color:#a7f3d0;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${fmtCardMoney(revEarned)}</div>
                      </div>
                      <div class="ncu-br-mesh-stat" style="background:${revDue > 0 ? 'rgba(239,68,68,0.22)' : 'rgba(14,14,16,0.26)'};border-color:${revDue > 0 ? 'rgba(252,165,165,0.42)' : 'rgba(255,255,255,0.16)'};" title="Total pending due from student ${isDailyBr ? 'day payments' : 'monthly fees'}: ${dueExact}">
                        <div style="font-size:10px;color:${revDue > 0 ? 'rgba(254,226,226,0.92)' : 'rgba(255,255,255,0.78)'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Due</div>
                        <div class="ui-num" style="font-size:12.5px;font-weight:800;color:${revDue > 0 ? '#fecaca' : '#a7f3d0'};margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${fmtCardMoney(revDue)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        `;
      })() : ''}

      ${activeSubTab === 'coaches' ? (() => {
        const editCoach = editingCoachId ? coaches.find(x => x.id === editingCoachId) : null;
        const profileCoach = selectedCoachProfileId ? coaches.find(x => x.id === selectedCoachProfileId) : null;
        const fideTitles = [
          'None / Executive Official',
          'GM (Grandmaster)',
          'IM (International Master)',
          'FM (FIDE Master)',
          'WFM (Woman FIDE Master)',
          'CM (Candidate Master)',
          'AGM (Arena Grandmaster)',
          'AIM (Arena International Master)',
          'AFM (Arena FIDE Master)',
          'ACM (Arena Candidate Master)',
          'FI (FIDE Instructor)',
          'NI (National Instructor)'
        ];
        const officialPosts = [
          'President',
          'CEO',
          'Vice President',
          'General Secretary',
          'Treasurer',
          'Board Director',
          'Head Coach',
          'Senior Coach',
          'FIDE Coach',
          'Assistant Coach',
          'Chief Arbiter'
        ];
        const towerFloors = [
          { num: 5, label: 'Floor 5 — Top Penthouse (President & CEO)' },
          { num: 4, label: 'Floor 4 — Union Board & Leadership Suites' },
          { num: 3, label: 'Floor 3 — Head Coaches & Strategy Floor' },
          { num: 2, label: 'Floor 2 — FIDE Coaches & Arbiters Floor' },
          { num: 1, label: 'Floor 1 — Ground Reception & Operations' }
        ];
        const curTitle = editCoach?.fideTitle || 'FI (FIDE Instructor)';
        const curPost = editCoach?.post || 'FIDE Coach';
        const curFloor = Number(editCoach?.towerFloor) >= 1 && Number(editCoach?.towerFloor) <= 5
          ? Number(editCoach.towerFloor)
          : 2;
        return `
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${renderAdminNameRequestsBannerHtml(store.profileChangeRequests, 'coach')}
          ${!profileCoach ? `
          <!-- Coaches & Leadership Top Action Bar -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);">Coaches &amp; Union Leadership (${coaches.length})</h3>
              <div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">Click any Coach profile card to open their full 360° profile &amp; Coach Attendance log.</div>
            </div>
            <button type="button" id="coa-toggle-form-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:700;">
              ${Icon('plus', { size: 14 })}
              <span>New Official / Coach</span>
            </button>
          </div>
          ` : ''}

          ${showCoachForm ? `
          <!-- Centered Modal Popup: Add / Edit Coach or Union Official -->
          <div id="coa-form-modal" class="NCU-modal-backdrop" style="position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;">
            <div class="ds-card" style="max-width:580px;width:100%;max-height:90vh;overflow-y:auto;padding:18px 20px;border-radius:16px;border:1px solid var(--ds-border);box-shadow:0 24px 60px rgba(0,0,0,0.35);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
                <div>
                  <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);" id="coa-form-title">${editCoach ? `Edit Profile: ${escapeHtml(editCoach.name)}` : 'Add Official (President / CEO) or Coach'}</h3>
                  <p style="font-size:11.5px;color:var(--ds-text-muted);margin:3px 0 0;">Upload portrait picture, assign Post &amp; 3D Tower Floor, and enter coaching details.</p>
                </div>
                <button type="button" id="coa-cancel-btn" class="ds-btn ds-btn-secondary ds-btn-sm" title="Close" aria-label="Close modal">${Icon('x', { size: 15 })}</button>
              </div>
              <input type="hidden" id="coa-id" value="${escapeHtml(editCoach?.id || '')}" />
              <div style="display:flex;flex-direction:column;gap:10px;">
                <!-- Coach Portrait Photo Uploader -->
                <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <div id="coa-photo-preview" style="width:66px;height:78px;border-radius:10px;background:#111722;border:1.5px solid rgba(181,148,91,0.6);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;color:#e2c179;font-weight:800;">
                    ${editCoach?.photoUrl
                      ? `<img src="${escapeHtml(editCoach.photoUrl)}" alt="Coach Preview" style="width:100%;height:100%;object-fit:cover;" />`
                      : Icon('user', { size: 24 })
                    }
                  </div>
                  <div style="display:flex;flex-direction:column;gap:6px;">
                    <div style="font-size:11.5px;font-weight:800;color:var(--ds-text);">Coach Portrait Photo</div>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                      <label for="coa-photo-input" class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
                        ${Icon('upload', { size: 13 })}
                        <span>Upload Photo</span>
                      </label>
                      <input id="coa-photo-input" type="file" accept="image/*" style="display:none;" />
                      <button id="coa-photo-clear" type="button" class="ds-btn ds-btn-ghost ds-btn-sm" style="color:var(--ds-danger);${editCoach?.photoUrl ? '' : 'display:none;'}">Remove</button>
                    </div>
                    <div class="ds-caption">Displayed on the Coach Profile Card &amp; Directory</div>
                  </div>
                  <input type="hidden" id="coa-photo-data" value="${escapeHtml(editCoach?.photoUrl || '')}" />
                </div>

                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Official Post / Designation *</label>
                    <select id="coa-post" class="input" style="width:100%;padding:8px 10px;border-radius:8px;font-weight:700;">
                      ${officialPosts.map(p => `<option value="${escapeHtml(p)}" ${curPost === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
                      ${!officialPosts.includes(curPost) ? `<option value="${escapeHtml(curPost)}" selected>${escapeHtml(curPost)}</option>` : ''}
                    </select>
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">3D NCU Building Tower Floor *</label>
                    <select id="coa-floor" class="input" style="width:100%;padding:8px 10px;border-radius:8px;font-weight:700;">
                      ${towerFloors.map(f => `<option value="${f.num}" ${curFloor === f.num ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Full Name *</label>
                    <input id="coa-name" class="input" value="${escapeHtml(editCoach?.name || '')}" placeholder="e.g., Mohamed Rifkhan" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">FIDE Title</label>
                    <select id="coa-title" class="input" style="width:100%;padding:8px 10px;border-radius:8px;">
                      ${fideTitles.map(t => `<option ${curTitle === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Assigned Branch (Optional for HQ)</label>
                    <select id="coa-branch" class="input" style="width:100%;padding:8px 10px;border-radius:8px;">
                      <option value="">Nintavur Chess Union HQ Tower</option>
                      ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${editCoach?.branchId === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Phone / WhatsApp</label>
                    <input id="coa-phone" class="input" value="${escapeHtml(editCoach?.phone || '')}" placeholder="0772345605" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">FIDE ID</label>
                    <input id="coa-fide" class="input" value="${escapeHtml(editCoach?.fideId || '')}" placeholder="9901234" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">FIDE Rating (optional)</label>
                    <input id="coa-rating" type="number" min="0" value="${editCoach ? (Number(editCoach.fideRating) > 0 ? Number(editCoach.fideRating) : '') : ''}" placeholder="Leave blank if unrated" class="input" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Email</label>
                    <input id="coa-email" class="input" value="${escapeHtml(editCoach?.email || '')}" placeholder="coach@nintavurchess.lk" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Daily Rate / Class (LKR)</label>
                    <input id="coa-daily-rate" type="number" min="0" step="50" value="${Number(editCoach?.dailyRateLkr) > 0 ? Number(editCoach.dailyRateLkr) : ''}" placeholder="Branch default (Rs. ${getCoachDailyRateForBranch(activeBranch, editCoach) || 0})" class="input" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Base Salary (LKR)</label>
                    <input id="coa-salary" type="number" min="0" value="${editCoach?.baseSalary ?? 1000}" class="input" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                </div>
                <label style="display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--ds-text);cursor:pointer;">
                  <input id="coa-sync-rate" type="checkbox" checked />
                  <span>Sync updated Daily Rate to Salary Calculator, Dashboard accrued salary &amp; this month's Present/Half-Day logs</span>
                </label>
                <div>
                  <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">What He Teaches / Specialization</label>
                  <input id="coa-spec" class="input" value="${escapeHtml(editCoach?.specialization || '')}" placeholder="Openings, Endgames, Tactical Calculation, Junior Batches..." style="width:100%;padding:8px 10px;border-radius:8px;" />
                </div>
                ${renderInternationalEditorSectionHtml({ containerId: 'bc-coa-intl-editor', countries: editCoach?.internationalCountries || [], canEdit: !isBranchAdminUser && Boolean(store.isSuperAdmin?.()) })}
                ${renderContentCreatorEditorHtml({ prefix: 'bc-coa-cc', isContentCreator: Boolean(editCoach?.isContentCreator), contentCreatorChannel: editCoach?.contentCreatorChannel || '', contentCreatorUrl: editCoach?.contentCreatorUrl || '', canEdit: !isBranchAdminUser && Boolean(store.isSuperAdmin?.()) })}
                <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:8px;">
                  <div style="font-size:11.5px;font-weight:800;color:var(--ds-text);">Coach Portal Login (Gmail &amp; Password Access)</div>
                  <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
                    <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--ds-text);cursor:pointer;">
                      <input type="checkbox" id="coa-portal-enabled" ${editCoach?.portalEnabled !== false ? 'checked' : ''} />
                      <span>Enable Coach Portal Access</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--ds-text-muted);cursor:pointer;">
                      <input type="checkbox" id="coa-portal-google" ${editCoach?.portalAllowGoogle !== false ? 'checked' : ''} />
                      <span>Allow Google Sign-In (Gmail)</span>
                    </label>
                  </div>
                  <div>
                    <label style="font-size:11px;font-weight:700;color:var(--ds-text-muted);">Coach Portal Password (optional if Google Sign-In enabled)</label>
                    <input id="coa-portal-password" type="password" class="input" autocomplete="new-password" placeholder="Leave blank if signing in via Gmail or unchanged" style="width:100%;padding:8px 10px;border-radius:8px;" />
                  </div>
                </div>
                <div style="display:flex;gap:8px;margin-top:6px;padding-top:10px;border-top:1px solid var(--ds-border);justify-content:flex-end;">
                  <button type="button" id="coa-reset-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Clear</button>
                  <button type="button" id="coa-save-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;">${editCoach ? 'Update Coach' : 'Save Coach'}</button>
                </div>
              </div>
            </div>
          </div>
          ` : ''}

          ${profileCoach
            ? renderCoachProfileViewHtml(profileCoach, branches, students, coachLogs, selectedDate, classSchedules, selectedCoachProfileScheduleId, { canEditCoaches: !isBranchAdminUser, canViewAs: !isBranchAdminUser, canMarkCoachAttendance, attendanceSessions: sessions, ncuFundDonations: store.ncuFundDonations || [] })
            : `
              <!-- Luxury Portrait Coaches Directory Grid -->
              <div class="ncu-coa-grid">
                ${coaches.map(c => renderCoachLuxuryCardHtml(c, branches, students, coachLogs, { canEditCoaches: !isBranchAdminUser })).join('')}
              </div>
            `
          }
        </div>
        `;
      })() : ''}
    </div>
  `;

  // Sub-tab switchers
  bindAdminNameRequestsHandlers(container, store, () => renderBranchesCoachesView(container));
  container.querySelector('#bc-tab-attendance')?.addEventListener('click', () => { activeSubTab = 'attendance'; renderBranchesCoachesView(container); });
  container.querySelector('#bc-tab-branches')?.addEventListener('click', () => { if (isBranchAdminUser && branches.length <= 1) return; activeSubTab = 'branches'; renderBranchesCoachesView(container); });
  container.querySelector('#bc-tab-coaches')?.addEventListener('click', () => { if (isBranchAdminUser) return; activeSubTab = 'coaches'; selectedCoachProfileId = null; renderBranchesCoachesView(container); });

  const openAddStudentToBranchModal = (targetBranch, opts = {}) => {
    const br = targetBranch || activeBranch || branches[0];
    if (!br) {
      showToast('Create a branch first before adding students.', 'warning');
      return;
    }
    document.getElementById('NCU-add-branch-stu-modal')?.remove();
    const brIdStr = String(br.id || '');
    const brNameLow = String(br.name || '').trim().toLowerCase();
    const allCustomers = Array.isArray(store.customers) ? store.customers : [];
    const existingCandidates = allCustomers
      .filter(s => s && s.id && !studentBelongsToBranch(s, br))
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const getCandJoinDate = (s) => String(s.enrolledDate || s.createdAt || '').slice(0, 10);
    const branchIdCounts = new Map();
    const joinDateCounts = new Map();
    let unassignedCount = 0;
    existingCandidates.forEach(s => {
      const bIds = getStudentBranchIds(s);
      if (bIds.length === 0) unassignedCount++;
      else bIds.forEach(bid => branchIdCounts.set(bid, (branchIdCounts.get(bid) || 0) + 1));
      const jd = getCandJoinDate(s);
      if (/^\d{4}-\d{2}-\d{2}$/.test(jd)) {
        joinDateCounts.set(jd, (joinDateCounts.get(jd) || 0) + 1);
      }
    });
    const branchFilterOptions = branches
      .filter(b => b && String(b.id) !== brIdStr)
      .map(b => [String(b.id), String(b.name || 'Branch'), branchIdCounts.get(String(b.id)) || 0])
      .sort((a, b) => (b[2] - a[2]) || a[1].localeCompare(b[1]));
    if (unassignedCount > 0) branchFilterOptions.push(['__UNASSIGNED__', 'Unassigned', unassignedCount]);
    const joinDateOptions = Array.from(joinDateCounts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
    const initialTab = opts.initialTab === 'existing' ? 'existing' : 'create';
    const modal = document.createElement('div');
    modal.id = 'NCU-add-branch-stu-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
    modal.innerHTML = `
      <div class="ds-card" style="max-width:560px;width:100%;max-height:90vh;overflow-y:auto;padding:18px 20px;border-radius:16px;border:1px solid var(--ds-border);box-shadow:0 24px 60px rgba(0,0,0,0.45);display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Add Student to ${escapeHtml(br.name)}</h3>
            <p style="font-size:11.5px;color:var(--ds-text-muted);margin:3px 0 0;">Create a new student OR add previously registered students (keeps them in their home branch with separate branch fees &amp; attendance).</p>
          </div>
          <button type="button" id="br-stu-close" class="ds-btn ds-btn-secondary ds-btn-sm" aria-label="Close modal">${Icon('x', { size: 15 })}</button>
        </div>

        <div style="display:flex;gap:6px;padding:4px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
          <button type="button" class="br-stu-tab ds-btn ds-btn-sm" data-tab="create" style="flex:1;justify-content:center;font-weight:700;background:${initialTab === 'create' ? 'var(--ds-surface)' : 'transparent'};color:${initialTab === 'create' ? 'var(--ds-text)' : 'var(--ds-text-muted)'};border-color:${initialTab === 'create' ? 'var(--ds-border)' : 'transparent'};">
            + New Student
          </button>
          <button type="button" class="br-stu-tab ds-btn ds-btn-sm" data-tab="existing" style="flex:1;justify-content:center;font-weight:700;background:${initialTab === 'existing' ? 'var(--ds-surface)' : 'transparent'};color:${initialTab === 'existing' ? 'var(--ds-text)' : 'var(--ds-text-muted)'};border-color:${initialTab === 'existing' ? 'var(--ds-border)' : 'transparent'};">
            Previous Students (${existingCandidates.length})
          </button>
        </div>

        <div id="br-stu-panel-existing" style="display:${initialTab === 'existing' ? 'flex' : 'none'};flex-direction:column;gap:10px;">
          <div style="padding:8px 10px;border-radius:10px;background:rgba(16,185,129,0.09);border:1px solid rgba(16,185,129,0.3);font-size:11.5px;color:#047857;font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span>Adding keeps the student in their home branch. <strong>${escapeHtml(br.name)}</strong> gets its own separate fee &amp; attendance.</span>
            <button type="button" id="br-ex-stu-merge-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:26px;font-size:10.5px;padding:0 9px;">${Icon('layers', { size: 12 })}<span>Merge Duplicates</span></button>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <input type="text" id="br-ex-stu-search" class="ds-input" placeholder="Search by name, phone, student ID, or old branch..." style="flex:1;min-width:180px;height:36px;font-size:12.5px;" />
            <button type="button" id="br-ex-stu-all" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:36px;">Select All</button>
            <button type="button" id="br-ex-stu-none" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:36px;">Clear</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <select id="br-ex-stu-branch-filter" class="ds-select" aria-label="Filter previous students by branch" style="height:34px;font-size:12px;">
              <option value="ALL">All Branches (${existingCandidates.length})</option>
              ${branchFilterOptions.map(([bId, bLbl, cnt]) => `<option value="${escapeHtml(bId)}">${escapeHtml(bLbl)} (${cnt})</option>`).join('')}
            </select>
            <select id="br-ex-stu-date-filter" class="ds-select ds-num" aria-label="Filter previous students by joined date" style="height:34px;font-size:12px;">
              <option value="ALL">All Joined Dates</option>
              ${joinDateOptions.map(([jd, cnt]) => `<option value="${escapeHtml(jd)}">Joined ${escapeHtml(jd)} (${cnt})</option>`).join('')}
            </select>
          </div>
          ${existingCandidates.length === 0 ? `
            <div style="padding:20px;text-align:center;color:var(--ds-text-muted);font-size:12.5px;border:1px dashed var(--ds-border);border-radius:12px;">
              No students from other branches are available to move right now. Switch to <b>+ New Student</b> to add one.
            </div>
          ` : `
            <div id="br-ex-stu-list" style="display:flex;flex-direction:column;gap:6px;max-height:290px;overflow-y:auto;">
              ${existingCandidates.map(s => {
                const bLbl = String(s.branchName || 'Unassigned').trim() || 'Unassigned';
                const bIds = getStudentBranchIds(s);
                const bIdsToken = bIds.length > 0 ? bIds.join('|') : '__UNASSIGNED__';
                const jd = getCandJoinDate(s);
                return `
                  <label class="br-ex-stu-row" data-branch="${escapeHtml(bLbl)}" data-branch-ids="${escapeHtml(bIdsToken)}" data-joined="${escapeHtml(jd)}" data-search="${escapeHtml(`${s.name || ''} ${s.studentNo || ''} ${s.phone || ''} ${s.parentPhone || ''} ${bLbl} ${jd}`.toLowerCase())}" style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;border:1px solid var(--ds-border);background:var(--ds-surface-2);cursor:pointer;">
                    <input type="checkbox" class="br-ex-stu-chk" value="${escapeHtml(s.id)}" style="width:16px;height:16px;flex-shrink:0;" />
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:13px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name || 'Student')}</div>
                      <div class="ds-caption ds-num" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.studentNo || 'NCU')} · ${escapeHtml(s.phone || s.parentPhone || 'No phone')} · NCU ${Number(s.rating) || 1200}${jd ? ` · Joined ${escapeHtml(jd)}` : ''}</div>
                    </div>
                    <span class="ds-badge neutral" style="font-size:10px;flex-shrink:0;">${escapeHtml(bLbl)}</span>
                  </label>
                `;
              }).join('')}
              <div id="br-ex-stu-empty" style="display:none;padding:18px;text-align:center;color:var(--ds-text-muted);font-size:12px;border:1px dashed var(--ds-border);border-radius:12px;">
                No students match your search, branch, or joined date filter.
              </div>
            </div>
          `}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--ds-border);flex-wrap:wrap;">
            <span id="br-ex-stu-count" class="ds-caption" style="font-weight:700;">0 selected · Kept in home branch</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="br-ex-stu-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
              <button type="button" id="br-ex-stu-move-perm-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:var(--ds-danger);border-color:rgba(239,68,68,0.35);font-size:11px;" title="Transfer permanently out of their old branch" ${existingCandidates.length === 0 ? 'disabled' : ''}>Move Only</button>
              <button type="button" id="br-ex-stu-transfer-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;" ${existingCandidates.length === 0 ? 'disabled' : ''}>Add Selected to Branch</button>
            </div>
          </div>
        </div>

        <form id="br-stu-form" style="display:${initialTab === 'create' ? 'flex' : 'none'};flex-direction:column;gap:10px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Student Full Name *</label>
              <input id="br-stu-name" class="ds-input" required placeholder="e.g. Ayaan Mohamed" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Contact / WhatsApp *</label>
              <input id="br-stu-phone" class="ds-input ds-num" required placeholder="0771234567" />
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Hours / Day (Default 2h)</label>
              <input id="br-stu-hours" type="number" min="0.5" max="12" step="0.5" value="2" class="ds-input ds-num" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Joined / Enrolled Date</label>
              <input id="br-stu-enrolled" type="date" value="${escapeHtml(new Date().toISOString().slice(0, 10))}" class="ds-input ds-num" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Batch / Level</label>
              <select id="br-stu-batch" class="ds-select">
                <option value="Beginner / Foundation">Beginner / Foundation</option>
                <option value="Intermediate / FIDE Rated">Intermediate / FIDE Rated</option>
                <option value="Advanced / Master Squad">Advanced / Master Squad</option>
              </select>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Monthly Fee (LKR)</label>
              <input id="br-stu-fee" type="number" min="0" value="${br.defaultStudentFeeLkr !== undefined && br.defaultStudentFeeLkr !== null ? Math.max(0, Number(br.defaultStudentFeeLkr) || 0) : 0}" class="ds-input ds-num" />
            </div>
          </div>
          <div style="padding:8px 10px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
            <div class="ds-caption" style="font-weight:700;color:var(--ds-text);margin-bottom:6px;">Optional: Add Previous Fee Months</div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <input type="month" id="br-stu-prev-picker" class="ds-input" style="flex:1;min-width:140px;" />
              <button type="button" id="br-stu-prev-add" class="ds-btn ds-btn-secondary ds-btn-sm">+ Add Month</button>
            </div>
            <div id="br-stu-prev-list" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;"></div>
            <input type="hidden" id="br-stu-prev-val" value="[]" />
          </div>
          <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11.5px;font-weight:700;color:var(--ds-text);">Optional Student Portal Login (Email &amp; Password / Google)</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:3px;">Student Login Email</label>
                <input id="br-stu-email" type="email" class="ds-input" placeholder="student@gmail.com" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;margin-bottom:3px;">Portal Password (min 8 chars)</label>
                <input id="br-stu-pwd" type="password" class="ds-input" placeholder="Optional if Google enabled" />
              </div>
            </div>
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;color:var(--ds-text-muted);">
              <input type="checkbox" id="br-stu-google" checked />
              <span>Allow Google Sign-In for this student email</span>
            </label>
          </div>
          <div id="br-stu-err" style="display:none;padding:8px 10px;border-radius:8px;background:var(--ds-danger-bg);color:var(--ds-danger);font-size:12px;"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid var(--ds-border);">
            <button type="button" id="br-stu-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
            <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;">Save Student to Branch</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.remove();
    modal.querySelector('#br-stu-close')?.addEventListener('click', closeModal);
    modal.querySelector('#br-stu-cancel')?.addEventListener('click', closeModal);
    modal.querySelector('#br-ex-stu-cancel')?.addEventListener('click', closeModal);
    bindSafeBackdropClose(modal, closeModal);

    modal.querySelectorAll('.br-stu-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const isExisting = tabBtn.dataset.tab === 'existing';
        modal.querySelector('#br-stu-panel-existing').style.display = isExisting ? 'flex' : 'none';
        modal.querySelector('#br-stu-form').style.display = isExisting ? 'none' : 'flex';
        modal.querySelectorAll('.br-stu-tab').forEach(b => {
          const act = b === tabBtn;
          b.style.background = act ? 'var(--ds-surface)' : 'transparent';
          b.style.color = act ? 'var(--ds-text)' : 'var(--ds-text-muted)';
          b.style.borderColor = act ? 'var(--ds-border)' : 'transparent';
        });
      });
    });

    const updateExStuCount = () => {
      const cnt = modal.querySelectorAll('.br-ex-stu-chk:checked').length;
      const visibleCnt = Array.from(modal.querySelectorAll('.br-ex-stu-row')).filter(r => r.style.display !== 'none').length;
      const lbl = modal.querySelector('#br-ex-stu-count');
      if (lbl) lbl.textContent = `${cnt} selected · Showing ${visibleCnt} of ${existingCandidates.length}`;
      const addBtn = modal.querySelector('#br-ex-stu-transfer-btn');
      if (addBtn) addBtn.textContent = cnt > 0 ? `Add ${cnt} Student${cnt === 1 ? '' : 's'} (Keep Home)` : 'Add Selected to Branch';
    };
    const applyExStuFilters = () => {
      const q = String(modal.querySelector('#br-ex-stu-search')?.value || '').trim().toLowerCase();
      const brFilt = modal.querySelector('#br-ex-stu-branch-filter')?.value || 'ALL';
      const dtFilt = modal.querySelector('#br-ex-stu-date-filter')?.value || 'ALL';
      let shown = 0;
      modal.querySelectorAll('.br-ex-stu-row').forEach(row => {
        const matchQ = !q || (row.dataset.search || '').includes(q);
        const rowBrIds = (row.dataset.branchIds || '').split('|');
        const matchBr = brFilt === 'ALL' || rowBrIds.includes(brFilt);
        const matchDt = dtFilt === 'ALL' || (row.dataset.joined || '') === dtFilt;
        const show = matchQ && matchBr && matchDt;
        row.style.display = show ? 'flex' : 'none';
        if (show) shown++;
      });
      const emptyEl = modal.querySelector('#br-ex-stu-empty');
      if (emptyEl) emptyEl.style.display = shown === 0 ? 'block' : 'none';
      updateExStuCount();
    };
    modal.querySelector('#br-ex-stu-search')?.addEventListener('input', applyExStuFilters);
    modal.querySelector('#br-ex-stu-branch-filter')?.addEventListener('change', applyExStuFilters);
    modal.querySelector('#br-ex-stu-date-filter')?.addEventListener('change', applyExStuFilters);
    applyExStuFilters();
    modal.querySelectorAll('.br-ex-stu-chk').forEach(cb => cb.addEventListener('change', updateExStuCount));
    modal.querySelector('#br-ex-stu-all')?.addEventListener('click', () => {
      modal.querySelectorAll('.br-ex-stu-row').forEach(row => {
        if (row.style.display !== 'none') {
          const cb = row.querySelector('.br-ex-stu-chk');
          if (cb) cb.checked = true;
        }
      });
      updateExStuCount();
    });
    modal.querySelector('#br-ex-stu-none')?.addEventListener('click', () => {
      modal.querySelectorAll('.br-ex-stu-chk').forEach(cb => { cb.checked = false; });
      updateExStuCount();
    });
    modal.querySelector('#br-ex-stu-merge-btn')?.addEventListener('click', () => {
      closeModal();
      openMergeStudentsModal(store, { onMerged: () => renderBranchesCoachesView(container) });
    });
    // PRIMARY: Enroll / Add student to this branch while KEEPING them in their home branch (separate fee & attendance!)
    modal.querySelector('#br-ex-stu-transfer-btn')?.addEventListener('click', () => {
      const selectedIds = Array.from(modal.querySelectorAll('.br-ex-stu-chk:checked')).map(cb => cb.value);
      if (selectedIds.length === 0) {
        return showToast('Select at least one previous student to add.', 'warning');
      }
      let added = 0;
      selectedIds.forEach(sid => {
        if (store.enrollStudentInBranch?.(sid, br.id)) added++;
      });
      closeModal();
      selectedBranchId = br.id;
      showToast(`Added ${added} student${added === 1 ? '' : 's'} to ${br.name} (kept in their home branch with separate fee & attendance)!`, 'success');
      renderBranchesCoachesView(container);
    });
    // SECONDARY: Permanent move (explicit confirmation)
    modal.querySelector('#br-ex-stu-move-perm-btn')?.addEventListener('click', () => {
      const selectedIds = Array.from(modal.querySelectorAll('.br-ex-stu-chk:checked')).map(cb => cb.value);
      if (selectedIds.length === 0) {
        return showToast('Select at least one student to move permanently.', 'warning');
      }
      if (!confirm(`Permanently MOVE ${selectedIds.length} student${selectedIds.length === 1 ? '' : 's'} out of their old branch into ${br.name}?\n\nTip: Click Cancel and use "Add Selected to Branch" instead if they still belong to their original branch.`)) return;
      let moved = 0;
      selectedIds.forEach(sid => {
        const sObj = (store.customers || []).find(x => String(x.id) === String(sid));
        if (sObj && String(sObj.branchId || '') !== brIdStr) {
          store.saveStudent({ ...sObj, branchId: br.id, branchName: br.name });
          moved++;
        }
      });
      if (moved > 0) {
        store.syncAllBranchCoachesToStudents?.(br.id);
        store.syncAllBranchStudentsToSchedules?.(br.id);
        store.recalculateAllStudentAttendancePercentages?.();
      }
      closeModal();
      selectedBranchId = br.id;
      showToast(`Moved ${moved} student${moved === 1 ? '' : 's'} permanently into ${br.name}.`, 'info');
      renderBranchesCoachesView(container);
    });

    const prevValInp = modal.querySelector('#br-stu-prev-val');
    const prevListEl = modal.querySelector('#br-stu-prev-list');
    const prevPickerEl = modal.querySelector('#br-stu-prev-picker');
    const renderBrPrevChips = (arr) => {
      const clean = Array.from(new Set(arr.filter(m => /^\d{4}-\d{2}$/.test(String(m))))).sort();
      if (prevValInp) prevValInp.value = JSON.stringify(clean);
      if (prevListEl) {
        prevListEl.innerHTML = clean.map(ym => `
          <span class="ds-badge neutral" style="gap:5px;">
            <span>${escapeHtml(formatYmLabel(ym))}</span>
            <button type="button" class="br-stu-prev-del" data-ym="${escapeHtml(ym)}" style="border:none;background:none;color:var(--ds-danger);cursor:pointer;padding:0;font-weight:800;">&times;</button>
          </span>
        `).join('');
        prevListEl.querySelectorAll('.br-stu-prev-del').forEach(b => {
          b.onclick = () => renderBrPrevChips(clean.filter(x => x !== b.dataset.ym));
        });
      }
    };
    modal.querySelector('#br-stu-prev-add')?.addEventListener('click', () => {
      const val = prevPickerEl?.value || '';
      if (!/^\d{4}-\d{2}$/.test(val)) return showToast('Pick a valid previous month.', 'error');
      try {
        const cur = JSON.parse(prevValInp?.value || '[]');
        renderBrPrevChips([...(Array.isArray(cur) ? cur : []), val]);
        if (prevPickerEl) prevPickerEl.value = '';
      } catch (_) {}
    });

    let pendingCreatedStudentId = '';
    let isBrStuSubmitting = false;
    modal.querySelector('#br-stu-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (isBrStuSubmitting) return;
      const errEl = modal.querySelector('#br-stu-err');
      const submitBtn = modal.querySelector('#br-stu-form button[type="submit"]');
      const origBtnText = submitBtn ? submitBtn.textContent : '';
      if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
      const name = modal.querySelector('#br-stu-name')?.value?.trim() || '';
      const rawPhone = modal.querySelector('#br-stu-phone')?.value?.trim() || '';
      const cleanPhone = rawPhone.replace(/[^\d+]/g, '');
      const hoursPerDay = Math.max(0.5, Number(modal.querySelector('#br-stu-hours')?.value) || 2);
      const enrolledDate = modal.querySelector('#br-stu-enrolled')?.value || new Date().toISOString().slice(0, 10);
      let addedFeeMonths = [];
      try {
        const p = JSON.parse(modal.querySelector('#br-stu-prev-val')?.value || '[]');
        if (Array.isArray(p)) addedFeeMonths = p;
      } catch (_) {}
      const batch = modal.querySelector('#br-stu-batch')?.value || 'Beginner / Foundation';
      const rawFeeVal = modal.querySelector('#br-stu-fee')?.value;
      const monthlyFee = rawFeeVal !== undefined && rawFeeVal !== ''
        ? Math.max(0, Number(rawFeeVal) || 0)
        : Math.max(0, Number(br.defaultStudentFeeLkr ?? 0) || 0);
      const email = (modal.querySelector('#br-stu-email')?.value?.trim() || '').toLowerCase();
      const password = modal.querySelector('#br-stu-pwd')?.value?.trim() || '';
      const allowGoogle = Boolean(modal.querySelector('#br-stu-google')?.checked);

      if (!name || !cleanPhone) {
        if (errEl) { errEl.style.display = 'block'; errEl.textContent = 'Name and phone number are required.'; }
        return;
      }

      isBrStuSubmitting = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Saving...'; }

      try {
        const saved = store.saveStudent({
          id: pendingCreatedStudentId || undefined,
          name,
          phone: cleanPhone,
          parentPhone: cleanPhone,
          whatsappPhone: cleanPhone,
          attendancePct: 0,
          hoursPerDay,
          enrolledDate,
          addedFeeMonths,
          batch,
          monthlyFee,
          branchId: br.id,
          branchName: br.name,
          email,
          portalEnabled: Boolean(email),
          portalAllowGoogle: allowGoogle
        });
        if (!saved) return;
        pendingCreatedStudentId = saved.id;

        if (email) {
          try {
            await store.syncStudentPortalAccount(saved, {
              portalEnabled: true,
              password,
              allowGoogle
            });
          } catch (portalErr) {
            if (errEl) {
              errEl.style.display = 'block';
              errEl.textContent = `Student saved to ${br.name} (fixing & clicking Save again will update this same student — no duplicate will be created). Portal login error: ${portalErr.message}`;
            }
            return;
          }
        }

        if (activeSubTab === 'attendance' && Array.isArray(store.classSchedules) && typeof store.saveClassSchedule === 'function') {
          const branchScheds = store.classSchedules.filter(c =>
            !c.isSpecialClass && c.classType !== 'special' &&
            (c.branchId === br.id || (c.branchName && c.branchName.trim().toLowerCase() === br.name.trim().toLowerCase()))
          );
          branchScheds.forEach(cs => {
            const curIds = Array.isArray(cs.studentIds) ? cs.studentIds : [];
            if (!curIds.includes(saved.id)) {
              store.saveClassSchedule({
                ...cs,
                studentIds: Array.from(new Set([...curIds, saved.id]))
              });
            }
          });
        }

        closeModal();
        selectedBranchId = br.id;
        showToast(`Added "${saved.name}" globally to ${br.name} & all scheduled classes!`, 'success');
        renderBranchesCoachesView(container);
      } finally {
        isBrStuSubmitting = false;
        if (submitBtn && submitBtn.isConnected) {
          submitBtn.disabled = false;
          submitBtn.textContent = origBtnText || 'Add Student';
        }
      }
    });
  };

  const openAssignCoachToBranchModal = (targetBranch) => {
    const br = targetBranch || activeBranch || branches[0];
    if (!br) return;
    document.getElementById('br-assign-coach-modal')?.remove();
    const curCoaches = Array.isArray(store.coaches) ? store.coaches : [];
    const assignedInBranch = new Set(getCoachesForBranch(curCoaches, br).map(c => String(c.id)));
    const availableNcuCoaches = curCoaches.filter(c => c && !assignedInBranch.has(String(c.id)));
    const modal = document.createElement('div');
    modal.id = 'br-assign-coach-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
    modal.innerHTML = `
      <div class="ds-card" role="dialog" aria-modal="true" aria-label="Add or Assign Coach to Branch" style="width:100%;max-width:540px;max-height:90vh;overflow-y:auto;padding:18px 20px;border-radius:18px;box-shadow:0 24px 64px rgba(0,0,0,0.35);display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
          <div>
            <h3 style="margin:0;font-size:15.5px;font-weight:800;color:var(--ds-text);">Add / Assign Coach — ${escapeHtml(br.name)}</h3>
            <div class="ds-caption" style="margin-top:2px;">Assign previously available NCU coaches (multi-select or 1-click) or create a new coach.</div>
          </div>
          <button type="button" id="br-ac-close" class="ds-btn ds-btn-secondary ds-btn-sm" aria-label="Close">${Icon('x', { size: 15 })}</button>
        </div>

        <div style="display:flex;gap:6px;padding:4px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
          <button type="button" class="br-ac-tab ds-btn ds-btn-sm" data-tab="existing" style="flex:1;justify-content:center;font-weight:700;background:var(--ds-surface);color:var(--ds-text);border-color:var(--ds-border);">
            Available Coaches (${availableNcuCoaches.length})
          </button>
          <button type="button" class="br-ac-tab ds-btn ds-btn-sm" data-tab="create" style="flex:1;justify-content:center;font-weight:700;background:transparent;color:var(--ds-text-muted);border-color:transparent;">
            + Create New Coach
          </button>
        </div>

        <!-- TAB 1: ASSIGN EXISTING NCU COACH -->
        <div id="br-ac-panel-existing" style="display:flex;flex-direction:column;gap:10px;">
          <input type="text" id="br-ac-search" class="ds-input" placeholder="Search NCU coaches by name, title, or post..." style="height:36px;font-size:12.5px;" />
          ${availableNcuCoaches.length === 0 ? `
            <div style="padding:18px;text-align:center;color:var(--ds-text-muted);font-size:12.5px;border:1px dashed var(--ds-border);border-radius:12px;">
              All existing NCU coaches are already assigned to this branch. Switch to <b>Create New Coach</b> to add someone new.
            </div>
          ` : `
            <div id="br-ac-list" style="display:flex;flex-direction:column;gap:8px;max-height:300px;overflow-y:auto;">
              ${availableNcuCoaches.map(c => `
                <div class="br-ac-row" data-search="${escapeHtml(`${c.name} ${c.post || ''} ${c.fideTitle || ''} ${c.branchName || ''}`.toLowerCase())}" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:12px;border:1px solid var(--ds-border);background:var(--ds-surface-2);">
                  <label style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;cursor:pointer;">
                    <input type="checkbox" class="br-ac-chk" value="${escapeHtml(c.id)}" style="width:15px;height:15px;flex-shrink:0;" />
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:13px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</div>
                      <div class="ds-caption" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.post || 'FIDE Coach')}${c.fideTitle ? ` · ${escapeHtml(c.fideTitle)}` : ''}${c.branchName ? ` · ${escapeHtml(c.branchName)}` : ''}</div>
                    </div>
                  </label>
                  <button type="button" class="br-ac-assign-btn ds-btn ds-btn-secondary ds-btn-sm" data-coach-id="${escapeHtml(c.id)}" style="flex-shrink:0;font-weight:700;">
                    + Assign
                  </button>
                </div>
              `).join('')}
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;border-top:1px solid var(--ds-border);">
              <button type="button" id="br-ac-assign-selected" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;">Assign Selected Coaches</button>
            </div>
          `}
        </div>

        <!-- TAB 2: CREATE NEW COACH -->
        <div id="br-ac-panel-create" style="display:none;flex-direction:column;gap:10px;">
          ${isBranchAdminUser ? `
            <div style="padding:9px 11px;border-radius:10px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.35);color:#b45309;font-size:11.5px;font-weight:600;">
              Please double-check details before saving. After creation, only a Super Admin can edit or delete coach profiles.
            </div>
          ` : ''}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div style="grid-column:span 2;">
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Full Name *</label>
              <input type="text" id="br-nc-name" class="ds-input" placeholder="e.g. AFM A.R. Abdul Althaf" style="height:36px;font-size:12.5px;" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Gmail / Email (for Portal Login)</label>
              <input type="email" id="br-nc-email" class="ds-input" placeholder="coach@gmail.com" style="height:36px;font-size:12.5px;" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Phone / WhatsApp</label>
              <input type="tel" id="br-nc-phone" class="ds-input" placeholder="07X XXX XXXX" style="height:36px;font-size:12.5px;" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Post / Role</label>
              <select id="br-nc-post" class="ds-select" style="height:36px;font-size:12.5px;">
                <option value="FIDE Coach">FIDE Coach</option>
                <option value="Head Coach">Head Coach</option>
                <option value="Senior Coach">Senior Coach</option>
                <option value="Assistant Coach">Assistant Coach</option>
                <option value="Chief Arbiter">Chief Arbiter</option>
              </select>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">FIDE Title</label>
              <select id="br-nc-title" class="ds-select" style="height:36px;font-size:12.5px;">
                <option value="FI (FIDE Instructor)">FI (FIDE Instructor)</option>
                <option value="NI (National Instructor)">NI (National Instructor)</option>
                <option value="ACM (Arena Candidate Master)">ACM (Arena Candidate Master)</option>
                <option value="AFM (Arena FIDE Master)">AFM (Arena FIDE Master)</option>
                <option value="AIM (Arena International Master)">AIM (Arena International Master)</option>
                <option value="AGM (Arena Grandmaster)">AGM (Arena Grandmaster)</option>
                <option value="CM (Candidate Master)">CM (Candidate Master)</option>
                <option value="FM (FIDE Master)">FM (FIDE Master)</option>
                <option value="IM (International Master)">IM (International Master)</option>
                <option value="GM (Grandmaster)">GM (Grandmaster)</option>
                <option value="None / Executive Official">None / Coach</option>
              </select>
            </div>
            <div style="grid-column:span 2;">
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:3px;">Specialization</label>
              <input type="text" id="br-nc-spec" class="ds-input" placeholder="e.g. Openings, Endgames & Youth Training" style="height:36px;font-size:12.5px;" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid var(--ds-border);">
            <button type="button" id="br-nc-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
            <button type="button" id="br-nc-save" class="ds-btn ds-btn-primary ds-btn-sm" style="font-weight:800;">Create &amp; Add to Branch</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const closeModal = () => modal.remove();
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    modal.querySelector('#br-ac-close')?.addEventListener('click', closeModal);
    modal.querySelector('#br-nc-cancel')?.addEventListener('click', closeModal);

    modal.querySelectorAll('.br-ac-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const isCreate = tabBtn.dataset.tab === 'create';
        modal.querySelector('#br-ac-panel-existing').style.display = isCreate ? 'none' : 'flex';
        modal.querySelector('#br-ac-panel-create').style.display = isCreate ? 'flex' : 'none';
        modal.querySelectorAll('.br-ac-tab').forEach(b => {
          const act = b === tabBtn;
          b.style.background = act ? 'var(--ds-surface)' : 'transparent';
          b.style.color = act ? 'var(--ds-text)' : 'var(--ds-text-muted)';
          b.style.borderColor = act ? 'var(--ds-border)' : 'transparent';
        });
      });
    });

    modal.querySelector('#br-ac-search')?.addEventListener('input', (e) => {
      const q = String(e.target.value || '').trim().toLowerCase();
      modal.querySelectorAll('.br-ac-row').forEach(row => {
        row.style.display = (!q || (row.dataset.search || '').includes(q)) ? 'flex' : 'none';
      });
    });

    modal.querySelectorAll('.br-ac-assign-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.coachId;
        if (!cid) return;
        const ok = store.assignCoachToBranch?.(br.id, cid);
        if (ok) {
          showToast(`Coach assigned to ${br.name}.`, 'success');
          closeModal();
          renderBranchesCoachesView(container);
        }
      });
    });

    modal.querySelector('#br-ac-assign-selected')?.addEventListener('click', () => {
      const ids = Array.from(modal.querySelectorAll('.br-ac-chk:checked')).map(cb => cb.value);
      if (ids.length === 0) return showToast('Select at least one coach to assign.', 'warning');
      let count = 0;
      ids.forEach(cid => { if (store.assignCoachToBranch?.(br.id, cid)) count++; });
      showToast(`Assigned ${count} coach${count === 1 ? '' : 'es'} to ${br.name}!`, 'success');
      closeModal();
      renderBranchesCoachesView(container);
    });

    modal.querySelector('#br-nc-save')?.addEventListener('click', () => {
      const name = modal.querySelector('#br-nc-name')?.value?.trim() || '';
      if (!name) {
        showToast('Please enter the coach full name.', 'warning');
        return;
      }
      const email = modal.querySelector('#br-nc-email')?.value?.trim() || '';
      const phone = modal.querySelector('#br-nc-phone')?.value?.trim() || '';
      const post = modal.querySelector('#br-nc-post')?.value || 'FIDE Coach';
      const fideTitle = modal.querySelector('#br-nc-title')?.value || 'FI (FIDE Instructor)';
      const specialization = modal.querySelector('#br-nc-spec')?.value?.trim() || 'Chess Coaching & Strategy';
      const created = store.saveCoach({
        name,
        email,
        phone,
        whatsapp: phone,
        post,
        fideTitle,
        specialization,
        branchId: br.id,
        branchName: br.name,
        baseSalary: 1000
      });
      if (created) {
        showToast(`Coach "${created.name}" created and added to ${br.name}.`, 'success');
        closeModal();
        renderBranchesCoachesView(container);
      }
    });
  };

  const openPostCreateBranchModal = (br) => {
    if (!br) return;
    document.getElementById('NCU-post-create-branch-modal')?.remove();
    const otherStuCount = (store.customers || []).filter(s => s && String(s.branchId || '') !== String(br.id)).length;
    const assignedCoaSet = new Set(getCoachesForBranch(store.coaches || [], br).map(c => String(c.id)));
    const availCoaCount = (store.coaches || []).filter(c => c && !assignedCoaSet.has(String(c.id))).length;
    const modal = document.createElement('div');
    modal.id = 'NCU-post-create-branch-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
    modal.innerHTML = `
      <div class="ds-card" style="max-width:480px;width:100%;padding:20px;border-radius:18px;box-shadow:0 24px 64px rgba(0,0,0,0.4);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
          <div>
            <span class="ds-badge success" style="font-size:10.5px;margin-bottom:6px;">Branch Created</span>
            <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">${escapeHtml(br.name)}</h3>
            <p class="ds-caption" style="margin:4px 0 0;">Set up your new branch by adding previous students or assigning available coaches right away.</p>
          </div>
          <button type="button" id="pcb-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" id="pcb-add-existing-stu" class="ds-btn ds-btn-primary" style="justify-content:space-between;padding:12px 14px;height:auto;">
            <span style="display:inline-flex;align-items:center;gap:8px;font-weight:800;">${Icon('users', { size: 16 })}<span>Add Previous Students</span></span>
            <span style="font-size:11.5px;opacity:0.85;">${otherStuCount} available →</span>
          </button>
          <button type="button" id="pcb-assign-existing-coa" class="ds-btn ds-btn-secondary" style="justify-content:space-between;padding:12px 14px;height:auto;border-color:rgba(124,58,237,0.45);color:#7c3aed;">
            <span style="display:inline-flex;align-items:center;gap:8px;font-weight:800;">${Icon('award', { size: 16 })}<span>Assign Available Coaches</span></span>
            <span style="font-size:11.5px;">${availCoaCount} available →</span>
          </button>
          <button type="button" id="pcb-add-new-stu" class="ds-btn ds-btn-secondary" style="justify-content:space-between;padding:12px 14px;height:auto;">
            <span style="display:inline-flex;align-items:center;gap:8px;font-weight:700;">${Icon('user-plus', { size: 16 })}<span>Create New Student</span></span>
            <span style="font-size:11.5px;color:var(--ds-text-muted);">Open form →</span>
          </button>
        </div>
        <div style="display:flex;justify-content:flex-end;padding-top:6px;border-top:1px solid var(--ds-border);">
          <button type="button" id="pcb-done" class="ds-btn ds-btn-secondary ds-btn-sm">Open Branch</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('#pcb-close').onclick = close;
    modal.querySelector('#pcb-done').onclick = close;
    bindSafeBackdropClose(modal, close);
    modal.querySelector('#pcb-add-existing-stu').onclick = () => { close(); openAddStudentToBranchModal(br, { initialTab: 'existing' }); };
    modal.querySelector('#pcb-assign-existing-coa').onclick = () => { close(); openAssignCoachToBranchModal(br); };
    modal.querySelector('#pcb-add-new-stu').onclick = () => { close(); openAddStudentToBranchModal(br, { initialTab: 'create' }); };
  };

  // Attendance tab handlers
  if (activeSubTab === 'attendance') {
    container.querySelector('#att-import-excel-btn')?.addEventListener('click', async () => {
      const m = await import('./StudentExcelImportModal.js');
      m.openStudentExcelImportModal(store, {
        defaultBranchId: activeBranch?.id || selectedBranchId || '',
        onImported: () => render()
      });
    });

    container.querySelector('#br-stu-export-month')?.addEventListener('change', (e) => {
      if (e.target.value) exportMonthYm = e.target.value;
    });
    container.querySelector('#br-export-stu-pdf-btn')?.addEventListener('click', async () => {
      const ym = container.querySelector('#br-stu-export-month')?.value || exportMonthYm;
      exportMonthYm = ym;
      const m = await import('../utils/academyExports.js');
      m.exportBranchMonthlyStudentAttendance(activeBranch, students, sessions, classSchedules, ym, 'pdf');
    });
    container.querySelector('#br-export-stu-xls-btn')?.addEventListener('click', async () => {
      const ym = container.querySelector('#br-stu-export-month')?.value || exportMonthYm;
      exportMonthYm = ym;
      const m = await import('../utils/academyExports.js');
      m.exportBranchMonthlyStudentAttendance(activeBranch, students, sessions, classSchedules, ym, 'excel');
    });
    container.querySelector('#br-coa-export-month')?.addEventListener('change', (e) => {
      if (e.target.value) exportMonthYm = e.target.value;
    });
    container.querySelector('#br-export-coa-pdf-btn')?.addEventListener('click', async () => {
      const ym = container.querySelector('#br-coa-export-month')?.value || exportMonthYm;
      exportMonthYm = ym;
      const m = await import('../utils/academyExports.js');
      m.exportBranchMonthlyCoachAttendance(activeBranch, coaches, coachLogs, classSchedules, ym, 'pdf');
    });
    container.querySelector('#br-export-coa-xls-btn')?.addEventListener('click', async () => {
      const ym = container.querySelector('#br-coa-export-month')?.value || exportMonthYm;
      exportMonthYm = ym;
      const m = await import('../utils/academyExports.js');
      m.exportBranchMonthlyCoachAttendance(activeBranch, coaches, coachLogs, classSchedules, ym, 'excel');
    });

    ['#att-add-stu-top-btn', '#att-add-stu-classes-btn', '#att-add-stu-table-btn', '#att-add-stu-empty-btn'].forEach(sel => {
      container.querySelector(sel)?.addEventListener('click', () => openAddStudentToBranchModal(activeBranch));
    });
    ['#att-add-existing-stu-btn', '#att-add-existing-stu-empty-btn'].forEach(sel => {
      container.querySelector(sel)?.addEventListener('click', () => openAddStudentToBranchModal(activeBranch, { initialTab: 'existing' }));
    });
    container.querySelector('#att-assign-existing-coa-empty-btn')?.addEventListener('click', () => openAssignCoachToBranchModal(activeBranch));
    container.querySelectorAll('.pk-branch-subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeBranchSection = btn.dataset.section || 'attendance';
        renderBranchesCoachesView(container);
      });
    });
    container.querySelectorAll('.br-coa-req-wa-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const c = coaches.find(x => String(x.id) === String(btn.dataset.coachId));
        if (!c) return;
        const globalSchedSel = container.querySelector('#br-coa-global-sched-sel');
        const globalOpt = globalSchedSel?.selectedOptions?.[0];
        const globalDateInp = container.querySelector('#br-coa-global-date-inp');
        const rawSchedId = globalSchedSel?.value || '';
        const dateVal = (rawSchedId && rawSchedId !== '__custom_date__' && globalOpt?.dataset?.date)
          ? globalOpt.dataset.date
          : (globalDateInp?.value || btn.dataset.date || selectedDate);
        const timeFrom = container.querySelector('#br-coa-global-from')?.value || globalOpt?.dataset?.from || '';
        const timeTo = container.querySelector('#br-coa-global-to')?.value || globalOpt?.dataset?.to || '';
        const teaches = container.querySelector('#br-coa-global-teach')?.value?.trim() || globalOpt?.dataset?.teaches || c.specialization || '';
        openCoachAttendanceRequestWhatsApp(c, {
          activeBranch,
          date: dateVal,
          timeFrom,
          timeTo,
          teaches,
          statusHint: btn.dataset.status || '',
          requestedBy: store.currentUser?.name || store.currentUser?.email || 'Branch Admin'
        });
        showToast(`WhatsApp attendance request opened for ${COACH_ATTENDANCE_REQUEST_WA_DISPLAY} with system link.`, 'success');
      });
    });

    container.querySelectorAll('.br-coa-wa-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const c = coaches.find(x => String(x.id) === String(btn.dataset.coachId));
        if (!c) return;
        const rawPhone = c.whatsapp || c.phone || '';
        if (!rawPhone) return showToast(`No phone / WhatsApp number saved for ${c.name}.`, 'warning');
        const msg = buildCoachAttendanceWhatsAppMessage(c, coachLogs, classSchedules, branches, {
          activeBranch,
          activeDate: btn.dataset.date || selectedDate,
          activeStatus: btn.dataset.status || ''
        });
        sendWhatsAppToStudent(rawPhone, msg);
      });
    });

    container.querySelectorAll('.br-coa-open-profile-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isBranchAdminUser) return;
        selectedCoachProfileId = btn.dataset.coachId || null;
        selectedCoachProfileScheduleId = selectedBranchCoachScheduleMap[selectedCoachProfileId] || '';
        activeSubTab = 'coaches';
        renderBranchesCoachesView(container);
      });
    });

    container.querySelector('#br-add-assign-coach-btn')?.addEventListener('click', () => {
      openAssignCoachToBranchModal(activeBranch);
    });
    container.querySelector('#br-coa-global-sched-sel')?.addEventListener('change', (e) => {
      const val = e.target.value || '';
      selectedBranchCoachScheduleMap.__global = val;
      if (val && val !== '__custom_date__') {
        const pickedOpt = e.target.selectedOptions?.[0];
        if (pickedOpt?.dataset?.date) selectedDate = pickedOpt.dataset.date;
      }
      renderBranchesCoachesView(container);
    });
    container.querySelector('#br-coa-global-date-inp')?.addEventListener('change', (e) => {
      if (e.target.value) {
        selectedDate = e.target.value;
        const brScheds = (classSchedules || []).filter(s => s && activeBranch && String(s.branchId) === String(activeBranch.id) && s.date === selectedDate);
        selectedBranchCoachScheduleMap.__global = brScheds[0]?.id ? String(brScheds[0].id) : '__custom_date__';
      }
      renderBranchesCoachesView(container);
    });
    container.querySelectorAll('.br-coa-sched-sel').forEach(sel => {
      sel.addEventListener('change', () => {
        const cid = sel.dataset.coachId;
        if (cid) selectedBranchCoachScheduleMap[cid] = sel.value;
        renderBranchesCoachesView(container);
      });
    });
    container.querySelectorAll('.br-coa-act-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!canMarkCoachAttendance) {
          showToast(`Only Super Admin (${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}) can mark coach attendance. Tap Request Attendance to message ${COACH_ATTENDANCE_REQUEST_WA_DISPLAY}.`, 'warning');
          return;
        }
        const row = btn.closest('.br-coa-att-row');
        const coachId = btn.dataset.coachId;
        const cObj = coaches.find(x => x.id === coachId);
        if (!row || !cObj) return;
        const globalSchedSel = container.querySelector('#br-coa-global-sched-sel');
        const globalOpt = globalSchedSel?.selectedOptions?.[0];
        const globalDateInp = container.querySelector('#br-coa-global-date-inp');
        const rawSchedId = globalSchedSel?.value || '';
        const schedId = rawSchedId === '__custom_date__' ? '' : rawSchedId;
        const dateVal = (rawSchedId && rawSchedId !== '__custom_date__' && globalOpt?.dataset?.date)
          ? globalOpt.dataset.date
          : (globalDateInp?.value || selectedDate);
        const timeFrom = container.querySelector('#br-coa-global-from')?.value || globalOpt?.dataset?.from || '16:00';
        const timeTo = container.querySelector('#br-coa-global-to')?.value || globalOpt?.dataset?.to || '18:00';
        const teaches = container.querySelector('#br-coa-global-teach')?.value?.trim() || globalOpt?.dataset?.teaches || cObj.specialization || 'Chess Coaching';
        const status = btn.dataset.status || 'Present';
        if (rawSchedId) selectedBranchCoachScheduleMap.__global = rawSchedId;
        btn.disabled = true;
        const saved = store.saveCoachAttendance({
          id: btn.dataset.logId || undefined,
          scheduleId: schedId,
          coachId: cObj.id,
          coachName: cObj.name,
          post: cObj.post,
          branchId: activeBranch?.id || cObj.branchId || '',
          branchName: activeBranch?.name || cObj.branchName || 'Nintavur Chess Union HQ',
          date: dateVal,
          timeFrom,
          timeTo,
          teaches,
          status
        });
        if (!saved) {
          btn.disabled = false;
          showToast('Only a Super Admin can mark attendance for a Branch Admin.', 'warning');
          return;
        }
        let syncRes = { ok: true };
        try {
          if (saved._cloudSyncPromise) syncRes = (await saved._cloudSyncPromise) || { ok: true };
        } catch (err) {
          syncRes = { ok: false, error: err?.message || 'Cloud sync failed' };
        }
        if (syncRes && syncRes.ok === false) {
          showToast(`FAILED to save ${cObj.name} to Cloud D1 (${syncRes.error || 'Sync error'}). Refreshing won't keep it — please tap again.`, 'error');
        } else {
          const statusNote = status === 'Half Day'
            ? ` — 50% Rate (Rs. ${Number(saved.earnedAmountLkr || 0).toLocaleString()})`
            : (status === 'Present (Unpaid)' ? ' — Unpaid (Rs. 0 Salary)' : '');
          showToast(`Marked ${cObj.name} ${status}${statusNote} (${dateVal} · ${timeFrom}–${timeTo})`, status === 'Absent' || status === 'Present (Unpaid)' ? 'info' : 'success');
        }
        renderBranchesCoachesView(container);
      });
    });
    container.querySelectorAll('.br-coa-penalty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!canMarkCoachAttendance) {
          showToast(`Only Super Admin (${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}) can edit coach attendance penalties.`, 'warning');
          return;
        }
        const coachId = btn.dataset.coachId || '';
        const logId = btn.dataset.logId || '';
        const cObj = coaches.find(x => x && String(x.id) === String(coachId));
        if (!cObj) return;
        const globalSchedSel = container.querySelector('#br-coa-global-sched-sel');
        const globalOpt = globalSchedSel?.selectedOptions?.[0];
        const globalDateInp = container.querySelector('#br-coa-global-date-inp');
        const rawSchedId = globalSchedSel?.value || '';
        const schedId = rawSchedId === '__custom_date__' ? '' : rawSchedId;
        const dateVal = (rawSchedId && rawSchedId !== '__custom_date__' && globalOpt?.dataset?.date)
          ? globalOpt.dataset.date
          : (globalDateInp?.value || btn.dataset.date || selectedDate);
        const timeFrom = container.querySelector('#br-coa-global-from')?.value || globalOpt?.dataset?.from || '16:00';
        const timeTo = container.querySelector('#br-coa-global-to')?.value || globalOpt?.dataset?.to || '18:00';
        const teaches = container.querySelector('#br-coa-global-teach')?.value?.trim() || globalOpt?.dataset?.teaches || cObj.specialization || 'Chess Coaching';

        const existingLog = logId
          ? (Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs.find(x => x && String(x.id) === String(logId)) : null)
          : null;
        const brRate = Math.max(0, Number(getCoachDailyRateForBranch(activeBranch, cObj, String(dateVal).slice(0, 7))) || 0);
        const curStatus = existingLog?.status || 'Present';
        const baseRate = (existingLog && existingLog.dailyRateLkr !== undefined && existingLog.dailyRateLkr !== null && existingLog.dailyRateLkr !== '')
          ? Math.max(0, Number(existingLog.dailyRateLkr))
          : brRate;
        const grossDay = curStatus === 'Half Day' ? Math.round((baseRate / 2) * 100) / 100 : (curStatus === 'Absent' || curStatus === 'Present (Unpaid)' ? 0 : baseRate);
        const prevPen = Math.max(0, Number(existingLog?.penaltyAmountLkr) || 0);
        const prevReason = String(existingLog?.penaltyReason || '');

        if (curStatus === 'Absent' || curStatus === 'Present (Unpaid)') {
          showToast(`Cannot apply a day penalty while ${cObj.name} is marked ${curStatus} (Rs. 0). Mark P or H first.`, 'warning');
          return;
        }

        document.getElementById('br-coa-penalty-modal')?.remove();
        const modal = document.createElement('div');
        modal.id = 'br-coa-penalty-modal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.72);backdrop-filter:blur(7px);display:flex;align-items:center;justify-content:center;padding:14px;';
        const presets = ['Late Arrival', 'Early Departure', 'Missed Prep / Material', 'Uniform / Conduct', 'Incomplete Class'];
        modal.innerHTML = `
          <div class="ds-card" role="dialog" aria-modal="true" style="max-width:460px;width:100%;padding:0;overflow:hidden;border-radius:16px;border:1px solid var(--ds-border);">
            <div style="padding:14px 18px;border-bottom:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <h3 style="margin:0;font-size:15.5px;font-weight:800;">Day Penalty Deduction — ${escapeHtml(cObj.name)}</h3>
                <div class="ds-caption">${escapeHtml(activeBranch?.name || 'Academy')} · ${escapeHtml(dateVal)} · ${escapeHtml(teaches)}</div>
              </div>
              <button type="button" id="pen-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
            </div>
            <div style="padding:16px 18px;display:flex;flex-direction:column;gap:12px;">
              <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:12.5px;display:flex;justify-content:space-between;align-items:center;">
                <span>Day Pay (${escapeHtml(curStatus)}): <strong class="ds-num">Rs. ${grossDay.toLocaleString()}</strong></span>
                <span id="pen-preview-net" class="ds-num" style="font-weight:800;color:#10b981;">Final: Rs. ${Math.max(0, grossDay - prevPen).toLocaleString()}</span>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Penalty Amount to Deduct (LKR)</label>
                <input id="pen-amount" type="number" min="0" step="10" class="ds-input ds-num" value="${prevPen || ''}" placeholder="e.g. 200 or 500" style="width:100%;height:38px;font-weight:800;" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Reason (Visible to Coach in Their Profile)</label>
                <input id="pen-reason" type="text" maxlength="300" class="ds-input" value="${escapeHtml(prevReason)}" placeholder="Explain why money was deducted on this day..." style="width:100%;height:38px;" />
                <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
                  ${presets.map(p => `<button type="button" class="pen-preset-chip ds-btn ds-btn-secondary ds-btn-sm" data-reason="${escapeHtml(p)}" style="height:24px;padding:0 8px;font-size:10.5px;">${escapeHtml(p)}</button>`).join('')}
                </div>
              </div>
            </div>
            <div style="padding:12px 18px;border-top:1px solid var(--ds-border);background:var(--ds-surface-2);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              ${prevPen > 0 && existingLog
                ? `<button type="button" id="pen-remove" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#dc2626;border-color:rgba(239,68,68,0.4);">Remove Penalty</button>`
                : `<span></span>`}
              <div style="display:flex;gap:8px;">
                <button type="button" id="pen-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
                <button type="button" id="pen-save" class="ds-btn ds-btn-primary ds-btn-sm" style="background:#dc2626;border-color:#dc2626;">Save Penalty</button>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
        const close = () => modal.remove();
        modal.querySelector('#pen-close').onclick = close;
        modal.querySelector('#pen-cancel').onclick = close;
        modal.onclick = (ev) => { if (ev.target === modal) close(); };
        const amtInp = modal.querySelector('#pen-amount');
        const reasonInp = modal.querySelector('#pen-reason');
        const previewEl = modal.querySelector('#pen-preview-net');
        const updatePreview = () => {
          const val = Math.max(0, Number(amtInp?.value) || 0);
          const net = Math.max(0, grossDay - val);
          if (previewEl) {
            previewEl.textContent = `Final: Rs. ${net.toLocaleString()}`;
            previewEl.style.color = val > 0 ? '#f59e0b' : '#10b981';
          }
        };
        amtInp?.addEventListener('input', updatePreview);
        modal.querySelectorAll('.pen-preset-chip').forEach(chip => {
          chip.onclick = () => { if (reasonInp) reasonInp.value = chip.dataset.reason || ''; };
        });
        modal.querySelector('#pen-remove')?.addEventListener('click', async () => {
          if (!existingLog) return close();
          const res = store.setCoachAttendancePenalty?.(existingLog.id, { penaltyAmountLkr: 0, penaltyReason: '' });
          try { if (res?._cloudSyncPromise) await res._cloudSyncPromise; } catch (_) {}
          showToast(`Removed penalty for ${cObj.name} on ${dateVal}.`, 'success');
          close();
          renderBranchesCoachesView(container);
        });
        modal.querySelector('#pen-save')?.addEventListener('click', async (ev) => {
          const saveBtn = ev.currentTarget;
          const penAmt = Math.max(0, Number(amtInp?.value) || 0);
          const penReason = String(reasonInp?.value || '').trim();
          if (penAmt <= 0) {
            showToast('Enter a penalty amount greater than 0 (or click Remove Penalty).', 'warning');
            return;
          }
          if (!penReason) {
            showToast('Please enter a reason so the coach can see why this deduction happened.', 'warning');
            reasonInp?.focus();
            return;
          }
          saveBtn.disabled = true;
          let res = null;
          if (existingLog) {
            res = store.setCoachAttendancePenalty?.(existingLog.id, { penaltyAmountLkr: penAmt, penaltyReason: penReason });
          } else {
            res = store.saveCoachAttendance({
              scheduleId: schedId,
              coachId: cObj.id,
              coachName: cObj.name,
              post: cObj.post,
              branchId: activeBranch?.id || cObj.branchId || '',
              branchName: activeBranch?.name || cObj.branchName || 'Nintavur Chess Union HQ',
              date: dateVal,
              timeFrom,
              timeTo,
              teaches,
              status: 'Present',
              penaltyAmountLkr: penAmt,
              penaltyReason: penReason
            });
          }
          let syncRes = { ok: true };
          try {
            if (res?._cloudSyncPromise) syncRes = (await res._cloudSyncPromise) || { ok: true };
          } catch (err) {
            syncRes = { ok: false, error: err?.message || 'Cloud sync failed' };
          }
          if (syncRes && syncRes.ok === false) {
            showToast(`FAILED to save penalty to Cloud D1 (${syncRes.error || 'Sync error'}).`, 'error');
          } else {
            showToast(`Saved penalty −Rs. ${penAmt.toLocaleString()} for ${cObj.name} (${penReason}) — visible in coach profile!`, 'success');
          }
          close();
          renderBranchesCoachesView(container);
        });
      });
    });
    container.querySelector('#att-branch-select')?.addEventListener('change', (e) => {
      selectedBranchId = e.target.value;
      selectedBranchCoachScheduleMap.__global = '';
      selectedClassId = 'ALL';
      branchStudentSearch = '';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#att-back-to-classes')?.addEventListener('click', () => {
      activeBranchSection = 'classes';
      attendanceStep = 'classes';
      selectedClassId = 'ALL';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#att-open-general-students')?.addEventListener('click', () => {
      activeBranchSection = 'attendance';
      attendanceStep = 'students';
      selectedClassId = 'ALL';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#att-open-cal-from-classes')?.addEventListener('click', () => {
      container.querySelector('#att-date-picker-btn')?.click();
    });
    container.querySelector('#att-create-class-btn')?.addEventListener('click', () => {
      const existingModal = document.getElementById('NCU-create-class-modal');
      if (existingModal) existingModal.remove();

      const modal = document.createElement('div');
      modal.id = 'NCU-create-class-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.62);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
      const defaultCoach = coaches.find(c => c.branchId === activeBranch?.id || c.name === activeBranch?.headCoachName) || coaches[0] || {};
      modal.innerHTML = `
        <div class="ds-card" style="width:100%;max-width:520px;padding:20px;border-radius:16px;background:var(--ds-surface,#ffffff);border:1px solid var(--ds-border,#e2e8f0);box-shadow:0 24px 48px rgba(0,0,0,0.28);max-height:92vh;overflow-y:auto;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text,#0f172a);">Create Class — ${escapeHtml(activeBranch?.name || 'Branch')}</h3>
              <div style="font-size:12px;color:var(--ds-text-muted,#64748b);">Create a single class or a weekly recurring schedule (e.g. Every Saturday).</div>
            </div>
            <button type="button" id="cls-modal-close" class="ds-btn ds-btn-secondary ds-btn-sm" style="padding:4px 10px;">✕</button>
          </div>
          <form id="cls-create-form" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Class / Group Name *</label>
              <input type="text" id="cls-group-name" class="input" placeholder="e.g. Saturday Tactics & Endgame Batch" value="Saturday Chess Batch" required style="width:100%;height:36px;padding:0 10px;border-radius:8px;" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:6px;">Class Category</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--ds-border);border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;">
                  <input type="radio" name="cls-category" value="regular" checked />
                  <span>Regular Branch Class</span>
                </label>
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid rgba(139,92,246,0.45);background:rgba(139,92,246,0.08);border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;color:#7c3aed;">
                  <input type="radio" name="cls-category" value="special" />
                  <span>Special Class (Select Students)</span>
                </label>
              </div>
              <div class="ds-caption" style="margin-top:4px;">Special Classes count attendance ONLY for the students you manually select — other branch students' performance % won't drop.</div>
            </div>
            <div id="cls-special-students-box" style="display:none;padding:10px 12px;border-radius:10px;border:1px solid rgba(139,92,246,0.35);background:rgba(139,92,246,0.05);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                <span style="font-size:11.5px;font-weight:800;color:#7c3aed;">Select Students for Special Class (<span id="cls-special-sel-count">0</span>)</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" id="cls-spec-select-all" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:22px;padding:0 8px;font-size:10.5px;">Select All</button>
                  <button type="button" id="cls-spec-clear-all" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:22px;padding:0 8px;font-size:10.5px;">Clear</button>
                </div>
              </div>
              <input type="text" id="cls-spec-stu-search" class="ds-input" placeholder="Search student name or phone..." style="height:30px;font-size:12px;margin-bottom:6px;width:100%;" />
              <div id="cls-spec-stu-list" style="max-height:160px;overflow-y:auto;display:grid;grid-template-columns:1fr;gap:4px;">
                ${allBranchStudents.length === 0 ? `<div class="ds-caption">No students in this branch yet.</div>` : allBranchStudents.map(st => `
                  <label class="cls-spec-stu-item" data-name="${escapeHtml(String(st.name || '').toLowerCase())} ${escapeHtml(String(st.phone || st.parentPhone || ''))}" style="display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:6px;border:1px solid var(--ds-border);background:var(--ds-surface);cursor:pointer;font-size:12px;">
                    <input type="checkbox" class="cls-spec-stu-cb" value="${escapeHtml(st.id)}" />
                    <span style="font-weight:600;flex:1;color:var(--ds-text);">${escapeHtml(st.name)}</span>
                    <span class="ds-caption ds-num">${escapeHtml(st.studentNo || '')} · NCU ${Number(st.rating) || 1200}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
              <div>
                <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Coach</label>
                <select id="cls-coach-id" class="input" style="width:100%;height:36px;padding:0 8px;border-radius:8px;">
                  ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === defaultCoach.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Start Time</label>
                <input type="time" id="cls-start-time" class="input" value="09:00" required style="width:100%;height:36px;padding:0 8px;border-radius:8px;" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">End Time</label>
                <input type="time" id="cls-end-time" class="input" value="11:00" required style="width:100%;height:36px;padding:0 8px;border-radius:8px;" />
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:6px;">Schedule Type</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--ds-border);border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:600;">
                  <input type="radio" name="cls-mode" value="recurring" checked />
                  <span>Weekly Recurring (e.g. Every Sat)</span>
                </label>
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--ds-border);border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:600;">
                  <input type="radio" name="cls-mode" value="single" />
                  <span>Single Date Only</span>
                </label>
              </div>
            </div>
            <div id="cls-recurring-box" style="padding:10px 12px;border-radius:10px;border:1px solid var(--ds-border);background:rgba(37,99,235,0.05);display:flex;flex-direction:column;gap:10px;">
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--ds-text-muted);margin-bottom:6px;">Repeat Every:</label>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${[
                    { d: 6, lbl: 'Every Sat', chk: true },
                    { d: 0, lbl: 'Every Sun', chk: false },
                    { d: 1, lbl: 'Every Mon', chk: false },
                    { d: 2, lbl: 'Every Tue', chk: false },
                    { d: 3, lbl: 'Every Wed', chk: false },
                    { d: 4, lbl: 'Every Thu', chk: false },
                    { d: 5, lbl: 'Every Fri', chk: false }
                  ].map(item => `
                    <label style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;border:1px solid var(--ds-border);font-size:11.5px;font-weight:600;cursor:pointer;">
                      <input type="checkbox" class="cls-weekday-chk" value="${item.d}" ${item.chk ? 'checked' : ''} />
                      <span>${item.lbl}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Starting From</label>
                  <input type="date" id="cls-start-date" class="input" value="${escapeHtml(selectedDate)}" style="width:100%;height:34px;padding:0 8px;border-radius:8px;" />
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Generate For</label>
                  <select id="cls-weeks-count" class="input" style="width:100%;height:34px;padding:0 8px;border-radius:8px;">
                    <option value="4">4 Weeks (1 Month)</option>
                    <option value="8">8 Weeks (2 Months)</option>
                    <option value="12" selected>12 Weeks (3 Months)</option>
                    <option value="24">24 Weeks (6 Months)</option>
                  </select>
                </div>
              </div>
            </div>
            <div id="cls-single-box" style="display:none;">
              <label style="display:block;font-size:12px;font-weight:700;color:var(--ds-text-muted);margin-bottom:4px;">Class Date</label>
              <input type="date" id="cls-single-date" class="input" value="${escapeHtml(selectedDate)}" style="width:100%;height:36px;padding:0 10px;border-radius:8px;" />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
              <button type="button" id="cls-modal-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
              <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm" style="padding:0 16px;">Create Class(es)</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);

      const closeModal = () => modal.remove();
      modal.querySelector('#cls-modal-close')?.addEventListener('click', closeModal);
      modal.querySelector('#cls-modal-cancel')?.addEventListener('click', closeModal);
      bindSafeBackdropClose(modal, closeModal);

      const recBox = modal.querySelector('#cls-recurring-box');
      const sinBox = modal.querySelector('#cls-single-box');
      const specBox = modal.querySelector('#cls-special-students-box');
      const specCountEl = modal.querySelector('#cls-special-sel-count');
      const refreshSpecCount = () => {
        if (specCountEl) specCountEl.textContent = String(modal.querySelectorAll('.cls-spec-stu-cb:checked').length);
      };
      modal.querySelectorAll('.cls-spec-stu-cb').forEach(cb => {
        cb.addEventListener('change', refreshSpecCount);
      });
      modal.querySelector('#cls-spec-select-all')?.addEventListener('click', () => {
        modal.querySelectorAll('.cls-spec-stu-cb').forEach(cb => { cb.checked = true; });
        refreshSpecCount();
      });
      modal.querySelector('#cls-spec-clear-all')?.addEventListener('click', () => {
        modal.querySelectorAll('.cls-spec-stu-cb').forEach(cb => { cb.checked = false; });
        refreshSpecCount();
      });
      modal.querySelector('#cls-spec-stu-search')?.addEventListener('input', (ev) => {
        const sq = String(ev.target.value || '').trim().toLowerCase();
        modal.querySelectorAll('.cls-spec-stu-item').forEach(lbl => {
          lbl.style.display = (!sq || (lbl.dataset.name || '').includes(sq)) ? 'flex' : 'none';
        });
      });

      modal.querySelectorAll('input[name="cls-category"]').forEach(r => {
        r.addEventListener('change', () => {
          const isSpec = modal.querySelector('input[name="cls-category"]:checked')?.value === 'special';
          if (specBox) specBox.style.display = isSpec ? 'block' : 'none';
          const singleRadio = modal.querySelector('input[name="cls-mode"][value="single"]');
          const groupInput = modal.querySelector('#cls-group-name');
          if (isSpec) {
            if (singleRadio && !singleRadio.checked) {
              singleRadio.checked = true;
              if (recBox) recBox.style.display = 'none';
              if (sinBox) sinBox.style.display = 'block';
            }
            if (groupInput && groupInput.value === 'Saturday Chess Batch') {
              groupInput.value = 'Special Coaching Session';
            }
          }
        });
      });

      modal.querySelectorAll('input[name="cls-mode"]').forEach(r => {
        r.addEventListener('change', () => {
          const isRec = modal.querySelector('input[name="cls-mode"]:checked')?.value === 'recurring';
          if (recBox) recBox.style.display = isRec ? 'flex' : 'none';
          if (sinBox) sinBox.style.display = isRec ? 'none' : 'block';
        });
      });

      modal.querySelector('#cls-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const groupName = modal.querySelector('#cls-group-name')?.value?.trim() || 'Chess Class';
        const coachId = modal.querySelector('#cls-coach-id')?.value || '';
        const coachObj = coaches.find(c => c.id === coachId) || {};
        const startTime = modal.querySelector('#cls-start-time')?.value || '09:00';
        const endTime = modal.querySelector('#cls-end-time')?.value || '11:00';
        const mode = modal.querySelector('input[name="cls-mode"]:checked')?.value || 'recurring';
        const isSpecialClass = modal.querySelector('input[name="cls-category"]:checked')?.value === 'special';
        const manualStudentIds = Array.from(modal.querySelectorAll('.cls-spec-stu-cb:checked')).map(cb => cb.value);

        if (isSpecialClass && manualStudentIds.length === 0) {
          return showToast('Please select at least 1 student for this Special Class.', 'error');
        }

        let datesToCreate = [];
        if (mode === 'single') {
          const d = modal.querySelector('#cls-single-date')?.value || selectedDate;
          if (d) datesToCreate.push(d);
        } else {
          const days = Array.from(modal.querySelectorAll('.cls-weekday-chk:checked')).map(cb => Number(cb.value));
          if (days.length === 0) {
            showToast('Select at least one day of the week (e.g. Every Sat).', 'error');
            return;
          }
          const startStr = modal.querySelector('#cls-start-date')?.value || selectedDate;
          const weeks = Number(modal.querySelector('#cls-weeks-count')?.value || 12);
          const cur = new Date(startStr + 'T00:00:00');
          const totalDays = weeks * 7;
          for (let i = 0; i < totalDays; i++) {
            const d = new Date(cur);
            d.setDate(cur.getDate() + i);
            if (days.includes(d.getDay())) {
              const yyyy = d.getFullYear();
              const mm = String(d.getMonth() + 1).padStart(2, '0');
              const dd = String(d.getDate()).padStart(2, '0');
              datesToCreate.push(`${yyyy}-${mm}-${dd}`);
            }
          }
        }

        datesToCreate.forEach(dateStr => {
          store.saveClassSchedule({
            date: dateStr,
            startTime,
            endTime,
            branchId: activeBranch?.id || '',
            branchName: activeBranch?.name || 'Academy Branch',
            groupName,
            classType: isSpecialClass ? 'special' : 'regular',
            isSpecialClass,
            coachId: coachObj.id || '',
            coachName: coachObj.name || activeBranch?.headCoachName || 'Assigned Coach',
            studentIds: isSpecialClass ? manualStudentIds : allBranchStudents.map(s => s.id)
          });
        });

        closeModal();
        showToast(`Created ${datesToCreate.length} ${isSpecialClass ? 'Special ' : ''}${datesToCreate.length === 1 ? 'class' : 'classes'} for ${activeBranch?.name || 'branch'}!`, 'success');
        renderBranchesCoachesView(container);
      });
    });

    container.querySelector('#att-edit-special-students-btn')?.addEventListener('click', () => {
      if (!activeSchedule) return;
      document.getElementById('NCU-edit-special-stus-modal')?.remove();
      const selSet = new Set((activeSchedule.studentIds || []).map(String));
      const modal = document.createElement('div');
      modal.id = 'NCU-edit-special-stus-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
      modal.innerHTML = `
        <div class="ds-card" style="width:min(460px,100%);max-height:85vh;display:flex;flex-direction:column;padding:18px;border-radius:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <div>
              <h3 style="margin:0;font-size:15.5px;font-weight:800;">Special Class Students</h3>
              <div class="ds-caption">${escapeHtml(activeSchedule.groupName || 'Special Class')} (${escapeHtml(activeSchedule.date || selectedDate)})</div>
            </div>
            <button type="button" id="spec-edit-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
          </div>
          <input type="text" id="spec-edit-search" class="ds-input" placeholder="Search student name or phone..." style="height:34px;margin-bottom:8px;" />
          <div style="overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:5px;margin-bottom:12px;">
            ${students.map(st => `
              <label class="spec-edit-row" data-name="${escapeHtml(String(st.name || '').toLowerCase())} ${escapeHtml(String(st.phone || ''))}" style="display:flex;align-items:center;gap:8px;padding:6px 9px;border:1px solid var(--ds-border);border-radius:8px;cursor:pointer;font-size:12.5px;">
                <input type="checkbox" class="spec-edit-cb" value="${escapeHtml(st.id)}" ${selSet.has(String(st.id)) ? 'checked' : ''} />
                <span style="font-weight:600;flex:1;">${escapeHtml(st.name)}</span>
                <span class="ds-caption">${escapeHtml(st.branchName || '')}</span>
              </label>
            `).join('')}
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" id="spec-edit-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
            <button type="button" id="spec-edit-save" class="ds-btn ds-btn-primary ds-btn-sm">Save Selected Students</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeSpecModal = () => modal.remove();
      modal.querySelector('#spec-edit-close').onclick = closeSpecModal;
      modal.querySelector('#spec-edit-cancel').onclick = closeSpecModal;
      bindSafeBackdropClose(modal, closeSpecModal);
      modal.querySelector('#spec-edit-search')?.addEventListener('input', (ev) => {
        const sq = String(ev.target.value || '').trim().toLowerCase();
        modal.querySelectorAll('.spec-edit-row').forEach(r => {
          r.style.display = (!sq || (r.dataset.name || '').includes(sq)) ? 'flex' : 'none';
        });
      });
      modal.querySelector('#spec-edit-save')?.addEventListener('click', () => {
        const picked = Array.from(modal.querySelectorAll('.spec-edit-cb:checked')).map(cb => cb.value);
        if (picked.length === 0) return showToast('Select at least 1 student for Special Class.', 'error');
        store.saveClassSchedule({
          ...activeSchedule,
          isSpecialClass: true,
          classType: 'special',
          studentIds: picked
        });
        closeSpecModal();
        showToast(`Updated Special Class with ${picked.length} selected students.`, 'success');
        renderBranchesCoachesView(container);
      });
    });
    container.querySelectorAll('.pk-class-schedule-row, .pk-open-class-att-btn').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.pk-edit-class-btn') || e.target.closest('.pk-del-class-btn')) return;
        e.stopPropagation();
        const cId = el.dataset.classId || 'ALL';
        const cDate = el.dataset.classDate || selectedDate;
        selectedClassId = cId;
        selectedDate = cDate;
        activeBranchSection = 'attendance';
        attendanceStep = 'students';
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.pk-edit-class-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const clsId = btn.dataset.classId;
        const cls = branchSchedules.find(x => String(x.id) === String(clsId)) || classSchedules.find(x => String(x.id) === String(clsId));
        if (!cls) return;
        document.getElementById('NCU-edit-class-modal')?.remove();
        const modal = document.createElement('div');
        modal.id = 'NCU-edit-class-modal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
        const isSpec = Boolean(cls.isSpecialClass || cls.classType === 'special');
        const selStuSet = new Set((Array.isArray(cls.studentIds) ? cls.studentIds : []).map(String));
        modal.innerHTML = `
          <div class="ds-card" role="dialog" aria-modal="true" aria-label="Edit Scheduled Class" style="width:100%;max-width:520px;padding:20px;border-radius:16px;background:var(--ds-surface,#ffffff);border:1px solid var(--ds-border,#e2e8f0);box-shadow:0 24px 48px rgba(0,0,0,0.28);max-height:92vh;overflow-y:auto;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
              <div>
                <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">Edit Scheduled Class</h3>
                <div class="ds-caption">${escapeHtml(cls.branchName || activeBranch?.name || 'Academy Branch')}</div>
              </div>
              <button type="button" id="ecls-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
            </div>
            <form id="ecls-form" style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Class / Group Name *</label>
                <input type="text" id="ecls-group" class="ds-input" value="${escapeHtml(cls.groupName || '')}" required />
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Class Date *</label>
                  <input type="date" id="ecls-date" class="ds-input ds-num" value="${escapeHtml(String(cls.date || selectedDate).slice(0, 10))}" required />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Start Time *</label>
                  <input type="time" id="ecls-start" class="ds-input ds-num" value="${escapeHtml(cls.startTime || '09:00')}" required />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">End Time *</label>
                  <input type="time" id="ecls-end" class="ds-input ds-num" value="${escapeHtml(cls.endTime || '11:00')}" required />
                </div>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Assigned Coach</label>
                <select id="ecls-coach" class="ds-select">
                  ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${String(c.id) === String(cls.coachId || '') ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
              ${isSpec ? `
                <div style="padding:10px 12px;border-radius:10px;border:1px solid rgba(139,92,246,0.35);background:rgba(139,92,246,0.05);">
                  <div style="font-size:11.5px;font-weight:800;color:#7c3aed;margin-bottom:6px;">Special Class Students (${selStuSet.size})</div>
                  <div style="max-height:150px;overflow-y:auto;display:grid;grid-template-columns:1fr;gap:4px;">
                    ${allBranchStudents.map(st => `
                      <label style="display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:6px;border:1px solid var(--ds-border);background:var(--ds-surface);cursor:pointer;font-size:12px;">
                        <input type="checkbox" class="ecls-stu-cb" value="${escapeHtml(st.id)}" ${selStuSet.has(String(st.id)) ? 'checked' : ''} />
                        <span style="font-weight:600;flex:1;">${escapeHtml(st.name)}</span>
                      </label>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Notes / Lesson Plan</label>
                <input type="text" id="ecls-notes" class="ds-input" value="${escapeHtml(cls.notes || '')}" placeholder="Optional class notes..." />
              </div>
              <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid var(--ds-border);">
                <button type="button" id="ecls-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
                <button type="submit" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('check', { size: 13 })}<span>Save Changes</span></button>
              </div>
            </form>
          </div>
        `;
        document.body.appendChild(modal);
        const closeEdit = () => modal.remove();
        modal.querySelector('#ecls-close')?.addEventListener('click', closeEdit);
        modal.querySelector('#ecls-cancel')?.addEventListener('click', closeEdit);
        bindSafeBackdropClose(modal, closeEdit);
        modal.querySelector('#ecls-form')?.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const nextGroup = modal.querySelector('#ecls-group')?.value?.trim() || cls.groupName || 'Chess Class';
          const nextDate = modal.querySelector('#ecls-date')?.value || cls.date;
          const nextStart = modal.querySelector('#ecls-start')?.value || cls.startTime || '09:00';
          const nextEnd = modal.querySelector('#ecls-end')?.value || cls.endTime || '11:00';
          const nextCoachId = modal.querySelector('#ecls-coach')?.value || '';
          const nextCoachObj = coaches.find(c => String(c.id) === String(nextCoachId));
          const nextNotes = modal.querySelector('#ecls-notes')?.value?.trim() || '';
          const nextStuIds = isSpec
            ? Array.from(modal.querySelectorAll('.ecls-stu-cb:checked')).map(cb => cb.value)
            : cls.studentIds;
          if (isSpec && nextStuIds.length === 0) {
            return showToast('Select at least 1 student for Special Class.', 'error');
          }
          store.saveClassSchedule({
            ...cls,
            date: nextDate,
            startTime: nextStart,
            endTime: nextEnd,
            groupName: nextGroup,
            coachId: nextCoachObj?.id || nextCoachId,
            coachName: nextCoachObj?.name || cls.coachName || 'Assigned Coach',
            notes: nextNotes,
            studentIds: nextStuIds
          });
          selectedDate = nextDate;
          closeEdit();
          showToast(`Updated "${nextGroup}" (${nextDate} · ${nextStart}–${nextEnd}).`, 'success');
          renderBranchesCoachesView(container);
        });
      });
    });

    container.querySelectorAll('.pk-del-class-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isSuperAdminUser) {
          showToast('Only Super Admin can delete scheduled classes.', 'error');
          return;
        }
        const clsId = btn.dataset.classId;
        const cls = branchSchedules.find(x => String(x.id) === String(clsId)) || classSchedules.find(x => String(x.id) === String(clsId));
        if (!cls) return;
        const linkedAttCount = (Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [])
          .filter(s => s && (String(s.scheduleId || '') === String(cls.id) || String(s.id || '') === `att-${cls.id}`)).length;
        const linkedCoachCount = (Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [])
          .filter(l => l && String(l.scheduleId || '') === String(cls.id)).length;
        const extraMsg = (linkedAttCount > 0 || linkedCoachCount > 0)
          ? `\n\nThis will also remove ${linkedAttCount} linked student attendance session(s) and ${linkedCoachCount} coach attendance log(s), and recalculate student attendance, Day Payments, and coach payroll.`
          : '';
        if (!confirm(`Delete scheduled class "${cls.groupName || 'Chess Class'}" on ${cls.date || 'this date'}?${extraMsg}`)) return;
        const res = store.deleteClassSchedule(cls.id);
        if (res) {
          if (selectedClassId === cls.id) selectedClassId = 'ALL';
          const detail = (res.removedSessions || res.removedCoachLogs)
            ? ` (removed ${res.removedSessions || 0} student session(s) & ${res.removedCoachLogs || 0} coach log(s))`
            : '';
          showToast(`Deleted class "${cls.groupName || 'Chess Class'}"${detail}.`, 'info');
          renderBranchesCoachesView(container);
        } else {
          showToast('Only Super Admin can delete scheduled classes.', 'error');
        }
      });
    });
    container.querySelector('#att-date-picker-btn')?.addEventListener('click', () => {
      const existing = document.getElementById('NCU-branch-cal-modal');
      if (existing) existing.remove();

      const branchSchedules = (Array.isArray(store.classSchedules) ? store.classSchedules : [])
        .filter(s => s.branchId === activeBranch?.id);
      const branchSessions = (Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [])
        .filter(s => s.branchId === activeBranch?.id);

      const selParts = (selectedDate || new Date().toISOString().slice(0, 10)).split('-').map(Number);
      let viewYear = selParts[0] || new Date().getFullYear();
      let viewMonth = (selParts[1] || (new Date().getMonth() + 1)) - 1;
      let previewDate = selectedDate || new Date().toISOString().slice(0, 10);
      const todayIso = new Date().toISOString().slice(0, 10);

      const modal = document.createElement('div');
      modal.id = 'NCU-branch-cal-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:12px;';

      const closeCalModal = () => {
        document.removeEventListener('keydown', onEsc);
        modal.remove();
      };
      const onEsc = (ev) => { if (ev.key === 'Escape') closeCalModal(); };
      document.addEventListener('keydown', onEsc);
      bindSafeBackdropClose(modal, closeCalModal);

      const renderCalModal = () => {
        const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
        const firstDow = new Date(viewYear, viewMonth, 1).getDay();
        const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

        const cells = [];
        for (let i = 0; i < firstDow; i++) cells.push(null);
        for (let d = 1; d <= totalDays; d++) {
          const mm = String(viewMonth + 1).padStart(2, '0');
          const dd = String(d).padStart(2, '0');
          cells.push(`${viewYear}-${mm}-${dd}`);
        }

        const dayClasses = branchSchedules
          .filter(s => s.date === previewDate)
          .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
        const daySession = branchSessions.find(s => s.date === previewDate);
        const daySessionRecs = daySession?.records ? Object.values(daySession.records) : [];
        const dayPresent = daySessionRecs.filter(v => v === 'Present').length;
        const dayAbsent = daySessionRecs.filter(v => v === 'Absent').length;

        modal.innerHTML = `
          <div class="ds-card" style="max-width:440px;width:100%;max-height:90vh;overflow-y:auto;padding:14px 16px;border-radius:16px;border:1px solid var(--ds-border);box-shadow:0 24px 60px rgba(0,0,0,0.35);display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="min-width:0;">
                <div style="font-size:14px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(activeBranch?.name || 'Branch')} Calendar</div>
                <div style="font-size:11px;color:var(--ds-text-muted);">Marked dates show scheduled classes &amp; attendance sessions</div>
              </div>
              <button type="button" id="bcal-close" class="ds-btn ds-btn-secondary ds-btn-sm" aria-label="Close calendar">${Icon('x', { size: 14 })}</button>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <div style="display:inline-flex;align-items:center;border:1px solid var(--ds-border);border-radius:8px;overflow:hidden;">
                <button type="button" id="bcal-prev" class="ds-btn ds-btn-ghost ds-btn-sm" style="border-radius:0;padding:4px 8px;" aria-label="Previous month">${Icon('chevron-left', { size: 14 })}</button>
                <span style="padding:0 10px;font-size:12.5px;font-weight:700;color:var(--ds-text);white-space:nowrap;">${escapeHtml(monthTitle)}</span>
                <button type="button" id="bcal-next" class="ds-btn ds-btn-ghost ds-btn-sm" style="border-radius:0;padding:4px 8px;" aria-label="Next month">${Icon('chevron-right', { size: 14 })}</button>
              </div>
              <div style="display:flex;align-items:center;gap:8px;font-size:10px;color:var(--ds-text-muted);">
                <span style="display:inline-flex;align-items:center;gap:3px;"><span style="width:7px;height:7px;border-radius:50%;background:#2563eb;"></span>Class</span>
                <span style="display:inline-flex;align-items:center;gap:3px;"><span style="width:7px;height:7px;border-radius:50%;background:#10b981;"></span>Logged</span>
                <button type="button" id="bcal-today" class="ds-btn ds-btn-secondary ds-btn-sm" style="padding:3px 8px;font-size:10.5px;min-height:24px;">Today</button>
              </div>
            </div>

            <div style="border:1px solid var(--ds-border);border-radius:12px;overflow:hidden;">
              <div class="NCU-bcal-weekdays" style="background:var(--ds-surface-2);border-bottom:1px solid var(--ds-border);">
                ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => `<div style="padding:5px 2px;text-align:center;font-size:10px;font-weight:700;color:var(--ds-text-muted);text-transform:uppercase;">${w}</div>`).join('')}
              </div>
              <div class="NCU-bcal-days">
                ${cells.map(dateStr => {
                  if (!dateStr) return `<div style="height:40px;border-right:1px solid var(--ds-border);border-bottom:1px solid var(--ds-border);background:var(--ds-surface-2);opacity:0.35;"></div>`;
                  const dNum = Number(dateStr.slice(-2));
                  const clsCnt = branchSchedules.filter(s => s.date === dateStr).length;
                  const hasSess = branchSessions.some(s => s.date === dateStr);
                  const isPrev = dateStr === previewDate;
                  const isToday = dateStr === todayIso;
                  const bg = isPrev
                    ? 'rgba(37,99,235,0.18)'
                    : clsCnt > 0
                      ? 'rgba(37,99,235,0.08)'
                      : 'var(--ds-surface)';
                  return `
                    <button type="button" class="bcal-day-btn" data-date="${dateStr}" style="height:40px;padding:3px 2px;border:none;border-right:1px solid var(--ds-border);border-bottom:1px solid var(--ds-border);background:${bg};cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative;${isPrev ? 'outline:2px solid #2563eb;outline-offset:-2px;' : ''}">
                      <span class="ds-num" style="font-size:11.5px;font-weight:${isPrev || isToday || clsCnt > 0 ? '800' : '500'};color:${isPrev || isToday ? '#2563eb' : 'var(--ds-text)'};line-height:1;">${dNum}</span>
                      <div style="display:flex;align-items:center;gap:2px;height:10px;">
                        ${clsCnt > 0 ? `<span class="ds-num" style="font-size:8.5px;font-weight:800;padding:0 4px;border-radius:999px;background:#2563eb;color:#ffffff;line-height:12px;">${clsCnt}</span>` : ''}
                        ${hasSess ? `<span style="width:6px;height:6px;border-radius:50%;background:#10b981;display:inline-block;"></span>` : ''}
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- Selected Day Class & Session Details Popup Panel -->
            <div style="border:1px solid var(--ds-border);border-radius:12px;padding:10px 12px;background:var(--ds-surface-2);display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                <div class="ds-num" style="font-size:12.5px;font-weight:800;color:var(--ds-text);">${escapeHtml(previewDate)} · ${dayClasses.length} Scheduled Class${dayClasses.length === 1 ? '' : 'es'}</div>
                <button type="button" id="bcal-load-date" class="ds-btn ds-btn-primary ds-btn-sm" style="padding:4px 10px;font-size:11px;min-height:26px;">Load Date</button>
              </div>

              ${daySession ? `
                <div style="padding:6px 8px;border-radius:8px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);font-size:11px;color:var(--ds-text);display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span><b style="color:#059669;">Recorded Session:</b> ${escapeHtml(daySession.topic || 'Chess Training')}</span>
                  <span class="ds-num" style="font-weight:700;color:#059669;">${dayPresent}P / ${dayAbsent}A</span>
                </div>
              ` : ''}

              ${dayClasses.length === 0 ? `
                <div style="font-size:11.5px;color:var(--ds-text-muted);padding:4px 0;">No classes scheduled for ${escapeHtml(activeBranch?.name || 'this branch')} on this date. Click <b>Load Date</b> to mark ad-hoc attendance.</div>
              ` : dayClasses.map(cls => {
                const clsStuCount = Array.isArray(cls.studentIds) && cls.studentIds.length
                  ? cls.studentIds.length
                  : students.filter(s => s.branchId === activeBranch?.id).length;
                return `
                  <div style="padding:8px 10px;border-radius:9px;background:var(--ds-surface);border:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="min-width:0;">
                      <div style="font-size:12px;font-weight:800;color:var(--ds-text);">${escapeHtml(cls.title || cls.groupName || cls.className || 'Chess Class')}</div>
                      <div class="ds-num" style="font-size:10.5px;color:var(--ds-text-muted);margin-top:2px;">
                        ${Icon('clock', { size: 10 })} ${escapeHtml(cls.startTime || '09:00')}${cls.endTime ? ' – ' + escapeHtml(cls.endTime) : ''} · Coach: ${escapeHtml(cls.coachName || activeBranch?.headCoachName || '-')} · ${clsStuCount} students
                      </div>
                    </div>
                    <button type="button" class="bcal-load-class ds-btn ds-btn-secondary ds-btn-sm" data-class-id="${escapeHtml(cls.id)}" style="padding:4px 8px;font-size:10.5px;min-height:26px;white-space:nowrap;">Open</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;

        modal.querySelector('#bcal-close')?.addEventListener('click', closeCalModal);
        modal.querySelector('#bcal-prev')?.addEventListener('click', () => {
          viewMonth--;
          if (viewMonth < 0) { viewMonth = 11; viewYear--; }
          renderCalModal();
        });
        modal.querySelector('#bcal-next')?.addEventListener('click', () => {
          viewMonth++;
          if (viewMonth > 11) { viewMonth = 0; viewYear++; }
          renderCalModal();
        });
        modal.querySelector('#bcal-today')?.addEventListener('click', () => {
          const now = new Date();
          viewYear = now.getFullYear();
          viewMonth = now.getMonth();
          previewDate = todayIso;
          renderCalModal();
        });
        modal.querySelectorAll('.bcal-day-btn').forEach(b => {
          b.addEventListener('click', () => {
            previewDate = b.dataset.date;
            renderCalModal();
          });
        });
        modal.querySelector('#bcal-load-date')?.addEventListener('click', () => {
          selectedDate = previewDate;
          selectedClassId = 'ALL';
          closeCalModal();
          renderBranchesCoachesView(container);
        });
        modal.querySelectorAll('.bcal-load-class').forEach(b => {
          b.addEventListener('click', () => {
            selectedDate = previewDate;
            selectedClassId = b.dataset.classId || 'ALL';
            closeCalModal();
            renderBranchesCoachesView(container);
          });
        });
      };

      document.body.appendChild(modal);
      renderCalModal();
    });
    container.querySelector('#att-class-select')?.addEventListener('change', (e) => {
      selectedClassId = e.target.value || 'ALL';
      renderBranchesCoachesView(container);
    });

    const applyBranchStudentFilterAndSort = () => {
      const tbody = container.querySelector('#att-stu-tbody');
      if (!tbody) return;
      const rows = Array.from(tbody.querySelectorAll('tr.att-seat-card'));
      const q = branchStudentSearch.trim().toLowerCase();
      const digitsQ = q.replace(/\D/g, '');
      const altDigitsQ = digitsQ.startsWith('0') && digitsQ.length > 1 ? digitsQ.slice(1) : digitsQ;

      if (branchStudentSort !== 'DEFAULT') {
        const rankMap = branchStudentSort === 'FREE_FIRST'
          ? { Free: 0, Paid: 1, Frozen: 2, Due: 3 }
          : branchStudentSort === 'PAID_FIRST'
            ? { Paid: 0, Free: 1, Frozen: 2, Due: 3 }
            : branchStudentSort === 'DUE_FIRST'
              ? { Due: 0, Paid: 1, Free: 2, Frozen: 3 }
              : null;
        rows.sort((a, b) => {
          const aFee = Number(a.dataset.feeAmount) || 0;
          const bFee = Number(b.dataset.feeAmount) || 0;
          if (branchStudentSort === 'NAME_ASC') return (a.dataset.stuName || '').localeCompare(b.dataset.stuName || '');
          if (branchStudentSort === 'MONEY_DESC') return bFee - aFee;
          if (branchStudentSort === 'MONEY_ASC') return aFee - bFee;
          if (rankMap) {
            const diff = (rankMap[a.dataset.feeStatus] ?? 9) - (rankMap[b.dataset.feeStatus] ?? 9);
            return diff !== 0 ? diff : bFee - aFee;
          }
          return 0;
        });
        rows.forEach(r => tbody.appendChild(r));
        const emptyRow = tbody.querySelector('#att-stu-search-empty');
        if (emptyRow) tbody.appendChild(emptyRow);
      }

      let visibleCount = 0;
      let visibleTotalMoney = 0;
      rows.forEach(row => {
        const feeSt = row.dataset.feeStatus || 'Paid';
        const matchFee = branchFeeFilter === 'ALL' || feeSt === branchFeeFilter;
        let matchQ = true;
        if (q) {
          const txt = row.dataset.searchText || '';
          const dig = row.dataset.searchDigits || '';
          const tokens = q.split(/\s+/).filter(Boolean);
          matchQ = tokens.every(tok => txt.includes(tok)) || (digitsQ.length >= 2 && (dig.includes(digitsQ) || (altDigitsQ && dig.includes(altDigitsQ))));
        }
        const show = matchFee && matchQ;
        row.style.display = show ? '' : 'none';
        if (show) {
          visibleCount++;
          visibleTotalMoney += Number(row.dataset.feeAmount) || 0;
          const numEl = row.querySelector('.att-stu-num');
          if (numEl) numEl.textContent = `${visibleCount}.`;
        }
      });

      const emptyRow = container.querySelector('#att-stu-search-empty');
      if (emptyRow) emptyRow.style.display = visibleCount === 0 ? '' : 'none';
      const cntEl = container.querySelector('#att-stu-search-count');
      if (cntEl) {
        cntEl.textContent = `${visibleCount} ${visibleCount === 1 ? 'player' : 'players'} · Rs. ${visibleTotalMoney.toLocaleString()}`;
      }
      const clrBtn = container.querySelector('#att-stu-search-clear');
      if (clrBtn) clrBtn.style.display = branchStudentSearch ? 'inline-flex' : 'none';
    };

    const searchInp = container.querySelector('#att-stu-search');
    searchInp?.addEventListener('input', (e) => {
      branchStudentSearch = e.target.value;
      applyBranchStudentFilterAndSort();
    });
    container.querySelector('#att-stu-search-clear')?.addEventListener('click', () => {
      branchStudentSearch = '';
      if (searchInp) { searchInp.value = ''; searchInp.focus(); }
      applyBranchStudentFilterAndSort();
    });
    container.querySelector('#att-stu-fee-filter')?.addEventListener('change', (e) => {
      branchFeeFilter = e.target.value || 'ALL';
      applyBranchStudentFilterAndSort();
    });
    container.querySelector('#att-stu-sort')?.addEventListener('change', (e) => {
      branchStudentSort = e.target.value || 'DEFAULT';
      if (branchStudentSort === 'DEFAULT') {
        renderBranchesCoachesView(container);
      } else {
        applyBranchStudentFilterAndSort();
      }
    });
    applyBranchStudentFilterAndSort();

    const refreshCounters = () => {
      const p = Object.values(attMap).filter(v => v === 'Present' || v === 'Late').length;
      const a = Object.values(attMap).filter(v => v === 'Absent').length;
      const pk = container.querySelector('#att-present-kpi');
      const ak = container.querySelector('#att-absent-kpi');
      const ab = container.querySelector('#att-absent-count-badge');
      if (pk) pk.textContent = `${p} Present`;
      if (ak) ak.textContent = `${a} Absent`;
      if (ab) ab.textContent = String(a);
    };

    const persistAttendanceNow = (notifyMsg = '') => {
      if (!activeBranch) return;
      const markedRecords = {};
      const studentHours = {};
      Object.entries(attMap).forEach(([sid, status]) => {
        if (status === 'Present' || status === 'Absent' || status === 'Late') {
          markedRecords[sid] = status;
          const sObj = students.find(x => x.id === sid);
          if (status === 'Present' || status === 'Late') {
            studentHours[sid] = Number(sObj?.hoursPerDay ?? sObj?.dailyHours) || 2;
          }
        }
      });
      store.saveAttendanceSession({
        date: selectedDate,
        branchId: activeBranch.id,
        branchName: activeBranch.name,
        scheduleId: activeSchedule?.id || '',
        isSpecialClass: isActiveSpecialClass,
        eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
        coachName: activeSchedule?.coachName || activeBranch.headCoachName,
        topic: container.querySelector('#att-topic-input')?.value || activeSchedule?.groupName || 'Chess Training Session',
        records: markedRecords,
        studentHours,
        ...(isDailyPaymentBranch ? { dayFeeRate: Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value ?? activeSessionDayRate) || 0) } : {})
      });
      if (notifyMsg) showToast(notifyMsg, 'success');
    };

    const updateRowStatusUI = (stuId, st, shouldSave = true) => {
      attMap[stuId] = st;
      const card = container.querySelector(`.att-seat-card[data-student-id="${CSS.escape(stuId)}"]`);
      const stuObj = students.find(x => x.id === stuId);
      if (card) {
        const isPresent = st === 'Present' || st === 'Late';
        const isAbsent = st === 'Absent';
        const stColor = isPresent ? '#10b981' : isAbsent ? '#ef4444' : '#94a3b8';
        card.style.borderLeftColor = stColor;
        card.querySelectorAll('.att-status-btn').forEach(b => {
          const isP = b.dataset.status === 'Present';
          const active = b.dataset.status === st;
          const c = isP ? '#10b981' : '#ef4444';
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
          b.style.borderColor = active ? c : (isP ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.45)');
          b.style.background = active ? c : (isP ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.1)');
          b.style.color = active ? '#fff' : (isP ? '#059669' : '#dc2626');
        });
        const tick = card.querySelector('.att-tick-btn');
        if (tick) {
          tick.style.borderColor = stColor;
          tick.style.background = isPresent ? '#10b981' : isAbsent ? 'rgba(239,68,68,0.12)' : 'transparent';
          tick.style.color = isPresent ? '#fff' : stColor;
          tick.innerHTML = Icon(isPresent ? 'check' : isAbsent ? 'x' : 'minus', { size: 12, strokeWidth: 2.5 });
        }
        const waBtn = card.querySelector('.att-wa-remind');
        if (waBtn) {
          const span = waBtn.querySelector('span');
          if (span) span.textContent = st === 'Absent' ? 'Remind (Absent)' : 'WhatsApp';
        }
      }
      refreshCounters();
      if (shouldSave) {
        const hrs = Number(stuObj?.hoursPerDay ?? stuObj?.dailyHours) || 2;
        persistAttendanceNow(`${stuObj?.name || 'Student'} marked ${st}${st === 'Present' ? ` (${hrs}h)` : ''} for ${selectedDate}.`);
        if (isDailyPaymentBranch) {
          renderBranchesCoachesView(container);
        }
      }
    };

    container.querySelectorAll('.att-tick-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const stuId = btn.dataset.stu;
        const next = attMap[stuId] === 'Present' ? 'Absent' : 'Present';
        updateRowStatusUI(stuId, next, true);
      });
    });

    container.querySelectorAll('.att-status-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateRowStatusUI(btn.dataset.stu, btn.dataset.status, true);
      });
    });

    container.querySelectorAll('.att-open-profile').forEach(el => {
      el.addEventListener('click', () => {
        const sid = el.dataset.studentId;
        if (typeof window.__navigateToTab === 'function') {
          window.__navigateToTab('customers', { studentId: sid });
        }
      });
    });

    const openMonthlyFeeModal = (stu) => {
      if (!stu) return;
      const existing = document.getElementById('NCU-monthly-fee-modal');
      if (existing) existing.remove();

      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const localDt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const defaultMonth = stu.lastFeePaidMonth || localDt.slice(0, 7);
      const isPaid = stu.feeStatus !== 'Due' && stu.feeStatus !== 'Frozen';
      const isFrozen = stu.feeStatus === 'Frozen';
      const lastPaidText = stu.lastFeePaidDate
        ? new Date(stu.lastFeePaidDate).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : 'Not recorded yet';

      const modal = document.createElement('div');
      modal.id = 'NCU-monthly-fee-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
      modal.innerHTML = `
        <div class="ds-card" style="max-width:480px;width:100%;padding:0;overflow:hidden;">
          <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;">
            <div>
              <h3 style="margin:0;font-size:15.5px;font-weight:800;">Monthly Fee Payment — ${escapeHtml(stu.name)}</h3>
              <div class="ds-caption">${escapeHtml(stu.studentNo || 'PKCA')} · ${escapeHtml(activeBranch?.name || stu.branchName || 'Academy')}</div>
            </div>
            <button type="button" id="mfee-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
          </div>
          <div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px;">
            <div style="padding:10px 12px;border-radius:10px;background:${isFrozen ? 'linear-gradient(135deg, rgba(14,116,144,0.22), rgba(56,189,248,0.12))' : isPaid ? 'var(--ds-success-bg)' : 'var(--ds-danger-bg)'};border:1px solid ${isFrozen ? '#7dd3fc' : isPaid ? 'var(--ds-success-border)' : 'var(--ds-danger-border)'};display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <div style="font-size:12px;font-weight:800;color:${isFrozen ? '#0284c7' : isPaid ? 'var(--ds-success)' : 'var(--ds-danger)'};display:flex;align-items:center;gap:5px;">
                  ${isFrozen ? Icon('snowflake', { size: 13 }) : ''}<span>Status: ${isFrozen ? 'FROZEN (ICE — ABSENT MONTH)' : isPaid ? (stu.feeStatus === 'Free' ? 'NCU CHILDS' : 'PAID') : 'DUE / PENDING'}</span>
                </div>
                <div class="ds-caption">${isFrozen ? 'Student did not attend this month (excluded from unpaid dues).' : isPaid ? `Paid on: <b>${escapeHtml(lastPaidText)}</b>` : 'No payment recorded for current period.'}</div>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" id="mfee-view-inv-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('printer', { size: 13 })}<span>Invoice</span></button>
                <button type="button" id="mfee-wa-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#15803d;border-color:#22c55e;">${Icon('message-circle', { size: 13 })}<span>WA</span></button>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Date &amp; Time Paid *</label>
                <input id="mfee-datetime" type="datetime-local" class="ds-input ds-num" value="${localDt}" style="width:100%;" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Fee Month</label>
                <input id="mfee-month" type="month" class="ds-input ds-num" value="${escapeHtml(defaultMonth)}" style="width:100%;" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Amount (Rs.) *</label>
                <input id="mfee-amount" type="number" class="ds-input ds-num" value="${Number(stu.monthlyFee) || 4500}" style="width:100%;" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Payment Method</label>
                <select id="mfee-method" class="ds-select" style="width:100%;">
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Online">Online</option>
                </select>
              </div>
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Note / Reference</label>
              <input id="mfee-note" type="text" class="ds-input" placeholder="e.g. Monthly tuition paid at counter" style="width:100%;" />
            </div>
          </div>
          <div style="padding:14px 20px;border-top:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${isPaid ? `<button type="button" id="mfee-mark-due-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:var(--ds-danger);border-color:var(--ds-danger-border);">Mark as Due</button>` : ''}
              <button type="button" id="mfee-mark-free-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#7c3aed;border-color:rgba(139,92,246,0.4);">Mark NCU CHILDS</button>
              ${isFrozen
                ? `<button type="button" id="mfee-unfreeze-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#0284c7;border-color:#7dd3fc;">${Icon('sun', { size: 13 })}<span>Unfreeze (Due)</span></button>`
                : `<button type="button" id="mfee-freeze-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:#0284c7;border-color:#7dd3fc;">${Icon('snowflake', { size: 13 })}<span>Freeze Month (Ice)</span></button>`
              }
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" id="mfee-cancel-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
              <button type="button" id="mfee-save-btn" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('check', { size: 13 })}<span>Save Paid &amp; Generate Invoice</span></button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const close = () => modal.remove();
      modal.querySelector('#mfee-close-btn').onclick = close;
      modal.querySelector('#mfee-cancel-btn').onclick = close;
      modal.onclick = (e) => { if (e.target === modal) close(); };

      modal.querySelector('#mfee-save-btn').onclick = () => {
        const dtVal = modal.querySelector('#mfee-datetime')?.value || localDt;
        const monthVal = modal.querySelector('#mfee-month')?.value || dtVal.slice(0, 7);
        const amtVal = Number(modal.querySelector('#mfee-amount')?.value) || Number(stu.monthlyFee) || 4500;
        const methodVal = modal.querySelector('#mfee-method')?.value || 'Cash';
        const noteVal = modal.querySelector('#mfee-note')?.value?.trim() || '';
        const res = store.setStudentMonthlyFeeStatus(stu.id, 'Paid', {
          date: dtVal,
          month: monthVal,
          amount: amtVal,
          method: methodVal,
          note: noteVal
        });
        close();
        showToast(`Payment saved for ${stu.name} & Invoice generated!`, 'success');
        renderBranchesCoachesView(container);
        if (res?.order) {
          import('./InvoiceModal.js').then(m => m.openInvoiceModal(res.order, store));
        }
      };

      modal.querySelector('#mfee-view-inv-btn').onclick = async () => {
        const ord = store.getOrCreateMonthlyFeeOrder?.(stu.id);
        close();
        if (ord) {
          const m = await import('./InvoiceModal.js');
          m.openInvoiceModal(ord, store);
        }
      };

      modal.querySelector('#mfee-wa-btn').onclick = () => {
        const feeAmt = Number(stu.monthlyFee) || 4500;
        const msg = isPaid
          ? `*NINTAVUR CHESS UNION — FEE RECEIPT*\nHello ${stu.parentName || 'Parent'},\nMonthly fee payment for *${stu.name}* (${stu.studentNo || ''}) of *Rs. ${feeAmt.toLocaleString()}* is *PAID* (${lastPaidText}).\nThank you!`
          : `*NINTAVUR CHESS UNION — FEE DUE REMINDER*\nHello ${stu.parentName || 'Parent'},\nMonthly fee for *${stu.name}* (${stu.studentNo || ''}) of *Rs. ${feeAmt.toLocaleString()}* for *${defaultMonth}* is currently *DUE*.\nPlease settle at your earliest convenience.`;
        sendWhatsAppToStudent(stu, msg);
      };

      modal.querySelector('#mfee-mark-due-btn')?.addEventListener('click', () => {
        store.setStudentMonthlyFeeStatus(stu.id, 'Due', { month: defaultMonth });
        close();
        showToast(`Marked ${stu.name}'s monthly fee as Due.`, 'info');
        renderBranchesCoachesView(container);
      });

      modal.querySelector('#mfee-mark-free-btn')?.addEventListener('click', () => {
        const monthVal = modal.querySelector('#mfee-month')?.value || defaultMonth;
        const noteVal = modal.querySelector('#mfee-note')?.value?.trim() || `Marked NCU CHILDS by Admin (${monthVal})`;
        store.setStudentMonthlyFeeStatus(stu.id, 'Free', { month: monthVal, note: noteVal });
        close();
        showToast(`Marked ${stu.name} as NCU CHILDS for ${monthVal}.`, 'success');
        renderBranchesCoachesView(container);
      });

      modal.querySelector('#mfee-freeze-btn')?.addEventListener('click', () => {
        const monthVal = modal.querySelector('#mfee-month')?.value || defaultMonth;
        const noteVal = modal.querySelector('#mfee-note')?.value?.trim() || `Frozen (Ice) — Student absent for ${monthVal}`;
        store.setStudentMonthlyFeeStatus(stu.id, 'Frozen', { month: monthVal, note: noteVal });
        close();
        showToast(`Froze ${monthVal} (Ice) for ${stu.name}. Excluded from dues.`, 'info');
        renderBranchesCoachesView(container);
      });

      modal.querySelector('#mfee-unfreeze-btn')?.addEventListener('click', () => {
        const monthVal = modal.querySelector('#mfee-month')?.value || defaultMonth;
        store.setStudentMonthlyFeeStatus(stu.id, 'Due', { month: monthVal, note: `Unfrozen by Admin (${monthVal})` });
        close();
        showToast(`Unfroze ${monthVal} for ${stu.name} (marked Due).`, 'info');
        renderBranchesCoachesView(container);
      });
    };

    container.querySelector('#att-back-branches')?.addEventListener('click', () => {
      activeSubTab = 'branches';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#att-branch-settings-btn')?.addEventListener('click', () => {
      activeBranchSection = 'settings';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#br-set-add-month-btn')?.addEventListener('click', () => {
      const ym = container.querySelector('#br-set-add-month-ym')?.value || '';
      const hrs = Number(container.querySelector('#br-set-add-month-hrs')?.value) || 0;
      if (!/^\d{4}-\d{2}$/.test(ym) || hrs <= 0) {
        return showToast('Enter a valid month and hours (> 0).', 'error');
      }
      if (!activeBranch) return;
      const nextTargets = {
        ...(activeBranch.monthlyHoursTargets && typeof activeBranch.monthlyHoursTargets === 'object' ? activeBranch.monthlyHoursTargets : {}),
        [ym]: hrs
      };
      store.saveBranch({ ...activeBranch, monthlyHoursTargets: nextTargets });
      showToast(`Added ${formatYmLabel(ym)} target (${hrs} hrs) for ${activeBranch.name}. Attendance updated!`, 'success');
      renderBranchesCoachesView(container);
    });
    container.querySelectorAll('.br-set-theme-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.themeKey || 'sapphire';
        const lbl = btn.dataset.themeLabel || key;
        const hidden = container.querySelector('#br-set-theme-key');
        const badge = container.querySelector('#br-set-theme-badge');
        if (hidden) hidden.value = key;
        if (badge) badge.textContent = lbl;
        container.querySelectorAll('.br-set-theme-opt').forEach(opt => {
          const isSel = opt.dataset.themeKey === key;
          opt.style.border = isSel ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.2)';
          opt.style.boxShadow = isSel ? '0 0 0 2px var(--action-bg,#111113)' : 'none';
        });
      });
    });

    container.querySelector('#br-set-payment-mode')?.addEventListener('change', (ev) => {
      const hint = container.querySelector('#br-set-day-mode-hint');
      if (hint) hint.style.display = ev.target.value === 'daily' ? 'block' : 'none';
    });

    container.querySelector('#br-set-add-instructor-btn')?.addEventListener('click', () => {
      if (!activeBranch) return;
      const selId = container.querySelector('#br-set-add-instructor-sel')?.value || '';
      if (!selId) return showToast('Select a coach, senior player, or teacher first.', 'warning');
      const nextIds = Array.from(new Set([...(Array.isArray(activeBranch.coachIds) ? activeBranch.coachIds.map(String) : []), String(selId)]));
      store.saveBranch({ ...activeBranch, coachIds: nextIds });
      showToast('Assigned instructor to branch! You can now set their custom daily rate.', 'success');
      renderBranchesCoachesView(container);
    });

    container.querySelector('#br-set-save-btn')?.addEventListener('click', () => {
      if (!activeBranch) return;
      const name = container.querySelector('#br-set-name')?.value?.trim() || activeBranch.name;
      const monthlyHoursTargets = {};
      container.querySelectorAll('.br-set-month-hrs-inp').forEach(inp => {
        const ym = inp.dataset.ym;
        const val = Number(inp.value);
        if (ym && /^\d{4}-\d{2}$/.test(ym) && val > 0) monthlyHoursTargets[ym] = val;
      });
      const pickedThemeKey = container.querySelector('#br-set-theme-key')?.value || activeBranch.cardThemeKey || '';
      const pickedPreset = BRANCH_CARD_MESH_PRESETS.find(p => p.key === pickedThemeKey);
      const paymentMode = container.querySelector('#br-set-payment-mode')?.value === 'daily' ? 'daily' : 'monthly';
      const defaultDayFeeLkr = Math.max(0, Number(container.querySelector('#br-set-day-fee')?.value ?? activeBranch.defaultDayFeeLkr ?? 0) || 0);
      const coachDailyRateLkr = container.querySelector('#br-set-coach-default-rate')
        ? Math.max(0, Number(container.querySelector('#br-set-coach-default-rate').value) || 0)
        : Math.max(0, Number(activeBranch.coachDailyRateLkr) || 0);
      const coachBranchRates = { ...(activeBranch.coachBranchRates && typeof activeBranch.coachBranchRates === 'object' ? activeBranch.coachBranchRates : {}) };
      container.querySelectorAll('.br-set-coach-rate-inp[data-cid]').forEach(inp => {
        const cid = String(inp.dataset.cid || '');
        if (!cid) return;
        const raw = String(inp.value ?? '').trim();
        if (raw === '') delete coachBranchRates[cid];
        else if (Number.isFinite(Number(raw)) && Number(raw) >= 0) coachBranchRates[cid] = Math.round(Number(raw));
      });
      store.saveBranch({
        ...activeBranch,
        name,
        city: container.querySelector('#br-set-city')?.value?.trim() || '',
        phone: container.querySelector('#br-set-phone')?.value?.trim() || '',
        headCoachId: container.querySelector('#br-set-head-coach')?.value || '',
        schedule: container.querySelector('#br-set-schedule')?.value?.trim() || activeBranch.schedule,
        address: container.querySelector('#br-set-address')?.value?.trim() || '',
        capacity: Number(container.querySelector('#br-set-cap')?.value) || 32,
        tablePairs: Number(container.querySelector('#br-set-pairs')?.value) || 6,
        monthlyTarget: Number(container.querySelector('#br-set-target')?.value) || 150000,
        defaultStudentFeeLkr: Math.max(0, Number(container.querySelector('#br-set-student-fee')?.value ?? activeBranch.defaultStudentFeeLkr ?? 0) || 0),
        coachDailyRateLkr,
        coachBranchRates,
        paymentMode,
        defaultDayFeeLkr,
        applyFeeToStudents: Boolean(container.querySelector('#br-set-apply-fee-students')?.checked),
        applyDayFeeToStudents: Boolean(container.querySelector('#br-set-apply-day-fee-students')?.checked),
        attendanceCalcMode: container.querySelector('#br-set-calc-mode')?.value || 'hours',
        defaultMonthlyTargetHours: Number(container.querySelector('#br-set-default-mo-hrs')?.value) || 0,
        defaultHoursPerDay: Math.max(0.5, Number(container.querySelector('#br-set-daily-hrs')?.value) || 2),
        monthlyHoursTargets,
        ...(pickedPreset ? { cardThemeKey: pickedPreset.key, themeColor: pickedPreset.swatch } : {})
      });
      showToast(`Saved "${name}" settings (${paymentMode === 'daily' ? `Day Payment · Rs. ${defaultDayFeeLkr.toLocaleString()}/day` : 'Monthly Fee'})!`, 'success');
      renderBranchesCoachesView(container);
    });

    // Branch Settings: Quick-Assign / Revoke Branch Admin (Gmail Scoped to activeBranch)
    const brAdminCoachPick = container.querySelector('#br-admin-coach-pick');
    if (brAdminCoachPick) {
      brAdminCoachPick.onchange = () => {
        const opt = brAdminCoachPick.options[brAdminCoachPick.selectedIndex];
        const nm = opt?.getAttribute('data-name') || '';
        const em = opt?.getAttribute('data-email') || '';
        const nameInp = container.querySelector('#br-admin-name');
        const emailInp = container.querySelector('#br-admin-email');
        if (nm && nameInp) nameInp.value = nm;
        if (em && emailInp) emailInp.value = em;
      };
    }

    container.querySelector('#br-admin-grant-btn')?.addEventListener('click', async (ev) => {
      if (!activeBranch) return;
      const name = container.querySelector('#br-admin-name')?.value?.trim() || '';
      const email = container.querySelector('#br-admin-email')?.value?.trim().toLowerCase() || '';
      const pickedCoachId = container.querySelector('#br-admin-coach-pick')?.value || undefined;
      if (!name || !email || !email.includes('@')) {
        showToast('Enter a valid Name and Gmail address for the Branch Admin.', 'error');
        return;
      }
      const btn = ev.currentTarget;
      btn.disabled = true;
      try {
        const existingUser = (store.users || []).find(u => String(u.email || '').toLowerCase().trim() === email);
        const branchAdminPages = ['coach_portal', 'ncu_funds', 'palace_3d', 'ncu_history', 'branches_coaches', 'customers', 'tournaments', 'feedback_chat', 'ncu_coaches', 'ncu_shopping'];
        const branchAdminActions = ['customers.manage', 'branches.manage', 'coaches.manage', 'tournaments.manage'];
        const linkedCoach = pickedCoachId
          ? (store.coaches || []).find(c => String(c.id) === String(pickedCoachId))
          : (store.coaches || []).find(c =>
              String(c.email || '').toLowerCase().trim() === email ||
              (name && String(c.name || '').toLowerCase().trim() === name.toLowerCase())
            );
        const resolvedCoachId = linkedCoach?.id || pickedCoachId || undefined;
        if (linkedCoach && !String(linkedCoach.email || '').trim()) {
          store.updateCoach(linkedCoach.id, { email });
        }
        if (existingUser) {
          const prevBranchIds = Array.isArray(existingUser.allowedBranchIds) ? existingUser.allowedBranchIds.map(String) : [];
          const nextBranchIds = Array.from(new Set([...prevBranchIds, String(activeBranch.id)]));
          await store.updateCompanyUser(existingUser.id, {
            name: name || existingUser.name,
            role: 'branch_admin',
            active: true,
            allow_google: true,
            coachId: resolvedCoachId || existingUser.coachId,
            allowedBranchIds: nextBranchIds,
            allowedPages: branchAdminPages,
            allowedActions: branchAdminActions,
            explicitPermissions: true
          });
        } else {
          await store.addCompanyUser({
            name,
            email,
            role: 'branch_admin',
            active: true,
            allow_google: true,
            coachId: resolvedCoachId,
            allowedBranchIds: [String(activeBranch.id)],
            allowedPages: branchAdminPages,
            allowedActions: branchAdminActions,
            explicitPermissions: true
          });
        }
        showToast(`${name} (${email}) now has Branch Admin Gmail access for ${activeBranch.name}!`, 'success');
        renderBranchesCoachesView(container);
      } catch (err) {
        showToast(err?.message || 'Could not assign Branch Admin.', 'error');
        btn.disabled = false;
      }
    });

    container.querySelectorAll('.br-admin-revoke-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!activeBranch) return;
        const uid = btn.getAttribute('data-user-id');
        const target = (store.users || []).find(u => String(u.id) === String(uid));
        if (!target) return;
        const remainingBranches = (Array.isArray(target.allowedBranchIds) ? target.allowedBranchIds : [])
          .map(String)
          .filter(id => id !== String(activeBranch.id));
        try {
          if (remainingBranches.length > 0) {
            await store.updateCompanyUser(target.id, { allowedBranchIds: remainingBranches });
          } else {
            await store.updateCompanyUser(target.id, { active: false, allowedBranchIds: [] });
          }
          showToast(`Removed ${target.name} from ${activeBranch.name} Branch Admin access.`, 'info');
          renderBranchesCoachesView(container);
        } catch (err) {
          showToast(err?.message || 'Could not revoke Branch Admin access.', 'error');
        }
      });
    });

    container.querySelectorAll('.att-lifecycle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.stu;
        const action = btn.dataset.action || 'left';
        const stu = students.find(s => s.id === sid);
        if (!stu || typeof store.updateStudentLifecycle !== 'function') return;
        store.updateStudentLifecycle(sid, action, selectedDate);
        showToast(`${stu.name} marked as ${action === 'rejoin' ? 'Rejoined' : 'Left'} (${selectedDate}).`, 'info');
        renderBranchesCoachesView(container);
      });
    });

    container.querySelector('#br-save-daily-rates-btn')?.addEventListener('click', async (ev) => {
      if (isBranchAdminUser || !activeBranch || typeof store.setBranchCoachDailyRates !== 'function') {
        return showToast('Only Super Admin can configure coach per-day salary rates.', 'error');
      }
      const saveBtn = ev.currentTarget;
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
      const defRate = Number(container.querySelector('#br-default-daily-rate')?.value) || 0;
      const applyExisting = Boolean(container.querySelector('#br-apply-existing-logs')?.checked);
      const coachRates = {};
      container.querySelectorAll('.br-coach-rate-inp').forEach(inp => {
        const cid = inp.dataset.coachId;
        const val = String(inp.value || '').trim();
        if (cid && val !== '') coachRates[cid] = Math.max(0, Number(val) || 0);
      });
      const updatedBr = store.setBranchCoachDailyRates(activeBranch.id, {
        defaultRateLkr: defRate,
        coachRates,
        applyToExisting: applyExisting
      });
      if (updatedBr) {
        const syncRes = await (updatedBr._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
        if (syncRes && syncRes.ok === false) {
          showToast(`Saved locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
        } else {
          showToast(`Saved per-day coach salary rates for ${updatedBr.name} (Default Rs. ${defRate.toLocaleString()}/day) & synced to Cloud D1!`, 'success');
        }
        renderBranchesCoachesView(container);
      } else if (saveBtn) {
        saveBtn.disabled = false;
      }
    });

    container.querySelectorAll('.branch-pay-coach-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const coachId = btn.dataset.coachId;
        const prefillAmt = Number(btn.dataset.dueAmt) || 0;
        const cObj = coaches.find(x => x.id === coachId);
        if (!cObj || !activeBranch || typeof store.recordCoachPayment !== 'function') return;
        document.getElementById('NCU-coach-pay-modal')?.remove();
        const todayStr = new Date().toISOString().slice(0, 10);
        const curMoStr = todayStr.slice(0, 7);
        const modal = document.createElement('div');
        modal.id = 'NCU-coach-pay-modal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
        modal.innerHTML = `
          <div class="ds-card" style="max-width:440px;width:100%;padding:18px 20px;border-radius:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--ds-border);">
              <div>
                <h3 style="margin:0;font-size:15.5px;font-weight:800;">Record Coach Payroll</h3>
                <div class="ds-caption">${escapeHtml(cObj.name)} · ${escapeHtml(activeBranch.name)}</div>
              </div>
              <button type="button" id="cpay-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">For Month *</label>
                  <input id="cpay-month" type="month" class="ds-input ds-num" value="${curMoStr}" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Amount (Rs.) *</label>
                  <input id="cpay-amount" type="number" min="0" step="100" class="ds-input ds-num" value="${prefillAmt > 0 ? prefillAmt : (getCoachDailyRateForBranch(activeBranch, cObj) || Number(cObj.baseSalary) || 2500)}" />
                </div>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Category</label>
                  <select id="cpay-category" class="ds-select">
                    <option value="Admin Payout">Admin Payout</option>
                    <option value="Bonus / Incentive">Bonus / Incentive</option>
                    <option value="Advance / Settlement">Advance / Settlement</option>
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Method</label>
                  <select id="cpay-method" class="ds-select">
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Online">Online</option>
                  </select>
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Payment Date</label>
                  <input id="cpay-date" type="date" class="ds-input ds-num" value="${todayStr}" />
                </div>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Department (Head Office / Optional)</label>
                <select id="cpay-department" class="ds-select">
                  <option value="">General / Branch Payroll</option>
                  <option value="IT Department">NCU Head Office · IT Department</option>
                  <option value="Social Work Department">NCU Head Office · Social Work Department</option>
                  <option value="Administration & Finance Department">NCU Head Office · Admin &amp; Finance Dept</option>
                  <option value="Tournament & Arbiting Department">NCU Head Office · Tournament Dept</option>
                  <option value="Media & Design Department">NCU Head Office · Media &amp; Design Dept</option>
                </select>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Note</label>
                <input id="cpay-note" type="text" class="ds-input" placeholder="e.g. Monthly coaching salary payout" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Payment Proof / Transfer Slip Image (Optional)</label>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <input id="cpay-proof-inp" type="file" accept="image/*" class="ds-input" style="flex:1;min-width:180px;padding:6px 10px;height:auto;" />
                  <div id="cpay-proof-prev" style="display:none;align-items:center;gap:6px;"></div>
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;padding-top:10px;border-top:1px solid var(--ds-border);">
              <button type="button" id="cpay-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
              <button type="button" id="cpay-save" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('check', { size: 13 })}<span>Save Payroll</span></button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
        let branchProofImage = '';
        modal.querySelector('#cpay-proof-inp')?.addEventListener('change', async (ev) => {
          const f = ev.target.files?.[0];
          if (!f) return;
          try {
            branchProofImage = await compressProfilePhotoFile(f, 720, 0.82);
            const prev = modal.querySelector('#cpay-proof-prev');
            if (prev) {
              prev.style.display = 'flex';
              prev.innerHTML = `<img src="${escapeHtml(branchProofImage)}" alt="Proof" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:1px solid var(--ds-border);" /><button type="button" id="cpay-proof-rm" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:28px;padding:0 8px;">Remove</button>`;
              prev.querySelector('#cpay-proof-rm')?.addEventListener('click', () => {
                branchProofImage = '';
                prev.style.display = 'none';
                prev.innerHTML = '';
                const inp = modal.querySelector('#cpay-proof-inp');
                if (inp) inp.value = '';
              });
            }
          } catch (err) {
            showToast(err?.message || 'Could not attach proof image.', 'error');
          }
        });
        const closePay = () => modal.remove();
        modal.querySelector('#cpay-close').onclick = closePay;
        modal.querySelector('#cpay-cancel').onclick = closePay;
        bindSafeBackdropClose(modal, closePay);
        modal.querySelector('#cpay-save').onclick = async () => {
          const month = modal.querySelector('#cpay-month')?.value || curMoStr;
          const amount = Number(modal.querySelector('#cpay-amount')?.value) || 0;
          const category = modal.querySelector('#cpay-category')?.value || 'Admin Payout';
          const method = modal.querySelector('#cpay-method')?.value || 'Bank Transfer';
          const dateVal = modal.querySelector('#cpay-date')?.value || todayStr;
          const department = modal.querySelector('#cpay-department')?.value || '';
          const note = modal.querySelector('#cpay-note')?.value?.trim() || '';
          if (amount <= 0) return showToast('Enter a valid payroll amount (> 0).', 'error');
          const saveBtn = modal.querySelector('#cpay-save');
          if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
          const res = store.recordCoachPayment(coachId, activeBranch.id, {
            amount,
            month,
            category,
            method,
            date: `${dateVal}T12:00:00`,
            department,
            note,
            proofImage: branchProofImage
          });
          if (!res) {
            if (saveBtn) saveBtn.disabled = false;
            return showToast('Only Super Admin can record coach payouts.', 'error');
          }
          const syncRes = await (res._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
          closePay();
          if (syncRes && syncRes.ok === false) {
            showToast(`Saved locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
          } else {
            showToast(`Saved ${formatYmLabel(month)} payout Rs. ${res.amount.toLocaleString()} for ${res.coachName} & synced to Cloud D1.`, 'success');
          }
          renderBranchesCoachesView(container);
        };
      });
    });

    container.querySelectorAll('.branch-50-cat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFeatureCategory = btn.dataset.cat || 'ALL';
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.att-fee-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const stu = students.find(s => s.id === btn.dataset.stu);
        if (stu) openMonthlyFeeModal(stu);
      });
    });

    // Day Payment Mode handlers
    container.querySelector('#att-day-fee-apply-btn')?.addEventListener('click', () => {
      if (!activeBranch) return;
      const newRate = Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value) || 0);
      const paidPresentCount = branchStudents.filter(s => {
        const st = attMap[s.id] || '';
        if (st !== 'Present' && st !== 'Late') return false;
        if (isStudentFreeForBranch(s, activeBranch)) return false;
        const entry = existingSession?.dailyPaymentStatus?.[s.id];
        return entry?.status === 'Paid' && Number(entry.amount) !== newRate;
      }).length;
      const includePaid = paidPresentCount > 0
        ? confirm(`Apply Rs. ${newRate.toLocaleString()}/day to ALL present students today, including ${paidPresentCount} already marked Paid?\n\nOK = Update Paid + Unpaid rows to Rs. ${newRate.toLocaleString()}\nCancel = Update only Unpaid (Due) rows`)
        : true;
      store.saveAttendanceSession({
        date: selectedDate,
        branchId: activeBranch.id,
        branchName: activeBranch.name,
        scheduleId: activeSchedule?.id || '',
        isSpecialClass: isActiveSpecialClass,
        eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
        coachName: activeSchedule?.coachName || activeBranch.headCoachName,
        topic: container.querySelector('#att-topic-input')?.value || activeSchedule?.groupName || 'Chess Training Session',
        records: attMap,
        dayFeeRate: newRate,
        forceDayFeeRate: true,
        forceDayFeeIncludePaid: includePaid
      });
      showToast(
        paidPresentCount > 0 && includePaid
          ? `Updated day payment rate for ${selectedDate} to Rs. ${newRate.toLocaleString()}/day (Paid & Due rows updated).`
          : `Updated day payment rate for ${selectedDate} to Rs. ${newRate.toLocaleString()}/day (unpaid rows recalculated).`,
        'success'
      );
      renderBranchesCoachesView(container);
    });

    container.querySelector('#att-day-pay-all-present-btn')?.addEventListener('click', () => {
      if (!activeBranch) return;
      const sess = existingSession || store.saveAttendanceSession({
        date: selectedDate,
        branchId: activeBranch.id,
        branchName: activeBranch.name,
        scheduleId: activeSchedule?.id || '',
        isSpecialClass: isActiveSpecialClass,
        eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
        coachName: activeSchedule?.coachName || activeBranch.headCoachName,
        topic: container.querySelector('#att-topic-input')?.value || activeSchedule?.groupName || 'Chess Training Session',
        records: attMap,
        dayFeeRate: Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value ?? activeSessionDayRate) || 0)
      });
      const rateNow = Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value ?? activeSessionDayRate) || 0);
      const nowIso = new Date().toISOString();
      const patch = {};
      let count = 0;
      branchStudents.forEach(s => {
        const st = attMap[s.id] || '';
        if ((st === 'Present' || st === 'Late') && !isStudentFreeForBranch(s, activeBranch)) {
          const prev = sess?.dailyPaymentStatus?.[s.id];
          if (prev?.status !== 'Paid') {
            const amt = Number(prev?.amount) > 0 ? Math.max(0, Number(prev.amount) || 0) : getStudentDailyRateForBranch(s, activeBranch, rateNow);
            patch[s.id] = { status: 'Paid', amount: amt, method: 'Cash', paidAt: nowIso };
            count++;
          }
        }
      });
      if (count === 0) return showToast('All present students are already marked Paid for today.', 'info');
      store.saveAttendanceSession({
        date: selectedDate,
        branchId: activeBranch.id,
        branchName: activeBranch.name,
        scheduleId: activeSchedule?.id || '',
        isSpecialClass: isActiveSpecialClass,
        eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
        coachName: activeSchedule?.coachName || activeBranch.headCoachName,
        topic: container.querySelector('#att-topic-input')?.value || activeSchedule?.groupName || 'Chess Training Session',
        records: attMap,
        dayFeeRate: rateNow,
        dailyPaymentStatus: patch
      });
      showToast(`Marked ${count} present ${count === 1 ? 'student' : 'students'} Paid for ${selectedDate}!`, 'success');
      renderBranchesCoachesView(container);
    });

    container.querySelectorAll('.att-day-pay-toggle-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeBranch) return;
        const stuId = btn.dataset.stu;
        const nextStatus = btn.dataset.next === 'Paid' ? 'Paid' : 'Due';
        const amt = Math.max(0, Number(btn.dataset.amount) || 0);
        const stu = students.find(s => s.id === stuId);
        let sess = existingSession;
        if (!sess) {
          sess = store.saveAttendanceSession({
            date: selectedDate,
            branchId: activeBranch.id,
            branchName: activeBranch.name,
            scheduleId: activeSchedule?.id || '',
            isSpecialClass: isActiveSpecialClass,
            eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
            coachName: activeSchedule?.coachName || activeBranch.headCoachName,
            topic: container.querySelector('#att-topic-input')?.value || activeSchedule?.groupName || 'Chess Training Session',
            records: attMap,
            dayFeeRate: Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value ?? activeSessionDayRate) || 0)
          });
        }
        if (sess && store.toggleStudentDailyPayment?.(sess.id, stuId, nextStatus, amt, 'Cash')) {
          showToast(`${stu?.name || 'Student'} marked ${nextStatus} (Rs. ${amt.toLocaleString()}) for ${selectedDate}.`, nextStatus === 'Paid' ? 'success' : 'info');
          renderBranchesCoachesView(container);
        }
      });
    });

    const openDayPaymentHistoryModal = (stu) => {
      if (!stu || !activeBranch) return;
      document.getElementById('NCU-day-pay-history-modal')?.remove();
      const renderModal = () => {
        const curSessions = Array.isArray(store.attendanceSessions) ? store.attendanceSessions : [];
        const sum = getStudentDailyPaymentSummary(stu, activeBranch, curSessions, exportMonthYm);
        let modal = document.getElementById('NCU-day-pay-history-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'NCU-day-pay-history-modal';
          modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
          document.body.appendChild(modal);
        }
        modal.innerHTML = `
          <div class="ds-card" style="max-width:620px;width:100%;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;padding:0;">
            <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div>
                <h3 style="margin:0;font-size:16px;font-weight:800;">Day Payment Ledger — ${escapeHtml(stu.name)}</h3>
                <div class="ds-caption">${escapeHtml(activeBranch.name)} · Default rate: Rs. ${getStudentDailyRateForBranch(stu, activeBranch, activeSessionDayRate).toLocaleString()}/day</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                ${(() => {
                  const curStuObj = (Array.isArray(store.customers) ? store.customers.find(x => x && x.id === stu.id) : stu) || stu;
                  const brFreeNow = isStudentFreeForBranch(curStuObj, activeBranch);
                  return `<button type="button" id="dph-toggle-branch-free" data-next="${brFreeNow ? 'Due' : 'Free'}" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:30px;font-size:11px;font-weight:700;${brFreeNow ? 'border-color:#059669;color:#059669;' : 'border-color:#8b5cf6;color:#7c3aed;'}">${brFreeNow ? 'Charge Day Fee (This Branch)' : 'Mark NCU CHILDS (This Branch)'}</button>`;
                })()}
                <button type="button" id="dph-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
              </div>
            </div>
            <div style="padding:12px 20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;border-bottom:1px solid var(--ds-border);background:var(--ds-surface-2);">
              <div><div class="ds-caption">Total Days</div><div class="ds-num" style="font-size:17px;font-weight:800;">${sum.totalDays}</div></div>
              <div><div class="ds-caption">Total Amount</div><div class="ds-num" style="font-size:17px;font-weight:800;">Rs. ${sum.totalAmount.toLocaleString()}</div></div>
              <div><div class="ds-caption">Total Paid</div><div class="ds-num" style="font-size:17px;font-weight:800;color:#059669;">Rs. ${sum.totalPaid.toLocaleString()}</div></div>
              <div><div class="ds-caption">Total Due</div><div class="ds-num" style="font-size:17px;font-weight:800;color:${sum.totalDue > 0 ? '#dc2626' : '#059669'};">Rs. ${sum.totalDue.toLocaleString()}</div></div>
            </div>
            <div style="padding:12px 20px;overflow:auto;display:flex;flex-direction:column;gap:8px;flex:1;">
              ${sum.entries.length === 0 ? `<div class="ds-caption" style="text-align:center;padding:24px;">No attended days recorded for this student yet.</div>` : sum.entries.map(e => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--ds-border);background:var(--ds-surface-2);flex-wrap:wrap;">
                  <div style="min-width:150px;">
                    <div class="ds-num" style="font-weight:800;font-size:13px;">${escapeHtml(e.date)}</div>
                    <div class="ds-caption">${escapeHtml(e.topic || 'Chess Class')}${e.paidAt ? ` · Paid ${new Date(e.paidAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}` : ''}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span class="ds-num" style="font-weight:800;font-size:13px;">Rs. ${e.amount.toLocaleString()}</span>
                    ${e.status === 'Free'
                      ? `<span style="padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(139,92,246,0.14);color:#7c3aed;">NCU CHILDS</span>`
                      : `<button type="button" class="dph-toggle-btn ds-btn ds-btn-sm" data-session-id="${escapeHtml(e.sessionId)}" data-amount="${e.amount}" data-next="${e.status === 'Paid' ? 'Due' : 'Paid'}" style="height:28px;padding:0 11px;border-radius:999px;font-weight:700;font-size:11px;border:1px solid ${e.status === 'Paid' ? '#10b981' : '#ef4444'};background:${e.status === 'Paid' ? '#10b981' : 'rgba(239,68,68,0.12)'};color:${e.status === 'Paid' ? '#ffffff' : '#dc2626'};">
                          ${e.status === 'Paid' ? 'Paid ✓' : 'Due · Mark Paid'}
                        </button>`}
                  </div>
                </div>
              `).join('')}
            </div>
            <div style="padding:12px 20px;border-top:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" id="dph-mark-all-paid" class="ds-btn ds-btn-primary ds-btn-sm" ${sum.dueDays === 0 ? 'disabled' : ''} style="background:#059669;border:none;">
                ${Icon('check', { size: 13 })}<span>Mark All Due Days Paid (${sum.dueDays})</span>
              </button>
              <button type="button" id="dph-done" class="ds-btn ds-btn-secondary ds-btn-sm">Close</button>
            </div>
          </div>
        `;
        const close = () => { modal.remove(); renderBranchesCoachesView(container); };
        modal.querySelector('#dph-close').onclick = close;
        modal.querySelector('#dph-done').onclick = close;
        modal.onclick = (ev) => { if (ev.target === modal) close(); };
        modal.querySelector('#dph-toggle-branch-free')?.addEventListener('click', async (ev) => {
          const nextSt = ev.currentTarget.dataset.next || 'Due';
          const res = store.setStudentBranchFeeStatus?.(stu.id, activeBranch.id, nextSt, { fallbackRate: activeSessionDayRate });
          if (res?._cloudSyncPromise) {
            try { await res._cloudSyncPromise; } catch (_) {}
          }
          stu = (Array.isArray(store.customers) ? store.customers.find(x => x && x.id === stu.id) : stu) || stu;
          showToast(`${stu.name} is now ${nextSt === 'Free' ? 'NCU CHILDS (Free)' : 'Paying (Day Rate)'} in ${activeBranch.name} only!`, 'success');
          renderModal();
        });
        modal.querySelectorAll('.dph-toggle-btn').forEach(b => {
          b.onclick = () => {
            store.toggleStudentDailyPayment?.(b.dataset.sessionId, stu.id, b.dataset.next, Number(b.dataset.amount) || 0, 'Cash');
            renderModal();
          };
        });
        modal.querySelector('#dph-mark-all-paid')?.addEventListener('click', () => {
          sum.entries.filter(e => e.status === 'Due' && e.amount > 0).forEach(e => {
            store.toggleStudentDailyPayment?.(e.sessionId, stu.id, 'Paid', e.amount, 'Cash');
          });
          showToast(`Marked all ${sum.dueDays} due days Paid for ${stu.name}!`, 'success');
          renderModal();
        });
      };
      renderModal();
    };

    container.querySelectorAll('.att-branch-free-toggle-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const stuId = btn.dataset.stu;
        const nextSt = btn.dataset.next || 'Due';
        const stuObj = students.find(s => s.id === stuId);
        if (!stuObj || !activeBranch) return;
        btn.disabled = true;
        const res = store.setStudentBranchFeeStatus?.(stuId, activeBranch.id, nextSt, { fallbackRate: activeSessionDayRate });
        let syncRes = { ok: true };
        try {
          if (res?._cloudSyncPromise) syncRes = (await res._cloudSyncPromise) || { ok: true };
        } catch (err) {
          syncRes = { ok: false, error: err?.message || 'Cloud sync failed' };
        }
        if (syncRes && syncRes.ok === false) {
          showToast(`Failed to update ${stuObj.name} in Cloud D1: ${syncRes.error || 'Sync error'}`, 'error');
        } else {
          showToast(`${stuObj.name} switched to ${nextSt === 'Free' ? 'NCU CHILDS (Free)' : 'Paying (Day Rate)'} in ${activeBranch.name} only (other branches unchanged)!`, 'success');
        }
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.att-day-pay-history-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const stu = students.find(s => s.id === btn.dataset.stu);
        if (stu) openDayPaymentHistoryModal(stu);
      });
    });

    container.querySelectorAll('.att-fee-print-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const stu = students.find(s => s.id === btn.dataset.stu);
        if (!stu) return;
        const ord = store.getOrCreateMonthlyFeeOrder?.(stu.id);
        if (ord) {
          const m = await import('./InvoiceModal.js');
          m.openInvoiceModal(ord, store);
        }
      });
    });

    container.querySelector('#att-remind-fee-due-btn')?.addEventListener('click', () => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      const dueList = branchStudents.filter(s => s.feeStatus === 'Due' || (s.lastFeePaidMonth && s.lastFeePaidMonth !== currentMonth && s.feeStatus !== 'Paid'));
      if (!dueList.length) return showToast('All students in this branch are Paid for this month.', 'success');
      dueList.forEach((s, idx) => {
        setTimeout(() => {
          const msg = `*NINTAVUR CHESS UNION — FEE REMINDER*\nHello ${s.parentName || 'Parent'},\nThis is a friendly reminder that *${s.name}*'s monthly academy fee (Rs. ${(Number(s.monthlyFee) || 4500).toLocaleString()}) for *${currentMonth}* is currently *Due*.\nThank you!`;
          sendWhatsAppToStudent(s, msg);
        }, idx * 450);
      });
      showToast(`Launching WhatsApp fee reminders for ${dueList.length} due students...`, 'info');
    });

    const buildReminderMessage = (stu, classTime) => {
      const st = attMap[stu.id] || 'Present';
      const branchLabel = activeBranch?.name || 'NINTAVUR CHESS UNION';
      const classTopic = (container.querySelector('#att-topic-input')?.value || activeSchedule?.groupName || 'Chess Training Session').trim();
      const timeText = classTime
        || (activeSchedule?.startTime && activeSchedule?.endTime ? `${activeSchedule.startTime} – ${activeSchedule.endTime}` : activeSchedule?.startTime)
        || activeBranch?.schedule
        || 'Scheduled Class Time';
      const coachLabel = activeSchedule?.coachName || activeBranch?.headCoachName || 'NCU Academy Coach';
      const stuLine = `*Student:* ${stu.name}${stu.studentNo ? ` (${stu.studentNo})` : ''}`;
      const greet = `Assalamu Alaikum / Dear ${stu.parentName || 'Parent'},`;

      // 1. ABSENT MESSAGE
      if (st === 'Absent') {
        const dSum = isDailyPaymentBranch ? getStudentDailyPaymentSummary(stu, activeBranch, sessions, exportMonthYm) : null;
        const dueLine = isDailyPaymentBranch && dSum?.monthDue > 0
          ? `\n*Pending Month Due:* Rs. ${Math.round(dSum.monthDue).toLocaleString()}`
          : '';
        return [
          `*NINTAVUR CHESS UNION*`,
          `_Class Attendance Notice — Absent_`,
          ``,
          greet,
          ``,
          `We noticed that your child was *ABSENT* from today's chess class.`,
          ``,
          stuLine,
          `*Branch:* ${branchLabel}`,
          `*Class:* ${classTopic}`,
          `*Date:* ${selectedDate}`,
          `*Time:* ${timeText}`,
          `*Coach:* ${coachLabel}`,
          `*Attendance:* ABSENT ❌${dueLine}`,
          `*Current Attendance:* ${stu.attendancePct ?? 100}%`,
          ``,
          `We hope everything is well and look forward to seeing him/her in the next class!`,
          ``,
          `— *Nintavur Chess Union*`
        ].join('\n');
      }

      // 2. DAY PAYMENT BRANCH (PAID RECEIPT / DUE REMINDER)
      if (isDailyPaymentBranch && !isStudentFreeForBranch(stu, activeBranch)) {
        const savedEntry = existingSession?.dailyPaymentStatus?.[stu.id];
        const amt = Number(savedEntry?.amount) > 0
          ? Math.round(Number(savedEntry.amount))
          : getStudentDailyRateForBranch(stu, activeBranch, activeSessionDayRate);
        const isPaidToday = savedEntry?.status === 'Paid';
        const dSum = getStudentDailyPaymentSummary(stu, activeBranch, sessions, exportMonthYm);

        if (isPaidToday) {
          const paidTimeStr = (() => {
            try {
              const dt = savedEntry?.paidAt ? new Date(savedEntry.paidAt) : new Date();
              return dt.toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' });
            } catch (_) {
              return selectedDate;
            }
          })();
          const remLine = dSum?.monthDue > 0
            ? `\n*Remaining Month Due:* Rs. ${Math.round(dSum.monthDue).toLocaleString()}`
            : `\n*Month Balance:* Settled ✅`;
          return [
            `*NINTAVUR CHESS UNION*`,
            `_Official Payment Receipt — PAID_`,
            ``,
            greet,
            ``,
            `We confirm that your child has *PAID* the class fee. Thank you!`,
            ``,
            stuLine,
            `*Branch:* ${branchLabel}`,
            `*Class:* ${classTopic}`,
            `*Date:* ${selectedDate}`,
            `*Class Time:* ${timeText}`,
            `*Amount Paid:* Rs. ${amt.toLocaleString()}`,
            `*Paid At:* ${paidTimeStr}`,
            `*Status:* PAID ✅${remLine}`,
            ``,
            `Thank you for your continued support!`,
            ``,
            `— *Nintavur Chess Union*`
          ].join('\n');
        }

        const moDueTotal = Math.max(amt, Math.round(dSum?.monthDue || 0));
        return [
          `*NINTAVUR CHESS UNION*`,
          `_Fee Due Reminder — Daily Payment_`,
          ``,
          greet,
          ``,
          `Your child attended today's chess class, and the fee payment is currently *DUE*.`,
          ``,
          stuLine,
          `*Branch:* ${branchLabel}`,
          `*Class:* ${classTopic}`,
          `*Date:* ${selectedDate}`,
          `*Class Time:* ${timeText}`,
          `*Today's Fee Due:* Rs. ${amt.toLocaleString()}`,
          `*Total Month Due:* Rs. ${moDueTotal.toLocaleString()}`,
          `*Status:* DUE ⏳`,
          ``,
          `Kindly arrange the payment at your earliest convenience. Thank you!`,
          ``,
          `— *Nintavur Chess Union*`
        ].join('\n');
      }

      // 3. MONTHLY BRANCH (PAID / DUE)
      const feeSum = getStudentFeeMonthEntries(stu);
      const stuEnr = activeBranch ? getStudentBranchEnrollment(stu, activeBranch) : null;
      const stuMoFee = Math.max(0, Number(stuEnr?.monthlyFee ?? stu.monthlyFee ?? activeBranch?.defaultStudentFeeLkr ?? 0) || 0);
      if (stu.feeStatus === 'Paid' && feeSum.dueCount === 0) {
        return [
          `*NINTAVUR CHESS UNION*`,
          `_Attendance & Payment Confirmation_`,
          ``,
          greet,
          ``,
          `Your child attended today's chess class and monthly fees are *PAID*.`,
          ``,
          stuLine,
          `*Branch:* ${branchLabel}`,
          `*Class:* ${classTopic}`,
          `*Date:* ${selectedDate}`,
          `*Time:* ${timeText}`,
          `*Coach:* ${coachLabel}`,
          `*Fee Status:* PAID ✅`,
          ``,
          `Thank you for your continued support!`,
          ``,
          `— *Nintavur Chess Union*`
        ].join('\n');
      }

      if (feeSum.dueCount > 0 && stu.feeStatus !== 'Free') {
        const dueTotal = feeSum.dueCount * stuMoFee;
        return [
          `*NINTAVUR CHESS UNION*`,
          `_Fee Due Reminder_`,
          ``,
          greet,
          ``,
          `Your child attended today's chess class. Please note the pending monthly fee:`,
          ``,
          stuLine,
          `*Branch:* ${branchLabel}`,
          `*Class:* ${classTopic}`,
          `*Date:* ${selectedDate}`,
          `*Time:* ${timeText}`,
          `*Unpaid Months:* ${feeSum.dueCount}`,
          `*Amount Due:* Rs. ${dueTotal.toLocaleString()}`,
          `*Status:* DUE ⏳`,
          ``,
          `Kindly settle the payment at your earliest convenience. Thank you!`,
          ``,
          `— *Nintavur Chess Union*`
        ].join('\n');
      }

      return [
        `*NINTAVUR CHESS UNION*`,
        `_Class Attendance Reminder_`,
        ``,
        greet,
        ``,
        `Reminder for your child's chess class:`,
        ``,
        stuLine,
        `*Branch:* ${branchLabel}`,
        `*Class:* ${classTopic}`,
        `*Date:* ${selectedDate}`,
        `*Time:* ${timeText}`,
        `*Coach:* ${coachLabel}`,
        ``,
        `— *Nintavur Chess Union*`
      ].join('\n');
    };

    container.querySelectorAll('.att-wa-remind').forEach(btn => {
      btn.addEventListener('click', () => {
        const stu = students.find(s => s.id === btn.dataset.stu);
        if (!stu) return;
        sendWhatsAppToStudent(stu, buildReminderMessage(stu));
      });
    });

    const openBulkWhatsAppModal = (targetStudents, title) => {
      if (!targetStudents.length) {
        return showToast('No students in this reminder list.', 'info');
      }
      const existing = document.getElementById('NCU-bulk-wa-modal');
      if (existing) existing.remove();

      const defaultTime = activeSchedule?.startTime || activeBranch?.schedule || '4:30 PM';
      const modal = document.createElement('div');
      modal.id = 'NCU-bulk-wa-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.65);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
      modal.innerHTML = `
        <div class="ds-card" style="max-width:620px;width:100%;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;padding:0;">
          <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:700;">${escapeHtml(title)} (${targetStudents.length})</h3>
              <div class="ds-caption">Send personalized WhatsApp class-time reminders to parents</div>
            </div>
            <button type="button" id="bulk-wa-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
          </div>
          <div style="padding:14px 20px;border-bottom:1px solid var(--ds-border);display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;">
            <div style="flex:1;min-width:180px;">
              <label class="ds-caption" style="display:block;font-weight:600;margin-bottom:4px;">Class Time</label>
              <input id="bulk-wa-time" class="ds-input" value="${escapeHtml(defaultTime)}" placeholder="e.g., 4:30 PM - 6:00 PM" style="width:100%;"/>
            </div>
            <button type="button" id="bulk-wa-send-all" class="ds-btn ds-btn-primary" style="background:linear-gradient(135deg,#16a34a,#15803d);border:none;">
              ${Icon('send', { size: 14 })}
              <span>Send All (${targetStudents.length}) Now</span>
            </button>
            <button type="button" id="bulk-wa-copy-all" class="ds-btn ds-btn-secondary">
              ${Icon('copy', { size: 14 })}
              <span>Copy All</span>
            </button>
          </div>
          <div style="padding:14px 20px;overflow:auto;display:flex;flex-direction:column;gap:8px;">
            ${targetStudents.map((s, i) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--ds-border);border-radius:10px;background:var(--ds-surface-2);">
                <div>
                  <div style="font-weight:600;font-size:13px;">${i + 1}. ${escapeHtml(s.name)} <span class="ds-caption">(${attMap[s.id] || 'Present'})</span></div>
                  <div class="ds-caption">Parent: ${escapeHtml(s.parentName || 'Parent')} · WA: ${escapeHtml(s.whatsappPhone || s.parentPhone || s.phone || 'Not set')}</div>
                </div>
                <button type="button" class="bulk-wa-one ds-btn ds-btn-secondary ds-btn-sm" data-stu="${escapeHtml(s.id)}" style="color:#15803d;border-color:#22c55e;">
                  ${Icon('message-circle', { size: 13 })}
                  <span>Send</span>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelector('#bulk-wa-close').onclick = () => modal.remove();
      modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

      modal.querySelectorAll('.bulk-wa-one').forEach(b => {
        b.onclick = () => {
          const s = targetStudents.find(x => x.id === b.dataset.stu);
          const timeVal = modal.querySelector('#bulk-wa-time')?.value?.trim();
          if (s) sendWhatsAppToStudent(s, buildReminderMessage(s, timeVal));
        };
      });

      modal.querySelector('#bulk-wa-copy-all').onclick = async () => {
        const timeVal = modal.querySelector('#bulk-wa-time')?.value?.trim();
        const allText = targetStudents.map(s => `[${s.name} - ${s.whatsappPhone || s.parentPhone || s.phone || 'No Phone'}]\n${buildReminderMessage(s, timeVal)}`).join('\n\n---\n\n');
        try {
          await navigator.clipboard.writeText(allText);
          showToast(`Copied ${targetStudents.length} parent WhatsApp reminders!`, 'success');
        } catch (_) {
          showToast('Could not access clipboard.', 'error');
        }
      };

      modal.querySelector('#bulk-wa-send-all').onclick = () => {
        const timeVal = modal.querySelector('#bulk-wa-time')?.value?.trim();
        let opened = 0;
        targetStudents.forEach((s, idx) => {
          setTimeout(() => {
            sendWhatsAppToStudent(s, buildReminderMessage(s, timeVal));
          }, idx * 450);
          opened++;
        });
        showToast(`Launching ${opened} WhatsApp parent reminders...`, 'success');
      };
    };

    container.querySelector('#att-remind-absent-btn')?.addEventListener('click', () => {
      const absentList = branchStudents.filter(s => (attMap[s.id] || 'Present') === 'Absent');
      openBulkWhatsAppModal(absentList, 'WhatsApp Reminder — Absent Students');
    });

    container.querySelector('#att-remind-all-btn')?.addEventListener('click', () => {
      openBulkWhatsAppModal(branchStudents, 'WhatsApp Class-Time Reminder — All Parents');
    });

    container.querySelector('#att-mark-all-present')?.addEventListener('click', () => {
      const studentHours = {};
      branchStudents.forEach(s => {
        attMap[s.id] = 'Present';
        studentHours[s.id] = Number(s.hoursPerDay ?? s.dailyHours) || 2;
      });
      store.saveAttendanceSession({
        date: selectedDate,
        branchId: activeBranch?.id,
        branchName: activeBranch?.name,
        scheduleId: activeSchedule?.id || '',
        isSpecialClass: isActiveSpecialClass,
        eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
        coachName: activeSchedule?.coachName || activeBranch?.headCoachName,
        topic: container.querySelector('#att-topic-input')?.value || '',
        records: attMap,
        studentHours,
        ...(isDailyPaymentBranch ? { dayFeeRate: Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value ?? activeSessionDayRate) || 0) } : {})
      });
      showToast(`Marked all ${branchStudents.length} students Present for ${selectedDate}!`, 'success');
      renderBranchesCoachesView(container);
    });

    container.querySelector('#att-save-btn')?.addEventListener('click', () => {
      if (!activeBranch) return;
      const hasAnyMarked = Object.values(attMap).some(v => v === 'Present' || v === 'Absent' || v === 'Late');
      const studentHours = {};
      if (!hasAnyMarked) {
        branchStudents.forEach(s => { attMap[s.id] = 'Present'; });
      }
      const cleanRecords = {};
      Object.entries(attMap).forEach(([sid, val]) => {
        if (val === 'Present' || val === 'Absent' || val === 'Late') {
          cleanRecords[sid] = val;
          if (val === 'Present' || val === 'Late') {
            const sObj = students.find(x => x.id === sid);
            studentHours[sid] = Number(sObj?.hoursPerDay ?? sObj?.dailyHours) || 2;
          }
        }
      });
      store.saveAttendanceSession({
        date: selectedDate,
        branchId: activeBranch.id,
        branchName: activeBranch.name,
        scheduleId: activeSchedule?.id || '',
        isSpecialClass: isActiveSpecialClass,
        eligibleStudentIds: isActiveSpecialClass ? branchStudents.map(s => s.id) : undefined,
        coachName: activeSchedule?.coachName || activeBranch.headCoachName,
        topic: container.querySelector('#att-topic-input')?.value || 'Chess Training Session',
        records: cleanRecords,
        studentHours,
        ...(isDailyPaymentBranch ? { dayFeeRate: Math.max(0, Number(container.querySelector('#att-day-fee-input')?.value ?? activeSessionDayRate) || 0) } : {})
      });
      showToast(`Attendance saved for ${activeBranch.name} (${selectedDate})! Student attendance % updated.`, 'success');
      renderBranchesCoachesView(container);
    });

    container.querySelectorAll('.att-load-date').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedDate = btn.dataset.date;
        activeBranchSection = 'attendance';
        renderBranchesCoachesView(container);
      });
    });
  }

  // Branches tab handlers
  if (_branchMapTeardown) {
    try { _branchMapTeardown(); } catch (_) {}
    _branchMapTeardown = null;
  }
  if (activeSubTab === 'branches') {
    const mapHost = container.querySelector('#bc-nintavur-map-root');
    if (mapHost) {
      mapHost.innerHTML = `<div class="ui-card" style="padding:16px;"><div class="ui-skeleton" style="height:320px;border-radius:18px;"></div></div>`;
      import('./BranchLocationMap.js').then(({ mountBranchLocationMap }) => {
        if (!mapHost.isConnected) return;
        if (_branchMapTeardown) { try { _branchMapTeardown(); } catch (_) {} }
        _branchMapTeardown = mountBranchLocationMap(mapHost, {
          store,
          branches,
          selectedBranchId,
          canEdit: store.currentUser?.role !== 'viewer',
          compact: false
        });
      }).catch((err) => {
        if (mapHost.isConnected) {
          mapHost.innerHTML = `<div class="ui-card" style="padding:16px;color:var(--danger);">Unable to load 3D map: ${escapeHtml(err?.message || 'Error')}</div>`;
        }
      });
    }
    container.querySelector('#br-toggle-form-btn')?.addEventListener('click', () => {
      if (showBranchForm) {
        showBranchForm = false;
        editingBranchId = null;
      } else {
        editingBranchId = null;
        showBranchForm = true;
      }
      renderBranchesCoachesView(container);
    });

    if (typeof window !== 'undefined' && window._ncuBrEscHandler) {
      document.removeEventListener('keydown', window._ncuBrEscHandler);
      window._ncuBrEscHandler = null;
    }

    const closeBrModal = () => {
      if (typeof window !== 'undefined' && window._ncuBrEscHandler) {
        document.removeEventListener('keydown', window._ncuBrEscHandler);
        window._ncuBrEscHandler = null;
      }
      showBranchForm = false;
      editingBranchId = null;
      renderBranchesCoachesView(container);
    };

    container.querySelector('#br-cancel-btn')?.addEventListener('click', closeBrModal);
    bindSafeBackdropClose(container.querySelector('#br-form-modal'), closeBrModal);

    if (showBranchForm && typeof window !== 'undefined') {
      window._ncuBrEscHandler = (ev) => {
        if (ev.key === 'Escape') closeBrModal();
      };
      document.addEventListener('keydown', window._ncuBrEscHandler);
    }

    container.querySelector('#br-transfer-coach-search')?.addEventListener('input', (e) => {
      const q = String(e.target.value || '').trim().toLowerCase();
      container.querySelectorAll('.br-transfer-coach-item').forEach(el => {
        el.style.display = (!q || (el.dataset.search || '').includes(q)) ? 'flex' : 'none';
      });
    });
    container.querySelector('#br-transfer-stu-search')?.addEventListener('input', (e) => {
      const q = String(e.target.value || '').trim().toLowerCase();
      container.querySelectorAll('.br-transfer-stu-item').forEach(el => {
        el.style.display = (!q || (el.dataset.search || '').includes(q)) ? 'flex' : 'none';
      });
    });
    container.querySelector('#br-transfer-stu-all')?.addEventListener('click', () => {
      container.querySelectorAll('.br-transfer-stu-item').forEach(el => {
        if (el.style.display !== 'none') {
          const cb = el.querySelector('.br-transfer-stu-chk');
          if (cb) cb.checked = true;
        }
      });
    });
    container.querySelector('#br-transfer-stu-none')?.addEventListener('click', () => {
      container.querySelectorAll('.br-transfer-stu-chk').forEach(cb => { cb.checked = false; });
    });

    container.querySelector('#br-save-btn')?.addEventListener('click', () => {
      const name = container.querySelector('#br-name')?.value?.trim();
      if (!name) return showToast('Please enter Branch Name.', 'error');
      const selectedCoachIds = Array.from(container.querySelectorAll('.br-transfer-coach-chk:checked')).map(cb => cb.value);
      const selectedStudentIds = Array.from(container.querySelectorAll('.br-transfer-stu-chk:checked')).map(cb => cb.value);
      const coachId = container.querySelector('#br-coach')?.value || selectedCoachIds[0] || '';
      const finalCoachIds = Array.from(new Set([...selectedCoachIds, ...(coachId ? [coachId] : [])].map(String).filter(Boolean)));
      const savedBranch = store.saveBranch({
        id: container.querySelector('#br-id')?.value || undefined,
        name,
        city: container.querySelector('#br-city')?.value?.trim() || '',
        phone: container.querySelector('#br-phone')?.value?.trim() || '',
        address: container.querySelector('#br-address')?.value?.trim() || '',
        headCoachId: coachId,
        coachIds: finalCoachIds,
        tablePairs: Number(container.querySelector('#br-pairs')?.value) || 6,
        capacity: Number(container.querySelector('#br-capacity')?.value) || 32,
        monthlyTarget: Number(container.querySelector('#br-target')?.value) || 150000,
        schedule: container.querySelector('#br-schedule')?.value?.trim() || ''
      });

      let movedCoaches = 0;
      let movedStudents = 0;
      if (savedBranch?.id) {
        const bIdStr = String(savedBranch.id);
        const selectedCoachSet = new Set(finalCoachIds);
        (store.coaches || []).forEach(cObj => {
          if (!cObj) return;
          const cid = String(cObj.id || '');
          const prevIds = Array.from(new Set([
            ...(Array.isArray(cObj.branchIds) ? cObj.branchIds.map(String) : []),
            ...(cObj.branchId ? [String(cObj.branchId)] : [])
          ].filter(Boolean)));
          const isSelected = selectedCoachSet.has(cid);
          const alreadyHas = prevIds.includes(bIdStr);
          if (isSelected && !alreadyHas) {
            const nextIds = Array.from(new Set([...prevIds, bIdStr]));
            store.saveCoach({
              ...cObj,
              branchIds: nextIds,
              branchId: cObj.branchId || savedBranch.id,
              branchName: cObj.branchName || savedBranch.name
            });
            movedCoaches++;
          } else if (!isSelected && alreadyHas && editingBranchId) {
            const nextIds = prevIds.filter(id => id !== bIdStr);
            const fallbackBr = nextIds[0] ? (store.branches || []).find(b => String(b.id) === nextIds[0]) : null;
            store.saveCoach({
              ...cObj,
              branchIds: nextIds,
              branchId: String(cObj.branchId || '') === bIdStr ? (fallbackBr?.id || '') : cObj.branchId,
              branchName: String(cObj.branchId || '') === bIdStr ? (fallbackBr?.name || '') : cObj.branchName
            });
          }
        });
        selectedStudentIds.forEach(sid => {
          const sObj = (store.customers || []).find(x => String(x.id) === String(sid));
          if (sObj && String(sObj.branchId || '') !== bIdStr) {
            store.saveStudent({ ...sObj, branchId: savedBranch.id, branchName: savedBranch.name });
            movedStudents++;
          }
        });
        if (movedCoaches > 0 || movedStudents > 0 || finalCoachIds.length > 0) {
          store.syncAllBranchCoachesToStudents?.(savedBranch.id);
          store.syncAllBranchStudentsToSchedules?.(savedBranch.id);
        }
      }

      const wasCreatingNew = !editingBranchId;
      showBranchForm = false;
      editingBranchId = null;
      const suffix = (movedCoaches > 0 || movedStudents > 0)
        ? ` · Assigned ${movedCoaches} coach${movedCoaches === 1 ? '' : 'es'} & ${movedStudents} student${movedStudents === 1 ? '' : 's'}!`
        : ' & 3D space updated!';
      showToast(`Branch "${name}" saved${suffix}`, 'success');
      if (wasCreatingNew && savedBranch?.id) {
        selectedBranchId = savedBranch.id;
        selectedClassId = 'ALL';
        activeSubTab = 'attendance';
        activeBranchSection = 'attendance';
        renderBranchesCoachesView(container);
        openPostCreateBranchModal(savedBranch);
      } else {
        renderBranchesCoachesView(container);
      }
    });

    container.querySelector('#br-reset-btn')?.addEventListener('click', () => {
      editingBranchId = null;
      if (container.querySelector('#br-id')) container.querySelector('#br-id').value = '';
      if (container.querySelector('#br-name')) container.querySelector('#br-name').value = '';
      if (container.querySelector('#br-city')) container.querySelector('#br-city').value = '';
      if (container.querySelector('#br-phone')) container.querySelector('#br-phone').value = '';
      if (container.querySelector('#br-address')) container.querySelector('#br-address').value = '';
      if (container.querySelector('#br-form-title')) container.querySelector('#br-form-title').textContent = 'Create New Academy Branch';
    });

    container.querySelector('#br-reorder-toggle-btn')?.addEventListener('click', () => {
      isReorderingBranches = !isReorderingBranches;
      renderBranchesCoachesView(container);
    });
    container.querySelector('#br-reorder-done-btn')?.addEventListener('click', () => {
      isReorderingBranches = false;
      renderBranchesCoachesView(container);
    });

    if (isReorderingBranches) {
      let dragSrcId = '';
      const orderedIds = () => branches.map(b => String(b.id));
      const commitOrder = (nextIds) => {
        store.reorderBranches?.(nextIds);
        renderBranchesCoachesView(container);
      };
      container.querySelectorAll('.br-move-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = String(btn.dataset.id || '');
          const dir = Number(btn.dataset.dir) || 0;
          const ids = orderedIds();
          const from = ids.indexOf(id);
          const to = from + dir;
          if (from < 0 || to < 0 || to >= ids.length) return;
          const [moved] = ids.splice(from, 1);
          ids.splice(to, 0, moved);
          commitOrder(ids);
        });
      });
      container.querySelectorAll('.ncu-br-mesh-card[draggable="true"]').forEach(card => {
        card.addEventListener('dragstart', (e) => {
          dragSrcId = String(card.dataset.id || '');
          card.classList.add('is-dragging');
          try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragSrcId); } catch (_) {}
        });
        card.addEventListener('dragend', () => {
          dragSrcId = '';
          container.querySelectorAll('.ncu-br-mesh-card').forEach(c => c.classList.remove('is-dragging', 'is-drag-over'));
        });
        card.addEventListener('dragover', (e) => {
          e.preventDefault();
          try { e.dataTransfer.dropEffect = 'move'; } catch (_) {}
          if (String(card.dataset.id || '') !== dragSrcId) card.classList.add('is-drag-over');
        });
        card.addEventListener('dragleave', () => card.classList.remove('is-drag-over'));
        card.addEventListener('drop', (e) => {
          e.preventDefault();
          card.classList.remove('is-drag-over');
          const srcId = dragSrcId || (() => { try { return e.dataTransfer.getData('text/plain'); } catch (_) { return ''; } })();
          const targetId = String(card.dataset.id || '');
          if (!srcId || !targetId || srcId === targetId) return;
          const ids = orderedIds();
          const from = ids.indexOf(srcId);
          const to = ids.indexOf(targetId);
          if (from < 0 || to < 0) return;
          const [moved] = ids.splice(from, 1);
          ids.splice(to, 0, moved);
          commitOrder(ids);
        });
      });
    }

    container.querySelectorAll('.br-open-table, .br-card-clickable').forEach(el => {
      el.addEventListener('click', () => {
        if (isReorderingBranches) return;
        selectedBranchId = el.dataset.id;
        selectedBranchCoachScheduleMap.__global = '';
        selectedClassId = 'ALL';
        activeBranchSection = 'attendance';
        attendanceStep = 'students';
        activeSubTab = 'attendance';
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.br-settings-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedBranchId = btn.dataset.id;
        selectedBranchCoachScheduleMap.__global = '';
        activeSubTab = 'attendance';
        activeBranchSection = 'settings';
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.br-add-stu-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const b = branches.find(x => x.id === btn.dataset.id);
        openAddStudentToBranchModal(b);
      });
    });

    container.querySelectorAll('.br-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = branches.find(x => x.id === btn.dataset.id);
        if (!b) return;
        editingBranchId = b.id;
        showBranchForm = true;
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.br-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!isSuperAdminUser) {
          showToast('Only Super Admin can delete academy branches.', 'error');
          return;
        }
        if (confirm('Delete this academy branch?')) {
          const ok = store.deleteBranch(btn.dataset.id);
          if (ok) {
            showToast('Branch deleted.', 'info');
            renderBranchesCoachesView(container);
          }
        }
      });
    });
  }

  // Coaches tab handlers
  if (activeSubTab === 'coaches') {
    container.querySelector('#coa-toggle-form-btn')?.addEventListener('click', () => {
      if (showCoachForm) {
        showCoachForm = false;
        editingCoachId = null;
      } else {
        editingCoachId = null;
        showCoachForm = true;
      }
      renderBranchesCoachesView(container);
    });

    if (typeof window !== 'undefined' && window._ncuCoaEscHandler) {
      document.removeEventListener('keydown', window._ncuCoaEscHandler);
      window._ncuCoaEscHandler = null;
    }

    const closeCoaModal = () => {
      if (typeof window !== 'undefined' && window._ncuCoaEscHandler) {
        document.removeEventListener('keydown', window._ncuCoaEscHandler);
        window._ncuCoaEscHandler = null;
      }
      showCoachForm = false;
      editingCoachId = null;
      renderBranchesCoachesView(container);
    };

    container.querySelector('#coa-cancel-btn')?.addEventListener('click', closeCoaModal);
    bindSafeBackdropClose(container.querySelector('#coa-form-modal'), closeCoaModal);

    let _bcIntlEditorCtrl = null;
    if (showCoachForm && typeof window !== 'undefined') {
      const _bcIntlEditObj = coaches.find(c => c.id === editingCoachId) || null;
      _bcIntlEditorCtrl = (!isBranchAdminUser && store.isSuperAdmin?.())
        ? bindInternationalEditor(container, {
            containerId: 'bc-coa-intl-editor',
            initialCountries: Array.isArray(_bcIntlEditObj?.internationalCountries) ? _bcIntlEditObj.internationalCountries : []
          })
        : null;
      window._ncuCoaEscHandler = (ev) => {
        if (ev.key === 'Escape') closeCoaModal();
      };
      document.addEventListener('keydown', window._ncuCoaEscHandler);
    }

    container.querySelector('#coa-post')?.addEventListener('change', (e) => {
      const floorSel = container.querySelector('#coa-floor');
      if (!floorSel || editingCoachId) return;
      const p = String(e.target.value || '').toLowerCase();
      if ((p.includes('president') && !p.includes('vice')) || p.includes('ceo')) floorSel.value = '5';
      else if (p.includes('vice') || p.includes('secretary') || p.includes('treasurer') || p.includes('director')) floorSel.value = '4';
      else if (p.includes('head coach')) floorSel.value = '3';
      else if (p.includes('assistant')) floorSel.value = '1';
      else floorSel.value = '2';
    });

    container.querySelector('#coa-photo-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = '';
      try {
        const dataUrl = await openProfilePhotoCropModal(file, { title: 'Crop & Fit Coach Photo', maxSize: 420 });
        const dataInput = container.querySelector('#coa-photo-data');
        const prev = container.querySelector('#coa-photo-preview');
        const clr = container.querySelector('#coa-photo-clear');
        if (dataInput) dataInput.value = dataUrl;
        if (prev) prev.innerHTML = `<img src="${dataUrl}" alt="Coach Preview" style="width:100%;height:100%;object-fit:cover;" />`;
        if (clr) clr.style.display = 'inline-flex';
      } catch (err) {
        if (err?.message !== 'CANCELLED') {
          showToast(err?.message || 'Could not load image.', 'error');
        }
      }
    });

    container.querySelector('#coa-photo-clear')?.addEventListener('click', () => {
      const dataInput = container.querySelector('#coa-photo-data');
      const fileInput = container.querySelector('#coa-photo-input');
      const prev = container.querySelector('#coa-photo-preview');
      const clr = container.querySelector('#coa-photo-clear');
      if (dataInput) dataInput.value = '';
      if (fileInput) fileInput.value = '';
      if (prev) prev.innerHTML = Icon('user', { size: 24 });
      if (clr) clr.style.display = 'none';
    });

    container.querySelector('#coa-save-btn')?.addEventListener('click', async () => {
      const name = container.querySelector('#coa-name')?.value?.trim();
      if (!name) return showToast('Please enter Full Name.', 'error');
      const post = container.querySelector('#coa-post')?.value || 'FIDE Coach';
      const towerFloor = Number(container.querySelector('#coa-floor')?.value) || 2;
      const email = (container.querySelector('#coa-email')?.value?.trim() || '').toLowerCase();
      const portalEnabled = Boolean(container.querySelector('#coa-portal-enabled')?.checked);
      const portalAllowGoogle = Boolean(container.querySelector('#coa-portal-google')?.checked);
      const portalPassword = container.querySelector('#coa-portal-password')?.value?.trim() || '';
      const prevEmail = editingCoachId ? (coaches.find(c => c.id === editingCoachId)?.email || '') : '';
      const curYm = new Date().toISOString().slice(0, 7);
      const dailyRateRaw = String(container.querySelector('#coa-daily-rate')?.value ?? '').trim();
      const parsedDailyRate = dailyRateRaw !== '' ? Math.max(0, Number(dailyRateRaw) || 0) : null;
      const syncRateChecked = Boolean(container.querySelector('#coa-sync-rate')?.checked);
      const savedCoa = store.saveCoach({
        id: container.querySelector('#coa-id')?.value || undefined,
        name,
        post,
        towerFloor,
        photoUrl: container.querySelector('#coa-photo-data')?.value ?? '',
        fideTitle: container.querySelector('#coa-title')?.value || 'FI (FIDE Instructor)',
        branchId: container.querySelector('#coa-branch')?.value || '',
        fideId: container.querySelector('#coa-fide')?.value?.trim() || '',
        fideRating: (() => { const raw = String(container.querySelector('#coa-rating')?.value ?? '').trim(); const n = Number(raw); return raw && Number.isFinite(n) && n > 0 ? n : 0; })(),
        phone: container.querySelector('#coa-phone')?.value?.trim() || '',
        email,
        portalEnabled: portalEnabled && Boolean(email),
        portalAllowGoogle,
        baseSalary: (() => { const v = Number(container.querySelector('#coa-salary')?.value); return Number.isFinite(v) && v >= 0 ? v : 1000; })(),
        dailyRateLkr: parsedDailyRate,
        applyDailyRateToLogs: syncRateChecked,
        syncDailyRateMonth: curYm,
        commissionPct: 0,
        specialization: container.querySelector('#coa-spec')?.value?.trim() || '',
        ...(_bcIntlEditorCtrl ? { internationalCountries: _bcIntlEditorCtrl.getCountries() } : {}),
        ...(container.querySelector('#bc-coa-cc-enabled') ? {
          isContentCreator: Boolean(container.querySelector('#bc-coa-cc-enabled')?.checked),
          contentCreatorChannel: container.querySelector('#bc-coa-cc-channel')?.value?.trim() || '',
          contentCreatorUrl: container.querySelector('#bc-coa-cc-url')?.value?.trim() || ''
        } : {})
      });
      try { if (savedCoa?._cloudSyncPromise) await savedCoa._cloudSyncPromise; } catch (_) {}
      if ((email || prevEmail) && typeof store.syncCoachPortalAccount === 'function') {
        try {
          await store.syncCoachPortalAccount(savedCoa, {
            previousEmail: prevEmail,
            portalEnabled: portalEnabled && Boolean(email),
            password: portalPassword,
            allowGoogle: portalAllowGoogle
          });
        } catch (portalErr) {
          showToast(`Coach saved, but portal login setup failed: ${portalErr.message}`, 'warning');
        }
      }
      showCoachForm = false;
      editingCoachId = null;
      if (selectedCoachProfileId && savedCoa?.id) selectedCoachProfileId = savedCoa.id;
      showToast(`${post} "${name}" assigned to Tower Floor ${towerFloor}!`, 'success');
      renderBranchesCoachesView(container);
    });

    container.querySelector('#coa-reset-btn')?.addEventListener('click', () => {
      editingCoachId = null;
      if (container.querySelector('#coa-id')) container.querySelector('#coa-id').value = '';
      if (container.querySelector('#coa-name')) container.querySelector('#coa-name').value = '';
      if (container.querySelector('#coa-fide')) container.querySelector('#coa-fide').value = '';
      if (container.querySelector('#coa-phone')) container.querySelector('#coa-phone').value = '';
      if (container.querySelector('#coa-email')) container.querySelector('#coa-email').value = '';
      if (container.querySelector('#coa-spec')) container.querySelector('#coa-spec').value = '';
      if (container.querySelector('#coa-photo-data')) container.querySelector('#coa-photo-data').value = '';
      if (container.querySelector('#coa-photo-preview')) container.querySelector('#coa-photo-preview').innerHTML = Icon('user', { size: 24 });
      if (container.querySelector('#coa-photo-clear')) container.querySelector('#coa-photo-clear').style.display = 'none';
      if (container.querySelector('#coa-form-title')) container.querySelector('#coa-form-title').textContent = 'Add Official (President / CEO) or Coach';
    });

    container.querySelectorAll('.coa-card-clickable').forEach(card => {
      card.addEventListener('click', () => {
        selectedCoachProfileId = card.dataset.id || null;
        selectedCoachProfileScheduleId = '';
        renderBranchesCoachesView(container);
      });
    });

    // Coach Profile View Handlers
    container.querySelector('#coa-prof-view-as-btn')?.addEventListener('click', () => {
      if (isBranchAdminUser) return;
      const target = coaches.find(x => x.id === selectedCoachProfileId);
      if (!target) return;
      store.setViewAsPreview?.({ mode: 'coach', coachId: target.id, name: target.name });
      showToast(`Previewing Coach Portal as "${target.name}".`, 'info');
      if (typeof window.__navigateToTab === 'function') window.__navigateToTab('coach_portal');
    });
    container.querySelector('#coa-prof-back')?.addEventListener('click', () => {
      selectedCoachProfileId = null;
      selectedCoachProfileScheduleId = '';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#coa-prof-salary-calc')?.addEventListener('click', () => {
      if (typeof window.switchTab === 'function') window.switchTab('salary_calculator');
    });
    container.querySelector('#coa-prof-fide-btn')?.addEventListener('click', async () => {
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (!c) return;
      const mod = await import('./CoachPublicProfileModal.js');
      mod.openCoachPublicProfileModal(c.id, store);
    });
    container.querySelector('#coa-prof-export-pdf-btn')?.addEventListener('click', async () => {
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (!c) return;
      const m = await import('../utils/academyExports.js');
      m.exportCoachFullReportPdf(c, store);
    });
    container.querySelector('#coa-prof-edit')?.addEventListener('click', () => {
      if (isBranchAdminUser) return;
      if (!selectedCoachProfileId) return;
      editingCoachId = selectedCoachProfileId;
      showCoachForm = true;
      renderBranchesCoachesView(container);
    });
    container.querySelector('#coa-prof-wa')?.addEventListener('click', () => {
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (!c) return;
      const msg = buildCoachAttendanceWhatsAppMessage(c, coachLogs, classSchedules, branches, {
        activeBranch: branches.find(b => b.id === c.branchId) || null,
        activeDate: selectedDate
      });
      sendWhatsAppToStudent(c.whatsapp || c.phone, msg);
    });
    container.querySelector('#coa-prof-branch-att')?.addEventListener('click', () => {
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (c?.branchId) selectedBranchId = c.branchId;
      activeBranchSection = 'coaches';
      activeSubTab = 'attendance';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#coa-prof-go-sched')?.addEventListener('click', () => {
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (c?.branchId) selectedBranchId = c.branchId;
      activeBranchSection = 'classes';
      attendanceStep = 'classes';
      activeSubTab = 'attendance';
      renderBranchesCoachesView(container);
    });
    container.querySelector('#coa-att-schedule')?.addEventListener('change', (e) => {
      selectedCoachProfileScheduleId = e.target.value || '';
      renderBranchesCoachesView(container);
    });
    container.querySelectorAll('.coa-status-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextSt = btn.dataset.status || 'Present';
        const hid = container.querySelector('#coa-att-status');
        if (hid) hid.value = nextSt;
        container.querySelectorAll('.coa-status-choice-btn').forEach(b => {
          b.classList.toggle('is-active', b.dataset.status === nextSt);
        });
      });
    });
    container.querySelector('#coa-prof-req-wa-btn')?.addEventListener('click', () => {
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (!c) return;
      const schedSel = container.querySelector('#coa-att-schedule');
      const selOpt = schedSel?.selectedOptions?.[0];
      const dateVal = selOpt?.dataset?.date || container.querySelector('#coa-att-date')?.value || selectedDate;
      const timeFrom = container.querySelector('#coa-att-from')?.value || selOpt?.dataset?.from || '';
      const timeTo = container.querySelector('#coa-att-to')?.value || selOpt?.dataset?.to || '';
      const teaches = container.querySelector('#coa-att-teaches')?.value?.trim() || selOpt?.dataset?.teaches || c.specialization || '';
      const branchIdVal = container.querySelector('#coa-att-branch')?.value || c.branchId || '';
      const brObj = branches.find(b => String(b.id) === String(branchIdVal)) || null;
      openCoachAttendanceRequestWhatsApp(c, {
        activeBranch: brObj,
        date: dateVal,
        timeFrom,
        timeTo,
        teaches,
        statusHint: selOpt?.dataset?.status || '',
        requestedBy: store.currentUser?.name || store.currentUser?.email || 'Branch Admin'
      });
      showToast(`WhatsApp attendance request opened for ${COACH_ATTENDANCE_REQUEST_WA_DISPLAY} with system link.`, 'success');
    });
    container.querySelector('#coa-att-save-btn')?.addEventListener('click', async () => {
      if (!canMarkCoachAttendance) {
        return showToast(`Only Super Admin (${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}) can mark coach attendance.`, 'warning');
      }
      const c = coaches.find(x => x.id === selectedCoachProfileId);
      if (!c) return;
      const schedSel = container.querySelector('#coa-att-schedule');
      const selOpt = schedSel?.selectedOptions?.[0];
      const schedId = schedSel?.value || '';
      const dateVal = selOpt?.dataset?.date || container.querySelector('#coa-att-date')?.value || '';
      if (!schedId || !dateVal) {
        return showToast('Please select a scheduled class day first.', 'warning');
      }
      const logIdVal = selOpt?.dataset?.logId || container.querySelector('#coa-att-log-id')?.value || '';
      const timeFrom = container.querySelector('#coa-att-from')?.value || '16:00';
      const timeTo = container.querySelector('#coa-att-to')?.value || '18:00';
      const teaches = container.querySelector('#coa-att-teaches')?.value?.trim() || c.specialization || 'Chess Coaching';
      const status = container.querySelector('#coa-att-status')?.value || 'Present';
      const branchIdVal = container.querySelector('#coa-att-branch')?.value || '';
      const brObj = branches.find(b => b.id === branchIdVal);
      selectedCoachProfileScheduleId = schedId;
      const saveBtn = container.querySelector('#coa-att-save-btn');
      if (saveBtn) saveBtn.disabled = true;
      const saved = store.saveCoachAttendance({
        id: logIdVal || undefined,
        scheduleId: schedId,
        coachId: c.id,
        coachName: c.name,
        post: c.post,
        branchId: branchIdVal,
        branchName: brObj?.name || 'Nintavur Chess Union HQ',
        date: dateVal,
        timeFrom,
        timeTo,
        teaches,
        status
      });
      if (!saved) {
        if (saveBtn) saveBtn.disabled = false;
        return showToast('Only a Super Admin can mark attendance for a Branch Admin.', 'warning');
      }
      let syncRes = { ok: true };
      try {
        if (saved._cloudSyncPromise) syncRes = (await saved._cloudSyncPromise) || { ok: true };
      } catch (err) {
        syncRes = { ok: false, error: err?.message || 'Cloud sync failed' };
      }
      if (syncRes && syncRes.ok === false) {
        showToast(`FAILED to save ${c.name} to Cloud D1 (${syncRes.error || 'Sync error'}). Please try again.`, 'error');
      } else {
        showToast(`Coach attendance saved for ${c.name} (${status} · ${dateVal} · ${timeFrom}–${timeTo})`, status === 'Absent' ? 'info' : 'success');
      }
      renderBranchesCoachesView(container);
    });
    container.querySelectorAll('.coa-att-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!canMarkCoachAttendance) {
          return showToast(`Only Super Admin (${COACH_ATTENDANCE_SUPER_ADMIN_EMAIL}) can delete coach attendance logs.`, 'warning');
        }
        if (confirm('Delete this coach attendance log?')) {
          store.deleteCoachAttendance(btn.dataset.logId);
          showToast('Attendance log deleted.', 'info');
          renderBranchesCoachesView(container);
        }
      });
    });

    container.querySelectorAll('.coa-wa-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        sendWhatsAppToStudent(btn.dataset.phone, `*NINTAVUR CHESS UNION*\nHello Coach ${btn.dataset.name}, checking in regarding upcoming branch training sessions!`);
      });
    });

    container.querySelectorAll('.coa-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isBranchAdminUser) return;
        const c = coaches.find(x => x.id === btn.dataset.id);
        if (!c) return;
        editingCoachId = c.id;
        showCoachForm = true;
        renderBranchesCoachesView(container);
      });
    });

    container.querySelectorAll('.ncu-star-rate-btn[data-coach-star]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!store?.isSuperAdmin?.() && store?.currentUser?.role !== 'admin') {
          showToast('Only Super Admin can change Coach star ratings.', 'error');
          return;
        }
        const cid = btn.dataset.coachId;
        const stars = Math.max(0.5, Math.min(5, Math.round((Number(btn.dataset.coachStar) || 1) * 2) / 2));
        const updated = store.setCoachAdminRating?.(cid, stars);
        if (updated) {
          showToast(`Rated ${updated.name} ${stars.toFixed(1)}/5 stars!`, 'success');
          renderBranchesCoachesView(container);
        }
      });
    });

    container.querySelectorAll('.coa-del-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isBranchAdminUser) return;
        if (confirm('Delete this coach permanently?')) {
          store.deleteCoach(btn.dataset.id);
          showToast('Coach deleted permanently.', 'info');
          renderBranchesCoachesView(container);
        }
      });
    });
  }
}
