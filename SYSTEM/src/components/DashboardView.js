import { formatCurrency } from '../utils/helpers.js';
import { openReportModal, generateStockValuationReportHtml } from '../utils/printHelper.js';
import { openRecycleBinModal } from './RecycleBinModal.js';
import { openInvoiceModal } from './InvoiceModal.js';
import { openUserSessionHistoryModal } from './UserSessionHistoryModal.js';
import { getCompanyLogoUrl } from '../utils/creatorsEngine.js';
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

function formatCompactMoney(num) {
  const n = Number(num) || 0;
  if (n >= 1000000) return 'LKR ' + (n / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M';
  if (n >= 1000) return 'LKR ' + Math.round(n).toLocaleString();
  return 'LKR ' + Math.round(n);
}

function formatAxisNumber(num, isCurr) {
  const n = Number(num) || 0;
  if (n >= 1000000) return (isCurr ? 'LKR ' : '') + (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1000) return (isCurr ? 'LKR ' : '') + (n / 1000).toFixed(0) + 'k';
  return (isCurr ? 'LKR ' : '') + Math.round(n);
}

export function renderDashboard(container, store, onNavigate) {
  const settings = store.settings || {};
  const academyName = settings.companyName || 'NINTAVUR CHESS UNION';
  const hubBadge = settings.companyHubBadge || 'NINTAVUR CHESS UNION HUB';
  const logoUrl = getCompanyLogoUrl(store) || '/assets/nintavur_chess_union_logo.png';

  const currentUser = store.currentUser || {
    name: 'Nintavur Chess Admin',
    email: 'admin@nintavurchess.lk',
    role: 'admin'
  };
  const isViewer = currentUser.role === 'viewer';
  const userInitials = (currentUser.name || 'NC')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || 'NC';

  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // --- Live Store Collections ---
  const students = Array.isArray(store.customers) ? store.customers : [];
  const branches = Array.isArray(store.branches) ? store.branches : [];
  const coaches = Array.isArray(store.coaches) ? store.coaches : [];
  const tournaments = Array.isArray(store.tournaments) ? store.tournaments : [];
  const products = Array.isArray(store.products) ? store.products : [];
  const orders = Array.isArray(store.orders) ? store.orders : [];
  const quotations = Array.isArray(store.quotations) ? store.quotations : [];

  const activeStudents = students.filter(s => s && s.status !== 'left' && s.status !== 'inactive');
  const paidStudents = activeStudents.filter(s => {
    const fs = String(s.feeStatus || '').toLowerCase();
    if (fs === 'paid' || fs === 'free' || fs === 'frozen') return true;
    const mf = s.monthlyFees && s.monthlyFees[currentMonthKey];
    return mf && (mf.status === 'paid' || mf.status === 'free' || mf.status === 'frozen');
  });
  const dueStudents = activeStudents.filter(s => !paidStudents.includes(s));

  // Inventory metrics
  const totalItemsCount = products.reduce((sum, p) => sum + Math.max(0, Number(p.stock) || 0), 0);
  const totalStockValuation = products.reduce(
    (sum, p) => sum + ((Number(p.costPrice) || Number(p.sellingPrice) * 0.7 || 0) * Math.max(0, Number(p.stock) || 0)),
    0
  );
  const lowStockItems = products.filter(p => (Number(p.stock) || 0) <= (Number(p.minStock) || 5));
  const outOfStockItems = products.filter(p => (Number(p.stock) || 0) <= 0);
  const healthyStockItems = products.filter(p => (Number(p.stock) || 0) > (Number(p.minStock) || 5));

  // Orders & Financials
  const sortedOrders = [...orders].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  const recentOrders = sortedOrders.slice(0, 8);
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
  const settlementPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  // Last 30 days
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
  const last30Orders = orders.filter(o => {
    const d = new Date(o.date || 0);
    return !isNaN(d) && d >= thirtyDaysAgo;
  });
  const last30Revenue = last30Orders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);

  // Available years for Velocity chart
  const yearSet = new Set([now.getFullYear()]);
  orders.forEach(o => {
    const d = new Date(o.date || 0);
    if (!isNaN(d)) yearSet.add(d.getFullYear());
  });
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);
  let selectedYear = availableYears[0];

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function getYearVelocityStats(yr) {
    const yrOrders = orders.filter(o => {
      const d = new Date(o.date || 0);
      return !isNaN(d) && d.getFullYear() === yr;
    });
    const yrRevenue = yrOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
    const yrCollected = yrOrders.reduce((s, o) => {
      const gt = Number(o.grandTotal) || 0;
      const paid = o.paymentStatus === 'Paid' ? gt : Math.min(gt, Number(o.amountPaid ?? o.paidAmount ?? 0) || 0);
      return s + paid;
    }, 0);
    const yrRate = yrRevenue > 0 ? Math.round((yrCollected / yrRevenue) * 100) : 0;

    const months = monthNames.map((label, mIdx) => {
      const prefix = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
      const mOrders = yrOrders.filter(o => String(o.date || '').startsWith(prefix));
      const billed = mOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
      const collected = mOrders.reduce((s, o) => {
        const gt = Number(o.grandTotal) || 0;
        const paid = o.paymentStatus === 'Paid' ? gt : Math.min(gt, Number(o.amountPaid ?? o.paidAmount ?? 0) || 0);
        return s + paid;
      }, 0);
      return { label, billed, collected, count: mOrders.length };
    });

    return { yrOrders, yrRevenue, yrCollected, yrRate, months };
  }

  function renderVelocityChartSvg(yr) {
    const { months } = getYearVelocityStats(yr);
    const maxVal = Math.max(...months.map(m => Math.max(m.billed, m.collected)), 1);
    const w = 540;
    const h = 136;
    const padL = 16;
    const padR = 16;
    const padT = 14;
    const padB = 24;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const stepX = plotW / 11;

    const ptsBilled = months.map((m, i) => ({
      x: Math.round(padL + i * stepX),
      y: Math.round(padT + plotH - (m.billed / maxVal) * plotH),
      ...m
    }));
    const ptsCollected = months.map((m, i) => ({
      x: Math.round(padL + i * stepX),
      y: Math.round(padT + plotH - (m.collected / maxVal) * plotH)
    }));

    let billedPath = `M ${ptsBilled[0].x} ${ptsBilled[0].y}`;
    let collectedPath = `M ${ptsCollected[0].x} ${ptsCollected[0].y}`;
    for (let i = 0; i < ptsBilled.length - 1; i++) {
      const cx = Math.round((ptsBilled[i].x + ptsBilled[i + 1].x) / 2);
      billedPath += ` C ${cx} ${ptsBilled[i].y}, ${cx} ${ptsBilled[i + 1].y}, ${ptsBilled[i + 1].x} ${ptsBilled[i + 1].y}`;
      collectedPath += ` C ${cx} ${ptsCollected[i].y}, ${cx} ${ptsCollected[i + 1].y}, ${ptsCollected[i + 1].x} ${ptsCollected[i + 1].y}`;
    }
    const areaPath = `${collectedPath} L ${ptsCollected[ptsCollected.length - 1].x} ${padT + plotH} L ${ptsCollected[0].x} ${padT + plotH} Z`;

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:90px;display:block;overflow:visible;">
        <defs>
          <linearGradient id="NCU-vel-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--ds-border, rgba(148,163,184,0.22))" stroke-width="1"/>
        ${ptsBilled.map(p => `
          <line x1="${p.x}" y1="${padT + plotH}" x2="${p.x}" y2="${p.y}" stroke="#f97316" stroke-width="3" stroke-linecap="round" opacity="${p.billed > 0 ? '0.85' : '0.15'}"/>
        `).join('')}
        <path d="${areaPath}" fill="url(#NCU-vel-grad)"/>
        <path d="${billedPath}" fill="none" stroke="#f97316" stroke-width="1.75" stroke-dasharray="3 3" opacity="0.65"/>
        <path d="${collectedPath}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
        ${ptsBilled.map((p, i) => `
          <circle cx="${ptsCollected[i].x}" cy="${ptsCollected[i].y}" r="${p.collected > 0 ? '3.5' : '2'}" fill="#38bdf8" stroke="var(--ds-surface, #0f172a)" stroke-width="1.5">
            <title>${p.label} ${yr}: Billed ${formatCurrency(p.billed)} | Collected ${formatCurrency(p.collected)} (${p.count} receipts)</title>
          </circle>
          <text x="${p.x}" y="${h - 5}" text-anchor="middle" font-size="10" fill="var(--ds-text-muted, #94a3b8)" font-weight="600">${p.label}</text>
        `).join('')}
      </svg>
    `;
  }

  // Last 6 Months live trend
  const last6Months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    last6Months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: monthNames[d.getMonth()]
    });
  }

  function get6MonthPoints(metric) {
    return last6Months.map(mObj => {
      const mOrders = orders.filter(o => String(o.date || '').startsWith(mObj.key));
      let val = 0;
      if (metric === 'revenue') {
        val = mOrders.reduce((s, o) => s + (Number(o.grandTotal) || 0), 0);
      } else if (metric === 'receipts') {
        val = mOrders.length;
      } else {
        val = (store.purchases || [])
          .filter(p => String(p.date || p.createdAt || '').startsWith(mObj.key))
          .reduce((s, p) => s + (Number(p.grandTotal || p.total) || 0), 0);
      }
      return { label: mObj.label, value: val };
    });
  }

  function render6MonthSvg(metric) {
    const points = get6MonthPoints(metric);
    const isCurr = metric !== 'receipts';
    const xCoords = [52, 128, 204, 280, 356, 432];
    const rawMax = Math.max(...points.map(p => p.value), 0);
    const maxVal = rawMax > 0 ? rawMax : (isCurr ? 3000 : 3);
    const yCoords = points.map(p => 136 - Math.round((p.value / maxVal) * 104));

    let pathD = `M ${xCoords[0]} ${yCoords[0]}`;
    for (let i = 0; i < xCoords.length - 1; i++) {
      const cx = (xCoords[i] + xCoords[i + 1]) / 2;
      pathD += ` C ${cx} ${yCoords[i]}, ${cx} ${yCoords[i + 1]}, ${xCoords[i + 1]} ${yCoords[i + 1]}`;
    }
    const areaD = `${pathD} L ${xCoords[xCoords.length - 1]} 148 L ${xCoords[0]} 148 Z`;

    return `
      <svg viewBox="0 0 460 170" style="width:100%;height:170px;display:block;">
        <defs>
          <linearGradient id="NCU-6m-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${[0, 0.33, 0.66, 1].map(ratio => {
          const y = Math.round(136 - ratio * 104);
          const lbl = formatAxisNumber(maxVal * ratio, isCurr);
          return `
            <line x1="44" y1="${y}" x2="444" y2="${y}" stroke="var(--ds-border, rgba(148,163,184,0.16))" stroke-dasharray="3 3"/>
            <text x="40" y="${y + 3}" text-anchor="end" font-size="9.5" fill="var(--ds-text-muted, #94a3b8)">${lbl}</text>
          `;
        }).join('')}
        <path d="${areaD}" fill="url(#NCU-6m-grad)"/>
        <path d="${pathD}" fill="none" stroke="#3b82f6" stroke-width="2.4" stroke-linecap="round"/>
        ${points.map((p, i) => `
          <circle cx="${xCoords[i]}" cy="${yCoords[i]}" r="4" fill="#3b82f6" stroke="var(--ds-surface, #0f172a)" stroke-width="2">
            <title>${p.label}: ${isCurr ? formatCurrency(p.value) : `${p.value} receipts`}</title>
          </circle>
          <text x="${xCoords[i]}" y="162" text-anchor="middle" font-size="10.5" fill="var(--ds-text-muted, #94a3b8)" font-weight="600">${p.label}</text>
        `).join('')}
      </svg>
    `;
  }

  // Branch Distribution Donut (Students per Branch)
  const branchPalette = ['#2563eb', '#10b981', '#f97316', '#8b5cf6', '#06b6d4'];
  const branchCounts = branches.map((b, idx) => {
    const count = activeStudents.filter(s => s.branchId === b.id || s.branch === b.name).length;
    return { id: b.id, name: b.name || `Branch ${idx + 1}`, count, color: branchPalette[idx % branchPalette.length] };
  }).sort((a, b) => b.count - a.count);

  const unassignedCount = activeStudents.filter(s => !s.branchId && !s.branch).length;
  if (unassignedCount > 0) {
    branchCounts.push({ id: 'general', name: 'General / Unassigned', count: unassignedCount, color: '#64748b' });
  }
  const topBranches = branchCounts.slice(0, 5);
  const totalBranchStudents = topBranches.reduce((s, b) => s + b.count, 0);
  const donutCirc = 238.76;
  let donutOffset = 0;
  const donutSegments = topBranches.map(b => {
    const len = totalBranchStudents > 0 ? Math.round((b.count / totalBranchStudents) * donutCirc) : 0;
    const seg = { ...b, segLen: len, segOffset: donutOffset };
    donutOffset -= len;
    return seg;
  });

  // Recycle Bin count
  const delIds = store.deletedIds || {};
  const binCount =
    (delIds.orders?.length || 0) +
    (delIds.products?.length || 0) +
    (delIds.customers?.length || 0) +
    (delIds.quotations?.length || 0);

  // Health percentages
  const stuTotal = activeStudents.length;
  const paidStuPct = stuTotal > 0 ? Math.round((paidStudents.length / stuTotal) * 100) : 0;
  const dueStuPct = stuTotal > 0 ? Math.max(0, 100 - paidStuPct) : 0;
  const stockAlertsCount = lowStockItems.length;

  // Docs ring
  const totalDocs = orders.length + quotations.length;
  const ringTotalTicks = 24;
  const paidTicks = totalDocs > 0 ? Math.round((paidOrdersCount / totalDocs) * ringTotalTicks) : 0;

  // Mini 12-bar receivables spark
  const sparkOrders = sortedOrders.slice(0, 12).reverse();
  const maxSpark = Math.max(...sparkOrders.map(o => Number(o.grandTotal) || 0), 1);

  // Dot-bar columns (top 5 branches or fallback empty columns)
  const dotColumns = (topBranches.length > 0 ? topBranches : [
    { name: 'Colombo', count: 0 },
    { name: 'Kandy', count: 0 },
    { name: 'Galle', count: 0 },
    { name: 'Negombo', count: 0 },
    { name: 'Online', count: 0 }
  ]).slice(0, 5);
  const maxDotCount = Math.max(...dotColumns.map(c => c.count), 1);

  // Settlement semi-circle arc (length ~ 220)
  const arcLen = 220;
  const arcDash = Math.round((settlementPct / 100) * arcLen);

  const velStats = getYearVelocityStats(selectedYear);

  // Alerts list for bottom-right card (due students + low stock items)
  const alertRows = [
    ...dueStudents.slice(0, 5).map(s => ({
      type: 'fee',
      name: s.name || 'Student',
      detail: s.branch || 'Monthly Fee Due',
      metric: 'Fee Due',
      badgeColor: '#f59e0b',
      action: () => onNavigate('branches_coaches')
    })),
    ...lowStockItems.slice(0, 4).map(p => ({
      type: 'stock',
      name: p.name || 'Chess Item',
      detail: `Min ${p.minStock || 5}`,
      metric: `${p.stock || 0} left`,
      badgeColor: '#ef4444',
      action: () => onNavigate('inventory', { filterLowStockOnly: true })
    }))
  ].slice(0, 6);

  container.innerHTML = `
    <style>
      .NCU-bento-scope {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        max-width: 100%;
        overflow-x: hidden;
      }
      .NCU-bento-card {
        background: var(--ds-surface, #0f172a);
        border: 1px solid var(--ds-border, rgba(148,163,184,0.18));
        border-radius: 12px;
        padding: 10px 12px;
        contain: layout style paint;
        transition: border-color 0.18s ease;
      }
      .NCU-bento-clickable {
        cursor: pointer;
      }
      .NCU-bento-clickable:hover {
        border-color: var(--ds-accent, #3b82f6);
      }
      .NCU-card-kicker {
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--ds-text, #f8fafc);
        margin: 0;
      }
      .NCU-card-sub {
        font-size: 10.5px;
        color: var(--ds-text-muted, #94a3b8);
        margin-top: 1px;
      }
      .NCU-arrow-btn {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        border: 1px solid var(--ds-border, rgba(148,163,184,0.2));
        background: transparent;
        color: var(--ds-text-muted, #94a3b8);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        cursor: pointer;
        flex-shrink: 0;
      }
      .NCU-arrow-btn:hover {
        color: var(--ds-text, #ffffff);
        border-color: var(--ds-accent, #3b82f6);
      }

      /* Greeting Strip */
      .NCU-greeting-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 7px 12px;
      }
      .NCU-greeting-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .NCU-greeting-logo {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        object-fit: cover;
        background: #ffffff;
        border: 1px solid var(--ds-border, rgba(148,163,184,0.25));
        flex-shrink: 0;
      }
      .NCU-greeting-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      /* Above-the-Fold First Screen (Greeting + Row 1 Hero Split) */
      .NCU-above-fold {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      @media (min-width: 1100px) {
        .NCU-above-fold {
          min-height: calc(100vh - 78px);
        }
        .NCU-above-fold .NCU-row1-grid {
          flex: 1 1 auto;
        }
      }

      /* Row 1: 2-Column Hero (3D Campus Left + Velocity/Gauges Right) */
      .NCU-row1-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
        gap: 10px;
        align-items: stretch;
      }
      .NCU-campus-wrap {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 10px;
        gap: 8px;
        height: 100%;
      }
      .NCU-campus-wrap #campus3d-root {
        flex: 1 1 auto;
        min-height: 300px;
        border-radius: 10px;
        overflow: hidden;
      }
      .NCU-campus-wrap .c3 {
        height: 100% !important;
        min-height: 300px !important;
        max-height: none !important;
        border-radius: 10px !important;
      }
      .NCU-campus-wrap .c3:not(.fullscreen) .c3-hud-deck {
        top: 8px !important;
        left: 8px !important;
        right: 8px !important;
        gap: 4px !important;
      }
      .NCU-campus-wrap .c3:not(.fullscreen) .c3-kpis-inline {
        display: none !important;
      }
      .NCU-campus-wrap .c3:not(.fullscreen) .c3-search {
        width: 155px !important;
        height: 28px !important;
        font-size: 11px !important;
        padding-left: 29px !important;
      }
      .NCU-bento-card {
        min-width: 0;
        overflow: hidden;
      }
      .NCU-campus-wrap .c3:not(.fullscreen) .c3-btn {
        padding: 4px 8px !important;
        font-size: 10.5px !important;
      }
      .NCU-campus-strip {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 6px;
        padding-top: 6px;
        border-top: 1px solid var(--ds-border, rgba(148,163,184,0.16));
        flex: 0 0 auto;
      }
      .NCU-strip-cell {
        padding: 4px 6px;
        border-radius: 8px;
        background: var(--ds-surface-2, rgba(15,23,42,0.04));
        cursor: pointer;
      }
      .NCU-strip-cell:hover {
        background: var(--ds-hover, rgba(59,130,246,0.08));
      }
      .NCU-hero-right-col {
        display: flex;
        flex-direction: column;
        gap: 10px;
        height: 100%;
      }
      .NCU-vel-card {
        flex: 1.05 1 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .NCU-hero-sub-split {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        flex: 1 1 0;
      }
      .NCU-cal-slot {
        max-height: 295px;
        overflow-y: auto;
        padding: 8px !important;
      }

      /* Row 2: 4-Column Bento */
      .NCU-row2-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }

      /* Row 3: 3-Column Bento */
      .NCU-row3-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 0.95fr);
        gap: 8px;
      }

      /* Row 4: 2-Column Tables */
      .NCU-row4-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
        gap: 8px;
      }

      .NCU-qa-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-top: 10px;
      }
      .NCU-qa-btn {
        height: 38px;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid var(--ds-border, rgba(148,163,184,0.22));
        background: var(--ds-surface-2, transparent);
        color: var(--ds-text, #e2e8f0);
        font-size: 12px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 7px;
        cursor: pointer;
        text-align: left;
      }
      .NCU-qa-btn:hover {
        border-color: var(--ds-accent, #3b82f6);
      }

      .NCU-table-wrap {
        overflow-x: auto;
        width: 100%;
      }
      .NCU-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
      }
      .NCU-table th {
        text-align: left;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--ds-text-muted, #94a3b8);
        padding: 8px 10px;
        border-bottom: 1px solid var(--ds-border, rgba(148,163,184,0.18));
        white-space: nowrap;
      }
      .NCU-table td {
        padding: 9px 10px;
        border-bottom: 1px solid var(--ds-border, rgba(148,163,184,0.12));
        color: var(--ds-text, #f1f5f9);
        white-space: nowrap;
      }
      .NCU-table tbody tr {
        cursor: pointer;
      }
      .NCU-table tbody tr:hover {
        background: var(--ds-hover, rgba(59,130,246,0.06));
      }

      @media (max-width: 1200px) {
        .NCU-row1-grid { grid-template-columns: 1fr; }
        .NCU-row2-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .NCU-row3-grid { grid-template-columns: 1fr; }
        .NCU-row4-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 768px) {
        .NCU-bento-scope { display: flex !important; flex-direction: column !important; gap: 8px !important; max-width: 100% !important; overflow-x: hidden !important; }
        .NCU-bento-card { padding: 8px 9px !important; border-radius: 10px !important; min-width: 0 !important; max-width: 100% !important; }
        .NCU-vel-card { flex: 0 0 auto !important; min-height: 0 !important; }
        .NCU-cal-toolbar select, .NCU-cal-month-select { min-width: 112px !important; }
        .NCU-card-kicker { font-size: 9.5px !important; }
        .NCU-card-sub { font-size: 9.5px !important; }
        .NCU-above-fold { display: flex !important; flex-direction: column !important; gap: 8px !important; min-height: auto !important; order: 1 !important; width: 100% !important; }
        .NCU-greeting-bar { order: 1 !important; padding: 7px 9px !important; gap: 5px !important; width: 100% !important; }
        .NCU-row1-grid { order: 2 !important; display: flex !important; flex-direction: column !important; gap: 8px !important; width: 100% !important; }
        .NCU-campus-wrap { order: 1 !important; padding: 6px !important; width: 100% !important; max-width: 100% !important; }
        .NCU-campus-wrap #campus3d-root,
        .NCU-campus-wrap .c3 { height: 220px !important; min-height: 220px !important; max-height: 220px !important; width: 100% !important; }
        .NCU-hero-right-col { order: 2 !important; width: 100% !important; gap: 7px !important; }
        .NCU-row2-grid { order: 2 !important; display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; align-items: stretch !important; gap: 7px !important; }
        #NCU-class-calendar-root { order: 3 !important; width: 100% !important; }
        .NCU-row3-grid { order: 4 !important; display: grid !important; grid-template-columns: 1fr !important; gap: 7px !important; }
        .NCU-row4-grid { order: 5 !important; display: grid !important; grid-template-columns: 1fr !important; gap: 7px !important; }
        .NCU-dash-footer { order: 99 !important; }
        .NCU-campus-strip { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 5px !important; padding-top: 5px !important; }
        .NCU-strip-cell { padding: 5px 7px !important; text-align: left !important; }
        .NCU-strip-cell > div:first-child { font-size: 9.5px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .NCU-strip-cell > div:last-child { font-size: 13px !important; }
        .NCU-strip-cell > div:last-child span { display: inline !important; font-size: 9.5px !important; }
        #NCU-vel-kpis { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 5px !important; }
        #NCU-vel-kpis > div > div:first-child { font-size: 12.5px !important; }
        #NCU-vel-kpis > div > div:last-child { font-size: 8.5px !important; }
        .NCU-hero-sub-split { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 7px !important; }
        .NCU-row2-grid svg { max-width: 78px !important; max-height: 78px !important; }
        .NCU-row2-grid div[style*="repeat(3"] { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 2px !important; }
        .NCU-greeting-right { width: 100% !important; justify-content: space-between !important; }
      }
    </style>

    <div class="NCU-bento-scope">
      <div class="NCU-above-fold">
      <!-- TOP HERO GREETING STRIP -->
      <div class="NCU-bento-card NCU-greeting-bar">
        <div class="NCU-greeting-left">
          <img src="${esc(logoUrl)}" alt="${esc(academyName)}" class="NCU-greeting-logo" style="object-fit:contain;padding:2px;" onerror="this.src='/assets/nintavur_chess_union_logo.png'"/>
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h1 style="font-size:17px;font-weight:800;margin:0;color:var(--ds-text);letter-spacing:-0.01em;">
                Welcome back, ${esc(currentUser.name || 'Admin')}
              </h1>
              <span style="font-size:10px;font-weight:800;letter-spacing:0.06em;padding:3px 9px;border-radius:999px;background:#e0f2fe;color:#0369a1;text-transform:uppercase;">
                ${esc(hubBadge)}
              </span>
              ${isViewer ? `<span style="font-size:10px;font-weight:800;padding:3px 8px;border-radius:999px;background:#fef3c7;color:#b45309;">VIEW ONLY</span>` : ''}
            </div>
            <div style="font-size:12px;color:var(--ds-text-muted);margin-top:2px;">
              ${esc(dateLabel)} &bull; Live ${esc(academyName)} Management, Branches &amp; Fee Billing System
            </div>
          </div>
        </div>

        <div class="NCU-greeting-right">
          <button id="NCU-team-pill" type="button" style="display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);font-size:12px;font-weight:600;cursor:pointer;min-height:36px;" title="View active sessions">
            <span style="width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;"></span>
            <span>LIVE TEAM &bull; 1/1</span>
            <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#2563eb;color:#fff;font-size:10px;font-weight:800;">${esc(userInitials)}</span>
            <span style="font-size:10px;font-weight:700;color:#10b981;">ONLINE</span>
          </button>
          <button id="NCU-hero-pos-btn" type="button" class="ds-btn ds-btn-primary" style="min-height:38px;font-weight:700;">
            ${Icon('shopping-cart', { size: 15 })}
            <span>Open Fee Billing &amp; POS</span>
          </button>
        </div>
      </div>

      <!-- ROW 1: HERO SPLIT (3D CAMPUS LEFT + VELOCITY & GAUGES RIGHT) -->
      <div class="NCU-row1-grid">
        <!-- Left: 3D Academy Campus + Bottom 4-Metric Strip -->
        <div class="NCU-bento-card NCU-campus-wrap">
          <div id="campus3d-root" style="background:#040a20;border-radius:10px;">
            <div style="height:270px;border-radius:10px;background:#040a20;"></div>
          </div>
          <div class="NCU-campus-strip">
            <div class="NCU-strip-cell" data-nav="customers">
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Active Students</div>
              <div style="font-size:15px;font-weight:800;color:var(--ds-text);margin-top:2px;">${activeStudents.length} <span style="font-size:11px;font-weight:500;color:var(--ds-text-muted);">enrolled</span></div>
            </div>
            <div class="NCU-strip-cell" data-nav="branches_coaches">
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Branches &amp; Coaches</div>
              <div style="font-size:15px;font-weight:800;color:var(--ds-text);margin-top:2px;">${branches.length} <span style="font-size:11px;font-weight:500;color:var(--ds-text-muted);">/ ${coaches.length} coaches</span></div>
            </div>
            <div class="NCU-strip-cell" data-nav="purchase_history">
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Today's Receipts</div>
              <div style="font-size:15px;font-weight:800;color:var(--ds-text);margin-top:2px;">${todayOrders.length} <span style="font-size:11px;font-weight:500;color:var(--ds-text-muted);">bills</span></div>
            </div>
            <div class="NCU-strip-cell" data-nav="tournaments">
              <div style="font-size:11px;color:var(--ds-text-muted);font-weight:600;">Tournaments / Dues</div>
              <div style="font-size:15px;font-weight:800;color:${dueStudents.length > 0 ? '#f59e0b' : 'var(--ds-text)'};margin-top:2px;">${tournaments.length} <span style="font-size:11px;font-weight:500;color:var(--ds-text-muted);">(${dueStudents.length} due)</span></div>
            </div>
          </div>
        </div>

        <!-- Right: Velocity Chart + Settlement Rate & Academy Overview -->
        <div class="NCU-hero-right-col">
          <!-- Velocity Card -->
          <div class="NCU-bento-card NCU-vel-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px;">
              <div>
                <h2 class="NCU-card-kicker">FEE &amp; REVENUE VELOCITY</h2>
                <div class="NCU-card-sub">Live LKR tuition &amp; academy billing performance</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <select id="NCU-vel-year" style="height:28px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);font-size:11.5px;font-weight:700;padding:0 8px;">
                  ${availableYears.map(y => `<option value="${y}" ${y === selectedYear ? 'selected' : ''}>${y}</option>`).join('')}
                </select>
                <button type="button" class="NCU-arrow-btn" data-nav="analytics" title="Open Analytics">&#8599;</button>
              </div>
            </div>

            <div id="NCU-vel-kpis" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:8px;">
              <div>
                <div style="font-size:18px;font-weight:800;color:var(--ds-text);">${formatCompactMoney(velStats.yrRevenue)}</div>
                <div style="font-size:11px;color:var(--ds-text-muted);">${selectedYear} Revenue (${velStats.yrOrders.length} bills)</div>
              </div>
              <div>
                <div style="font-size:18px;font-weight:800;color:#10b981;">${velStats.yrRate}%</div>
                <div style="font-size:11px;color:#10b981;font-weight:600;">Collection Rate</div>
              </div>
              <div>
                <div style="font-size:18px;font-weight:800;color:var(--ds-text);">${formatCompactMoney(last30Revenue)}</div>
                <div style="font-size:11px;color:var(--ds-text-muted);">Last 30 Days (${last30Orders.length} bills)</div>
              </div>
            </div>

            <div id="NCU-vel-chart-host" style="max-height:92px;overflow:hidden;">
              ${renderVelocityChartSvg(selectedYear)}
            </div>
          </div>

          <!-- Bottom 2-Col Split: Settlement Rate + Academy Overview -->
          <div class="NCU-hero-sub-split">
            <!-- Settlement Rate Gauge -->
            <div class="NCU-bento-card NCU-bento-clickable" data-nav="payments" style="display:flex;flex-direction:column;justify-content:space-between;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div>
                  <h3 class="NCU-card-kicker">SETTLEMENT RATE</h3>
                  <div class="NCU-card-sub">${settlementPct}% invoiced</div>
                </div>
                <span class="NCU-arrow-btn">&#8599;</span>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;margin:2px 0;">
                <svg viewBox="0 0 180 105" style="width:124px;height:72px;overflow:visible;">
                  <path d="M 20 90 A 70 70 0 0 1 160 90" fill="none" stroke="var(--ds-border, rgba(148,163,184,0.22))" stroke-width="11" stroke-linecap="round"/>
                  <path d="M 20 90 A 70 70 0 0 1 160 90" fill="none" stroke="#f97316" stroke-width="11" stroke-linecap="round" stroke-dasharray="${arcDash} ${arcLen}"/>
                  <text x="90" y="76" text-anchor="middle" font-size="14.5" font-weight="800" fill="var(--ds-text, #f8fafc)">${formatCompactMoney(totalCollected)}</text>
                  <text x="90" y="92" text-anchor="middle" font-size="10" fill="var(--ds-text-muted, #94a3b8)">Collected</text>
                </svg>
                <div style="font-size:10px;color:var(--ds-text-muted);background:var(--ds-surface-2);border:1px solid var(--ds-border);padding:2px 8px;border-radius:999px;">
                  ${paidOrdersCount} / ${orders.length} settled
                </div>
              </div>
            </div>

            <!-- Academy Overview Dot Bars -->
            <div class="NCU-bento-card NCU-bento-clickable" data-nav="branches_coaches" style="display:flex;flex-direction:column;justify-content:space-between;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div>
                  <h3 class="NCU-card-kicker">ACADEMY OVERVIEW</h3>
                  <div class="NCU-card-sub">${branches.length} branches &bull; ${products.length} items</div>
                </div>
                <span class="NCU-arrow-btn">&#8599;</span>
              </div>
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;margin:4px 0 2px;">
                <div>
                  <span style="font-size:18px;font-weight:800;color:var(--ds-text);">${activeStudents.length}</span>
                  <span style="font-size:11px;color:var(--ds-text-muted);margin-left:3px;">students</span>
                </div>
                <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.14);color:#10b981;">
                  ${coaches.length} coaches
                </span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;align-items:end;padding-top:2px;">
                ${dotColumns.map((col, ci) => {
                  const filled = col.count > 0 ? Math.max(1, Math.round((col.count / maxDotCount) * 5)) : 0;
                  const dotColor = ci % 2 === 0 ? '#10b981' : '#38bdf8';
                  return `
                    <div style="display:flex;flex-direction:column;align-items:center;gap:2.5px;" title="${esc(col.name)}: ${col.count} students">
                      ${[5, 4, 3, 2, 1].map(lvl => `
                        <span style="width:5px;height:5px;border-radius:50%;background:${lvl <= filled ? dotColor : 'var(--ds-border, rgba(148,163,184,0.22))'};display:block;"></span>
                      `).join('')}
                      <span style="font-size:9px;color:var(--ds-text-muted);margin-top:2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(col.name || '')}">
                        ${esc((() => {
                          const cleaned = String(col.name || '').replace(/\s*branch\s*$/i, '').trim() || 'Branch';
                          const parts = cleaned.split(/\s+/);
                          const short = (parts[0].length <= 3 && parts[1]) ? `${parts[0]} ${parts[1]}` : parts[0];
                          return short.length > 9 ? short.slice(0, 9) : short;
                        })())}
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div> <!-- end .NCU-above-fold -->

      <!-- ROW 2: 4-COLUMN BENTO (Visible on Scroll) -->
      <div class="NCU-row2-grid">
        <!-- Card 1: Academy & Stock Conditions -->
        <div class="NCU-bento-card NCU-bento-clickable" data-nav="branches_coaches" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <h3 class="NCU-card-kicker">FEE &amp; STOCK HEALTH</h3>
              <div class="NCU-card-sub">Live monthly fees &amp; chess gear status</div>
            </div>
            <span class="NCU-arrow-btn">&#8599;</span>
          </div>
          <div style="margin:10px 0;">
            <div style="display:flex;align-items:baseline;gap:6px;">
              <span style="font-size:24px;font-weight:800;color:${dueStudents.length + stockAlertsCount > 0 ? '#f59e0b' : '#10b981'};">
                ${dueStudents.length + stockAlertsCount}
              </span>
              <span style="font-size:12px;color:var(--ds-text-muted);">active alerts</span>
            </div>
            <div style="height:6px;border-radius:999px;background:var(--ds-border);overflow:hidden;display:flex;margin-top:8px;">
              <div style="width:${paidStuPct}%;background:#10b981;"></div>
              <div style="width:${dueStuPct}%;background:#f59e0b;"></div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;">
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ds-text-muted);"><span style="color:#10b981;">&bull;</span> Fees Paid (${currentMonthKey})</span>
              <span style="font-weight:700;color:var(--ds-text);">${paidStuPct}% &nbsp; ${paidStudents.length}</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ds-text-muted);"><span style="color:#f59e0b;">&bull;</span> Monthly Fee Due</span>
              <span style="font-weight:700;color:var(--ds-text);">${dueStuPct}% &nbsp; ${dueStudents.length}</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ds-text-muted);"><span style="color:#ef4444;">&bull;</span> Low / Out Stock</span>
              <span style="font-weight:700;color:var(--ds-text);">${stockAlertsCount} (${outOfStockItems.length} out)</span>
            </div>
          </div>
          <div style="font-size:11px;color:var(--ds-text-muted);border-top:1px solid var(--ds-border);padding-top:8px;margin-top:10px;">
            Catalog Valuation: <strong style="color:var(--ds-text);">${formatCurrency(totalStockValuation)}</strong>
          </div>
        </div>

        <!-- Card 2: Receipts & Quotations Ring -->
        <div class="NCU-bento-card NCU-bento-clickable" data-nav="purchase_history" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <h3 class="NCU-card-kicker">RECEIPTS &amp; QUOTATIONS</h3>
              <div class="NCU-card-sub">Billing pipeline (${settlementPct}% paid)</div>
            </div>
            <span class="NCU-arrow-btn">&#8599;</span>
          </div>
          <div style="display:flex;justify-content:center;align-items:center;margin:8px 0;">
            <svg viewBox="0 0 120 120" style="width:118px;height:118px;">
              ${Array.from({ length: ringTotalTicks }).map((_, idx) => {
                const angle = (idx / ringTotalTicks) * Math.PI * 2 - Math.PI / 2;
                const x1 = 60 + Math.cos(angle) * 44;
                const y1 = 60 + Math.sin(angle) * 44;
                const x2 = 60 + Math.cos(angle) * 53;
                const y2 = 60 + Math.sin(angle) * 53;
                const stroke = totalDocs === 0 ? 'var(--ds-border, rgba(148,163,184,0.25))' : (idx < paidTicks ? '#f97316' : 'var(--ds-border, rgba(148,163,184,0.3))');
                return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>`;
              }).join('')}
              <circle cx="60" cy="60" r="34" fill="none" stroke="#f97316" stroke-width="2" opacity="0.5"/>
              <text x="60" y="59" text-anchor="middle" font-size="20" font-weight="800" fill="var(--ds-text, #f8fafc)">${totalDocs}</text>
              <text x="60" y="73" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ds-text-muted, #94a3b8)" letter-spacing="0.08em">DOCS</text>
            </svg>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center;border-top:1px solid var(--ds-border);padding-top:8px;">
            <div>
              <div style="font-size:10.5px;color:var(--ds-text-muted);">Paid</div>
              <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">${paidOrdersCount}</div>
            </div>
            <div>
              <div style="font-size:10.5px;color:var(--ds-text-muted);">Pending</div>
              <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">${pendingOrdersCount}</div>
            </div>
            <div>
              <div style="font-size:10.5px;color:var(--ds-text-muted);">Quotes</div>
              <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">${quotations.length}</div>
            </div>
          </div>
        </div>

        <!-- Card 3: Receivables & Pipeline -->
        <div class="NCU-bento-card NCU-bento-clickable" data-nav="payments" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <h3 class="NCU-card-kicker">RECEIVABLES &amp; PIPELINE</h3>
              <div class="NCU-card-sub">Latest ${sparkOrders.length} receipts &bull; settlement watch</div>
            </div>
            <span class="NCU-arrow-btn">&#8599;</span>
          </div>
          <div style="display:flex;align-items:baseline;gap:12px;margin:8px 0;">
            <div>
              <span style="font-size:24px;font-weight:800;color:var(--ds-text);">${paidOrdersCount}</span>
              <span style="font-size:11.5px;color:var(--ds-text-muted);">settled</span>
            </div>
            <div>
              <span style="font-size:24px;font-weight:800;color:#f97316;">${pendingOrdersCount}</span>
              <span style="font-size:11.5px;color:#f97316;font-weight:600;">pending</span>
            </div>
          </div>
          <div style="display:flex;align-items:flex-end;gap:5px;height:68px;padding:6px 0;">
            ${sparkOrders.length === 0 ? `
              <div style="width:100%;text-align:center;font-size:11.5px;color:var(--ds-text-muted);align-self:center;">
                No receipts recorded yet
              </div>
            ` : sparkOrders.map(o => {
              const hPct = Math.max(16, Math.round(((Number(o.grandTotal) || 0) / maxSpark) * 100));
              const barColor = o.paymentStatus === 'Paid' ? '#38bdf8' : '#f97316';
              return `<div style="flex:1;height:${hPct}%;background:${barColor};border-radius:4px 4px 2px 2px;" title="${esc(o.invoiceNumber || '')}: ${formatCurrency(o.grandTotal)}"></div>`;
            }).join('')}
          </div>
          <div style="font-size:11px;color:var(--ds-text-muted);border-top:1px solid var(--ds-border);padding-top:8px;">
            Outstanding Dues: <strong style="color:var(--ds-text);">${formatCurrency(totalOutstandingDues)}</strong>
          </div>
        </div>

        <!-- Card 4: Nintavur Chess Union Activity -->
        <div class="NCU-bento-card" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <div>
              <h3 class="NCU-card-kicker">NINTAVUR CHESS UNION ACTIVITY</h3>
              <div class="NCU-card-sub">Live receipts &amp; academy feed</div>
            </div>
            <span style="width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;"></span>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;flex:1;">
            ${recentOrders.slice(0, 4).length === 0 ? `
              <div style="padding:18px 8px;text-align:center;font-size:11.5px;color:var(--ds-text-muted);border:1px dashed var(--ds-border);border-radius:10px;">
                No recent fee receipts yet. Click POS below to create one.
              </div>
            ` : recentOrders.slice(0, 4).map(ord => {
              const cName = ord.customer?.name || 'Walk-in Student';
              const dt = String(ord.date || '').slice(0, 10) || 'Today';
              const isPaid = ord.paymentStatus === 'Paid';
              return `
                <div class="NCU-activity-row" data-order-id="${esc(ord.id)}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-radius:9px;border:1px solid var(--ds-border);background:var(--ds-surface-2);cursor:pointer;">
                  <div style="min-width:0;">
                    <div style="font-size:12px;font-weight:700;color:var(--ds-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(cName)}</div>
                    <div style="font-size:10px;color:var(--ds-text-muted);">${esc(ord.invoiceNumber || '')} &bull; ${esc(dt)}</div>
                  </div>
                  <div style="text-align:right;flex-shrink:0;">
                    <div style="font-size:12px;font-weight:800;color:#38bdf8;">${formatCurrency(ord.grandTotal)}</div>
                    <div style="font-size:10px;font-weight:700;color:${isPaid ? '#10b981' : '#f59e0b'};">${isPaid ? 'Paid' : 'Due'}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
            <button type="button" class="NCU-qa-btn" data-nav="shop_pos" style="flex:1 1 56px;min-height:30px;height:30px;justify-content:center;padding:0 8px;font-size:11px;" title="Fee Billing & POS">POS</button>
            <button type="button" class="NCU-qa-btn" data-nav="customers" style="flex:1 1 64px;min-height:30px;height:30px;justify-content:center;padding:0 8px;font-size:11px;" title="Students">Students</button>
            <button type="button" class="NCU-qa-btn" data-nav="branches_coaches" style="flex:1 1 64px;min-height:30px;height:30px;justify-content:center;padding:0 8px;font-size:11px;" title="Branches">Branches</button>
            <button type="button" class="NCU-qa-btn" data-nav="invoice_customizer_beta" style="flex:1 1 56px;min-height:30px;height:30px;justify-content:center;padding:0 8px;font-size:11px;" title="Canva Studio">Canva</button>
            <button type="button" class="NCU-qa-btn" data-nav="reports" style="flex:1 1 60px;min-height:30px;height:30px;justify-content:center;padding:0 8px;font-size:11px;" title="Reports">Reports</button>
          </div>
        </div>
      </div>

      <!-- IMPORTANT: FULL-WIDTH ACADEMY CLASS & BRANCH SCHEDULE CALENDAR -->
      <div id="NCU-class-calendar-root"></div>

      <!-- ROW 3: 3-COLUMN BENTO (6-MONTH TREND + STUDENTS BY BRANCH + QUICK ACTIONS) -->
      <div class="NCU-row3-grid">
        <!-- 6-Month Overview -->
        <div class="NCU-bento-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
            <div>
              <h3 class="NCU-card-kicker">ACADEMY TREND (LAST 6 MONTHS)</h3>
              <button type="button" data-nav="analytics" style="background:none;border:none;padding:0;font-size:11.5px;color:#38bdf8;font-weight:600;cursor:pointer;margin-top:2px;">
                Click to open deep Analytics &rarr;
              </button>
            </div>
            <select id="NCU-6m-metric" style="height:28px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);font-size:11.5px;font-weight:600;padding:0 8px;">
              <option value="revenue" selected>Fee &amp; Sales Value</option>
              <option value="receipts">Receipts Count</option>
              <option value="purchases">Stock Purchases</option>
            </select>
          </div>
          <div id="NCU-6m-chart-host">
            ${render6MonthSvg('revenue')}
          </div>
        </div>

        <!-- Students by Branch Donut -->
        <div class="NCU-bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 class="NCU-card-kicker">STUDENTS BY BRANCH</h3>
            <button type="button" data-nav="branches_coaches" style="background:none;border:none;padding:0;font-size:11.5px;color:#38bdf8;font-weight:600;cursor:pointer;">
              Details &rarr;
            </button>
          </div>
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            <svg viewBox="0 0 110 110" style="width:118px;height:118px;flex-shrink:0;">
              <circle cx="55" cy="55" r="38" fill="none" stroke="var(--ds-border, rgba(148,163,184,0.2))" stroke-width="14"/>
              ${donutSegments.map(seg => `
                <circle cx="55" cy="55" r="38" fill="none" stroke="${seg.color}" stroke-width="14"
                  stroke-dasharray="${seg.segLen} ${donutCirc}" stroke-dashoffset="${seg.segOffset}"
                  transform="rotate(-90 55 55)"/>
              `).join('')}
              <text x="55" y="54" text-anchor="middle" font-size="16" font-weight="800" fill="var(--ds-text, #f8fafc)">${activeStudents.length}</text>
              <text x="55" y="67" text-anchor="middle" font-size="9" fill="var(--ds-text-muted, #94a3b8)">Students</text>
            </svg>
            <div style="flex:1;min-width:140px;display:flex;flex-direction:column;gap:7px;">
              ${topBranches.length === 0 ? `
                <div style="font-size:12px;color:var(--ds-text-muted);">No branches or students yet.</div>
              ` : topBranches.map(b => `
                <div class="NCU-bento-clickable" data-nav="branches_coaches" style="display:flex;justify-content:space-between;align-items:center;font-size:12px;gap:8px;">
                  <span style="display:flex;align-items:center;gap:6px;color:var(--ds-text);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                    <span style="width:8px;height:8px;border-radius:50%;background:${b.color};flex-shrink:0;"></span>
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(b.name)}</span>
                  </span>
                  <strong style="color:var(--ds-text);flex-shrink:0;">${b.count}</strong>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="NCU-bento-card">
          <h3 class="NCU-card-kicker">QUICK ACTIONS</h3>
          <button type="button" data-nav="shop_pos" class="ds-btn ds-btn-primary" style="width:100%;justify-content:center;margin-top:10px;min-height:40px;font-weight:700;">
            ${Icon('shopping-cart', { size: 15 })}
            <span>Fee Billing &amp; Receipt Terminal</span>
          </button>
          <div class="NCU-qa-grid">
            <button type="button" class="NCU-qa-btn" data-nav="branches_coaches">${Icon('building', { size: 14 })}<span>Branches &amp; Tables</span></button>
            <button type="button" class="NCU-qa-btn" data-nav="customers">${Icon('users', { size: 14 })}<span>Students &amp; FIDE</span></button>
            <button type="button" class="NCU-qa-btn" data-nav="tournaments">${Icon('trophy', { size: 14 })}<span>Tournaments (${tournaments.length})</span></button>
            <button type="button" class="NCU-qa-btn" data-nav="inventory">${Icon('box', { size: 14 })}<span>Chess Gear (${products.length})</span></button>
            <button type="button" class="NCU-qa-btn" data-nav="invoice_customizer_beta">${Icon('sparkles', { size: 14 })}<span>Canva Studio</span></button>
            <button type="button" id="NCU-qa-print-btn" class="NCU-qa-btn">${Icon('printer', { size: 14 })}<span>Print Audit</span></button>
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;">
            <button type="button" id="NCU-qa-bin-btn" class="NCU-qa-btn" style="flex:1;justify-content:center;${binCount > 0 ? 'border-color:#fca5a5;color:#ef4444;' : ''}">
              <span>Recycle Bin ${binCount > 0 ? `(${binCount})` : ''}</span>
            </button>
            <button type="button" id="NCU-toggle-elo-btn" class="NCU-qa-btn" style="flex:1;justify-content:center;">
              <span>FIDE ELO &amp; ${PRO_CHESS_108_FEATURES.length} Tools</span>
            </button>
          </div>
        </div>
      </div>

      <!-- COLLAPSIBLE FIDE ELO CALCULATOR & 108 PRO FEATURES -->
      <div id="NCU-elo-panel" class="NCU-bento-card" style="display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <h3 class="NCU-card-kicker">FIDE ELO RATING CALCULATOR &amp; ${PRO_CHESS_108_FEATURES.length} PRO MODULES</h3>
            <div class="NCU-card-sub">Live FIDE K-factor delta calculator and searchable academy toolkit</div>
          </div>
          <input id="NCU-108-search" type="search" placeholder="Search ${PRO_CHESS_108_FEATURES.length} academy modules..." style="height:34px;padding:0 12px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);font-size:12px;min-width:220px;"/>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px;align-items:end;">
          <div>
            <label style="font-size:11px;color:var(--ds-text-muted);display:block;margin-bottom:3px;">Player Rating</label>
            <input id="NCU-elo-player" type="number" value="1450" style="width:100%;height:34px;padding:0 10px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);"/>
          </div>
          <div>
            <label style="font-size:11px;color:var(--ds-text-muted);display:block;margin-bottom:3px;">Opponent Rating</label>
            <input id="NCU-elo-opp" type="number" value="1520" style="width:100%;height:34px;padding:0 10px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);"/>
          </div>
          <div>
            <label style="font-size:11px;color:var(--ds-text-muted);display:block;margin-bottom:3px;">Result</label>
            <select id="NCU-elo-score" style="width:100%;height:34px;padding:0 8px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);">
              <option value="1">Win (1.0)</option>
              <option value="0.5">Draw (0.5)</option>
              <option value="0">Loss (0.0)</option>
            </select>
          </div>
          <div>
            <label style="font-size:11px;color:var(--ds-text-muted);display:block;margin-bottom:3px;">K-Factor</label>
            <select id="NCU-elo-k" style="width:100%;height:34px;padding:0 8px;border-radius:8px;border:1px solid var(--ds-border);background:var(--ds-surface-2);color:var(--ds-text);">
              <option value="40">K=40 (Junior/New)</option>
              <option value="20" selected>K=20 (Standard)</option>
              <option value="10">K=10 (2400+)</option>
            </select>
          </div>
          <button type="button" id="NCU-elo-calc-btn" class="ds-btn ds-btn-primary" style="height:34px;">Calculate ELO</button>
          <div id="NCU-elo-result" style="font-size:12.5px;font-weight:700;padding:6px 10px;"></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;max-height:220px;overflow-y:auto;">
          ${PRO_CHESS_108_FEATURES.map((f, idx) => `
            <div class="NCU-108-item" data-search="${esc((f.title || f.name || f) + ' ' + (f.category || '')).toLowerCase()}" style="padding:8px 10px;border-radius:9px;border:1px solid var(--ds-border);background:var(--ds-surface-2);font-size:11.5px;">
              <strong style="color:var(--ds-text);">${idx + 1}. ${esc(f.title || f.name || f)}</strong>
              ${f.category ? `<div style="font-size:10px;color:var(--ds-text-muted);margin-top:2px;">${esc(f.category)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <!-- ROW 4: 2-COLUMN BOTTOM TABLES -->
      <div class="NCU-row4-grid">
        <!-- Recent Receipts & Orders -->
        <div class="NCU-bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 class="NCU-card-kicker">RECENT RECEIPTS &amp; BILLING</h3>
            <button type="button" data-nav="purchase_history" style="background:none;border:none;padding:0;font-size:11.5px;color:#38bdf8;font-weight:600;cursor:pointer;">
              View all &rarr;
            </button>
          </div>
          <div class="NCU-table-wrap">
            <table class="NCU-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Invoice No.</th>
                  <th>Student / Customer</th>
                  <th>Item / Fee</th>
                  <th style="text-align:right;">Total</th>
                  <th style="text-align:center;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${recentOrders.length === 0 ? `
                  <tr>
                    <td colspan="6" style="text-align:center;color:var(--ds-text-muted);padding:24px;">
                      No receipts recorded yet. Open Fee Billing &amp; POS to issue a receipt.
                    </td>
                  </tr>
                ` : recentOrders.map(order => {
                  const dt = String(order.date || '').slice(0, 10) || 'Today';
                  const cName = order.customer?.name || 'Walk-in Student';
                  const firstItem = order.items && order.items[0] ? order.items[0].name : 'Monthly Chess Fee';
                  const isPaid = order.paymentStatus === 'Paid';
                  return `
                    <tr class="NCU-order-row" data-order-id="${esc(order.id)}">
                      <td>${esc(dt)}</td>
                      <td style="font-weight:700;">${esc(order.invoiceNumber || order.id || '')}</td>
                      <td>${esc(cName)}</td>
                      <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;">${esc(firstItem)}</td>
                      <td style="text-align:right;font-weight:800;">${formatCurrency(order.grandTotal)}</td>
                      <td style="text-align:center;">
                        <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:${isPaid ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)'};color:${isPaid ? '#10b981' : '#f59e0b'};">
                          ${isPaid ? 'Paid' : esc(order.paymentStatus || 'Due')}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Fee Dues & Low Stock Alerts -->
        <div class="NCU-bento-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 class="NCU-card-kicker">FEE DUES &amp; STOCK ALERTS</h3>
            <button type="button" data-nav="branches_coaches" style="background:none;border:none;padding:0;font-size:11.5px;color:#10b981;font-weight:600;cursor:pointer;">
              View all (${dueStudents.length + stockAlertsCount}) &rarr;
            </button>
          </div>
          <div class="NCU-table-wrap">
            <table class="NCU-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Branch / Detail</th>
                  <th style="text-align:right;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${alertRows.length === 0 ? `
                  <tr>
                    <td colspan="3" style="text-align:center;padding:28px 12px;color:var(--ds-text-muted);">
                      <div style="color:#10b981;font-size:20px;margin-bottom:4px;">&#10003;</div>
                      All student fees &amp; chess gear levels are healthy.
                    </td>
                  </tr>
                ` : alertRows.map((a, idx) => `
                  <tr class="NCU-alert-row" data-alert-idx="${idx}">
                    <td style="font-weight:700;">${esc(a.name)}</td>
                    <td style="color:var(--ds-text-muted);">${esc(a.detail)}</td>
                    <td style="text-align:right;">
                      <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(245,158,11,0.15);color:${a.badgeColor};">
                        ${esc(a.metric)}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- FOOTER -->
      <div class="NCU-dash-footer" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:6px 4px;font-size:11.5px;color:var(--ds-text-muted);">
        <span>&copy; ${now.getFullYear()} ${esc(academyName)}. All rights reserved.</span>
        <span>Created by <strong style="color:var(--ds-text);">MOYLOXOR SYNDICATE</strong> &bull; Grandmaster Standard</span>
      </div>
    </div>
  `;

  // --- Event Bindings ---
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
  if (teamPill) teamPill.onclick = () => openUserSessionHistoryModal(store);

  const velSelect = container.querySelector('#NCU-vel-year');
  const velHost = container.querySelector('#NCU-vel-chart-host');
  const velKpis = container.querySelector('#NCU-vel-kpis');
  if (velSelect && velHost && velKpis) {
    velSelect.onchange = (e) => {
      selectedYear = Number(e.target.value) || now.getFullYear();
      const s = getYearVelocityStats(selectedYear);
      velHost.innerHTML = renderVelocityChartSvg(selectedYear);
      velKpis.innerHTML = `
        <div>
          <div style="font-size:18px;font-weight:800;color:var(--ds-text);">${formatCompactMoney(s.yrRevenue)}</div>
          <div style="font-size:11px;color:var(--ds-text-muted);">${selectedYear} Revenue (${s.yrOrders.length} bills)</div>
        </div>
        <div>
          <div style="font-size:18px;font-weight:800;color:#10b981;">${s.yrRate}%</div>
          <div style="font-size:11px;color:#10b981;font-weight:600;">Collection Rate</div>
        </div>
        <div>
          <div style="font-size:18px;font-weight:800;color:var(--ds-text);">${formatCompactMoney(last30Revenue)}</div>
          <div style="font-size:11px;color:var(--ds-text-muted);">Last 30 Days (${last30Orders.length} bills)</div>
        </div>
      `;
    };
  }

  const metricSelect = container.querySelector('#NCU-6m-metric');
  const chart6mHost = container.querySelector('#NCU-6m-chart-host');
  if (metricSelect && chart6mHost) {
    metricSelect.onchange = (e) => {
      chart6mHost.innerHTML = render6MonthSvg(e.target.value);
    };
  }

  container.querySelectorAll('.NCU-activity-row, .NCU-order-row').forEach(row => {
    row.onclick = () => {
      const id = row.getAttribute('data-order-id');
      const ord = orders.find(o => o.id === id);
      if (ord) openInvoiceModal(ord, store);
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
    qaPrint.onclick = () => {
      const html = generateStockValuationReportHtml(store);
      openReportModal('Academy & Inventory Valuation Audit', html, 'NCU-Valuation-Audit');
    };
  }

  const qaBin = container.querySelector('#NCU-qa-bin-btn');
  if (qaBin) {
    qaBin.onclick = () => openRecycleBinModal(store, () => renderDashboard(container, store, onNavigate));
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
      eloRes.textContent = `Delta: ${delta >= 0 ? '+' : ''}${delta} | New Rating: ${newRating}`;
      eloRes.style.color = delta >= 0 ? '#10b981' : '#ef4444';
    }
  };
  if (eloBtn) eloBtn.onclick = updateEloCalc;
  updateEloCalc();

  // Mount Important Class & Branch Schedule Calendar
  const calHost = container.querySelector('#NCU-class-calendar-root');
  if (calHost) mountClassScheduleCalendar(calHost, store, onNavigate);

  // Mount Interactive 3D Academy Campus (0ms sync when preloaded, zero skeleton flash)
  try {
    if (_campus3DTeardown) { _campus3DTeardown(); _campus3DTeardown = null; }
    if (_warehouse3DTeardown) { try { _warehouse3DTeardown(); } catch (_) {} _warehouse3DTeardown = null; }
    const campusRoot = container.querySelector('#campus3d-root');
    if (campusRoot) {
      if (_campus3dMod && typeof _campus3dMod.mountCampus3D === 'function') {
        _campus3DTeardown = _campus3dMod.mountCampus3D(campusRoot, store, onNavigate);
      } else {
        preloadCampus3D().then((m) => {
          if (!m || !campusRoot.isConnected) return;
          if (_campus3DTeardown) { try { _campus3DTeardown(); } catch (_) {} }
          _campus3DTeardown = m.mountCampus3D(campusRoot, store, onNavigate);
        });
      }
    }
  } catch (err) {
    console.warn('[Dashboard] Campus 3D initialization notice:', err);
  }
}

if (typeof window !== 'undefined') {
  window.__unmountDashboard3D = unmountDashboard3D;
}

/**
 * Unmount and teardown 3D Campus scene
 */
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
