// ==========================================================================
// CCTV STOCK SYSTEM - PURCHASE & SALES HISTORY (EXACT REFERENCE DESIGN)
// ==========================================================================

import { formatCurrency, formatDate, showToast } from '../utils/helpers.js';
import { openInvoiceModal } from './InvoiceModal.js';
import { openEditInvoiceModal } from './EditInvoiceModal.js';
import { getWhatsAppIconSvg, buildInvoiceWhatsAppMessage, dispatchWhatsApp } from '../utils/whatsappHelper.js';

export function renderSales(container, store, switchTab = null) {
  let statusFilter = 'all'; // 'all' | 'Paid' | 'Pending' | 'Refunded'
  let searchQuery = '';
  let sortField = 'date'; // 'number' | 'date' | 'customer' | 'paymentMethod' | 'status' | 'total'
  let sortDirection = 'desc'; // 'asc' | 'desc'

  function getSortedAndFilteredOrders() {
    const filtered = store.orders.filter(order => {
      const matchStatus = statusFilter === 'all'
        ? true
        : statusFilter === 'Pending'
          ? (order.paymentStatus !== 'Paid' && order.paymentStatus !== 'Refunded')
          : order.paymentStatus === statusFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || 
        order.invoiceNumber.toLowerCase().includes(q) ||
        (order.customer && order.customer.name && order.customer.name.toLowerCase().includes(q)) ||
        (order.customer && order.customer.phone && order.customer.phone.toLowerCase().includes(q));
      return matchStatus && matchSearch;
    });

    return filtered.sort((a, b) => {
      let res = 0;
      if (sortField === 'number') {
        res = (a.invoiceNumber || '').localeCompare(b.invoiceNumber || '', undefined, { numeric: true, sensitivity: 'base' });
      } else if (sortField === 'date') {
        const timeA = new Date(a.date || a.createdAt || 0).getTime() || 0;
        const timeB = new Date(b.date || b.createdAt || 0).getTime() || 0;
        res = timeA - timeB;
      } else if (sortField === 'customer') {
        const nameA = (a.customer?.name || 'Walk-in Customer').toLowerCase();
        const nameB = (b.customer?.name || 'Walk-in Customer').toLowerCase();
        res = nameA.localeCompare(nameB);
      } else if (sortField === 'paymentMethod') {
        const mtdA = (a.paymentMethod || 'Cash').toLowerCase();
        const mtdB = (b.paymentMethod || 'Cash').toLowerCase();
        res = mtdA.localeCompare(mtdB);
      } else if (sortField === 'status') {
        const stA = (a.paymentStatus || '').toLowerCase();
        const stB = (b.paymentStatus || '').toLowerCase();
        res = stA.localeCompare(stB);
      } else if (sortField === 'total') {
        const totA = Number(a.grandTotal) || 0;
        const totB = Number(b.grandTotal) || 0;
        res = totA - totB;
      }
      return sortDirection === 'asc' ? res : -res;
    });
  }

  function renderSortHeader(label, field, extraStyle = '') {
    const isActive = sortField === field;
    const arrowIcon = isActive
      ? (sortDirection === 'asc' 
          ? `<span style="display:inline-flex; align-items:center; justify-content:center; color:#1d68f0; font-size:10px; font-weight:800; margin-left:3px;">▲</span>` 
          : `<span style="display:inline-flex; align-items:center; justify-content:center; color:#1d68f0; font-size:10px; font-weight:800; margin-left:3px;">▼</span>`)
      : `<span style="display:inline-flex; align-items:center; justify-content:center; color:#94a3b8; font-size:9px; font-weight:700; opacity:0.6; margin-left:3px;">▲▼</span>`;

    const isRight = extraStyle.includes('text-align: right') || extraStyle.includes('text-align:right');
    const isCenter = extraStyle.includes('text-align: center') || extraStyle.includes('text-align:center');
    const justify = isRight ? 'flex-end' : (isCenter ? 'center' : 'flex-start');

    return `
      <th class="sortable-sales-th" data-sort="${field}" style="cursor: pointer; user-select: none; transition: background 0.15s ease; white-space: nowrap; ${extraStyle}" title="Sort by ${label} (${isActive ? (sortDirection === 'asc' ? 'Ascending - Click for Descending' : 'Descending - Click for Ascending') : 'Click to Sort'})">
        <div style="display: inline-flex; align-items: center; gap: 4px; width: 100%; justify-content: ${justify}; white-space: nowrap;">
          <span style="${isActive ? 'color: #1d68f0; font-weight: 800;' : ''}">${label}</span>
          ${arrowIcon}
        </div>
      </th>
    `;
  }

  function render() {
    const curr = store.settings.currencySymbol || 'Rs.';
    const filtered = getSortedAndFilteredOrders();

    const totalOrdersCount = store.orders.length;
    const paidOrders = store.orders.filter(o => o.paymentStatus === 'Paid');
    const pendingOrders = store.orders.filter(o => o.paymentStatus !== 'Paid' && o.paymentStatus !== 'Refunded');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.grandTotal, 0);
    const totalRefunded = store.orders.filter(o => o.paymentStatus === 'Refunded').reduce((sum, o) => sum + o.grandTotal, 0);
    const avgOrderValue = paidOrders.length > 0 ? (totalRevenue / paidOrders.length) : 0;

    container.innerHTML = `
      <div class="sales-view-wrap">
        <style>
          .sales-view-wrap .erp-table {
            width: 100% !important;
            table-layout: fixed !important;
            font-size: 11.5px !important;
          }
          .sales-view-wrap .erp-table th {
            padding: 6px 6px !important;
            font-size: 10px !important;
            letter-spacing: 0.2px !important;
            white-space: nowrap !important;
          }
          .sales-view-wrap .erp-table td {
            padding: 5px 6px !important;
            font-size: 11.5px !important;
            vertical-align: middle !important;
            white-space: nowrap !important;
          }
          @media (min-width: 769px) {
            .sales-view-wrap .table-scroll-wrap {
              overflow-x: hidden !important;
              width: 100% !important;
            }
          }
          .sales-view-wrap .erp-table-act-btn {
            width: 22px !important;
            height: 22px !important;
            min-width: 22px !important;
            min-height: 22px !important;
            border-radius: 4px !important;
            padding: 0 !important;
          }
          .sales-view-wrap .erp-table-act-btn svg {
            width: 11px !important;
            height: 11px !important;
          }
        </style>
        <!-- Page Title Row Matching Reference CCTV Design -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, #1d68f0, #1e40af); color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(29, 104, 240, 0.35); flex-shrink: 0;" class="page-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>
            </div>
            <div>
              <h2 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 0.15rem;">Purchase History & Invoices</h2>
              <p style="font-size: 0.82rem; color: #64748b;">All historical invoices, frozen price records & audit trails with 1-click print.</p>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <button id="create-new-invoice-pos-btn" class="erp-btn erp-btn-primary" style="gap: 0.45rem; font-weight: 700; padding: 0.55rem 1.15rem; background: linear-gradient(135deg, #1d68f0 0%, #2563eb 100%); box-shadow: 0 4px 12px rgba(29, 104, 240, 0.3); border: none;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>Create Invoice (Shop POS)</span>
            </button>
            <button id="export-history-csv-btn" class="erp-btn erp-btn-outline" style="gap: 0.4rem; color: #334155; border-color: #cbd5e1;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Export Invoices CSV
            </button>
          </div>
        </div>

        <!-- 4 Creative Metric KPI Cards with Background Graphics & Executive Credit Card Style -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; margin-bottom: 1.5rem;">
          <!-- KPI 1: Total Invoices (SILVER PLATINUM CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-silver" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #2563eb; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              </div>
              <span style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 3px 8px; border-radius: 20px; background: #f1f5f9; color: #2563eb; border: 1px solid #e2e8f0;">
                Sales Ledger
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.6rem; position: relative; z-index: 2;">
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Total Invoices</div>
              <div style="font-size: 2rem; font-weight: 900; color: #0f172a; line-height: 1.15; margin: 0.2rem 0; font-family: 'Inter', system-ui, sans-serif;">${totalOrdersCount}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: #10b981; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                <span>Transactions Recorded &amp; Frozen</span>
              </div>
            </div>
          </div>

          <!-- KPI 2: Total Settled Value (NINTAVUR CHESS UNION) -->
          <div class="erp-card kpi-card-creative" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: var(--ds-surface, #ffffff); border: 1px solid var(--ds-border, #e2e8f0); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #0f172a; color: #ffffff; display: flex; align-items: center; justify-content: center;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
              </div>
              <span style="font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 3px 8px; border-radius: 20px; background: var(--ds-surface-2, #f1f5f9); color: var(--ds-text, #0f172a); border: 1px solid var(--ds-border, #e2e8f0);">
                Nintavur Chess Union
              </span>
            </div>
            <div style="margin-top: 0.6rem;">
              <div style="font-size: 0.76rem; color: var(--ds-text-muted, #64748b); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Total Settled Value</div>
              <div class="card-kpi-amount" style="font-size: 1.85rem; font-weight: 900; color: var(--ds-text, #0f172a); line-height: 1.15; margin: 0.2rem 0;">Rs. ${totalRevenue.toLocaleString()}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: #10b981; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                <span>Paid Revenue · NINTAVUR CHESS UNION</span>
              </div>
            </div>
          </div>

          <!-- KPI 3: Average Ticket (BURGUNDY RED & GOLD CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-red" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: #7c3aed; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
              </div>
              <span style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 3px 8px; border-radius: 20px; background: #f5f3ff; color: #7c3aed; border: 1px solid #ede9fe;">
                Ticket Average
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.6rem; position: relative; z-index: 2;">
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Avg Invoice Value</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: #0f172a; line-height: 1.15; margin: 0.2rem 0; font-family: 'Inter', system-ui, sans-serif;">Rs. ${Math.round(avgOrderValue).toLocaleString()}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: #7c3aed; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #7c3aed; display: inline-block;"></span>
                <span>Per Sales Transaction</span>
              </div>
            </div>
          </div>

          <!-- KPI 4: Refunded / Void (EMERALD GREEN & GOLD CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-green" style="position: relative; overflow: hidden; padding: 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid ${totalRefunded > 0 ? '#fca5a5' : '#e2e8f0'}; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 44px; height: 44px; border-radius: 12px; background: ${totalRefunded > 0 ? '#ef4444' : '#64748b'}; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              </div>
              <span style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 3px 8px; border-radius: 20px; background: ${totalRefunded > 0 ? '#fef2f2' : '#f8fafc'}; color: ${totalRefunded > 0 ? '#ef4444' : '#64748b'}; border: 1px solid ${totalRefunded > 0 ? '#fecaca' : '#e2e8f0'};">
                Audit &amp; Voids
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.6rem; position: relative; z-index: 2;">
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Refunded Value</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: ${totalRefunded > 0 ? '#ef4444' : '#0f172a'}; line-height: 1.15; margin: 0.2rem 0; font-family: 'Inter', system-ui, sans-serif;">Rs. ${totalRefunded.toLocaleString()}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.75rem; color: ${totalRefunded > 0 ? '#ef4444' : '#64748b'}; font-weight: 700;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: ${totalRefunded > 0 ? '#ef4444' : '#94a3b8'}; display: inline-block;"></span>
                <span>Stock Restored &amp; Reconciled</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Filters & Search Card -->
        <div class="erp-card" style="padding: 1rem 1.25rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div style="display: inline-flex; align-items: center; background: #f1f5fa; padding: 4px; border-radius: 12px; gap: 4px; border: 1px solid #e2e8f0; flex-wrap: wrap;">
            <button class="status-filter-btn" data-status="all" style="padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s ease; ${statusFilter === 'all' ? 'background: #0b1428; color: #ffffff; box-shadow: 0 2px 6px rgba(11,20,40,0.25);' : 'background: transparent; color: #475569;'}">
              All Invoices (${store.orders.length})
            </button>
            <button class="status-filter-btn" data-status="Paid" style="padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s ease; ${statusFilter === 'Paid' ? 'background: #10b981; color: #ffffff; box-shadow: 0 2px 6px rgba(16,185,129,0.25);' : 'background: transparent; color: #475569;'}">
              Completed / Paid (${paidOrders.length})
            </button>
            <button class="status-filter-btn" data-status="Pending" style="padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s ease; ${statusFilter === 'Pending' ? 'background: #f59e0b; color: #ffffff; box-shadow: 0 2px 6px rgba(245,158,11,0.25);' : 'background: transparent; color: #475569;'}">
              Pending / Due (${pendingOrders.length})
            </button>
            <button class="status-filter-btn" data-status="Refunded" style="padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s ease; ${statusFilter === 'Refunded' ? 'background: #ef4444; color: #ffffff; box-shadow: 0 2px 6px rgba(239,68,68,0.25);' : 'background: transparent; color: #475569;'}">
              Refunded
            </button>
          </div>

          <!-- Search Bar -->
          <div style="position: relative; width: 100%; max-width: 320px;">
            <input type="text" id="sales-search-input" class="erp-input" placeholder="Search Invoice #, Customer, Phone..." value="${searchQuery}" style="padding-left: 2rem; border-radius: 8px;" />
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%);"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            ${searchQuery ? `<button id="clear-sales-search" style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer;">Close</button>` : ''}
          </div>
        </div>

        <!-- Invoices Table Card -->
        <div class="erp-card" style="padding: 0; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div class="table-scroll-wrap" style="border: none; border-radius: 0; width: 100%; overflow-x: auto;">
            <table class="erp-table" style="table-layout: fixed; width: 100%; min-width: 920px;">
              <thead>
                <tr>
                  ${renderSortHeader('Invoice #', 'number', 'width: 11%;')}
                  ${renderSortHeader('Date', 'date', 'width: 10%;')}
                  ${renderSortHeader('Customer / Recipient', 'customer', 'width: 18%;')}
                  <th class="col-items-summary" style="width: 16%;">Items Summary</th>
                  ${renderSortHeader('Payment', 'paymentMethod', 'width: 10%;')}
                  ${renderSortHeader('Status', 'status', 'width: 8%; text-align: center;')}
                  ${renderSortHeader('Total Amount', 'total', 'width: 11%; text-align: right;')}
                  <th style="width: 16%; min-width: 160px; text-align: right; padding-right: 14px;">Action</th>
                </tr>
              </thead>
              <tbody id="sales-table-body">
                ${renderSalesRowsHtml(filtered)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    attachEvents();
  }

  function renderSalesRowsHtml(ordersList) {
    if (ordersList.length === 0) {
      return `
        <tr>
          <td colspan="8" style="text-align: center; padding: 2.5rem; color: #94a3b8; font-size: 13px;">
            No invoices found matching your criteria.
          </td>
        </tr>
      `;
    }

    return ordersList.map(order => {
      const isPaid = order.paymentStatus === 'Paid';
      return `
        <tr>
          <td style="overflow: hidden; text-overflow: ellipsis;">
            <button type="button" class="inv-preview-link" data-id="${order.id}" title="Click to preview Invoice ${order.invoiceNumber}" style="background: none; border: none; padding: 0; margin: 0; font-family: monospace; font-weight: 800; color: #1d68f0; font-size: 11.5px; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; overflow: hidden; text-overflow: ellipsis; display: block; max-width: 100%; text-align: left;">
              ${order.invoiceNumber}
            </button>
          </td>
          <td style="font-size: 11.5px; color: #475569; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${formatDate(order.date)}
          </td>
          <td style="overflow: hidden; text-overflow: ellipsis;">
            <div style="font-weight: 600; color: #0f172a; font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${order.customer ? order.customer.name : 'Walk-in Customer'}">
              ${order.customer ? order.customer.name : 'Walk-in Customer'}
            </div>
            <div style="font-size: 9.5px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${order.customer?.phone || 'No phone'}${order.customer?.model ? ' · ' + order.customer.model : ''}
            </div>
          </td>
          <td class="col-items-summary" style="overflow: hidden; text-overflow: ellipsis;">
            <div style="display: flex; align-items: center; gap: 4px; white-space: nowrap; overflow: hidden;">
              <span style="font-size: 11px; color: #334155; overflow: hidden; text-overflow: ellipsis; max-width: 120px;" title="${order.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}">
                ${order.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}
              </span>
              <span style="font-size: 9.5px; color: #64748b; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; flex-shrink: 0;">
                ${order.items.length} itm
              </span>
            </div>
          </td>
          <td style="overflow: hidden; text-overflow: ellipsis;">
            ${(() => {
              const method = (order.paymentMethod || 'Cash').toLowerCase();
              if (method.includes('bank')) {
                return `<span class="erp-pill-badge" style="display: inline-flex; align-items: center; gap: 4px; background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; font-weight: 600; padding: 1px 6px; border-radius: 4px; font-size: 9.5px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="21" x2="21" y2="21"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="3 10 12 3 21 10"/><line x1="5" y1="10" x2="5" y2="21"/><line x1="19" y1="10" x2="19" y2="21"/><line x1="10" y1="10" x2="10" y2="21"/><line x1="14" y1="10" x2="14" y2="21"/></svg>Bank</span>`;
              } else if (method.includes('card')) {
                return `<span class="erp-pill-badge" style="display: inline-flex; align-items: center; gap: 4px; background: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe; font-weight: 600; padding: 1px 6px; border-radius: 4px; font-size: 9.5px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>Card</span>`;
              } else if (method.includes('cheque') || method.includes('online')) {
                return `<span class="erp-pill-badge" style="display: inline-flex; align-items: center; gap: 4px; background: #fefce8; color: #854d0e; border: 1px solid #fde047; font-weight: 600; padding: 1px 6px; border-radius: 4px; font-size: 9.5px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>${order.paymentMethod || 'Cheque'}</span>`;
              }
              return `<span class="erp-pill-badge" style="display: inline-flex; align-items: center; gap: 4px; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; font-weight: 600; padding: 1px 6px; border-radius: 4px; font-size: 9.5px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><line x1="6" y1="12" x2="6.01" y2="12"/><line x1="18" y1="12" x2="18.01" y2="12"/></svg>Cash</span>`;
            })()}
          </td>
          <td style="text-align: center; white-space: nowrap;">
            ${(() => {
              if (order.paymentStatus === 'Paid') {
                return `<span class="erp-pill-badge badge-completed" style="font-size: 9.5px; padding: 1px 5px;"><span style="width: 5px; height: 5px; border-radius: 50%; background: #10b981;"></span> Paid</span>`;
              } else if (order.paymentStatus === 'Refunded') {
                return `<span class="erp-pill-badge" style="background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; font-size: 9.5px; padding: 1px 5px;"><span style="width: 5px; height: 5px; border-radius: 50%; background: #ef4444;"></span> Refunded</span>`;
              }
              return `
                <button class="mark-paid-pill-btn erp-pill-badge badge-pending" data-id="${order.id}" 
                  style="font-size: 9.5px; padding: 2px 7px; cursor: pointer; border: 1px dashed #f59e0b; background: #fffbeb; color: #b45309; transition: all 0.2s;" 
                  title="Click to mark this invoice as Paid in Full">
                  <span style="width: 5px; height: 5px; border-radius: 50%; background: #f59e0b;"></span> Due ↵
                </button>
              `;
            })()}
          </td>
          <td style="text-align: right; font-family: monospace; font-weight: 800; font-size: 11.5px; color: #0f172a; white-space: nowrap;">
            Rs. ${order.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </td>
          <td style="text-align: right; white-space: nowrap; padding-right: 14px;">
            <div style="display: inline-flex; gap: 3px; align-items: center; justify-content: flex-end;">
              <button class="wa-inv-btn erp-table-act-btn" data-id="${order.id}" style="background: #25D366; color: #ffffff; border: none; box-shadow: 0 1px 3px rgba(37, 211, 102, 0.3);" title="Send Invoice summary via WhatsApp" aria-label="Send via WhatsApp">
                ${getWhatsAppIconSvg(11, '#ffffff')}
              </button>
              <button class="view-inv-btn erp-table-act-btn" data-id="${order.id}" style="background: #1d68f0; color: #ffffff; border: none; box-shadow: 0 1px 3px rgba(29, 104, 240, 0.25);" title="Print / View Invoice" aria-label="Print Invoice">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 6 2 18 2 18 9"></polyline>
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                  <rect x="6" y="14" width="12" height="8"></rect>
                </svg>
              </button>
              ${!isPaid ? `
                <button class="quick-pay-btn erp-table-act-btn" data-id="${order.id}" style="background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;" title="1-Click Mark as Paid in Full" aria-label="Mark Paid">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#166534" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </button>
              ` : ''}
              <button class="edit-inv-btn erp-table-act-btn" data-id="${order.id}" style="background: #eff6ff; color: #0284c7; border: 1px solid #bfdbfe;" title="Edit this invoice" aria-label="Edit Invoice">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
              </button>
              ${isPaid ? `
                <button class="refund-inv-btn erp-table-act-btn" data-id="${order.id}" style="background: #fef2f2; color: #ef4444; border: 1px solid #fecaca;" title="Refund and restore items to stock" aria-label="Refund Invoice">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="1 4 1 10 7 10"></polyline>
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                  </svg>
                </button>
              ` : ''}
              <button class="delete-inv-btn erp-table-act-btn" data-id="${order.id}" style="background: #fff1f2; color: #dc2626; border: 1px solid #fecdd3;" title="Delete invoice" aria-label="Delete Invoice">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function attachSalesRowActions() {
    // WhatsApp direct share
    container.querySelectorAll('.wa-inv-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const order = store.orders.find(o => o.id === id);
        if (order) {
          dispatchWhatsApp({
            phone: order.customer?.phone,
            text: buildInvoiceWhatsAppMessage(order, store),
            doc: order,
            store,
            isQuotation: false
          });
        }
      };
    });

    // View / Print Invoice modal (Action button + clickable Invoice # link)
    container.querySelectorAll('.view-inv-btn, .inv-preview-link').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const order = store.orders.find(o => o.id === id);
        if (order) {
          openInvoiceModal(order, store);
        }
      };
    });

    // Complete Edit Invoice modal
    container.querySelectorAll('.edit-inv-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const order = store.orders.find(o => o.id === id);
        if (order) {
          openEditInvoiceModal(order, store, (updatedOrder) => {
            showToast(`Invoice #${updatedOrder.invoiceNumber} completely updated!`, 'success');
            refreshSalesTable();
          });
        }
      };
    });

    // 1-Click Quick Mark as Paid
    const handleQuickPay = (id) => {
      const order = store.orders.find(o => o.id === id);
      if (!order) return;
      const dueAmt = Number(order.balancePayment) || Math.max(0, (Number(order.grandTotal) || 0) - (Number(order.advancePayment) || 0));
      const confirmMsg = `Mark Invoice #${order.invoiceNumber} as Paid in Full?\n\n` +
        `• Customer: ${order.customer ? order.customer.name : 'Walk-in Customer'}\n` +
        `• Outstanding Balance Due: Rs. ${dueAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}\n` +
        `• Payment Method: ${order.paymentMethod || 'Cash'}\n\n` +
        `Click [OK] to record full settlement and permanently set status to Paid.`;

      if (confirm(confirmMsg)) {
        store.markOrderPaid(id, order.paymentMethod || 'Cash');
        showToast(`Invoice #${order.invoiceNumber} successfully marked as PAID in Full!`, 'success');
        render();
      }
    };

    container.querySelectorAll('.mark-paid-pill-btn, .quick-pay-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        handleQuickPay(id);
      };
    });

    // Refund invoice
    container.querySelectorAll('.refund-inv-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const order = store.orders.find(o => o.id === id);
        if (order && confirm(`Refund invoice ${order.invoiceNumber}? All ${order.items.length} items will be automatically restocked to inventory.`)) {
          store.refundOrder(id);
          showToast(`Invoice ${order.invoiceNumber} refunded & inventory restocked.`, 'info');
          render();
        }
      };
    });

    // Delete invoice with stock restoration
    container.querySelectorAll('.delete-inv-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const order = store.orders.find(o => o.id === id);
        if (!order) return;

        const totalQty = (order.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
        const itemCount = (order.items || []).length;
        const confirmMsg = `Are you sure you want to delete Invoice #${order.invoiceNumber}?\n\n` +
          `• Total Items to Return to Inventory: ${totalQty} units (${itemCount} unique items)\n` +
          `• Customer: ${order.customer ? order.customer.name : 'Walk-in Customer'}\n` +
          `• Total Amount: Rs. ${order.grandTotal.toLocaleString()}\n\n` +
          `All stock items will be automatically returned to inventory, and the invoice will be safely moved to the Recycle Bin.`;

        if (confirm(confirmMsg)) {
          const res = store.deleteOrder(id, 'Deleted by user from Sales');
          if (res) {
            showToast(`Invoice #${order.invoiceNumber} deleted. ${res.restockedCount || totalQty} items returned to inventory!`, 'success');
            render();
          } else {
            showToast(`Failed to delete invoice.`, 'error');
          }
        }
      };
    });
  }

  function refreshSalesTable() {
    const tbody = container.querySelector('#sales-table-body');
    if (tbody) {
      const orders = getSortedAndFilteredOrders();
      tbody.innerHTML = renderSalesRowsHtml(orders);
      attachSalesRowActions();
    }
  }

  function attachEvents() {
    // Sorting headers
    container.querySelectorAll('.sortable-sales-th').forEach(th => {
      th.onclick = () => {
        const field = th.getAttribute('data-sort');
        if (sortField === field) {
          sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          sortField = field;
          sortDirection = (field === 'total' || field === 'date') ? 'desc' : 'asc';
        }
        render();
      };
    });

    // Search - Smooth typing without page re-render, scroll jump, or focus loss
    const searchInput = container.querySelector('#sales-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        const clearBtn = container.querySelector('#clear-sales-search');
        if (clearBtn) clearBtn.style.display = searchQuery ? 'block' : 'none';
        refreshSalesTable();
      };
    }

    const clearSearch = container.querySelector('#clear-sales-search');
    if (clearSearch) {
      clearSearch.onclick = () => {
        searchQuery = '';
        const inp = container.querySelector('#sales-search-input');
        if (inp) inp.value = '';
        clearSearch.style.display = 'none';
        refreshSalesTable();
      };
    }

    // Create New Invoice -> Direct to Shop POS & Billing
    const createInvBtn = container.querySelector('#create-new-invoice-pos-btn');
    if (createInvBtn) {
      createInvBtn.onclick = () => {
        if (typeof switchTab === 'function') {
          switchTab('shop_pos');
        } else if (typeof window.switchTab === 'function') {
          window.switchTab('shop_pos');
        } else {
          window.location.hash = '#/shop_pos';
        }
      };
    }

    // Export CSV
    const exportBtn = container.querySelector('#export-history-csv-btn');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const rows = [
          ['Invoice Number', 'Date', 'Customer Name', 'Customer Phone', 'Payment Method', 'Status', 'Grand Total (LKR)'],
          ...store.orders.map(o => [
            o.invoiceNumber,
            o.date,
            `"${(o.customer?.name || '').replace(/"/g, '""')}"`,
            o.customer?.phone || '',
            o.paymentMethod || 'Cash',
            o.paymentStatus,
            o.grandTotal
          ])
        ];
        const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `CCTV_Invoices_History_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Invoices CSV exported successfully!', 'success');
      };
    }

    // Status filter
    container.querySelectorAll('.status-filter-btn').forEach(btn => {
      btn.onclick = () => {
        statusFilter = btn.getAttribute('data-status');
        render();
      };
    });

    attachSalesRowActions();
  }

  render();
}


