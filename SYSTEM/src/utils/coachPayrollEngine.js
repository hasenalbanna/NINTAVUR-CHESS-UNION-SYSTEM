// ==========================================================================
// NINTAVUR CHESS UNION — COACH PER-DAY SALARY & PRIVATE WALLET ENGINE
// Secure calculation: Per-Branch & Per-Coach Daily Rate (LKR) x Present Days
// + Admin Manual Payouts / Bonuses. Never exposed to other coaches or students.
// ==========================================================================

export function getPreviousMonthKey(ym = '') {
  const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  }
  let year = Number(m[1]);
  let month = Number(m[2]) - 1;
  if (month < 1) {
    year -= 1;
    month = 12;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getBranchMonthRateConfig(branch = null, monthKey = '') {
  const cleanYm = /^\d{4}-\d{2}$/.test(String(monthKey || '').trim()) ? String(monthKey).trim() : '';
  const monthlyMap = branch?.coachMonthlyRates && typeof branch.coachMonthlyRates === 'object'
    ? branch.coachMonthlyRates
    : null;
  if (cleanYm && monthlyMap && monthlyMap[cleanYm] && typeof monthlyMap[cleanYm] === 'object') {
    const mCfg = monthlyMap[cleanYm];
    const cleanRates = {};
    if (mCfg.coachRates && typeof mCfg.coachRates === 'object') {
      Object.entries(mCfg.coachRates).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0) {
          cleanRates[String(k)] = Number(v);
        }
      });
    }
    return {
      defaultRateLkr: Math.max(0, Number(mCfg.defaultRateLkr) || 0),
      coachRates: cleanRates,
      hasExplicitMonthConfig: true
    };
  }

  const baseRates = {};
  if (branch?.coachBranchRates && typeof branch.coachBranchRates === 'object') {
    Object.entries(branch.coachBranchRates).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0) {
        baseRates[String(k)] = Number(v);
      }
    });
  }
  return {
    defaultRateLkr: Math.max(0, Number(branch?.coachDailyRateLkr) || 0),
    coachRates: baseRates,
    hasExplicitMonthConfig: false
  };
}

export function getPreviousMonthBranchRateConfig(branch = null, targetYm = '') {
  const cleanTarget = /^\d{4}-\d{2}$/.test(String(targetYm || '').trim())
    ? String(targetYm).trim()
    : new Date().toISOString().slice(0, 7);
  const prevYm = getPreviousMonthKey(cleanTarget);
  const monthlyMap = branch?.coachMonthlyRates && typeof branch.coachMonthlyRates === 'object'
    ? branch.coachMonthlyRates
    : {};

  if (monthlyMap[prevYm] && typeof monthlyMap[prevYm] === 'object') {
    const cfg = getBranchMonthRateConfig(branch, prevYm);
    return { ...cfg, sourceMonth: prevYm };
  }

  const priorMonths = Object.keys(monthlyMap)
    .filter(k => /^\d{4}-\d{2}$/.test(k) && k < cleanTarget && monthlyMap[k] && typeof monthlyMap[k] === 'object')
    .sort((a, b) => b.localeCompare(a));

  if (priorMonths.length > 0) {
    const cfg = getBranchMonthRateConfig(branch, priorMonths[0]);
    return { ...cfg, sourceMonth: priorMonths[0] };
  }

  const baseCfg = getBranchMonthRateConfig(branch, '');
  return { ...baseCfg, sourceMonth: '' };
}

export function getCoachDailyRateForBranch(branch = null, coach = null, monthKey = '') {
  const cid = String(coach?.id || '');
  const cleanYm = /^\d{4}-\d{2}$/.test(String(monthKey || '').trim()) ? String(monthKey).trim() : '';

  // 1. Month-specific per-coach override on this branch
  if (branch && cleanYm && branch.coachMonthlyRates && typeof branch.coachMonthlyRates === 'object') {
    const mCfg = branch.coachMonthlyRates[cleanYm];
    if (mCfg && typeof mCfg === 'object' && cid && mCfg.coachRates && typeof mCfg.coachRates === 'object') {
      const mCustom = Number(mCfg.coachRates[cid]);
      if (Number.isFinite(mCustom) && mCustom >= 0 && mCfg.coachRates[cid] !== '' && mCfg.coachRates[cid] !== undefined) {
        return mCustom;
      }
    }
  }

  // 2. Branch-level per-coach override
  if (branch && cid && branch.coachBranchRates && typeof branch.coachBranchRates === 'object') {
    const custom = Number(branch.coachBranchRates[cid]);
    if (Number.isFinite(custom) && custom >= 0 && branch.coachBranchRates[cid] !== '' && branch.coachBranchRates[cid] !== undefined) {
      return custom;
    }
  }

  // 3. Coach profile's explicit daily rate (overrides generic branch defaults)
  const coachDefault = Number(coach?.dailyRateLkr);
  if (Number.isFinite(coachDefault) && coachDefault > 0) return coachDefault;

  // 4. Month-specific branch default rate
  if (branch && cleanYm && branch.coachMonthlyRates && typeof branch.coachMonthlyRates === 'object') {
    const mCfg = branch.coachMonthlyRates[cleanYm];
    if (mCfg && typeof mCfg === 'object') {
      const mDef = Number(mCfg.defaultRateLkr);
      if (Number.isFinite(mDef) && mDef >= 0 && mCfg.defaultRateLkr !== undefined && mCfg.defaultRateLkr !== '') {
        return mDef;
      }
    }
  }

  // 5. Branch base default rate
  const branchDefault = Number(branch?.coachDailyRateLkr);
  if (Number.isFinite(branchDefault) && branchDefault > 0) return branchDefault;

  return 0;
}

export function getNcuFundSalaryDeadlineInfo(salaryMonth = '') {
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const cleanYm = /^\d{4}-\d{2}$/.test(String(salaryMonth || '').trim())
    ? String(salaryMonth).trim()
    : todayIso.slice(0, 7);
  const [yrNum, moNum] = cleanYm.split('-').map(Number);
  const nextYr = moNum === 12 ? yrNum + 1 : yrNum;
  const nextMo = moNum === 12 ? 1 : moNum + 1;
  const deadlineIso = `${nextYr}-${String(nextMo).padStart(2, '0')}-10`;
  const isOpen = todayIso < deadlineIso;
  const msDiff = Date.parse(`${deadlineIso}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`);
  const daysLeft = Math.max(0, Math.ceil(msDiff / 86400000));
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const deadlineLabel = `${MONTH_NAMES[nextMo - 1]} 10, ${nextYr}`;
  return {
    salaryMonth: cleanYm,
    deadlineIso,
    deadlineLabel,
    isOpen,
    daysLeft,
    todayIso
  };
}

function payrollTombKey(k) {
  return String(k || '').replace(/[.#$\[\]\/]/g, '_');
}

function isDeletedTombValue(val) {
  if (typeof val !== 'string') return false;
  if (val === 'D') return true;
  const idx = val.indexOf('|');
  return idx > 0 && val.slice(0, idx) === 'D';
}

export function getCoachLogClassLinkStatus(log, deletedIds = null, classSchedules = null) {
  const tombs = deletedIds && typeof deletedIds === 'object' ? deletedIds : {};
  const logId = String(log?.id || '').trim();
  if (logId && isDeletedTombValue(tombs[`catt:${payrollTombKey(logId)}`])) {
    return { status: 'deleted_log', label: 'Deleted Log', isDeleted: true, isMissing: false };
  }
  const schedId = String(log?.scheduleId || '').trim();
  if (!schedId) {
    return { status: 'manual', label: 'Manual Date', isDeleted: false, isMissing: false };
  }
  if (isDeletedTombValue(tombs[`cls:${payrollTombKey(schedId)}`])) {
    return { status: 'deleted_class', label: 'Deleted Class', isDeleted: true, isMissing: false };
  }
  if (Array.isArray(classSchedules) && classSchedules.length > 0) {
    const exists = classSchedules.some(cs => cs && String(cs.id || '') === schedId);
    if (!exists) {
      return { status: 'missing_class', label: 'Class Not Found', isDeleted: false, isMissing: true };
    }
  }
  return { status: 'linked', label: 'Linked', isDeleted: false, isMissing: false };
}

export function resolveCoachLogEarning(log, branchObj = null, coach = null, monthKey = '') {
  const status = String(log?.status || 'Present');
  const isPresent = status === 'Present';
  const isHalfDay = status === 'Half Day';
  const isUnpaid = status === 'Present (Unpaid)';
  const isAbsent = status === 'Absent';
  const ym = String(monthKey || String(log?.date || '').slice(0, 7)).slice(0, 7);
  const currentBranchRate = Math.max(0, Number(getCoachDailyRateForBranch(branchObj, coach, ym)) || 0);
  const explicitRateSet = log?.dailyRateLkr !== undefined && log?.dailyRateLkr !== null && log?.dailyRateLkr !== '';
  const storedRate = (explicitRateSet && Number.isFinite(Number(log.dailyRateLkr)) && Number(log.dailyRateLkr) >= 0)
    ? Number(log.dailyRateLkr)
    : null;
  const baseRate = isUnpaid ? 0 : (storedRate !== null ? storedRate : currentBranchRate);
  const grossBeforePenalty = isUnpaid || isAbsent
    ? 0
    : (isHalfDay ? Math.round((baseRate / 2) * 100) / 100 : (isPresent ? baseRate : 0));
  const penaltyAmount = (isUnpaid || isAbsent) ? 0 : Math.max(0, Number(log?.penaltyAmountLkr) || 0);
  const penaltyReason = String(log?.penaltyReason || '').trim();
  const rawStoredEarned = (log?.earnedAmountLkr !== undefined && log?.earnedAmountLkr !== null && Number.isFinite(Number(log.earnedAmountLkr)) && (Number(log.earnedAmountLkr) > 0 || explicitRateSet))
    ? Math.max(0, Number(log.earnedAmountLkr))
    : null;
  const amount = isUnpaid || isAbsent
    ? 0
    : (penaltyAmount > 0
        ? Math.max(0, Math.round((grossBeforePenalty - penaltyAmount) * 100) / 100)
        : (rawStoredEarned !== null ? rawStoredEarned : grossBeforePenalty));
  const dayWeight = isPresent ? 1 : (isHalfDay ? 0.5 : (isUnpaid ? 1 : 0));
  const hasRateMismatch = !isUnpaid && !isAbsent && storedRate !== null && Math.abs(storedRate - currentBranchRate) > 0.01;
  return {
    baseRate,
    storedRate,
    currentBranchRate,
    hasRateMismatch,
    grossAmount: Math.max(0, Number(grossBeforePenalty) || 0),
    penaltyAmount,
    penaltyReason,
    amount: Math.max(0, Number(amount) || 0),
    dayWeight,
    isPresent,
    isHalfDay,
    isUnpaid,
    isAbsent
  };
}

/**
 * Builds the complete, private Wallet & Monthly Payroll ledger for a single coach.
 */
export function computeCoachWalletLedger(
  coach,
  branches = [],
  coachAttendanceLogs = [],
  coachPayments = [],
  filters = {},
  ncuFundDonations = null,
  options = null
) {
  if (!coach || !coach.id) {
    return {
      items: [],
      grossEarnedAllTimeLkr: 0,
      deductedAllTimeLkr: 0,
      donatedAllTimeLkr: 0,
      earnedAllTimeLkr: 0,
      paidAllTimeLkr: 0,
      balanceAllTimeLkr: 0,
      grossEarnedFilteredLkr: 0,
      deductedFilteredLkr: 0,
      donatedFilteredLkr: 0,
      earnedFilteredLkr: 0,
      paidFilteredLkr: 0,
      balanceFilteredLkr: 0,
      presentDaysFiltered: 0,
      months: [],
      branchesUsed: []
    };
  }

  const cid = String(coach.id);
  const cNameLow = String(coach.name || '').toLowerCase().trim();
  const branchList = Array.isArray(branches) ? branches : [];
  const branchById = new Map(branchList.filter(Boolean).map(b => [String(b.id), b]));

  const items = [];
  const seenAttKeys = new Set();
  const deletedIds = options?.deletedIds || filters?.deletedIds || null;
  const classSchedules = options?.classSchedules || filters?.classSchedules || null;
  let excludedDeletedLogsCount = 0;

  // 1. Attendance-based automatic daily salary entries (Present = 100%, Half Day = 50% ÷ 2, Present (Unpaid) = Rs. 0)
  (Array.isArray(coachAttendanceLogs) ? coachAttendanceLogs : []).forEach(log => {
    if (!log) return;
    const logCid = String(log.coachId || '');
    const logNameLow = String(log.coachName || '').toLowerCase().trim();
    const matchesLog = (cid && logCid === cid) || (cNameLow && logNameLow && cNameLow === logNameLow);
    if (!matchesLog) return;
    if (log.status !== 'Present' && log.status !== 'Half Day' && log.status !== 'Present (Unpaid)') return;
    const linkInfo = getCoachLogClassLinkStatus(log, deletedIds, classSchedules);
    if (linkInfo.isDeleted) {
      excludedDeletedLogsCount += 1;
      return;
    }
    const isHalfDay = log.status === 'Half Day';
    const isUnpaid = log.status === 'Present (Unpaid)';
    const dateStr = String(log.date || '').slice(0, 10);
    if (!dateStr) return;
    const branchId = String(log.branchId || '');
    const dedupKey = `${dateStr}|${branchId}|${String(log.scheduleId || '')}`;
    if (seenAttKeys.has(dedupKey)) return;
    seenAttKeys.add(dedupKey);

    const branchObj = branchById.get(branchId) || branchList.find(b => b && b.name === log.branchName) || null;
    const branchName = branchObj?.name || log.branchName || coach.branchName || 'Academy Branch';
    const earn = resolveCoachLogEarning(log, branchObj, coach, dateStr.slice(0, 7));

    items.push({
      id: log.id || `att-${dedupKey}`,
      scheduleId: String(log.scheduleId || ''),
      linkStatus: linkInfo.status,
      type: 'earning',
      category: isUnpaid ? 'Present (Unpaid)' : (isHalfDay ? 'Half Day (50%)' : 'Class Attendance'),
      dayWeight: isHalfDay ? 0.5 : 1,
      date: dateStr,
      month: dateStr.slice(0, 7),
      branchId: branchObj?.id || branchId || 'main',
      branchName,
      title: log.teaches || coach.specialization || 'Chess Coaching Class',
      timeRange: (log.timeFrom && log.timeTo) ? `${log.timeFrom} – ${log.timeTo}` : '',
      method: isUnpaid
        ? 'Present — Unpaid (Rs. 0)'
        : `${isHalfDay ? `Half Day (Rs. ${earn.baseRate.toLocaleString()} ÷ 2)` : `Per-Day Rate (Rs. ${earn.baseRate.toLocaleString()})`}${earn.penaltyAmount > 0 ? ` · Penalty −Rs. ${earn.penaltyAmount.toLocaleString()}${earn.penaltyReason ? ` (${earn.penaltyReason})` : ''}` : ''}`,
      penaltyAmountLkr: earn.penaltyAmount,
      penaltyReason: earn.penaltyReason,
      grossAmountLkr: earn.grossAmount,
      status: isUnpaid ? 'Unpaid' : (isHalfDay ? 'Half Day' : (earn.penaltyAmount > 0 ? 'Penalty Applied' : 'Earned')),
      amount: earn.amount
    });
  });

  // 2. Admin manual payouts AND Extra Money (+) bonus additions belonging to THIS coach
  (Array.isArray(coachPayments) ? coachPayments : []).forEach(p => {
    if (!p) return;
    const matchesId = p.coachId && String(p.coachId) === cid;
    const matchesName = p.coachName && cNameLow && String(p.coachName).toLowerCase().trim() === cNameLow;
    if (!matchesId && !matchesName) return;

    const dateStr = String(p.date || '').slice(0, 10) || `${p.month || new Date().toISOString().slice(0, 7)}-01`;
    const monthStr = String(p.month || dateStr.slice(0, 7)).slice(0, 7);
    const branchObj = branchById.get(String(p.branchId || '')) || null;
    const branchName = branchObj?.name || p.branchName || coach.branchName || 'All Branches (Common)';
    const amt = Math.max(0, Number(p.amount) || 0);
    const isDeduction = p.entryType === 'deduction' || p.type === 'deduction' || String(p.category || '').toLowerCase().includes('deduction') || String(p.category || '').toLowerCase().includes('take back extra');
    const isExtraEarning = !isDeduction && (p.entryType === 'extra' || p.type === 'earning' || String(p.category || '').toLowerCase().includes('extra money'));

    if (isDeduction) {
      items.push({
        id: p.id || `deduct-${dateStr}-${amt}`,
        type: 'deduction',
        category: String(p.category || 'Salary Deduction (-)'),
        date: dateStr,
        month: monthStr,
        branchId: branchObj?.id || String(p.branchId || 'common'),
        branchName,
        title: p.reason || p.note || 'Salary Deduction / Take Back Extra',
        timeRange: '',
        method: p.method || 'Deduction · Admin',
        status: 'Deducted',
        amount: amt
      });
      return;
    }

    if (isExtraEarning) {
      items.push({
        id: p.id || `extra-${dateStr}-${amt}`,
        type: 'earning',
        category: 'Extra Money (+)',
        date: dateStr,
        month: monthStr,
        branchId: branchObj?.id || String(p.branchId || 'common'),
        branchName,
        title: p.reason || p.note || 'Extra Money Allowance / Bonus',
        timeRange: '',
        method: 'Extra Money · Added by Admin',
        status: 'Earned',
        amount: amt
      });
      return;
    }

    const cat = String(p.category || (String(p.note || '').toLowerCase().includes('bonus') ? 'Bonus / Incentive' : 'Admin Payout'));
    items.push({
      id: p.id || `pay-${dateStr}-${amt}`,
      type: 'payout',
      category: cat,
      date: dateStr,
      month: monthStr,
      branchId: branchObj?.id || String(p.branchId || 'admin'),
      branchName,
      title: p.note || `Coach Salary Payout (${monthStr})`,
      timeRange: '',
      method: p.method || 'Bank Transfer',
      proofImage: String(p.proofImage || ''),
      status: p.status || 'Paid',
      amount: amt
    });
  });

  // 3. Irrevocable NCU Fund Donations contributed from this coach's salary
  const donationsSource = Array.isArray(ncuFundDonations)
    ? ncuFundDonations
    : (Array.isArray(filters?.ncuFundDonations) ? filters.ncuFundDonations : []);
  donationsSource.forEach(d => {
    if (!d) return;
    const matchesId = d.coachId && String(d.coachId) === cid;
    const matchesName = d.coachName && cNameLow && String(d.coachName).toLowerCase().trim() === cNameLow;
    if (!matchesId && !matchesName) return;
    const amt = Math.max(0, Number(d.amount) || 0);
    if (amt <= 0) return;
    const dateStr = String(d.date || d.createdAt || '').slice(0, 10) || `${d.salaryMonth || new Date().toISOString().slice(0, 7)}-01`;
    const monthStr = String(d.salaryMonth || dateStr.slice(0, 7)).slice(0, 7);
    const branchObj = branchById.get(String(d.branchId || '')) || null;
    items.push({
      id: d.id || `ncuf-${dateStr}-${amt}`,
      type: 'donation',
      category: 'NCU Fund Donation',
      date: dateStr,
      month: monthStr,
      branchId: branchObj?.id || String(d.branchId || 'ncu-fund'),
      branchName: branchObj?.name || d.branchName || coach.branchName || 'NCU Funds',
      title: d.note || `NCU Fund Contribution (${monthStr}) · Non-Refundable`,
      timeRange: '',
      method: 'NCU Funds (Final · No Refund)',
      status: 'Donated (Final)',
      amount: amt
    });
  });

  items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const months = Array.from(new Set(items.map(i => i.month).filter(m => /^\d{4}-\d{2}$/.test(m)))).sort((a, b) => b.localeCompare(a));
  const branchMap = new Map();
  items.forEach(i => {
    if (i.branchId && !branchMap.has(i.branchId)) branchMap.set(i.branchId, i.branchName);
  });
  const branchesUsed = Array.from(branchMap.entries()).map(([id, name]) => ({ id, name }));

  const grossEarnedAllTimeLkr = items.filter(i => i.type === 'earning').reduce((s, i) => s + i.amount, 0);
  const deductedAllTimeLkr = items.filter(i => i.type === 'deduction').reduce((s, i) => s + i.amount, 0);
  const donatedAllTimeLkr = items.filter(i => i.type === 'donation').reduce((s, i) => s + i.amount, 0);
  const earnedAllTimeLkr = Math.max(0, grossEarnedAllTimeLkr - deductedAllTimeLkr);
  const paidAllTimeLkr = items.filter(i => i.type === 'payout').reduce((s, i) => s + i.amount, 0);
  const balanceAllTimeLkr = Math.max(0, earnedAllTimeLkr - paidAllTimeLkr - donatedAllTimeLkr);

  const monthFilter = filters.month && filters.month !== 'ALL' ? String(filters.month) : 'ALL';
  const branchFilter = filters.branchId && filters.branchId !== 'ALL' ? String(filters.branchId) : 'ALL';
  const categoryFilter = filters.category && filters.category !== 'ALL' ? String(filters.category) : 'ALL';

  const filteredItems = items.filter(i => {
    if (monthFilter !== 'ALL' && i.month !== monthFilter) return false;
    if (branchFilter !== 'ALL' && i.branchId !== branchFilter) return false;
    if (categoryFilter !== 'ALL' && i.category !== categoryFilter) return false;
    return true;
  });

  const grossEarnedFilteredLkr = filteredItems.filter(i => i.type === 'earning').reduce((s, i) => s + i.amount, 0);
  const deductedFilteredLkr = filteredItems.filter(i => i.type === 'deduction').reduce((s, i) => s + i.amount, 0);
  const donatedFilteredLkr = filteredItems.filter(i => i.type === 'donation').reduce((s, i) => s + i.amount, 0);
  const earnedFilteredLkr = Math.max(0, grossEarnedFilteredLkr - deductedFilteredLkr);
  const paidFilteredLkr = filteredItems.filter(i => i.type === 'payout').reduce((s, i) => s + i.amount, 0);
  const balanceFilteredLkr = Math.max(0, earnedFilteredLkr - paidFilteredLkr - donatedFilteredLkr);
  const presentDaysFiltered = filteredItems
    .filter(i => i.type === 'earning' && i.category !== 'Extra Money (+)')
    .reduce((s, i) => s + (Number(i.dayWeight) || 1), 0);

  return {
    allItems: items,
    items: filteredItems,
    grossEarnedAllTimeLkr,
    deductedAllTimeLkr,
    donatedAllTimeLkr,
    earnedAllTimeLkr,
    paidAllTimeLkr,
    balanceAllTimeLkr,
    grossEarnedFilteredLkr,
    deductedFilteredLkr,
    donatedFilteredLkr,
    earnedFilteredLkr,
    paidFilteredLkr,
    balanceFilteredLkr,
    presentDaysFiltered,
    excludedDeletedLogsCount,
    months,
    branchesUsed
  };
}
