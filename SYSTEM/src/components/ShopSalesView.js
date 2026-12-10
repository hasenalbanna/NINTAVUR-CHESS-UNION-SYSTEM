// ==========================================================================
// CCTV STOCK SYSTEM - SHOP POS & AUTOMATED BILL GENERATOR (EXACT EXCEL BLUEPRINT)
// ==========================================================================

import { formatCurrency, showToast } from '../utils/helpers.js';
import { openInvoiceModal, openQuotationModal, renderExactExcelInvoice } from './InvoiceModal.js';
import { getWhatsAppIconSvg, buildInvoiceWhatsAppMessage, dispatchWhatsApp } from '../utils/whatsappHelper.js';
import { sendSmsToStudent, buildStudentFeeWhatsAppAndSmsText } from '../utils/chessAcademyEngine.js';
import { PREMIUM_ICONS } from '../utils/premiumIcons.js';
import { Icon } from '../utils/uiSystem.js';

export function renderShopSales(container, store) {
  const s = store.settings || {};
  const curr = s.currencySymbol || 'Rs.';

  let posCatFilterVal = 'ALL';
  let posSearchQueryVal = '';

  function render() {
    // Obtain persistent cashier session draft from store
    const draft = store.getPosDraft();
    const saleItems = draft.saleItems;
    const selectedCategory = draft.selectedCategory || ((store.categories && store.categories[0] && store.categories[0].id) || 'cat-cctv');
    const cxName = draft.cxName || '';
    const cxPhone = draft.cxPhone || '';
    const cxAddress = draft.cxAddress || '';
    const cxItem = draft.cxItem || '';
    const cxModel = draft.cxModel || '';
    const cxSerialNo = draft.cxSerialNo || '';
    const activeCustomerRecord = draft.activeCustomerRecord;
    const canEditDate = store.canEditDate ? store.canEditDate() : false;
    const invoiceDate = (canEditDate && draft.invoiceDate) ? draft.invoiceDate : new Date().toISOString().slice(0, 10);
    const invoiceNo = draft.invoiceNo;
    const serviceCharges = draft.serviceCharges || 0;
    const advancePayment = draft.advancePayment || 0;
    const paymentMethod = draft.paymentMethod || 'Bank Transfer';
    const isSidePreviewOpen = Boolean(draft.isSidePreviewOpen);

    // Computations
    const subtotal = saleItems.reduce((sum, i) => sum + (i.unitPrice * i.quantity), 0);
    const totalDiscount = saleItems.reduce((sum, i) => sum + (i.discountPrice * i.quantity), 0);
    const grandTotal = Math.max(0, (subtotal - totalDiscount) + Number(serviceCharges || 0));
    const balanceDue = Math.max(0, grandTotal - Number(advancePayment || 0));

    function renderBillPreviewHtml(dynSub = null, dynDisc = null, dynGrand = null, dynBal = null) {
      const calcSub = dynSub !== null ? dynSub : draft.saleItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      const calcDisc = dynDisc !== null ? dynDisc : draft.saleItems.reduce((sum, item) => sum + (item.discountPrice * item.quantity), 0);
      const calcGrand = dynGrand !== null ? dynGrand : Math.max(0, calcSub - calcDisc + Number(draft.serviceCharges || 0));
      const calcBal = dynBal !== null ? dynBal : Math.max(0, calcGrand - Number(draft.advancePayment || 0));

      const activeOrderPayload = {
        invoiceNumber: draft.invoiceNo || (store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : ('IN-TS-' + new Date().getFullYear() + '-00001')),
        date: draft.invoiceDate || invoiceDate || new Date().toISOString().slice(0, 10),
        category: draft.selectedCategory || selectedCategory,
        customer: {
          name: draft.cxName || 'Walk-in Customer',
          phone: draft.cxPhone || '',
          address: draft.cxAddress || '',
          item: draft.cxItem || '',
          model: draft.cxModel || '',
          serialNo: draft.cxSerialNo || ''
        },
        items: draft.saleItems.map(it => ({
          productId: it.productId,
          itemCode: it.itemCode,
          name: it.name,
          warranty: it.warranty || '1 Year Warranty',
          unitPrice: Number(it.unitPrice || 0),
          discountPrice: Number(it.discountPrice || 0),
          quantity: Number(it.quantity || 1),
          amount: Math.max(0, (Number(it.unitPrice || 0) - Number(it.discountPrice || 0)) * Number(it.quantity || 1))
        })),
        subtotal: calcSub,
        totalDiscount: calcDisc,
        serviceCharges: Number(draft.serviceCharges || 0),
        grandTotal: calcGrand,
        advancePayment: Number(draft.advancePayment || 0),
        balancePayment: calcBal
      };

      return renderExactExcelInvoice(activeOrderPayload, store);
    }

    container.innerHTML = `
      <div class="NCU-pos-shell" style="display: flex; flex-direction: column; min-height: calc(100vh - 84px);">
        <!-- Slim Single-Row POS Header Bar -->
        <div class="erp-card" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.55rem; padding: 0.45rem 0.75rem; flex-wrap: wrap; gap: 0.5rem; border: 1px solid var(--ds-border); background: var(--ds-surface); flex: 0 0 auto;">
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; min-width: 0; flex: 1 1 auto;">
            <div style="width: 30px; height: 30px; border-radius: 8px; background: var(--ds-accent, #0f172a); color: var(--ds-btn-primary-text, #ffffff); display: flex; align-items: center; justify-content: center; flex-shrink: 0;" class="page-icon">
              ${PREMIUM_ICONS.cart(16, 'currentColor')}
            </div>
            <h2 style="font-size: 0.94rem; font-weight: 800; color: var(--ds-text); margin: 0; letter-spacing: 0.02em; text-transform: uppercase; white-space: nowrap;">Academy Fee &amp; Shop POS</h2>
            <select id="cx-invoice-category" class="erp-select" style="font-size: 0.75rem; padding: 2px 8px; height: 28px; width: 170px; max-width: 100%; font-weight: 700; color: var(--ds-text); border-color: var(--ds-border-strong); background: var(--ds-surface-2); border-radius: 7px;">
              ${(store.categories || []).map(cat => `
                <option value="${cat.id}" ${cat.id === selectedCategory ? 'selected' : ''}>
                  ${cat.name}${cat.codePrefix ? ' (' + cat.codePrefix + ')' : ''}
                </option>
              `).join('')}
            </select>
            <span style="font-size: 0.68rem; font-weight: 700; color: var(--ds-text-muted); background: var(--ds-surface-2); border: 1px solid var(--ds-border); padding: 3px 9px; border-radius: 999px; white-space: nowrap;">&#9673; Auto-CRM</span>
          </div>

          <div class="pos-header-actions" style="display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap; flex-shrink: 0;">
            <button id="quick-clear-btn" class="erp-btn erp-btn-outline" style="color: var(--ds-text-muted); border-color: var(--ds-border-strong); gap: 0.3rem; padding: 0.32rem 0.65rem; font-size: 0.74rem; height: 30px;">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              New / Clear
            </button>
            <button id="pos-preview-invoice-top-btn" type="button" class="erp-btn erp-btn-outline" style="border: 1px solid var(--ds-border-strong); color: var(--ds-text); background: var(--ds-surface-2); font-weight: 700; gap: 0.3rem; padding: 0.32rem 0.7rem; border-radius: 7px; display: inline-flex; align-items: center; cursor: pointer; font-size: 0.74rem; height: 30px;" title="Preview live A4 student fee receipt">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              Preview
            </button>
            <button id="pos-quick-whatsapp-top-btn" type="button" class="erp-btn" style="background: #25D366; color: #ffffff; border: none; padding: 0 0.6rem; border-radius: 7px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; height: 30px;" title="Send Live Receipt to Parent via WhatsApp">
              ${getWhatsAppIconSvg(14, '#ffffff')}
            </button>
            <button id="complete-sale-top-btn" class="erp-btn erp-btn-primary" style="gap: 0.35rem; padding: 0.32rem 0.85rem; font-size: 0.76rem; height: 30px; font-weight: 800;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              Complete &amp; Print
            </button>
          </div>
        </div>

        <!-- Single-View 2-Column POS Cockpit (Left: Student + Catalog/Items | Right: Full-Height Payment & Totals) -->
        <div class="pk-pos-bottom-split" style="display: grid; grid-template-columns: ${isSidePreviewOpen ? 'minmax(0, 1.35fr) 320px 0.85fr' : 'minmax(0, 1.7fr) 335px'}; gap: 0.6rem; align-items: stretch; flex: 1 1 auto;">
          
          <div style="display: flex; flex-direction: column; gap: 0.6rem; min-width: 0;">
            
            <!-- Card 1: Compact Student & Fee Receipt Details -->
            <div class="erp-card" style="padding: 0.6rem 0.8rem; border: 1px solid var(--ds-border); background: var(--ds-surface); box-shadow: var(--ds-shadow-xs);">

              <!-- Row 1: Receipt #, Date, Student Name, Parent Phone -->
              <style>
                .pos-form-row1 .erp-form-group,
                .pos-form-row2 .erp-form-group { min-width: 0; }
                .pos-form-row1 .erp-label {
                  min-height: 20px;
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  gap: 6px;
                }
                @media (max-width: 768px) {
                  .pos-form-row1, .pos-form-row2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
                  .NCU-pos-catalog-bar { grid-template-columns: 1fr !important; }
                }
              </style>
              <div class="pos-form-row1" style="display: grid; grid-template-columns: minmax(105px, 0.9fr) minmax(105px, 0.85fr) minmax(145px, 1.45fr) minmax(112px, 0.9fr); gap: 0.5rem; margin-bottom: 0.45rem; align-items: end;">
                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700;"><span>Receipt / Invoice # *</span></label>
                  <input type="text" id="cx-invoice-no" class="erp-input" value="${invoiceNo}" style="padding: 0.35rem 0.6rem; font-size: 0.85rem; height: 32px; font-family: monospace; font-weight: 800; color: var(--ds-text); width: 100%; box-sizing: border-box; letter-spacing: 0.2px;" />
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700; display: flex; justify-content: space-between; align-items: center;">
                    <span>Date *</span>
                    ${canEditDate 
                      ? `<span style="color: #059669; font-size: 0.65rem; font-weight: 700; background: #ecfdf5; padding: 1px 5px; border-radius: 4px; border: 1px solid #a7f3d0;">Admin Editable</span>`
                      : `<span style="color: #64748b; font-size: 0.65rem; font-weight: 700; background: #f1f5f9; padding: 1px 6px; border-radius: 4px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; gap: 3px;">${PREMIUM_ICONS.lock(11, '#64748b')} Locked</span>`
                    }
                  </label>
                  <input type="date" id="cx-invoice-date" class="erp-input" value="${invoiceDate}" 
                    ${canEditDate ? '' : 'disabled readonly'} 
                    style="width: 100%; box-sizing: border-box; padding: 0.35rem 0.6rem; font-size: 0.82rem; height: 32px; ${canEditDate ? 'font-weight: 700; color: #0f172a; border-color: #86efac; background: #ffffff;' : 'background: #f8fafc; color: #64748b; cursor: not-allowed; opacity: 0.85;'}" 
                    title="${canEditDate ? 'Change receipt date' : 'Date editing is locked by Admin. Enable in Settings > Quick Actions.'}" />
                </div>

                <div class="erp-form-group" style="position: relative;">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700; display: flex; justify-content: space-between; align-items: center;">
                    <span>Student Name *</span>
                    <span style="color: var(--ds-text); font-size: 0.66rem; font-weight: 700; background: var(--ds-surface-2); padding: 1px 6px; border-radius: 4px; border: 1px solid var(--ds-border); white-space: nowrap;">Student Lookup</span>
                  </label>
                  <input type="text" id="cx-name" class="erp-input" value="${cxName}" autocomplete="off" placeholder="Type student name or ID to search..." style="width: 100%; box-sizing: border-box; padding: 0.35rem 0.6rem; font-size: 0.84rem; height: 32px; font-weight: 600;" />
                  <!-- Autocomplete suggestions dropdown -->
                  <div id="cx-autocomplete-list" style="display: none; position: absolute; top: 100%; left: 0; right: 0; background: var(--ds-surface); border: 1px solid var(--ds-border-strong); border-radius: 6px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); z-index: 100; max-height: 200px; overflow-y: auto;"></div>
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700;"><span>Parent Phone / WA</span></label>
                  <input type="text" id="cx-phone" class="erp-input" value="${cxPhone}" placeholder="07XXXXXXXX" style="width: 100%; box-sizing: border-box; padding: 0.35rem 0.6rem; font-size: 0.84rem; height: 32px;" />
                </div>
              </div>

              <!-- Student Status Banner (Shown only when an enrolled student is selected) -->
              <div id="cx-status-banner" style="margin-bottom: 0.45rem; padding: 4px 10px; border-radius: 6px; font-size: 0.73rem; display: ${activeCustomerRecord ? 'flex' : 'none'}; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; background: var(--ds-surface-2); border: 1px solid var(--ds-border); color: var(--ds-text-muted);">
                ${activeCustomerRecord ? `
                  <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <span style="font-weight: 700;">Enrolled Student:</span>
                    <span style="font-weight: 700; color: var(--ds-text);">${activeCustomerRecord.name}</span>
                    <span>(${activeCustomerRecord.phone || activeCustomerRecord.parentPhone || 'No phone'}) · ${activeCustomerRecord.branchName || 'Academy'}</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span style="font-family: monospace; font-weight: 700; color: var(--ds-success);">
                      Monthly Fee: Rs. ${(Number(activeCustomerRecord.monthlyFee) || 4500).toLocaleString()} · Paid: Rs. ${((activeCustomerRecord.totalFeePaid || 0) + (activeCustomerRecord.totalSpent || 0)).toLocaleString()}
                    </span>
                    <button type="button" id="quick-add-student-fee-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="height:24px;padding:0 8px;font-size:11px;">+ Add Monthly Fee</button>
                  </div>
                ` : `
                  <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                    <span>Select an enrolled student above or enter a new student to generate a fee receipt.</span>
                  </div>
                `}
              </div>

              <!-- Row 2: Branch / Address, Fee Period / Month, Batch / Level, Student / FIDE ID -->
              <div class="pos-form-row2" style="display: grid; grid-template-columns: 1.3fr 1fr 1fr 150px; gap: 0.75rem;">
                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700;">Branch / Address</label>
                  <input type="text" id="cx-address" class="erp-input" value="${cxAddress}" placeholder="Branch or residential address" style="padding: 0.35rem 0.6rem; font-size: 0.82rem; height: 32px;" />
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700;">Fee Period / Month</label>
                  <input type="text" id="cx-item" class="erp-input" value="${cxItem}" placeholder="e.g. November 2026 Fee" style="padding: 0.35rem 0.6rem; font-size: 0.82rem; height: 32px;" />
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700;">Batch / Level</label>
                  <input type="text" id="cx-model" class="erp-input" value="${cxModel}" placeholder="e.g. Intermediate / FIDE" style="padding: 0.35rem 0.6rem; font-size: 0.82rem; height: 32px;" />
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.74rem; margin-bottom: 3px; font-weight: 700;">Student / FIDE ID</label>
                  <input type="text" id="cx-serial" class="erp-input" value="${cxSerialNo}" placeholder="NCU-001" style="padding: 0.35rem 0.6rem; font-size: 0.82rem; height: 32px; font-family: monospace;" />
                </div>
              </div>
            </div>

            <!-- Card 2: Unified Catalog Picker + Line Items -->
            <div class="erp-card" style="padding: 0.6rem 0.8rem; border: 1px solid var(--ds-border); background: var(--ds-surface); box-shadow: var(--ds-shadow-xs); flex: 1; display: flex; flex-direction: column; gap: 0.5rem;">
              
              <!-- Single-Line Catalog Filter & Add Bar -->
              <div class="NCU-pos-catalog-bar" style="display: grid; grid-template-columns: minmax(98px, 0.75fr) minmax(115px, 1.1fr) minmax(125px, 1.25fr) auto auto; gap: 0.35rem; align-items: center;">
                <select id="pos-catalog-filter-cat" class="erp-select" style="font-size: 0.76rem; padding: 0 0.45rem; height: 32px; text-overflow: ellipsis; border-radius: 7px;" title="Filter catalog by category">
                  <option value="ALL">All Categories (${(store.products || []).length})</option>
                  ${(store.categories || []).map(cat => {
                    const count = (store.products || []).filter(p => 
                      (p.categoryId && cat.id && p.categoryId === cat.id) || 
                      (p.category && cat.name && p.category.toLowerCase().trim() === cat.name.toLowerCase().trim())
                    ).length;
                    return `<option value="${cat.name.replace(/"/g, '&quot;')}" ${posCatFilterVal === cat.name ? 'selected' : ''}>${cat.name} (${count})</option>`;
                  }).join('')}
                </select>

                <div style="position: relative;">
                  <div style="position: absolute; left: 9px; top: 50%; transform: translateY(-50%); color: #64748b; pointer-events: none; display: flex; align-items: center;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                  </div>
                  <input type="text" id="pos-catalog-search-kw" class="erp-input" value="${posSearchQueryVal.replace(/"/g, '&quot;')}" placeholder="Search product, fee, SKU..." autocomplete="off" style="padding-left: 28px; padding-right: 24px; font-size: 0.78rem; height: 32px; border-radius: 7px;" />
                  <button type="button" id="pos-search-clear-btn" title="Clear search" style="position: absolute; right: 6px; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer; display: ${posSearchQueryVal ? 'flex' : 'none'}; padding: 2px; align-items: center; justify-content: center;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
                </div>

                <select id="quick-catalog-picker" class="erp-select pos-catalog-select" style="min-width: 0; font-size: 0.78rem; padding: 0 0.55rem; height: 32px; font-weight: 700; color: var(--ds-text); border: 1px solid var(--ds-border-strong); background: var(--ds-surface-2); cursor: pointer; border-radius: 7px;">
                  <option value="">Select Fee Plan / Course / Chess Item...</option>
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
                        <optgroup label="── ${cat.name} ──">
                          ${prods.map(p => `
                            <option value="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
                              ${p.name} (${p.stock ?? 0}) - Rs. ${Number(p.sellingPrice || 0).toLocaleString()}
                            </option>
                          `).join('')}
                        </optgroup>
                      `;
                    });
                    const unassigned = allProds.filter(p => !renderedIds.has(p.id));
                    if (unassigned.length > 0) {
                      groups.push(`
                        <optgroup label="── All Inventory Items ──">
                          ${unassigned.map(p => `
                            <option value="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
                              ${p.name} (${p.stock ?? 0}) - Rs. ${Number(p.sellingPrice || 0).toLocaleString()}
                            </option>
                          `).join('')}
                        </optgroup>
                      `);
                    }
                    return groups.join('');
                  })()}
                </select>

                <button id="add-catalog-item-btn" type="button" class="erp-btn erp-btn-primary" style="padding: 0 0.75rem; font-size: 0.76rem; font-weight: 800; height: 32px; border-radius: 7px; white-space: nowrap;">+ Add</button>
                <button id="add-blank-item-btn" type="button" class="erp-btn erp-btn-outline" style="padding: 0 0.7rem; font-size: 0.76rem; font-weight: 700; height: 32px; border-radius: 7px; white-space: nowrap;">+ Custom</button>
              </div>

              <!-- Instant Quick-Results Auto Popover when Typing -->
              <div id="pos-quick-results-box" style="display: none; max-height: 170px; overflow-y: auto; border: 1.5px solid #bfdbfe; border-radius: 8px; background: #ffffff; box-shadow: 0 8px 20px rgba(0,0,0,0.1); padding: 5px;"></div>

              <!-- Items Count & Bulk Discounts Strip -->
              <div style="background: var(--ds-surface-2, #f1f5f9); border: 1px solid var(--ds-border, #cbd5e1); border-radius: 7px; padding: 0.35rem 0.65rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.4rem;">
                <div style="display: flex; align-items: center; gap: 0.45rem;">
                  <span style="font-size: 0.78rem; font-weight: 800; color: var(--ds-text); display: inline-flex; align-items: center; gap: 4px;">
                    ${PREMIUM_ICONS.cart(14, 'var(--ds-accent)')} Items (${saleItems.length})
                  </span>
                  <span id="pos-search-count-badge" style="font-size: 0.7rem; font-weight: 700; color: var(--ds-text); background: var(--ds-surface); border: 1px solid var(--ds-border); padding: 1px 7px; border-radius: 6px;">
                    ${(store.products || []).length} in catalog
                  </span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.35rem;">
                  <span style="font-size: 0.72rem; font-weight: 700; color: var(--ds-text-muted);">Bulk Disc:</span>
                  <input type="number" id="pos-bulk-discount-val-input" placeholder="Amt / %" class="erp-input" style="width: 78px; height: 24px; padding: 2px 6px; font-size: 0.72rem; font-weight: 700; text-align: right;" />
                  <button type="button" id="pos-btn-apply-flat-discount-all" class="erp-btn erp-btn-sm" style="font-size: 0.68rem; padding: 2px 6px; height: 24px; background: var(--ds-surface); border: 1px solid var(--ds-border-strong); color: var(--ds-text); font-weight: 700;">Rs. All</button>
                  <button type="button" id="pos-btn-apply-percent-discount-all" class="erp-btn erp-btn-sm" style="font-size: 0.68rem; padding: 2px 6px; height: 24px; background: var(--ds-surface); border: 1px solid var(--ds-border-strong); color: var(--ds-text); font-weight: 700;">% All</button>
                  <button type="button" id="pos-btn-clear-all-line-discounts" style="background: none; border: none; font-size: 0.7rem; color: #ef4444; cursor: pointer; font-weight: 700;">Clear</button>
                </div>
              </div>

              <!-- Line Items Table or Spacious Empty State -->
              ${saleItems.length === 0 ? `
                <div style="text-align: center; padding: 0.9rem 1rem; background: var(--ds-surface-2); border: 1.5px dashed var(--ds-border-strong); border-radius: 10px; margin: 0.25rem 0;">
                  <div style="font-size: 0.9rem; font-weight: 800; color: var(--ds-text); margin-bottom: 0.2rem;">No Fee / Course Items Added Yet</div>
                  <div style="font-size: 0.74rem; color: var(--ds-text-muted); margin-bottom: 0.6rem;">
                    Select a fee plan above or click below to add a custom fee line.
                  </div>
                  <button type="button" id="empty-add-blank-btn" class="erp-btn erp-btn-primary" style="font-weight: 700; font-size: 0.78rem; padding: 0.35rem 0.95rem;">
                    + Add Custom Fee Line
                  </button>
                </div>
              ` : `
                <div class="table-scroll-wrap" style="max-height: 230px; overflow-y: auto;">
                  <table class="erp-table" style="font-size: 0.84rem;">
                    <thead>
                      <tr style="background: #0b1428; color: #ffffff;">
                        <th style="width: 32px; text-align: center; padding: 7px 8px;">#</th>
                        <th style="width: 130px; padding: 7px 10px;">Item Code</th>
                        <th style="padding: 7px 10px;">Item Description</th>
                        <th style="width: 115px; padding: 7px 10px;">Unit Price</th>
                        <th style="width: 100px; padding: 7px 10px;">Discount</th>
                        <th style="width: 60px; text-align: center; padding: 7px 6px;">Qty</th>
                        <th style="width: 120px; text-align: right; padding: 7px 10px;">Amount (Rs.)</th>
                        <th style="width: 35px; padding: 7px 4px;"></th>
                      </tr>
                    </thead>
                    <tbody>
                      ${saleItems.map((item, idx) => {
                        const lineTotal = Math.max(0, (item.unitPrice - item.discountPrice) * item.quantity);
                        return `
                          <tr style="border-bottom: 1px solid #f1f5f9;">
                            <td style="font-weight: 700; color: #94a3b8; text-align: center; padding: 6px 8px;">${idx + 1}</td>
                            <td style="padding: 5px 6px;">
                              <input type="text" class="erp-input item-code-input" data-index="${idx}" value="${item.itemCode || ''}" placeholder="TTS-..." style="padding: 0.35rem 0.5rem; font-size: 0.82rem; font-family: monospace; font-weight: 800; color: #1d68f0; height: 32px; width: 125px;" />
                            </td>
                            <td style="padding: 5px 6px;">
                              <input type="text" class="erp-input item-desc-input" data-index="${idx}" value="${item.name || ''}" placeholder="Description" style="padding: 0.35rem 0.5rem; font-size: 0.84rem; font-weight: 600; height: 32px; margin-bottom: 3px;" />
                              <div style="display: flex; align-items: center; gap: 4px;">
                                <span style="font-size: 0.68rem; color: #16a34a; font-weight: 700; white-space: nowrap;">${PREMIUM_ICONS.shield(12, '#16a34a')} Warranty:</span>
                                <input type="text" class="erp-input item-warranty-input" data-index="${idx}" value="${item.warranty || '1 Year Warranty'}" placeholder="e.g. 2 Years Warranty" style="padding: 0.15rem 0.4rem; font-size: 0.74rem; height: 22px; border-color: #bbf7d0; background: #f0fdf4; color: #15803d; font-weight: 700; border-radius: 4px;" />
                              </div>
                            </td>
                            <td style="padding: 5px 6px;">
                              <input type="number" class="erp-input item-price-input" data-index="${idx}" value="${item.unitPrice ?? 0}" style="padding: 0.35rem 0.5rem; font-size: 0.84rem; font-weight: 700; height: 32px;" />
                            </td>
                            <td style="padding: 5px 6px;">
                              <input type="number" class="erp-input item-disc-input" data-index="${idx}" value="${item.discountPrice ?? 0}" style="padding: 0.35rem 0.5rem; font-size: 0.84rem; font-weight: 700; height: 32px; color: #ef4444;" />
                            </td>
                            <td style="padding: 5px 6px; text-align: center;">
                              <input type="number" class="erp-input item-qty-input" data-index="${idx}" value="${item.quantity || 1}" min="1" style="padding: 0.35rem 0.3rem; font-size: 0.84rem; font-weight: 800; text-align: center; height: 32px; width: 55px;" />
                            </td>
                            <td id="pos-row-amount-${idx}" style="padding: 5px 10px; text-align: right; font-weight: 800; font-family: monospace; font-size: 0.88rem; color: #0f172a;">
                              ${lineTotal.toLocaleString()}
                            </td>
                            <td style="padding: 5px 4px; text-align: center;">
                              <button type="button" class="btn-remove-item" data-index="${idx}" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 4px 6px; display: inline-flex; align-items: center;" title="Remove Line Item" aria-label="Remove Line Item">${Icon('x', { size: 15 })}</button>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          </div>

          <!-- RIGHT COLUMN: Card 3 (Payment Method, Summary Charges & Complete Sale) -->
          <div class="erp-card" style="padding: 0.7rem 0.85rem; border: 1px solid var(--ds-border); background: var(--ds-surface); box-shadow: var(--ds-shadow-xs); display: flex; flex-direction: column; gap: 0.6rem;">
              
              <!-- Row 1: Service / Transport & Advance Paid -->
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem;">
                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.72rem; margin-bottom: 3px; font-weight: 700; color: var(--ds-text-muted);">Service/Transport (Rs.)</label>
                  <input type="number" id="pos-service-charges" class="erp-input" value="${serviceCharges}" style="padding: 0.3rem 0.55rem; font-size: 0.84rem; height: 32px; font-weight: 700;" />
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="font-size: 0.72rem; margin-bottom: 3px; font-weight: 700; color: var(--ds-text-muted);">Advance Paid (Rs.)</label>
                  <input type="number" id="pos-advance-paid" class="erp-input" value="${advancePayment}" style="padding: 0.3rem 0.55rem; font-size: 0.84rem; height: 32px; font-weight: 800; color: #059669;" />
                </div>
              </div>

              <!-- Row 2: Payment Method -->
              <div class="erp-form-group" style="padding-bottom: 0.55rem; border-bottom: 1px solid var(--ds-border);">
                <label class="erp-label" style="font-size: 0.72rem; margin-bottom: 4px; font-weight: 700; color: var(--ds-text-muted); display: flex; justify-content: space-between;">
                  <span>Payment Method</span>
                  <span id="pos-stat-paymethod" style="color: #1d68f0; font-weight: 800;">${paymentMethod}</span>
                </label>
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.35rem;">
                  <button type="button" class="pos-pay-btn ${paymentMethod === 'Cash' ? 'pos-pay-active' : ''}" data-method="Cash" style="border: 1px solid ${paymentMethod === 'Cash' ? '#10b981' : '#cbd5e1'}; background: ${paymentMethod === 'Cash' ? '#f0fdf4' : '#ffffff'}; color: ${paymentMethod === 'Cash' ? '#047857' : '#334155'}; border-radius: 6px; padding: 4px 2px; font-size: 0.72rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 3px; height: 32px;">
                    Cash
                  </button>
                  <button type="button" class="pos-pay-btn ${paymentMethod === 'Bank Transfer' ? 'pos-pay-active' : ''}" data-method="Bank Transfer" style="border: 1px solid ${paymentMethod === 'Bank Transfer' ? '#1d68f0' : '#cbd5e1'}; background: ${paymentMethod === 'Bank Transfer' ? '#eff6ff' : '#ffffff'}; color: ${paymentMethod === 'Bank Transfer' ? '#1e40af' : '#334155'}; border-radius: 6px; padding: 4px 2px; font-size: 0.72rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 3px; height: 32px;">
                    Bank
                  </button>
                  <button type="button" class="pos-pay-btn ${paymentMethod === 'Credit Card' ? 'pos-pay-active' : ''}" data-method="Credit Card" style="border: 1px solid ${paymentMethod === 'Credit Card' ? '#8b5cf6' : '#cbd5e1'}; background: ${paymentMethod === 'Credit Card' ? '#f5f3ff' : '#ffffff'}; color: ${paymentMethod === 'Credit Card' ? '#5b21b6' : '#334155'}; border-radius: 6px; padding: 4px 2px; font-size: 0.72rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 3px; height: 32px;">
                    Card
                  </button>
                  <button type="button" class="pos-pay-btn ${paymentMethod === 'Online / Cheque' ? 'pos-pay-active' : ''}" data-method="Online / Cheque" style="border: 1px solid ${paymentMethod === 'Online / Cheque' ? '#f59e0b' : '#cbd5e1'}; background: ${paymentMethod === 'Online / Cheque' ? '#fffbeb' : '#ffffff'}; color: ${paymentMethod === 'Online / Cheque' ? '#b45309' : '#334155'}; border-radius: 6px; padding: 4px 2px; font-size: 0.72rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 3px; height: 32px;">
                    Cheque
                  </button>
                </div>
              </div>

              <!-- Row 3: Financial Summary Breakdown -->
              <div style="background: var(--ds-surface-2, #f8fafc); border: 1px solid var(--ds-border, #cbd5e1); border-radius: 10px; padding: 0.6rem 0.8rem;">
                <div style="font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ds-text-muted); margin-bottom: 0.4rem; padding-bottom: 0.3rem; border-bottom: 1px solid var(--ds-border); display: flex; justify-content: space-between;">
                  <span>Financial Summary</span>
                  <span style="color: var(--ds-text); font-weight: 700;">LKR (Rs.)</span>
                </div>

                <div style="display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.8rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: var(--ds-text-muted); font-weight: 600;">Subtotal:</span>
                    <b id="pos-stat-subtotal" style="font-family: monospace; font-size: 0.86rem; color: var(--ds-text);">Rs. ${subtotal.toLocaleString()}</b>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: var(--ds-text-muted); font-weight: 600;">Line Discount:</span>
                    <b id="pos-stat-disc" style="font-family: monospace; font-size: 0.86rem; color: #ef4444;">-${totalDiscount.toLocaleString()}</b>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: var(--ds-text-muted); font-weight: 600;">Service / Transport:</span>
                    <b id="pos-stat-service" style="font-family: monospace; font-size: 0.86rem; color: #2563eb;">+Rs. ${serviceCharges.toLocaleString()}</b>
                  </div>
                  <div style="border-top: 1px dashed var(--ds-border-strong); margin: 0.1rem 0;"></div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: var(--ds-text); font-weight: 800; font-size: 0.86rem;">Grand Total:</span>
                    <b id="pos-stat-total" style="font-family: monospace; font-size: 1.05rem; color: #1d68f0; font-weight: 900;">Rs. ${grandTotal.toLocaleString()}</b>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: var(--ds-text-muted); font-weight: 600;">Advance Paid:</span>
                    <b id="pos-stat-advance" style="font-family: monospace; font-size: 0.86rem; color: #059669;">Rs. ${advancePayment.toLocaleString()}</b>
                  </div>
                  <div id="pos-stat-balance-box" style="display: flex; justify-content: space-between; align-items: center; background: ${balanceDue > 0 ? '#fef2f2' : '#f0fdf4'}; padding: 0.3rem 0.55rem; border-radius: 6px; border: 1px solid ${balanceDue > 0 ? '#fecaca' : '#bbf7d0'}; margin-top: 0.15rem;">
                    <span id="pos-stat-balance-label" style="color: ${balanceDue > 0 ? '#991b1b' : '#166534'}; font-weight: 800; font-size: 0.82rem;">Balance Due:</span>
                    <b id="pos-stat-balance" style="font-family: monospace; font-size: 1.05rem; color: ${balanceDue > 0 ? '#dc2626' : '#16a34a'}; font-weight: 900;">Rs. ${balanceDue.toLocaleString()}</b>
                  </div>
                </div>
              </div>

              <!-- Row 4: Action Buttons (Matches Reference Layout) -->
              <div style="display: flex; flex-direction: column; gap: 0.45rem; margin-top: auto;">
                <div style="display: flex; gap: 0.4rem; align-items: stretch;">
                  <button id="complete-and-print-btn" class="erp-btn erp-btn-primary" style="flex: 1; border-radius: 8px; padding: 0.6rem 0.8rem; font-size: 0.85rem; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 0.4rem; cursor: pointer;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                    Complete &amp; Print Receipt
                  </button>
                  <button id="pos-quick-whatsapp-bottom-btn" type="button" class="erp-btn" style="background: #25D366; color: #ffffff; border: none; border-radius: 8px; padding: 0.6rem 0.85rem; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer;" title="Send Live Receipt to Parent via WhatsApp">
                    ${getWhatsAppIconSvg(17, '#ffffff')}
                  </button>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem;">
                  <button id="pos-preview-invoice-bottom-btn" type="button" class="erp-btn erp-btn-outline" style="border: 1px solid var(--ds-border-strong); color: var(--ds-text); background: var(--ds-surface-2); font-weight: 700; font-size: 0.78rem; padding: 0.45rem 0.6rem; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 0.35rem; cursor: pointer;" title="Preview live A4 receipt">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    Preview Receipt
                  </button>
                  <button id="pos-quick-sms-bottom-btn" type="button" class="erp-btn erp-btn-outline" style="border: 1px solid var(--ds-border-strong); color: var(--ds-text); background: var(--ds-surface-2); font-weight: 700; font-size: 0.78rem; padding: 0.45rem 0.6rem; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 4px; cursor: pointer;" title="Send SMS Receipt to Student/Parent">
                    ${Icon('message-square', { size: 14 })}<span>SMS Receipt</span>
                  </button>
                </div>
              </div>
            </div>

          </div>

          <!-- RIGHT COLUMN: LIVE OUTPUT BILL PREVIEW (Collapsible Side Panel with Centered Scale) -->
          ${isSidePreviewOpen ? `
            <div style="position: sticky; top: 1rem;">
              <div class="erp-card" style="padding: 0.85rem 0.95rem; border: 1px solid #cbd5e1; box-shadow: 0 8px 20px rgba(0,0,0,0.06); background: #ffffff; overflow: hidden;">
                
                <!-- Preview Top Toolbar -->
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; padding-bottom: 0.45rem; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; gap: 0.4rem;">
                  <div style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; font-weight: 800; color: #0b1428;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
                    <span>Output Preview</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.3rem;">
                    <button id="toggle-preview-zoom-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="color: #1d4ed8; border-color: #93c5fd; background: #eff6ff; font-weight: 700; font-size: 0.72rem; padding: 2px 8px; display: inline-flex; align-items: center; gap: 3px;" title="Preview full size invoice modal">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                      Preview Modal
                    </button>
                    <button id="open-customizer-pos-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="color: #1d68f0; border-color: #93c5fd; background: #eff6ff; font-weight: 700; font-size: 0.72rem; padding: 2px 7px;">
                      Customize
                    </button>
                    <button id="pos-quick-whatsapp-preview-btn" class="erp-btn erp-btn-sm" style="background: #25D366; color: #ffffff; border: none; padding: 2px 7px; font-weight: 700; font-size: 0.74rem; display: inline-flex; align-items: center; justify-content: center;" title="Send Live Bill via WhatsApp">
                      ${getWhatsAppIconSvg(13, '#ffffff')}
                    </button>
                    <button id="direct-print-bill-preview-btn" class="erp-btn erp-btn-primary erp-btn-sm" style="font-size: 0.74rem; padding: 2px 9px; font-weight: 700;">
                      Print
                    </button>
                    <button id="close-side-preview-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="color: #ef4444; border-color: #fca5a5; background: #fef2f2; padding: 4px 6px; display: inline-flex; align-items: center;" title="Hide Side Preview" aria-label="Hide Side Preview">
                      ${Icon('x', { size: 14 })}
                    </button>
                  </div>
                </div>

                <!-- Scaled Live Sheet Container centered with no wasted margin -->
                <div style="width: 100%; overflow-x: auto; display: flex; justify-content: center; background: #f8fafc; padding: 6px; border-radius: 8px; border: 1px solid #e2e8f0;">
                  <div id="pos-preview-scale-box" style="transform: scale(0.65); transform-origin: top center; width: 154%; margin-bottom: -35%; transition: transform 0.2s ease;">
                    <div id="pos-live-bill-preview-wrapper">
                      ${renderBillPreviewHtml()}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          ` : ''}

        </div>
      </div>
    `;

    function updateCalculationsAndPreview() {
      const sub = draft.saleItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      const disc = draft.saleItems.reduce((sum, item) => sum + (item.discountPrice * item.quantity), 0);
      const grand = Math.max(0, sub - disc + Number(draft.serviceCharges || 0));
      const balance = Math.max(0, grand - Number(draft.advancePayment || 0));

      // Update summary strip without rebuilding DOM
      const subEl = container.querySelector('#pos-stat-subtotal');
      if (subEl) subEl.textContent = `Rs. ${sub.toLocaleString()}`;
      const discEl = container.querySelector('#pos-stat-disc');
      if (discEl) discEl.textContent = `-${disc.toLocaleString()}`;
      const srvEl = container.querySelector('#pos-stat-service');
      if (srvEl) srvEl.textContent = `+Rs. ${Number(draft.serviceCharges || 0).toLocaleString()}`;
      const totEl = container.querySelector('#pos-stat-total');
      if (totEl) totEl.textContent = `Rs. ${grand.toLocaleString()}`;
      const advEl = container.querySelector('#pos-stat-advance');
      if (advEl) advEl.textContent = `Rs. ${Number(draft.advancePayment || 0).toLocaleString()}`;
      const balEl = container.querySelector('#pos-stat-balance');
      const balBox = container.querySelector('#pos-stat-balance-box');
      const balLbl = container.querySelector('#pos-stat-balance-label');
      if (balEl) {
        balEl.textContent = `Rs. ${balance.toLocaleString()}`;
        balEl.style.color = balance > 0 ? '#dc2626' : '#16a34a';
        if (balBox) {
          balBox.style.background = balance > 0 ? '#fef2f2' : '#f0fdf4';
          balBox.style.borderColor = balance > 0 ? '#fecaca' : '#bbf7d0';
        }
        if (balLbl) {
          balLbl.style.color = balance > 0 ? '#991b1b' : '#166534';
        }
      }

      // Update row amounts
      draft.saleItems.forEach((it, i) => {
        const rowEl = container.querySelector(`#pos-row-amount-${i}`);
        if (rowEl) {
          const lineTot = Math.max(0, (it.unitPrice - it.discountPrice) * it.quantity);
          rowEl.textContent = lineTot.toLocaleString('en-US');
        }
      });

      // Update right-hand live invoice preview sheet
      const previewWrapper = container.querySelector('#pos-live-bill-preview-wrapper');
      if (previewWrapper) {
        previewWrapper.innerHTML = renderBillPreviewHtml(sub, disc, grand, balance);
      }
    }

    // Direct input bindings (NEVER re-render the left form on input!)
    const bindInput = (id, setter) => {
      const el = container.querySelector(id);
      if (el) {
        el.oninput = (e) => {
          setter(e.target.value);
          updateCalculationsAndPreview();
        };
      }
    };

    bindInput('#cx-name', v => { draft.cxName = v; });
    bindInput('#cx-phone', v => { draft.cxPhone = v; });
    bindInput('#cx-address', v => { draft.cxAddress = v; });
    bindInput('#cx-item', v => { draft.cxItem = v; });
    bindInput('#cx-model', v => { draft.cxModel = v; });
    bindInput('#cx-serial', v => { draft.cxSerialNo = v; });
    bindInput('#cx-invoice-no', v => { draft.invoiceNo = v; });
    bindInput('#cx-invoice-date', v => { draft.invoiceDate = v; });
    bindInput('#pos-service-charges', v => { draft.serviceCharges = parseFloat(v) || 0; });
    bindInput('#pos-advance-paid', v => { draft.advancePayment = parseFloat(v) || 0; });

    // Category Selector
    const catSelect = container.querySelector('#cx-invoice-category');
    if (catSelect) {
      catSelect.onchange = (e) => {
        draft.selectedCategory = e.target.value;
        updateCalculationsAndPreview();
      };
    }

    // Customer Autocomplete Typeahead
    const cxNameInp = container.querySelector('#cx-name');
    const autoList = container.querySelector('#cx-autocomplete-list');
    if (cxNameInp && autoList) {
      const showSuggestions = (val) => {
        const q = (val || '').toLowerCase().trim();
        const matches = (store.customers || []).filter(c => 
          c.name.toLowerCase().includes(q) || 
          (c.nickname && c.nickname.toLowerCase().includes(q)) || 
          (c.phone && c.phone.includes(q))
        );
        if (matches.length === 0 || !q) {
          autoList.style.display = 'none';
          return;
        }
        autoList.innerHTML = matches.slice(0, 6).map(c => `
          <div class="cx-suggest-item" data-id="${c.id}" style="padding: 0.45rem 0.65rem; border-bottom: 1px solid #f1f5f9; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: background 0.15s ease;">
            <div>
              <div style="font-weight: 700; font-size: 0.78rem; color: #0f172a; display: flex; align-items: center; gap: 0.35rem;">
                <span>${c.name}</span>
                ${c.nickname ? `<span class="ds-badge success">${c.nickname}</span>` : ''}
              </div>
              <div style="font-size: 0.68rem; color: #64748b;">${c.phone || 'No phone'} • ${c.address || 'No address'}</div>
            </div>
            <div style="font-size: 0.68rem; font-weight: 700; color: #059669; font-family: monospace;">
              Rs. ${(c.totalSpent || 0).toLocaleString()}
            </div>
          </div>
        `).join('');
        autoList.style.display = 'block';

        autoList.querySelectorAll('.cx-suggest-item').forEach(itemEl => {
          itemEl.onmouseenter = () => { itemEl.style.background = '#eff6ff'; };
          itemEl.onmouseleave = () => { itemEl.style.background = '#ffffff'; };
          itemEl.onclick = () => {
            const cId = itemEl.getAttribute('data-id');
            const found = store.customers.find(c => c.id === cId);
            if (found) {
              draft.cxName = found.name;
              draft.cxPhone = found.phone || '';
              draft.cxAddress = found.address || '';
              draft.activeCustomerRecord = found;
              render();
            }
            autoList.style.display = 'none';
          };
        });
      };

      cxNameInp.onfocus = () => {
        if (cxNameInp.value) showSuggestions(cxNameInp.value);
      };
      cxNameInp.oninput = (e) => {
        draft.cxName = e.target.value;
        const matched = (store.customers || []).find(c => c.name.toLowerCase() === draft.cxName.toLowerCase());
        draft.activeCustomerRecord = matched || null;
        showSuggestions(draft.cxName);
        updateCalculationsAndPreview();
      };

      const handleOutsideClick = (e) => {
        if (!container.isConnected) {
          document.removeEventListener('click', handleOutsideClick);
          return;
        }
        if (!cxNameInp.contains(e.target) && !autoList.contains(e.target)) {
          autoList.style.display = 'none';
        }
      };
      document.addEventListener('click', handleOutsideClick);
    }

    // Bulk discount action tool bindings for Shop POS
    const bulkInput = container.querySelector('#pos-bulk-discount-val-input');
    const applyFlatAllBtn = container.querySelector('#pos-btn-apply-flat-discount-all');
    const applyPctAllBtn = container.querySelector('#pos-btn-apply-percent-discount-all');
    const clearLineDiscBtn = container.querySelector('#pos-btn-clear-all-line-discounts');

    if (applyFlatAllBtn && bulkInput) {
      applyFlatAllBtn.onclick = () => {
        const flatVal = parseFloat(bulkInput.value) || 0;
        if (flatVal < 0) return;
        if (draft.saleItems.length === 0) {
          showToast('Please add products to the bill first', 'warning');
          return;
        }
        draft.saleItems.forEach((it, idx) => {
          it.discountPrice = flatVal;
          const rowInp = container.querySelector(`.item-disc-input[data-index="${idx}"]`);
          if (rowInp) rowInp.value = flatVal;
        });
        updateCalculationsAndPreview();
        showToast(`Applied Rs. ${flatVal} discount to all billing items`, 'info');
      };
    }

    if (applyPctAllBtn && bulkInput) {
      applyPctAllBtn.onclick = () => {
        const pctVal = parseFloat(bulkInput.value) || 0;
        if (pctVal < 0) return;
        if (draft.saleItems.length === 0) {
          showToast('Please add products to the bill first', 'warning');
          return;
        }
        draft.saleItems.forEach((it, idx) => {
          const unit = parseFloat(it.unitPrice) || 0;
          const calcDisc = Math.round((unit * pctVal) / 100);
          it.discountPrice = calcDisc;
          const rowInp = container.querySelector(`.item-disc-input[data-index="${idx}"]`);
          if (rowInp) rowInp.value = calcDisc;
        });
        updateCalculationsAndPreview();
        showToast(`Applied ${pctVal}% discount to all billing items`, 'info');
      };
    }

    if (clearLineDiscBtn) {
      clearLineDiscBtn.onclick = () => {
        draft.saleItems.forEach((it, idx) => {
          it.discountPrice = 0;
          const rowInp = container.querySelector(`.item-disc-input[data-index="${idx}"]`);
          if (rowInp) rowInp.value = 0;
        });
        if (bulkInput) bulkInput.value = '';
        updateCalculationsAndPreview();
        showToast('Cleared all line discounts', 'info');
      };
    }

    const paySelect = container.querySelector('#set-pos-payment-method');
    if (paySelect) {
      paySelect.onchange = (e) => {
        draft.paymentMethod = e.target.value;
      };
    }

    // Line items item-code inputs
    container.querySelectorAll('.item-code-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (draft.saleItems[idx]) {
          draft.saleItems[idx].itemCode = e.target.value;
          updateCalculationsAndPreview();
        }
      };
    });

    // Line items table inputs (smooth continuous typing with ZERO cursor loss)
    container.querySelectorAll('.item-desc-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (draft.saleItems[idx]) {
          draft.saleItems[idx].name = e.target.value;
          updateCalculationsAndPreview();
        }
      };
    });

    container.querySelectorAll('.item-warranty-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (draft.saleItems[idx]) {
          draft.saleItems[idx].warranty = e.target.value;
          updateCalculationsAndPreview();
        }
      };
    });

    container.querySelectorAll('.item-price-input, .item-unit-price-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (draft.saleItems[idx]) {
          draft.saleItems[idx].unitPrice = Math.max(0, parseFloat(e.target.value) || 0);
          updateCalculationsAndPreview();
        }
      };
    });

    container.querySelectorAll('.item-disc-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (draft.saleItems[idx]) {
          draft.saleItems[idx].discountPrice = Math.max(0, parseFloat(e.target.value) || 0);
          updateCalculationsAndPreview();
        }
      };
    });

    container.querySelectorAll('.item-qty-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (draft.saleItems[idx]) {
          draft.saleItems[idx].quantity = Math.max(1, parseFloat(e.target.value) || 1);
          updateCalculationsAndPreview();
        }
      };
    });

    // Remove line item
    container.querySelectorAll('.btn-remove-item, .remove-sale-item-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        if (idx >= 0 && idx < draft.saleItems.length) {
          draft.saleItems.splice(idx, 1);
          render();
        }
      };
    });

    // Catalog Filter by Category & Keywords for POS Workstation
    const posCatFilterEl = container.querySelector('#pos-catalog-filter-cat');
    const posSearchKwEl = container.querySelector('#pos-catalog-search-kw');
    const posSearchClearBtn = container.querySelector('#pos-search-clear-btn');
    const posCountBadge = container.querySelector('#pos-search-count-badge');
    const posPicker = container.querySelector('#quick-catalog-picker');

    function filterPosProducts() {
      const catVal = posCatFilterEl ? posCatFilterEl.value : 'ALL';
      const query = (posSearchKwEl ? posSearchKwEl.value : '').trim().toLowerCase();
      const terms = query ? query.split(/\s+/).filter(Boolean) : [];

      return (store.products || []).filter(p => {
        // Category check
        if (catVal !== 'ALL') {
          const pCat = (p.category || '').toLowerCase().trim();
          const targetCat = catVal.toLowerCase().trim();
          const matchedCategoryObj = (store.categories || []).find(c => c.name.toLowerCase().trim() === targetCat);
          const matchesCat = pCat === targetCat || (matchedCategoryObj && p.categoryId === matchedCategoryObj.id);
          if (!matchesCat) return false;
        }

        // Keywords check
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
    }

    const posQuickResultsBox = container.querySelector('#pos-quick-results-box');

    function renderPosQuickResults(filtered) {
      if (!posQuickResultsBox) return;
      const query = (posSearchKwEl ? posSearchKwEl.value : '').trim();
      if (!query) {
        posQuickResultsBox.style.display = 'none';
        posQuickResultsBox.innerHTML = '';
        return;
      }

      posQuickResultsBox.style.display = 'block';
      if (filtered.length === 0) {
        posQuickResultsBox.innerHTML = `
          <div style="padding: 10px; text-align: center; color: #64748b; font-size: 0.78rem;">
            No products found matching "<b>${query}</b>"
          </div>
        `;
        return;
      }

      const itemsToShow = filtered.slice(0, 10);
      posQuickResultsBox.innerHTML = `
        <div style="padding: 4px 6px; font-size: 0.7rem; font-weight: 800; color: #475569; border-bottom: 1px solid #e2e8f0; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center;">
          <span>MATCHING INVENTORY (${filtered.length})</span>
          <span style="font-size: 0.65rem; color: #1d68f0; font-weight: 700;">Click item to instant-add to bill</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 3px;">
          ${itemsToShow.map(p => {
            const outOfStock = p.stock <= 0;
            return `
              <div class="quick-pos-prod-item" data-id="${p.id}" style="padding: 6px 10px; border-radius: 6px; cursor: ${outOfStock ? 'not-allowed' : 'pointer'}; opacity: ${outOfStock ? '0.6' : '1'}; display: flex; justify-content: space-between; align-items: center; transition: all 0.15s ease; border: 1px solid transparent;">
                <div style="display: flex; flex-direction: column; gap: 2px; max-width: 72%;">
                  <span style="font-weight: 700; font-size: 0.8rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.name}</span>
                  <div style="display: flex; align-items: center; gap: 6px; font-size: 0.68rem; color: #64748b;">
                    <span style="background: #eff6ff; color: #1d68f0; padding: 1px 6px; border-radius: 4px; font-weight: 700;">${p.category || 'General'}</span>
                    <span style="font-family: monospace;">SKU: ${p.sku || p.code || 'N/A'}</span>
                    <span>• ${p.warranty || '1 Year Warranty'}</span>
                  </div>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
                  <span style="font-weight: 800; font-family: monospace; font-size: 0.82rem; color: #059669;">Rs. ${Number(p.sellingPrice || 0).toLocaleString()}</span>
                  <span style="font-size: 0.68rem; color: ${outOfStock ? '#dc2626' : '#64748b'}; font-weight: ${outOfStock ? '700' : '500'};">Stock: <b>${p.stock ?? 0}</b></span>
                </div>
              </div>
            `;
          }).join('')}
          ${filtered.length > 10 ? `
            <div style="padding: 4px; text-align: center; font-size: 0.7rem; color: #64748b; font-weight: 600;">
              + ${filtered.length - 10} more matches in the dropdown below
            </div>
          ` : ''}
        </div>
      `;

      // Click to stage item into the product picker line (does NOT add to bill yet)
      posQuickResultsBox.querySelectorAll('.quick-pos-prod-item').forEach(el => {
        el.onmouseenter = () => { el.style.background = '#eff6ff'; el.style.borderColor = '#bfdbfe'; };
        el.onmouseleave = () => { el.style.background = 'transparent'; el.style.borderColor = 'transparent'; };
        el.onclick = () => {
          const pid = el.getAttribute('data-id');
          const prod = (store.products || []).find(p => p.id === pid);
          if (prod) {
            // Close search popover
            posQuickResultsBox.style.display = 'none';

            // Show selected name in search input & show clear button
            if (posSearchKwEl) {
              posSearchKwEl.value = prod.name;
              posSearchQueryVal = prod.name;
              if (posSearchClearBtn) posSearchClearBtn.style.display = 'flex';
            }

            // Set value into product picker line
            if (posPicker) {
              let opt = posPicker.querySelector(`option[value="${prod.id}"]`);
              if (!opt) {
                // If currently filtered out by category, reset filter so product is visible
                if (posCatFilterEl && posCatFilterEl.value !== 'ALL') {
                  posCatFilterEl.value = 'ALL';
                  posCatFilterVal = 'ALL';
                  updatePosPickerDropdown();
                }
              }
              posPicker.value = prod.id;
              posPicker.style.borderColor = '#2563eb';
              posPicker.style.background = '#dbeafe';
              posPicker.style.color = '#1d4ed8';
            }

            // Focus and highlight the "+ Add Product" button
            const addBtn = container.querySelector('#add-catalog-item-btn');
            if (addBtn) {
              addBtn.focus();
              addBtn.style.transform = 'scale(1.05)';
              setTimeout(() => { if (addBtn) addBtn.style.transform = 'none'; }, 250);
            }

            showToast(`Selected "${prod.name}". Click "+ Add Product" to add to bill`, 'info');
          }
        };
      });
    }

    function updatePosPickerDropdown() {
      if (!posPicker) return;
      const filtered = filterPosProducts();
      renderPosQuickResults(filtered);

      if (posCountBadge) {
        posCountBadge.textContent = `${filtered.length} items`;
      }

      if (posSearchClearBtn && posSearchKwEl) {
        posSearchClearBtn.style.display = posSearchKwEl.value ? 'flex' : 'none';
      }

      if (filtered.length === 0) {
        posPicker.innerHTML = `<option value="">-- No products match this filter --</option>`;
        posPicker.disabled = true;
        return;
      }

      posPicker.disabled = false;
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
              <option value="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
                ${p.name} (${p.stock ?? 0} in stock) - Rs. ${Number(p.sellingPrice || 0).toLocaleString()}
              </option>
            `).join('')}
          </optgroup>
        `;
      });

      const unassigned = filtered.filter(p => !renderedIds.has(p.id));
      if (unassigned.length > 0) {
        groups.push(`
          <optgroup label="── All Inventory Items (${unassigned.length}) ──">
            ${unassigned.map(p => `
              <option value="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
                ${p.name} (${p.stock ?? 0} in stock) - Rs. ${Number(p.sellingPrice || 0).toLocaleString()}
              </option>
            `).join('')}
          </optgroup>
        `);
      }

      posPicker.innerHTML = `<option value="">Select Product from Inventory...</option>` + groups.join('');
    }

    if (posCatFilterEl) {
      posCatFilterEl.onchange = () => {
        posCatFilterVal = posCatFilterEl.value;
        updatePosPickerDropdown();
      };
    }

    if (posSearchKwEl) {
      posSearchKwEl.oninput = () => {
        posSearchQueryVal = posSearchKwEl.value;
        updatePosPickerDropdown();
      };
    }

    if (posSearchClearBtn && posSearchKwEl) {
      posSearchClearBtn.onclick = () => {
        posSearchKwEl.value = '';
        posSearchQueryVal = '';
        posSearchClearBtn.style.display = 'none';
        posSearchKwEl.focus();
        updatePosPickerDropdown();
      };
    }

    // Initial sync if pre-filtered
    if (posCatFilterVal !== 'ALL' || posSearchQueryVal) {
      updatePosPickerDropdown();
    }

    // Quick catalog picker & Add Product button
    const handleAddCatalogProduct = (prodId) => {
      if (!prodId) return;
      const prod = store.products.find(p => p.id === prodId);
      if (prod) {
        draft.saleItems.push({
          id: 'it-' + Date.now(),
          productId: prod.id,
          itemCode: prod.sku || store.generateItemCode(draft.selectedCategory || 'cat-cctv'),
          name: prod.name,
          warranty: prod.warranty || '1 Year Warranty',
          unitPrice: Number(prod.sellingPrice || 0),
          discountPrice: 0,
          quantity: 1
        });
        showToast(`Added "${prod.name}" to bill`, 'success');
        render();
      }
    };

    const picker = container.querySelector('#quick-catalog-picker');
    const addCatBtn = container.querySelector('#add-catalog-item-btn');

    if (picker) {
      picker.onchange = (e) => {
        // DO NOT automatically add. Keep product selected in picker for admin review and focus the Add button.
        if (e.target.value) {
          picker.style.borderColor = '#2563eb';
          picker.style.background = '#dbeafe';
          picker.style.color = '#1d4ed8';
          if (addCatBtn) {
            addCatBtn.focus();
            addCatBtn.style.transform = 'scale(1.04)';
            setTimeout(() => { if (addCatBtn) addCatBtn.style.transform = 'none'; }, 200);
          }
        } else {
          picker.style.borderColor = '#93c5fd';
          picker.style.background = '#eff6ff';
          picker.style.color = '#1d68f0';
        }
      };
    }

    if (addCatBtn && picker) {
      addCatBtn.onclick = () => {
        if (!picker.value) {
          showToast('Please select a product from the dropdown first', 'warning');
          picker.focus();
          return;
        }
        handleAddCatalogProduct(picker.value);
        picker.value = '';
        picker.style.borderColor = '#93c5fd';
        picker.style.background = '#eff6ff';
        picker.style.color = '#1d68f0';
        if (posSearchKwEl) {
          posSearchKwEl.value = '';
          posSearchQueryVal = '';
          if (posSearchClearBtn) posSearchClearBtn.style.display = 'none';
        }
      };
    }

    // Add blank custom item
    const addBlankItemHandler = () => {
      draft.saleItems.push({
        id: 'it-' + Date.now(),
        productId: null,
        itemCode: store.generateItemCode(draft.selectedCategory || 'cat-cctv'),
        name: 'New Custom Item',
        warranty: '1 Year Warranty',
        unitPrice: 0,
        discountPrice: 0,
        quantity: 1
      });
      showToast('Custom item row added to bill', 'info');
      render();
    };

    const addBlankBtn = container.querySelector('#add-blank-item-btn');
    if (addBlankBtn) addBlankBtn.onclick = addBlankItemHandler;

    const addStuFeeBtn = container.querySelector('#quick-add-student-fee-btn');
    if (addStuFeeBtn) {
      addStuFeeBtn.onclick = () => {
        const stu = draft.activeCustomerRecord;
        if (!stu) return;
        const monthLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const feeAmt = Number(stu.monthlyFee) || 4500;
        draft.saleItems.push({
          productId: 'fee-' + Date.now(),
          itemCode: stu.studentNo || 'NCU-FEE',
          name: `${stu.name} — Monthly Chess Coaching Fee (${monthLabel})`,
          warranty: stu.branchName || 'Nintavur Chess Union',
          unitPrice: feeAmt,
          discountPrice: 0,
          quantity: 1
        });
        if (!draft.cxItem) draft.cxItem = `${monthLabel} Monthly Fee`;
        showToast(`Added ${stu.name}'s monthly fee (Rs. ${feeAmt.toLocaleString()})`, 'success');
        render();
      };
    }

    const emptyAddBtn = container.querySelector('#empty-add-blank-btn');
    if (emptyAddBtn) emptyAddBtn.onclick = addBlankItemHandler;

    const closeSideBtn = container.querySelector('#close-side-preview-btn');
    if (closeSideBtn) {
      closeSideBtn.onclick = () => {
        draft.isSidePreviewOpen = false;
        render();
      };
    }

    // Build live order payload from active form inputs and draft items
    function buildActivePosOrder() {
      const domInvInput = container.querySelector('#cx-invoice-no');
      const chosenInvoiceNo = (domInvInput && domInvInput.value.trim()) 
        ? domInvInput.value.trim() 
        : (draft.invoiceNo ? draft.invoiceNo.trim() : (store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : ('IN-TS-' + new Date().getFullYear() + '-00001')));

      const domDateInput = container.querySelector('#cx-invoice-date');
      const chosenDate = (domDateInput && domDateInput.value) ? domDateInput.value : (draft.invoiceDate || new Date().toISOString().slice(0, 10));

      const domName = container.querySelector('#cx-name');
      const domPhone = container.querySelector('#cx-phone');
      const domAddress = container.querySelector('#cx-address');
      const domItem = container.querySelector('#cx-item');
      const domModel = container.querySelector('#cx-model');
      const domSerialNo = container.querySelector('#cx-serial-no');

      const liveCxName = (domName && domName.value.trim()) || draft.cxName || 'Valued Customer';
      const liveCxPhone = (domPhone && domPhone.value.trim()) || draft.cxPhone || '';
      const liveCxAddress = (domAddress && domAddress.value.trim()) || draft.cxAddress || '';
      const liveCxItem = (domItem && domItem.value.trim()) || draft.cxItem || 'CCTV Security System';
      const liveCxModel = (domModel && domModel.value.trim()) || draft.cxModel || '';
      const liveCxSerial = (domSerialNo && domSerialNo.value.trim()) || draft.cxSerialNo || '';

      const sub = draft.saleItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      const disc = draft.saleItems.reduce((sum, item) => sum + (item.discountPrice * item.quantity), 0);
      const grand = Math.max(0, sub - disc + Number(draft.serviceCharges || 0));
      const balance = Math.max(0, grand - Number(draft.advancePayment || 0));

      return {
        invoiceNumber: chosenInvoiceNo,
        date: chosenDate,
        category: draft.selectedCategory || selectedCategory,
        customer: {
          name: liveCxName,
          phone: liveCxPhone,
          address: liveCxAddress,
          item: liveCxItem,
          model: liveCxModel,
          serialNo: liveCxSerial
        },
        items: draft.saleItems.map((it, idx) => ({
          no: idx + 1,
          productId: it.productId,
          itemCode: it.itemCode || `ITEM-${idx + 1}`,
          name: it.name,
          warranty: it.warranty || '1 Year Warranty',
          unitPrice: Number(it.unitPrice || 0),
          discountPrice: Number(it.discountPrice || 0),
          quantity: Number(it.quantity || 1),
          amount: Math.max(0, (Number(it.unitPrice || 0) - Number(it.discountPrice || 0)) * Number(it.quantity || 1))
        })),
        subtotal: sub,
        totalDiscount: disc,
        serviceCharges: Number(draft.serviceCharges || 0),
        grandTotal: grand,
        advancePayment: Number(draft.advancePayment || 0),
        balancePayment: balance,
        paymentMethod: draft.paymentMethod || 'Bank Transfer',
        paymentStatus: balance === 0 ? 'Paid' : 'Balance Due'
      };
    }

    // Preview invoice modal handler
    const handlePreviewInvoice = () => {
      if (draft.saleItems.length === 0) {
        showToast('Please add at least one product before previewing the invoice', 'warning');
        return;
      }
      const activeOrderPayload = buildActivePosOrder();
      openInvoiceModal(activeOrderPayload, store);
    };

    const prevTopBtn = container.querySelector('#pos-preview-invoice-top-btn');
    const prevBottomBtn = container.querySelector('#pos-preview-invoice-bottom-btn');
    const toggleZoomBtn = container.querySelector('#toggle-preview-zoom-btn');
    if (prevTopBtn) prevTopBtn.onclick = handlePreviewInvoice;
    if (prevBottomBtn) prevBottomBtn.onclick = handlePreviewInvoice;
    if (toggleZoomBtn) toggleZoomBtn.onclick = handlePreviewInvoice;

    // Clear sale
    const clearBtn = container.querySelector('#quick-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        store.resetPosDraft();
        showToast('POS sale cleared. Ready for new transaction.', 'info');
        render();
      };
    }

    // Payment Method selector buttons
    container.querySelectorAll('.pos-pay-btn').forEach(btn => {
      btn.onclick = () => {
        draft.paymentMethod = btn.dataset.method;
        render();
      };
    });

    // Quotation Workflow: Save as Quotation
    const handleSaveQuotation = () => {
      if (draft.saleItems.length === 0) {
        showToast('Please add at least one item to create a quotation', 'warning');
        return;
      }
      const qtn = store.createQuotation({
        customer: {
          name: draft.cxName || 'Prospective Customer',
          phone: draft.cxPhone || '',
          address: draft.cxAddress || '',
          item: draft.cxItem || '',
          model: draft.cxModel || '',
          serialNo: draft.cxSerialNo || ''
        },
        items: draft.saleItems.map(i => ({
          productId: i.productId,
          itemCode: i.itemCode || store.generateItemCode(draft.selectedCategory || 'cat-cctv'),
          name: i.name,
          warranty: i.warranty || '1 Year Warranty',
          unitPrice: i.unitPrice,
          discountPrice: i.discountPrice,
          quantity: i.quantity
        })),
        serviceCharges: draft.serviceCharges || 0,
        advancePayment: draft.advancePayment || 0,
        category: draft.selectedCategory,
        notes: `Generated from POS terminal on ${new Date().toLocaleDateString()}`
      });

      showToast(`Quotation ${qtn.quotationNumber} created! Opening preview...`, 'success');
      
      // Open the quotation preview modal with editable quotation number
      openQuotationModal(qtn, store, {
        onUpdate: (updatedQuote) => {
          showToast(`Quotation ${updatedQuote.quotationNumber} updated and saved everywhere!`, 'success');
        }
      });
    };

    const quoteBtn = container.querySelector('#pos-save-quote-btn');
    const quoteTopBtn = container.querySelector('#quick-quotation-top-btn');
    if (quoteBtn) quoteBtn.onclick = handleSaveQuotation;
    if (quoteTopBtn) quoteTopBtn.onclick = handleSaveQuotation;

    // Complete Sale & Print Bill
    const handleCompleteSale = () => {
      if (draft.saleItems.length === 0) {
        showToast('Please add at least one item to the sale', 'warning');
        return;
      }

      // Capture the exact invoice number (from active input DOM or draft)
      const domInvInput = container.querySelector('#cx-invoice-no');
      const chosenInvoiceNo = (domInvInput && domInvInput.value.trim()) 
        ? domInvInput.value.trim() 
        : (draft.invoiceNo ? draft.invoiceNo.trim() : (store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : ''));

      // Capture chosen invoice date
      const domDateInput = container.querySelector('#cx-invoice-date');
      const canEditDateNow = store.canEditDate ? store.canEditDate() : false;
      const todayStr = new Date().toISOString().slice(0, 10);
      const chosenDate = (canEditDateNow && domDateInput && domDateInput.value && domDateInput.value !== todayStr) 
        ? domDateInput.value 
        : (canEditDateNow && draft.invoiceDate && draft.invoiceDate !== todayStr ? draft.invoiceDate : new Date().toISOString());

      // Record order in store (depletes inventory & freezes historical price!)
      const orderPayload = {
        invoiceNumber: chosenInvoiceNo,
        date: chosenDate,
        category: draft.selectedCategory,
        customer: {
          name: draft.cxName || 'Walk-in Customer',
          phone: draft.cxPhone,
          address: draft.cxAddress,
          item: draft.cxItem,
          model: draft.cxModel,
          serialNo: draft.cxSerialNo
        },
        cartItems: draft.saleItems.map(i => ({
          productId: i.productId,
          itemCode: i.itemCode || store.generateItemCode(draft.selectedCategory || 'cat-cctv'),
          name: i.name,
          warranty: i.warranty || '1 Year Warranty',
          unitPrice: i.unitPrice,
          discountPrice: i.discountPrice,
          quantity: i.quantity
        })),
        serviceCharges: draft.serviceCharges || 0,
        advancePayment: draft.advancePayment || 0,
        paymentMethod: draft.paymentMethod || 'Bank Transfer',
        cashier: 'Admin (Cashier)'
      };

      const createdOrder = store.createOrder(orderPayload);
      showToast(`Sale recorded successfully! Invoice ${createdOrder.invoiceNumber} created.`, 'success');

      // Clear draft for next customer sale
      store.resetPosDraft();
      render();

      // Open high-res exact print modal
      openInvoiceModal(createdOrder, store);
    };

    const completeBtn = container.querySelector('#complete-and-print-btn');
    const completeTopBtn = container.querySelector('#complete-sale-top-btn');
    const directPrintBtn = container.querySelector('#direct-print-bill-preview-btn');
    const openCustomizerPosBtn = container.querySelector('#open-customizer-pos-btn');

    // POS WhatsApp Dispatch Handler
    const handleShareWhatsApp = () => {
      if (draft.saleItems.length === 0) {
        showToast('Please add products to the bill first', 'warning');
        return;
      }
      const sub = draft.saleItems.reduce((s, i) => s + (i.unitPrice * i.quantity), 0);
      const disc = draft.saleItems.reduce((s, i) => s + (i.discountPrice * i.quantity), 0);
      const grand = Math.max(0, sub - disc + (draft.serviceCharges || 0));
      const bal = Math.max(0, grand - (draft.advancePayment || 0));

      const domInvInput = container.querySelector('#cx-invoice-no');
      const chosenInvoiceNo = (domInvInput && domInvInput.value.trim()) 
        ? domInvInput.value.trim() 
        : (draft.invoiceNo ? draft.invoiceNo.trim() : (store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : ''));

      const liveOrder = {
        invoiceNumber: chosenInvoiceNo,
        date: draft.invoiceDate || new Date().toISOString().slice(0, 10),
        customer: {
          name: draft.cxName || 'Valued Customer',
          phone: draft.cxPhone || '',
          address: draft.cxAddress || ''
        },
        items: draft.saleItems.map(it => ({
          name: it.name,
          unitPrice: Number(it.unitPrice || 0),
          discountPrice: Number(it.discountPrice || 0),
          quantity: Number(it.quantity || 1),
          warranty: it.warranty || '1 Year Warranty'
        })),
        subtotal: sub,
        totalDiscount: disc,
        serviceCharges: Number(draft.serviceCharges || 0),
        grandTotal: grand,
        advancePayment: Number(draft.advancePayment || 0),
        balancePayment: bal,
        paymentMethod: draft.paymentMethod || 'Cash',
        paymentStatus: bal === 0 ? 'Paid' : 'Balance Due'
      };

      dispatchWhatsApp({
        phone: draft.cxPhone,
        text: buildInvoiceWhatsAppMessage(liveOrder, store),
        doc: liveOrder,
        store,
        isQuotation: false
      });
    };

    const waTopBtn = container.querySelector('#pos-quick-whatsapp-top-btn');
    const waBottomBtn = container.querySelector('#pos-quick-whatsapp-bottom-btn');
    const waPreviewBtn = container.querySelector('#pos-quick-whatsapp-preview-btn');
    if (waTopBtn) waTopBtn.onclick = handleShareWhatsApp;
    if (waBottomBtn) waBottomBtn.onclick = handleShareWhatsApp;
    if (waPreviewBtn) waPreviewBtn.onclick = handleShareWhatsApp;

    const smsBottomBtn = container.querySelector('#pos-quick-sms-bottom-btn');
    if (smsBottomBtn) {
      smsBottomBtn.onclick = () => {
        if (!saleItems || saleItems.length === 0) {
          showToast('Add at least one fee or item to send an SMS receipt.', 'warning');
          return;
        }
        const sub = saleItems.reduce((acc, i) => acc + (Number(i.unitPrice || 0) * Number(i.qty || 1)), 0);
        const disc = saleItems.reduce((acc, i) => acc + (Number(i.discount || 0) * Number(i.qty || 1)), 0);
        const grand = Math.max(0, sub - disc + Number(draft.serviceCharges || 0));
        const bal = Math.max(0, grand - Number(draft.advancePayment || 0));
        const liveOrder = {
          invoiceNumber: draft.customInvoiceNumber || `POS-${Date.now().toString().slice(-5)}`,
          date: new Date().toISOString(),
          customer: {
            name: draft.cxName || 'Student / Parent',
            phone: draft.cxPhone || ''
          },
          items: saleItems.map(i => ({ ...i, name: i.name || i.itemName || 'Fee / Item' })),
          grandTotal: grand,
          advancePayment: Number(draft.advancePayment || 0),
          balancePayment: bal,
          paymentMethod: draft.paymentMethod || 'Cash'
        };
        const stu = (store.customers || []).find(c =>
          (draft.cxPhone && (c.phone === draft.cxPhone || c.whatsappNumber === draft.cxPhone))
        ) || liveOrder.customer;
        const msg = buildStudentFeeWhatsAppAndSmsText(stu, liveOrder, store);
        const res = sendSmsToStudent(stu, msg);
        if (res?.ok) showToast('SMS Receipt composer opened!', 'success');
        else showToast(res?.error || 'Enter a customer/parent phone number first.', 'warning');
      };
    }

    if (completeBtn) completeBtn.onclick = handleCompleteSale;
    if (completeTopBtn) completeTopBtn.onclick = handleCompleteSale;
    if (directPrintBtn) directPrintBtn.onclick = handleCompleteSale;
    if (openCustomizerPosBtn) {
      openCustomizerPosBtn.onclick = () => {
        // Build the current live POS order to use as preview inside the customizer
        const sub = draft.saleItems.reduce((s, i) => s + (i.unitPrice * i.quantity), 0);
        const disc = draft.saleItems.reduce((s, i) => s + (i.discountPrice * i.quantity), 0);
        const grand = Math.max(0, sub - disc + (draft.serviceCharges || 0));
        const bal = Math.max(0, grand - (draft.advancePayment || 0));

        const livePosOrder = {
          invoiceNumber: draft.invoiceNo || (store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : ('IN-TS-' + new Date().getFullYear() + '-00001')),
          date: draft.invoiceDate || new Date().toISOString().slice(0, 10),
          category: draft.selectedCategory,
          customer: {
            name: draft.cxName || 'Walk-in Customer',
            phone: draft.cxPhone || '',
            address: draft.cxAddress || '',
            item: draft.cxItem || '',
            model: draft.cxModel || '',
            serialNo: draft.cxSerialNo || ''
          },
          items: draft.saleItems.map((it, idx) => ({
            no: idx + 1,
            itemCode: it.itemCode,
            name: it.name,
            warranty: it.warranty || '1 Year Warranty',
            unitPrice: Number(it.unitPrice || 0),
            discountPrice: Number(it.discountPrice || 0),
            quantity: Number(it.quantity || 1),
            amount: Math.max(0, (Number(it.unitPrice || 0) - Number(it.discountPrice || 0)) * Number(it.quantity || 1))
          })),
          subtotal: sub,
          totalDiscount: disc,
          serviceCharges: Number(draft.serviceCharges || 0),
          grandTotal: grand,
          advancePayment: Number(draft.advancePayment || 0),
          balancePayment: bal
        };

        window.location.hash = '#/invoice_customizer_beta';
      };
    }
  }

  render();
}

