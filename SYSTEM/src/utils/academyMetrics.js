// ==========================================================================
// NINTAVUR CHESS UNION — SHARED FEE TRACKER & MONTHLY ATTENDANCE METRICS
// Single Source of Truth: Joined-Onward Months, Freeze (Ice), Previous Months,
// Monthly Held Class Denominator & Special Class Isolation
// ==========================================================================

export const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toYmString(year, monthIdx) {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
}

export function formatYmLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(String(ym))) return String(ym || '');
  const [y, m] = String(ym).split('-').map(Number);
  return `${MONTH_SHORT_NAMES[Math.max(0, Math.min(11, m - 1))]} ${y}`;
}

export function formatYmShort(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(String(ym))) return String(ym || '');
  const m = Number(String(ym).split('-')[1]);
  return MONTH_SHORT_NAMES[Math.max(0, Math.min(11, m - 1))];
}

export function normalizeFeeEntryStatus(rawStatus, fp = null) {
  const s = String(fp?.status ?? rawStatus ?? '').toLowerCase().trim();
  if (s === 'frozen' || s === 'freeze' || s === 'ice' || fp?.frozen === true) return 'Frozen';
  if (s === 'free' || s === 'waiver') return 'Free';
  if (s === 'due' || s === 'unpaid') return 'Due';
  if (s === 'paid' || fp) return 'Paid';
  return 'Due';
}

export function getStudentEnrolledYM(student, refDate = new Date()) {
  const curYM = toYmString(refDate.getFullYear(), refDate.getMonth());
  const raw = student?.enrolledDate || student?.createdAt || '';
  if (!raw) return curYM;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}/.test(s)) return s.slice(0, 7);
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return toYmString(d.getFullYear(), d.getMonth());
  return curYM;
}

/**
 * Returns chronological YYYY-MM list strictly from joined/enrolled month onward up to current month,
 * merged with any admin-added previous months (`addedFeeMonths`) and existing `feePayments` entries.
 */
export function getStudentTrackedMonthKeys(student, refDate = new Date()) {
  const curYM = toYmString(refDate.getFullYear(), refDate.getMonth());
  const enrolledYM = getStudentEnrolledYM(student, refDate);
  const ymSet = new Set();

  // Continuous range from joined month up to current month (capped sensibly to 60 mos max)
  if (enrolledYM <= curYM) {
    let [y, m] = enrolledYM.split('-').map(Number);
    const [cy, cm] = curYM.split('-').map(Number);
    let guard = 0;
    while ((y < cy || (y === cy && m <= cm)) && guard < 60) {
      ymSet.add(`${y}-${String(m).padStart(2, '0')}`);
      m++;
      if (m > 12) { m = 1; y++; }
      guard++;
    }
  } else {
    ymSet.add(enrolledYM);
  }

  (Array.isArray(student?.addedFeeMonths) ? student.addedFeeMonths : []).forEach(ym => {
    if (ym && /^\d{4}-\d{2}$/.test(String(ym))) ymSet.add(String(ym));
  });
  (Array.isArray(student?.feePayments) ? student.feePayments : []).forEach(fp => {
    if (fp?.month && /^\d{4}-\d{2}$/.test(String(fp.month)) && !String(fp.id || '').startsWith('mfee-seed-')) ymSet.add(String(fp.month));
  });

  if (ymSet.size === 0) ymSet.add(curYM);
  return Array.from(ymSet).sort((a, b) => a.localeCompare(b));
}

export function getStudentFeeMonthEntries(student, refDate = new Date()) {
  const curYM = toYmString(refDate.getFullYear(), refDate.getMonth());
  const enrolledYM = getStudentEnrolledYM(student, refDate);
  const baseMonthlyFee = Number(student?.monthlyFee) || 4500;
  const feePayments = (Array.isArray(student?.feePayments) ? student.feePayments : [])
    .filter(fp => fp && !String(fp.id || '').startsWith('mfee-seed-'));
  const fpMap = new Map();
  feePayments.forEach(fp => {
    if (fp && fp.month && !fpMap.has(fp.month)) fpMap.set(fp.month, fp);
  });

  const keys = getStudentTrackedMonthKeys(student, refDate);
  let paidCount = 0;
  let freeCount = 0;
  let frozenCount = 0;
  let dueCount = 0;
  let totalPaidAmount = 0;

  const entries = keys.map((ym, idx) => {
    const [yrStr, moStr] = ym.split('-');
    const year = Number(yrStr);
    const monthIdx = Math.max(0, Math.min(11, Number(moStr) - 1));
    const monthShort = MONTH_SHORT_NAMES[monthIdx];
    const fp = fpMap.get(ym) || null;
    const isCurrentMonth = ym === curYM;
    const isBeforeEnroll = ym < enrolledYM;

    let status = 'Due';
    if (fp) {
      status = normalizeFeeEntryStatus(fp.status, fp);
    } else if (isCurrentMonth) {
      const curRaw = String(student?.feeStatus || '').toLowerCase().trim();
      if (curRaw === 'paid') status = 'Paid';
      else if (curRaw === 'free' || curRaw === 'waiver') status = 'Free';
      else if (curRaw === 'frozen' || curRaw === 'freeze') status = 'Frozen';
      else status = 'Due';
    } else if (ym > curYM) {
      status = 'Upcoming';
    }

    const isPaid = status === 'Paid';
    const isFree = status === 'Free';
    const isFrozen = status === 'Frozen';
    const isDue = status === 'Due';
    const amount = isPaid ? (Number(fp?.amount) || baseMonthlyFee) : 0;

    if (isPaid) {
      paidCount++;
      totalPaidAmount += amount;
    } else if (isFree) {
      freeCount++;
    } else if (isFrozen) {
      frozenCount++;
    } else if (isDue) {
      dueCount++;
    }

    return {
      idx,
      ym,
      year,
      monthIdx,
      monthShort,
      monthLabel: `${monthShort} ${year}`,
      status,
      fp,
      amount,
      note: fp?.note || '',
      isPaid,
      isFree,
      isFrozen,
      isDue,
      isBeforeEnroll,
      isAddedPrevious: isBeforeEnroll,
      isCurrentMonth,
      isFuture: ym > curYM
    };
  });

  const billableCount = paidCount + freeCount + dueCount;
  const settledCount = paidCount + freeCount;
  const coveragePct = billableCount > 0 ? Math.round((settledCount / billableCount) * 100) : 100;

  return {
    enrolledYM,
    curYM,
    entries,
    paidCount,
    freeCount,
    frozenCount,
    dueCount,
    billableCount,
    settledCount,
    totalPaidAmount,
    coveragePct
  };
}

function getRecordStatusForStudent(sess, studentId) {
  if (!sess) return null;
  if (sess.records && typeof sess.records === 'object' && !Array.isArray(sess.records)) {
    const val = sess.records[studentId];
    return val !== undefined && val !== null && val !== '' ? String(val) : null;
  }
  if (Array.isArray(sess.records)) {
    const rec = sess.records.find(r => r && String(r.studentId || r.id || '') === String(studentId));
    if (rec) return String(rec.status || (rec.present === false ? 'Absent' : 'Present'));
  }
  if (Array.isArray(sess.presentIds) && sess.presentIds.includes(studentId)) {
    return 'Present';
  }
  return null;
}

export function getStudentBranchIds(student) {
  if (!student) return [];
  const out = new Set();
  if (student.branchId) out.add(String(student.branchId));
  if (Array.isArray(student.branchIds)) {
    student.branchIds.forEach(id => { if (id) out.add(String(id)); });
  }
  if (Array.isArray(student.branchEnrollments)) {
    student.branchEnrollments.forEach(enr => { if (enr?.branchId) out.add(String(enr.branchId)); });
  }
  return Array.from(out);
}

export function studentBelongsToBranch(student, branchOrId, branchNameOpt = '') {
  if (!student || !branchOrId) return false;
  const bId = typeof branchOrId === 'object' ? String(branchOrId.id || '') : String(branchOrId || '');
  const bName = (typeof branchOrId === 'object' ? String(branchOrId.name || '') : String(branchNameOpt || '')).trim().toLowerCase();
  if (bId && getStudentBranchIds(student).includes(bId)) return true;
  if (bName) {
    if (String(student.branchName || '').trim().toLowerCase() === bName) return true;
    if (Array.isArray(student.branchEnrollments) && student.branchEnrollments.some(enr => String(enr?.branchName || '').trim().toLowerCase() === bName)) {
      return true;
    }
  }
  return false;
}

export function getStudentBranchEnrollment(student, branch) {
  if (!student || !branch) return null;
  const bId = String(branch.id || '');
  const bNameLow = String(branch.name || '').trim().toLowerCase();
  const list = Array.isArray(student.branchEnrollments) ? student.branchEnrollments : [];
  const found = list.find(e => e && ((bId && String(e.branchId || '') === bId) || (bNameLow && String(e.branchName || '').trim().toLowerCase() === bNameLow)));
  if (found) return { ...found, isHome: String(student.branchId || '') === String(found.branchId || bId) };
  if (studentBelongsToBranch(student, branch)) {
    const isHome = String(student.branchId || '') === bId || (!student.branchId && bNameLow && String(student.branchName || '').trim().toLowerCase() === bNameLow);
    return {
      branchId: branch.id,
      branchName: branch.name,
      enrolledDate: student.enrolledDate || (student.createdAt || '').slice(0, 10),
      paymentMode: branch.paymentMode === 'daily' ? 'daily' : 'monthly',
      monthlyFee: isHome ? (Number(student.monthlyFee) || Number(branch.defaultStudentFeeLkr) || 4500) : (Number(branch.defaultStudentFeeLkr) || 4500),
      dailyFee: isHome && student.dailyFee !== undefined ? Number(student.dailyFee) : (Number(branch.defaultDayFeeLkr) || 0),
      feeStatus: isHome ? (student.feeStatus || 'Due') : 'Due',
      feePayments: isHome && Array.isArray(student.feePayments) ? student.feePayments : [],
      status: student.status || 'Active',
      isHome
    };
  }
  return null;
}

export function isStudentFreeForBranch(student, branch) {
  if (!student) return false;
  if (!branch) return student.feeStatus === 'Free';
  const enr = getStudentBranchEnrollment(student, branch);
  if (enr) {
    if (enr.feeStatus !== undefined && enr.feeStatus !== null && String(enr.feeStatus).trim() !== '') {
      return String(enr.feeStatus) === 'Free';
    }
    return Boolean(enr.isHome && student.feeStatus === 'Free');
  }
  const isHomeBranch = !student.branchId || String(student.branchId) === String(branch.id);
  return isHomeBranch && student.feeStatus === 'Free';
}

function matchesStudentBranch(entity, student, scopeBranchId = '') {
  if (!entity || !student) return false;
  if (scopeBranchId) {
    if (entity.branchId && String(entity.branchId) === String(scopeBranchId)) return true;
    return false;
  }
  if (entity.branchId && getStudentBranchIds(student).includes(String(entity.branchId))) return true;
  const eName = String(entity.branchName || '').trim().toLowerCase();
  if (!eName) return false;
  if (String(student.branchName || '').trim().toLowerCase() === eName) return true;
  if (Array.isArray(student.branchEnrollments) && student.branchEnrollments.some(enr => String(enr?.branchName || '').trim().toLowerCase() === eName)) {
    return true;
  }
  return false;
}

/**
 * Computes monthly class attendance using ALL regular classes that happened in that month
 * in the student's branch(es) PLUS only the Special Classes that this student was manually
 * selected to join. If options.branchId is passed, scopes regular classes to that branch only.
 */
export function getStudentMonthlyAttendanceData(student, attendanceSessions = [], classSchedules = [], refDate = new Date(), branches = [], options = {}) {
  if (!student || !student.id) {
    return {
      events: [],
      monthlyBreakdown: [],
      total: 0,
      present: 0,
      absent: 0,
      notMarked: 0,
      pct: 0,
      dailyHours: 2,
      monthHours: 0,
      monthTargetHours: 0,
      monthTotalClasses: 0,
      monthAttendedCount: 0,
      calcByHours: false,
      totalHours: 0
    };
  }

  const scopeBranchId = options && options.branchId ? String(options.branchId) : '';
  const branchObj = (Array.isArray(branches) ? branches : []).find(b =>
    scopeBranchId
      ? String(b.id) === scopeBranchId
      : ((student.branchId && b.id === student.branchId) ||
         (student.branchName && b.name && b.name.trim().toLowerCase() === String(student.branchName).trim().toLowerCase()))
  ) || null;
  const branchCalcMode = branchObj?.attendanceCalcMode || 'hours';
  const defaultTargetHrs = Number(branchObj?.defaultMonthlyTargetHours) > 0 ? Number(branchObj.defaultMonthlyTargetHours) : 0;
  const monthTargetsMap = (branchObj?.monthlyHoursTargets && typeof branchObj.monthlyHoursTargets === 'object')
    ? branchObj.monthlyHoursTargets
    : {};

  const dailyHours = Number(student.hoursPerDay ?? student.dailyHours) > 0
    ? Number(student.hoursPerDay ?? student.dailyHours)
    : (Number(branchObj?.defaultHoursPerDay) > 0 ? Number(branchObj.defaultHoursPerDay) : 2);
  const todayIso = toYmString(refDate.getFullYear(), refDate.getMonth()) + '-' + String(refDate.getDate()).padStart(2, '0');
  const curMonthPrefix = todayIso.slice(0, 7);

  const sessionsList = Array.isArray(attendanceSessions) ? attendanceSessions : [];
  const schedulesList = Array.isArray(classSchedules) ? classSchedules : [];
  const scheduleById = new Map(schedulesList.filter(c => c && c.id).map(c => [String(c.id), c]));

  const events = [];
  const coveredScheduleIds = new Set();
  const coveredRegularBranchDates = new Set();
  const regularEventIdxByKey = new Map();
  const specialEventIdxByKey = new Map();

  // 1. Real recorded attendance sessions (deduplicated per branch+date for regular classes, per schedule/id for special)
  sessionsList.forEach(sess => {
    if (!sess) return;
    const dateStr = String(sess.date || sess.createdAt || '').slice(0, 10);
    if (!dateStr) return;

    const linkedSched = sess.scheduleId ? scheduleById.get(String(sess.scheduleId)) : null;
    const isSpecial = Boolean(sess.isSpecialClass || sess.classType === 'special' || linkedSched?.isSpecialClass || linkedSched?.classType === 'special');
    const recStatus = getRecordStatusForStudent(sess, student.id);

    if (isSpecial) {
      const eligibleIds = Array.isArray(sess.eligibleStudentIds)
        ? sess.eligibleStudentIds
        : (Array.isArray(linkedSched?.studentIds) ? linkedSched.studentIds : []);
      const isSelected = eligibleIds.some(id => String(id) === String(student.id)) || recStatus !== null;
      if (!isSelected) return; // Special Class does NOT affect unselected students!
    } else {
      if (!matchesStudentBranch(sess, student, scopeBranchId)) return; // Do not pull other-branch regular sessions!
    }

    if (sess.scheduleId) coveredScheduleIds.add(String(sess.scheduleId));
    const regularKey = `${String(sess.branchId || student.branchId || '')}__${dateStr}`;
    if (!isSpecial) coveredRegularBranchDates.add(regularKey);

    const stLower = String(recStatus || '').toLowerCase();
    const isPresent = stLower === 'present' || stLower === 'late' || stLower === 'excused';
    const isExplicitAbsent = stLower === 'absent';
    const loggedHrs = Number(sess.studentHours?.[student.id] ?? sess.durationHours);
    const statusLabel = isPresent
      ? (stLower === 'late' ? 'Late' : 'Present')
      : isExplicitAbsent
        ? 'Absent'
        : 'Missed / Unmarked';

    const evObj = {
      id: sess.id || `${dateStr}-${events.length}`,
      date: dateStr,
      ym: dateStr.slice(0, 7),
      branchName: sess.branchName || student.branchName || '',
      topic: sess.topic || linkedSched?.groupName || (isSpecial ? 'Special Training Class' : 'Regular Branch Class'),
      coachName: sess.coachName || linkedSched?.coachName || '',
      isSpecialClass: isSpecial,
      status: statusLabel,
      present: isPresent,
      absent: !isPresent,
      unmarked: !recStatus,
      hours: isPresent ? (loggedHrs > 0 ? loggedHrs : dailyHours) : 0,
      _hasSched: Boolean(sess.scheduleId)
    };

    if (!isSpecial) {
      if (regularEventIdxByKey.has(regularKey)) {
        const prevIdx = regularEventIdxByKey.get(regularKey);
        const prev = events[prevIdx];
        // Prefer Present over unmarked/absent, or scheduled session over ad-hoc duplicate on the same date
        if ((!prev.present && evObj.present) || (prev.present === evObj.present && !prev._hasSched && evObj._hasSched)) {
          events[prevIdx] = evObj;
        }
        return;
      }
      regularEventIdxByKey.set(regularKey, events.length);
    } else {
      const spKey = String(sess.scheduleId || sess.id || `${regularKey}__sp`);
      if (specialEventIdxByKey.has(spKey)) {
        const prevIdx = specialEventIdxByKey.get(spKey);
        if (!events[prevIdx].present && evObj.present) events[prevIdx] = evObj;
        return;
      }
      specialEventIdxByKey.set(spKey, events.length);
    }

    events.push(evObj);
  });

  // 2. Any past/today held regular OR selected-special scheduled classes not yet covered by a session
  schedulesList.forEach(cls => {
    if (!cls || !cls.date || cls.date > todayIso) return;
    if (cls.id && coveredScheduleIds.has(String(cls.id))) return;

    const isSpecial = Boolean(cls.isSpecialClass || cls.classType === 'special');
    if (isSpecial) {
      const selIds = Array.isArray(cls.studentIds) ? cls.studentIds : [];
      if (!selIds.some(id => String(id) === String(student.id))) return;
    } else {
      if (!matchesStudentBranch(cls, student, scopeBranchId)) return;
      const key = `${String(cls.branchId || scopeBranchId || student.branchId || '')}__${cls.date}`;
      if (coveredRegularBranchDates.has(key)) return;
      coveredRegularBranchDates.add(key);
    }

    events.push({
      id: cls.id || `sched-${cls.date}-${events.length}`,
      date: cls.date,
      ym: cls.date.slice(0, 7),
      branchName: cls.branchName || student.branchName || '',
      topic: cls.groupName || (isSpecial ? 'Special Class' : 'Scheduled Branch Class'),
      coachName: cls.coachName || '',
      isSpecialClass: isSpecial,
      status: 'Not Attended',
      present: false,
      absent: true,
      unmarked: true,
      hours: 0
    });
  });

  events.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const total = events.length;
  const present = events.filter(e => e.present).length;
  const absent = Math.max(0, total - present);
  const notMarked = events.filter(e => e.unmarked).length;

  const byMonth = new Map();
  events.forEach(ev => {
    const ym = ev.ym || curMonthPrefix;
    const cur = byMonth.get(ym) || {
      ym,
      label: formatYmShort(ym),
      monthLabel: formatYmLabel(ym),
      totalClassesInMonth: 0,
      attendedCount: 0,
      absentCount: 0,
      regularCount: 0,
      specialCount: 0,
      hours: 0,
      classes: []
    };
    cur.totalClassesInMonth += 1;
    if (ev.isSpecialClass) cur.specialCount += 1;
    else cur.regularCount += 1;
    if (ev.present) {
      cur.attendedCount += 1;
      cur.hours = Math.round((cur.hours + (Number(ev.hours) > 0 ? Number(ev.hours) : dailyHours)) * 10) / 10;
    } else {
      cur.absentCount += 1;
    }
    cur.classes.push(ev);
    byMonth.set(ym, cur);
  });

  const monthlyBreakdown = Array.from(byMonth.values())
    .sort((a, b) => a.ym.localeCompare(b.ym))
    .map(m => {
      const explicitTarget = Number(monthTargetsMap[m.ym]);
      const targetHours = branchCalcMode !== 'classes'
        ? (explicitTarget > 0 ? explicitTarget : defaultTargetHrs)
        : 0;
      const monthCalcByHours = targetHours > 0;
      const heldHoursInMonth = Math.round(m.totalClassesInMonth * dailyHours * 10) / 10;
      const effectiveTargetHours = monthCalcByHours
        ? (heldHoursInMonth > 0 ? Math.min(targetHours, heldHoursInMonth) : targetHours)
        : 0;
      const monthPct = m.totalClassesInMonth > 0 && m.attendedCount >= m.totalClassesInMonth
        ? 100
        : (monthCalcByHours && effectiveTargetHours > 0
            ? Math.min(100, Math.round((m.hours / effectiveTargetHours) * 100))
            : (m.totalClassesInMonth > 0 ? Math.round((m.attendedCount / m.totalClassesInMonth) * 100) : 0));
      return {
        ...m,
        targetHours,
        effectiveTargetHours,
        heldHoursInMonth,
        calcByHours: monthCalcByHours,
        pct: monthPct
      };
    });

  const curMonthExplicit = Number(monthTargetsMap[curMonthPrefix]);
  const monthTargetHours = branchCalcMode !== 'classes'
    ? (curMonthExplicit > 0 ? curMonthExplicit : defaultTargetHrs)
    : 0;
  const curMonthEntry = monthlyBreakdown.find(m => m.ym === curMonthPrefix) || null;
  const monthHours = curMonthEntry ? curMonthEntry.hours : 0;
  const monthTotalClasses = curMonthEntry ? curMonthEntry.totalClassesInMonth : 0;
  const monthAttendedCount = curMonthEntry ? curMonthEntry.attendedCount : 0;
  const totalHours = Math.round(events.filter(e => e.present).reduce((s, e) => s + (Number(e.hours) || dailyHours), 0) * 10) / 10;

  // Overall pct: attending ALL held classes ALWAYS yields 100%; never penalize for future unheld classes
  const hoursBasedMonths = monthlyBreakdown.filter(m => m.calcByHours && m.targetHours > 0);
  const calcByHours = hoursBasedMonths.length > 0 || (monthTargetHours > 0 && events.length === 0);
  let pct = 0;
  if (total > 0 && present >= total) {
    pct = 100;
  } else if (hoursBasedMonths.length > 0) {
    const sumAttHours = hoursBasedMonths.reduce((s, m) => s + m.hours, 0);
    const sumEffTargetHours = hoursBasedMonths.reduce((s, m) => s + (m.effectiveTargetHours || m.targetHours || 0), 0);
    pct = sumEffTargetHours > 0 ? Math.min(100, Math.round((sumAttHours / sumEffTargetHours) * 100)) : (total > 0 ? Math.round((present / total) * 100) : 0);
  } else {
    pct = total > 0 ? Math.round((present / total) * 100) : 0;
  }

  return {
    events,
    sessions: events,
    monthlyBreakdown,
    total,
    present,
    absent,
    notMarked,
    pct,
    dailyHours,
    monthHours,
    monthTargetHours,
    monthTotalClasses,
    monthAttendedCount,
    monthPresentCount: monthAttendedCount,
    calcByHours,
    totalHours
  };
}
