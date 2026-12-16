// ==========================================================================
// TECH TRIBE SOLUTIONS - PAYMENT HISTORY & CASH AUDIT LEDGER
// ==========================================================================
import { showToast, formatReceiptNumber } from '../utils/helpers.js';
import { openInvoiceModal } from './InvoiceModal.js';

export function renderPaymentHistoryView(container, store) {
  let searchQuery = '';
  let methodFilter = 'all'; // all | Cash | Bank Transfer | Card | Cheque

  function formatDateTime(isoStr) {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  }

  function getFilteredPayments() {
    return store.payments.filter(p => {
      const method = (p.paymentMethod || 'Cash').toLowerCase();
      let matchMethod = true;
      if (methodFilter !== 'all') {
        matchMethod = method.includes(methodFilter.toLowerCase());
      }

      const q = searchQuery.toLowerCase().trim();
      const formattedRec = formatReceiptNumber(p.receiptNo).toLowerCase();
      const matchSearch = !q ||
        formattedRec.includes(q) ||
        (p.receiptNo && p.receiptNo.toLowerCase().includes(q)) ||
        (p.invoiceNumber && p.invoiceNumber.toLowerCase().includes(q)) ||
        (p.customerName && p.customerName.toLowerCase().includes(q)) ||
        (p.paymentType && p.paymentType.toLowerCase().includes(q));

      return matchMethod && matchSearch;
    });
  }

  function renderPaymentRowsHtml(payments) {
    if (payments.length === 0) {
      return `
        <tr>
          <td colspan="8" style="text-align: center; padding: 3rem; color: #94a3b8;">
            No payment transaction records found matching your criteria.
          </td>
        </tr>
      `;
    }

    return payments.map(p => {
      const method = (p.paymentMethod || 'Cash').toLowerCase();
      let methodBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #ecfdf5; color: #065f46; border: 1.5px solid #a7f3d0;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><line x1="6" y1="12" x2="6.01" y2="12"/><line x1="18" y1="12" x2="18.01" y2="12"/></svg> Cash</span>`;
      if (method.includes('bank')) {
        methodBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #eff6ff; color: #1e40af; border: 1.5px solid #bfdbfe;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="21" x2="21" y2="21"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="3 10 12 3 21 10"/><line x1="5" y1="10" x2="5" y2="21"/><line x1="19" y1="10" x2="19" y2="21"/><line x1="10" y1="10" x2="10" y2="21"/><line x1="14" y1="10" x2="14" y2="21"/></svg> Bank</span>`;
      } else if (method.includes('card')) {
        methodBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #f5f3ff; color: #5b21b6; border: 1.5px solid #ddd6fe;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> Card</span>`;
      } else if (method.includes('cheque') || method.includes('online')) {
        methodBadge = `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #fefce8; color: #854d0e; border: 1.5px solid #fde047;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg> ${p.paymentMethod}</span>`;
      }

      const isAdvance = (p.paymentType || '').toLowerCase().includes('advance');
      const isBalance = (p.paymentType || '').toLowerCase().includes('balance');
      let typeBadge = `<span class="erp-pill-badge badge-completed" style="font-size: 10px; padding: 2px 6px;">Full Payment</span>`;
      if (isAdvance) {
        typeBadge = `<span class="erp-pill-badge badge-pending" style="font-size: 10px; padding: 2px 6px;">Advance</span>`;
      } else if (isBalance) {
        typeBadge = `<span class="erp-pill-badge" style="background: #e0e7ff; color: #3730a3; font-size: 10px; font-weight: 700; padding: 2px 6px;">Balance</span>`;
      }

      return `
        <tr>
          <td style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            <span style="font-family: monospace; font-weight: 800; color: #1d68f0; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; display: block;">
              ${formatReceiptNumber(p.receiptNo)}
            </span>
          </td>
          <td style="font-size: 11px; color: #475569; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${formatDateTime(p.date)}
          </td>
          <td style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            <button class="view-invoice-link" data-inv="${p.invoiceNumber}" style="background: none; border: none; font-family: monospace; font-weight: 800; color: #1d68f0; cursor: pointer; text-decoration: underline; padding: 0; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; display: block;">
              ${p.invoiceNumber}
            </button>
          </td>
          <td style="overflow: hidden; text-overflow: ellipsis;">
            <div style="font-weight: 800; color: #0f172a; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${p.customerName || 'Walk-in Customer'}</div>
            ${p.notes ? `<div style="font-size: 9.5px; color: #64748b; margin-top: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${p.notes}</div>` : ''}
          </td>
          <td style="overflow: hidden;">
            ${methodBadge}
          </td>
          <td style="overflow: hidden;">
            ${typeBadge}
          </td>
          <td style="text-align: right; font-family: monospace; font-weight: 800; font-size: 11.5px; color: #047857; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            Rs. ${(p.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </td>
          <td style="text-align: right; font-size: 10.5px; color: #64748b; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${p.receivedBy || 'Admin'}
          </td>
        </tr>
      `;
    }).join('');
  }

  function render() {
    const stats = store.getPaymentStats();
    const filtered = getFilteredPayments();

    container.innerHTML = `
      <div class="payment-history-view-wrap">
        <style>
          .payment-history-view-wrap .erp-table {
            width: 100% !important;
            table-layout: fixed !important;
            font-size: 11.5px !important;
          }
          .payment-history-view-wrap .erp-table th {
            padding: 6px 6px !important;
            font-size: 10px !important;
            letter-spacing: 0.2px !important;
            white-space: nowrap !important;
          }
          .payment-history-view-wrap .erp-table td {
            padding: 5px 6px !important;
            font-size: 11.5px !important;
            vertical-align: middle !important;
          }
          @media (min-width: 769px) {
            .payment-history-view-wrap .table-scroll-wrap {
              overflow-x: hidden !important;
              width: 100% !important;
            }
          }
          @media (max-width: 768px) {
            .payment-history-view-wrap .erp-table {
              min-width: 640px !important;
            }
          }
        </style>
        <!-- Page Title Row -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 46px; height: 46px; border-radius: 12px; background: linear-gradient(135deg, #059669 0%, #047857 50%, #064e3b 100%); color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(5, 150, 105, 0.35); border: 1.5px solid rgba(52, 211, 153, 0.4); flex-shrink: 0;">
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                <line x1="2" y1="10" x2="22" y2="10"></line>
              </svg>
            </div>
            <div>
              <div style="display: inline-flex; align-items: center; gap: 5px; font-size: 0.72rem; font-weight: 800; color: #047857; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px;">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                Treasury & Settlement Ledger
              </div>
              <h2 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin: 0 0 0.15rem 0; letter-spacing: -0.02em;">Payment History & Cash Ledger</h2>
              <p style="font-size: 0.82rem; color: #64748b; margin: 0;">Chronological audit log of all counter cash, bank deposits, card receipts & balance clearances.</p>
            </div>
          </div>

          <div style="display: flex; gap: 0.75rem;">
            <button id="export-payments-csv" class="erp-btn erp-btn-outline" style="gap: 0.4rem; color: #334155; border-color: #cbd5e1; font-weight: 700;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Export CSV
            </button>
            <button id="record-balance-btn" class="erp-btn erp-btn-primary" style="gap: 0.4rem; padding: 0.6rem 1.25rem; font-weight: 700;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              + Record Balance Settlement
            </button>
          </div>
        </div>

        <!-- 4 Royal KPI Cards with Background Visual Graphics -->
        <!-- 4 Royal KPI Cards with Centurion Metallic Style -->
        <!-- 4 Royal KPI Cards with Centurion Metallic Style -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
          <!-- Card 1: Total Bank Transfers (SILVER PLATINUM CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-silver" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: var(--ds-surface); border: 1.5px solid var(--ds-border); box-shadow: var(--ds-shadow-xs); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <div style="position: relative; z-index: 2;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: var(--ds-accent-soft); color: var(--ds-accent); display: flex; align-items: center; justify-content: center;">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="3" y1="21" x2="21" y2="21"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                    <polyline points="3 10 12 3 21 10"></polyline>
                    <line x1="5" y1="10" x2="5" y2="21"></line>
                    <line x1="19" y1="10" x2="19" y2="21"></line>
                  </svg>
                </div>
                <span style="font-size: 0.7rem; font-weight: 800; color: var(--ds-accent); background: var(--ds-surface-2); border: 1px solid var(--ds-border); padding: 2px 8px; border-radius: 20px;">
                  Direct Bank
                </span>
              </div>
              <div style="font-size: 0.76rem; color: var(--ds-text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; margin-top: 0.65rem;">Total Bank Transfers</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: var(--ds-text); margin: 0.15rem 0; font-family: var(--font-sans); font-variant-numeric: tabular-nums;">
                Rs. ${stats.totalBank.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div style="font-size: 0.72rem; color: var(--ds-text-muted); font-weight: 600;">Account &amp; electronic clearing</div>
            </div>
          </div>

          <!-- Card 2: Total Cash in Hand (24K GOLD & BLACK CENTURION PLATINUM CARD) -->
          <div class="erp-card kpi-card-creative kpi-card-gold-centurion" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%); border: 1px solid #334155; box-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.18), 0 1px 3px rgba(0, 0, 0, 0.1); color: #ffffff; display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <!-- Top Row: Golden EMV Chip + Contactless Wave + Brand -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <!-- Real Gold EMV Chip SVG -->
                <svg width="34" height="26" viewBox="0 0 34 26" fill="none" style="border-radius: 4px; box-shadow: 0 2px 5px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.6);">
                  <defs>
                    <linearGradient id="goldChipGradPay" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#fff0b3" />
                      <stop offset="30%" stop-color="#eab308" />
                      <stop offset="70%" stop-color="#ca8a04" />
                      <stop offset="100%" stop-color="#854d0e" />
                    </linearGradient>
                  </defs>
                  <rect width="34" height="26" rx="4" fill="url(#goldChipGradPay)" stroke="#5c3803" stroke-width="0.8"/>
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
                <span class="card-brand-title" style="font-family: var(--font-sans); font-variant-numeric: tabular-nums; font-size: 0.68rem; font-weight: 900; letter-spacing: 1px; text-transform: uppercase; color: #fffdf0; display: block; line-height: 1.15;">NINTAVUR CHESS UNION</span>
                <span class="card-brand-subtitle" style="font-size: 0.52rem; font-weight: 800; letter-spacing: 4px; color: #fae17d; text-transform: uppercase; display: block; margin-top: 2px;">PLATINUM TREASURY</span>
              </div>
            </div>

            <!-- Middle Section: Valuation Amount Styled as Account Balance -->
            <div style="margin: 0.35rem 0 0.15rem 0; position: relative; z-index: 2;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <span class="card-kpi-subhead" style="font-size: 0.68rem; color: #fef08a; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px;">Total Cash in Hand</span>
                <span class="card-kpi-year" style="font-size: 0.72rem; letter-spacing: 3px; color: #fef08a; font-weight: 800;">&bull;&bull;&bull;&bull; 2026</span>
              </div>
              <div class="card-kpi-amount" style="font-size: 1.85rem; font-weight: 900; color: #ffffff; letter-spacing: -0.01em; margin: 0.15rem 0; font-family: var(--font-sans); font-variant-numeric: tabular-nums; line-height: 1.15;">
                Rs. ${stats.totalCash.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <!-- Bottom Row: Cardholder Label + Mastercard Dual Gold Circles -->
            <div style="display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2; border-top: 1px solid rgba(212, 175, 55, 0.45); padding-top: 0.35rem; margin-top: 0.2rem;">
              <div style="font-size: 0.65rem; color: #fae17d; font-weight: 800; display: flex; align-items: center; gap: 5px; letter-spacing: 0.8px; text-transform: uppercase;" class="card-kpi-asset-pill">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 8px #22c55e, 0 0 14px #4ade80; display: inline-block;"></span>
                <span>Vault Safe Physical Currency</span>
              </div>
              <!-- Luxury Gold Mastercard Dual Circles -->
              <div style="display: flex; flex-direction: column; align-items: center; gap: 1px;">
                <div style="display: flex; align-items: center; position: relative; width: 34px; height: 20px;">
                  <div style="width: 20px; height: 20px; border-radius: 50%; background: linear-gradient(135deg, #fef08a 0%, #ca8a04 50%, #854d0e 100%); position: absolute; left: 0; box-shadow: 0 1px 3px rgba(0,0,0,0.6);"></div>
                  <div style="width: 20px; height: 20px; border-radius: 50%; background: linear-gradient(135deg, #fffbeb 0%, #eab308 50%, #a16207 100%); position: absolute; right: 0; mix-blend-mode: multiply; opacity: 0.95; box-shadow: 0 1px 3px rgba(0,0,0,0.6);"></div>
                </div>
                <span style="font-size: 0.46rem; font-weight: 700; letter-spacing: 0.4px; color: #fae17d; text-shadow: 0 1px 2px rgba(0,0,0,0.8); line-height: 1;">mastercard</span>
              </div>
            </div>
          </div>

          <!-- Card 3: Remaining Receivables (BURGUNDY RED & GOLD CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-red" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: #ffffff; border: 1.5px solid ${stats.totalOutstanding > 0 ? '#fecdd3' : '#a7f3d0'}; box-shadow: 0 2px 8px ${stats.totalOutstanding > 0 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)'}; display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <div style="position: relative; z-index: 2;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: ${stats.totalOutstanding > 0 ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)'}; color: ${stats.totalOutstanding > 0 ? '#ef4444' : '#10b981'}; display: flex; align-items: center; justify-content: center;">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                </div>
                <span style="font-size: 0.7rem; font-weight: 800; color: ${stats.totalOutstanding > 0 ? '#be123c' : '#047857'}; background: ${stats.totalOutstanding > 0 ? '#fff1f2' : '#ecfdf5'}; border: 1px solid ${stats.totalOutstanding > 0 ? '#fecdd3' : '#a7f3d0'}; padding: 2px 8px; border-radius: 20px;">
                  ${stats.totalOutstanding > 0 ? 'Pending Dues' : '100% Cleared'}
                </span>
              </div>
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; margin-top: 0.65rem;">Remaining Receivables</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: ${stats.totalOutstanding > 0 ? '#dc2626' : '#059669'}; margin: 0.15rem 0; font-family: var(--font-sans); font-variant-numeric: tabular-nums;">
                Rs. ${stats.totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div style="font-size: 0.72rem; color: ${stats.totalOutstanding > 0 ? '#dc2626' : '#10b981'}; font-weight: 600;">
                ${stats.totalOutstanding > 0 ? 'Outstanding client balance' : 'All client balances settled'}
              </div>
            </div>
          </div>

          <!-- Card 4: Today's Collections (EMERALD GREEN CENTURION) -->
          <div class="erp-card kpi-card-creative kpi-card-green" style="position: relative; overflow: hidden; padding: 1.15rem 1.25rem; border-radius: 14px; background: #ffffff; border: 1.5px solid #a7f3d0; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.08); display: flex; flex-direction: column; justify-content: space-between; min-height: 154px; transition: transform 0.2s ease, box-shadow 0.2s ease;">
            <div style="position: relative; z-index: 2;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(16, 185, 129, 0.12); color: #059669; display: flex; align-items: center; justify-content: center;">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                    <polyline points="17 6 23 6 23 12"></polyline>
                  </svg>
                </div>
                <span style="font-size: 0.7rem; font-weight: 800; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 20px;">
                  Live Today
                </span>
              </div>
              <div style="font-size: 0.76rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; margin-top: 0.65rem;">Today's Collections</div>
              <div style="font-size: 1.85rem; font-weight: 900; color: #065f46; margin: 0.15rem 0; font-family: var(--font-sans); font-variant-numeric: tabular-nums;">
                Rs. ${stats.totalCollectedToday.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div style="font-size: 0.72rem; color: #10b981; font-weight: 600;">Real-time counter receipts</div>
            </div>
          </div>
        </div>

        <!-- Filter & Search Strip -->
        <div class="erp-card" style="padding: 1rem 1.25rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
            <button class="erp-btn erp-btn-sm pay-filter-btn ${methodFilter === 'all' ? 'erp-btn-primary' : 'erp-btn-outline'}" data-method="all">
              All Methods (${store.payments.length})
            </button>
            <button class="erp-btn erp-btn-sm pay-filter-btn ${methodFilter === 'Cash' ? 'erp-btn-primary' : 'erp-btn-outline'}" data-method="Cash" style="gap: 5px; ${methodFilter !== 'Cash' ? 'color: #065f46; border-color: #a7f3d0;' : ''}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><line x1="6" y1="12" x2="6.01" y2="12"/><line x1="18" y1="12" x2="18.01" y2="12"/></svg> Cash
            </button>
            <button class="erp-btn erp-btn-sm pay-filter-btn ${methodFilter === 'Bank' ? 'erp-btn-primary' : 'erp-btn-outline'}" data-method="Bank" style="gap: 5px; ${methodFilter !== 'Bank' ? 'color: #1e40af; border-color: #bfdbfe;' : ''}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="21" x2="21" y2="21"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="3 10 12 3 21 10"/><line x1="5" y1="10" x2="5" y2="21"/><line x1="19" y1="10" x2="19" y2="21"/><line x1="10" y1="10" x2="10" y2="21"/><line x1="14" y1="10" x2="14" y2="21"/></svg> Bank Transfer
            </button>
            <button class="erp-btn erp-btn-sm pay-filter-btn ${methodFilter === 'Card' ? 'erp-btn-primary' : 'erp-btn-outline'}" data-method="Card" style="gap: 5px; ${methodFilter !== 'Card' ? 'color: #5b21b6; border-color: #ddd6fe;' : ''}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> Card
            </button>
          </div>

          <!-- Search Box -->
          <div style="position: relative; width: 100%; max-width: 320px;">
            <input type="text" id="pay-search-input" class="erp-input" placeholder="Search by Receipt #, invoice, customer..." value="${searchQuery}" style="padding-left: 2rem; border-radius: 8px;" />
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%);"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <button id="clear-pay-search" style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer; display: ${searchQuery ? 'block' : 'none'};">Close</button>
          </div>
        </div>

        <!-- Payments Table -->
        <div class="erp-card" style="padding: 0; overflow: hidden;">
          <div class="table-scroll-wrap">
            <table class="erp-table">
              <thead>
                <tr>
                  <th style="width: 13%;">Receipt #</th>
                  <th style="width: 13%;">Date & Time</th>
                  <th style="width: 12%;">Invoice #</th>
                  <th style="width: 23%;">Customer Name & Note</th>
                  <th style="width: 11%;">Payment Method</th>
                  <th style="width: 10%;">Payment Type</th>
                  <th style="text-align: right; width: 10%;">Amount Paid</th>
                  <th style="text-align: right; width: 8%;">Officer</th>
                </tr>
              </thead>
              <tbody id="payments-table-body">
                ${renderPaymentRowsHtml(filtered)}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Modal Box Container -->
        <div id="payment-modal-box"></div>
      </div>
    `;

    attachEvents();
  }

  function refreshTable() {
    const tbody = container.querySelector('#payments-table-body');
    if (tbody) {
      const payments = getFilteredPayments();
      tbody.innerHTML = renderPaymentRowsHtml(payments);
      attachRowEvents();
    }
  }

  function attachRowEvents() {
    // Click invoice link
    container.querySelectorAll('.view-invoice-link').forEach(btn => {
      btn.onclick = () => {
        const invNum = btn.getAttribute('data-inv');
        const order = store.orders.find(o => o.invoiceNumber === invNum);
        if (order) {
          openInvoiceModal(order, store);
        } else {
          showToast(`Invoice ${invNum} details`, 'info');
        }
      };
    });
  }

  function attachEvents() {
    // Search input
    const searchInp = container.querySelector('#pay-search-input');
    const clearBtn = container.querySelector('#clear-pay-search');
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

    // Method filter buttons
    container.querySelectorAll('.pay-filter-btn').forEach(btn => {
      btn.onclick = () => {
        methodFilter = btn.getAttribute('data-method');
        render();
      };
    });

    // Record balance settlement button
    const recordBtn = container.querySelector('#record-balance-btn');
    if (recordBtn) {
      recordBtn.onclick = openRecordBalanceModal;
    }

    // Export CSV
    const exportBtn = container.querySelector('#export-payments-csv');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const rows = [
          ['Receipt No', 'Date Time', 'Invoice Number', 'Customer Name', 'Payment Method', 'Payment Type', 'Amount (LKR)', 'Received By'],
          ...store.payments.map(p => [
            formatReceiptNumber(p.receiptNo),
            p.date,
            p.invoiceNumber,
            `"${(p.customerName || '').replace(/"/g, '""')}"`,
            p.paymentMethod,
            p.paymentType,
            p.amount,
            p.receivedBy || 'Admin'
          ])
        ];
        const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `TECH_TRIBE_Payment_Ledger_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Payment ledger exported to CSV successfully!', 'success');
      };
    }

    attachRowEvents();
  }

  // --- RECORD BALANCE SETTLEMENT MODAL ---
  function openRecordBalanceModal() {
    const modalBox = container.querySelector('#payment-modal-box');
    const unpaidOrders = store.orders.filter(o => o.balancePayment > 0 && o.paymentStatus !== 'Refunded');

    modalBox.innerHTML = `
      <div style="position: fixed; inset: 0; background: rgba(11,20,40,0.65); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1200; padding: 1.5rem;">
        <div class="erp-card" style="width: 100%; max-width: 580px; box-shadow: 0 25px 50px rgba(0,0,0,0.25);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px solid #e2e8f0;">
            <h3 style="font-size: 1.25rem; font-weight: 800; color: #0f172a;">Record Customer Balance Settlement</h3>
            <button id="close-balance-modal" style="background: none; border: none; font-size: 1.4rem; color: #94a3b8; cursor: pointer;">Close</button>
          </div>

          ${unpaidOrders.length === 0 ? `
            <div style="text-align: center; padding: 2.5rem 1rem; color: #10b981;">
              <div style="font-size: 2rem; margin-bottom: 0.5rem;"></div>
              <div style="font-size: 1.1rem; font-weight: 800;">All Customer Invoices are Fully Paid!</div>
              <div style="font-size: 0.8rem; color: #64748b; margin-top: 4px;">There are no outstanding balances due at this time.</div>
            </div>
            <div style="display: flex; justify-content: flex-end; margin-top: 1rem;">
              <button id="done-balance-modal" class="erp-btn erp-btn-outline">Close</button>
            </div>
          ` : `
            <form id="record-balance-form" style="display: flex; flex-direction: column; gap: 1rem;">
              <div>
                <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Select Pending Invoice *</label>
                <select id="balance-order-select" class="erp-input" required>
                  ${unpaidOrders.map(o => `
                    <option value="${o.id}" data-balance="${o.balancePayment}">
                      ${o.invoiceNumber} • ${o.customer?.name || 'Walk-in'} (Due: Rs. ${o.balancePayment.toLocaleString()})
                    </option>
                  `).join('')}
                </select>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
                <div>
                  <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Amount Received (Rs.) *</label>
                  <input type="number" id="balance-pay-amount" class="erp-input" value="${unpaidOrders[0]?.balancePayment || 0}" max="${unpaidOrders[0]?.balancePayment || 9999999}" required style="font-family: monospace; font-weight: 800; font-size: 1rem; color: #047857;" />
                </div>

                <div>
                  <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Payment Method</label>
                  <select id="balance-pay-method" class="erp-input">
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Credit / Debit Card</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label style="font-size: 0.76rem; font-weight: 700; color: #334155; display: block; margin-bottom: 4px;">Receipt / Transaction Notes</label>
                <input type="text" id="balance-pay-notes" class="erp-input" placeholder="e.g. Bank Ref #982348 or Paid at Matara branch" />
              </div>

              <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.75rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
                <button type="button" id="cancel-balance-modal" class="erp-btn erp-btn-outline">Cancel</button>
                <button type="submit" class="erp-btn erp-btn-primary" style="padding: 0.55rem 1.5rem;">Confirm & Record Payment</button>
              </div>
            </form>
          `}
        </div>
      </div>
    `;

    const close = () => { modalBox.innerHTML = ''; };
    const closeBtn = modalBox.querySelector('#close-balance-modal');
    const cancelBtn = modalBox.querySelector('#cancel-balance-modal');
    const doneBtn = modalBox.querySelector('#done-balance-modal');
    if (closeBtn) closeBtn.onclick = close;
    if (cancelBtn) cancelBtn.onclick = close;
    if (doneBtn) doneBtn.onclick = close;

    const selectEl = modalBox.querySelector('#balance-order-select');
    const amountInp = modalBox.querySelector('#balance-pay-amount');
    if (selectEl && amountInp) {
      selectEl.onchange = () => {
        const selectedOpt = selectEl.options[selectEl.selectedIndex];
        const balance = selectedOpt.getAttribute('data-balance');
        amountInp.value = balance;
        amountInp.max = balance;
      };
    }

    const form = modalBox.querySelector('#record-balance-form');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const orderId = selectEl.value;
        const amount = parseFloat(amountInp.value) || 0;
        const method = modalBox.querySelector('#balance-pay-method').value;
        const notes = modalBox.querySelector('#balance-pay-notes').value.trim();

        if (amount <= 0) {
          showToast('Payment amount must be greater than 0', 'warning');
          return;
        }

        const entry = store.recordBalancePayment(orderId, amount, method, notes);
        if (entry) {
          showToast(`Settlement of Rs. ${amount.toLocaleString()} recorded successfully!`, 'success');
          close();
          render();
        } else {
          showToast('Failed to record payment', 'error');
        }
      };
    }
  }

  render();
}

