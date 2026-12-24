// ==========================================================================
// NINTAVUR CHESS UNION — SALARY CALCULATOR, BRANCH RATES & EXTRA MONEY
// All-Branches Default Per-Day Salary Table with Down-Arrow Coach Overrides,
// Top "+ Extra Money for Coach" Dropdown Menu, & Monthly Payroll Calculation.
// ==========================================================================
import { escapeHtml, formatCurrency, formatSimpleDate, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader } from '../utils/uiSystem.js';
import { compressProfilePhotoFile, openPayoutProofLightbox } from '../utils/profileSelfService.js';
import { formatYmLabel } from '../utils/academyMetrics.js';
import { coachMatchesRecord } from '../utils/coachAnalyzer.js';
import {
  computeCoachWalletLedger,
  getCoachDailyRateForBranch,
  getCoachLogClassLinkStatus,
  resolveCoachLogEarning,
  getBranchMonthRateConfig,
  getPreviousMonthBranchRateConfig,
  getPreviousMonthKey
} from '../utils/coachPayrollEngine.js';

export const NCU_HEAD_OFFICE_DEPARTMENTS = [
  'IT Department',
  'Social Work Department',
  'Administration & Finance Department',
  'Tournament & Arbiting Department',
  'Media & Design Department',
  'Coaching & Training Department'
];

let activeCalcTab = 'branches'; // 'branches' | 'earnings' | 'calculation' | 'ledger'
let selectedMonth = new Date().toISOString().slice(0, 7);
let selectedRateMonth = new Date().toISOString().slice(0, 7);
let earningsCategoryFilter = 'ALL'; // 'ALL' | 'Class Attendance' | 'Half Day (50%)' | 'Extra Money (+)'
let earningsSortOrder = 'high_to_low'; // 'high_to_low' | 'low_to_high' | 'days_desc' | 'name_asc'
let expandedBranchIds = new Set();
let expandedCoachLeaderboardIds = new Set();
let showAllCoachesInExpanded = new Set();
let applyRateToExisting = true;
let showExtraDropdown = false;
let extraAdjustmentMode = 'extra'; // 'extra' | 'deduct_salary' | 'take_extra'
let extraDraftCoachId = '';
let extraDraftBranchId = '';
let extraDraftDepartment = '';
let extraDraftCustomDept = '';
let extraDraftAmount = '1000';
let extraDraftReason = '';
let extraDraftDate = new Date().toISOString().slice(0, 10);
const draftDefRatesByBranch = new Map();
const draftCoachRatesByBranch = new Map();

function getCoachesForSalaryBranch(branch, coaches = [], coachLogs = []) {
  if (!branch) return [];
  const bId = String(branch.id || '');
  const bName = String(branch.name || '').toLowerCase().trim();
  const explicitIds = Array.isArray(branch.coachIds) ? branch.coachIds.map(String) : [];
  const customRateIds = branch.coachBranchRates && typeof branch.coachBranchRates === 'object'
    ? Object.keys(branch.coachBranchRates).map(String)
    : [];

  return (Array.isArray(coaches) ? coaches : []).filter(c => {
    if (!c) return false;
    const cid = String(c.id || '');
    const cBranchIds = Array.isArray(c.branchIds) ? c.branchIds.map(String) : [];
    const hasCustomRate = customRateIds.includes(cid);
    const hasBranchLog = (Array.isArray(coachLogs) ? coachLogs : []).some(l =>
      l && coachMatchesRecord(l, c) && (
        (bId && String(l.branchId || '') === bId) ||
        (bName && String(l.branchName || '').toLowerCase().trim() === bName)
      )
    );
    return (
      (bId && String(c.branchId || '') === bId) ||
      (bId && cBranchIds.includes(bId)) ||
      (cid && explicitIds.includes(cid)) ||
      (branch.headCoachId && cid === String(branch.headCoachId)) ||
      (branch.headCoachName && c.name && String(c.name).toLowerCase().trim() === String(branch.headCoachName).toLowerCase().trim()) ||
      (bName && c.branchName && String(c.branchName).toLowerCase().trim() === bName) ||
      hasCustomRate ||
      hasBranchLog
    );
  });
}

export function renderSalaryCalculatorView(container, store) {
  if (!container || !store) return;

  const isAdmin = Boolean(store.isSuperAdmin?.() || (!store.isBranchAdmin?.() && store.isAdmin?.()));
  const currency = store.settings?.currency || 'LKR';
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = (Array.isArray(store.coaches) ? store.coaches : []).filter(c => c && c.name);
  const coachLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
  const classSchedules = Array.isArray(store.classSchedules) ? store.classSchedules : [];
  const deletedIds = store.settings?.deletedIds && typeof store.settings.deletedIds === 'object' ? store.settings.deletedIds : null;
  const coachPayments = Array.isArray(store.coachPayments) ? store.coachPayments : [];
  const ncuFundDonations = Array.isArray(store.ncuFundDonations) ? store.ncuFundDonations : [];
  const curMonth = new Date().toISOString().slice(0, 7);
  const payrollOpts = { deletedIds, classSchedules };
  const orphanedDeletedLogs = coachLogs.filter(l => l && getCoachLogClassLinkStatus(l, deletedIds, classSchedules).isDeleted);
  const missingScheduleLogs = coachLogs.filter(l => l && getCoachLogClassLinkStatus(l, deletedIds, classSchedules).isMissing);

  if (!extraDraftCoachId && coaches.length > 0) extraDraftCoachId = String(coaches[0].id);

  // Build calculation ledgers across all coaches
  const allMonthKeys = new Set([curMonth, selectedMonth, selectedRateMonth].filter(m => /^\d{4}-\d{2}$/.test(m)));
  coachLogs.forEach(l => { const m = String(l?.date || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(m)) allMonthKeys.add(m); });
  coachPayments.forEach(p => { const m = String(p?.month || p?.date || '').slice(0, 7); if (/^\d{4}-\d{2}$/.test(m)) allMonthKeys.add(m); });
  branches.forEach(b => {
    if (b?.coachMonthlyRates && typeof b.coachMonthlyRates === 'object') {
      Object.keys(b.coachMonthlyRates).forEach(m => { if (/^\d{4}-\d{2}$/.test(m)) allMonthKeys.add(m); });
    }
  });
  const monthOptions = Array.from(allMonthKeys).sort((a, b) => b.localeCompare(a));
  const rateMonthLabel = formatYmLabel(selectedRateMonth);
  const prevRateMonth = getPreviousMonthKey(selectedRateMonth);
  const prevRateMonthLabel = formatYmLabel(prevRateMonth);

  const analyzeCoachLogs = (coachObj, logsSrc = coachLogs, brSrc = branches, schedSrc = classSchedules, tombSrc = deletedIds) => {
    const myLogs = logsSrc
      .filter(l => {
        if (!l || !coachMatchesRecord(l, coachObj)) return false;
        const dStr = String(l.date || '').slice(0, 10);
        if (!dStr) return false;
        if (selectedMonth !== 'ALL' && !dStr.startsWith(selectedMonth)) return false;
        return true;
      })
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.timeFrom || '').localeCompare(String(a.timeFrom || '')));

    const byDateBranch = new Map();
    const byDateOnly = new Map();
    let deletedLinkCount = 0;
    let missingLinkCount = 0;
    let rateMismatchCount = 0;

    const enriched = myLogs.map(l => {
      const d = String(l.date || '').slice(0, 10);
      const ym = d.slice(0, 7);
      const brObj = brSrc.find(b => b && String(b.id) === String(l.branchId || ''))
        || brSrc.find(b => b && l.branchName && String(b.name || '').toLowerCase().trim() === String(l.branchName).toLowerCase().trim())
        || null;
      const linkInfo = getCoachLogClassLinkStatus(l, tombSrc, schedSrc);
      const schedObj = l.scheduleId
        ? schedSrc.find(cs => cs && String(cs.id) === String(l.scheduleId)) || null
        : null;
      const earn = resolveCoachLogEarning(l, brObj, coachObj, ym);
      if (linkInfo.isDeleted) deletedLinkCount += 1;
      else if (linkInfo.isMissing) missingLinkCount += 1;
      if (!linkInfo.isDeleted && earn.hasRateMismatch) rateMismatchCount += 1;

      if (!linkInfo.isDeleted) {
        const bKey = String(l.branchId || l.branchName || 'hq').toLowerCase().trim();
        const dbk = `${d}__${bKey}`;
        if (!byDateBranch.has(dbk)) byDateBranch.set(dbk, []);
        byDateBranch.get(dbk).push(l);
        if (!byDateOnly.has(d)) byDateOnly.set(d, []);
        byDateOnly.get(d).push(l);
      }

      return {
        log: l,
        date: d,
        ym,
        branchObj: brObj,
        branchName: brObj?.name || l.branchName || schedObj?.branchName || 'HQ',
        topic: l.teaches || l.topic || l.curriculum || schedObj?.groupName || 'Chess Class',
        classTitle: schedObj?.groupName || (l.scheduleId ? 'Linked Class' : 'Manual Entry'),
        timeFrom: l.timeFrom || schedObj?.startTime || '',
        timeTo: l.timeTo || schedObj?.endTime || '',
        linkInfo,
        earn
      };
    });

    const dupIds = new Set();
    const dupKeyCounts = {};
    let dupGroupCount = 0;
    let dupExtraCount = 0;
    byDateBranch.forEach((arr, key) => {
      const billable = arr.filter(x => x.status === 'Present' || x.status === 'Half Day');
      if (billable.length > 1) {
        dupGroupCount += 1;
        dupExtraCount += billable.length - 1;
        dupKeyCounts[key] = billable.length;
        billable.forEach(x => dupIds.add(String(x.id)));
      }
    });

    const sameDayMultiBranchIds = new Set();
    byDateOnly.forEach((arr) => {
      const uniqBranches = new Set(arr.map(x => String(x.branchId || x.branchName || 'hq').toLowerCase().trim()));
      if (uniqBranches.size > 1) {
        arr.forEach(x => { if (!dupIds.has(String(x.id))) sameDayMultiBranchIds.add(String(x.id)); });
      }
    });

    const computedAttTotal = enriched.reduce((s, item) => s + (item.linkInfo.isDeleted ? 0 : item.earn.amount), 0);
    const computedDays = enriched.reduce((s, item) => {
      if (item.linkInfo.isDeleted) return s;
      return s + (item.earn.isPresent ? 1 : (item.earn.isHalfDay ? 0.5 : 0));
    }, 0);

    return {
      myLogs,
      enriched,
      dupIds,
      dupKeyCounts,
      dupGroupCount,
      dupExtraCount,
      sameDayMultiBranchIds,
      deletedLinkCount,
      missingLinkCount,
      rateMismatchCount,
      computedAttTotal,
      computedDays
    };
  };

  const renderCoachBreakdownTableHtml = (row, analysis, opts = {}) => {
    const c = row.coach;
    const { enriched, dupIds, dupKeyCounts, dupExtraCount, sameDayMultiBranchIds, deletedLinkCount, missingLinkCount, rateMismatchCount, computedAttTotal, computedDays } = analysis;
    const freshNet = Math.max(0, (computedAttTotal + row.extraEarn) - row.deductAmt);
    const freshBal = Math.max(0, freshNet - row.paid - row.donatedAmt);
    const showDeleteBtn = opts.showDeleteBtn !== false;
    const maxHeightStyle = opts.compact ? 'max-height:380px;overflow-y:auto;' : '';

    return `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;">
          <div style="padding:8px 11px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);">
            <div class="ds-caption" style="font-size:10.5px;">Billable Days</div>
            <div class="ds-num" style="font-size:15px;font-weight:800;">${computedDays}d <span style="font-size:11px;font-weight:600;color:var(--ds-text-muted);">(${enriched.length} logs)</span></div>
          </div>
          <div style="padding:8px 11px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);">
            <div class="ds-caption" style="font-size:10.5px;">Attendance Earned</div>
            <div class="ds-num" style="font-size:15px;font-weight:800;color:#10b981;">${escapeHtml(formatCurrency(computedAttTotal, currency))}</div>
          </div>
          <div style="padding:8px 11px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);">
            <div class="ds-caption" style="font-size:10.5px;">Extra / Deduct / Fund</div>
            <div class="ds-num" style="font-size:13px;font-weight:800;">+${escapeHtml(formatCurrency(row.extraEarn, currency))} / −${escapeHtml(formatCurrency(row.deductAmt + row.donatedAmt, currency))}</div>
          </div>
          <div style="padding:8px 11px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);">
            <div class="ds-caption" style="font-size:10.5px;">Integrity Check</div>
            <div style="font-size:12.5px;font-weight:800;color:${(dupExtraCount > 0 || deletedLinkCount > 0) ? '#ef4444' : ((missingLinkCount > 0 || rateMismatchCount > 0) ? '#f59e0b' : '#10b981')};">
              ${dupExtraCount > 0 ? `⚠ ${dupExtraCount} Dup` : ''}${dupExtraCount > 0 && (deletedLinkCount > 0 || missingLinkCount > 0 || rateMismatchCount > 0) ? ' · ' : ''}${deletedLinkCount > 0 ? `🗑 ${deletedLinkCount} Deleted` : ''}${deletedLinkCount > 0 && (missingLinkCount > 0 || rateMismatchCount > 0) ? ' · ' : ''}${missingLinkCount > 0 ? `⚠ ${missingLinkCount} Missing` : ''}${missingLinkCount > 0 && rateMismatchCount > 0 ? ' · ' : ''}${rateMismatchCount > 0 ? `⚡ ${rateMismatchCount} Rate Diff` : ''}${(dupExtraCount === 0 && deletedLinkCount === 0 && missingLinkCount === 0 && rateMismatchCount === 0) ? '✓ All Clean' : ''}
            </div>
          </div>
        </div>

        ${enriched.length === 0 ? `
          <div class="ds-caption" style="padding:20px;text-align:center;">No attendance records found for ${escapeHtml(c.name)} in this period.</div>
        ` : `
          <div class="ds-table-wrap" style="overflow-x:auto;${maxHeightStyle}border:1px solid var(--ds-border);border-radius:12px;background:var(--ds-surface);">
            <table class="ds-table" style="width:100%;font-size:12px;margin:0;">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Branch &amp; Class</th>
                  <th>Topic &amp; Time</th>
                  <th>Status</th>
                  <th>Rate Calculation</th>
                  <th style="text-align:right;">Earned</th>
                  <th>Connection &amp; Check</th>
                  ${showDeleteBtn ? '<th style="text-align:right;">Action</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${enriched.map(item => {
                  const l = item.log;
                  const bk = String(l.branchId || l.branchName || 'hq').toLowerCase().trim();
                  const isDup = dupIds.has(String(l.id));
                  const dupCnt = dupKeyCounts[`${item.date}__${bk}`] || 0;
                  const isMultiBr = !isDup && sameDayMultiBranchIds.has(String(l.id));
                  const { isPresent, isHalfDay, isUnpaid, baseRate, currentBranchRate, hasRateMismatch, amount } = item.earn;
                  const rowBg = item.linkInfo.isDeleted
                    ? 'background:rgba(239,68,68,0.16);opacity:0.85;'
                    : (isDup ? 'background:rgba(239,68,68,0.11);' : (item.linkInfo.isMissing ? 'background:rgba(245,158,11,0.10);' : (isMultiBr ? 'background:rgba(59,130,246,0.06);' : '')));

                  return `
                    <tr style="${rowBg}">
                      <td class="ds-num" style="font-weight:700;white-space:nowrap;">${escapeHtml(formatSimpleDate(item.date))}</td>
                      <td>
                        <div style="font-weight:700;">${escapeHtml(item.branchName)}</div>
                        <div class="ds-caption" style="font-size:10.5px;">${escapeHtml(item.classTitle)}</div>
                      </td>
                      <td>
                        <div style="font-weight:600;${item.linkInfo.isDeleted ? 'text-decoration:line-through;' : ''}">${escapeHtml(item.topic)}</div>
                        ${(item.timeFrom || item.timeTo) ? `<div class="ds-caption ds-num" style="font-size:10.5px;">${escapeHtml(item.timeFrom || '')}${item.timeTo ? `–${escapeHtml(item.timeTo)}` : ''}</div>` : `<div class="ds-caption" style="font-size:10.5px;">Time not logged</div>`}
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="ds-badge ${isPresent ? 'success' : (isHalfDay ? 'warning' : (isUnpaid ? 'neutral' : 'danger'))}" ${isUnpaid ? 'style="background:rgba(124,58,237,0.16);color:#8b5cf6;border:1px solid rgba(124,58,237,0.38);"' : ''}>${escapeHtml(isUnpaid ? 'Present · Unpaid' : (l.status || 'Present'))}</span>
                      </td>
                      <td class="ds-num" style="white-space:nowrap;">
                        <div>${isPresent ? `Rs. ${baseRate.toLocaleString()} × 1` : (isHalfDay ? `Rs. ${baseRate.toLocaleString()} ÷ 2` : (isUnpaid ? 'Rs. 0' : '—'))}</div>
                        ${item.earn.penaltyAmount > 0 ? `<div class="ds-caption" style="font-size:10px;color:#dc2626;font-weight:800;">Penalty: −Rs. ${item.earn.penaltyAmount.toLocaleString()}${item.earn.penaltyReason ? ` · ${escapeHtml(item.earn.penaltyReason)}` : ''}</div>` : ''}
                        ${hasRateMismatch ? `<div class="ds-caption" style="font-size:10px;color:#d97706;font-weight:700;">Branch now: Rs. ${currentBranchRate.toLocaleString()}</div>` : ''}
                      </td>
                      <td class="ds-num" style="text-align:right;font-weight:800;white-space:nowrap;color:${item.linkInfo.isDeleted ? '#ef4444' : (amount > 0 ? 'var(--success,#137a48)' : 'var(--ds-text-muted)')};">
                        ${item.linkInfo.isDeleted ? 'EXCLUDED' : escapeHtml(formatCurrency(amount, currency))}
                      </td>
                      <td style="white-space:nowrap;">
                        <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
                          ${item.linkInfo.isDeleted
                            ? `<span class="ds-badge danger" style="font-size:9.5px;font-weight:800;">🗑 ${escapeHtml(item.linkInfo.label)}</span>`
                            : (item.linkInfo.isMissing
                                ? `<span class="ds-badge warning" style="font-size:9.5px;font-weight:800;" title="Referenced scheduleId was not found in active classes">⚠ Missing Class</span>`
                                : (item.linkInfo.status === 'manual'
                                    ? `<span class="ds-badge neutral" style="font-size:9.5px;">Manual Date</span>`
                                    : `<span class="ds-badge success" style="font-size:9.5px;">✓ Linked</span>`))}
                          ${isDup ? `<span class="ds-badge danger" style="font-size:9.5px;font-weight:800;">⚠ DUP (${dupCnt}×)</span>` : ''}
                          ${isMultiBr ? `<span class="ds-badge info" style="font-size:9.5px;">Multi-Branch</span>` : ''}
                        </div>
                      </td>
                      ${showDeleteBtn ? `
                        <td style="text-align:right;white-space:nowrap;">
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-audit-del-log" data-log-id="${escapeHtml(l.id)}" data-coach-id="${escapeHtml(c.id)}" title="Delete this attendance log" style="min-height:26px;height:26px;padding:0 8px;color:var(--danger,#c02b22);font-size:11px;">
                            ${Icon('trash', { size: 12 })}<span>Delete</span>
                          </button>
                        </td>
                      ` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;padding:8px 12px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);">
          <div class="ds-num">
            <strong>Attendance:</strong> ${escapeHtml(formatCurrency(computedAttTotal, currency))} ·
            <strong>Total Net:</strong> ${escapeHtml(formatCurrency(freshNet, currency))} ·
            <strong>Paid:</strong> ${escapeHtml(formatCurrency(row.paid, currency))} ·
            <strong style="color:${freshBal > 0 ? '#ef4444' : '#10b981'};">Balance Due: ${escapeHtml(formatCurrency(freshBal, currency))}</strong>
          </div>
          ${opts.compact ? `
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-audit-coach-btn" data-coach-id="${escapeHtml(c.id)}" style="min-height:26px;height:26px;font-size:11px;padding:0 10px;">Open Full Modal</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  };

  const coachSummaries = coaches.map(c => {
    const ledger = computeCoachWalletLedger(c, branches, coachLogs, coachPayments, {
      month: selectedMonth,
      category: earningsCategoryFilter
    }, ncuFundDonations, payrollOpts);
    const fullLedger = computeCoachWalletLedger(c, branches, coachLogs, coachPayments, { month: selectedMonth }, ncuFundDonations, payrollOpts);
    const dupInfo = analyzeCoachLogs(c);
    const attEarn = (fullLedger.items || [])
      .filter(i => i.type === 'earning' && i.category !== 'Extra Money (+)')
      .reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const extraEarn = (fullLedger.items || [])
      .filter(i => i.type === 'earning' && i.category === 'Extra Money (+)')
      .reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const deductAmt = Number(fullLedger.deductedFilteredLkr) || 0;
    const donatedAmt = Number(fullLedger.donatedFilteredLkr) || 0;
    const netEarn = Math.max(0, (attEarn + extraEarn) - deductAmt);
    const filteredCategoryEarn = (ledger.items || [])
      .filter(i => i.type === 'earning' || i.type === 'deduction')
      .reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const attDays = (fullLedger.items || [])
      .filter(i => i.type === 'earning' && i.category !== 'Extra Money (+)')
      .reduce((s, i) => s + (Number(i.dayWeight) || 1), 0);
    const filteredDays = (ledger.items || [])
      .filter(i => i.type === 'earning' && i.category !== 'Extra Money (+)')
      .reduce((s, i) => s + (Number(i.dayWeight) || 1), 0);
    return {
      coach: c,
      ledger: fullLedger,
      dupInfo,
      attDays,
      filteredDays,
      attEarn,
      extraEarn,
      deductAmt,
      donatedAmt,
      grossEarn: netEarn,
      filteredCategoryEarn,
      paid: fullLedger.paidFilteredLkr,
      balance: Math.max(0, netEarn - fullLedger.paidFilteredLkr - donatedAmt)
    };
  });

  const sortedEarnedCoaches = [...coachSummaries].sort((a, b) => {
    const aEarn = earningsCategoryFilter === 'ALL' ? a.grossEarn : a.filteredCategoryEarn;
    const bEarn = earningsCategoryFilter === 'ALL' ? b.grossEarn : b.filteredCategoryEarn;
    if (earningsSortOrder === 'low_to_high') {
      if (aEarn !== bEarn) return aEarn - bEarn;
      return String(a.coach.name || '').localeCompare(String(b.coach.name || ''));
    }
    if (earningsSortOrder === 'days_desc') {
      if (b.attDays !== a.attDays) return b.attDays - a.attDays;
      return bEarn - aEarn;
    }
    if (earningsSortOrder === 'name_asc') {
      return String(a.coach.name || '').localeCompare(String(b.coach.name || ''));
    }
    // default: high_to_low
    if (bEarn !== aEarn) return bEarn - aEarn;
    if (b.attDays !== a.attDays) return b.attDays - a.attDays;
    return String(a.coach.name || '').localeCompare(String(b.coach.name || ''));
  });

  const renderCoachEarningsTableHtml = () => `
    <section id="sc-coaches-earned-section" class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">Coaches Earnings Leaderboard &amp; Profile Table</h2>
          <p class="ds-caption" style="margin:2px 0 0;">All coaches with profile photos &amp; earned money — filter by Month, Category, and sort High to Low.</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <select id="sc-earn-month-filter" class="ds-select" style="width:auto;min-width:140px;height:36px;font-size:12.5px;" title="Filter by Month">
            <option value="ALL" ${selectedMonth === 'ALL' ? 'selected' : ''}>All Months</option>
            ${monthOptions.map(ym => `<option value="${escapeHtml(ym)}" ${selectedMonth === ym ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))}</option>`).join('')}
          </select>
          <select id="sc-earn-cat-filter" class="ds-select" style="width:auto;min-width:165px;height:36px;font-size:12.5px;" title="Filter by Earning Category">
            <option value="ALL" ${earningsCategoryFilter === 'ALL' ? 'selected' : ''}>All Earnings</option>
            <option value="Class Attendance" ${earningsCategoryFilter === 'Class Attendance' ? 'selected' : ''}>Class Attendance (Full Day)</option>
            <option value="Half Day (50%)" ${earningsCategoryFilter === 'Half Day (50%)' ? 'selected' : ''}>Half Day (50%)</option>
            <option value="Present (Unpaid)" ${earningsCategoryFilter === 'Present (Unpaid)' ? 'selected' : ''}>Present (Unpaid · Rs. 0)</option>
            <option value="Extra Money (+)" ${earningsCategoryFilter === 'Extra Money (+)' ? 'selected' : ''}>Extra Money (+)</option>
            <option value="Salary Deduction (-)" ${earningsCategoryFilter === 'Salary Deduction (-)' ? 'selected' : ''}>Salary Deduction (−)</option>
            <option value="Take Back Extra (-)" ${earningsCategoryFilter === 'Take Back Extra (-)' ? 'selected' : ''}>Take Back Extra (−)</option>
          </select>
          <select id="sc-earn-sort-filter" class="ds-select" style="width:auto;min-width:165px;height:36px;font-size:12.5px;" title="Sort Order">
            <option value="high_to_low" ${earningsSortOrder === 'high_to_low' ? 'selected' : ''}>Earned: High to Low ↓</option>
            <option value="low_to_high" ${earningsSortOrder === 'low_to_high' ? 'selected' : ''}>Earned: Low to High ↑</option>
            <option value="days_desc" ${earningsSortOrder === 'days_desc' ? 'selected' : ''}>Days Present: High to Low ↓</option>
            <option value="name_asc" ${earningsSortOrder === 'name_asc' ? 'selected' : ''}>Coach Name (A–Z)</option>
          </select>
        </div>
      </div>

      ${orphanedDeletedLogs.length > 0 ? `
        <div style="padding:11px 14px;border-radius:12px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.45);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px;">
          <span style="display:inline-flex;align-items:center;gap:8px;font-weight:700;color:var(--text-primary);">
            <span style="padding:2px 8px;border-radius:999px;background:#ef4444;color:#fff;font-size:10.5px;font-weight:900;">DELETED CLASS LINKS</span>
            <span>Found <strong>${orphanedDeletedLogs.length}</strong> coach attendance log(s) linked to deleted classes. They are <strong>excluded</strong> from salary math — clean them permanently from D1.</span>
          </span>
          ${isAdmin ? `<button type="button" class="ds-btn ds-btn-primary ds-btn-sm sc-purge-orphan-btn" style="background:#ef4444;border-color:#ef4444;">Clean Deleted Links</button>` : ''}
        </div>
      ` : ''}

      ${missingScheduleLogs.length > 0 ? `
        <div style="padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;">
          <span style="padding:2px 8px;border-radius:999px;background:#f59e0b;color:#111;font-size:10px;font-weight:900;">MISSING CLASS CHECK</span>
          <span><strong>${missingScheduleLogs.length}</strong> attendance log(s) reference a class ID not found in active schedules. Click the <strong>▾ down arrow</strong> beside any coach to inspect dates, classes, topics &amp; rates.</span>
        </div>
      ` : ''}

      ${(() => {
        const coachesWithDups = sortedEarnedCoaches.filter(r => (r.dupInfo?.dupExtraCount || 0) > 0);
        if (!coachesWithDups.length) return '';
        const totalDupLogs = coachesWithDups.reduce((s, r) => s + r.dupInfo.dupExtraCount, 0);
        return `
          <div style="padding:11px 14px;border-radius:12px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.42);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px;">
            <span style="display:inline-flex;align-items:center;gap:8px;font-weight:700;color:var(--text-primary);">
              <span style="padding:2px 8px;border-radius:999px;background:#ef4444;color:#fff;font-size:10.5px;font-weight:900;">DUPLICATE ALERT</span>
              <span><strong>${coachesWithDups.length}</strong> ${coachesWithDups.length === 1 ? 'coach has' : 'coaches have'} <strong>${totalDupLogs}</strong> duplicate same-date &amp; branch entry(s) in <strong>${selectedMonth === 'ALL' ? 'All Time' : escapeHtml(formatYmLabel(selectedMonth))}</strong>. Click <strong>▾</strong> or <strong>Audit</strong> to inspect &amp; delete duplicates.</span>
            </span>
          </div>
        `;
      })()}

      ${sortedEarnedCoaches.length === 0 ? `
        <div class="ds-caption" style="padding:18px;text-align:center;">No coaches found.</div>
      ` : `
        <div class="ds-table-wrap" style="overflow-x:auto;">
          <table class="ds-table" style="width:100%;font-size:12.5px;">
            <thead>
              <tr>
                <th style="width:52px;">Rank</th>
                <th>Coach &amp; Profile</th>
                <th>Days</th>
                <th>Attendance</th>
                <th>Extra / Deduct</th>
                <th>Total Net (${selectedMonth === 'ALL' ? 'All Time' : escapeHtml(formatYmLabel(selectedMonth))})</th>
                <th>Balance Due</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${sortedEarnedCoaches.map((row, idx) => {
                const c = row.coach;
                const photo = c.photoUrl || c.photo || c.avatarDataUrl || '';
                const initials = String(c.name || 'C').trim().split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
                const displayAmt = earningsCategoryFilter === 'ALL' ? row.grossEarn : row.filteredCategoryEarn;
                const rankBadgeBg = idx === 0 && displayAmt > 0 ? 'var(--warning,#f59e0b)' : 'var(--action-bg,#111113)';
                const rankBadgeFg = idx === 0 && displayAmt > 0 ? '#111113' : 'var(--action-text,#ffffff)';
                return `
                  <tr>
                    <td>
                      <span style="display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:24px;padding:0 7px;border-radius:9999px;background:${rankBadgeBg};color:${rankBadgeFg};font-weight:800;font-size:11.5px;">#${idx + 1}</span>
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                        ${photo
                          ? `<img src="${escapeHtml(photo)}" alt="${escapeHtml(c.name)}" style="width:36px;height:36px;border-radius:9999px;object-fit:cover;border:1.5px solid var(--border);flex-shrink:0;" />`
                          : `<div style="width:36px;height:36px;border-radius:9999px;background:var(--action-bg);color:var(--action-text);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;flex-shrink:0;">${escapeHtml(initials)}</div>`
                        }
                        <div style="min-width:0;">
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="sc-expand-coach-lb-btn" data-coach-id="${escapeHtml(c.id)}" style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;" title="Click to view all attended dates, classes & earnings">${escapeHtml(c.name)}</button>
                            ${row.dupInfo?.dupExtraCount > 0 ? `<span class="ds-badge danger" style="font-size:9.5px;font-weight:800;padding:1px 6px;" title="Duplicate paid logs detected on the same date & branch">⚠ ${row.dupInfo.dupExtraCount} dup</span>` : ''}
                            ${row.dupInfo?.deletedLinkCount > 0 ? `<span class="ds-badge danger" style="font-size:9.5px;font-weight:800;padding:1px 6px;">🗑 ${row.dupInfo.deletedLinkCount} deleted</span>` : ''}
                            ${row.dupInfo?.missingLinkCount > 0 ? `<span class="ds-badge warning" style="font-size:9.5px;font-weight:800;padding:1px 6px;">⚠ ${row.dupInfo.missingLinkCount} missing</span>` : ''}
                            ${row.dupInfo?.rateMismatchCount > 0 ? `<span class="ds-badge warning" style="font-size:9.5px;font-weight:800;padding:1px 6px;" title="Stored log rate differs from current branch rate">⚡ ${row.dupInfo.rateMismatchCount} rate diff</span>` : ''}
                          </div>
                          <div class="ds-caption" style="font-size:11px;">${escapeHtml(c.post || 'Coach')} · ${escapeHtml(c.branchName || 'Academy')}</div>
                        </div>
                      </div>
                    </td>
                    <td class="ds-num"><strong>${earningsCategoryFilter === 'Extra Money (+)' ? '—' : `${row.attDays}d`}</strong></td>
                    <td class="ds-num">${escapeHtml(formatCurrency(row.attEarn, currency))}</td>
                    <td class="ds-num" style="font-weight:700;">
                      ${row.extraEarn > 0 ? `<div style="color:var(--warning,#8a5a00);">+ ${escapeHtml(formatCurrency(row.extraEarn, currency))}</div>` : ''}
                      ${row.deductAmt > 0 ? `<div style="color:var(--danger,#c02b22);">− ${escapeHtml(formatCurrency(row.deductAmt, currency))}</div>` : ''}
                      ${row.extraEarn <= 0 && row.deductAmt <= 0 ? '—' : ''}
                    </td>
                    <td class="ds-num" style="font-weight:800;font-size:13.5px;color:${earningsCategoryFilter.includes('Deduct') || earningsCategoryFilter.includes('Take Back') ? 'var(--danger,#c02b22)' : 'var(--info,#2456c9)'};">${escapeHtml(formatCurrency(displayAmt, currency))}</td>
                    <td class="ds-num" style="font-weight:700;color:${row.balance > 0 ? 'var(--danger,#c02b22)' : 'var(--success,#137a48)'};">
                      <div>${escapeHtml(formatCurrency(row.balance, currency))}</div>
                      ${row.donatedAmt > 0 ? `<div class="ds-caption ds-num" style="font-weight:600;color:var(--info,#2456c9);font-size:11px;">NCU Fund: −${escapeHtml(formatCurrency(row.donatedAmt, currency))}</div>` : ''}
                      ${row.paid > 0 && row.balance > 0 ? `<div class="ds-caption ds-num" style="font-weight:600;color:var(--success,#137a48);font-size:11px;">Paid: ${escapeHtml(formatCurrency(row.paid, currency))}</div>` : ''}
                      ${row.balance <= 0 && (row.paid > 0 || row.donatedAmt > 0) ? `<div class="ds-caption" style="font-weight:700;color:var(--success,#137a48);font-size:11px;">✓ ${row.paid > 0 ? 'Paid' : 'Donated'}</div>` : ''}
                    </td>
                    <td style="text-align:right;white-space:nowrap;">
                      <div style="display:inline-flex;gap:5px;align-items:center;justify-content:flex-end;">
                        ${row.balance > 0 ? `
                          <button type="button" class="ds-btn ds-btn-primary ds-btn-sm sc-coach-pay-btn" data-coach-id="${escapeHtml(c.id)}" data-branch-id="${escapeHtml(c.branchId || '')}" data-due="${row.balance}" title="Mark salary as Paid" style="min-height:30px;height:30px;padding:0 10px;font-size:11.5px;">
                            ${Icon('check', { size: 12 })}<span>Mark Paid</span>
                          </button>
                        ` : (row.paid > 0 ? `
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-pay-btn" data-coach-id="${escapeHtml(c.id)}" data-branch-id="${escapeHtml(c.branchId || '')}" data-due="0" title="Salary Paid — click to record another payout" style="min-height:30px;height:30px;padding:0 10px;font-size:11.5px;color:var(--success,#137a48);font-weight:700;">
                            ${Icon('check', { size: 12 })}<span>Paid</span>
                          </button>
                        ` : '')}
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-audit-coach-btn" data-coach-id="${escapeHtml(c.id)}" title="Open full salary audit modal" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;${row.dupInfo?.dupExtraCount > 0 ? 'border-color:#ef4444;color:#ef4444;font-weight:800;' : ''}">${Icon('calendar-check', { size: 12 })}<span>Audit</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-plus-extra-btn" data-coach-id="${escapeHtml(c.id)}" data-branch-id="${escapeHtml(c.branchId || '')}" title="Add Extra Money (+)" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;">${Icon('plus', { size: 12 })}<span>Extra</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-deduct-btn" data-coach-id="${escapeHtml(c.id)}" data-branch-id="${escapeHtml(c.branchId || '')}" title="Deduct Salary / Take Back Extra Money (−)" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;color:var(--danger,#c02b22);">${Icon('minus', { size: 12 })}<span>Deduct</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-open-coach-prof-btn" data-coach-id="${escapeHtml(c.id)}" title="Open Coach Profile" aria-label="Open ${escapeHtml(c.name)} Profile" style="min-height:30px;height:30px;width:30px;padding:0;justify-content:center;">${Icon('user', { size: 13 })}</button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-expand-coach-lb-btn" data-coach-id="${escapeHtml(c.id)}" aria-expanded="${expandedCoachLeaderboardIds.has(String(c.id)) ? 'true' : 'false'}" title="${expandedCoachLeaderboardIds.has(String(c.id)) ? 'Hide attended classes & dates' : 'View all attended classes, dates, times, topics & daily pay'}" style="min-height:30px;height:30px;width:32px;padding:0;justify-content:center;${expandedCoachLeaderboardIds.has(String(c.id)) ? 'border-color:var(--info,#2456c9);color:var(--info,#2456c9);' : ''}">${Icon(expandedCoachLeaderboardIds.has(String(c.id)) ? 'chevron-up' : 'chevron-down', { size: 15 })}</button>
                      </div>
                    </td>
                  </tr>
                  ${expandedCoachLeaderboardIds.has(String(c.id)) ? `
                    <tr class="sc-coach-lb-expand-row">
                      <td colspan="8" style="padding:14px 16px;background:var(--ds-surface-2);border-bottom:1.5px solid var(--ds-border);">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                          <div>
                            <strong style="font-size:13.5px;color:var(--text-primary);">${escapeHtml(c.name)} — Attended Classes, Dates, Times, Topics &amp; Daily Pay</strong>
                            <div class="ds-caption">Period: <strong>${selectedMonth === 'ALL' ? 'All Months' : escapeHtml(formatYmLabel(selectedMonth))}</strong> · Checking live class links, deleted classes, rate mismatches &amp; duplicate dates.</div>
                          </div>
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-expand-coach-lb-btn" data-coach-id="${escapeHtml(c.id)}" style="min-height:28px;height:28px;font-size:11px;padding:0 10px;">Collapse ↑</button>
                        </div>
                        ${renderCoachBreakdownTableHtml(row, row.dupInfo, { compact: true, showDeleteBtn: true })}
                      </td>
                    </tr>
                  ` : ''}
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </section>
  `;

  const totalAttEarn = coachSummaries.reduce((s, x) => s + x.attEarn, 0);
  const totalExtraEarn = coachSummaries.reduce((s, x) => s + x.extraEarn, 0);
  const totalDeducted = coachSummaries.reduce((s, x) => s + x.deductAmt, 0);
  const totalPaid = coachSummaries.reduce((s, x) => s + x.paid, 0);
  const totalPayable = coachSummaries.reduce((s, x) => s + x.balance, 0);

  const isExtraPay = (p) => p && p.entryType !== 'deduction' && p.type !== 'deduction' && (p.entryType === 'extra' || p.type === 'earning' || String(p.category || '').toLowerCase().includes('extra money'));
  const isDeductPay = (p) => p && (p.entryType === 'deduction' || p.type === 'deduction' || String(p.category || '').toLowerCase().includes('deduction') || String(p.category || '').toLowerCase().includes('take back extra'));
  const extraEntries = coachPayments
    .filter(p => isExtraPay(p))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const deductEntries = coachPayments
    .filter(p => isDeductPay(p))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const payoutEntries = coachPayments
    .filter(p => p && !isExtraPay(p) && !isDeductPay(p))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const isDeductMode = extraAdjustmentMode === 'deduct_salary' || extraAdjustmentMode === 'take_extra';

  container.innerHTML = `
    <div class="ds-page" style="max-width:1280px;margin:0 auto;display:flex;flex-direction:column;gap:16px;padding-bottom:92px;">
      ${renderPageHeader({
        title: 'Salary Calculator',
        description: 'Set default per-day coach salaries by branch, expand any branch to customize coach rates, add extra money or deduct salary, and record payouts.',
        breadcrumbs: ['Finance & Payroll', 'Salary Calculator'],
        actionsHtml: isAdmin ? `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button type="button" id="sc-toggle-extra-btn" class="ds-btn ${showExtraDropdown && !isDeductMode ? 'ds-btn-primary' : 'ds-btn-primary'} ds-btn-sm" aria-expanded="${showExtraDropdown && !isDeductMode ? 'true' : 'false'}">
              ${Icon('plus', { size: 15 })}<span>Extra Money</span>
            </button>
            <button type="button" id="sc-toggle-deduct-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="color:var(--danger,#c02b22);" aria-expanded="${showExtraDropdown && isDeductMode ? 'true' : 'false'}">
              ${Icon('minus', { size: 15 })}<span>Deduct / Take Money</span>
            </button>
          </div>
        ` : ''
      })}

      ${!isAdmin ? renderEmptyState({
        icon: 'lock',
        title: 'Super Admin / Finance Access Only',
        description: 'Only Super Admin can configure branch default coach daily rates, custom position overrides, and extra money additions.'
      }) : `
        <!-- Common Top Extra Money / Salary Deduction Panel -->
        ${showExtraDropdown ? `
          <section id="sc-extra-money-panel" class="ds-card" style="padding:16px 18px;border:1.5px solid ${isDeductMode ? 'rgba(192,43,34,0.4)' : 'rgba(36,86,201,0.35)'};background:var(--surface-raised,#f2f3f5);display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <h3 style="margin:0;font-size:15.5px;font-weight:700;color:${isDeductMode ? 'var(--danger,#c02b22)' : 'var(--text-primary)'};display:flex;align-items:center;gap:6px;">
                  ${Icon(isDeductMode ? 'minus-circle' : 'plus-circle', { size: 16 })}
                  <span>${extraAdjustmentMode === 'take_extra' ? 'Take Back Extra Money (−)' : (extraAdjustmentMode === 'deduct_salary' ? 'Deduct from Coach Salary (−)' : 'Add Extra Money for Coach (+)')}</span>
                </h3>
                <p class="ds-caption" style="margin:2px 0 0;">${isDeductMode ? 'Subtracts from the coach’s Balance Due, Dashboard Accrued Salary, and Coach Wallet with an audit reason.' : 'Common across all branches — instantly credits the coach’s Salary Wallet with the amount and reason.'}</p>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="ui-seg" role="tablist">
                  <button type="button" class="ui-seg-btn sc-adj-mode-btn ${extraAdjustmentMode === 'extra' ? 'is-active' : ''}" data-adj-mode="extra" style="min-height:30px;padding:4px 10px;font-size:12px;">+ Extra Money</button>
                  <button type="button" class="ui-seg-btn sc-adj-mode-btn ${extraAdjustmentMode === 'deduct_salary' ? 'is-active' : ''}" data-adj-mode="deduct_salary" style="min-height:30px;padding:4px 10px;font-size:12px;">− Deduct Salary</button>
                  <button type="button" class="ui-seg-btn sc-adj-mode-btn ${extraAdjustmentMode === 'take_extra' ? 'is-active' : ''}" data-adj-mode="take_extra" style="min-height:30px;padding:4px 10px;font-size:12px;">− Take Extra</button>
                </div>
                <button type="button" id="sc-extra-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Close</button>
              </div>
            </div>

            <form id="sc-extra-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;align-items:end;">
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Select Coach *</label>
                <select id="sc-extra-coach" class="ds-select" required>
                  ${coaches.map(c => `<option value="${escapeHtml(c.id)}" ${String(c.id) === String(extraDraftCoachId) ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.post || 'Coach')})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Money Selector (LKR) *</label>
                <input id="sc-extra-amount" type="number" min="1" step="any" class="ds-input ds-num" value="${escapeHtml(extraDraftAmount)}" placeholder="e.g. 2000" required />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch / Head Office</label>
                <select id="sc-extra-branch" class="ds-select">
                  <option value="">All Branches (Common)</option>
                  ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(b.id) === String(extraDraftBranchId) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Department (Head Office / Optional)</label>
                <select id="sc-extra-dept" class="ds-select">
                  <option value="" ${!extraDraftDepartment ? 'selected' : ''}>General / No Department</option>
                  ${NCU_HEAD_OFFICE_DEPARTMENTS.map(d => `<option value="${escapeHtml(d)}" ${extraDraftDepartment === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                  <option value="__CUSTOM__" ${extraDraftDepartment === '__CUSTOM__' ? 'selected' : ''}>Other Custom Department...</option>
                </select>
              </div>
              <div id="sc-extra-custom-dept-wrap" style="display:${extraDraftDepartment === '__CUSTOM__' ? 'block' : 'none'};">
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Custom Department Name</label>
                <input id="sc-extra-custom-dept" type="text" class="ds-input" value="${escapeHtml(extraDraftCustomDept)}" placeholder="e.g. Logistics Department" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Date</label>
                <input id="sc-extra-date" type="date" class="ds-input ds-num" value="${escapeHtml(extraDraftDate)}" />
              </div>
              <div style="grid-column:span 2;">
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Reason *</label>
                <input id="sc-extra-reason" type="text" class="ds-input" value="${escapeHtml(extraDraftReason)}" placeholder="${isDeductMode ? 'e.g. Advance Recovery, Take Back Extra Money, Absence Fine, Uniform Fee...' : 'e.g. Tournament Arbiter Duty, Travel Allowance, Special Class Bonus...'}" required />
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <button type="submit" class="ds-btn ds-btn-primary" style="width:100%;height:40px;${isDeductMode ? 'background:var(--danger,#c02b22);color:#ffffff;' : ''}">
                  ${Icon('check', { size: 15 })}<span>${extraAdjustmentMode === 'take_extra' ? 'Take Back Extra (−)' : (extraAdjustmentMode === 'deduct_salary' ? 'Deduct Salary (−)' : 'Save Extra Money (+)')}</span>
                </button>
              </div>
            </form>

            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="ds-caption" style="font-weight:700;">Quick Amounts:</span>
              ${[500, 1000, 1500, 2000, 3000, 5000].map(v => `
                <button type="button" class="ds-btn ds-btn-secondary sc-quick-amt-btn" data-amt="${v}" style="min-height:28px;height:28px;padding:2px 10px;font-size:12px;">${isDeductMode ? '−' : '+'} Rs. ${v.toLocaleString()}</button>
              `).join('')}
            </div>
          </section>
        ` : ''}

        <!-- KPI Summary Strip -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
          <div class="ds-card" style="padding:14px 16px;">
            <div class="ds-caption">Attendance Earned (${selectedMonth === 'ALL' ? 'All Time' : escapeHtml(formatYmLabel(selectedMonth))})</div>
            <div class="ds-num" style="font-size:22px;font-weight:700;color:var(--info,#2456c9);margin-top:4px;">${escapeHtml(formatCurrency(totalAttEarn, currency))}</div>
          </div>
          <div class="ds-card" style="padding:14px 16px;">
            <div class="ds-caption">Extra (+) / Deduct (−)</div>
            <div class="ds-num" style="font-size:20px;font-weight:700;color:var(--warning,#8a5a00);margin-top:4px;">+ ${escapeHtml(formatCurrency(totalExtraEarn, currency))}</div>
            ${totalDeducted > 0 ? `<div class="ds-caption ds-num" style="font-weight:700;color:var(--danger,#c02b22);">− ${escapeHtml(formatCurrency(totalDeducted, currency))} deducted</div>` : ''}
          </div>
          <div class="ds-card" style="padding:14px 16px;">
            <div class="ds-caption">Paid Out</div>
            <div class="ds-num" style="font-size:22px;font-weight:700;color:var(--success,#137a48);margin-top:4px;">${escapeHtml(formatCurrency(totalPaid, currency))}</div>
          </div>
          <div class="ds-card" style="padding:14px 16px;">
            <div class="ds-caption">Net Payable Due</div>
            <div class="ds-num" style="font-size:22px;font-weight:700;color:${totalPayable > 0 ? 'var(--danger,#c02b22)' : 'var(--success,#137a48)'};margin-top:4px;">${escapeHtml(formatCurrency(totalPayable, currency))}</div>
          </div>
        </div>

        <!-- Tabs & Month Selector -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div class="ui-seg" role="tablist">
            <button type="button" class="ui-seg-btn ${activeCalcTab === 'branches' ? 'is-active' : ''}" data-sc-tab="branches">All Branches Salary Table (${branches.length})</button>
            <button type="button" class="ui-seg-btn ${activeCalcTab === 'earnings' ? 'is-active' : ''}" data-sc-tab="earnings">Coach Earnings Ranking (${coaches.length})</button>
            <button type="button" class="ui-seg-btn ${activeCalcTab === 'calculation' ? 'is-active' : ''}" data-sc-tab="calculation">Monthly Coach Calculation (${coaches.length})</button>
            <button type="button" class="ui-seg-btn ${activeCalcTab === 'ledger' ? 'is-active' : ''}" data-sc-tab="ledger">Extra, Deductions &amp; Payouts (${extraEntries.length + deductEntries.length + payoutEntries.length})</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label class="ds-caption" style="font-weight:700;">Period:</label>
            <select id="sc-month-select" class="ds-select" style="width:auto;min-width:145px;height:36px;font-size:13px;">
              <option value="ALL" ${selectedMonth === 'ALL' ? 'selected' : ''}>All Months</option>
              ${monthOptions.map(ym => `<option value="${escapeHtml(ym)}" ${selectedMonth === ym ? 'selected' : ''}>${escapeHtml(formatYmLabel(ym))}</option>`).join('')}
            </select>
          </div>
        </div>

        ${activeCalcTab === 'branches' ? `
          <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
              <div>
                <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">Branches Monthly Daily Coach Salary (${escapeHtml(rateMonthLabel)})</h2>
                <p class="ds-caption" style="margin:2px 0 0;">Select any month to set different salary rates for that month, or click <strong>Get Previous Month Salary</strong> to carry forward ${escapeHtml(prevRateMonthLabel)} rates into ${escapeHtml(rateMonthLabel)}.</p>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="ds-caption" style="font-weight:700;">Salary Month:</label>
                <input id="sc-rate-month-inp" type="month" class="ds-input ds-num" value="${escapeHtml(selectedRateMonth)}" style="width:auto;min-width:155px;height:38px;font-size:13px;" title="Select Month to configure or view coach daily salaries" />
                <button type="button" id="sc-copy-prev-all-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:38px;" title="Copy ${escapeHtml(prevRateMonthLabel)} salary rates across all branches into ${escapeHtml(rateMonthLabel)}">
                  ${Icon('refresh-cw', { size: 14 })}<span>Get ${escapeHtml(prevRateMonthLabel)} Salary</span>
                </button>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;border-radius:12px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);">
              <span class="ds-caption">Editing daily salary rates for <strong>${escapeHtml(rateMonthLabel)}</strong> (historical months stay separate unless you apply changes).</span>
              <label style="display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;cursor:pointer;">
                <input id="sc-apply-existing" type="checkbox" ${applyRateToExisting ? 'checked' : ''} />
                <span>Update existing Present / Half-Day logs in ${escapeHtml(rateMonthLabel)} when saving</span>
              </label>
            </div>

            ${branches.length === 0 ? renderEmptyState({
              icon: 'building',
              title: 'No Branches Found',
              description: 'Create branches first in Branches & Coaches to configure daily coach salary rates.'
            }) : `
              <div class="ds-table-wrap" style="overflow-x:auto;">
                <table class="ds-table" style="width:100%;font-size:13.5px;">
                  <thead>
                    <tr>
                      <th>Branch Name</th>
                      <th>Coaches</th>
                      <th>Default / Day (${escapeHtml(rateMonthLabel)})</th>
                      <th>Status &amp; Overrides</th>
                      <th style="text-align:right;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${branches.map(br => {
                      const brId = String(br.id);
                      const draftKey = `${brId}__${selectedRateMonth}`;
                      const isExpanded = expandedBranchIds.has(brId);
                      const showAllCoa = showAllCoachesInExpanded.has(brId);
                      const brCoaches = getCoachesForSalaryBranch(br, coaches, coachLogs);
                      const displayCoaches = showAllCoa ? coaches : (brCoaches.length > 0 ? brCoaches : coaches);
                      const monthCfg = getBranchMonthRateConfig(br, selectedRateMonth);
                      const customMap = monthCfg.coachRates || {};
                      const overrideCount = Object.keys(customMap).filter(k => customMap[k] !== '' && customMap[k] !== undefined && customMap[k] !== null).length;
                      const defRate = Number(monthCfg.defaultRateLkr) || 0;
                      const shownDefVal = draftDefRatesByBranch.has(draftKey) ? draftDefRatesByBranch.get(draftKey) : defRate;
                      const prevPreview = getPreviousMonthBranchRateConfig(br, selectedRateMonth);
                      return `
                        <tr>
                          <td>
                            <div style="font-weight:700;color:var(--text-primary);">${escapeHtml(br.name || 'Branch')}</div>
                            <div class="ds-caption">${escapeHtml(br.address || br.location || 'Nintavur Chess Union')}</div>
                          </td>
                          <td class="ds-num">
                            <span class="ds-badge neutral">${brCoaches.length} assigned</span>
                          </td>
                          <td>
                            <div style="display:flex;align-items:center;gap:6px;max-width:210px;">
                              <input type="number" min="0" step="100" class="ds-input ds-num sc-br-def-inp" data-branch-id="${escapeHtml(brId)}" value="${escapeHtml(String(shownDefVal))}" placeholder="e.g. 2500" style="height:38px;" />
                            </div>
                          </td>
                          <td class="ds-num">
                            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                              <span class="ds-badge ${monthCfg.hasExplicitMonthConfig ? 'success' : 'neutral'}" style="font-size:11px;">
                                ${monthCfg.hasExplicitMonthConfig ? `${escapeHtml(rateMonthLabel)} Set` : 'Inherited Base'}
                              </span>
                              ${overrideCount > 0
                                ? `<span class="ds-badge primary">${overrideCount} coach override${overrideCount > 1 ? 's' : ''}</span>`
                                : `<span class="ds-caption">Branch default</span>`
                              }
                            </div>
                          </td>
                          <td style="text-align:right;white-space:nowrap;">
                            <div style="display:inline-flex;align-items:center;gap:6px;">
                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-copy-prev-branch-btn" data-branch-id="${escapeHtml(brId)}" title="Use ${prevPreview.sourceMonth ? formatYmLabel(prevPreview.sourceMonth) : 'Previous Month'} salary (Rs. ${prevPreview.defaultRateLkr.toLocaleString()}/day)" style="font-size:12px;padding:0 10px;">
                                Prev Month
                              </button>
                              <button type="button" class="ds-btn ds-btn-primary ds-btn-sm sc-save-branch-btn" data-branch-id="${escapeHtml(brId)}" title="Save ${escapeHtml(rateMonthLabel)} rate">
                                ${Icon('check', { size: 14 })}<span>Save</span>
                              </button>
                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-expand-branch-btn" data-branch-id="${escapeHtml(brId)}" title="${isExpanded ? 'Hide coaches' : 'Show coaches & customize rates'}" aria-expanded="${isExpanded ? 'true' : 'false'}" style="min-width:38px;padding:0 10px;">
                                ${Icon(isExpanded ? 'chevron-up' : 'chevron-down', { size: 16 })}
                              </button>
                            </div>
                          </td>
                        </tr>
                        ${isExpanded ? `
                          <tr>
                            <td colspan="5" style="padding:14px 16px;background:var(--surface-raised,#f2f3f5);border-bottom:1.5px solid var(--border);">
                              <div style="display:flex;flex-direction:column;gap:12px;">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                                  <div>
                                    <strong style="font-size:13.5px;color:var(--text-primary);">Coaches in ${escapeHtml(br.name)} — ${escapeHtml(rateMonthLabel)} Position Salary &amp; Extra Money</strong>
                                    <div class="ds-caption">Leave Custom Rate blank to inherit the ${escapeHtml(rateMonthLabel)} branch default (Rs. ${defRate.toLocaleString()}/day), or enter a separate rate per coach position.</div>
                                  </div>
                                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                                    <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-toggle-all-coaches-btn" data-branch-id="${escapeHtml(brId)}" style="font-size:12px;">
                                      ${showAllCoa ? 'Show Branch Coaches Only' : `Show All Academy Coaches (${coaches.length})`}
                                    </button>
                                    <button type="button" class="ds-btn ds-btn-primary ds-btn-sm sc-save-branch-btn" data-branch-id="${escapeHtml(brId)}">
                                      ${Icon('check', { size: 13 })}<span>Save ${escapeHtml(rateMonthLabel)} Overrides</span>
                                    </button>
                                  </div>
                                </div>

                                ${displayCoaches.length === 0 ? `
                                  <div class="ds-caption" style="padding:12px;text-align:center;">No coaches found for this branch yet.</div>
                                ` : `
                                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:10px;">
                                    ${displayCoaches.map(co => {
                                      const cid = String(co.id);
                                      const hasCustom = customMap[cid] !== undefined && customMap[cid] !== '' && customMap[cid] !== null;
                                      const customVal = hasCustom ? Number(customMap[cid]) : '';
                                      const brDraftMap = draftCoachRatesByBranch.get(draftKey);
                                      const shownOverrideVal = (brDraftMap && brDraftMap.has(cid)) ? brDraftMap.get(cid) : customVal;
                                      const effectiveRate = getCoachDailyRateForBranch(br, co, selectedRateMonth);
                                      const moLed = computeCoachWalletLedger(co, branches, coachLogs, coachPayments, { month: selectedRateMonth, branchId: brId }, ncuFundDonations, payrollOpts);
                                      const brPresentDays = (moLed.items || [])
                                        .filter(x => x.type === 'earning' && x.category !== 'Extra Money (+)')
                                        .reduce((s, x) => s + (Number(x.dayWeight) || 1), 0);
                                      return `
                                        <div style="padding:12px 14px;border-radius:14px;background:var(--surface,#e6e7ea);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
                                          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                                            <div style="min-width:0;">
                                              <div style="font-weight:700;font-size:13.5px;color:var(--text-primary);">${escapeHtml(co.name)}</div>
                                              <div class="ds-caption">${escapeHtml(co.post || 'Coach')} · Effective: <b class="ds-num">Rs. ${effectiveRate.toLocaleString()}/day</b></div>
                                              <div class="ds-caption ds-num">${brPresentDays} present days (${selectedMonth === 'ALL' ? 'All time' : escapeHtml(formatYmLabel(selectedMonth))}) · ${escapeHtml(formatCurrency(moLed.earnedFilteredLkr, currency))}</div>
                                            </div>
                                            <div style="display:flex;gap:5px;flex-shrink:0;">
                                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-audit-coach-btn" data-coach-id="${escapeHtml(cid)}" title="Calculate salary & check duplicate dates" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;">${Icon('calendar-check', { size: 12 })}<span>Audit</span></button>
                                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-plus-extra-btn" data-coach-id="${escapeHtml(cid)}" data-branch-id="${escapeHtml(brId)}" title="Add Extra Money (+) for ${escapeHtml(co.name)}" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;">
                                                ${Icon('plus', { size: 12 })}<span>Extra</span>
                                              </button>
                                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-deduct-btn" data-coach-id="${escapeHtml(cid)}" data-branch-id="${escapeHtml(brId)}" title="Deduct Salary / Take Back Extra (−) for ${escapeHtml(co.name)}" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;color:var(--danger,#c02b22);">
                                                ${Icon('minus', { size: 12 })}<span>Deduct</span>
                                              </button>
                                            </div>
                                          </div>
                                          <div style="display:flex;align-items:center;gap:6px;">
                                            <input type="number" min="0" step="100" class="ds-input ds-num sc-coach-override-inp" data-branch-id="${escapeHtml(brId)}" data-coach-id="${escapeHtml(cid)}" value="${escapeHtml(String(shownOverrideVal))}" placeholder="Default (Rs. ${defRate.toLocaleString()})" style="height:36px;font-size:12.5px;" />
                                            <button type="button" class="ds-btn ds-btn-primary ds-btn-sm sc-save-branch-btn" data-branch-id="${escapeHtml(brId)}" title="Save coach salary rate" style="height:36px;padding:0 11px;font-size:12px;">Save</button>
                                            ${hasCustom ? `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-clear-override-btn" data-branch-id="${escapeHtml(brId)}" data-coach-id="${escapeHtml(cid)}" title="Reset to branch default" style="height:36px;padding:0 10px;font-size:11.5px;">Reset</button>` : ''}
                                          </div>
                                        </div>
                                      `;
                                    }).join('')}
                                  </div>
                                `}
                              </div>
                            </td>
                          </tr>
                        ` : ''}
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </section>
        ` : ''}

        ${(activeCalcTab === 'branches' || activeCalcTab === 'earnings') ? renderCoachEarningsTableHtml() : ''}

        ${activeCalcTab === 'calculation' ? `
          <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">Coach Monthly Salary Calculation</h2>
                <p class="ds-caption" style="margin:2px 0 0;">Live calculation across all branches: (Attended Days × Branch/Coach Rate) + Extra Money (+) − Paid Out.</p>
              </div>
            </div>
            <div class="ds-table-wrap" style="overflow-x:auto;">
              <table class="ds-table" style="width:100%;font-size:13px;">
                <thead>
                  <tr>
                    <th>Coach &amp; Position</th>
                    <th>Days Present</th>
                    <th>Attendance Salary</th>
                    <th>Extra / Deduct</th>
                    <th>Net Earned</th>
                    <th>Paid Out</th>
                    <th>Net Balance Due</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${coachSummaries.map(row => `
                    <tr>
                      <td>
                        <div style="font-weight:700;color:var(--text-primary);">${escapeHtml(row.coach.name)}</div>
                        <div class="ds-caption">${escapeHtml(row.coach.post || 'Coach')} · ${escapeHtml(row.coach.branchName || 'Academy')}</div>
                      </td>
                      <td class="ds-num"><strong>${row.attDays} days</strong></td>
                      <td class="ds-num">${escapeHtml(formatCurrency(row.attEarn, currency))}</td>
                      <td class="ds-num" style="font-weight:700;">
                        ${row.extraEarn > 0 ? `<div style="color:var(--warning,#8a5a00);">+ ${escapeHtml(formatCurrency(row.extraEarn, currency))}</div>` : ''}
                        ${row.deductAmt > 0 ? `<div style="color:var(--danger,#c02b22);">− ${escapeHtml(formatCurrency(row.deductAmt, currency))}</div>` : ''}
                        ${row.extraEarn <= 0 && row.deductAmt <= 0 ? '—' : ''}
                      </td>
                      <td class="ds-num"><strong>${escapeHtml(formatCurrency(row.grossEarn, currency))}</strong></td>
                      <td class="ds-num" style="color:var(--success,#137a48);">${escapeHtml(formatCurrency(row.paid, currency))}</td>
                      <td class="ds-num" style="font-weight:700;color:${row.balance > 0 ? 'var(--danger,#c02b22)' : 'var(--success,#137a48)'};">${escapeHtml(formatCurrency(row.balance, currency))}</td>
                      <td style="text-align:right;white-space:nowrap;">
                        <div style="display:inline-flex;gap:5px;">
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-audit-coach-btn" data-coach-id="${escapeHtml(c.id)}" title="Calculate salary & check duplicate dates" style="min-height:30px;height:30px;padding:0 9px;font-size:11.5px;${row.dupInfo?.dupExtraCount > 0 ? 'border-color:#ef4444;color:#ef4444;font-weight:800;' : ''}">${Icon('calendar-check', { size: 12 })}<span>Audit</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-plus-extra-btn" data-coach-id="${escapeHtml(row.coach.id)}" data-branch-id="${escapeHtml(row.coach.branchId || '')}" title="Add Extra Money (+)">
                            ${Icon('plus', { size: 12 })}<span>Extra</span>
                          </button>
                          <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-coach-deduct-btn" data-coach-id="${escapeHtml(row.coach.id)}" data-branch-id="${escapeHtml(row.coach.branchId || '')}" title="Deduct Salary / Take Back Extra (−)" style="color:var(--danger,#c02b22);">
                            ${Icon('minus', { size: 12 })}<span>Deduct</span>
                          </button>
                          <button type="button" class="ds-btn ${row.balance > 0 ? 'ds-btn-primary' : 'ds-btn-secondary'} ds-btn-sm sc-coach-pay-btn" data-coach-id="${escapeHtml(row.coach.id)}" data-branch-id="${escapeHtml(row.coach.branchId || '')}" data-due="${row.balance}" style="${row.balance <= 0 && row.paid > 0 ? 'color:var(--success,#137a48);font-weight:700;' : ''}">
                            ${Icon(row.balance <= 0 && row.paid > 0 ? 'check' : 'wallet', { size: 12 })}<span>${row.balance > 0 ? 'Mark Paid' : (row.paid > 0 ? 'Paid' : 'Payout')}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        ` : ''}

        ${activeCalcTab === 'ledger' ? `
          <section class="ds-card" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div>
              <h2 style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary);">Extra Money, Deductions &amp; Admin Payouts</h2>
              <p class="ds-caption" style="margin:2px 0 0;">Complete audit log of Extra Money (+) bonuses, Salary Deductions / Extra Reversals (−), and Coach Salary Payouts.</p>
            </div>

            ${coachPayments.length === 0 ? `
              <div class="ds-caption" style="padding:20px;text-align:center;border:1px dashed var(--border);border-radius:14px;">No extra money, deduction, or payout records recorded yet.</div>
            ` : `
              <div class="ds-table-wrap" style="overflow-x:auto;">
                <table class="ds-table" style="width:100%;font-size:13px;">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Coach</th>
                      <th>Branch</th>
                      <th>Reason / Note</th>
                      <th style="text-align:right;">Amount</th>
                      <th style="text-align:right;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${[...extraEntries, ...deductEntries, ...payoutEntries].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(p => {
                      const isExtra = isExtraPay(p);
                      const isDeduct = isDeductPay(p);
                      return `
                        <tr>
                          <td class="ds-num">${escapeHtml(formatSimpleDate(String(p.date || '').slice(0, 10)))}</td>
                          <td><span class="ds-badge ${isExtra ? 'warning' : (isDeduct ? 'danger' : 'success')}">${isExtra ? 'Extra Money (+)' : (isDeduct ? escapeHtml(p.category || 'Deduction (−)') : 'Salary Payout')}</span></td>
                          <td style="font-weight:700;">${escapeHtml(p.coachName || 'Coach')}</td>
                          <td>${escapeHtml(p.branchName || 'Common')}</td>
                          <td>${escapeHtml(p.reason || p.note || '—')}</td>
                          <td class="ds-num" style="text-align:right;font-weight:700;color:${isExtra ? 'var(--warning,#8a5a00)' : (isDeduct ? 'var(--danger,#c02b22)' : 'var(--success,#137a48)')};">${isExtra ? '+ ' : (isDeduct ? '− ' : '')}${escapeHtml(formatCurrency(p.amount, currency))}</td>
                          <td style="text-align:right;white-space:nowrap;">
                            <div style="display:inline-flex;gap:6px;align-items:center;">
                              ${p.proofImage ? `<button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-view-proof-btn" data-proof="${escapeHtml(p.proofImage)}" data-title="${escapeHtml(p.coachName || 'Salary Payout')} · ${escapeHtml(formatCurrency(p.amount, currency))}">${Icon('image', { size: 12 })}<span>Proof</span></button>` : ''}
                              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm sc-del-pay-btn" data-pay-id="${escapeHtml(p.id)}" style="color:var(--danger,#c02b22);">Delete</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </section>
        ` : ''}
      `}
    </div>
  `;

  if (!isAdmin) return;

  // Toggle top Extra Money / Salary Deduction dropdown menu
  const openExtraFor = (coachId = '', branchId = '', mode = 'extra') => {
    if (coachId) extraDraftCoachId = String(coachId);
    if (branchId !== undefined) extraDraftBranchId = String(branchId || '');
    extraAdjustmentMode = mode || 'extra';
    showExtraDropdown = true;
    renderSalaryCalculatorView(container, store);
    container.querySelector('#sc-extra-reason')?.focus();
  };

  container.querySelector('#sc-toggle-extra-btn')?.addEventListener('click', () => {
    if (showExtraDropdown && extraAdjustmentMode === 'extra') {
      showExtraDropdown = false;
    } else {
      extraAdjustmentMode = 'extra';
      showExtraDropdown = true;
    }
    renderSalaryCalculatorView(container, store);
  });
  container.querySelector('#sc-toggle-deduct-btn')?.addEventListener('click', () => {
    if (showExtraDropdown && (extraAdjustmentMode === 'deduct_salary' || extraAdjustmentMode === 'take_extra')) {
      showExtraDropdown = false;
    } else {
      extraAdjustmentMode = 'deduct_salary';
      showExtraDropdown = true;
    }
    renderSalaryCalculatorView(container, store);
  });
  container.querySelectorAll('.sc-adj-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      extraAdjustmentMode = btn.dataset.adjMode || 'extra';
      renderSalaryCalculatorView(container, store);
    });
  });
  container.querySelector('#sc-extra-close-btn')?.addEventListener('click', () => {
    showExtraDropdown = false;
    renderSalaryCalculatorView(container, store);
  });
  container.querySelectorAll('.sc-quick-amt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      extraDraftAmount = btn.dataset.amt || '1000';
      const inp = container.querySelector('#sc-extra-amount');
      if (inp) inp.value = extraDraftAmount;
    });
  });
  container.querySelector('#sc-extra-dept')?.addEventListener('change', (e) => {
    extraDraftDepartment = e.target.value || '';
    const cw = container.querySelector('#sc-extra-custom-dept-wrap');
    if (cw) cw.style.display = extraDraftDepartment === '__CUSTOM__' ? 'block' : 'none';
    if (extraDraftDepartment && !container.querySelector('#sc-extra-branch')?.value) {
      const hoBr = branches.find(b => String(b.id) === 'br-ncu-head-office' || String(b.name || '').toUpperCase().includes('HEAD OFFICE'));
      if (hoBr && container.querySelector('#sc-extra-branch')) {
        container.querySelector('#sc-extra-branch').value = hoBr.id;
        extraDraftBranchId = String(hoBr.id);
      }
    }
  });
  container.querySelector('#sc-extra-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const coachId = container.querySelector('#sc-extra-coach')?.value || '';
    const amount = Number(container.querySelector('#sc-extra-amount')?.value) || 0;
    const branchId = container.querySelector('#sc-extra-branch')?.value || '';
    const deptSel = container.querySelector('#sc-extra-dept')?.value || '';
    const customDept = container.querySelector('#sc-extra-custom-dept')?.value?.trim() || '';
    const department = deptSel === '__CUSTOM__' ? customDept : deptSel;
    const date = container.querySelector('#sc-extra-date')?.value || new Date().toISOString().slice(0, 10);
    const reason = container.querySelector('#sc-extra-reason')?.value?.trim() || '';
    if (!coachId || amount <= 0) return showToast('Select a coach and enter a valid amount (> 0).', 'error');
    if (!reason) return showToast('Please enter a reason for the extra money.', 'error');
    const submitBtn = container.querySelector('#sc-extra-form button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving to Cloud...';
    }
    const deductMode = extraAdjustmentMode === 'deduct_salary' || extraAdjustmentMode === 'take_extra';
    const created = deductMode
      ? store.deductCoachSalary?.({ coachId, amount, reason, date, branchId, department, deductFrom: extraAdjustmentMode === 'take_extra' ? 'extra' : 'salary' })
      : store.addCoachExtraMoney?.({ coachId, amount, reason, date, branchId, department });
    if (!created) {
      if (submitBtn) submitBtn.disabled = false;
      return showToast(`Unable to ${deductMode ? 'deduct salary' : 'add extra money'} — Super Admin access required.`, 'error');
    }
    const syncRes = await (created._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
    extraDraftReason = '';
    extraDraftAmount = '1000';
    extraDraftDepartment = '';
    extraDraftCustomDept = '';
    showExtraDropdown = false;
    if (syncRes && syncRes.ok === false) {
      showToast(`Saved locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
    } else {
      showToast(
        deductMode
          ? `Deducted −Rs. ${amount.toLocaleString()} from ${created.coachName} & synced to Cloud D1!`
          : `Added +Rs. ${amount.toLocaleString()} extra money for ${created.coachName} & synced to Cloud D1!`,
        deductMode ? 'info' : 'success'
      );
    }
    renderSalaryCalculatorView(container, store);
  });

  // Tabs & Period Filter
  container.querySelectorAll('[data-sc-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCalcTab = btn.dataset.scTab || 'branches';
      renderSalaryCalculatorView(container, store);
    });
  });
  container.querySelector('#sc-month-select')?.addEventListener('change', (e) => {
    selectedMonth = e.target.value || curMonth;
    if (/^\d{4}-\d{2}$/.test(selectedMonth)) selectedRateMonth = selectedMonth;
    renderSalaryCalculatorView(container, store);
  });
  container.querySelector('#sc-rate-month-inp')?.addEventListener('change', (e) => {
    const val = String(e.target.value || '').trim();
    if (/^\d{4}-\d{2}$/.test(val)) {
      selectedRateMonth = val;
      if (selectedMonth !== 'ALL') selectedMonth = val;
      renderSalaryCalculatorView(container, store);
    }
  });
  container.querySelector('#sc-copy-prev-all-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (!store.copyPreviousMonthBranchRates) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Copying...'; }
    const res = store.copyPreviousMonthBranchRates(selectedRateMonth, null, applyRateToExisting);
    if (!res) {
      if (btn) btn.disabled = false;
      return showToast('Super Admin access required to copy salary rates.', 'error');
    }
    res.updatedBranches.forEach(b => {
      const k = `${b.id}__${selectedRateMonth}`;
      draftDefRatesByBranch.delete(k);
      draftCoachRatesByBranch.delete(k);
    });
    const syncRes = await (res.cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
    if (syncRes && syncRes.ok === false) {
      showToast(`Copied locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
    } else {
      showToast(`Copied ${prevRateMonthLabel} salary rates into ${rateMonthLabel} for all branches & synced to Cloud D1!`, 'success');
    }
    renderSalaryCalculatorView(container, store);
  });
  container.querySelectorAll('.sc-copy-prev-branch-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const brId = String(btn.dataset.branchId || '');
      const brObj = branches.find(b => String(b.id) === brId);
      if (!brObj || !store.copyPreviousMonthBranchRates) return;
      btn.disabled = true;
      btn.textContent = 'Copying...';
      const res = store.copyPreviousMonthBranchRates(selectedRateMonth, [brId], applyRateToExisting);
      if (!res) {
        btn.disabled = false;
        btn.textContent = 'Prev Month';
        return showToast('Super Admin access required.', 'error');
      }
      const draftKey = `${brId}__${selectedRateMonth}`;
      draftDefRatesByBranch.delete(draftKey);
      draftCoachRatesByBranch.delete(draftKey);
      const syncRes = await (res.cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
      if (syncRes && syncRes.ok === false) {
        showToast(`Copied locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
      } else {
        showToast(`Applied previous month salary to ${brObj.name} for ${rateMonthLabel} & synced to Cloud D1!`, 'success');
      }
      renderSalaryCalculatorView(container, store);
    });
  });
  container.querySelector('#sc-earn-month-filter')?.addEventListener('change', (e) => {
    selectedMonth = e.target.value || curMonth;
    renderSalaryCalculatorView(container, store);
  });
  container.querySelector('#sc-earn-cat-filter')?.addEventListener('change', (e) => {
    earningsCategoryFilter = e.target.value || 'ALL';
    renderSalaryCalculatorView(container, store);
  });
  container.querySelector('#sc-earn-sort-filter')?.addEventListener('change', (e) => {
    earningsSortOrder = e.target.value || 'high_to_low';
    renderSalaryCalculatorView(container, store);
  });
  const openCoachSalaryAuditModal = (coachId) => {
    const row = coachSummaries.find(r => String(r.coach.id) === String(coachId));
    if (!row) return;
    const c = row.coach;
    document.getElementById('sc-audit-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'sc-audit-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.72);backdrop-filter:blur(7px);display:flex;align-items:center;justify-content:center;padding:14px;';

    const renderAuditContent = () => {
      const curLogs = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs : [];
      const curBr = Array.isArray(store.branches) ? store.branches : [];
      const curSched = Array.isArray(store.classSchedules) ? store.classSchedules : [];
      const curTombs = store.settings?.deletedIds && typeof store.settings.deletedIds === 'object' ? store.settings.deletedIds : null;
      const analysis = analyzeCoachLogs(c, curLogs, curBr, curSched, curTombs);

      modal.innerHTML = `
        <div class="ds-card" role="dialog" aria-modal="true" style="max-width:1080px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;padding:0;border-radius:18px;border:1px solid var(--ds-border);">
          <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--text-primary);">Salary Calculator, Class Links &amp; Duplicate Audit — ${escapeHtml(c.name)}</h3>
              <div class="ds-caption">Period: <strong>${selectedMonth === 'ALL' ? 'All Months' : escapeHtml(formatYmLabel(selectedMonth))}</strong> · Every attended date, class, time, topic, rate math, deleted-class check &amp; duplicate detector.</div>
            </div>
            <button type="button" id="sc-audit-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
          </div>
          <div style="padding:14px 20px;overflow-y:auto;flex:1;">
            ${renderCoachBreakdownTableHtml(row, analysis, { compact: false, showDeleteBtn: true })}
          </div>
          <div style="padding:10px 20px;border-top:1px solid var(--ds-border);background:var(--ds-surface-2);display:flex;justify-content:flex-end;">
            <button type="button" id="sc-audit-done" class="ds-btn ds-btn-primary ds-btn-sm">Done</button>
          </div>
        </div>
      `;

      const close = () => modal.remove();
      modal.onclick = (ev) => { if (ev.target === modal) close(); };
      modal.querySelector('#sc-audit-close')?.addEventListener('click', close);
      modal.querySelector('#sc-audit-done')?.addEventListener('click', close);
      modal.querySelectorAll('.sc-audit-del-log').forEach(delBtn => {
        delBtn.addEventListener('click', () => {
          const logId = delBtn.dataset.logId || '';
          if (!logId || !confirm('Delete this attendance entry from the coach payroll calculation?')) return;
          if (store.deleteCoachAttendance?.(logId)) {
            showToast('Deleted attendance entry & recalculated salary!', 'success');
            renderAuditContent();
            renderSalaryCalculatorView(container, store);
          } else {
            showToast('Could not delete this attendance entry.', 'error');
          }
        });
      });
    };

    document.body.appendChild(modal);
    renderAuditContent();
  };

  container.querySelectorAll('.sc-expand-coach-lb-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = String(btn.dataset.coachId || '');
      if (!cid) return;
      if (expandedCoachLeaderboardIds.has(cid)) expandedCoachLeaderboardIds.delete(cid);
      else expandedCoachLeaderboardIds.add(cid);
      renderSalaryCalculatorView(container, store);
    });
  });

  container.querySelectorAll('.sc-coach-lb-expand-row .sc-audit-del-log').forEach(delBtn => {
    delBtn.addEventListener('click', () => {
      const logId = delBtn.dataset.logId || '';
      if (!logId || !confirm('Delete this attendance entry from the coach payroll calculation?')) return;
      if (store.deleteCoachAttendance?.(logId)) {
        showToast('Deleted attendance entry & recalculated salary!', 'success');
        renderSalaryCalculatorView(container, store);
      } else {
        showToast('Could not delete this attendance entry.', 'error');
      }
    });
  });

  container.querySelectorAll('.sc-purge-orphan-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Permanently remove all coach & student attendance logs linked to already-deleted classes?')) return;
      const res = store.purgeOrphanedDeletedClassRecords?.(true);
      showToast(`Cleaned ${res?.removedCoachLogs || 0} coach log(s) & ${res?.removedSessions || 0} student session(s) from deleted classes.`, 'success');
      renderSalaryCalculatorView(container, store);
    });
  });

  container.querySelectorAll('.sc-audit-coach-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openCoachSalaryAuditModal(btn.dataset.coachId || '');
    });
  });

  container.querySelectorAll('.sc-open-coach-prof-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.coachId || '';
      if (cid && typeof window.switchTab === 'function') {
        window.switchTab('branches_coaches', { subTab: 'coaches', coachId: cid });
      }
    });
  });
  container.querySelector('#sc-apply-existing')?.addEventListener('change', (e) => {
    applyRateToExisting = Boolean(e.target.checked);
  });

  // Expand / collapse branch coaches via down-arrow button
  container.querySelectorAll('.sc-expand-branch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const brId = String(btn.dataset.branchId || '');
      if (expandedBranchIds.has(brId)) expandedBranchIds.delete(brId);
      else expandedBranchIds.add(brId);
      renderSalaryCalculatorView(container, store);
    });
  });
  container.querySelectorAll('.sc-toggle-all-coaches-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const brId = String(btn.dataset.branchId || '');
      if (showAllCoachesInExpanded.has(brId)) showAllCoachesInExpanded.delete(brId);
      else showAllCoachesInExpanded.add(brId);
      renderSalaryCalculatorView(container, store);
    });
  });

  // Reset single coach custom override back to branch default
  container.querySelectorAll('.sc-clear-override-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const brId = String(btn.dataset.branchId || '');
      const cid = String(btn.dataset.coachId || '');
      const draftKey = `${brId}__${selectedRateMonth}`;
      const inp = container.querySelector(`.sc-coach-override-inp[data-branch-id="${brId}"][data-coach-id="${cid}"]`);
      if (inp) inp.value = '';
      const defInp = container.querySelector(`.sc-br-def-inp[data-branch-id="${brId}"]`);
      const brObj = branches.find(b => String(b.id) === brId);
      const monthCfg = getBranchMonthRateConfig(brObj, selectedRateMonth);
      const nextRates = { ...(monthCfg.coachRates || {}) };
      delete nextRates[cid];
      container.querySelectorAll(`.sc-coach-override-inp[data-branch-id="${brId}"]`).forEach(el => {
        const v = String(el.value || '').trim();
        if (v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0) nextRates[String(el.dataset.coachId)] = Number(v);
        else delete nextRates[String(el.dataset.coachId)];
      });
      btn.disabled = true;
      try {
        const updated = store.setBranchCoachDailyRates?.(brId, {
          defaultRateLkr: Number(defInp?.value ?? monthCfg.defaultRateLkr) || 0,
          coachRates: nextRates,
          monthKey: selectedRateMonth,
          applyToExisting: applyRateToExisting
        });
        draftCoachRatesByBranch.delete(draftKey);
        const syncRes = await (updated?._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
        if (syncRes && syncRes.ok === false) {
          showToast(`Reset locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
        } else {
          showToast(`Coach rate reset to ${rateMonthLabel} branch default & synced to Cloud D1.`, 'info');
        }
        renderSalaryCalculatorView(container, store);
      } catch (err) {
        btn.disabled = false;
        showToast(err?.message || 'Unable to reset coach rate.', 'error');
      }
    });
  });

  // Preserve live input drafts across re-renders + support pressing Enter to save immediately
  container.querySelectorAll('.sc-br-def-inp').forEach(inp => {
    inp.addEventListener('input', () => {
      const brId = String(inp.dataset.branchId || '');
      if (brId) draftDefRatesByBranch.set(`${brId}__${selectedRateMonth}`, inp.value);
    });
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        const brId = String(inp.dataset.branchId || '');
        container.querySelector(`.sc-save-branch-btn[data-branch-id="${brId}"]`)?.click();
      }
    });
  });
  container.querySelectorAll('.sc-coach-override-inp').forEach(inp => {
    inp.addEventListener('input', () => {
      const brId = String(inp.dataset.branchId || '');
      const cid = String(inp.dataset.coachId || '');
      if (!brId || !cid) return;
      const draftKey = `${brId}__${selectedRateMonth}`;
      if (!draftCoachRatesByBranch.has(draftKey)) draftCoachRatesByBranch.set(draftKey, new Map());
      draftCoachRatesByBranch.get(draftKey).set(cid, inp.value);
    });
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        const brId = String(inp.dataset.branchId || '');
        container.querySelector(`.sc-save-branch-btn[data-branch-id="${brId}"]`)?.click();
      }
    });
  });

  // Save branch default rate + any custom coach overrides
  container.querySelectorAll('.sc-save-branch-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const brId = String(btn.dataset.branchId || '');
      const brObj = branches.find(b => String(b.id) === brId);
      if (!brObj) return;
      const draftKey = `${brId}__${selectedRateMonth}`;
      const monthCfg = getBranchMonthRateConfig(brObj, selectedRateMonth);
      const defInp = container.querySelector(`.sc-br-def-inp[data-branch-id="${brId}"]`);
      const rawDef = defInp ? String(defInp.value || '').trim() : (draftDefRatesByBranch.has(draftKey) ? String(draftDefRatesByBranch.get(draftKey) || '').trim() : '');
      const defaultRateLkr = rawDef !== '' ? Math.max(0, Number(rawDef) || 0) : (Number(monthCfg.defaultRateLkr) || 0);
      const coachRates = { ...(monthCfg.coachRates || {}) };
      const brDraftMap = draftCoachRatesByBranch.get(draftKey);
      if (brDraftMap) {
        brDraftMap.forEach((val, cid) => {
          const clean = String(val ?? '').trim();
          if (clean === '') delete coachRates[cid];
          else if (Number.isFinite(Number(clean)) && Number(clean) >= 0) coachRates[cid] = Number(clean);
        });
      }
      container.querySelectorAll(`.sc-coach-override-inp[data-branch-id="${brId}"]`).forEach(el => {
        const cid = String(el.dataset.coachId || '');
        const raw = String(el.value || '').trim();
        if (raw === '') {
          delete coachRates[cid];
        } else {
          const num = Number(raw);
          if (Number.isFinite(num) && num >= 0) coachRates[cid] = num;
        }
      });
      const origHtml = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = 'Saving...';
      try {
        const updated = store.setBranchCoachDailyRates?.(brId, {
          defaultRateLkr,
          coachRates,
          monthKey: selectedRateMonth,
          applyToExisting: applyRateToExisting
        });
        if (updated) {
          const syncRes = await (updated._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
          draftDefRatesByBranch.delete(draftKey);
          draftCoachRatesByBranch.delete(draftKey);
          if (syncRes && syncRes.ok === false) {
            showToast(`Saved locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
          } else {
            showToast(`Saved ${rateMonthLabel} salary rates for ${updated.name} (Default Rs. ${defaultRateLkr.toLocaleString()}/day) & synced to Cloud D1!`, 'success');
          }
          renderSalaryCalculatorView(container, store);
        } else {
          btn.disabled = false;
          btn.innerHTML = origHtml;
          showToast('Unable to save branch salary rates — Super Admin access required.', 'error');
        }
      } catch (err) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
        showToast(err?.message || 'Could not save branch salary rates.', 'error');
      }
    });
  });

  // Quick "+ Extra" & "− Deduct" buttons from coach rows
  container.querySelectorAll('.sc-coach-plus-extra-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openExtraFor(btn.dataset.coachId || '', btn.dataset.branchId || '', 'extra');
      container.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
  });
  container.querySelectorAll('.sc-coach-deduct-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openExtraFor(btn.dataset.coachId || '', btn.dataset.branchId || '', 'deduct_salary');
      container.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
  });

  // Payout modal supporting Branch / NCU Head Office + Department (IT, Social Work, etc.)
  container.querySelectorAll('.sc-coach-pay-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.coachId || '';
      const bid = btn.dataset.branchId || '';
      const co = coaches.find(c => String(c.id) === String(cid));
      if (!co) return;
      const due = Math.max(0, Number(btn.dataset.due) || 0);
      const mKey = selectedMonth !== 'ALL' ? selectedMonth : curMonth;
      document.getElementById('sc-payout-modal')?.remove();
      const modal = document.createElement('div');
      modal.id = 'sc-payout-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
      const defaultBrId = bid || co.branchId || (branches[0]?.id || '');
      modal.innerHTML = `
        <div class="ds-card" style="max-width:460px;width:100%;padding:18px 20px;border-radius:20px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border);">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:700;">${due > 0 ? 'Mark Salary as Paid' : 'Record Salary Payout'}</h3>
              <div class="ds-caption">${escapeHtml(co.name)} · ${escapeHtml(formatYmLabel(mKey))}</div>
            </div>
            <button type="button" id="sc-pay-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Amount (Rs.) *</label>
              <input id="sc-pay-amt" type="number" min="1" step="50" class="ds-input ds-num" value="${due > 0 ? due : (Number(co.baseSalary) || 5000)}" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Method</label>
              <select id="sc-pay-method" class="ds-select">
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Online">Online</option>
              </select>
            </div>
          </div>
          ${co.bankAccountNumber ? `
            <div style="padding:10px 12px;border-radius:12px;background:var(--surface-raised,#f2f3f5);border:1px solid var(--border);font-size:12.5px;">
              <div class="ds-caption" style="font-weight:700;">Coach Payout Bank Account</div>
              <div style="font-weight:700;color:var(--text-primary);margin-top:2px;">${escapeHtml(co.bankName || 'Bank')}${co.bankBranch ? ` · ${escapeHtml(co.bankBranch)}` : ''}</div>
              <div class="ds-num" style="font-weight:700;color:var(--info,#2456c9);margin-top:1px;">Acct: ${escapeHtml(co.bankAccountNumber)} · ${escapeHtml(co.accountHolderName || co.name || '')}</div>
            </div>
          ` : ''}
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Branch / Head Office</label>
            <select id="sc-pay-branch" class="ds-select">
              ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(b.id) === String(defaultBrId) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Department (Head Office / Optional)</label>
            <select id="sc-pay-dept" class="ds-select">
              <option value="">General / Branch Payroll</option>
              ${NCU_HEAD_OFFICE_DEPARTMENTS.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Note</label>
            <input id="sc-pay-note" type="text" class="ds-input" placeholder="e.g. Monthly Salary Payout (${escapeHtml(formatYmLabel(mKey))})" />
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Payment Proof / Transfer Slip Image (Optional)</label>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <input id="sc-pay-proof-inp" type="file" accept="image/*" class="ds-input" style="flex:1;min-width:180px;padding:6px 10px;height:auto;" />
              <div id="sc-pay-proof-prev" style="display:none;align-items:center;gap:6px;"></div>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid var(--border);">
            <button type="button" id="sc-pay-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
            <button type="button" id="sc-pay-save" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('check', { size: 13 })}<span>${due > 0 ? 'Confirm & Mark Paid' : 'Save Payout'}</span></button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      let draftProofImage = '';
      modal.querySelector('#sc-pay-proof-inp')?.addEventListener('change', async (ev) => {
        const f = ev.target.files?.[0];
        if (!f) return;
        try {
          draftProofImage = await compressProfilePhotoFile(f, 720, 0.82);
          const prev = modal.querySelector('#sc-pay-proof-prev');
          if (prev) {
            prev.style.display = 'flex';
            prev.innerHTML = `<img src="${escapeHtml(draftProofImage)}" alt="Proof" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:1px solid var(--border);" /><button type="button" id="sc-pay-proof-rm" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:28px;padding:0 8px;">Remove</button>`;
            prev.querySelector('#sc-pay-proof-rm')?.addEventListener('click', () => {
              draftProofImage = '';
              prev.style.display = 'none';
              prev.innerHTML = '';
              const inp = modal.querySelector('#sc-pay-proof-inp');
              if (inp) inp.value = '';
            });
          }
        } catch (err) {
          showToast(err?.message || 'Could not attach proof image.', 'error');
        }
      });
      const closeM = () => modal.remove();
      modal.querySelector('#sc-pay-close').onclick = closeM;
      modal.querySelector('#sc-pay-cancel').onclick = closeM;
      modal.addEventListener('click', (ev) => { if (ev.target === modal) closeM(); });
      modal.querySelector('#sc-pay-dept')?.addEventListener('change', (ev) => {
        if (ev.target.value) {
          const ho = branches.find(b => String(b.id) === 'br-ncu-head-office' || String(b.name || '').toUpperCase().includes('HEAD OFFICE'));
          if (ho && modal.querySelector('#sc-pay-branch')) modal.querySelector('#sc-pay-branch').value = ho.id;
        }
      });
      modal.querySelector('#sc-pay-save').onclick = async () => {
        const amt = Number(modal.querySelector('#sc-pay-amt')?.value) || 0;
        if (!Number.isFinite(amt) || amt <= 0) return showToast('Enter a valid amount > 0.', 'error');
        const selBr = modal.querySelector('#sc-pay-branch')?.value || defaultBrId;
        const selDept = modal.querySelector('#sc-pay-dept')?.value || '';
        const method = modal.querySelector('#sc-pay-method')?.value || 'Bank Transfer';
        const note = modal.querySelector('#sc-pay-note')?.value?.trim() || `Salary Payout (${formatYmLabel(mKey)})`;
        const saveBtn = modal.querySelector('#sc-pay-save');
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving...';
        }
        const created = store.recordCoachPayment?.(cid, selBr, {
          amount: amt,
          month: mKey,
          method,
          department: selDept,
          note,
          proofImage: draftProofImage
        });
        if (!created) {
          if (saveBtn) saveBtn.disabled = false;
          return showToast('Unable to record payout — Super Admin access required.', 'error');
        }
        const syncRes = await (created._cloudSyncPromise || store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
        closeM();
        if (syncRes && syncRes.ok === false) {
          showToast(`Payout saved locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
        } else {
          showToast(`Recorded Rs. ${amt.toLocaleString()} payout for ${co.name} & synced to Cloud D1!`, 'success');
        }
        renderSalaryCalculatorView(container, store);
      };
    });
  });

  // Proof Image viewer + Delete entry in Ledger tab
  container.querySelectorAll('.sc-view-proof-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openPayoutProofLightbox(btn.dataset.proof || '', btn.dataset.title || 'Salary Payout Proof');
    });
  });
  container.querySelectorAll('.sc-del-pay-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const pid = btn.dataset.payId || '';
      if (!pid || !window.confirm('Delete this salary / extra money entry?')) return;
      btn.disabled = true;
      btn.textContent = 'Deleting...';
      if (store.deleteCoachPayment?.(pid)) {
        const syncRes = await (store._lastCriticalSyncPromise || Promise.resolve({ ok: true }));
        if (syncRes && syncRes.ok === false) {
          showToast(`Deleted locally ONLY — Cloud D1 sync failed: ${syncRes.error || 'Unknown error'}`, 'error');
        } else {
          showToast('Entry deleted & synced to Cloud D1.', 'info');
        }
        renderSalaryCalculatorView(container, store);
      } else {
        btn.disabled = false;
        btn.textContent = 'Delete';
      }
    });
  });
}
