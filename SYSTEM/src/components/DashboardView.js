import { formatCurrency } from '../utils/helpers.js';
import { PRO_CHESS_108_FEATURES, calculateFideEloChange } from '../utils/chessAcademyEngine.js';
import { Icon } from '../utils/uiSystem.js';
import { mountClassScheduleCalendar } from './ClassScheduleCalendar.js';

let _campus3DTeardown = null;
let _warehouse3DTeardown = null;
let _videoOnlineHandler = null;
let _campus3dMod = null;
let _campus3dPromise = null;

export function preloadCampus3D() {
  if (_campus3dMod) return Promise.resolve(_campus3dMod);
  if (!_campus3dPromise) {
    _campus3dPromise = import('../campus3d/index.js')
      .then((m) => {
        _campus3dMod = m;
        return m;
      })
      .catch((err) => {
        console.warn('[Dashboard] Campus 3D preload notice:', err);
        return null;
      });
  }
  return _campus3dPromise;
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCompactMoneyParts(num) {
  const n = Number(num) || 0;
  if (n >= 1000000) return { val: (n / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M', unit: 'LKR' };
  if (n >= 1000) return { val: (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K', unit: 'LKR' };
  return { val: Math.round(n).toLocaleString(), unit: 'LKR' };
}

function formatCompactMoney(num) {
  const p = formatCompactMoneyParts(num);
  return `${p.unit} ${p.val}`;
}

export function renderDashboard(container, store, onNavigate) {
  const settings = store.settings || {};
  const academyName = settings.companyName || 'Nintavur Chess Union';

  const currentUser = store.currentUser || {
    name: 'Nintavur Chess Admin',
    email: 'admin@nintavurchess.lk',
    role: 'admin'
  };
  const isViewer = currentUser.role === 'viewer';

  const now = new Date();
  const shortDateLabel = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // --- Live Store Collections (100% real data, zero invented figures) ---
  const students = Array.isArray(store.customers) ? store.customers : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];
  const tournaments = Array.isArray(store.tournaments) ? store.tournaments : [];
  const products = Array.isArray(store.products) ? store.products : [];
  const orders = Array.isArray(store.orders) ? store.orders : [];
  const quotations = Array.isArray(store.quotations) ? store.quotations : [];

  const isStudentPaid = (s) => {
    const fs = String(s.feeStatus || '').toLowerCase();
    if (fs === 'paid' || fs === 'free' || fs === 'frozen') return true;
    const mf = s.monthlyFees && s.monthlyFees[currentMonthKey];
    return Boolean(mf && (mf.status === 'paid' || mf.status === 'free' || mf.status === 'frozen'));
  };

  const activeStudents = students.filter(s => s && s.status !== 'left' && s.status !== 'inactive');
  const paidStudents = activeStudents.filter(isStudentPaid);
  const dueStudents = activeStudents.filter(s => !isStudentPaid(s));

  const paidStuPct = activeStudents.length > 0 ? Math.round((paidStudents.length / activeStudents.length) * 100) : 0;

  // Inventory metrics
  const totalStockValuation = products.reduce(
    (sum, p) => sum + ((Number(p.costPrice) || Number(p.sellingPrice) * 0.7 || 0) * Math.max(0, Number(p.stock) || 0)),
    0
  );
  const lowStockItems = products.filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5));

  // Orders & Financials
  const sortedOrders = [...orders].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  const recentOrders = sortedOrders.slice(0, 6);
  const todayOrders = orders.filter(o => String(o.date || '').startsWith(todayKey));

  let totalBilled = 0;
  let totalCollected = 0;
  let paidOrdersCount = 0;
  let pendingOrdersCount = 0;

  orders.forEach(o => {
    const gt = Number(o.grandTotal) || 0;
    const paid = o.paymentStatus === 'Paid'
      ? gt
      : Math.min(gt, Number(o.amountPaid ?? o.paidAmount ?? 0) || 0);
    totalBilled += gt;
    totalCollected += paid;
    if (o.paymentStatus === 'Paid') paidOrdersCount++;
    else pendingOrdersCount++;
  });

  const totalOutstandingDues = Math.max(0, totalBilled - totalCollected);
  const settlementPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : (activeStudents.length > 0 ? paidStuPct : 0);

  // Real Academy P&L: Total Earned, Operating Expenses + Coach Salaries/Payouts, & Net Profit
  const canSeeAcademyPnl = Boolean(!isViewer && !store.isBranchAdmin?.());
  const expensesList = Array.isArray(store.expenses) ? store.expenses.filter(Boolean) : [];
  const coachPaymentsList = Array.isArray(store.coachPayments) ? store.coachPayments.filter(Boolean) : [];
  const coachLogsList = Array.isArray(store.coachAttendanceLogs) ? store.coachAttendanceLogs.filter(Boolean) : [];

  const orderFeeKeys = new Set();
  let earnedFromOrders = 0;
  orders.forEach(o => {
    if (!o || o.paymentStatus === 'Refunded') return;
    const paid = o.paidAmount !== undefined && o.paidAmount !== null
      ? Number(o.paidAmount)
      : (o.paymentStatus === 'Paid' ? Number(o.grandTotal ?? o.total ?? o.amount ?? 0) : Number(o.amountPaid ?? 0));
    if (Number.isFinite(paid) && paid > 0) earnedFromOrders += paid;
    const ym = String(o.date || o.createdAt || '').slice(0, 7);
    if (o.customerId && ym) orderFeeKeys.add(`${String(o.customerId)}__${ym}`);
    if (o.studentId && ym) orderFeeKeys.add(`${String(o.studentId)}__${ym}`);
  });
  let earnedFromDirectFees = 0;
  students.forEach(s => {
    if (!s || !Array.isArray(s.feePayments)) return;
    s.feePayments.forEach(fp => {
      if (!fp || String(fp.status || '').toLowerCase() !== 'paid') return;
      if (String(fp.id || '').startsWith('mfee-seed-')) return;
      const ym = String(fp.month || String(fp.date || '').slice(0, 7));
      if (fp.orderId && orders.some(o => String(o.id) === String(fp.orderId))) return;
      if (orderFeeKeys.has(`${String(s.id)}__${ym}`)) return;
      const amt = Number(fp.amount) || 0;
      if (amt > 0) earnedFromDirectFees += amt;
    });
  });
  // Also include paid Day Payment collections from daily-mode branches (attendanceSessions.dailyPaymentStatus)
  const attSessionsList = Array.isArray(store.attendanceSessions) ? store.attendanceSessions.filter(Boolean) : [];
  const dailyBranchIds = new Set(branches.filter(b => b && b.paymentMode === 'daily').map(b => String(b.id)));
  const dailyBranchById = new Map(branches.filter(b => b && b.paymentMode === 'daily').map(b => [String(b.id), b]));
  const studentByIdMap = new Map(students.filter(Boolean).map(s => [String(s.id), s]));
  const isStuFreeInBr = (stu, br) => {
    if (!stu) return false;
    const enr = Array.isArray(stu.branchEnrollments)
      ? stu.branchEnrollments.find(e => e && String(e.branchId) === String(br?.id))
      : null;
    if (enr && enr.feeStatus !== undefined && enr.feeStatus !== null && String(enr.feeStatus).trim() !== '') {
      return String(enr.feeStatus) === 'Free';
    }
    const isHome = !br || !stu.branchId || String(stu.branchId) === String(br.id);
    return isHome && stu.feeStatus === 'Free';
  };
  const getDayPaymentRate = (stu, br, sessRate) => {
    if (!stu || isStuFreeInBr(stu, br)) return 0;
    const enr = Array.isArray(stu.branchEnrollments)
      ? stu.branchEnrollments.find(e => e && String(e.branchId) === String(br?.id))
      : null;
    if (enr && Number(enr.dailyFee) > 0) return Math.max(0, Number(enr.dailyFee));
    if (String(stu.branchId) === String(br?.id) && Number(stu.dailyFee) > 0) return Math.max(0, Number(stu.dailyFee));
    if (Number(sessRate) > 0) return Math.max(0, Number(sessRate));
    return Math.max(0, Number(br?.defaultDayFeeLkr) || 0);
  };
  let earnedFromDayPayments = 0;
  let dayPaymentPaidCount = 0;
  const dayPaymentsByMonth = new Map();
  attSessionsList.forEach(ss => {
    if (!ss || !dailyBranchIds.has(String(ss.branchId || ''))) return;
    const br = dailyBranchById.get(String(ss.branchId)) || null;
    const dpMap = ss.dailyPaymentStatus && typeof ss.dailyPaymentStatus === 'object' ? ss.dailyPaymentStatus : {};
    const recMap = ss.records && typeof ss.records === 'object' ? ss.records : {};
    const ym = String(ss.date || '').slice(0, 7);
    Object.entries(recMap).forEach(([sid, rec]) => {
      if (rec !== 'Present' && rec !== 'Late') return;
      const stu = studentByIdMap.get(String(sid));
      if (stu && isStuFreeInBr(stu, br)) return;
      const saved = dpMap[sid];
      if (!saved || saved.status !== 'Paid') return;
      const amt = Number(saved.amount) > 0 ? Math.max(0, Number(saved.amount)) : getDayPaymentRate(stu, br, ss.dayFeeRate);
      if (amt > 0) {
        earnedFromDayPayments += amt;
        dayPaymentPaidCount += 1;
        if (ym) dayPaymentsByMonth.set(ym, (dayPaymentsByMonth.get(ym) || 0) + amt);
      }
    });
  });
  const totalAcademyEarned = Math.round((earnedFromOrders + earnedFromDirectFees + earnedFromDayPayments) * 100) / 100;
  const totalOperatingExpenses = expensesList.reduce((s, e) => s + (Math.max(0, Number(e.amount) || 0)), 0);
  const isCoachExtraEntry = (p) => p && (p.entryType === 'extra' || p.type === 'earning' || String(p.category || '').toLowerCase().includes('extra money'));
  const isCoachDeductEntry = (p) => p && (p.entryType === 'deduction' || p.type === 'deduction' || String(p.category || '').toLowerCase().includes('deduction') || String(p.category || '').toLowerCase().includes('take back extra'));
  const totalCoachPayouts = coachPaymentsList
    .filter(p => !isCoachExtraEntry(p) && !isCoachDeductEntry(p))
    .reduce((s, p) => s + (Math.max(0, Number(p.amount) || 0)), 0);
  const totalCoachDeducted = coachPaymentsList
    .filter(p => isCoachDeductEntry(p))
    .reduce((s, p) => s + (Math.max(0, Number(p.amount) || 0)), 0);
  const ncuFundDonationsList = Array.isArray(store.ncuFundDonations) ? store.ncuFundDonations.filter(Boolean) : [];
  const totalNcuFundDonated = ncuFundDonationsList.reduce((s, d) => s + (Math.max(0, Number(d.amount) || 0)), 0);
  const totalCoachAccruedSalary = Math.max(0,
    coachLogsList
      .filter(l => l.status === 'Present' || l.status === 'Half Day')
      .reduce((s, l) => s + (Math.max(0, Number(l.earnedAmountLkr) || 0)), 0)
    + coachPaymentsList
      .filter(p => isCoachExtraEntry(p))
      .reduce((s, p) => s + (Math.max(0, Number(p.amount) || 0)), 0)
    - totalCoachDeducted
    - totalNcuFundDonated
  );
  const totalAcademyExpenses = Math.round((totalOperatingExpenses + totalCoachPayouts) * 100) / 100;
  const netAcademyProfit = Math.round((totalAcademyEarned - totalAcademyExpenses) * 100) / 100;
  const profitMarginPct = totalAcademyEarned > 0 ? Math.round((netAcademyProfit / totalAcademyEarned) * 100) : 0;

  // Last 30 days
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
  const last30Orders = orders.filter(o => {
    const d = new Date(o.date || 0);
    return !isNaN(d) && d >= thirtyDaysAgo;
  });
  const last30Revenue = last30Orders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);

  // Available years
  const yearSet = new Set([now.getFullYear()]);
  orders.forEach(o => {
    const d = new Date(o.date || 0);
    if (!isNaN(d)) yearSet.add(d.getFullYear());
  });
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);
  let selectedYear = availableYears[0];
  let barChartMode = 'revenue'; // 'revenue' | 'receipts'

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Build last 6 months series for the tall rounded bar chart
  const last6Months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    last6Months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: monthNames[d.getMonth()]
    });
  }

  function extractYm(raw) {
    if (!raw) return '';
    const s = String(raw).trim();
    const iso = s.match(/^(\d{4})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}`;
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}`;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return '';
  }

  function getMonthRevenueAndCount(ymKey) {
    const mOrders = orders.filter(o => extractYm(o.date || o.createdAt || o.updatedAt) === ymKey);
    const orderRev = mOrders.reduce((s, o) => s + (Number(o.grandTotal ?? o.total ?? o.amount) || 0), 0);
    // Also include collected student monthly fees if not already captured as POS orders
    let feeRev = 0;
    let feeCnt = 0;
    students.forEach(st => {
      const entry = st?.monthlyFees?.[ymKey];
      if (entry && String(entry.status || '').toLowerCase() === 'paid') {
        feeRev += Number(entry.amount ?? st.monthlyFee ?? 0) || 0;
        feeCnt++;
      }
    });
    const dayRev = dayPaymentsByMonth.get(ymKey) || 0;
    const combinedVal = (orderRev > 0 ? orderRev : feeRev) + dayRev;
    const combinedCount = mOrders.length > 0 ? mOrders.length : feeCnt;
    return { val: combinedVal, count: combinedCount };
  }

  function getUsageBarSeries(mode, yr) {
    if (yr === now.getFullYear()) {
      return last6Months.map(m => {
        const res = getMonthRevenueAndCount(m.key);
        return { label: m.label, value: mode === 'receipts' ? res.count : res.val, count: res.count };
      });
    }
    return monthNames.slice(6).map((label, idx) => {
      const mNum = idx + 7;
      const prefix = `${yr}-${String(mNum).padStart(2, '0')}`;
      const res = getMonthRevenueAndCount(prefix);
      return { label, value: mode === 'receipts' ? res.count : res.val, count: res.count };
    });
  }

  function renderTallBarsHtml(mode, yr) {
    const series = getUsageBarSeries(mode, yr);
    const maxVal = Math.max(...series.map(s => s.value), 1);
    const totalVal = series.reduce((sum, s) => sum + s.value, 0);
    const peakIdx = series.reduce((best, cur, idx) => (cur.value >= series[best].value ? idx : best), series.length - 1);

    return {
      totalVal,
      html: `
        <div class="ui-bar-chart" role="img" aria-label="Monthly ${mode === 'receipts' ? 'receipts' : 'revenue'} chart">
          ${series.map((s, idx) => {
            const pct = s.value > 0 ? Math.max(12, Math.round((s.value / maxVal) * 100)) : 8;
            const isActive = idx === peakIdx && s.value > 0 ? true : idx === series.length - 1 && totalVal === 0;
            const titleText = mode === 'receipts'
              ? `${s.label}: ${s.value} receipts`
              : `${s.label}: ${formatCurrency(s.value)} (${s.count} receipts)`;
            return `
              <div class="ui-bar-col" title="${esc(titleText)}">
                <div class="ui-bar-track">
                  <div class="ui-bar-fill ${isActive ? 'is-active' : ''}" style="height:${pct}%;"></div>
                </div>
                <span class="ui-bar-label">${esc(s.label)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `
    };
  }

  // Branch rows for the main "Branches — Live activity" card
  const branchRows = branches.map((b, idx) => {
    const bStudents = activeStudents.filter(s => s.branchId === b.id || s.branch === b.name);
    const bPaid = bStudents.filter(isStudentPaid).length;
    const bPct = bStudents.length > 0 ? Math.round((bPaid / bStudents.length) * 100) : 0;
    const bCoaches = coaches.filter(c => {
      if (Array.isArray(c.branchIds) && c.branchIds.includes(b.id)) return true;
      return c.branchId === b.id || c.branch === b.name;
    }).length;
    return {
      id: b.id,
      name: b.name || `Branch ${idx + 1}`,
      studentCount: bStudents.length,
      paidCount: bPaid,
      paidPct: bPct,
      coachCount: bCoaches
    };
  }).sort((a, b) => b.studentCount - a.studentCount);

  // Stacked breakdown bar (Paid vs Pending vs Quotes)
  const totalPipeline = Math.max(1, paidOrdersCount + pendingOrdersCount + quotations.length);
  const paidBarPct = Math.round((paidOrdersCount / totalPipeline) * 100);
  const pendingBarPct = Math.round((pendingOrdersCount / totalPipeline) * 100);
  const quoteBarPct = Math.max(0, 100 - paidBarPct - pendingBarPct);

  // Recycle Bin count
  const delIds = store.deletedIds || {};
  const binCount =
    (delIds.orders?.length || 0) +
    (delIds.products?.length || 0) +
    (delIds.customers?.length || 0) +
    (delIds.quotations?.length || 0);

  // Alerts list
  const alertRows = [
    ...dueStudents.slice(0, 5).map(s => ({
      type: 'fee',
      name: s.name || 'Student',
      detail: s.branch || 'Monthly fee due',
      metric: 'Fee due',
      tone: 'warning',
      action: () => onNavigate('branches_coaches')
    })),
    ...lowStockItems.slice(0, 4).map(p => ({
      type: 'stock',
      name: p.name || 'Chess item',
      detail: `Min ${p.minStock || 5}`,
      metric: `${p.stock || 0} left`,
      tone: 'danger',
      action: () => onNavigate('inventory', { filterLowStockOnly: true })
    }))
  ].slice(0, 6);

  const initialBars = renderTallBarsHtml(barChartMode, selectedYear);
  const heroMoneyParts = formatCompactMoneyParts(initialBars.totalVal);
  const filledDashes = Math.min(10, Math.max(0, Math.round((paidStuPct / 100) * 10)));

  container.innerHTML = `
    <style>
      .dash-root {
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        overflow-x: hidden;
      }

      /* Top Hero Title + Pills Row */
      .dash-hero-head {
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
      }

      .dash-hero-top-row {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: var(--space-3);
        flex-wrap: wrap;
      }

      .dash-hero-actions {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        flex-wrap: wrap;
      }

      .dash-strip-row {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        flex-wrap: wrap;
      }

      .dash-strip-row .ui-period-bar {
        flex: 1 1 280px;
      }

      /* Main 2-Col Bento matching reference screenshot */
      .dash-main-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
        gap: var(--space-4);
        align-items: stretch;
      }

      .dash-left-col {
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
        min-width: 0;
      }

      .dash-feature-pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--space-4);
      }

      .dash-usage-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: var(--space-4);
        min-width: 0;
      }

      .dash-usage-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--space-2);
        flex-wrap: wrap;
      }

      .dash-usage-metric {
        display: flex;
        align-items: baseline;
        gap: var(--space-2);
        flex-wrap: wrap;
        margin-top: var(--space-1);
      }

      .dash-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--space-3);
        margin-bottom: var(--space-3);
      }

      .dash-card-head-left {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        min-width: 0;
      }

      .dash-icon-circle {
        width: 36px;
        height: 36px;
        border-radius: var(--radius-pill);
        background: var(--surface-raised);
        color: var(--text-primary);
        border: 1px solid var(--border);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background var(--transition), color var(--transition), border-color var(--transition);
      }

      .dash-icon-circle:hover {
        background: var(--action-bg);
        color: var(--action-text);
        border-color: var(--action-bg);
      }

      .dash-legend-list {
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        margin-top: var(--space-2);
      }

      .dash-legend-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: var(--text-caption);
        color: var(--text-secondary);
      }

      .dash-legend-left {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
      }

      .dash-legend-dot {
        width: 7px;
        height: 7px;
        border-radius: var(--radius-pill);
        display: inline-block;
        flex-shrink: 0;
      }

      /* 3D Palace Card */
      .dash-campus-card {
        display: flex;
        flex-direction: column;
        gap: var(--space-3);
      }

      .dash-campus-card #campus3d-root {
        width: 100%;
        height: 390px;
        border-radius: var(--radius-row);
        overflow: hidden;
        background: var(--sidebar);
      }

      .dash-campus-card .c3 {
        height: 100%;
        min-height: 390px;
        max-height: none;
        border-radius: var(--radius-row);
      }

      .dash-campus-metrics {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: var(--space-2);
      }

      .dash-mini-tile {
        background: var(--surface-raised);
        border-radius: var(--radius-row);
        padding: var(--space-3) var(--space-4);
        cursor: pointer;
        transition: background var(--transition);
      }

      .dash-mini-tile:hover {
        background: var(--input);
      }

      .dash-mini-tile-lbl {
        font-size: var(--text-caption);
        color: var(--text-secondary);
      }

      .dash-mini-tile-val {
        font-size: 20px;
        font-weight: 600;
        color: var(--text-primary);
        font-variant-numeric: tabular-nums;
        margin-top: 2px;
      }

      /* Lower 2-Column Tables / Lists */
      .dash-bottom-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
        gap: var(--space-4);
      }

      .dash-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: var(--radius-pill);
        font-size: 12px;
        font-weight: 600;
        background: var(--surface);
        color: var(--text-primary);
        white-space: nowrap;
      }

      .dash-qa-strip {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2);
      }

      .dash-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--space-2);
        padding: var(--space-2) var(--space-1);
        font-size: var(--text-caption);
        color: var(--text-secondary);
      }

      @media (max-width: 1120px) {
        .dash-main-grid {
          grid-template-columns: 1fr;
        }
        .dash-bottom-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 768px) {
        .dash-feature-pair {
          grid-template-columns: 1fr;
        }
        .dash-campus-metrics {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .dash-campus-card #campus3d-root,
        .dash-campus-card .c3 {
          height: 260px;
          min-height: 260px;
        }
      }
    </style>

    <div class="dash-root">
      <!-- HERO TITLE + STAT PILLS + DATE CAPSULE -->
      <section class="dash-hero-head">
        <div class="dash-hero-top-row">
          <h1 class="ui-page-title">Academy <span>overview</span></h1>
          <div class="dash-hero-actions">
            <button id="NCU-team-pill" type="button" class="ui-btn ui-btn--secondary" title="View active sessions">
              <span class="ui-status-dot ui-status-dot--success"></span>
              <span>Live team</span>
            </button>
            ${!isViewer ? `
              <button id="NCU-hero-pos-btn" type="button" class="ui-btn ui-btn--primary">
                ${Icon('shopping-cart', { size: 15 })}
                <span>Fee billing</span>
              </button>
            ` : `
              <span class="dash-status-pill"><span class="ui-status-dot ui-status-dot--warning"></span>View only</span>
            `}
          </div>
        </div>

        <div class="dash-strip-row">
          <button type="button" class="ui-stat-pill" data-nav="customers">
            <span class="ui-stat-pill-icon">${Icon('users', { size: 14 })}</span>
            <span class="ui-stat-pill-meta">
              <span class="ui-stat-pill-label">Students</span>
              <span class="ui-stat-pill-value">${activeStudents.length}</span>
            </span>
          </button>

          <button type="button" class="ui-stat-pill" data-nav="branches_coaches">
            <span class="ui-stat-pill-icon">${Icon('award', { size: 14 })}</span>
            <span class="ui-stat-pill-meta">
              <span class="ui-stat-pill-label">Coaches</span>
              <span class="ui-stat-pill-value">${coaches.length}</span>
            </span>
          </button>

          <button type="button" class="ui-stat-pill" data-nav="payments">
            <span class="ui-stat-pill-icon">${Icon('credit-card', { size: 14 })}</span>
            <span class="ui-stat-pill-meta">
              <span class="ui-stat-pill-label">Dues</span>
              <span class="ui-stat-pill-value">${dueStudents.length}</span>
            </span>
          </button>

          ${canSeeAcademyPnl ? `
            <button type="button" class="ui-stat-pill" data-nav="payments" title="Total Earned across POS & Student Fees">
              <span class="ui-stat-pill-icon" style="color:var(--info);">${Icon('trending-up', { size: 14 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Total Earned</span>
                <span class="ui-stat-pill-value" style="color:var(--info);">${esc(formatCompactMoneyParts(totalAcademyEarned).val)} <small style="font-size:10px;font-weight:600;">LKR</small></span>
              </span>
            </button>
            <button type="button" class="ui-stat-pill" data-nav="expenses" title="Operating Expenses + Coach Salary Payouts">
              <span class="ui-stat-pill-icon" style="color:var(--warning);">${Icon('wallet', { size: 14 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Expenses</span>
                <span class="ui-stat-pill-value" style="color:var(--warning);">${esc(formatCompactMoneyParts(totalAcademyExpenses).val)} <small style="font-size:10px;font-weight:600;">LKR</small></span>
              </span>
            </button>
            <button type="button" class="ui-stat-pill" data-nav="expenses" title="Net Profit (Total Earned − Total Expenses)">
              <span class="ui-stat-pill-icon" style="color:${netAcademyProfit >= 0 ? 'var(--success)' : 'var(--danger)'};">${Icon('check-circle', { size: 14 })}</span>
              <span class="ui-stat-pill-meta">
                <span class="ui-stat-pill-label">Net Profit</span>
                <span class="ui-stat-pill-value" style="color:${netAcademyProfit >= 0 ? 'var(--success)' : 'var(--danger)'};">${netAcademyProfit < 0 ? '-' : ''}${esc(formatCompactMoneyParts(Math.abs(netAcademyProfit)).val)} <small style="font-size:10px;font-weight:600;">LKR</small></span>
              </span>
            </button>
          ` : ''}

          <div class="ui-period-bar">
            <div style="min-width:0;">
              <div style="font-size:14px;font-weight:600;color:var(--text-primary);line-height:1.2;">${esc(shortDateLabel)}</div>
              <div class="ui-caption" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(academyName)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:var(--space-2);">
              <select id="NCU-vel-year" class="ui-select" aria-label="Select year" style="min-height:32px;padding:4px 10px;border-radius:var(--radius-pill);font-size:12px;font-weight:600;">
                ${availableYears.map(y => `<option value="${y}" ${y === selectedYear ? 'selected' : ''}>${y}</option>`).join('')}
              </select>
              <button type="button" class="dash-icon-circle" data-nav="analytics" title="Open Analytics" aria-label="Open Analytics">
                ${Icon('arrow-up-right', { size: 15 })}
              </button>
            </div>
          </div>
        </div>
      </section>

      ${canSeeAcademyPnl ? `
        <!-- EXECUTIVE ACCOUNTING P&L: 4 MESH CARDS, HEALTH DIAGNOSIS, CASHFLOW & DONUT GRAPHS, P&L STATEMENT -->
        <section class="ui-card" style="padding:20px 22px;display:flex;flex-direction:column;gap:18px;">
          ${(() => {
            const expRatioPct = totalAcademyEarned > 0 ? Math.round((totalAcademyExpenses / totalAcademyEarned) * 100) : (totalAcademyExpenses > 0 ? 100 : 0);
            const expBarPct = Math.min(100, Math.max(4, expRatioPct));
            const unpaidCoachLiability = Math.max(0, Math.round((totalCoachAccruedSalary - totalCoachPayouts) * 100) / 100);
            const trueAvailableProfit = Math.round((netAcademyProfit - unpaidCoachLiability) * 100) / 100;
            const trueMarginPct = totalAcademyEarned > 0 ? Math.round((trueAvailableProfit / totalAcademyEarned) * 100) : 0;
            const profitRatioPct = totalAcademyEarned > 0 ? Math.max(0, Math.min(100, profitMarginPct)) : 0;
            const profitDashes = Math.min(10, Math.max(0, Math.round((profitRatioPct / 100) * 10)));
            const trueDashes = Math.min(10, Math.max(0, Math.round((Math.max(0, Math.min(100, trueMarginPct)) / 100) * 10)));

            const earnedValParts = formatCompactMoneyParts(totalAcademyEarned);
            const expValParts = formatCompactMoneyParts(totalAcademyExpenses);
            const cashValParts = formatCompactMoneyParts(Math.abs(netAcademyProfit));
            const trueValParts = formatCompactMoneyParts(Math.abs(trueAvailableProfit));

            // Accounting health diagnosis
            let healthLevel = 'OPTIMAL';
            let healthColor = '#10b981';
            let healthBg = 'rgba(16,185,129,0.12)';
            let healthBorder = 'rgba(16,185,129,0.34)';
            let healthTitle = 'Expenses are LOW & Healthy';
            let healthMsg = `Only ${expRatioPct}% of earned revenue has been spent.`;
            if (totalAcademyEarned <= 0 && totalAcademyExpenses > 0) {
              healthLevel = 'DEFICIT';
              healthColor = '#ef4444';
              healthBg = 'rgba(239,68,68,0.12)';
              healthBorder = 'rgba(239,68,68,0.38)';
              healthTitle = 'Spending Without Revenue';
              healthMsg = 'Record fee collections or POS sales to cover current expenses.';
            } else if (expRatioPct > 85) {
              healthLevel = 'CRITICAL';
              healthColor = '#ef4444';
              healthBg = 'rgba(239,68,68,0.12)';
              healthBorder = 'rgba(239,68,68,0.38)';
              healthTitle = 'Expenses are VERY HIGH';
              healthMsg = `${expRatioPct}% of revenue is spent — pause non-essential spending immediately.`;
            } else if (expRatioPct > 60) {
              healthLevel = 'HIGH';
              healthColor = '#f59e0b';
              healthBg = 'rgba(245,158,11,0.13)';
              healthBorder = 'rgba(245,158,11,0.38)';
              healthTitle = 'Expenses are Running High';
              healthMsg = `${expRatioPct}% of revenue is spent — target keeping expenses under 60%.`;
            } else if (expRatioPct > 35) {
              healthLevel = 'BALANCED';
              healthColor = '#3b82f6';
              healthBg = 'rgba(59,130,246,0.12)';
              healthBorder = 'rgba(59,130,246,0.36)';
              healthTitle = 'Healthy & Balanced Finances';
              healthMsg = `${expRatioPct}% expense ratio is well within normal academy operations.`;
            }
            if (unpaidCoachLiability > 0) {
              healthMsg += ` Reserve ${formatCurrency(unpaidCoachLiability)} for unpaid coach salaries (leaving ${formatCurrency(trueAvailableProfit)} truly available).`;
            }

            // Monthly 6-month Cashflow & Profit data (100% live records)
            const monthlySeries = last6Months.map(m => {
              let mEarned = 0;
              orders.forEach(o => {
                if (!o || o.paymentStatus === 'Refunded') return;
                if (extractYm(o.date || o.createdAt || o.updatedAt) !== m.key) return;
                const p = o.paidAmount !== undefined && o.paidAmount !== null
                  ? Number(o.paidAmount)
                  : (o.paymentStatus === 'Paid' ? Number(o.grandTotal ?? o.total ?? o.amount ?? 0) : Number(o.amountPaid ?? 0));
                if (Number.isFinite(p) && p > 0) mEarned += p;
              });
              students.forEach(st => {
                (Array.isArray(st?.feePayments) ? st.feePayments : []).forEach(fp => {
                  if (!fp || String(fp.status || '').toLowerCase() !== 'paid') return;
                  if (String(fp.id || '').startsWith('mfee-seed-')) return;
                  const ym = String(fp.month || String(fp.date || '').slice(0, 7));
                  if (ym !== m.key) return;
                  if (fp.orderId && orders.some(o => String(o.id) === String(fp.orderId))) return;
                  if (orderFeeKeys.has(`${String(st.id)}__${ym}`)) return;
                  if (Number(fp.amount) > 0) mEarned += Number(fp.amount);
                });
              });
              mEarned += dayPaymentsByMonth.get(m.key) || 0;
              const mOps = expensesList
                .filter(e => extractYm(e.date || e.createdAt) === m.key)
                .reduce((s, e) => s + Math.max(0, Number(e.amount) || 0), 0);
              const mPay = coachPaymentsList
                .filter(p => !isCoachExtraEntry(p) && !isCoachDeductEntry(p) && extractYm(p.month || p.date || p.createdAt) === m.key)
                .reduce((s, p) => s + Math.max(0, Number(p.amount) || 0), 0);
              const mSpent = mOps + mPay;
              const mProfit = mEarned - mSpent;
              return { label: m.label, key: m.key, earned: mEarned, spent: mSpent, profit: mProfit };
            });
            const maxBarVal = Math.max(1000, ...monthlySeries.flatMap(x => [x.earned, x.spent, Math.abs(x.profit)]));

            // Donut Chart: Where Every Rupee Goes
            const donutParts = [
              { label: 'Operating Expenses', val: Math.max(0, totalOperatingExpenses), color: '#f59e0b' },
              { label: 'Coach Salaries Paid', val: Math.max(0, totalCoachPayouts), color: '#38bdf8' },
              { label: 'Owed Salaries Reserve', val: Math.max(0, unpaidCoachLiability), color: '#a78bfa' },
              { label: 'True Net Profit', val: Math.max(0, trueAvailableProfit), color: '#10b981' }
            ];
            const donutTotal = Math.max(1, donutParts.reduce((s, p) => s + p.val, 0));
            const circ = 2 * Math.PI * 52;
            let dashOffsetAcc = 0;
            const donutCircles = donutParts.map(p => {
              const frac = p.val / donutTotal;
              const len = Math.max(0, frac * circ);
              const el = len > 0.5
                ? `<circle cx="70" cy="70" r="52" fill="none" stroke="${p.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-dashOffsetAcc).toFixed(2)}" transform="rotate(-90 70 70)" />`
                : '';
              dashOffsetAcc += len;
              return el;
            }).join('');

            return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="ui-stat-pill-icon">${Icon('wallet', { size: 15 })}</span>
                  <div>
                    <h2 class="ui-section-title" style="margin:0;">Academy profit &amp; financial overview</h2>
                    <div class="ui-caption">Executive accounting view: Earned, Spent, Cash Balance, Unpaid Salary Reserve &amp; True Net Profit</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="ui-btn ui-btn--secondary" data-nav="ncu_funds" style="min-height:34px;padding:0 12px;font-size:12.5px;">NCU Funds →</button>
                  <button type="button" class="ui-btn ui-btn--secondary" data-nav="salary_calculator" style="min-height:34px;padding:0 12px;font-size:12.5px;">Salary Calculator →</button>
                  <button type="button" class="ui-btn ui-btn--secondary" data-nav="expenses" style="min-height:34px;padding:0 12px;font-size:12.5px;">Expenses Ledger →</button>
                </div>
              </div>

              <!-- 4 Signature Gradient Mesh KPI Cards -->
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:13px;">
                <div class="ui-feature-card ui-feature-card--blue ui-feature-card--compact" data-nav="payments" role="button" tabindex="0" style="cursor:pointer;">
                  <div class="ui-feature-head">
                    <span class="ui-feature-title">Total earned</span>
                    <span class="ui-feature-badge">${paidOrdersCount}/${orders.length} receipts</span>
                  </div>
                  <div class="ui-feature-metric">
                    <span class="ui-metric-xl" style="color:#ffffff;font-size:clamp(28px,2.8vw,38px);">${esc(earnedValParts.val)}</span>
                    <span class="ui-feature-sub">${esc(earnedValParts.unit)}</span>
                  </div>
                  <div>
                    <div class="ui-feature-bar"><div style="width:100%;"></div></div>
                    <div class="ui-feature-foot">
                      <span>${esc(formatCurrency(totalAcademyEarned))}</span>
                      <span>${earnedFromDayPayments > 0 ? `incl. ${esc(formatCompactMoney(earnedFromDayPayments))} day` : 'POS & fees'}</span>
                    </div>
                  </div>
                </div>

                <div class="ui-feature-card ui-feature-card--warm ui-feature-card--compact" data-nav="expenses" role="button" tabindex="0" style="cursor:pointer;">
                  <div class="ui-feature-head">
                    <span class="ui-feature-title">Total spent</span>
                    <span class="ui-feature-badge">${expRatioPct}% of earned</span>
                  </div>
                  <div class="ui-feature-metric">
                    <span class="ui-metric-xl" style="color:#ffffff;font-size:clamp(28px,2.8vw,38px);">${esc(expValParts.val)}</span>
                    <span class="ui-feature-sub">${esc(expValParts.unit)}</span>
                  </div>
                  <div>
                    <div class="ui-feature-bar"><div style="width:${expBarPct}%;"></div></div>
                    <div class="ui-feature-foot">
                      <span>Ops ${esc(formatCompactMoney(totalOperatingExpenses))}</span>
                      <span>Paid ${esc(formatCompactMoney(totalCoachPayouts))}</span>
                    </div>
                  </div>
                </div>

                <div class="ui-feature-card ${netAcademyProfit >= 0 ? 'ui-feature-card--green' : 'ui-feature-card--warm'} ui-feature-card--compact" data-nav="expenses" role="button" tabindex="0" style="cursor:pointer;">
                  <div class="ui-feature-head">
                    <span class="ui-feature-title">Cash balance</span>
                    <span class="ui-feature-badge">${profitMarginPct}% cash margin</span>
                  </div>
                  <div class="ui-feature-metric">
                    <span class="ui-metric-xl" style="color:#ffffff;font-size:clamp(28px,2.8vw,38px);">${netAcademyProfit < 0 ? '-' : ''}${esc(cashValParts.val)}</span>
                    <span class="ui-feature-sub">${esc(cashValParts.unit)}</span>
                  </div>
                  <div>
                    <div class="ui-feature-dashes" aria-hidden="true">
                      ${Array.from({ length: 10 }).map((_, idx) => `<span class="${idx < profitDashes ? 'is-filled' : ''}"></span>`).join('')}
                    </div>
                    <div class="ui-feature-foot">
                      <span>${esc(formatCurrency(netAcademyProfit))}</span>
                      <span>Available now</span>
                    </div>
                  </div>
                </div>

                <div class="ui-feature-card ui-feature-card--compact" data-nav="salary_calculator" role="button" tabindex="0" style="cursor:pointer;background:linear-gradient(145deg,${trueAvailableProfit >= 0 ? '#312e81 0%,#4c1d95 45%,#0f172a 100%' : '#7f1d1d 0%,#450a0a 100%'});color:#fff;border:1px solid rgba(255,255,255,0.16);">
                  <div class="ui-feature-head">
                    <span class="ui-feature-title">True net profit</span>
                    <span class="ui-feature-badge">${trueMarginPct}% safe margin</span>
                  </div>
                  <div class="ui-feature-metric">
                    <span class="ui-metric-xl" style="color:#ffffff;font-size:clamp(28px,2.8vw,38px);">${trueAvailableProfit < 0 ? '-' : ''}${esc(trueValParts.val)}</span>
                    <span class="ui-feature-sub">${esc(trueValParts.unit)}</span>
                  </div>
                  <div>
                    <div class="ui-feature-dashes" aria-hidden="true">
                      ${Array.from({ length: 10 }).map((_, idx) => `<span class="${idx < trueDashes ? 'is-filled' : ''}"></span>`).join('')}
                    </div>
                    <div class="ui-feature-foot">
                      <span>After owed salaries</span>
                      <span>Owed ${esc(formatCompactMoney(unpaidCoachLiability))}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Smart Accounting Health Diagnosis Strip -->
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 15px;border-radius:14px;background:${healthBg};border:1px solid ${healthBorder};">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                  <span style="padding:4px 10px;border-radius:999px;background:${healthColor};color:#ffffff;font-size:10.5px;font-weight:900;letter-spacing:0.06em;flex-shrink:0;">${healthLevel}</span>
                  <div style="min-width:0;">
                    <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">${esc(healthTitle)}</div>
                    <div class="ds-caption" style="font-size:12px;margin-top:1px;">${esc(healthMsg)}</div>
                  </div>
                </div>
                <span class="ds-num" style="font-size:12px;font-weight:800;color:${healthColor};white-space:nowrap;">Expense Ratio: ${expRatioPct}%</span>
              </div>

              <!-- Visual Accounting Graphs: Cashflow Bars | Donut Allocation | P&L Statement -->
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr));gap:14px;align-items:stretch;">
                <!-- 1. 6-Month Cashflow & Profit Bar Chart -->
                <div style="padding:16px;border-radius:16px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <div>
                      <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">6-Month Cashflow &amp; Profit</div>
                      <div class="ds-caption" style="font-size:11px;">Earned vs Spent vs Net</div>
                    </div>
                    <div style="display:flex;gap:8px;font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">
                      <span style="display:inline-flex;align-items:center;gap:3px;"><span style="width:8px;height:8px;border-radius:2px;background:#3b82f6;"></span>Earned</span>
                      <span style="display:inline-flex;align-items:center;gap:3px;"><span style="width:8px;height:8px;border-radius:2px;background:#f59e0b;"></span>Spent</span>
                      <span style="display:inline-flex;align-items:center;gap:3px;"><span style="width:8px;height:8px;border-radius:2px;background:#10b981;"></span>Net</span>
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;align-items:end;height:145px;padding-top:12px;border-bottom:1px solid var(--ds-border);">
                    ${monthlySeries.map(m => {
                      const eh = m.earned > 0 ? Math.max(6, Math.round((m.earned / maxBarVal) * 100)) : 2;
                      const sh = m.spent > 0 ? Math.max(6, Math.round((m.spent / maxBarVal) * 100)) : 2;
                      const ph = Math.abs(m.profit) > 0 ? Math.max(6, Math.round((Math.abs(m.profit) / maxBarVal) * 100)) : 2;
                      const pColor = m.profit >= 0 ? '#10b981' : '#ef4444';
                      const tip = `${m.label}: Earned ${formatCurrency(m.earned)} | Spent ${formatCurrency(m.spent)} | Net ${formatCurrency(m.profit)}`;
                      return `
                        <div title="${esc(tip)}" style="display:flex;flex-direction:column;align-items:center;gap:5px;height:100%;justify-content:flex-end;">
                          <div style="display:flex;align-items:flex-end;gap:3px;height:112px;width:100%;justify-content:center;">
                            <div style="width:28%;max-width:12px;height:${eh}%;border-radius:5px 5px 2px 2px;background:linear-gradient(180deg,#60a5fa,#2563eb);"></div>
                            <div style="width:28%;max-width:12px;height:${sh}%;border-radius:5px 5px 2px 2px;background:linear-gradient(180deg,#fbbf24,#d97706);"></div>
                            <div style="width:28%;max-width:12px;height:${ph}%;border-radius:5px 5px 2px 2px;background:${pColor};"></div>
                          </div>
                          <span style="font-size:10.5px;font-weight:700;color:var(--ds-text-muted);">${esc(m.label)}</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>

                <!-- 2. Revenue Allocation Donut -->
                <div style="padding:16px;border-radius:16px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:12px;">
                  <div>
                    <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Where Every Rupee Goes</div>
                    <div class="ds-caption" style="font-size:11px;">Breakdown including unpaid salary reserve</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:14px;flex:1;flex-wrap:wrap;justify-content:center;">
                    <div style="position:relative;width:140px;height:140px;flex-shrink:0;">
                      <svg viewBox="0 0 140 140" width="140" height="140" aria-label="Revenue allocation donut chart">
                        <circle cx="70" cy="70" r="52" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="18" />
                        ${donutCircles}
                      </svg>
                      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;">
                        <span class="ds-num" style="font-size:18px;font-weight:900;color:${trueAvailableProfit >= 0 ? '#10b981' : '#ef4444'};">${trueMarginPct}%</span>
                        <span style="font-size:9.5px;font-weight:700;color:var(--ds-text-muted);text-transform:uppercase;letter-spacing:0.04em;">True Margin</span>
                      </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:7px;flex:1;min-width:135px;">
                      ${donutParts.map(p => {
                        const pct = Math.round((p.val / donutTotal) * 100);
                        return `
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;">
                            <span style="display:inline-flex;align-items:center;gap:6px;color:var(--ds-text);font-weight:600;min-width:0;">
                              <span style="width:9px;height:9px;border-radius:3px;background:${p.color};flex-shrink:0;"></span>
                              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.label)}</span>
                            </span>
                            <span class="ds-num" style="font-weight:800;color:var(--ds-text);white-space:nowrap;">${esc(formatCompactMoney(p.val))} (${pct}%)</span>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                </div>

                <!-- 3. Mini Accountant's Profit & Loss Reconciliation -->
                <div style="padding:16px;border-radius:16px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                  <div>
                    <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Profit &amp; Loss Statement</div>
                    <div class="ds-caption" style="font-size:11px;">Cash vs accrued liability reconciliation</div>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;">
                    <div style="display:flex;justify-content:space-between;gap:8px;"><span>(+) Total Revenue Earned${earnedFromDayPayments > 0 ? ` <span class="ds-caption">(incl. ${esc(formatCurrency(earnedFromDayPayments))} day)</span>` : ''}</span><strong class="ds-num" style="color:#3b82f6;">${esc(formatCurrency(totalAcademyEarned))}</strong></div>
                    <div style="display:flex;justify-content:space-between;gap:8px;"><span>(−) Operating Expenses</span><strong class="ds-num" style="color:#f59e0b;">${esc(formatCurrency(totalOperatingExpenses))}</strong></div>
                    <div style="display:flex;justify-content:space-between;gap:8px;"><span>(−) Coach Salaries Paid</span><strong class="ds-num" style="color:#38bdf8;">${esc(formatCurrency(totalCoachPayouts))}</strong></div>
                    <div style="height:1px;background:var(--ds-border);margin:2px 0;"></div>
                    <div style="display:flex;justify-content:space-between;gap:8px;font-weight:800;"><span>(=) Cash Balance On Hand</span><span class="ds-num" style="color:${netAcademyProfit >= 0 ? '#10b981' : '#ef4444'};">${esc(formatCurrency(netAcademyProfit))}</span></div>
                    <div style="display:flex;justify-content:space-between;gap:8px;"><span>(−) Unpaid Coach Salaries</span><strong class="ds-num" style="color:#a78bfa;">${esc(formatCurrency(unpaidCoachLiability))}</strong></div>
                    <div style="height:1px;background:var(--ds-border);margin:2px 0;"></div>
                    <div style="display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:900;padding:7px 9px;border-radius:10px;background:${trueAvailableProfit >= 0 ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'};">
                      <span>(=) True Available Profit</span>
                      <span class="ds-num" style="color:${trueAvailableProfit >= 0 ? '#10b981' : '#ef4444'};">${esc(formatCurrency(trueAvailableProfit))}</span>
                    </div>
                  </div>
                </div>
              </div>
            `;
          })()}
        </section>
      ` : ''}

      <!-- MAIN BENTO GRID (2 FEATURE CARDS + BRANCH LIST LEFT | TALL USAGE BAR CHART RIGHT) -->
      <section class="dash-main-grid">
        <div class="dash-left-col">
          <!-- 2 Vivid Mesh Feature Cards -->
          <div class="dash-feature-pair">
            <!-- Warm Mesh Card: Active Students -->
            <div class="ui-feature-card ui-feature-card--warm" data-nav="customers" role="button" tabindex="0" style="cursor:pointer;">
              <div class="ui-feature-head">
                <span class="ui-feature-title">Active students</span>
                <span class="ui-feature-badge">${dueStudents.length === 0 ? 'Stable' : `${dueStudents.length} due`}</span>
              </div>
              <div class="ui-feature-metric">
                <span class="ui-metric-xl" style="color:#ffffff;">${activeStudents.length}</span>
                <span class="ui-feature-sub">/ ${students.length || activeStudents.length}</span>
              </div>
              <div>
                <div class="ui-feature-dashes" aria-hidden="true">
                  ${Array.from({ length: 10 }).map((_, idx) => `<span class="${idx < filledDashes ? 'is-filled' : ''}"></span>`).join('')}
                </div>
                <div class="ui-feature-foot">
                  <span>${paidStudents.length} paid · ${branches.length} branches</span>
                  <span>${paidStuPct}% settled</span>
                </div>
              </div>
            </div>

            <!-- Green Mesh Card: Collection Rate -->
            <div class="ui-feature-card ui-feature-card--green" data-nav="payments" role="button" tabindex="0" style="cursor:pointer;">
              <div class="ui-feature-head">
                <span class="ui-feature-title">Collection rate</span>
                <span class="ui-feature-badge">${settlementPct >= 85 ? 'Optimal' : settlementPct >= 60 ? 'On track' : 'Monitor'}</span>
              </div>
              <div class="ui-feature-metric">
                <span class="ui-metric-xl" style="color:#ffffff;">${settlementPct}</span>
                <span class="ui-feature-sub">%</span>
              </div>
              <div>
                <div class="ui-feature-bar"><div style="width:${settlementPct}%;"></div></div>
                <div class="ui-feature-foot">
                  <span>${formatCompactMoney(totalCollected)} collected</span>
                  <span>${paidOrdersCount}/${orders.length} receipts</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Branches Live Activity List Card -->
          <div class="ui-card">
            <div class="dash-card-head">
              <div class="dash-card-head-left">
                <span class="ui-stat-pill-icon">${Icon('building', { size: 15 })}</span>
                <div>
                  <h2 class="ui-section-title">Branches</h2>
                  <div class="ui-caption">Live enrollment · ${branches.length} active</div>
                </div>
              </div>
              <button type="button" class="dash-icon-circle" data-nav="branches_coaches" title="Manage branches" aria-label="Manage branches">
                ${Icon('arrow-up-right', { size: 15 })}
              </button>
            </div>

            <div class="ui-list">
              ${branchRows.length === 0 ? `
                <div class="ui-caption" style="padding:var(--space-6);text-align:center;background:var(--surface-raised);border-radius:var(--radius-row);">
                  No branches configured yet. Open Branches to add your first training center.
                </div>
              ` : branchRows.slice(0, 5).map(b => {
                const statusDotClass = b.paidPct >= 80 ? 'ui-status-dot--success' : b.paidPct >= 45 ? 'ui-status-dot--warning' : 'ui-status-dot--danger';
                return `
                  <div class="ui-list-row" data-nav="branches_coaches" role="button" tabindex="0">
                    <span class="ui-list-icon">${Icon('chess-knight', { size: 16 })}</span>
                    <div class="ui-list-main">
                      <div class="ui-list-title">${esc(b.name)}</div>
                      <div class="ui-list-meta">${b.studentCount} students · ${b.coachCount} coaches</div>
                    </div>
                    <div class="ui-list-progress">
                      <div class="ui-list-status">
                        <span class="ui-status-dot ${statusDotClass}"></span>
                        <span>${b.paidPct}% paid</span>
                      </div>
                      <div class="ui-thin-bar">
                        <div class="ui-thin-bar-fill" style="width:${Math.max(4, b.paidPct)}%;"></div>
                      </div>
                    </div>
                    <span class="ui-list-chevron" aria-hidden="true">${Icon('chevron-right', { size: 16 })}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Right Tall Card: Revenue & Receipts Bar Chart -->
        <div class="ui-card dash-usage-card">
          <div>
            <div class="dash-usage-top">
              <div>
                <h2 class="ui-section-title">Billing</h2>
                <div class="ui-caption" id="NCU-usage-sub">6-month overview</div>
              </div>
              <div class="ui-seg" id="NCU-bar-mode-seg" role="tablist" aria-label="Billing metric">
                <button type="button" class="ui-seg-btn is-active" data-bar-mode="revenue" role="tab" aria-selected="true">Revenue</button>
                <button type="button" class="ui-seg-btn" data-bar-mode="receipts" role="tab" aria-selected="false">Receipts</button>
              </div>
            </div>

            <div class="dash-usage-metric" id="NCU-usage-metric">
              <span class="ui-metric-xl">${esc(heroMoneyParts.val)}</span>
              <span class="ui-metric-unit">${esc(heroMoneyParts.unit)}</span>
            </div>
            <div class="ui-caption" style="margin-top:4px;">
              ${formatCompactMoney(last30Revenue)} last 30 days · ${formatCompactMoney(totalOutstandingDues)} outstanding
            </div>
          </div>

          <div style="margin-top:var(--space-2);">
            <div class="ui-caption" style="margin-bottom:var(--space-2);">Monthly trend</div>
            <div id="NCU-tall-bars-host">
              ${initialBars.html}
            </div>
          </div>

          <div>
            <div class="ui-caption" style="margin-bottom:var(--space-2);">By status</div>
            <div class="ui-stacked-bar" aria-label="Order settlement breakdown">
              <span style="width:${Math.max(4, paidBarPct)}%;background:var(--action-bg);"></span>
              <span style="width:${Math.max(0, pendingBarPct)}%;background:var(--warning);"></span>
              <span style="width:${Math.max(0, quoteBarPct)}%;background:var(--info);"></span>
            </div>
            <div class="dash-legend-list">
              <div class="dash-legend-item">
                <span class="dash-legend-left"><span class="dash-legend-dot" style="background:var(--action-bg);"></span>Paid receipts</span>
                <strong style="color:var(--text-primary);font-variant-numeric:tabular-nums;">${paidOrdersCount}</strong>
              </div>
              <div class="dash-legend-item">
                <span class="dash-legend-left"><span class="dash-legend-dot" style="background:var(--warning);"></span>Pending balance</span>
                <strong style="color:var(--text-primary);font-variant-numeric:tabular-nums;">${pendingOrdersCount}</strong>
              </div>
              <div class="dash-legend-item">
                <span class="dash-legend-left"><span class="dash-legend-dot" style="background:var(--info);"></span>Quotations</span>
                <strong style="color:var(--text-primary);font-variant-numeric:tabular-nums;">${quotations.length}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3D ROYAL CHESS PALACE (SCENE UNCHANGED, SURROUNDING UI TOKENIZED) -->
      <section class="ui-card dash-campus-card">
        <div class="dash-card-head" style="margin-bottom:0;">
          <div class="dash-card-head-left">
            <span class="ui-stat-pill-icon">${Icon('globe', { size: 15 })}</span>
            <div>
              <h2 class="ui-section-title">3D Chess Palace</h2>
              <div class="ui-caption">Interactive live campus · council table &amp; branch classrooms</div>
            </div>
          </div>
          <button type="button" class="ui-btn ui-btn--secondary" data-nav="tournaments">
            ${Icon('trophy', { size: 14 })}
            <span>Tournaments (${tournaments.length})</span>
          </button>
        </div>

        <div id="campus3d-root">
          <div style="height:100%;width:100%;background:var(--sidebar);"></div>
        </div>

        <div class="dash-campus-metrics">
          <div class="dash-mini-tile" data-nav="customers">
            <div class="dash-mini-tile-lbl">Active students</div>
            <div class="dash-mini-tile-val">${activeStudents.length}</div>
          </div>
          <div class="dash-mini-tile" data-nav="branches_coaches">
            <div class="dash-mini-tile-lbl">Branches &amp; coaches</div>
            <div class="dash-mini-tile-val">${branches.length} / ${coaches.length}</div>
          </div>
          <div class="dash-mini-tile" data-nav="purchase_history">
            <div class="dash-mini-tile-lbl">Today's receipts</div>
            <div class="dash-mini-tile-val">${todayOrders.length}</div>
          </div>
          <div class="dash-mini-tile" data-nav="inventory">
            <div class="dash-mini-tile-lbl">Stock valuation</div>
            <div class="dash-mini-tile-val">${formatCompactMoney(totalStockValuation)}</div>
          </div>
        </div>
      </section>

      <!-- ACADEMY CLASS & BRANCH SCHEDULE CALENDAR -->
      <div id="NCU-class-calendar-root"></div>

      <!-- RECENT RECEIPTS & FEE/STOCK ALERTS -->
      <section class="dash-bottom-grid">
        <div class="ui-card">
          <div class="dash-card-head">
            <div>
              <h2 class="ui-section-title">Recent receipts</h2>
              <div class="ui-caption">Latest academy fee payments &amp; POS invoices</div>
            </div>
            <button type="button" class="ui-btn ui-btn--secondary" data-nav="purchase_history">View all</button>
          </div>

          <div class="ui-list">
            ${recentOrders.length === 0 ? `
              <div class="ui-caption" style="padding:var(--space-6);text-align:center;background:var(--surface-raised);border-radius:var(--radius-row);">
                No receipts recorded yet. Open Fee billing to issue your first receipt.
              </div>
            ` : recentOrders.map(order => {
              const dt = String(order.date || '').slice(0, 10) || 'Today';
              const cName = order.customer?.name || 'Walk-in student';
              const isPaid = order.paymentStatus === 'Paid';
              return `
                <div class="ui-list-row NCU-order-row" data-order-id="${esc(order.id)}" role="button" tabindex="0">
                  <span class="ui-list-icon">${Icon('file-text', { size: 15 })}</span>
                  <div class="ui-list-main">
                    <div class="ui-list-title">${esc(cName)}</div>
                    <div class="ui-list-meta">${esc(order.invoiceNumber || order.id || '')} · ${esc(dt)}</div>
                  </div>
                  <div style="text-align:right;flex-shrink:0;">
                    <div style="font-size:14px;font-weight:600;color:var(--text-primary);font-variant-numeric:tabular-nums;">${formatCurrency(order.grandTotal)}</div>
                    <div class="ui-list-status" style="justify-content:flex-end;">
                      <span class="ui-status-dot ${isPaid ? 'ui-status-dot--success' : 'ui-status-dot--warning'}"></span>
                      <span>${isPaid ? 'Paid' : esc(order.paymentStatus || 'Due')}</span>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="ui-card">
          <div class="dash-card-head">
            <div>
              <h2 class="ui-section-title">Alerts &amp; dues</h2>
              <div class="ui-caption">${dueStudents.length} fee dues · ${lowStockItems.length} stock alerts</div>
            </div>
            <button type="button" class="ui-btn ui-btn--secondary" data-nav="branches_coaches">Manage</button>
          </div>

          <div class="ui-list">
            ${alertRows.length === 0 ? `
              <div class="ui-caption" style="padding:var(--space-6);text-align:center;background:var(--surface-raised);border-radius:var(--radius-row);">
                All student fees and chess gear stock levels are healthy.
              </div>
            ` : alertRows.map((a, idx) => `
              <div class="ui-list-row NCU-alert-row" data-alert-idx="${idx}" role="button" tabindex="0">
                <span class="ui-list-icon">${Icon(a.type === 'fee' ? 'alert-circle' : 'box', { size: 15 })}</span>
                <div class="ui-list-main">
                  <div class="ui-list-title">${esc(a.name)}</div>
                  <div class="ui-list-meta">${esc(a.detail)}</div>
                </div>
                <span class="dash-status-pill">
                  <span class="ui-status-dot ${a.tone === 'danger' ? 'ui-status-dot--danger' : 'ui-status-dot--warning'}"></span>
                  <span>${esc(a.metric)}</span>
                </span>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- QUICK TOOLS & FIDE ELO -->
      <section class="ui-card">
        <div class="dash-card-head" style="margin-bottom:var(--space-3);">
          <div>
            <h2 class="ui-section-title">Quick actions</h2>
            <div class="ui-caption">Jump directly to common academy workflows</div>
          </div>
        </div>
        <div class="dash-qa-strip">
          <button type="button" class="ui-btn ui-btn--primary" data-nav="shop_pos">${Icon('shopping-cart', { size: 14 })}<span>Fee billing &amp; POS</span></button>
          <button type="button" class="ui-btn ui-btn--secondary" data-nav="branches_coaches">${Icon('building', { size: 14 })}<span>Branches</span></button>
          <button type="button" class="ui-btn ui-btn--secondary" data-nav="customers">${Icon('users', { size: 14 })}<span>Students</span></button>
          <button type="button" class="ui-btn ui-btn--secondary" data-nav="tournaments">${Icon('trophy', { size: 14 })}<span>Tournaments</span></button>
          <button type="button" class="ui-btn ui-btn--secondary" data-nav="inventory">${Icon('box', { size: 14 })}<span>Chess gear (${products.length})</span></button>
          <button type="button" class="ui-btn ui-btn--secondary" data-nav="invoice_customizer_beta">${Icon('sparkles', { size: 14 })}<span>Canva studio</span></button>
          <button type="button" id="NCU-qa-print-btn" class="ui-btn ui-btn--secondary">${Icon('printer', { size: 14 })}<span>Print audit</span></button>
          <button type="button" id="NCU-qa-bin-btn" class="ui-btn ui-btn--secondary">${Icon('trash-2', { size: 14 })}<span>Recycle bin${binCount > 0 ? ` (${binCount})` : ''}</span></button>
          <button type="button" id="NCU-toggle-elo-btn" class="ui-btn ui-btn--secondary">${Icon('calculator', { size: 14 })}<span>FIDE ELO &amp; ${PRO_CHESS_108_FEATURES.length} tools</span></button>
        </div>
      </section>

      <!-- COLLAPSIBLE FIDE ELO CALCULATOR & PRO MODULES -->
      <section id="NCU-elo-panel" class="ui-card" style="display:none;">
        <div class="dash-card-head">
          <div>
            <h2 class="ui-section-title">FIDE ELO calculator &amp; ${PRO_CHESS_108_FEATURES.length} pro modules</h2>
            <div class="ui-caption">Live K-factor delta calculator and searchable academy toolkit</div>
          </div>
          <input id="NCU-108-search" type="search" class="ui-input" placeholder="Search academy modules..." style="max-width:260px;"/>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:var(--space-2);margin-bottom:var(--space-4);align-items:end;">
          <div>
            <label class="ui-caption" style="display:block;margin-bottom:4px;">Player rating</label>
            <input id="NCU-elo-player" type="number" class="ui-input" value="1450"/>
          </div>
          <div>
            <label class="ui-caption" style="display:block;margin-bottom:4px;">Opponent rating</label>
            <input id="NCU-elo-opp" type="number" class="ui-input" value="1520"/>
          </div>
          <div>
            <label class="ui-caption" style="display:block;margin-bottom:4px;">Result</label>
            <select id="NCU-elo-score" class="ui-select">
              <option value="1">Win (1.0)</option>
              <option value="0.5">Draw (0.5)</option>
              <option value="0">Loss (0.0)</option>
            </select>
          </div>
          <div>
            <label class="ui-caption" style="display:block;margin-bottom:4px;">K-factor</label>
            <select id="NCU-elo-k" class="ui-select">
              <option value="40">K=40 (Junior/New)</option>
              <option value="20" selected>K=20 (Standard)</option>
              <option value="10">K=10 (2400+)</option>
            </select>
          </div>
          <button type="button" id="NCU-elo-calc-btn" class="ui-btn ui-btn--primary">Calculate ELO</button>
          <div id="NCU-elo-result" style="font-size:14px;font-weight:600;padding:8px 4px;font-variant-numeric:tabular-nums;"></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:var(--space-2);max-height:220px;overflow-y:auto;">
          ${PRO_CHESS_108_FEATURES.map((f, idx) => `
            <div class="NCU-108-item" data-search="${esc((f.title || f.name || f) + ' ' + (f.category || '')).toLowerCase()}" style="padding:var(--space-3);border-radius:var(--radius-input);background:var(--surface-raised);font-size:13px;">
              <strong style="color:var(--text-primary);font-weight:600;">${idx + 1}. ${esc(f.title || f.name || f)}</strong>
              ${f.category ? `<div class="ui-caption" style="margin-top:2px;">${esc(f.category)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </section>

      <!-- FOOTER -->
      <footer class="dash-footer">
        <span>&copy; ${now.getFullYear()} ${esc(academyName)}. All rights reserved.</span>
        <span>Created by <strong style="color:var(--text-primary);">MOYLOXOR SYNDICATE</strong></span>
      </footer>
    </div>
  `;

  // --- Event Bindings (100% preserved) ---
  container.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = el.getAttribute('data-nav');
      if (target) onNavigate(target);
    });
  });

  const heroPosBtn = container.querySelector('#NCU-hero-pos-btn');
  if (heroPosBtn) heroPosBtn.onclick = () => onNavigate('shop_pos');

  const teamPill = container.querySelector('#NCU-team-pill');
  if (teamPill) {
    teamPill.onclick = async () => {
      const m = await import('./UserSessionHistoryModal.js');
      m.openUserSessionHistoryModal(store);
    };
  }

  const updateUsageCard = () => {
    const res = renderTallBarsHtml(barChartMode, selectedYear);
    const barsHost = container.querySelector('#NCU-tall-bars-host');
    const metricHost = container.querySelector('#NCU-usage-metric');
    const subHost = container.querySelector('#NCU-usage-sub');
    if (barsHost) barsHost.innerHTML = res.html;
    if (metricHost) {
      if (barChartMode === 'receipts') {
        metricHost.innerHTML = `<span class="ui-metric-xl">${res.totalVal}</span><span class="ui-metric-unit">receipts</span>`;
      } else {
        const parts = formatCompactMoneyParts(res.totalVal);
        metricHost.innerHTML = `<span class="ui-metric-xl">${esc(parts.val)}</span><span class="ui-metric-unit">${esc(parts.unit)}</span>`;
      }
    }
    if (subHost) {
      subHost.textContent = selectedYear === now.getFullYear() ? '6-month overview' : `${selectedYear} H2 overview`;
    }
  };

  const velSelect = container.querySelector('#NCU-vel-year');
  if (velSelect) {
    velSelect.onchange = (e) => {
      selectedYear = Number(e.target.value) || now.getFullYear();
      updateUsageCard();
    };
  }

  container.querySelectorAll('[data-bar-mode]').forEach(btn => {
    btn.onclick = () => {
      barChartMode = btn.getAttribute('data-bar-mode') || 'revenue';
      container.querySelectorAll('[data-bar-mode]').forEach(b => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      updateUsageCard();
    };
  });

  container.querySelectorAll('.NCU-order-row').forEach(row => {
    row.onclick = async () => {
      const id = row.getAttribute('data-order-id');
      const ord = orders.find(o => o.id === id);
      if (ord) {
        const m = await import('./InvoiceModal.js');
        m.openInvoiceModal(ord, store);
      }
    };
  });

  container.querySelectorAll('.NCU-alert-row').forEach(row => {
    row.onclick = () => {
      const idx = Number(row.getAttribute('data-alert-idx'));
      if (alertRows[idx]?.action) alertRows[idx].action();
    };
  });

  const qaPrint = container.querySelector('#NCU-qa-print-btn');
  if (qaPrint) {
    qaPrint.onclick = async () => {
      const m = await import('../utils/printHelper.js');
      const html = m.generateStockValuationReportHtml(store);
      m.openReportModal('Academy & Inventory Valuation Audit', html, 'NCU-Valuation-Audit');
    };
  }

  const qaBin = container.querySelector('#NCU-qa-bin-btn');
  if (qaBin) {
    qaBin.onclick = async () => {
      const m = await import('./RecycleBinModal.js');
      m.openRecycleBinModal(store, () => renderDashboard(container, store, onNavigate));
    };
  }

  const toggleEloBtn = container.querySelector('#NCU-toggle-elo-btn');
  const eloPanel = container.querySelector('#NCU-elo-panel');
  if (toggleEloBtn && eloPanel) {
    toggleEloBtn.onclick = () => {
      eloPanel.style.display = eloPanel.style.display === 'none' ? 'block' : 'none';
    };
  }

  const search108 = container.querySelector('#NCU-108-search');
  if (search108) {
    search108.oninput = (e) => {
      const q = (e.target.value || '').trim().toLowerCase();
      container.querySelectorAll('.NCU-108-item').forEach(el => {
        const hay = el.getAttribute('data-search') || '';
        el.style.display = !q || hay.includes(q) ? 'block' : 'none';
      });
    };
  }

  const eloBtn = container.querySelector('#NCU-elo-calc-btn');
  const eloRes = container.querySelector('#NCU-elo-result');
  const updateEloCalc = () => {
    const p = Number(container.querySelector('#NCU-elo-player')?.value || 1450);
    const o = Number(container.querySelector('#NCU-elo-opp')?.value || 1520);
    const sc = Number(container.querySelector('#NCU-elo-score')?.value ?? 1);
    const k = Number(container.querySelector('#NCU-elo-k')?.value || 20);
    const { delta, newRating } = calculateFideEloChange(p, o, sc, k);
    if (eloRes) {
      eloRes.textContent = `Delta: ${delta >= 0 ? '+' : ''}${delta} · New rating: ${newRating}`;
      eloRes.style.color = delta >= 0 ? 'var(--success)' : 'var(--danger)';
    }
  };
  if (eloBtn) eloBtn.onclick = updateEloCalc;
  updateEloCalc();

  // Mount Class & Branch Schedule Calendar
  const calHost = container.querySelector('#NCU-class-calendar-root');
  if (calHost) mountClassScheduleCalendar(calHost, store, onNavigate);

  // Mount Interactive 3D Academy Campus after initial paint so dashboard KPIs appear instantaneously
  try {
    if (_campus3DTeardown) { _campus3DTeardown(); _campus3DTeardown = null; }
    if (_warehouse3DTeardown) { try { _warehouse3DTeardown(); } catch (_) {} _warehouse3DTeardown = null; }
    const campusRoot = container.querySelector('#campus3d-root');
    if (campusRoot) {
      const startCampus = () => {
        if (!campusRoot.isConnected) return;
        if (_campus3dMod && typeof _campus3dMod.mountCampus3D === 'function') {
          _campus3DTeardown = _campus3dMod.mountCampus3D(campusRoot, store, onNavigate);
        } else {
          preloadCampus3D().then((m) => {
            if (!m || !campusRoot.isConnected) return;
            if (_campus3DTeardown) { try { _campus3DTeardown(); } catch (_) {} }
            _campus3DTeardown = m.mountCampus3D(campusRoot, store, onNavigate);
          });
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => setTimeout(startCampus, 60));
      } else {
        setTimeout(startCampus, 60);
      }
    }
  } catch (err) {
    console.warn('[Dashboard] Campus 3D initialization notice:', err);
  }
}

if (typeof window !== 'undefined') {
  window.__unmountDashboard3D = unmountDashboard3D;
}

export function unmountDashboard3D() {
  if (typeof _campus3DTeardown === 'function') {
    try { _campus3DTeardown(); } catch (e) { console.warn('[Dashboard] Campus 3D teardown notice:', e); }
    _campus3DTeardown = null;
  }
  if (typeof _warehouse3DTeardown === 'function') {
    try { _warehouse3DTeardown(); } catch (e) { console.warn('[Dashboard] Warehouse 3D teardown notice:', e); }
    _warehouse3DTeardown = null;
  }
  if (typeof window !== 'undefined' && _videoOnlineHandler) {
    window.removeEventListener('online', _videoOnlineHandler);
    _videoOnlineHandler = null;
  }
}
