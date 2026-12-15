// ==========================================================================
// NINTAVUR CHESS UNION — SUPER ADMIN EXPENSES & NET CASH BALANCE LEDGER
// Strictly visible & accessible to Super Admins only.
// Automatically deducts logged Expenses from real Earned Money.
// ==========================================================================
import { escapeHtml, formatCurrency, showToast } from '../utils/helpers.js';
import { Icon, renderPageHeader, renderEmptyState } from '../utils/uiSystem.js';

const EXPENSE_CATEGORIES = [
  'Equipment & Chess Boards',
  'Rent & Utilities',
  'Tournament & Events',
  'Refreshments & Hospitality',
  'Printing & Stationery',
  'Coach & Staff',
  'Travel & Transport',
  'Marketing & Media',
  'Maintenance & Repairs',
  'Other'
];

let expSearch = '';
let expMonthFilter = 'ALL';
let expCategoryFilter = 'ALL';
let editingExpenseId = null;

function isCurrentUserSuperAdmin(store) {
  if (!store?.currentUser) return false;
  if (store.isBranchAdmin?.() || store.isStudent?.() || store.isCoach?.() || store.isViewer?.()) return false;
  const role = String(store.currentUser.role || '').toLowerCase().trim();
  return ['admin', 'super_admin', 'master_owner', 'primary_owner', 'root'].includes(role) || Boolean(store.isSuperAdmin?.(store.currentUser.email));
}

function computeEarnedMoney(store, monthFilter = 'ALL') {
  const orders = (Array.isArray(store.orders) ? store.orders : []).filter(o => o && o.paymentStatus !== 'Refunded');
  const customers = Array.isArray(store.customers) ? store.customers : [];

  let earnedFromOrders = 0;
  const orderFeeKeys = new Set();

  orders.forEach(o => {
    const dt = String(o.date || o.createdAt || '').slice(0, 7);
    if (monthFilter !== 'ALL' && dt !== monthFilter) return;
    const paid = o.paidAmount !== undefined && o.paidAmount !== null
      ? Number(o.paidAmount)
      : Number(o.grandTotal ?? o.total ?? o.amount ?? 0);
    if (Number.isFinite(paid) && paid > 0) earnedFromOrders += paid;
    if (o.customerId && dt) orderFeeKeys.add(`${String(o.customerId)}__${dt}`);
    if (o.studentId && dt) orderFeeKeys.add(`${String(o.studentId)}__${dt}`);
  });

  // Also include any direct student monthly fee payments marked Paid that don't have a duplicate order
  let earnedFromDirectFees = 0;
  customers.forEach(s => {
    if (!s || !Array.isArray(s.feePayments)) return;
    s.feePayments.forEach(fp => {
      if (!fp || String(fp.status || '').toLowerCase() !== 'paid') return;
      if (String(fp.id || '').startsWith('mfee-seed-')) return;
      const ym = String(fp.month || String(fp.date || '').slice(0, 7));
      if (monthFilter !== 'ALL' && ym !== monthFilter) return;
      if (fp.orderId && orders.some(o => String(o.id) === String(fp.orderId))) return;
      if (orderFeeKeys.has(`${String(s.id)}__${ym}`)) return;
      const amt = Number(fp.amount) || 0;
      if (amt > 0) earnedFromDirectFees += amt;
    });
  });

  return Math.round((earnedFromOrders + earnedFromDirectFees) * 100) / 100;
}

export function renderExpensesView(container, store) {
  if (!isCurrentUserSuperAdmin(store)) {
    container.innerHTML = `
      <div class="ds-page">
        <div class="ds-card" style="padding:42px;text-align:center;">
          ${renderEmptyState({
            icon: 'lock',
            title: 'Super Admin Access Only',
            description: 'The Academy Expenses & Net Balance ledger is restricted strictly to Super Administrators.'
          })}
        </div>
      </div>
    `;
    return;
  }

  const cur = store.settings?.currency || 'LKR';
  const todayIso = new Date().toISOString().slice(0, 10);
  const curYM = todayIso.slice(0, 7);
  const allExpenses = (Array.isArray(store.expenses) ? store.expenses : [])
    .filter(Boolean)
    .sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));

  const availableMonths = Array.from(new Set([
    curYM,
    ...allExpenses.map(e => String(e.month || String(e.date || '').slice(0, 7))).filter(m => /^\d{4}-\d{2}$/.test(m))
  ])).sort((a, b) => b.localeCompare(a));

  const totalEarnedAll = computeEarnedMoney(store, 'ALL');
  const totalExpensesAll = allExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const netBalanceAll = totalEarnedAll - totalExpensesAll;

  const activeEarned = computeEarnedMoney(store, expMonthFilter);
  const q = expSearch.trim().toLowerCase();
  const filteredExpenses = allExpenses.filter(e => {
    const ym = String(e.month || String(e.date || '').slice(0, 7));
    if (expMonthFilter !== 'ALL' && ym !== expMonthFilter) return false;
    if (expCategoryFilter !== 'ALL' && e.category !== expCategoryFilter) return false;
    if (!q) return true;
    return [e.title, e.category, e.paymentMethod, e.note, e.createdBy]
      .some(v => String(v || '').toLowerCase().includes(q));
  });
  const activeExpensesTotal = filteredExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const activeNetBalance = activeEarned - activeExpensesTotal;

  const editObj = editingExpenseId ? allExpenses.find(e => String(e.id) === String(editingExpenseId)) : null;

  container.innerHTML = `
    <div class="ds-page" style="display:flex;flex-direction:column;gap:16px;">
      <style>
        .ncu-exp-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .ncu-exp-layout {
          display: grid;
          grid-template-columns: minmax(290px, 370px) minmax(0, 1fr);
          gap: 16px;
          align-items: start;
        }
        .ncu-exp-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        .ncu-exp-table th {
          text-align: left;
          padding: 9px 10px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--ds-text-muted);
          border-bottom: 1px solid var(--ds-border);
          white-space: nowrap;
        }
        .ncu-exp-table td {
          padding: 10px;
          border-bottom: 1px solid var(--ds-border);
          color: var(--ds-text);
          vertical-align: middle;
        }
        @media (max-width: 960px) {
          .ncu-exp-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          .ncu-exp-layout { grid-template-columns: 1fr; }
        }
      </style>

      ${renderPageHeader({
        title: 'Academy Expenses & Net Balance',
        description: 'Super Admin ledger — manually add expenses & costs automatically deducted from Earned Money.',
        breadcrumbs: ['Main', 'Super Admin', 'Expenses'],
        actionsHtml: `
          <span class="ds-badge danger" style="font-size:11px;">🔒 Super Admin Only</span>
          <button type="button" id="exp-export-csv-btn" class="ds-btn ds-btn-secondary ds-btn-sm">
            ${Icon('download', { size: 14 })}<span>Export CSV</span>
          </button>
        `
      })}

      <!-- KPI Strip: Earned Money − Expenses = Net Remaining Balance -->
      <div class="ncu-exp-kpi-grid">
        <div class="ds-card" style="padding:14px 16px;border-left:4px solid #16a34a;">
          <div class="ds-caption" style="font-weight:700;">Total Earned Money (${expMonthFilter === 'ALL' ? 'All Time' : escapeHtml(expMonthFilter)})</div>
          <div class="ds-num" style="font-size:22px;font-weight:900;color:#16a34a;margin-top:4px;">${escapeHtml(formatCurrency(activeEarned, cur))}</div>
          <div class="ds-caption" style="margin-top:2px;">All-Time: ${escapeHtml(formatCurrency(totalEarnedAll, cur))}</div>
        </div>

        <div class="ds-card" style="padding:14px 16px;border-left:4px solid #dc2626;">
          <div class="ds-caption" style="font-weight:700;">Total Expenses Deducted</div>
          <div class="ds-num" style="font-size:22px;font-weight:900;color:#dc2626;margin-top:4px;">− ${escapeHtml(formatCurrency(activeExpensesTotal, cur))}</div>
          <div class="ds-caption" style="margin-top:2px;">${filteredExpenses.length} ${filteredExpenses.length === 1 ? 'item' : 'items'} · All-Time: ${escapeHtml(formatCurrency(totalExpensesAll, cur))}</div>
        </div>

        <div class="ds-card" style="padding:14px 16px;border-left:4px solid ${activeNetBalance >= 0 ? '#2563eb' : '#dc2626'};background:${activeNetBalance >= 0 ? 'linear-gradient(135deg,rgba(37,99,235,0.08),rgba(16,185,129,0.06))' : 'rgba(220,38,38,0.08)'};">
          <div class="ds-caption" style="font-weight:800;">Net Remaining Balance</div>
          <div class="ds-num" style="font-size:23px;font-weight:900;color:${activeNetBalance >= 0 ? 'var(--ds-accent)' : '#dc2626'};margin-top:4px;">${escapeHtml(formatCurrency(activeNetBalance, cur))}</div>
          <div class="ds-caption" style="margin-top:2px;">Earned Money − Expenses</div>
        </div>

        <div class="ds-card" style="padding:14px 16px;">
          <div class="ds-caption" style="font-weight:700;">All-Time Net Cash</div>
          <div class="ds-num" style="font-size:22px;font-weight:900;color:${netBalanceAll >= 0 ? '#059669' : '#dc2626'};margin-top:4px;">${escapeHtml(formatCurrency(netBalanceAll, cur))}</div>
          <div class="ds-caption" style="margin-top:2px;">${allExpenses.length} total expenses logged</div>
        </div>
      </div>

      <div class="ncu-exp-layout">
        <!-- Left: Add / Edit Expense Form -->
        <section class="ds-card" style="padding:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <div>
              <h2 style="margin:0;font-size:16px;font-weight:900;color:var(--ds-text);">${editObj ? 'Edit Expense' : '+ Add New Expense'}</h2>
              <p class="ds-caption" style="margin:2px 0 0;">Deducted immediately from Earned Money.</p>
            </div>
            ${editObj ? `<button type="button" id="exp-cancel-edit" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>` : ''}
          </div>

          <form id="exp-add-form" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Item / Expense Description *</label>
              <input id="exp-title" type="text" class="ds-input" required value="${escapeHtml(editObj?.title || '')}" placeholder="e.g., Chess Clocks, Hall Rent, Refreshments..." />
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Price / Amount (${escapeHtml(cur)}) *</label>
                <input id="exp-amount" type="number" class="ds-input ds-num" required min="1" step="any" value="${editObj ? Number(editObj.amount) : ''}" placeholder="e.g., 2500" />
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Date *</label>
                <input id="exp-date" type="date" class="ds-input" required value="${escapeHtml(editObj?.date || todayIso)}" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Category</label>
                <select id="exp-category" class="ds-select">
                  ${EXPENSE_CATEGORIES.map(cat => `<option value="${escapeHtml(cat)}" ${(editObj?.category || 'Equipment & Chess Boards') === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Payment Method</label>
                <select id="exp-method" class="ds-select">
                  ${['Cash', 'Bank Transfer', 'Card', 'Other'].map(m => `<option value="${m}" ${(editObj?.paymentMethod || 'Cash') === m ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </div>
            </div>

            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Note / Receipt Ref (Optional)</label>
              <textarea id="exp-note" class="ds-textarea" rows="2" placeholder="Vendor name, bill number, or remarks...">${escapeHtml(editObj?.note || '')}</textarea>
            </div>

            <button type="submit" class="ds-btn ds-btn-primary" style="min-height:44px;font-weight:800;justify-content:center;background:#dc2626;border-color:#dc2626;">
              ${Icon(editObj ? 'check' : 'plus', { size: 16 })}<span>${editObj ? 'Update Expense' : 'Add Expense & Deduct'}</span>
            </button>
          </form>
        </section>

        <!-- Right: Expenses History Ledger -->
        <section class="ds-card" style="padding:18px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h2 style="margin:0;font-size:16px;font-weight:900;color:var(--ds-text);">Expenses Ledger (${filteredExpenses.length})</h2>
              <p class="ds-caption" style="margin:2px 0 0;">All manually recorded academy expenses.</p>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <input type="text" id="exp-search" class="ds-input" value="${escapeHtml(expSearch)}" placeholder="Search item, note..." style="width:160px;height:34px;font-size:12px;" />
              <select id="exp-month-filter" class="ds-select" style="width:auto;height:34px;font-size:12px;">
                <option value="ALL" ${expMonthFilter === 'ALL' ? 'selected' : ''}>All Months</option>
                ${availableMonths.map(m => `<option value="${m}" ${expMonthFilter === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
              <select id="exp-cat-filter" class="ds-select" style="width:auto;height:34px;font-size:12px;">
                <option value="ALL" ${expCategoryFilter === 'ALL' ? 'selected' : ''}>All Categories</option>
                ${EXPENSE_CATEGORIES.map(c => `<option value="${escapeHtml(c)}" ${expCategoryFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
          </div>

          ${filteredExpenses.length === 0 ? `
            <div style="padding:32px;text-align:center;border-radius:14px;background:var(--ds-surface-2);color:var(--ds-text-muted);font-size:13px;">
              No expenses recorded yet for this filter. Add an item on the left to deduct it from Earned Money.
            </div>
          ` : `
            <div style="overflow-x:auto;">
              <table class="ncu-exp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Item / Description</th>
                    <th>Category</th>
                    <th>Method</th>
                    <th style="text-align:right;">Amount</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredExpenses.map(e => `
                    <tr>
                      <td class="ds-num ds-caption" style="white-space:nowrap;">${escapeHtml(e.date || '—')}</td>
                      <td>
                        <div style="font-weight:800;color:var(--ds-text);">${escapeHtml(e.title)}</div>
                        ${e.note ? `<div class="ds-caption">${escapeHtml(e.note)}</div>` : ''}
                      </td>
                      <td><span class="ds-badge neutral" style="font-size:11px;">${escapeHtml(e.category || 'Other')}</span></td>
                      <td class="ds-caption">${escapeHtml(e.paymentMethod || 'Cash')}</td>
                      <td class="ds-num" style="text-align:right;font-weight:900;color:#dc2626;white-space:nowrap;">− ${escapeHtml(formatCurrency(Number(e.amount) || 0, cur))}</td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button type="button" class="ds-btn ds-btn-ghost ds-btn-icon exp-edit-btn" data-id="${escapeHtml(e.id)}" title="Edit">${Icon('edit', { size: 14 })}</button>
                        <button type="button" class="ds-btn ds-btn-ghost ds-btn-icon exp-del-btn" data-id="${escapeHtml(e.id)}" title="Delete" style="color:#dc2626;">${Icon('trash', { size: 14 })}</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </section>
      </div>
    </div>
  `;

  container.querySelector('#exp-add-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = container.querySelector('#exp-title')?.value?.trim();
    const amount = Number(container.querySelector('#exp-amount')?.value);
    const date = container.querySelector('#exp-date')?.value || todayIso;
    const category = container.querySelector('#exp-category')?.value || 'Other';
    const paymentMethod = container.querySelector('#exp-method')?.value || 'Cash';
    const note = container.querySelector('#exp-note')?.value?.trim() || '';
    if (!title || !(amount > 0)) {
      return showToast('Enter a valid item description and price.', 'error');
    }
    const saved = store.saveExpense?.({
      id: editObj?.id,
      title,
      amount,
      date,
      category,
      paymentMethod,
      note
    });
    if (saved) {
      editingExpenseId = null;
      showToast(`${editObj ? 'Updated' : 'Added'} expense "${saved.title}" (− ${formatCurrency(saved.amount, cur)}).`, 'success');
      renderExpensesView(container, store);
    }
  });

  container.querySelector('#exp-cancel-edit')?.addEventListener('click', () => {
    editingExpenseId = null;
    renderExpensesView(container, store);
  });

  container.querySelectorAll('.exp-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      editingExpenseId = btn.dataset.id;
      renderExpensesView(container, store);
      container.querySelector('#exp-title')?.focus();
    });
  });

  container.querySelectorAll('.exp-del-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = allExpenses.find(x => String(x.id) === String(btn.dataset.id));
      if (!target) return;
      if (!confirm(`Delete expense "${target.title}" (${formatCurrency(target.amount, cur)})?`)) return;
      if (store.deleteExpense?.(target.id)) {
        if (editingExpenseId === target.id) editingExpenseId = null;
        showToast(`Deleted expense "${target.title}".`, 'info');
        renderExpensesView(container, store);
      }
    });
  });

  container.querySelector('#exp-search')?.addEventListener('input', (e) => {
    expSearch = e.target.value || '';
    renderExpensesView(container, store);
    const inp = container.querySelector('#exp-search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(expSearch.length, expSearch.length); } catch (_) {} }
  });
  container.querySelector('#exp-month-filter')?.addEventListener('change', (e) => {
    expMonthFilter = e.target.value || 'ALL';
    renderExpensesView(container, store);
  });
  container.querySelector('#exp-cat-filter')?.addEventListener('change', (e) => {
    expCategoryFilter = e.target.value || 'ALL';
    renderExpensesView(container, store);
  });

  container.querySelector('#exp-export-csv-btn')?.addEventListener('click', () => {
    const rows = [['Date', 'Item', 'Category', 'Method', 'Amount', 'Note', 'Recorded By']];
    filteredExpenses.forEach(e => rows.push([e.date, e.title, e.category, e.paymentMethod, e.amount, e.note || '', e.createdBy || '']));
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ncu-expenses-${expMonthFilter}.csv`;
    a.click();
    showToast(`Exported ${filteredExpenses.length} expenses.`, 'success');
  });
}
