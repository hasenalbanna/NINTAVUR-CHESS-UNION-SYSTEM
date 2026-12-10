// ==========================================================================
// TECH TRIBE SOLUTIONS - FORMAL QUOTATIONS & ESTIMATES WORKFLOW
// ==========================================================================
import { showToast } from '../utils/helpers.js';
import { openInvoiceModal, openQuotationModal, renderExactExcelInvoice, executePrint, executeExportPdf } from './InvoiceModal.js';
import { getWhatsAppIconSvg, buildQuotationWhatsAppMessage, dispatchWhatsApp } from '../utils/whatsappHelper.js';


export function renderQuotationsView(container, store) {
  let searchQuery = '';
  let statusFilter = 'all'; // all | Pending | Approved | Converted | Rejected
  let dateFilter = 'all'; // all | this_month | last_30_days | this_quarter
  let clientFilter = 'all';
  let sortField = 'date'; // 'number' | 'date' | 'customer' | 'category' | 'total' | 'status'
  let sortDirection = 'desc'; // 'asc' | 'desc'

  function formatDate(isoStr) {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return isoStr;
    }
  }

  function getSortedAndFilteredQuotations() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const thirtyDaysAgo = now.getTime() - (30 * 24 * 60 * 60 * 1000);
    const startOfQuarter = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).getTime();

    const filtered = store.quotations.filter(q => {
      const matchStatus = statusFilter === 'all' || q.status === statusFilter;
      const term = searchQuery.toLowerCase().trim();
      const matchSearch = !term ||
        (q.quotationNumber && q.quotationNumber.toLowerCase().includes(term)) ||
        (q.customer && q.customer.name && q.customer.name.toLowerCase().includes(term)) ||
        (q.customer && q.customer.phone && q.customer.phone.toLowerCase().includes(term)) ||
        (q.category && q.category.toLowerCase().includes(term));

      const matchClient = clientFilter === 'all' || (q.customer?.name && q.customer.name.trim() === clientFilter);

      let matchDate = true;
      if (dateFilter !== 'all') {
        const qTime = new Date(q.date || q.createdAt || 0).getTime();
        if (dateFilter === 'this_month') matchDate = qTime >= startOfMonth;
        else if (dateFilter === 'last_30_days') matchDate = qTime >= thirtyDaysAgo;
        else if (dateFilter === 'this_quarter') matchDate = qTime >= startOfQuarter;
      }

      return matchStatus && matchSearch && matchClient && matchDate;
    });

    return filtered.sort((a, b) => {
      let res = 0;
      if (sortField === 'number') {
        res = (a.quotationNumber || '').localeCompare(b.quotationNumber || '', undefined, { numeric: true, sensitivity: 'base' });
      } else if (sortField === 'date') {
        const timeA = new Date(a.date || a.createdAt || 0).getTime() || 0;
        const timeB = new Date(b.date || b.createdAt || 0).getTime() || 0;
        res = timeA - timeB;
      } else if (sortField === 'customer') {
        const nameA = (a.customer?.name || 'Prospective Client').toLowerCase();
        const nameB = (b.customer?.name || 'Prospective Client').toLowerCase();
        res = nameA.localeCompare(nameB);
      } else if (sortField === 'category') {
        const catA = (a.category || 'General').toLowerCase();
        const catB = (b.category || 'General').toLowerCase();
        res = catA.localeCompare(catB);
      } else if (sortField === 'total') {
        const totA = Number(a.grandTotal) || 0;
        const totB = Number(b.grandTotal) || 0;
        res = totA - totB;
      } else if (sortField === 'status') {
        const stA = (a.status || '').toLowerCase();
        const stB = (b.status || '').toLowerCase();
        res = stA.localeCompare(stB);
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
      <th class="sortable-quote-th" data-sort="${field}" style="cursor: pointer; user-select: none; transition: background 0.15s ease; white-space: nowrap; ${extraStyle}" title="Sort by ${label} (${isActive ? (sortDirection === 'asc' ? 'Ascending - Click for Descending' : 'Descending - Click for Ascending') : 'Click to Sort'})">
        <div style="display: inline-flex; align-items: center; gap: 4px; width: 100%; justify-content: ${justify}; white-space: nowrap;">
          <span style="${isActive ? 'color: #1d68f0; font-weight: 800;' : ''}">${label}</span>
          ${arrowIcon}
        </div>
      </th>
    `;
  }

  function isQuotationExpired(q) {
    if (!q || !q.expiryDate) return false;
    if (q.status === 'Approved' || q.status === 'Converted' || q.status === 'Rejected') return false;
    const expDateStr = String(q.expiryDate).slice(0, 10);
    const expTime = new Date(expDateStr).getTime();
    const todayStart = new Date().setHours(0, 0, 0, 0);
    return !isNaN(expTime) && expTime < todayStart;
  }

  function renderQuotationRowsHtml(quotes) {
    if (quotes.length === 0) {
      return `
        <tr>
          <td colspan="7" style="text-align: center; padding: 3rem; color: #94a3b8;">
            No quotation documents found matching your filter criteria.
          </td>
        </tr>
      `;
    }

    return quotes.map((q, idx) => {
      const isPending = q.status === 'Pending';
      const isApproved = q.status === 'Approved';
      const isConverted = q.status === 'Converted';

      let statusBadge = `<span class="erp-pill-badge badge-pending">Pending</span>`;
      if (isApproved) {
        statusBadge = `<span class="erp-pill-badge" style="background: #eff6ff; color: #1d68f0; border: 1px solid #bfdbfe;">Approved</span>`;
      } else if (isConverted) {
        statusBadge = `<span class="erp-pill-badge badge-completed">Converted</span>`;
      } else if (q.status === 'Rejected') {
        statusBadge = `<span class="erp-pill-badge" style="background: #f1f5f9; color: #64748b;">Declined</span>`;
      }

      return `
        <tr>
          <td style="overflow: hidden; text-overflow: ellipsis;">
            <div style="display: flex; align-items: center; gap: 3px; white-space: nowrap; overflow: hidden;">
              <button type="button" class="quote-number-val" data-id="${q.id}" style="background: none; border: none; padding: 0; margin: 0; font-family: monospace; font-weight: 800; color: #1d68f0; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; text-align: left;" title="Click to preview Quotation ${q.quotationNumber}">
                ${q.quotationNumber}
              </button>
              ${(isApproved || isConverted) ? '' : `
                <button class="edit-quote-no-btn erp-btn erp-btn-sm" data-id="${q.id}" 
                  style="padding: 1px 3px; font-size: 9px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 3px; cursor: pointer; color: #1d68f0; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;" 
                  title="Edit Quotation Number" aria-label="Edit Quote Number">
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                </button>
              `}
            </div>
          </td>
          <td style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            <div style="font-size: 11.5px; color: #0f172a; font-weight: 600; line-height: 1.15; overflow: hidden; text-overflow: ellipsis;">${formatDate(q.date)}</div>
            ${(isApproved || isConverted) ? '' : `
              <div style="font-size: 9.5px; color: ${isQuotationExpired(q) ? '#dc2626' : '#64748b'}; font-weight: ${isQuotationExpired(q) ? '700' : '400'}; line-height: 1.15; margin-top: 1px; overflow: hidden; text-overflow: ellipsis;">
                Valid: ${formatDate(q.expiryDate)}${isQuotationExpired(q) ? ' · ' : ''}
              </div>
            `}
          </td>
          <td style="overflow: hidden; text-overflow: ellipsis;">
            <div style="font-weight: 600; color: #0f172a; font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${q.customer ? q.customer.name : 'Prospective Client'}">${q.customer ? q.customer.name : 'Prospective Client'}</div>
            <div style="font-size: 9.5px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${q.customer?.phone || 'No phone'}</div>
          </td>
          <td style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            <span class="cat-tag" style="padding: 1px 5px; font-size: 9.5px; font-weight: 700; color: #1e3a8a; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; display: inline-block; max-width: 95px; overflow: hidden; text-overflow: ellipsis; vertical-align: middle;">${q.category || 'General'}</span>
            <span style="font-size: 9.5px; color: #64748b; margin-left: 3px;">${(q.items || []).length} itm</span>
          </td>
          <td style="text-align: right; font-family: monospace; font-weight: 800; font-size: 11.5px; color: #0f172a; white-space: nowrap;">
            Rs. ${(q.grandTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </td>
          <td style="text-align: center; white-space: nowrap;">
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
              ${statusBadge}
              ${isConverted ? (() => {
                const linkedInv = q.linkedInvoiceNumber || 
                  (store.orders || []).find(o => o.linkedQuotationId === q.id || (q.quotationNumber && o.linkedQuotationNumber === q.quotationNumber) || (q.linkedInvoiceId && o.id === q.linkedInvoiceId))?.invoiceNumber;
                if (!linkedInv) return '';
                return `
                  <button type="button" class="view-linked-inv-pill-btn" data-inv="${linkedInv}" 
                    style="display: inline-flex; align-items: center; gap: 3px; margin-top: 1px; padding: 1px 6px; border-radius: 4px; font-family: monospace; font-size: 10px; font-weight: 700; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; cursor: pointer; transition: all 0.15s ease;"
                    title="Click to view converted invoice ${linkedInv}">
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    <span>${linkedInv}</span>
                  </button>
                `;
              })() : ''}
            </div>
          </td>
          <td style="text-align: right; white-space: nowrap;">
            <div style="display: inline-flex; gap: 3px; align-items: center; justify-content: flex-end;">
              <button class="wa-quote-btn quote-action-btn" data-id="${q.id}" data-tip="WhatsApp" style="background: #25D366; color: #ffffff; border: none; box-shadow: 0 1px 3px rgba(37,211,102,0.35);" title="Send Quotation via WhatsApp" aria-label="Send via WhatsApp">
                ${getWhatsAppIconSvg(11, '#ffffff')}
              </button>

              <button class="print-quote-btn quote-action-btn" data-id="${q.id}" data-tip="Print" style="background: var(--card-bg, #ffffff); color: #334155; border: 1px solid #cbd5e1;" title="Print Quotation" aria-label="Print Quotation">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              </button>

              ${(isApproved || isConverted) ? `
                <button class="quote-action-btn" disabled data-tip="${isApproved ? 'Approved (Locked)' : 'Converted (Locked)'}" style="background: #f1f5f9; color: #94a3b8; border: 1px solid #e2e8f0; cursor: not-allowed; opacity: 0.55;" title="Editing disabled (${q.status})" aria-label="Quotation Locked">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                </button>
              ` : `
                <button class="edit-full-quote-btn quote-action-btn" data-id="${q.id}" data-tip="Edit" style="background: #eff6ff; color: #1d68f0; border: 1px solid #bfdbfe;" title="Edit Quotation details" aria-label="Edit Quotation">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                </button>
              `}

              ${isPending ? `
                <button class="approve-quote-btn quote-action-btn" data-id="${q.id}" data-tip="Approve" style="background: #eff6ff; color: #1d68f0; border: 1px solid #bfdbfe;" title="Approve Quotation" aria-label="Approve Quotation">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </button>
              ` : ''}

              ${!isConverted ? `
                <button class="convert-quote-btn quote-action-btn" data-id="${q.id}" data-tip="Convert to Invoice" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; border: none; box-shadow: 0 1px 3px rgba(16,185,129,0.3);" title="Convert to Official Invoice" aria-label="Convert to Invoice">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><polyline points="9 15 12 12 15 15"></polyline><line x1="12" y1="12" x2="12" y2="19"></line></svg>
                </button>
              ` : `
                <button class="view-converted-inv-btn quote-action-btn" data-invid="${q.linkedInvoiceId || ''}" data-invno="${q.linkedInvoiceNumber || ''}" data-qid="${q.id}" data-qno="${q.quotationNumber}" data-tip="View Invoice" style="background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0;" title="View Converted Tax Invoice" aria-label="View Converted Invoice">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </button>
              `}

              <button class="delete-quote-btn quote-action-btn" data-id="${q.id}" data-tip="Delete" style="background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5;" title="Delete Quotation" aria-label="Delete Quotation">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function render() {
    const totalQuotes = store.quotations.length;
    const totalValue = store.quotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
    const pendingQuotes = store.quotations.filter(q => q.status === 'Pending');
    const pendingValue = pendingQuotes.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
    const approvedQuotes = store.quotations.filter(q => q.status === 'Approved');
    const approvedCount = approvedQuotes.length;
    const convertedQuotes = store.quotations.filter(q => q.status === 'Converted');
    const convertedCount = convertedQuotes.length;
    const rejectedCount = store.quotations.filter(q => q.status === 'Rejected').length;
    const conversionRate = totalQuotes > 0 ? ((convertedCount / totalQuotes) * 100).toFixed(0) : 0;

    // Oldest pending quote age calculation
    let oldestPendingText = 'None';
    if (pendingQuotes.length > 0) {
      const sortedPending = [...pendingQuotes].sort((a,b) => new Date(a.date||a.createdAt||0) - new Date(b.date||b.createdAt||0));
      const oldestDate = new Date(sortedPending[0].date || sortedPending[0].createdAt || Date.now());
      const diffDays = Math.max(0, Math.floor((Date.now() - oldestDate.getTime()) / (1000 * 60 * 60 * 24)));
      oldestPendingText = diffDays === 0 ? 'Today' : `${diffDays}d oldest`;
    }

    // Unique clients for filter dropdown
    const clientSet = new Set();
    store.quotations.forEach(q => {
      if (q.customer?.name) clientSet.add(q.customer.name.trim());
    });
    const uniqueClients = Array.from(clientSet).sort((a, b) => a.localeCompare(b));

    const filtered = getSortedAndFilteredQuotations();

    container.innerHTML = `
      <div class="quotations-view-wrap" style="padding-bottom: 2rem;">
        <style>
          .quotations-view-wrap .quote-pill-btn {
            display: inline-flex;
            align-items: center;
            padding: 0.38rem 0.8rem;
            font-size: 0.8rem;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.15s ease;
            user-select: none;
            font-weight: 600;
            border: 1px solid var(--border-color, #cbd5e1);
            background: var(--card-bg, #ffffff);
            color: var(--text-color, #334155);
          }
          .quotations-view-wrap .quote-pill-btn:focus-visible {
            outline: 2px solid #1d68f0;
            outline-offset: 2px;
          }
          .quotations-view-wrap .quote-pill-btn.is-active {
            background: #1d68f0 !important;
            color: #ffffff !important;
            border-color: #1d68f0 !important;
            box-shadow: 0 2px 6px rgba(29, 104, 240, 0.25);
          }
          .quotations-view-wrap .quote-pill-btn:not(.is-active):hover {
            background: var(--bg-hover, #f8fafc);
            border-color: #94a3b8;
          }
          .quotations-view-wrap .quote-pill-count {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 1px 6px;
            margin-left: 6px;
            border-radius: 4px;
            font-size: 0.72rem;
            font-weight: 700;
            background: rgba(0, 0, 0, 0.08);
          }
          .quotations-view-wrap .quote-pill-btn.is-active .quote-pill-count {
            background: rgba(255, 255, 255, 0.25);
            color: #ffffff;
          }
          .quotations-view-wrap .quote-toolbar-strip {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 0.65rem !important;
            flex-wrap: nowrap !important;
            background: var(--card-bg, #ffffff) !important;
            border: 1px solid var(--border-color, #e2e8f0) !important;
            border-radius: 10px !important;
          }
          .quotations-view-wrap .quote-select-field {
            width: auto !important;
            height: 32px !important;
            font-size: 0.77rem !important;
            font-weight: 600 !important;
            border-radius: 6px !important;
            padding: 0 1.5rem 0 1.75rem !important;
            background-color: var(--card-bg, #ffffff) !important;
            border: 1px solid var(--border-color, #cbd5e1) !important;
            color: var(--text-color, #334155) !important;
            cursor: pointer;
            outline: none;
            appearance: none;
            -webkit-appearance: none;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
            background-repeat: no-repeat !important;
            background-position: right 7px center !important;
            transition: all 0.15s ease;
            box-sizing: border-box;
          }
          .quotations-view-wrap .quote-select-field:focus {
            border-color: #1d68f0 !important;
            box-shadow: 0 0 0 2px rgba(29, 104, 240, 0.15) !important;
          }
          @media (min-width: 1024px) {
            .quotations-kpi-grid {
              grid-template-columns: 1fr 1.35fr 1fr !important;
            }
          }
          .quotations-view-wrap .erp-table {
            width: 100% !important;
            table-layout: fixed !important;
            font-size: 11.5px !important;
          }
          .quotations-view-wrap .erp-table th {
            padding: 6px 6px !important;
            font-size: 10px !important;
            letter-spacing: 0.2px !important;
            white-space: nowrap !important;
          }
          .quotations-view-wrap .erp-table td {
            padding: 5px 6px !important;
            font-size: 11.5px !important;
            vertical-align: middle !important;
            white-space: nowrap !important;
          }
          @media (min-width: 769px) {
            .quotations-view-wrap .table-scroll-wrap {
              overflow-x: hidden !important;
              width: 100% !important;
            }
          }
          .quotations-view-wrap .quote-action-btn {
            position: relative;
            width: 22px !important;
            height: 22px !important;
            min-width: 22px !important;
            min-height: 22px !important;
            padding: 0 !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            border-radius: 4px !important;
            cursor: pointer;
            box-sizing: border-box;
            transition: transform 0.12s ease, box-shadow 0.12s ease, opacity 0.12s ease;
          }
          .quotations-view-wrap .quote-action-btn svg {
            width: 11px !important;
            height: 11px !important;
          }
          .quotations-view-wrap .quote-action-btn:hover:not(:disabled) {
            transform: translateY(-1px);
          }
          .quotations-view-wrap .quote-action-btn:active:not(:disabled) {
            transform: translateY(0);
          }
          .quotations-view-wrap .quote-action-btn[data-tip] {
            position: relative;
          }
          .quotations-view-wrap .quote-action-btn[data-tip]::before {
            content: attr(data-tip);
            position: absolute;
            bottom: calc(100% + 6px);
            left: 50%;
            transform: translateX(-50%) translateY(4px);
            background: #0f172a;
            color: #ffffff;
            font-size: 0.68rem;
            font-weight: 600;
            letter-spacing: 0.01em;
            padding: 3px 7px;
            border-radius: 5px;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.15s ease, transform 0.15s ease;
            box-shadow: 0 4px 10px rgba(15, 23, 42, 0.25);
            z-index: 1000;
            font-family: inherit;
            line-height: 1.25;
          }
          .quotations-view-wrap .quote-action-btn[data-tip]::after {
            content: '';
            position: absolute;
            bottom: calc(100% + 2px);
            left: 50%;
            transform: translateX(-50%) translateY(4px);
            border-width: 4px 4px 0 4px;
            border-style: solid;
            border-color: #0f172a transparent transparent transparent;
            pointer-events: none;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.15s ease, transform 0.15s ease;
            z-index: 1000;
          }
          .quotations-view-wrap .quote-action-btn[data-tip]:hover::before,
          .quotations-view-wrap .quote-action-btn[data-tip]:hover::after {
            opacity: 1;
            visibility: visible;
            transform: translateX(-50%) translateY(0);
          }
        </style>

        <!-- Page Title Row -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <div style="width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, #1d68f0 0%, #1e40af 100%); color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(29, 104, 240, 0.18); flex-shrink: 0;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            </div>
            <div>
              <h2 style="font-size: 1.45rem; font-weight: 800; color: var(--text-color, #0f172a); margin: 0 0 0.15rem 0; letter-spacing: -0.02em;">Formal Quotations & Estimates</h2>
              <p style="font-size: 0.82rem; color: var(--text-muted, #64748b); margin: 0;">Create estimates, track approvals, and convert to tax invoices.</p>
            </div>
          </div>

          <div style="display: flex; gap: 0.75rem;">
            <button id="create-new-quote-btn" class="erp-btn erp-btn-primary" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.25rem; font-weight: 700; border-radius: 8px; box-shadow: 0 2px 6px rgba(29, 104, 240, 0.25);">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>Create Quotation</span>
            </button>
          </div>
        </div>

        <!-- 3 Executive Creative KPI Cards (Clean Non-Glowing Premium Style) -->
        <div class="quotations-kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;">
          <!-- Card 1: Total Quotations (Proposals Master Theme - SILVER CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-silver" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 145px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Value Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 42px; height: 42px; border-radius: 12px; background: rgba(29, 104, 240, 0.08); color: #1d68f0; display: flex; align-items: center; justify-content: center;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              </div>
              <span style="font-size: 0.72rem; font-weight: 700; padding: 3px 9px; border-radius: 20px; background: rgba(29, 104, 240, 0.08); color: #1d68f0; border: 1px solid rgba(29, 104, 240, 0.2); letter-spacing: 0.2px;">
                Rs. ${Math.round(totalValue).toLocaleString('en-US')}
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.5rem; position: relative; z-index: 2;">
              <div style="font-size: 0.74rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Total Proposals Issued</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: #0f172a; line-height: 1.15; margin: 0.15rem 0; font-family: 'Inter', system-ui, sans-serif;">${totalQuotes}</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.73rem; color: #1d68f0; font-weight: 700;">
                <span style="width: 6px; height: 6px; border-radius: 50%; background: #1d68f0; display: inline-block;"></span>
                <span>Active Commercial Proposals</span>
              </div>
            </div>
          </div>

          <!-- Card 2: Pending Approval Pipeline (VISUAL HERO - 24K GOLD & BLACK CENTURION) -->
          <div class="erp-card kpi-card-creative quote-hero-card kpi-card-gold-centurion" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%); border: 1px solid #334155; box-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.18), 0 1px 3px rgba(0, 0, 0, 0.1); color: #ffffff; display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Golden EMV Chip + Contactless Wave + Brand -->
            <div class="quote-centurion-decor-top" style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <!-- Real Gold EMV Chip SVG -->
                <svg width="34" height="26" viewBox="0 0 34 26" fill="none" style="border-radius: 4px; box-shadow: 0 2px 5px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.6);">
                  <defs>
                    <linearGradient id="goldChipGradQuote" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#fff0b3" />
                      <stop offset="30%" stop-color="#eab308" />
                      <stop offset="70%" stop-color="#ca8a04" />
                      <stop offset="100%" stop-color="#854d0e" />
                    </linearGradient>
                  </defs>
                  <rect width="34" height="26" rx="4" fill="url(#goldChipGradQuote)" stroke="#5c3803" stroke-width="0.8"/>
                  <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#422201" stroke-width="0.9"/>
                  <rect x="13" y="8" width="8" height="10" rx="1.5" fill="#fef08a" stroke="#5c3803" stroke-width="0.6"/>
                </svg>
                <!-- Contactless Payment Wave Icon in Gold -->
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fae17d" stroke-width="2.4" stroke-linecap="round" style="filter: drop-shadow(0 1px 2px rgba(0,0,0,0.8));">
                  <path d="M8.5 16.5a5 5 0 0 1 0-9"/>
                  <path d="M12 19a8.5 8.5 0 0 0 0-14"/>
                  <path d="M15.5 21.5a12 12 0 0 0 0-19"/>
                </svg>
              </div>

              <!-- Executive Card Brand Badge -->
              <div style="text-align: right;">
                <span class="card-brand-title" style="font-family: 'Cinzel', 'Times New Roman', Georgia, serif; font-size: 0.88rem; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; color: #fffdf0; display: block; line-height: 1.1;">NINTAVUR CHESS UNION</span>
                <span class="card-brand-subtitle" style="font-size: 0.52rem; font-weight: 800; letter-spacing: 4px; color: #fae17d; text-transform: uppercase; display: block; margin-top: 2px;">PLATINUM PIPELINE</span>
              </div>
            </div>

            <!-- Middle Section: Valuation Amount Styled as Account Balance -->
            <div style="margin: 0.35rem 0 0.15rem 0; position: relative; z-index: 2;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <span class="card-kpi-subhead" style="font-size: 0.68rem; color: #fef08a; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px;">Pending Approval Pipeline</span>
                <span class="card-kpi-year" style="font-size: 0.72rem; letter-spacing: 3px; color: #fef08a; font-weight: 800;">&bull;&bull;&bull;&bull; 2026</span>
              </div>
              <div class="card-kpi-amount" style="font-size: 1.85rem; font-weight: 900; color: #ffffff; letter-spacing: -0.01em; margin: 0.15rem 0; font-family: 'Cinzel', 'Times New Roman', Georgia, serif; line-height: 1.15;">
                Rs. ${Math.floor(pendingValue).toLocaleString('en-US')}<span style="font-size: 1.15rem; opacity: 0.75; font-weight: 700;">.${(pendingValue % 1).toFixed(2).split('.')[1]}</span>
              </div>
            </div>

            <!-- Bottom Row: Cardholder Label + Mastercard Dual Gold Circles -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2; border-top: 1px solid rgba(212, 175, 55, 0.45); padding-top: 0.35rem; margin-top: 0.2rem;">
              <div style="font-size: 0.65rem; color: #fae17d; font-weight: 800; display: flex; align-items: center; gap: 5px; letter-spacing: 0.8px; text-transform: uppercase;" class="card-kpi-asset-pill">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #eab308; box-shadow: 0 0 8px #eab308, 0 0 14px #facc15; display: inline-block;"></span>
                <span>${pendingQuotes.length} Pending (Oldest: ${oldestPendingText})</span>
              </div>
              <!-- Luxury Gold Mastercard Dual Circles -->
              <div class="quote-centurion-mastercard" style="display: flex; flex-direction: column; align-items: center; gap: 1px;">
                <div style="display: flex; align-items: center; position: relative; width: 34px; height: 20px;">
                  <div style="width: 20px; height: 20px; border-radius: 50%; background: linear-gradient(135deg, #fef08a 0%, #ca8a04 50%, #854d0e 100%); position: absolute; left: 0; box-shadow: 0 1px 3px rgba(0,0,0,0.6);"></div>
                  <div style="width: 20px; height: 20px; border-radius: 50%; background: linear-gradient(135deg, #fffbeb 0%, #eab308 50%, #a16207 100%); position: absolute; right: 0; mix-blend-mode: multiply; opacity: 0.95; box-shadow: 0 1px 3px rgba(0,0,0,0.6);"></div>
                </div>
                <span style="font-size: 0.46rem; font-weight: 700; letter-spacing: 0.4px; color: #fae17d; text-shadow: 0 1px 2px rgba(0,0,0,0.8); line-height: 1;">mastercard</span>
              </div>
            </div>
          </div>

          <!-- Card 3: Conversion to Invoices (PURE BLACK CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-black" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; justify-content: space-between; min-height: 145px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Icon + Converted Count Badge -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="width: 42px; height: 42px; border-radius: 12px; background: rgba(148, 163, 184, 0.12); color: #cbd5e1; display: flex; align-items: center; justify-content: center;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              </div>
              <span style="font-size: 0.72rem; font-weight: 700; padding: 3px 9px; border-radius: 20px; background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1;">
                ${convertedCount} of ${totalQuotes} converted
              </span>
            </div>

            <!-- Content Info -->
            <div style="margin-top: 0.5rem; position: relative; z-index: 2;">
              <div style="font-size: 0.74rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Conversion to Invoices</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: #0f172a; line-height: 1.15; margin: 0.15rem 0; font-family: 'Cinzel', system-ui, sans-serif;">${conversionRate}%</div>
              <div style="display: flex; align-items: center; gap: 5px; font-size: 0.73rem; color: #94a3b8; font-weight: 700;">
                <span style="width: 6px; height: 6px; border-radius: 50%; background: #94a3b8; display: inline-block;"></span>
                <span>Billed Directly to Sales Revenue</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Filter & Search Toolbar (Streamlined Single Horizontal Line) -->
        <div class="erp-card quote-toolbar-strip" style="padding: 0.55rem 0.85rem; margin-bottom: 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: nowrap;">
          <!-- Status Pills (Left Side) -->
          <div class="quote-pills-cluster" style="display: flex; align-items: center; gap: 0.35rem; flex-shrink: 0; flex-wrap: nowrap;">
            <button class="quote-pill-btn ${statusFilter === 'all' ? 'is-active' : ''}" data-status="all" style="padding: 0.32rem 0.7rem; font-size: 0.78rem;">
              All <span class="quote-pill-count">${totalQuotes}</span>
            </button>
            <button class="quote-pill-btn ${statusFilter === 'Pending' ? 'is-active' : ''}" data-status="Pending" style="padding: 0.32rem 0.7rem; font-size: 0.78rem;">
              <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#f59e0b; margin-right:5px;"></span>Pending <span class="quote-pill-count">${pendingQuotes.length}</span>
            </button>
            <button class="quote-pill-btn ${statusFilter === 'Approved' ? 'is-active' : ''}" data-status="Approved" style="padding: 0.32rem 0.7rem; font-size: 0.78rem;">
              <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#3b82f6; margin-right:5px;"></span>Approved <span class="quote-pill-count">${approvedCount}</span>
            </button>
            <button class="quote-pill-btn ${statusFilter === 'Converted' ? 'is-active' : ''}" data-status="Converted" style="padding: 0.32rem 0.7rem; font-size: 0.78rem;">
              <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#10b981; margin-right:5px;"></span>Converted <span class="quote-pill-count">${convertedCount}</span>
            </button>
            <button class="quote-pill-btn ${statusFilter === 'Rejected' ? 'is-active' : ''}" data-status="Rejected" style="padding: 0.32rem 0.7rem; font-size: 0.78rem;">
              <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#94a3b8; margin-right:5px;"></span>Declined <span class="quote-pill-count">${rejectedCount}</span>
            </button>
          </div>

          <!-- Secondary Filters: Date Range, Client, Sort & Search (Right Side In One Line) -->
          <div class="quote-filters-cluster" style="display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; flex-wrap: nowrap;">
            <!-- Date Filter with Lucide Calendar SVG -->
            <div style="position: relative; display: inline-flex; align-items: center; flex-shrink: 0;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: 8px; pointer-events: none; z-index: 1;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
              <select id="quote-date-filter" class="quote-select-field" style="width: 115px !important;" title="Filter by date range">
                <option value="all" ${dateFilter === 'all' ? 'selected' : ''}>All Time</option>
                <option value="this_month" ${dateFilter === 'this_month' ? 'selected' : ''}>This Month</option>
                <option value="last_30_days" ${dateFilter === 'last_30_days' ? 'selected' : ''}>Last 30 Days</option>
                <option value="this_quarter" ${dateFilter === 'this_quarter' ? 'selected' : ''}>This Quarter</option>
              </select>
            </div>

            <!-- Client Filter with Lucide Users SVG -->
            <div style="position: relative; display: inline-flex; align-items: center; flex-shrink: 0;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: 8px; pointer-events: none; z-index: 1;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              <select id="quote-client-filter" class="quote-select-field" style="width: 125px !important;" title="Filter by client">
                <option value="all" ${clientFilter === 'all' ? 'selected' : ''}>All Clients</option>
                ${uniqueClients.map(c => `<option value="${c}" ${clientFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>

            <!-- Sort Dropdown with Lucide ArrowUpDown SVG -->
            <div style="position: relative; display: inline-flex; align-items: center; flex-shrink: 0;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: 8px; pointer-events: none; z-index: 1;"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>
              <select id="quote-sort-filter" class="quote-select-field" style="width: 110px !important;" title="Sort list">
                <option value="date_desc" ${sortField === 'date' && sortDirection === 'desc' ? 'selected' : ''}>Newest</option>
                <option value="date_asc" ${sortField === 'date' && sortDirection === 'asc' ? 'selected' : ''}>Oldest</option>
                <option value="total_desc" ${sortField === 'total' && sortDirection === 'desc' ? 'selected' : ''}>Amount (High)</option>
                <option value="total_asc" ${sortField === 'total' && sortDirection === 'asc' ? 'selected' : ''}>Amount (Low)</option>
                <option value="customer_asc" ${sortField === 'customer' && sortDirection === 'asc' ? 'selected' : ''}>Client (A-Z)</option>
                <option value="number_asc" ${sortField === 'number' && sortDirection === 'asc' ? 'selected' : ''}>Quote #</option>
              </select>
            </div>

            <!-- Search Box with / shortcut -->
            <div style="position: relative; width: 180px; flex-shrink: 0;">
              <input type="text" id="quote-search-input" placeholder="Search..." title="Search by Quote #, client name, phone, or category (Press / to focus)" value="${searchQuery}" style="width: 100%; box-sizing: border-box; padding-left: 1.75rem; padding-right: 2.1rem; border-radius: 6px; height: 32px; font-size: 0.78rem; border: 1px solid var(--border-color, #cbd5e1); background: var(--card-bg, #ffffff); color: var(--text-color, #0f172a); outline: none;" />
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" style="position: absolute; left: 0.55rem; top: 50%; transform: translateY(-50%); pointer-events: none;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <button id="clear-quote-search" style="position: absolute; right: 1.55rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer; display: ${searchQuery ? 'block' : 'none'}; font-size: 11px;">Close</button>
              <kbd style="position: absolute; right: 0.45rem; top: 50%; transform: translateY(-50%); font-size: 0.65rem; font-family: inherit; font-weight: 700; background: var(--bg-hover, #f1f5f9); border: 1px solid var(--border-color, #cbd5e1); color: #64748b; padding: 1px 4px; border-radius: 4px; pointer-events: none; line-height: 1;">/</kbd>
            </div>
          </div>
        </div>

        <!-- Quotations Table -->
        <div class="erp-card" style="padding: 0; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div class="table-scroll-wrap" style="border: none; border-radius: 0; width: 100%;">
            <table class="erp-table" style="table-layout: fixed; width: 100%;">
              <thead>
                <tr>
                  ${renderSortHeader('Quotation #', 'number', 'width: 13%;')}
                  ${renderSortHeader('Date & Validity', 'date', 'width: 14%;')}
                  ${renderSortHeader('Customer / Recipient', 'customer', 'width: 23%;')}
                  ${renderSortHeader('Category', 'category', 'width: 15%;')}
                  ${renderSortHeader('Quoted Amount', 'total', 'text-align: right; width: 12%;')}
                  ${renderSortHeader('Status', 'status', 'text-align: center; width: 10%;')}
                  <th style="text-align: right; width: 13%;">Action</th>
                </tr>
              </thead>
              <tbody id="quotations-table-body">
                ${renderQuotationRowsHtml(filtered)}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Modal Box Container -->
        <div id="quotation-modal-box"></div>
      </div>
    `;

    attachEvents();
  }

  function refreshTable() {
    const tbody = container.querySelector('#quotations-table-body');
    if (tbody) {
      const quotes = getSortedAndFilteredQuotations();
      tbody.innerHTML = renderQuotationRowsHtml(quotes);
      attachRowEvents();
    }
  }

  function attachRowEvents() {
    // Instant floating tooltip for action buttons (guaranteed unclipped across all screen sizes)
    container.querySelectorAll('.quote-action-btn[data-tip]').forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        const text = btn.getAttribute('data-tip');
        if (!text) return;
        let tip = document.getElementById('quote-floating-tip');
        if (!tip) {
          tip = document.createElement('div');
          tip.id = 'quote-floating-tip';
          document.body.appendChild(tip);
        }
        tip.textContent = text;
        const rect = btn.getBoundingClientRect();
        tip.style.position = 'fixed';
        tip.style.zIndex = '999999';
        tip.style.background = '#0f172a';
        tip.style.color = '#ffffff';
        tip.style.padding = '4px 8px';
        tip.style.borderRadius = '5px';
        tip.style.fontSize = '0.7rem';
        tip.style.fontWeight = '600';
        tip.style.boxShadow = '0 4px 12px rgba(15,23,42,0.35)';
        tip.style.pointerEvents = 'none';
        tip.style.whiteSpace = 'nowrap';
        tip.style.top = `${rect.top - 28}px`;
        tip.style.left = `${rect.left + rect.width / 2}px`;
        tip.style.transform = 'translateX(-50%)';
        tip.style.display = 'block';
      });
      btn.addEventListener('mouseleave', () => {
        const tip = document.getElementById('quote-floating-tip');
        if (tip) tip.style.display = 'none';
      });
      btn.addEventListener('click', () => {
        const tip = document.getElementById('quote-floating-tip');
        if (tip) tip.style.display = 'none';
      });
    });

    // WhatsApp direct share
    container.querySelectorAll('.wa-quote-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (quote) {
          dispatchWhatsApp({
            phone: quote.customer?.phone,
            text: buildQuotationWhatsAppMessage(quote, store),
            doc: quote,
            store,
            isQuotation: true
          });
        }
      };
    });

    // Print / View Quotation
    container.querySelectorAll('.print-quote-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (quote) openPrintQuotationModal(quote);
      };
    });

    // Edit Full Quotation
    container.querySelectorAll('.edit-full-quote-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (quote) {
          if (quote.status === 'Approved' || quote.status === 'Converted') {
            showToast(`Quotation #${quote.quotationNumber} is ${quote.status.toLowerCase()} and cannot be edited.`, 'warning');
            return;
          }
          openCreateQuotationModal(quote);
        }
      };
    });

    // Approve Quote
    container.querySelectorAll('.approve-quote-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        store.approveQuotation(id);
        showToast('Quotation marked as Approved by client', 'success');
        render();
      };
    });

    // Convert to Official Invoice
    container.querySelectorAll('.convert-quote-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (!quote) return;

        if (isQuotationExpired(quote)) {
          const expDateFormatted = formatDate(quote.expiryDate);
          const confirmMsg = `Note: This quotation #${quote.quotationNumber} expired on ${expDateFormatted}.\n\nProduct costs may have changed since then. Would you still like to convert at the quoted price?\n\n• Click [OK] / Proceed to honor the deal and convert to invoice.\n• Click [Cancel] to review and update current prices first.`;
          const proceed = confirm(confirmMsg);
          if (!proceed) {
            if (confirm(`Would you like to edit Quotation #${quote.quotationNumber} now to update pricing or extend validity?`)) {
              openCreateQuotationModal(quote);
            }
            return;
          }
        }

        openConvertQuotationModal(quote);
      };
    });

    // View linked invoice pill click
    container.querySelectorAll('.view-linked-inv-pill-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const invNo = btn.getAttribute('data-inv');
        const order = (store.orders || []).find(o => o.invoiceNumber === invNo || o.id === invNo);
        if (order) {
          openInvoiceModal(order, store);
        } else {
          showToast(`Invoice #${invNo} record is registered in Purchase History`, 'info');
        }
      };
    });

    // View already converted invoice
    container.querySelectorAll('.view-converted-inv-btn').forEach(btn => {
      btn.onclick = () => {
        const invId = btn.getAttribute('data-invid');
        const invNo = btn.getAttribute('data-invno');
        const qid = btn.getAttribute('data-qid');
        const qno = btn.getAttribute('data-qno');
        const order = (store.orders || []).find(o => 
          (invId && o.id === invId) || 
          (invNo && o.invoiceNumber === invNo) || 
          (qid && o.linkedQuotationId === qid) || 
          (qno && o.linkedQuotationNumber === qno)
        );
        if (order) {
          openInvoiceModal(order, store);
        } else {
          showToast('Linked invoice record found in Purchase History', 'info');
        }
      };
    });

    // Delete Quotation
    container.querySelectorAll('.delete-quote-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (quote && confirm(`Delete quotation "${quote.quotationNumber}" for ${quote.customer?.name || 'Customer'}? You can recover it anytime from the Recycle Bin.`)) {
          store.deleteQuotation(id);
          showToast(`Quotation ${quote.quotationNumber} moved to Recycle Bin.`, 'info');
          render();
        }
      };
    });

    // Click Quotation Number -> Open Quotation Preview Modal (all statuses including Pending)
    container.querySelectorAll('.quote-number-val').forEach(el => {
      el.onclick = (e) => {
        e.stopPropagation();
        const id = el.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (quote) {
          openPrintQuotationModal(quote);
        }
      };
    });

    // Edit Quotation Number (Dedicated pencil button beside Pending quotation numbers)
    container.querySelectorAll('.edit-quote-no-btn').forEach(el => {
      el.onclick = (e) => {
        e.stopPropagation();
        const id = el.getAttribute('data-id');
        const quote = store.quotations.find(q => q.id === id);
        if (quote) {
          if (quote.status === 'Approved' || quote.status === 'Converted') {
            showToast(`Quotation #${quote.quotationNumber} is ${quote.status.toLowerCase()} and its number cannot be edited.`, 'warning');
            return;
          }
          openEditQuotationNumberModal(quote);
        }
      };
    });
  }

  function attachEvents() {
    // Search input
    const searchInp = container.querySelector('#quote-search-input');
    const clearBtn = container.querySelector('#clear-quote-search');
    if (searchInp) {
      searchInp.oninput = (e) => {
        searchQuery = e.target.value;
        if (clearBtn) clearBtn.style.display = searchQuery ? 'block' : 'none';
        refreshTable();
      };
    }

    if (clearBtn) {
      clearBtn.onclick = () => {
        searchQuery = '';
        if (searchInp) searchInp.value = '';
        clearBtn.style.display = 'none';
        refreshTable();
      };
    }

    // Filter pills (neutral pills)
    container.querySelectorAll('.quote-pill-btn, .quote-filter-btn').forEach(btn => {
      btn.onclick = () => {
        statusFilter = btn.getAttribute('data-status');
        render();
      };
    });

    // Date range filter
    const dateSel = container.querySelector('#quote-date-filter');
    if (dateSel) {
      dateSel.onchange = (e) => {
        dateFilter = e.target.value;
        render();
      };
    }

    // Client filter
    const clientSel = container.querySelector('#quote-client-filter');
    if (clientSel) {
      clientSel.onchange = (e) => {
        clientFilter = e.target.value;
        render();
      };
    }

    // Sort filter dropdown
    const sortSel = container.querySelector('#quote-sort-filter');
    if (sortSel) {
      sortSel.onchange = (e) => {
        const val = e.target.value;
        if (val === 'date_desc') { sortField = 'date'; sortDirection = 'desc'; }
        else if (val === 'date_asc') { sortField = 'date'; sortDirection = 'asc'; }
        else if (val === 'total_desc') { sortField = 'total'; sortDirection = 'desc'; }
        else if (val === 'total_asc') { sortField = 'total'; sortDirection = 'asc'; }
        else if (val === 'customer_asc') { sortField = 'customer'; sortDirection = 'asc'; }
        else if (val === 'number_asc') { sortField = 'number'; sortDirection = 'asc'; }
        render();
      };
    }

    // Keyboard shortcut '/' to focus search input
    if (window._globalQuoteSlashHandler) {
      window.removeEventListener('keydown', window._globalQuoteSlashHandler);
    }
    window._globalQuoteSlashHandler = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !document.activeElement?.isContentEditable) {
        const inp = container.querySelector('#quote-search-input');
        if (inp) {
          e.preventDefault();
          inp.focus();
          inp.select();
        }
      }
    };
    window.addEventListener('keydown', window._globalQuoteSlashHandler);

    // Create quote button
    const createBtn = container.querySelector('#create-new-quote-btn');
    if (createBtn) {
      createBtn.onclick = () => openCreateQuotationModal(null);
    }

    // Column sorting headers
    container.querySelectorAll('.sortable-quote-th').forEach(th => {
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

    attachRowEvents();
  }

  // Ensure a persistent modal portal exists on document.body so modals are never wiped by background re-renders
  function getQuotationModalBox() {
    let mb = document.getElementById('quotation-modal-box');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = 'quotation-modal-box';
      document.body.appendChild(mb);
    }
    return mb;
  }

    // --- CONVERT QUOTATION TO OFFICIAL INVOICE (LIVE PREVIEW & EDIT MODAL) ---
  function openConvertQuotationModal(quote) {
    const modalBox = getQuotationModalBox();
    const autoInvNo = store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : `IN-TS-${new Date().getFullYear()}-00001`;
    const defaultInvNo = autoInvNo;

    // Clone items so edits only apply to the generated invoice without mutating stored quotation
    let editableItems = (quote.items || []).map((it, i) => ({
      id: it.id || `item-${i}-${Date.now()}`,
      productId: it.productId || null,
      name: it.name || '',
      sku: it.itemCode || it.sku || '',
      itemCode: it.itemCode || it.sku || '',
      warranty: it.warranty || '1 Year Warranty',
      unitPrice: Number(it.unitPrice) || 0,
      discountPrice: Number(it.discountPrice) || 0,
      quantity: Number(it.quantity) || 1,
      category: it.category || 'General'
    }));

    if (editableItems.length === 0) {
      editableItems.push({
        id: `item-0-${Date.now()}`,
        productId: null,
        name: 'IT / CCTV Hardware & Service',
        sku: 'GEN-01',
        itemCode: 'GEN-01',
        warranty: '1 Year Warranty',
        unitPrice: Number(quote.grandTotal) || 0,
        discountPrice: 0,
        quantity: 1,
        category: 'General'
      });
    }

    let customerName = quote.customer?.name || '';
    let customerPhone = quote.customer?.phone || '';
    let customerAddress = quote.customer?.address || '';
    let invoiceDate = new Date().toISOString().slice(0, 10);
    let invoiceNumber = defaultInvNo;
    let paymentStatus = 'Paid'; // 'Paid' | 'Due' | 'Advance'
    let paymentMethod = 'Bank Transfer'; // 'Bank Transfer' | 'Cash' | 'Card' | 'Cheque'
    let overallDiscount = Number(quote.discount) || 0;
    let serviceCharges = 0;
    let customPaidAmount = null;

    function calculateTotals() {
      const subtotal = editableItems.reduce((acc, it) => {
        const netUnit = Math.max(0, it.unitPrice - it.discountPrice);
        return acc + (netUnit * it.quantity);
      }, 0);
      const grandTotal = Math.max(0, subtotal - overallDiscount + serviceCharges);
      let advance = 0;
      let balance = 0;
      if (paymentStatus === 'Paid') {
        advance = grandTotal;
        balance = 0;
      } else if (paymentStatus === 'Due') {
        advance = 0;
        balance = grandTotal;
      } else if (paymentStatus === 'Advance') {
        const amt = customPaidAmount !== null ? customPaidAmount : Math.round(grandTotal * 0.5);
        advance = Math.min(grandTotal, Math.max(0, amt));
        balance = Math.max(0, grandTotal - advance);
      }
      return { subtotal, grandTotal, advance, balance };
    }

    function renderModal() {
      const { subtotal, grandTotal, advance, balance } = calculateTotals();

      modalBox.innerHTML = `
        <div class="modal-backdrop" style="position: fixed; inset: 0; background: rgba(11,20,40,0.85); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; z-index: 1300; padding: 1rem;">
          <div class="erp-card convert-quote-modal-card" style="width: 100%; max-width: 950px; max-height: 94vh; background: #ffffff; border-radius: 14px; box-shadow: 0 25px 60px rgba(0,0,0,0.45); border: 1px solid #cbd5e1; display: flex; flex-direction: column; overflow: hidden;">
            
            <!-- Modal Header -->
            <div style="background: #0f172a; color: #ffffff; padding: 0.9rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; border-bottom: 1px solid rgba(255,255,255,0.12);">
              <div style="display: flex; align-items: center; gap: 0.65rem;">
                <div style="width: 32px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); display: flex; align-items: center; justify-content: center; font-size: 1.05rem;"></div>
                <div>
                  <h3 style="font-size: 1.05rem; font-weight: 800; margin: 0; color: #ffffff;">Convert Quotation to Official Invoice — Preview &amp; Edit</h3>
                  <div style="font-size: 0.74rem; color: #94a3b8; margin-top: 1px;">
                    Quotation #${quote.quotationNumber} • Verify items, edit quantities or pricing, and finalize payment terms before generating invoice.
                  </div>
                </div>
              </div>
              <button id="close-convert-modal" style="background: none; border: none; font-size: 1.35rem; color: #cbd5e1; cursor: pointer; padding: 4px 8px; line-height: 1;">Close</button>
            </div>

            <!-- Scrollable Content Body -->
            <div style="padding: 1.15rem 1.25rem; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 1rem; font-family: Inter, sans-serif;">
              
              <!-- SECTION 1: INVOICE META & CUSTOMER DETAILS -->
              <div class="convert-modal-section" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.85rem 1rem;">
                <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin-bottom: 0.65rem;">
                  1. Invoice Number &amp; Customer Information
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem;">
                  <div>
                    <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #334155; margin-bottom: 3px;">Official Invoice # *</label>
                    <input type="text" id="convert-inv-no-input" class="erp-input" value="${invoiceNumber}" style="font-family: monospace; font-size: 0.92rem; font-weight: 800; color: #1d68f0; border: 1.5px solid #93c5fd; width: 100%; padding: 5px 8px;" required />
                    <div style="display: flex; gap: 0.35rem; margin-top: 4px;">
                      <button type="button" id="btn-use-auto-inv" style="font-size: 0.68rem; padding: 2px 8px; background: #eff6ff; color: #1d68f0; border: 1px solid #bfdbfe; border-radius: 4px; cursor: pointer; font-weight: 700;">↻ Reset to Auto Invoice # (${autoInvNo})</button>
                    </div>
                  </div>
                  <div>
                    <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #334155; margin-bottom: 3px;">Invoice Date</label>
                    <input type="date" id="convert-date-input" class="erp-input" value="${invoiceDate}" style="font-size: 0.82rem; padding: 5px 8px; width: 100%;" />
                  </div>
                  <div>
                    <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #334155; margin-bottom: 3px;">Customer Name *</label>
                    <input type="text" id="convert-cust-name" class="erp-input" value="${customerName}" placeholder="Client Name" style="font-size: 0.82rem; font-weight: 700; padding: 5px 8px; width: 100%;" required />
                  </div>
                  <div>
                    <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #334155; margin-bottom: 3px;">Phone Number</label>
                    <input type="text" id="convert-cust-phone" class="erp-input" value="${customerPhone}" placeholder="07XXXXXXXX" style="font-size: 0.82rem; padding: 5px 8px; width: 100%;" />
                  </div>
                </div>
              </div>

              <!-- SECTION 2: PAYMENT TERMS & METHOD -->
              <div class="convert-modal-section" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.85rem 1rem;">
                <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; margin-bottom: 0.65rem;">
                  2. Payment Status &amp; Method
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; align-items: flex-end;">
                  <div>
                    <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #334155; margin-bottom: 3px;">Payment Status</label>
                    <select id="convert-payment-status" class="erp-input" style="font-weight: 700; font-size: 0.82rem; padding: 5px 8px; width: 100%;">
                      <option value="Paid" ${paymentStatus === 'Paid' ? 'selected' : ''}>Paid in Full (Zero Balance Due)</option>
                      <option value="Due" ${paymentStatus === 'Due' ? 'selected' : ''}>Full Balance Due (Pending Payment)</option>
                      <option value="Advance" ${paymentStatus === 'Advance' ? 'selected' : ''}>Partial Advance Paid</option>
                    </select>
                  </div>
                  <div>
                    <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #334155; margin-bottom: 3px;">Payment Method</label>
                    <select id="convert-payment-method" class="erp-input" style="font-weight: 700; font-size: 0.82rem; padding: 5px 8px; width: 100%;">
                      <option value="Bank Transfer" ${paymentMethod === 'Bank Transfer' ? 'selected' : ''}>Bank Transfer / Direct Deposit</option>
                      <option value="Cash" ${paymentMethod === 'Cash' ? 'selected' : ''}>Cash Payment</option>
                      <option value="Card" ${paymentMethod === 'Card' ? 'selected' : ''}>Credit / Debit Card</option>
                      <option value="Cheque" ${paymentMethod === 'Cheque' ? 'selected' : ''}>Cheque</option>
                    </select>
                  </div>
                  ${paymentStatus === 'Advance' ? `
                    <div>
                      <label style="display: block; font-size: 0.74rem; font-weight: 700; color: #047857; margin-bottom: 3px;">Advance Amount Received (Rs.) *</label>
                      <input type="number" id="convert-advance-input" class="erp-input" value="${advance}" min="0" max="${grandTotal}" style="font-weight: 800; color: #047857; font-family: monospace; font-size: 0.88rem; padding: 5px 8px; width: 100%;" />
                    </div>
                  ` : ''}
                </div>
              </div>

              <!-- SECTION 3: BILLED LINE ITEMS TABLE (LIVE EDITABLE) -->
              <div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                  <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569;">
                    3. Billed Line Items (${editableItems.length})
                  </div>
                  <button type="button" id="btn-add-convert-item" class="erp-btn erp-btn-sm" style="font-size: 0.72rem; font-weight: 700; background: #eff6ff; color: #1d68f0; border: 1px solid #bfdbfe; padding: 3px 8px; display: inline-flex; align-items: center; gap: 4px; border-radius: 6px;">
                    + Add Line Item
                  </button>
                </div>
                
                <div class="convert-modal-table-wrap" style="border: 1px solid #cbd5e1; border-radius: 8px; overflow-x: auto; background: #ffffff;">
                  <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
                    <thead>
                      <tr class="convert-modal-thead-row" style="background: #f1f5f9; color: #334155; text-align: left; border-bottom: 1px solid #cbd5e1;">
                        <th style="padding: 6px 8px; width: 30px; text-align: center;">#</th>
                        <th style="padding: 6px 8px; min-width: 200px;">Description</th>
                        <th style="padding: 6px 8px; width: 115px;">Warranty</th>
                        <th style="padding: 6px 8px; width: 105px; text-align: right;">Unit Price (Rs.)</th>
                        <th style="padding: 6px 8px; width: 90px; text-align: right;">Disc. (Rs.)</th>
                        <th style="padding: 6px 8px; width: 65px; text-align: center;">Qty</th>
                        <th style="padding: 6px 8px; width: 110px; text-align: right;">Total (Rs.)</th>
                        <th style="padding: 6px 8px; width: 35px; text-align: center;"></th>
                      </tr>
                    </thead>
                    <tbody id="convert-items-tbody">
                      ${editableItems.map((it, idx) => {
                        const lineTotal = Math.max(0, (it.unitPrice - it.discountPrice) * it.quantity);
                        return `
                          <tr style="border-bottom: 1px solid #e2e8f0;" data-idx="${idx}">
                            <td style="padding: 5px 6px; text-align: center; color: #64748b; font-weight: 700;">${idx + 1}</td>
                            <td style="padding: 5px 6px;">
                              <input type="text" class="erp-input item-name-input" value="${it.name.replace(/"/g, '&quot;')}" data-idx="${idx}" style="padding: 3px 6px; font-size: 11px; font-weight: 600; width: 100%;" required />
                            </td>
                            <td style="padding: 5px 6px;">
                              <input type="text" class="erp-input item-warranty-input" value="${it.warranty.replace(/"/g, '&quot;')}" data-idx="${idx}" style="padding: 3px 6px; font-size: 10.5px; width: 100%;" />
                            </td>
                            <td style="padding: 5px 6px; text-align: right;">
                              <input type="number" class="erp-input item-price-input" value="${it.unitPrice}" data-idx="${idx}" min="0" step="1" style="padding: 3px 6px; font-size: 11px; text-align: right; width: 100%; font-family: monospace; font-weight: 700;" required />
                            </td>
                            <td style="padding: 5px 6px; text-align: right;">
                              <input type="number" class="erp-input item-disc-input" value="${it.discountPrice}" data-idx="${idx}" min="0" step="1" style="padding: 3px 6px; font-size: 11px; text-align: right; width: 100%; font-family: monospace;" />
                            </td>
                            <td style="padding: 5px 6px; text-align: center;">
                              <input type="number" class="erp-input item-qty-input" value="${it.quantity}" data-idx="${idx}" min="1" step="1" style="padding: 3px 6px; font-size: 11px; text-align: center; width: 100%; font-weight: 800;" required />
                            </td>
                            <td style="padding: 5px 6px; text-align: right; font-weight: 800; font-family: monospace; color: #0f172a; white-space: nowrap;">
                              ${lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td style="padding: 5px 6px; text-align: center;">
                              <button type="button" class="btn-remove-item" data-idx="${idx}" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 2px 4px; font-size: 13px;" title="Remove Item">Close</button>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- SECTION 4: FINANCIAL SUMMARY & TOTALS -->
              <div class="convert-modal-summary" style="background: #f1f5f9; border-radius: 10px; padding: 0.85rem 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.85rem;">
                <div style="display: flex; gap: 1.25rem; flex-wrap: wrap;">
                  <div>
                    <label style="font-size: 0.72rem; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Overall Discount (Rs.)</label>
                    <input type="number" id="convert-overall-discount" class="erp-input" value="${overallDiscount}" min="0" step="1" style="width: 115px; font-size: 0.82rem; padding: 3px 6px; font-family: monospace;" />
                  </div>
                  <div>
                    <label style="font-size: 0.72rem; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Service Charges (Rs.)</label>
                    <input type="number" id="convert-service-charges" class="erp-input" value="${serviceCharges}" min="0" step="1" style="width: 115px; font-size: 0.82rem; padding: 3px 6px; font-family: monospace;" />
                  </div>
                </div>

                <div style="display: flex; align-items: center; gap: 1.15rem;">
                  <div style="text-align: right;">
                    <div style="font-size: 0.7rem; font-weight: 700; color: #64748b; text-transform: uppercase;">Subtotal: Rs. ${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                    <div style="font-size: 1.25rem; font-weight: 900; color: #1d68f0; font-family: monospace;">
                      Rs. ${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div style="text-align: right; border-left: 1px solid #cbd5e1; padding-left: 1.15rem;">
                    <div style="font-size: 0.7rem; font-weight: 700; color: ${balance === 0 ? '#059669' : '#dc2626'}; text-transform: uppercase;">
                      ${balance === 0 ? 'Full Payment' : (advance > 0 ? 'Balance Due (Partial)' : 'Total Due')}
                    </div>
                    <div style="font-size: 1.1rem; font-weight: 800; color: ${balance === 0 ? '#059669' : '#dc2626'}; font-family: monospace;">
                      Rs. ${(balance === 0 ? advance : balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Warning Banner -->
              <div class="convert-modal-warning" style="font-size: 0.72rem; color: #b45309; line-height: 1.4; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 0.5rem 0.75rem; display: flex; align-items: center; gap: 0.45rem;">
                <span style="font-size: 0.95rem;"></span>
                <span><b>Live Stock Depletion:</b> Stock for confirmed items will automatically be deducted. The quotation status will be updated to <b>Converted</b> with this invoice linked.</span>
              </div>

            </div>

            <!-- Modal Footer -->
            <div class="convert-modal-footer" style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 0.75rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; flex-wrap: wrap; gap: 0.65rem;">
              <button type="button" id="cancel-convert-modal" class="erp-btn erp-btn-outline" style="font-weight: 700; padding: 0.45rem 1.1rem;">Cancel</button>
              <button type="button" id="confirm-convert-btn" class="erp-btn erp-btn-primary" style="font-weight: 800; padding: 0.55rem 1.5rem; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border: none; font-size: 0.9rem; box-shadow: 0 4px 14px rgba(16,185,129,0.35);">
                Confirm &amp; Issue Official Invoice
              </button>
            </div>

          </div>
        </div>
      `;

      attachModalEvents();
    }

    function attachModalEvents() {
      const close = () => { modalBox.innerHTML = ''; };
      const closeBtn = modalBox.querySelector('#close-convert-modal');
      const cancelBtn = modalBox.querySelector('#cancel-convert-modal');
      if (closeBtn) closeBtn.onclick = close;
      if (cancelBtn) cancelBtn.onclick = close;

      // Meta inputs
      const invInput = modalBox.querySelector('#convert-inv-no-input');
      const dateInput = modalBox.querySelector('#convert-date-input');
      const nameInput = modalBox.querySelector('#convert-cust-name');
      const phoneInput = modalBox.querySelector('#convert-cust-phone');
      const statusSelect = modalBox.querySelector('#convert-payment-status');
      const methodSelect = modalBox.querySelector('#convert-payment-method');
      const overallDiscInput = modalBox.querySelector('#convert-overall-discount');
      const serviceChargesInput = modalBox.querySelector('#convert-service-charges');
      const btnQuoteNo = modalBox.querySelector('#btn-use-quote-no');
      const btnAutoInv = modalBox.querySelector('#btn-use-auto-inv');

      if (invInput) invInput.oninput = (e) => { invoiceNumber = e.target.value.trim(); };
      if (dateInput) dateInput.onchange = (e) => { invoiceDate = e.target.value; };
      if (nameInput) nameInput.oninput = (e) => { customerName = e.target.value; };
      if (phoneInput) phoneInput.oninput = (e) => { customerPhone = e.target.value; };
      
      if (statusSelect) {
        statusSelect.onchange = (e) => {
          paymentStatus = e.target.value;
          renderModal();
        };
      }

      if (methodSelect) {
        methodSelect.onchange = (e) => { paymentMethod = e.target.value; };
      }

      const advanceInput = modalBox.querySelector('#convert-advance-input');
      if (advanceInput) {
        advanceInput.oninput = (e) => {
          customPaidAmount = parseFloat(e.target.value) || 0;
          const { subtotal, grandTotal } = calculateTotals();
          const balanceEl = modalBox.querySelectorAll('#convert-items-tbody'); // trigger live refresh
        };
        advanceInput.onchange = () => renderModal();
      }

      if (overallDiscInput) {
        overallDiscInput.onchange = (e) => {
          overallDiscount = Math.max(0, parseFloat(e.target.value) || 0);
          renderModal();
        };
      }

      if (serviceChargesInput) {
        serviceChargesInput.onchange = (e) => {
          serviceCharges = Math.max(0, parseFloat(e.target.value) || 0);
          renderModal();
        };
      }

      if (btnQuoteNo && invInput) {
        btnQuoteNo.onclick = () => {
          invoiceNumber = quote.quotationNumber;
          invInput.value = invoiceNumber;
        };
      }

      if (btnAutoInv && invInput) {
        btnAutoInv.onclick = () => {
          invoiceNumber = autoInvNo;
          invInput.value = invoiceNumber;
        };
      }

      // Line items change listeners
      modalBox.querySelectorAll('.item-name-input').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (editableItems[idx]) editableItems[idx].name = e.target.value;
        };
      });

      modalBox.querySelectorAll('.item-warranty-input').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (editableItems[idx]) editableItems[idx].warranty = e.target.value;
        };
      });

      modalBox.querySelectorAll('.item-price-input').forEach(inp => {
        inp.onchange = (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (editableItems[idx]) {
            editableItems[idx].unitPrice = Math.max(0, parseFloat(e.target.value) || 0);
            renderModal();
          }
        };
      });

      modalBox.querySelectorAll('.item-disc-input').forEach(inp => {
        inp.onchange = (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (editableItems[idx]) {
            editableItems[idx].discountPrice = Math.max(0, parseFloat(e.target.value) || 0);
            renderModal();
          }
        };
      });

      modalBox.querySelectorAll('.item-qty-input').forEach(inp => {
        inp.onchange = (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (editableItems[idx]) {
            editableItems[idx].quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
            renderModal();
          }
        };
      });

      // Remove item button
      modalBox.querySelectorAll('.btn-remove-item').forEach(btn => {
        btn.onclick = (e) => {
          const idx = parseInt(btn.dataset.idx, 10);
          if (editableItems.length <= 1) {
            showToast('Invoice must contain at least 1 item.', 'warning');
            return;
          }
          editableItems.splice(idx, 1);
          renderModal();
        };
      });

      // Add item button
      const addBtn = modalBox.querySelector('#btn-add-convert-item');
      if (addBtn) {
        addBtn.onclick = () => {
          editableItems.push({
            id: `item-${editableItems.length}-${Date.now()}`,
            productId: null,
            name: '',
            sku: 'CUSTOM',
            itemCode: 'CUSTOM',
            warranty: '1 Year Warranty',
            unitPrice: 0,
            discountPrice: 0,
            quantity: 1,
            category: quote.category || 'General'
          });
          renderModal();
        };
      }

      // Confirm button
      const confirmBtn = modalBox.querySelector('#confirm-convert-btn');
      if (confirmBtn) {
        confirmBtn.onclick = () => {
          const liveInvInputVal = modalBox.querySelector('#convert-inv-no-input')?.value;
          const chosenInvNo = (liveInvInputVal || invoiceNumber || '').trim() || autoInvNo;
          const { grandTotal, advance, balance } = calculateTotals();

          if (!customerName || !customerName.trim()) {
            showToast('Please enter a customer name for the invoice.', 'error');
            return;
          }

          if (editableItems.length === 0) {
            showToast('Invoice must contain at least 1 item.', 'error');
            return;
          }

          const overrides = {
            invoiceNumber: chosenInvNo,
            date: invoiceDate,
            customer: {
              ...(quote.customer || {}),
              name: customerName.trim(),
              phone: customerPhone.trim(),
              address: customerAddress.trim()
            },
            items: editableItems,
            discount: overallDiscount,
            serviceCharges,
            grandTotal,
            advancePayment: paymentStatus === 'Paid' ? grandTotal : (paymentStatus === 'Advance' ? advance : 0),
            paymentStatus: paymentStatus === 'Paid' ? 'Paid' : 'Partial / Balance Due',
            paymentMethod
          };

          const newOrder = store.convertQuotationToInvoice(quote.id, 'Admin', chosenInvNo, overrides);
          if (newOrder) {
            showToast(`Quotation converted to official invoice ${newOrder.invoiceNumber}!`, 'success');
            close();
            if (statusFilter === 'Approved' || statusFilter === 'Pending') {
              statusFilter = 'all';
            }
            render();
            openInvoiceModal(newOrder, store);
          } else {
            showToast('Failed to convert quotation. Please try again.', 'error');
          }
        };
      }
    }

    renderModal();
  }

  // --- EDIT QUOTATION NUMBER MODAL ---
  function openEditQuotationNumberModal(quote) {
    const modalBox = getQuotationModalBox();
    const autoNumber = store.getNextQuotationNumber ? store.getNextQuotationNumber() : `QT-TS-${new Date().getFullYear()}-00001`;

    modalBox.innerHTML = `
      <div style="position: fixed; inset: 0; background: rgba(11,20,40,0.75); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1300; padding: 1rem;">
        <div class="erp-card" style="width: 100%; max-width: 480px; background: #ffffff; padding: 1.5rem; border-radius: 12px; box-shadow: 0 25px 50px rgba(0,0,0,0.3); border: 1px solid #cbd5e1;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid #e2e8f0;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="font-size: 1.25rem;"></span>
              <h3 style="font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0;">Edit Quotation Number</h3>
            </div>
            <button id="close-edit-no-modal" style="background: none; border: none; font-size: 1.35rem; color: #94a3b8; cursor: pointer; padding: 2px 6px;">Close</button>
          </div>

          <div style="margin-bottom: 1.25rem;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem; margin-bottom: 1rem; font-size: 0.8rem; line-height: 1.5;">
              <div style="color: #64748b;">Customer: <strong style="color: #0f172a;">${quote.customer?.name || 'Customer'}</strong></div>
              <div style="color: #64748b;">Current Number: <span style="font-family: monospace; font-weight: 800; color: #1d68f0;">${quote.quotationNumber}</span></div>
            </div>

            <label style="font-size: 0.8rem; font-weight: 800; color: #1e293b; display: block; margin-bottom: 5px;">
              Quotation Number *
            </label>
            <div style="display: flex; gap: 0.5rem; align-items: center;">
              <input type="text" id="custom-quote-no-input" class="erp-input" value="${quote.quotationNumber || ''}" 
                style="flex: 1; font-family: monospace; font-size: 1.05rem; font-weight: 800; color: #1d68f0; letter-spacing: 0.5px; padding: 0.55rem 0.75rem; border: 1.5px solid #93c5fd;" 
                placeholder="e.g. QT-TS-${new Date().getFullYear()}-00001" autocomplete="off" />
              <button type="button" id="btn-suggest-auto-no" class="erp-btn erp-btn-sm" style="font-size: 0.72rem; padding: 0.55rem 0.75rem; background: #e0f2fe; color: #0284c7; border: 1px solid #bae6fd; font-weight: 700; white-space: nowrap;" title="Suggest next auto sequence">
                ↺ Next Auto
              </button>
            </div>
            <div style="font-size: 0.74rem; color: #64748b; margin-top: 6px; line-height: 1.4;">
              <b>Note:</b> The quotation number will update everywhere in the system. When printing, this exact edited quotation number will appear on the printed document.
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.6rem; border-top: 1px solid #e2e8f0; padding-top: 0.85rem;">
            <button type="button" id="cancel-edit-no-modal" class="erp-btn erp-btn-outline" style="font-weight: 700;">Cancel</button>
            <button type="button" id="save-edit-no-btn" class="erp-btn erp-btn-primary" style="font-weight: 800; padding: 0.5rem 1.4rem;">
              Save Number
            </button>
          </div>
        </div>
      </div>
    `;

    const close = () => { modalBox.innerHTML = ''; };
    const closeBtn = modalBox.querySelector('#close-edit-no-modal');
    const cancelBtn = modalBox.querySelector('#cancel-edit-no-modal');
    if (closeBtn) closeBtn.onclick = close;
    if (cancelBtn) cancelBtn.onclick = close;

    const input = modalBox.querySelector('#custom-quote-no-input');
    const autoBtn = modalBox.querySelector('#btn-suggest-auto-no');
    if (autoBtn && input) {
      autoBtn.onclick = () => {
        input.value = autoNumber;
        input.focus();
      };
    }

    if (input) {
      input.focus();
      input.select();
    }

    const saveBtn = modalBox.querySelector('#save-edit-no-btn');
    if (saveBtn && input) {
      const handleSave = () => {
        const newNo = input.value.trim();
        if (!newNo) {
          showToast('Quotation number cannot be empty', 'warning');
          return;
        }
        if (newNo !== quote.quotationNumber) {
          const duplicate = (store.quotations || []).find(q => q.id !== quote.id && (q.quotationNumber || '').toLowerCase() === newNo.toLowerCase());
          if (duplicate) {
            if (!confirm(`Warning: Quotation number "${newNo}" already exists for ${duplicate.customer?.name || 'another quotation'}. Proceed anyway?`)) {
              return;
            }
          }
          store.updateQuotation(quote.id, { quotationNumber: newNo });
          quote.quotationNumber = newNo;
          showToast(`Quotation number updated to ${newNo}!`, 'success');
        }
        close();
        render();
      };

      saveBtn.onclick = handleSave;
      input.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSave();
        } else if (e.key === 'Escape') {
          close();
        }
      };
    }
  }

  // --- PRINT FORMAL QUOTATION MODAL (MATCHING EXACT EXCEL INVOICE DESIGN) ---
  function openPrintQuotationModal(quote) {
    openQuotationModal(quote, store, {
      onUpdate: () => render(),
      onClose: () => render()
    });
  }

  // --- CREATE OR EDIT QUOTATION MODAL WITH CATEGORY PRODUCT PICKER & COMPREHENSIVE DISCOUNT ENGINE ---
  function openCreateQuotationModal(quoteToEdit = null) {
    const modalBox = getQuotationModalBox();
    const isEditMode = Boolean(quoteToEdit && typeof quoteToEdit === 'object' && quoteToEdit.id && typeof quoteToEdit.id === 'string' && quoteToEdit.id.startsWith('quot-'));
    const targetQuote = isEditMode ? quoteToEdit : null;
    let quoteItems = isEditMode
      ? JSON.parse(JSON.stringify(targetQuote.items || [])).map(it => ({
          productId: it.productId || '',
          itemCode: it.itemCode || it.sku || '',
          name: it.name || '',
          warranty: it.warranty || '1 Year Warranty',
          unitPrice: Number(it.unitPrice || 0),
          discountPrice: Number(it.discountPrice !== undefined ? it.discountPrice : (it.discount || 0)),
          quantity: Number(it.quantity || 1)
        }))
      : [];
    let initialQuoteDate = isEditMode && targetQuote.date ? targetQuote.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
    let initialValidityPreset = '30';
    let initialExpiryDate = '';
    if (isEditMode && targetQuote.expiryDate) {
      initialExpiryDate = String(targetQuote.expiryDate).slice(0, 10);
      const qDateMs = new Date(initialQuoteDate).getTime();
      const expDateMs = new Date(initialExpiryDate).getTime();
      const diffDays = Math.round((expDateMs - qDateMs) / (1000 * 60 * 60 * 24));
      if ([7, 14, 30, 60].includes(diffDays)) {
        initialValidityPreset = String(diffDays);
      } else {
        initialValidityPreset = 'custom';
      }
    } else {
      const d = new Date(initialQuoteDate);
      d.setDate(d.getDate() + 30);
      initialExpiryDate = d.toISOString().slice(0, 10);
    }

    let initialQuoteNumber = isEditMode
      ? (targetQuote.quotationNumber || '')
      : (store.getNextQuotationNumber ? store.getNextQuotationNumber() : `QT-TS-${new Date().getFullYear()}-00001`);
    let currentQuoteNumber = initialQuoteNumber;
    let formData = {
      name: isEditMode ? (targetQuote.customer?.name || '') : '',
      phone: isEditMode ? (targetQuote.customer?.phone || '') : '',
      address: isEditMode ? (targetQuote.customer?.address || '') : '',
      category: isEditMode ? (targetQuote.category || '') : '',
      date: initialQuoteDate,
      validityPreset: initialValidityPreset,
      expiryDate: initialExpiryDate,
      terms: isEditMode ? (targetQuote.terms || 'Price valid for 30 days. 50% advance on confirmation.') : 'Price valid for 30 days. 50% advance on confirmation.',
      discount: isEditMode ? (targetQuote.discount || 0) : 0,
      serviceCharges: isEditMode ? (targetQuote.serviceCharges || 0) : 0
    };

    let catFilterVal = 'ALL';
    let searchQueryVal = '';

    function renderModalContent() {
      // Capture currently typed inputs before re-render if elements exist
      if (modalBox.querySelector('#quote-number-input')) {
        currentQuoteNumber = modalBox.querySelector('#quote-number-input').value.trim() || currentQuoteNumber;
      }
      if (modalBox.querySelector('#quote-cx-name')) {
        formData.name = modalBox.querySelector('#quote-cx-name').value;
      }
      if (modalBox.querySelector('#quote-cx-phone')) {
        formData.phone = modalBox.querySelector('#quote-cx-phone').value;
      }
      if (modalBox.querySelector('#quote-cx-address')) {
        formData.address = modalBox.querySelector('#quote-cx-address').value;
      }
      if (modalBox.querySelector('#quote-category')) {
        formData.category = modalBox.querySelector('#quote-category').value;
      }
      if (modalBox.querySelector('#quote-date-input')) {
        formData.date = modalBox.querySelector('#quote-date-input').value;
      }
      if (modalBox.querySelector('#quote-validity-preset')) {
        formData.validityPreset = modalBox.querySelector('#quote-validity-preset').value;
      }
      if (modalBox.querySelector('#quote-expiry-input')) {
        formData.expiryDate = modalBox.querySelector('#quote-expiry-input').value;
      }
      if (modalBox.querySelector('#quote-terms')) {
        formData.terms = modalBox.querySelector('#quote-terms').value;
      }
      if (modalBox.querySelector('#quote-discount')) {
        formData.discount = parseFloat(modalBox.querySelector('#quote-discount').value) || 0;
      }
      if (modalBox.querySelector('#quote-service-charges')) {
        formData.serviceCharges = parseFloat(modalBox.querySelector('#quote-service-charges').value) || 0;
      }
      if (modalBox.querySelector('#quote-catalog-filter-cat')) {
        catFilterVal = modalBox.querySelector('#quote-catalog-filter-cat').value;
      }
      if (modalBox.querySelector('#quote-catalog-search-kw')) {
        searchQueryVal = modalBox.querySelector('#quote-catalog-search-kw').value;
      }

      const grossSubtotal = quoteItems.reduce((sum, it) => sum + ((parseFloat(it.unitPrice) || 0) * (parseInt(it.quantity, 10) || 1)), 0);
      const lineDiscountsTotal = quoteItems.reduce((sum, it) => sum + ((parseFloat(it.discountPrice) || 0) * (parseInt(it.quantity, 10) || 1)), 0);
      const specialDiscountVal = parseFloat(formData.discount) || 0;
      const serviceChargesVal = parseFloat(formData.serviceCharges) || 0;
      const totalDiscountCombined = lineDiscountsTotal + specialDiscountVal;
      const grandTotal = Math.max(0, grossSubtotal - totalDiscountCombined + serviceChargesVal);

      modalBox.innerHTML = `
        <div style="position: fixed; inset: 0; background: rgba(11,20,40,0.8); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; z-index: 1200; padding: 1rem 1.5rem;">
          <div class="erp-card" style="width: 100%; max-width: 1350px; max-height: 96vh; overflow-y: auto; box-shadow: 0 25px 60px rgba(0,0,0,0.35); padding: 1.75rem 2rem; background: #ffffff; border-radius: 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; padding-bottom: 0.85rem; border-bottom: 1px solid #e2e8f0;">
              <div>
                <h3 style="font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0;">${isEditMode ? 'Edit Price Quotation / Estimate' : 'Create Price Quotation / Estimate'}</h3>
                <div style="font-size: 0.8rem; color: #64748b; margin-top: 3px;">${isEditMode ? `Editing quotation #${quoteToEdit.quotationNumber} — auto-calculates line discounts, special discounts & updates everywhere.` : 'Generates official Excel-standard quotation matching company invoice layout with exact discount calculations'}</div>
              </div>
              <button id="close-create-quote" style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; width: 34px; height: 34px; display: inline-flex; align-items: center; justify-content: center; font-size: 1.2rem; color: #64748b; cursor: pointer; transition: all 0.15s ease;" title="Close Modal">Close</button>
            </div>

            <form id="create-quote-form" style="display: flex; flex-direction: column; gap: 1rem;">
              <!-- Quotation Number, Date & Validity Period -->
              <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 8px; padding: 0.85rem 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
                <div style="display: flex; align-items: center; gap: 1.15rem; flex-wrap: wrap;">
                  <div>
                    <label style="font-size: 0.76rem; font-weight: 800; color: #0f172a; display: block; margin-bottom: 4px;">
                      Quotation # (Auto • Editable)
                    </label>
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
                      <input type="text" id="quote-number-input" class="erp-input" value="${currentQuoteNumber}" 
                        style="font-family: monospace; font-weight: 800; color: #1d68f0; font-size: 0.95rem; width: 175px; background: #ffffff; border: 1.5px solid #93c5fd; padding: 5px 8px;" 
                        title="Auto-generated quotation number. You can edit this number if needed." required />
                      <button type="button" id="btn-reset-quote-no" class="erp-btn erp-btn-sm" style="font-size: 0.72rem; padding: 4px 8px; background: #e0f2fe; color: #0284c7; border: 1px solid #bae6fd; font-weight: 700;" title="Reset to auto-generated sequence">
                        ↺ Reset
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style="font-size: 0.76rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 0.4rem; margin-bottom: 4px;">
                      <span>Quotation Date</span>
                      ${(store.canEditDate ? store.canEditDate() : false)
                        ? `<span style="color: #059669; font-size: 0.65rem; font-weight: 700; background: #ecfdf5; padding: 1px 5px; border-radius: 4px; border: 1px solid #a7f3d0;">Admin Editable</span>`
                        : `<span style="color: #64748b; font-size: 0.65rem; font-weight: 700; background: #f1f5f9; padding: 1px 5px; border-radius: 4px; border: 1px solid #e2e8f0;">Locked</span>`
                      }
                    </label>
                    <input type="date" id="quote-date-input" class="erp-input" value="${(store.canEditDate ? store.canEditDate() : false) ? (formData.date || new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10)}" 
                      ${(store.canEditDate ? store.canEditDate() : false) ? '' : 'disabled readonly'} 
                      style="padding: 5px 8px; font-size: 0.85rem; height: 32px; width: 145px; ${(store.canEditDate ? store.canEditDate() : false) ? 'font-weight: 700; color: #0f172a; border-color: #86efac; background: #ffffff;' : 'background: #f8fafc; color: #64748b; cursor: not-allowed; opacity: 0.85;'}" 
                      title="${(store.canEditDate ? store.canEditDate() : false) ? 'Change quotation date' : 'Date editing is locked by Admin. Enable in Settings > Quick Actions.'}" />
                  </div>

                  <div>
                    <label style="font-size: 0.76rem; font-weight: 800; color: #0f172a; display: block; margin-bottom: 4px;">
                      Validity Period &amp; Expiry
                    </label>
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
                      <select id="quote-validity-preset" class="erp-select" style="padding: 5px 8px; font-size: 0.85rem; height: 32px; font-weight: 700; color: #1e3a8a; border: 1.5px solid #93c5fd; background: #eff6ff; border-radius: 6px; cursor: pointer;">
                        <option value="7" ${formData.validityPreset === '7' ? 'selected' : ''}>7 Days</option>
                        <option value="14" ${formData.validityPreset === '14' ? 'selected' : ''}>14 Days</option>
                        <option value="30" ${formData.validityPreset === '30' ? 'selected' : ''}>30 Days (Standard)</option>
                        <option value="60" ${formData.validityPreset === '60' ? 'selected' : ''}>60 Days</option>
                        <option value="custom" ${formData.validityPreset === 'custom' ? 'selected' : ''}>Custom Expiry Date...</option>
                      </select>
                      <input type="date" id="quote-expiry-input" class="erp-input" value="${formData.expiryDate || ''}" 
                        ${formData.validityPreset === 'custom' ? '' : 'readonly'} 
                        style="padding: 5px 8px; font-size: 0.85rem; height: 32px; width: 145px; font-weight: 700; ${formData.validityPreset === 'custom' ? 'color: #0f172a; border-color: #f59e0b; background: #fffbeb;' : 'color: #475569; background: #f8fafc; border-color: #cbd5e1; cursor: default;'}" 
                        title="${formData.validityPreset === 'custom' ? 'Choose custom expiry date' : 'Expiry date calculated from validity period'}" />
                    </div>
                  </div>
                </div>
                <div style="text-align: right;">
                  <span style="font-size: 0.72rem; font-weight: 800; color: #059669; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;">
                    <span style="font-size: 8px;">●</span> Official Quotation
                  </span>
                </div>
              </div>

              <!-- Client & Category Selection -->
              <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 0.75rem;">
                <div style="position: relative;">
                  <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Customer / Client Name *</label>
                  <input type="text" id="quote-cx-name" class="erp-input" placeholder="e.g. Kasun Bandara" value="${formData.name || ''}" autocomplete="off" required />
                  <div id="quote-cx-suggestions" style="position: absolute; left: 0; right: 0; top: 100%; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); max-height: 180px; overflow-y: auto; z-index: 100; display: none;"></div>
                </div>

                <div>
                  <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Phone Number *</label>
                  <input type="text" id="quote-cx-phone" class="erp-input" placeholder="e.g. 0771234567" value="${formData.phone || ''}" required />
                </div>

                <div>
                  <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Category Focus</label>
                  <select id="quote-category" class="erp-input" style="font-weight: 700; color: #1d68f0;">
                    ${(store.categories || []).map(c => `
                      <option value="${c.name}" ${formData.category === c.name ? 'selected' : ''}>${c.name}</option>
                    `).join('')}
                  </select>
                </div>
              </div>

              <div>
                <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Client Address</label>
                <input type="text" id="quote-cx-address" class="erp-input" placeholder="e.g. 15 Kandy Road, Malabe" value="${formData.address || ''}" />
              </div>

              <!-- Quick Add From Product Catalog Grouped by Category & Dynamic Search -->
              <div style="background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 8px; padding: 0.75rem 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
                  <div style="font-size: 0.8rem; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 0.4rem;">
                    <span>Filter Catalog by Category & Keywords</span>
                  </div>
                  <span id="quote-search-count-badge" style="font-size: 0.74rem; font-weight: 700; color: #1d68f0; background: #eff6ff; border: 1px solid #bfdbfe; padding: 2px 8px; border-radius: 6px;">
                    ${(store.products || []).length} items
                  </span>
                </div>

                <div style="display: grid; grid-template-columns: 160px 1fr; gap: 0.5rem; margin-bottom: 0.65rem;">
                  <!-- Category Dropdown Filter -->
                  <div style="position: relative;">
                    <select id="quote-catalog-filter-cat" class="erp-select" style="font-size: 0.8rem; padding: 0.45rem 0.55rem; text-overflow: ellipsis;" title="Filter by Category">
                      <option value="ALL">All Categories (${(store.products || []).length})</option>
                      ${(store.categories || []).map(cat => {
                        const count = (store.products || []).filter(p => 
                          (p.categoryId && cat.id && p.categoryId === cat.id) || 
                          (p.category && cat.name && p.category.toLowerCase().trim() === cat.name.toLowerCase().trim())
                        ).length;
                        return `<option value="${cat.name.replace(/"/g, '&quot;')}" ${catFilterVal === cat.name ? 'selected' : ''}>${cat.name} (${count})</option>`;
                      }).join('')}
                    </select>
                  </div>

                  <!-- Keyword Search Input with Clear Button -->
                  <div style="position: relative;">
                    <div style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: #64748b; pointer-events: none; display: flex; align-items: center;">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    </div>
                    <input type="text" id="quote-catalog-search-kw" class="erp-input" value="${searchQueryVal.replace(/"/g, '&quot;')}" placeholder="Search name, category, brand, SKU..." autocomplete="off" style="padding-left: 32px; padding-right: 28px; font-size: 0.82rem;" />
                    <button type="button" id="quote-search-clear-btn" title="Clear search" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer; display: ${searchQueryVal ? 'flex' : 'none'}; padding: 2px; align-items: center; justify-content: center;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                  </div>
                </div>

                <!-- Instant Quick-Results Auto Popover when Typing -->
                <div id="quote-quick-results-box" style="display: none; max-height: 190px; overflow-y: auto; border: 1.5px solid #bfdbfe; border-radius: 8px; background: #ffffff; box-shadow: 0 8px 20px rgba(0,0,0,0.1); padding: 5px; margin-bottom: 0.65rem;">
                  <!-- Dynamically populated via JS -->
                </div>

                <div style="display: flex; gap: 0.65rem;">
                  <select id="quote-catalog-picker" class="erp-select" style="flex: 1; font-size: 0.82rem; font-weight: 700; color: #1d68f0; border: 1.5px solid #93c5fd; background: #eff6ff;">
                    <option value="">Select Product from Inventory to Add...</option>
                    ${(function() {
                      const allProds = store.products || [];
                      const renderedIds = new Set();
                      const groups = (store.categories || []).map(cat => {
                        const prods = allProds.filter(p => {
                          const match = (p.categoryId && cat.id && p.categoryId === cat.id) || 
                                        (p.category && cat.name && p.category.toLowerCase().trim() === cat.name.toLowerCase().trim());
                          if (match) renderedIds.add(p.id);
                          return match;
                        });
                        if (prods.length === 0) return '';
                        return `
                          <optgroup label="── ${cat.name} (${prods.length}) ──">
                            ${prods.map(p => `
                              <option value="${p.id}">
                                ${p.name} | SKU: ${p.sku || p.code || 'N/A'} | Rs. ${(p.sellingPrice || 0).toLocaleString()} (${p.warranty || '1 Year Warranty'})
                              </option>
                            `).join('')}
                          </optgroup>
                        `;
                      });

                      const unassigned = allProds.filter(p => !renderedIds.has(p.id));
                      if (unassigned.length > 0) {
                        groups.push(`
                          <optgroup label="── All Other Inventory Items (${unassigned.length}) ──">
                            ${unassigned.map(p => `
                              <option value="${p.id}">
                                ${p.name} | SKU: ${p.sku || p.code || 'N/A'} | Rs. ${(p.sellingPrice || 0).toLocaleString()} (${p.warranty || '1 Year Warranty'})
                              </option>
                            `).join('')}
                          </optgroup>
                        `);
                      }
                      return groups.join('');
                    })()}
                  </select>
                  <button type="button" id="btn-add-selected-catalog-item" class="erp-btn erp-btn-primary" style="padding: 0.4rem 1.25rem; font-size: 0.82rem; font-weight: 700; white-space: nowrap;">
                    + Add to Quote
                  </button>
                </div>
              </div>

              <!-- Quoted Items Table -->
              <div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
                  <label style="font-size: 0.84rem; font-weight: 800; color: #0f172a;">Quoted Line Items (${quoteItems.length})</label>
                  <div style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap;">
                    <button type="button" id="add-quote-item-row" class="erp-btn erp-btn-sm" style="color: #1d68f0; border: 1.5px solid #93c5fd; background: #eff6ff; font-weight: 700;">
                      + Add Custom Row
                    </button>
                  </div>
                </div>

                <!-- Universal / Bulk Line Discount Quick Action Tool Strip -->
                <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0.45rem 0.75rem; margin-bottom: 0.6rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
                  <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <span style="font-size: 0.74rem; font-weight: 800; color: #334155;">Quick Bulk Discounts:</span>
                    <input type="number" id="bulk-discount-val-input" placeholder="Amount / %" class="erp-input" style="width: 100px; height: 26px; padding: 2px 6px; font-size: 0.76rem; font-weight: 700; text-align: right;" />
                    <button type="button" id="btn-apply-flat-discount-all" class="erp-btn erp-btn-sm" style="font-size: 0.7rem; padding: 2px 7px; background: #ffffff; border: 1px solid #94a3b8; color: #0f172a; font-weight: 700;" title="Apply this flat discount amount (Rs.) to every product row">
                      Apply Rs. to All Items
                    </button>
                    <button type="button" id="btn-apply-percent-discount-all" class="erp-btn erp-btn-sm" style="font-size: 0.7rem; padding: 2px 7px; background: #eff6ff; border: 1px solid #93c5fd; color: #1d68f0; font-weight: 700;" title="Calculate and apply percentage discount across all items">
                      Apply % to All Items
                    </button>
                  </div>
                  <button type="button" id="btn-clear-all-line-discounts" style="background: none; border: none; font-size: 0.72rem; color: #dc2626; cursor: pointer; font-weight: 700; text-decoration: underline;">
                    Clear Line Discounts
                  </button>
                </div>

                ${quoteItems.length === 0 ? `
                  <div style="text-align: center; padding: 2.2rem 1.5rem; background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 8px;">
                    <div style="font-size: 2rem; margin-bottom: 0.3rem;"></div>
                    <div style="font-size: 0.98rem; font-weight: 800; color: #0f172a;">No Items in Quotation Yet</div>
                    <div style="font-size: 0.78rem; color: #64748b; margin-bottom: 0.85rem;">Use the inventory dropdown above or click below to add a custom item row.</div>
                    <button type="button" id="empty-add-quote-row-btn" class="erp-btn erp-btn-primary erp-btn-sm" style="font-weight: 700;">
                      + Add Custom Row
                    </button>
                  </div>
                ` : `
                  <div class="table-scroll-wrap" style="border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                    <table class="erp-table" style="margin: 0; font-size: 0.86rem; width: 100%;">
                      <thead>
                        <tr style="background: #0b1428; color: #ffffff;">
                          <th style="width: 38px; text-align: center; padding: 0.65rem 0.5rem;">#</th>
                          <th style="padding: 0.65rem 0.85rem;">Item Name & Description</th>
                          <th style="width: 155px; padding: 0.65rem 0.65rem;">Warranty</th>
                          <th style="width: 130px; padding: 0.65rem 0.65rem;">Item Code</th>
                          <th style="width: 75px; text-align: center; padding: 0.65rem 0.5rem;">Qty</th>
                          <th style="width: 140px; text-align: right; padding: 0.65rem 0.65rem;">Unit Rate (Rs.)</th>
                          <th style="width: 135px; text-align: right; color: #fca5a5; padding: 0.65rem 0.65rem;">Discount (Rs.)</th>
                          <th style="width: 145px; text-align: right; padding: 0.65rem 0.85rem;">Total (Rs.)</th>
                          <th style="width: 42px; text-align: center; padding: 0.65rem 0.5rem;"></th>
                        </tr>
                      </thead>
                      <tbody>
                        ${quoteItems.map((it, idx) => {
                          const unitP = parseFloat(it.unitPrice) || 0;
                          const discP = parseFloat(it.discountPrice) || 0;
                          const qty = parseInt(it.quantity, 10) || 1;
                          const lineTotal = Math.max(0, (unitP - discP) * qty);
                          return `
                            <tr>
                              <td style="text-align: center; color: #94a3b8; font-weight: 700;">${idx + 1}</td>
                              <td>
                                <input type="text" class="erp-input q-item-name" data-idx="${idx}" value="${it.name || ''}" placeholder="Item description" style="padding: 6px 10px; font-size: 0.88rem; font-weight: 600; width: 100%;" />
                              </td>
                              <td>
                                <input type="text" class="erp-input q-item-warranty" data-idx="${idx}" value="${it.warranty || '1 Year Warranty'}" placeholder="e.g. 2 Years Warranty" style="padding: 5px 8px; font-size: 0.8rem; color: #15803d; font-weight: 700; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; width: 100%;" />
                              </td>
                              <td>
                                <input type="text" class="erp-input q-item-code" data-idx="${idx}" value="${it.itemCode || ''}" placeholder="Code" style="padding: 6px 10px; font-family: monospace; font-size: 0.84rem; font-weight: 700; color: #1d68f0; width: 100%;" />
                              </td>
                              <td>
                                <input type="number" min="1" class="erp-input q-item-qty" data-idx="${idx}" value="${it.quantity || 1}" style="padding: 6px 4px; text-align: center; font-size: 0.88rem; font-weight: 800; width: 100%;" />
                              </td>
                              <td>
                                <input type="number" class="erp-input q-item-price" data-idx="${idx}" value="${it.unitPrice ?? 0}" style="padding: 6px 10px; text-align: right; font-family: monospace; font-size: 0.88rem; font-weight: 700; width: 100%;" />
                              </td>
                              <td>
                                <input type="number" class="erp-input q-item-disc" data-idx="${idx}" value="${it.discountPrice ?? 0}" style="padding: 6px 10px; text-align: right; font-family: monospace; font-size: 0.88rem; font-weight: 700; color: #dc2626; border-color: #fecaca; background: #fff5f5; width: 100%;" title="Discount per unit for this product" />
                              </td>
                              <td id="q-row-total-${idx}" style="text-align: right; font-family: monospace; font-weight: 900; font-size: 0.95rem; color: #0f172a; padding-right: 0.85rem;">
                                ${lineTotal.toLocaleString()}
                              </td>
                              <td style="text-align: center;">
                                <button type="button" class="remove-q-item" data-idx="${idx}" style="background: #fef2f2; border: 1px solid #fecaca; color: #ef4444; border-radius: 6px; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 0.95rem; font-weight: 800;" title="Remove Item">Close</button>
                              </td>
                            </tr>
                          `;
                        }).join('')}
                      </tbody>
                    </table>
                  </div>
                `}
              </div>

              <!-- Two Column Section: Terms & Service Charges (Left) + Stacked Financial Summary (Right) -->
              <div style="display: grid; grid-template-columns: 1.25fr 1fr; gap: 1.15rem; align-items: start; margin-top: 0.25rem;">
                <!-- Left Column: Terms, Notes & Service Charges -->
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                  <div>
                    <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Terms & Validity *</label>
                    <input type="text" id="quote-terms" class="erp-input" value="${(formData.terms !== undefined && formData.terms !== null) ? String(formData.terms).replace(/"/g, '&quot;') : 'Price valid for 30 days. 50% advance on confirmation.'}" style="font-size: 0.82rem;" placeholder="e.g. Price valid for 30 days. 50% advance on confirmation." />
                  </div>

                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
                    <div>
                      <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Service & Transport (LKR)</label>
                      <input type="number" id="quote-service-charges" class="erp-input" value="${formData.serviceCharges !== undefined ? formData.serviceCharges : 0}" style="text-align: right; font-family: monospace; font-weight: 700; color: #2563eb;" placeholder="0" />
                    </div>
                    <div>
                      <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Special Overall Discount (LKR)</label>
                      <input type="number" id="quote-discount" class="erp-input" value="${formData.discount !== undefined ? formData.discount : 0}" style="text-align: right; font-family: monospace; font-weight: 700; color: #dc2626;" placeholder="0" />
                    </div>
                  </div>
                </div>

                <!-- Right Column: Financial Summary Card (Stacked Line by Line matching Invoice/POS) -->
                <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 0.85rem 1.1rem;">
                  <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 0.55rem; padding-bottom: 0.35rem; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between;">
                    <span>Quotation Financial Breakdown</span>
                    <span style="color: #0f172a; font-weight: 700;">LKR (Rs.)</span>
                  </div>

                  <div style="display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.84rem;">
                    <!-- Line 1: Gross Subtotal -->
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="color: #475569; font-weight: 600;">Gross Subtotal:</span>
                      <b id="quote-subtotal-display" style="font-family: monospace; font-size: 0.92rem; color: #0f172a;">Rs. ${grossSubtotal.toLocaleString()}</b>
                    </div>

                    <!-- Line 2: Product Line Discounts -->
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="color: #475569; font-weight: 600;">Product Line Discounts:</span>
                      <b id="quote-linedisc-display" style="font-family: monospace; font-size: 0.92rem; color: #ef4444;">-Rs. ${lineDiscountsTotal.toLocaleString()}</b>
                    </div>

                    <!-- Line 3: Special Quotation Discount -->
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="color: #475569; font-weight: 600;">Special Overall Discount:</span>
                      <b id="quote-specialdisc-display" style="font-family: monospace; font-size: 0.92rem; color: #dc2626;">-Rs. ${specialDiscountVal.toLocaleString()}</b>
                    </div>

                    <!-- Line 4: Service & Transport Charges -->
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="color: #475569; font-weight: 600;">Service & Transport:</span>
                      <b id="quote-service-display" style="font-family: monospace; font-size: 0.92rem; color: #2563eb;">+Rs. ${serviceChargesVal.toLocaleString()}</b>
                    </div>

                    <div style="border-top: 1.5px dashed #cbd5e1; margin: 0.15rem 0;"></div>

                    <!-- Line 5: Total Discounts Combined -->
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="color: #64748b; font-weight: 700; font-size: 0.78rem;">Total Quoted Discount:</span>
                      <b id="quote-totaldisc-display" style="font-family: monospace; font-size: 0.88rem; color: #dc2626;">-Rs. ${totalDiscountCombined.toLocaleString()}</b>
                    </div>

                    <!-- Line 6: Net Grand Total -->
                    <div style="display: flex; justify-content: space-between; align-items: center; background: #eff6ff; padding: 0.4rem 0.65rem; border-radius: 6px; border: 1.5px solid #bfdbfe; margin-top: 2px;">
                      <span style="color: #1e40af; font-weight: 900; font-size: 0.92rem;">GRAND TOTAL:</span>
                      <b id="quote-grandtotal-display" style="font-family: monospace; font-size: 1.22rem; color: #1d68f0; font-weight: 900;">Rs. ${grandTotal.toLocaleString()}</b>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Footer Actions -->
              <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 0.5rem; padding-top: 0.85rem; border-top: 1px solid #e2e8f0; gap: 0.75rem;">
                <button type="button" id="cancel-create-quote" class="erp-btn erp-btn-outline" style="font-weight: 700; padding: 0.55rem 1.25rem;">Cancel</button>
                <button type="button" id="save-quote-submit-btn" class="erp-btn erp-btn-primary" style="padding: 0.6rem 1.75rem; font-weight: 800; font-size: 0.92rem; background: linear-gradient(135deg, #0b1428 0%, #1d68f0 100%); border: none; box-shadow: 0 4px 12px rgba(29,104,240,0.3);">${isEditMode ? 'Save Changes (Update Everywhere)' : 'Save & Generate Quotation'}</button>
              </div>
            </form>
          </div>
        </div>
      `;

      attachModalEvents();
    }

    function attachModalEvents() {
      const close = () => { modalBox.innerHTML = ''; };
      const closeBtn = modalBox.querySelector('#close-create-quote');
      const cancelBtn = modalBox.querySelector('#cancel-create-quote');
      if (closeBtn) closeBtn.onclick = close;
      if (cancelBtn) cancelBtn.onclick = close;

      const validityPresetSelect = modalBox.querySelector('#quote-validity-preset');
      const expiryDateInput = modalBox.querySelector('#quote-expiry-input');
      const quoteDateInp = modalBox.querySelector('#quote-date-input');
      const termsInp = modalBox.querySelector('#quote-terms');

      function updateExpiryFromPreset() {
        if (!validityPresetSelect || !expiryDateInput) return;
        const presetVal = validityPresetSelect.value;
        formData.validityPreset = presetVal;
        const baseDateStr = (quoteDateInp && quoteDateInp.value) ? quoteDateInp.value : (formData.date || new Date().toISOString().slice(0, 10));

        if (presetVal === 'custom') {
          expiryDateInput.readOnly = false;
          expiryDateInput.style.color = '#0f172a';
          expiryDateInput.style.borderColor = '#f59e0b';
          expiryDateInput.style.background = '#fffbeb';
          expiryDateInput.style.cursor = 'text';
          expiryDateInput.title = 'Choose custom expiry date';
          expiryDateInput.focus();
        } else {
          const days = parseInt(presetVal, 10) || 30;
          const baseDate = new Date(baseDateStr);
          if (!isNaN(baseDate.getTime())) {
            baseDate.setDate(baseDate.getDate() + days);
            const calculatedStr = baseDate.toISOString().slice(0, 10);
            expiryDateInput.value = calculatedStr;
            formData.expiryDate = calculatedStr;
          }
          expiryDateInput.readOnly = true;
          expiryDateInput.style.color = '#475569';
          expiryDateInput.style.borderColor = '#cbd5e1';
          expiryDateInput.style.background = '#f8fafc';
          expiryDateInput.style.cursor = 'default';
          expiryDateInput.title = 'Expiry date calculated from validity period';

          if (termsInp && (!termsInp.value || /^Price valid for \d+ days/i.test(termsInp.value.trim()))) {
            termsInp.value = `Price valid for ${days} days. 50% advance on confirmation.`;
            formData.terms = termsInp.value;
          }
        }
      }

      if (validityPresetSelect) {
        validityPresetSelect.onchange = updateExpiryFromPreset;
      }
      if (quoteDateInp) {
        quoteDateInp.onchange = () => {
          formData.date = quoteDateInp.value;
          if (validityPresetSelect && validityPresetSelect.value !== 'custom') {
            updateExpiryFromPreset();
          }
        };
      }
      if (expiryDateInput) {
        expiryDateInput.onchange = (e) => {
          formData.expiryDate = e.target.value;
        };
      }

      function updateQuoteCalculations() {
        const sub = quoteItems.reduce((sum, it) => sum + ((parseFloat(it.unitPrice) || 0) * (parseInt(it.quantity, 10) || 1)), 0);
        const lineDisc = quoteItems.reduce((sum, it) => sum + ((parseFloat(it.discountPrice) || 0) * (parseInt(it.quantity, 10) || 1)), 0);
        const specialDisc = parseFloat(modalBox.querySelector('#quote-discount')?.value) || 0;
        const srvCharges = parseFloat(modalBox.querySelector('#quote-service-charges')?.value) || 0;
        const totalDisc = lineDisc + specialDisc;
        const grand = Math.max(0, sub - totalDisc + srvCharges);

        const subEl = modalBox.querySelector('#quote-subtotal-display');
        if (subEl) subEl.textContent = `Rs. ${sub.toLocaleString()}`;
        const lineDiscEl = modalBox.querySelector('#quote-linedisc-display');
        if (lineDiscEl) lineDiscEl.textContent = `-Rs. ${lineDisc.toLocaleString()}`;
        const specDiscEl = modalBox.querySelector('#quote-specialdisc-display');
        if (specDiscEl) specDiscEl.textContent = `-Rs. ${specialDisc.toLocaleString()}`;
        const srvEl = modalBox.querySelector('#quote-service-display');
        if (srvEl) srvEl.textContent = `+Rs. ${srvCharges.toLocaleString()}`;
        const totalDiscEl = modalBox.querySelector('#quote-totaldisc-display');
        if (totalDiscEl) totalDiscEl.textContent = `-Rs. ${totalDisc.toLocaleString()}`;
        const grandEl = modalBox.querySelector('#quote-grandtotal-display');
        if (grandEl) grandEl.textContent = `Rs. ${grand.toLocaleString()}`;

        quoteItems.forEach((it, idx) => {
          const rowTotEl = modalBox.querySelector(`#q-row-total-${idx}`);
          if (rowTotEl) {
            const u = parseFloat(it.unitPrice) || 0;
            const d = parseFloat(it.discountPrice) || 0;
            const q = parseInt(it.quantity, 10) || 1;
            const lineTot = Math.max(0, (u - d) * q);
            rowTotEl.textContent = lineTot.toLocaleString();
          }
        });
      }

      // Customer autocomplete & direct input syncing
      const nameInput = modalBox.querySelector('#quote-cx-name');
      const phoneInput = modalBox.querySelector('#quote-cx-phone');
      const addrInput = modalBox.querySelector('#quote-cx-address');
      const suggBox = modalBox.querySelector('#quote-cx-suggestions');

      if (nameInput) {
        nameInput.oninput = (e) => {
          formData.name = e.target.value;
          if (!suggBox) return;
          const val = e.target.value.toLowerCase().trim();
          if (!val) { suggBox.style.display = 'none'; return; }
          const matched = (store.customers || []).filter(c => 
            (c.name || '').toLowerCase().includes(val) || 
            (c.nickname && c.nickname.toLowerCase().includes(val)) || 
            (c.phone || '').includes(val)
          );
          if (matched.length === 0) { suggBox.style.display = 'none'; return; }

          suggBox.innerHTML = matched.map(c => `
            <div class="cx-sugg-row" data-id="${c.id}" style="padding: 0.45rem 0.75rem; cursor: pointer; border-bottom: 1px solid #f1f5f9; font-size: 0.78rem;">
              <div style="font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 0.35rem;">
                <span>${c.name}</span>
                ${c.nickname ? `<span style="background: #10b981; color: #ffffff; font-weight: 800; font-size: 0.65rem; padding: 1px 5px; border-radius: 3px;">${c.nickname}</span>` : ''}
              </div>
              <div style="color: #64748b; font-size: 0.72rem;">${c.phone} ${c.address ? '• ' + c.address : ''}</div>
            </div>
          `).join('');
          suggBox.style.display = 'block';

          suggBox.querySelectorAll('.cx-sugg-row').forEach(row => {
            row.onclick = () => {
              const cid = row.getAttribute('data-id');
              const found = store.customers.find(c => c.id === cid);
              if (found) {
                nameInput.value = found.name;
                formData.name = found.name;
                if (phoneInput) { phoneInput.value = found.phone || ''; formData.phone = found.phone || ''; }
                if (addrInput) { addrInput.value = found.address || ''; formData.address = found.address || ''; }
              }
              suggBox.style.display = 'none';
            };
          });
        };
      }

      if (phoneInput) {
        phoneInput.oninput = (e) => { formData.phone = e.target.value; };
      }
      if (addrInput) {
        addrInput.oninput = (e) => { formData.address = e.target.value; };
      }
      const dateInput = modalBox.querySelector('#quote-date-input');
      if (dateInput) {
        dateInput.oninput = (e) => { formData.date = e.target.value; };
      }
      const termsInput = modalBox.querySelector('#quote-terms');
      if (termsInput) {
        termsInput.oninput = (e) => { formData.terms = e.target.value; };
      }
      const discInput = modalBox.querySelector('#quote-discount');
      if (discInput) {
        discInput.oninput = (e) => {
          formData.discount = parseFloat(e.target.value) || 0;
          updateQuoteCalculations();
        };
      }
      const srvInput = modalBox.querySelector('#quote-service-charges');
      if (srvInput) {
        srvInput.oninput = (e) => {
          formData.serviceCharges = parseFloat(e.target.value) || 0;
          updateQuoteCalculations();
        };
      }

      // Bulk discount action tool bindings
      const bulkInput = modalBox.querySelector('#bulk-discount-val-input');
      const applyFlatAllBtn = modalBox.querySelector('#btn-apply-flat-discount-all');
      const applyPctAllBtn = modalBox.querySelector('#btn-apply-percent-discount-all');
      const clearLineDiscBtn = modalBox.querySelector('#btn-clear-all-line-discounts');

      if (applyFlatAllBtn && bulkInput) {
        applyFlatAllBtn.onclick = () => {
          const flatVal = parseFloat(bulkInput.value) || 0;
          if (flatVal < 0) return;
          quoteItems.forEach((it, idx) => {
            it.discountPrice = flatVal;
            const rowInp = modalBox.querySelector(`.q-item-disc[data-idx="${idx}"]`);
            if (rowInp) rowInp.value = flatVal;
          });
          updateQuoteCalculations();
          showToast(`Applied Rs. ${flatVal} discount to all quoted items`, 'info');
        };
      }

      if (applyPctAllBtn && bulkInput) {
        applyPctAllBtn.onclick = () => {
          const pctVal = parseFloat(bulkInput.value) || 0;
          if (pctVal < 0) return;
          quoteItems.forEach((it, idx) => {
            const unit = parseFloat(it.unitPrice) || 0;
            const calcDisc = Math.round((unit * pctVal) / 100);
            it.discountPrice = calcDisc;
            const rowInp = modalBox.querySelector(`.q-item-disc[data-idx="${idx}"]`);
            if (rowInp) rowInp.value = calcDisc;
          });
          updateQuoteCalculations();
          showToast(`Applied ${pctVal}% discount to all quoted items`, 'info');
        };
      }

      if (clearLineDiscBtn) {
        clearLineDiscBtn.onclick = () => {
          quoteItems.forEach((it, idx) => {
            it.discountPrice = 0;
            const rowInp = modalBox.querySelector(`.q-item-disc[data-idx="${idx}"]`);
            if (rowInp) rowInp.value = 0;
          });
          if (bulkInput) bulkInput.value = '';
          updateQuoteCalculations();
          showToast('Cleared all line discounts', 'info');
        };
      }

      // Prevent accidental Enter key submissions while typing in input fields
      const form = modalBox.querySelector('#create-quote-form');
      if (form) {
        form.onkeydown = (e) => {
          if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
            e.preventDefault();
          }
        };
      }

      // Category & Keyword Filtering for Catalog Picker
      const catFilterEl = modalBox.querySelector('#quote-catalog-filter-cat');
      const searchKwEl = modalBox.querySelector('#quote-catalog-search-kw');
      const searchClearBtn = modalBox.querySelector('#quote-search-clear-btn');
      const countBadge = modalBox.querySelector('#quote-search-count-badge');
      const catalogPicker = modalBox.querySelector('#quote-catalog-picker');

      function filterCatalogProducts() {
        const catVal = catFilterEl ? catFilterEl.value : 'ALL';
        const query = (searchKwEl ? searchKwEl.value : '').trim().toLowerCase();
        const terms = query ? query.split(/\s+/).filter(Boolean) : [];

        const prods = (store.products || []).filter(p => {
          // Category match
          if (catVal !== 'ALL') {
            const pCat = (p.category || '').toLowerCase().trim();
            const targetCat = catVal.toLowerCase().trim();
            const matchedCategoryObj = (store.categories || []).find(c => c.name.toLowerCase().trim() === targetCat);
            const matchesCat = pCat === targetCat || (matchedCategoryObj && p.categoryId === matchedCategoryObj.id);
            if (!matchesCat) return false;
          }

          // Search term matches
          if (terms.length === 0) return true;
          const searchSpace = [
            p.name || '',
            p.category || '',
            p.subcategory || '',
            p.brand || '',
            p.sku || '',
            p.code || '',
            p.itemCode || '',
            p.description || '',
            p.warranty || ''
          ].join(' ').toLowerCase();

          return terms.every(term => searchSpace.includes(term));
        });

        return prods;
      }

      const quickResultsBox = modalBox.querySelector('#quote-quick-results-box');

      function renderQuickResults(filtered) {
        if (!quickResultsBox) return;
        const query = (searchKwEl ? searchKwEl.value : '').trim();
        if (!query) {
          quickResultsBox.style.display = 'none';
          quickResultsBox.innerHTML = '';
          return;
        }

        quickResultsBox.style.display = 'block';
        if (filtered.length === 0) {
          quickResultsBox.innerHTML = `
            <div style="padding: 10px; text-align: center; color: #64748b; font-size: 0.78rem;">
              No products found matching "<b>${query}</b>"
            </div>
          `;
          return;
        }

        const itemsToShow = filtered.slice(0, 10);
        quickResultsBox.innerHTML = `
          <div style="padding: 4px 6px; font-size: 0.7rem; font-weight: 800; color: #475569; border-bottom: 1px solid #e2e8f0; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center;">
            <span>MATCHING INVENTORY (${filtered.length})</span>
            <span style="font-size: 0.65rem; color: #1d68f0; font-weight: 700;">Click item to instant-add to quote</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 3px;">
            ${itemsToShow.map(p => `
              <div class="quick-quote-prod-item" data-id="${p.id}" style="padding: 6px 10px; border-radius: 6px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: all 0.15s ease; border: 1px solid transparent;">
                <div style="display: flex; flex-direction: column; gap: 2px; max-width: 72%;">
                  <span style="font-weight: 700; font-size: 0.8rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.name}</span>
                  <div style="display: flex; align-items: center; gap: 6px; font-size: 0.68rem; color: #64748b;">
                    <span style="background: #eff6ff; color: #1d68f0; padding: 1px 6px; border-radius: 4px; font-weight: 700;">${p.category || 'General'}</span>
                    <span style="font-family: monospace;">SKU: ${p.sku || p.code || 'N/A'}</span>
                    <span>• ${p.warranty || '1 Year Warranty'}</span>
                  </div>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
                  <span style="font-weight: 800; font-family: monospace; font-size: 0.82rem; color: #059669;">Rs. ${(p.sellingPrice || 0).toLocaleString()}</span>
                  <span style="font-size: 0.68rem; color: #64748b;">Stock: <b>${p.stock ?? 0}</b></span>
                </div>
              </div>
            `).join('')}
            ${filtered.length > 10 ? `
              <div style="padding: 4px; text-align: center; font-size: 0.7rem; color: #64748b; font-weight: 600;">
                + ${filtered.length - 10} more matches in the dropdown below
              </div>
            ` : ''}
          </div>
        `;

        // Click to stage item into the product picker line (does NOT immediately push to quote items)
        quickResultsBox.querySelectorAll('.quick-quote-prod-item').forEach(el => {
          el.onmouseenter = () => { el.style.background = '#eff6ff'; el.style.borderColor = '#bfdbfe'; };
          el.onmouseleave = () => { el.style.background = 'transparent'; el.style.borderColor = 'transparent'; };
          el.onclick = () => {
            const pid = el.getAttribute('data-id');
            const prod = (store.products || []).find(p => p.id === pid);
            if (prod) {
              quickResultsBox.style.display = 'none';
              if (searchKwEl) {
                searchKwEl.value = prod.name;
                searchQueryVal = prod.name;
                if (searchClearBtn) searchClearBtn.style.display = 'flex';
              }
              if (catalogPicker) {
                let opt = catalogPicker.querySelector(`option[value="${prod.id}"]`);
                if (!opt) {
                  if (catFilterEl && catFilterEl.value !== 'ALL') {
                    catFilterEl.value = 'ALL';
                    catFilterVal = 'ALL';
                    updateCatalogPickerDropdown();
                  }
                }
                catalogPicker.value = prod.id;
                catalogPicker.style.borderColor = '#2563eb';
                catalogPicker.style.background = '#dbeafe';
                catalogPicker.style.color = '#1d4ed8';
              }
              const addBtn = modalBox.querySelector('#btn-add-selected-catalog-item');
              if (addBtn) {
                addBtn.focus();
                addBtn.style.transform = 'scale(1.05)';
                setTimeout(() => { if (addBtn) addBtn.style.transform = 'none'; }, 250);
              }
              showToast(`Selected "${prod.name}". Click "+ Add to Quote" to add to items`, 'info');
            }
          };
        });
      }

      function updateCatalogPickerDropdown() {
        if (!catalogPicker) return;
        const filtered = filterCatalogProducts();
        renderQuickResults(filtered);

        if (countBadge) {
          countBadge.textContent = `${filtered.length} items`;
        }

        if (searchClearBtn && searchKwEl) {
          searchClearBtn.style.display = searchKwEl.value ? 'flex' : 'none';
        }

        if (filtered.length === 0) {
          catalogPicker.innerHTML = `<option value="">-- No products match this filter --</option>`;
          catalogPicker.disabled = true;
          return;
        }

        catalogPicker.disabled = false;
        const renderedIds = new Set();
        const groups = (store.categories || []).map(cat => {
          const prods = filtered.filter(p => {
            const match = (p.categoryId && cat.id && p.categoryId === cat.id) || 
                          (p.category && cat.name && p.category.toLowerCase().trim() === cat.name.toLowerCase().trim());
            if (match) renderedIds.add(p.id);
            return match;
          });
          if (prods.length === 0) return '';
          return `
            <optgroup label="── ${cat.name} (${prods.length}) ──">
              ${prods.map(p => `
                <option value="${p.id}">
                  ${p.name} | SKU: ${p.sku || p.code || 'N/A'} | Rs. ${(p.sellingPrice || 0).toLocaleString()} (${p.warranty || '1 Year Warranty'})
                </option>
              `).join('')}
            </optgroup>
          `;
        });

        const unassigned = filtered.filter(p => !renderedIds.has(p.id));
        if (unassigned.length > 0) {
          groups.push(`
            <optgroup label="── All Other Inventory Items (${unassigned.length}) ──">
              ${unassigned.map(p => `
                <option value="${p.id}">
                  ${p.name} | SKU: ${p.sku || p.code || 'N/A'} | Rs. ${(p.sellingPrice || 0).toLocaleString()} (${p.warranty || '1 Year Warranty'})
                </option>
              `).join('')}
            </optgroup>
          `);
        }

        catalogPicker.innerHTML = `<option value="">Select Product from Inventory to Add...</option>` + groups.join('');
      }

      if (catFilterEl) {
        catFilterEl.onchange = () => {
          catFilterVal = catFilterEl.value;
          updateCatalogPickerDropdown();
        };
      }

      if (searchKwEl) {
        searchKwEl.oninput = () => {
          searchQueryVal = searchKwEl.value;
          updateCatalogPickerDropdown();
        };
      }

      if (searchClearBtn && searchKwEl) {
        searchClearBtn.onclick = () => {
          searchKwEl.value = '';
          searchQueryVal = '';
          searchClearBtn.style.display = 'none';
          searchKwEl.focus();
          updateCatalogPickerDropdown();
        };
      }

      // Initial sync if search or filter was pre-set
      if (catFilterVal !== 'ALL' || searchQueryVal) {
        updateCatalogPickerDropdown();
      }

      // Add product from category catalog picker
      const addCatalogBtn = modalBox.querySelector('#btn-add-selected-catalog-item');
      const picker = modalBox.querySelector('#quote-catalog-picker');
      if (picker) {
        picker.onchange = (e) => {
          if (e.target.value) {
            picker.style.borderColor = '#2563eb';
            picker.style.background = '#dbeafe';
            picker.style.color = '#1d4ed8';
            if (addCatalogBtn) {
              addCatalogBtn.focus();
              addCatalogBtn.style.transform = 'scale(1.04)';
              setTimeout(() => { if (addCatalogBtn) addCatalogBtn.style.transform = 'none'; }, 200);
            }
          } else {
            picker.style.borderColor = '#93c5fd';
            picker.style.background = '#eff6ff';
            picker.style.color = '#1d68f0';
          }
        };
      }
      if (addCatalogBtn && picker) {
        addCatalogBtn.onclick = () => {
          const prodId = picker.value;
          if (!prodId) {
            showToast('Please select a product from the dropdown first', 'warning');
            picker.focus();
            return;
          }
          const prod = (store.products || []).find(p => p.id === prodId);
          if (prod) {
            quoteItems.push({
              productId: prod.id,
              itemCode: prod.sku || prod.code || store.generateItemCode(modalBox.querySelector('#quote-category')?.value || 'General'),
              name: prod.name,
              unitPrice: Number(prod.sellingPrice || 0),
              discountPrice: Number(prod.discountPrice || prod.discount || 0),
              quantity: 1,
              warranty: prod.warranty || '1 Year Warranty'
            });
            picker.value = '';
            picker.style.borderColor = '#93c5fd';
            picker.style.background = '#eff6ff';
            picker.style.color = '#1d68f0';
            if (searchKwEl) {
              searchKwEl.value = '';
              searchQueryVal = '';
              if (searchClearBtn) searchClearBtn.style.display = 'none';
            }
            renderModalContent();
            showToast(`Added ${prod.name} to quote`, 'success');
          }
        };
      }

      // Add custom blank row
      const addRowHandler = () => {
        quoteItems.push({
          productId: '',
          itemCode: store.generateItemCode(modalBox.querySelector('#quote-category')?.value || 'General'),
          name: 'New Quoted Item',
          unitPrice: 0,
          discountPrice: 0,
          quantity: 1,
          warranty: '1 Year Warranty'
        });
        renderModalContent();
      };

      const addRowBtn = modalBox.querySelector('#add-quote-item-row');
      if (addRowBtn) addRowBtn.onclick = addRowHandler;

      const emptyAddBtn = modalBox.querySelector('#empty-add-quote-row-btn');
      if (emptyAddBtn) emptyAddBtn.onclick = addRowHandler;

      // Remove row
      modalBox.querySelectorAll('.remove-q-item').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          quoteItems.splice(idx, 1);
          renderModalContent();
        };
      });

      // Bind in-place inputs
      modalBox.querySelectorAll('.q-item-name').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].name = e.target.value;
        };
      });

      modalBox.querySelectorAll('.q-item-warranty').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].warranty = e.target.value;
        };
      });

      modalBox.querySelectorAll('.q-item-code').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].itemCode = e.target.value;
        };
      });

      modalBox.querySelectorAll('.q-item-qty').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) {
            quoteItems[idx].quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
            updateQuoteCalculations();
          }
        };
      });

      modalBox.querySelectorAll('.q-item-price').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) {
            quoteItems[idx].unitPrice = Math.max(0, parseFloat(e.target.value) || 0);
            updateQuoteCalculations();
          }
        };
      });

      modalBox.querySelectorAll('.q-item-disc').forEach(inp => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) {
            quoteItems[idx].discountPrice = Math.max(0, parseFloat(e.target.value) || 0);
            updateQuoteCalculations();
          }
        };
      });

      // Reset Quotation Number button
      const resetBtn = modalBox.querySelector('#btn-reset-quote-no');
      const quoteNoInput = modalBox.querySelector('#quote-number-input');
      if (resetBtn && quoteNoInput) {
        resetBtn.onclick = () => {
          const freshAuto = store.getNextQuotationNumber ? store.getNextQuotationNumber() : `QT-TS-${new Date().getFullYear()}-00001`;
          quoteNoInput.value = freshAuto;
          currentQuoteNumber = freshAuto;
          showToast(`Quotation number reset to ${freshAuto}`, 'info');
        };
      }

      // Save quotation handler
      const submitBtn = modalBox.querySelector('#save-quote-submit-btn');

      const handleSave = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }

        // Sync items directly from DOM inputs before saving
        modalBox.querySelectorAll('.q-item-name').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].name = inp.value;
        });
        modalBox.querySelectorAll('.q-item-warranty').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].warranty = inp.value;
        });
        modalBox.querySelectorAll('.q-item-code').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].itemCode = inp.value;
        });
        modalBox.querySelectorAll('.q-item-qty').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].quantity = Math.max(1, parseInt(inp.value, 10) || 1);
        });
        modalBox.querySelectorAll('.q-item-price').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].unitPrice = Math.max(0, parseFloat(inp.value) || 0);
        });
        modalBox.querySelectorAll('.q-item-disc').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-idx'), 10);
          if (quoteItems[idx]) quoteItems[idx].discountPrice = Math.max(0, parseFloat(inp.value) || 0);
        });

        const quotationNumber = modalBox.querySelector('#quote-number-input')?.value.trim() || currentQuoteNumber;
        const quoteDateInput = modalBox.querySelector('#quote-date-input');
        const canEditDateNow = store.canEditDate ? store.canEditDate() : false;
        const todayStr = new Date().toISOString().slice(0, 10);
        const chosenQuoteDate = (canEditDateNow && quoteDateInput && quoteDateInput.value && quoteDateInput.value !== todayStr)
          ? quoteDateInput.value
          : (canEditDateNow && formData.date && formData.date !== todayStr ? formData.date : new Date().toISOString());

        const name = modalBox.querySelector('#quote-cx-name')?.value.trim() || formData.name?.trim() || 'Prospective Customer';
        const phone = modalBox.querySelector('#quote-cx-phone')?.value.trim() || formData.phone?.trim() || '';
        const address = modalBox.querySelector('#quote-cx-address')?.value.trim() || formData.address?.trim() || '';
        const category = modalBox.querySelector('#quote-category')?.value || formData.category || (store.categories?.[0]?.name || 'General');
        const termsInpEl = modalBox.querySelector('#quote-terms');
        const terms = (termsInpEl && termsInpEl.value !== undefined) ? termsInpEl.value.trim() : (formData.terms || '').trim();
        const discount = parseFloat(modalBox.querySelector('#quote-discount')?.value) || formData.discount || 0;
        const serviceCharges = parseFloat(modalBox.querySelector('#quote-service-charges')?.value) || formData.serviceCharges || 0;

        const expInpVal = modalBox.querySelector('#quote-expiry-input')?.value || formData.expiryDate;
        let chosenExpiryDate = '';
        if (expInpVal) {
          chosenExpiryDate = `${expInpVal}T23:59:59.000Z`;
        } else {
          const d = new Date(chosenQuoteDate);
          d.setDate(d.getDate() + 30);
          chosenExpiryDate = d.toISOString();
        }

        if (quoteItems.length === 0) {
          showToast('Please add at least one item or custom row to the quotation', 'warning');
          return;
        }

        if (isEditMode && targetQuote) {
          const updatedQ = store.updateQuotation(targetQuote.id, {
            quotationNumber,
            date: chosenQuoteDate,
            expiryDate: chosenExpiryDate,
            customer: {
              ...(targetQuote.customer || {}),
              name,
              phone,
              address
            },
            category,
            items: quoteItems.map(it => ({
              productId: it.productId,
              itemCode: it.itemCode,
              name: it.name,
              unitPrice: parseFloat(it.unitPrice) || 0,
              discountPrice: parseFloat(it.discountPrice) || 0,
              quantity: parseInt(it.quantity, 10) || 1,
              warranty: it.warranty || '1 Year Warranty'
            })),
            discount,
            serviceCharges,
            terms
          });

          showToast(`Quotation ${updatedQ ? updatedQ.quotationNumber : quotationNumber} updated successfully and saved everywhere!`, 'success');
          searchQuery = '';
          statusFilter = 'all';
          close();
          render();
          if (updatedQ) openPrintQuotationModal(updatedQ);
        } else {
          const newQ = store.createQuotation({
            quotationNumber,
            date: chosenQuoteDate,
            expiryDate: chosenExpiryDate,
            customer: { name, phone, address },
            category,
            items: quoteItems.map(it => ({
              productId: it.productId,
              itemCode: it.itemCode,
              name: it.name,
              unitPrice: parseFloat(it.unitPrice) || 0,
              discountPrice: parseFloat(it.discountPrice) || 0,
              quantity: parseInt(it.quantity, 10) || 1,
              warranty: it.warranty || '1 Year Warranty'
            })),
            discount,
            serviceCharges,
            terms
          });

          showToast(`Quotation ${newQ.quotationNumber} generated successfully!`, 'success');
          searchQuery = '';
          statusFilter = 'all';
          close();
          render();
          openPrintQuotationModal(newQ);
        }
      };

      if (form) form.onsubmit = handleSave;
      if (submitBtn) submitBtn.onclick = handleSave;
    }

    renderModalContent();
  }

  const computeQuotesSig = () =>
    (store.quotations || [])
      .map(q => `${q.id}:${q.quotationNumber}:${q.status}:${q.linkedInvoiceNumber || ''}:${q.grandTotal || 0}`)
      .join('|') + '#' + (store.orders || []).length;

  render();
  let lastQuotesSig = computeQuotesSig();

  if (window._unsubQuotationsView) {
    try { window._unsubQuotationsView(); } catch (_) {}
  }
  window._unsubQuotationsView = store.subscribe(() => {
    if (!document.body.contains(container)) {
      if (window._unsubQuotationsView) {
        try { window._unsubQuotationsView(); } catch (_) {}
        window._unsubQuotationsView = null;
      }
      return;
    }
    const nextSig = computeQuotesSig();
    if (nextSig === lastQuotesSig) return;
    const quoteModalOpen = Boolean(document.querySelector('#quotation-modal-box > *, #quotation-modal-wrapper'));
    const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
    if (quoteModalOpen || activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
      return;
    }
    lastQuotesSig = nextSig;
    render();
  });
}


