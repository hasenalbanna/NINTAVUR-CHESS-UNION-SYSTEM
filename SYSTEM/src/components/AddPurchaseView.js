// ==========================================================================
// CCTV STOCK SYSTEM - INBOUND PROCUREMENT & PURCHASE MANAGEMENT VIEW
// ==========================================================================

import { formatCurrency, showToast } from '../utils/helpers.js';

export function renderAddPurchase(container, store, onSave) {
  const curr = store.settings.currencySymbol || 'Rs.';

  // Default initial items - clean start for real procurement stock-in
  let purchaseItems = [];

  let purchaseDate = new Date().toISOString().slice(0, 10);
  let paymentMethod = 'Bank Transfer';
  let invoiceNo = store.getNextPurchaseNumber ? store.getNextPurchaseNumber() : `PUR-${String((store.purchases?.length || 0) + 1).padStart(3, '0')}`;
  let notes = '';

  // Check if a supplier was pre-selected from Suppliers page
  let selectedSupplierId = window.selectedPurchaseSupplierId || '';
  window.selectedPurchaseSupplierId = null;

  function getActiveSuppliers() {
    return (store.suppliers || []).filter(s => s && s.status !== 'Inactive');
  }

  function getSelectedSupplier() {
    const list = getActiveSuppliers();
    if (!list.length || !selectedSupplierId) return null;
    return list.find(s => s.id === selectedSupplierId) || null;
  }

  function render() {
    const activeSuppliers = getActiveSuppliers();
    
    // Clear selection if selected supplier is no longer in activeSuppliers
    if (selectedSupplierId && !activeSuppliers.some(s => s.id === selectedSupplierId)) {
      selectedSupplierId = '';
    }

    const currentSupplier = getSelectedSupplier();

    const totalAmount = purchaseItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const totalQty = purchaseItems.reduce((sum, item) => sum + item.quantity, 0);

    const todayDisplay = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    container.innerHTML = `
      <div class="add-purchase-view-wrap NCU-add-purchase-shell" style="display: flex; flex-direction: column; gap: 0.65rem; min-height: calc(100vh - 84px);">

        <!-- Slim Single-Row Header Bar -->
        <div class="erp-card" style="display: flex; justify-content: space-between; align-items: center; padding: 0.45rem 0.85rem; flex-wrap: wrap; gap: 0.5rem; margin: 0;">
          <div style="display: flex; align-items: center; gap: 0.65rem; min-width: 0;">
            <div style="width: 30px; height: 30px; border-radius: 8px; background: var(--ds-accent, #1d68f0); color: var(--ds-btn-primary-text, #ffffff); display: flex; align-items: center; justify-content: center; flex-shrink: 0;" class="page-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                <line x1="12" y1="22.08" x2="12" y2="12"></line>
              </svg>
            </div>
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <h2 style="font-size: 1.05rem; font-weight: 800; color: var(--text, #0f172a); margin: 0;">Add Purchase</h2>
              <span style="font-size: 0.65rem; font-weight: 700; text-transform: uppercase; background: var(--ds-accent-soft, rgba(37, 99, 235, 0.12)); color: var(--ds-text, #2563eb); padding: 2px 7px; border-radius: 6px; border: 1px solid var(--ds-border);">Stock-In GRN</span>
              <span style="font-size: 0.74rem; color: var(--text-muted, #64748b);">&bull; ${todayDisplay}</span>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 0.45rem;">
            <button id="reset-form-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="gap: 0.35rem; height: 32px;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              Reset
            </button>
            <button id="save-purchase-btn" class="erp-btn erp-btn-primary erp-btn-sm" style="height: 32px; padding: 0 1rem; font-weight: 800; gap: 0.35rem;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"></polyline></svg>
              Save Purchase &amp; Restock
            </button>
          </div>
        </div>

        <!-- Single-View 2-Column Cockpit (Left: Compact Details + Items | Right: Summary + Recent) -->
        <div class="NCU-pur-grid" style="display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 0.75rem; align-items: stretch; flex: 1 1 auto; min-height: 0;">
          
          <!-- LEFT COLUMN: Compact Details + Purchase Items -->
          <div style="display: flex; flex-direction: column; gap: 0.65rem; min-width: 0; min-height: 0;">
            
            <!-- Card 1: Compact 1-Row Purchase Details -->
            <div class="erp-card" style="padding: 0.7rem 0.95rem; margin: 0;">
              <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.65rem; align-items: end;">
                <div class="erp-form-group" style="margin: 0;">
                  <label class="erp-label" style="font-size: 0.72rem; margin-bottom: 3px;">Purchase Date <span class="required-star">*</span></label>
                  <input type="date" id="form-purchase-date" class="erp-input" value="${purchaseDate}" style="height: 32px; padding: 0 8px; font-size: 0.78rem;" />
                </div>

                <div class="erp-form-group" style="margin: 0;">
                  <label class="erp-label" style="font-size: 0.72rem; margin-bottom: 3px;">Payment Method <span class="required-star">*</span></label>
                  <select id="form-payment-method" class="erp-select" style="height: 32px; padding: 0 8px; font-size: 0.78rem;">
                    <option value="Bank Transfer" ${paymentMethod === 'Bank Transfer' ? 'selected' : ''}>Bank Transfer (BOC / Commercial)</option>
                    <option value="Cash" ${paymentMethod === 'Cash' ? 'selected' : ''}>Cash on Delivery</option>
                    <option value="Credit Terms" ${paymentMethod === 'Credit Terms' ? 'selected' : ''}>Supplier Credit Account</option>
                    <option value="Cheque" ${paymentMethod === 'Cheque' ? 'selected' : ''}>Cheque Payment</option>
                    <option value="Credit Card" ${paymentMethod === 'Credit Card' ? 'selected' : ''}>Credit Card</option>
                  </select>
                </div>

                <div class="erp-form-group" style="margin: 0;">
                  <label class="erp-label" style="font-size: 0.72rem; margin-bottom: 3px;">GRN Bill No. <span class="required-star">*</span></label>
                  <input type="text" id="form-invoice-no" class="erp-input" value="${invoiceNo}" style="height: 32px; padding: 0 8px; font-size: 0.8rem; font-family: monospace; font-weight: 700;" />
                </div>

                <div class="erp-form-group" style="margin: 0;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
                    <label class="erp-label" style="font-size: 0.72rem; margin: 0;">Supplier <span class="required-star">*</span></label>
                    <button type="button" id="quick-add-supplier-btn" style="background: none; border: none; color: var(--ds-text, #1d68f0); font-size: 0.7rem; font-weight: 700; cursor: pointer; padding: 0; display: inline-flex; align-items: center; gap: 2px;">+ New</button>
                  </div>
                  <select id="form-supplier" class="erp-select" style="height: 32px; padding: 0 8px; font-size: 0.78rem;">
                    ${activeSuppliers.length === 0 ? `
                      <option value="" disabled selected>No suppliers — click + New</option>
                    ` : `
                      <option value="" ${!selectedSupplierId ? 'selected' : ''}>-- Select Supplier --</option>
                      ${activeSuppliers.map(s => `
                        <option value="${s.id}" ${s.id === selectedSupplierId ? 'selected' : ''}>
                          ${s.name} ${s.category ? `(${s.category})` : ''}
                        </option>
                      `).join('')}
                    `}
                  </select>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; margin-top: 0.55rem; align-items: center;">
                <input type="text" id="form-notes" class="erp-input" value="${notes.replace(/"/g, '&quot;')}" placeholder="Notes (Optional): supplier consignment details, serial numbers..." style="height: 30px; padding: 0 10px; font-size: 0.75rem;" />
                <div id="supplier-info-box" style="height: 30px; padding: 0 10px; background: var(--bg-secondary, rgba(255,255,255,0.06)); border: 1px dashed var(--border-color, rgba(255,255,255,0.16)); border-radius: 7px; font-size: 0.72rem; color: var(--text-muted, #94a3b8); display: flex; align-items: center; justify-content: space-between; overflow: hidden;">
                  ${currentSupplier ? `
                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><b>${currentSupplier.contactPerson || 'Vendor'}</b> • ${currentSupplier.phone || 'No phone'}</span>
                    <span style="background: var(--ds-accent-soft); color: var(--ds-text); padding: 1px 6px; border-radius: 4px; font-weight: 600; flex-shrink: 0;">${currentSupplier.creditTerms || 'Cash'}</span>
                  ` : `
                    <span style="font-style: italic; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Select or register a supplier to link this purchase.</span>
                  `}
                </div>
              </div>
            </div>

            <!-- Card 2: Purchase Items (Fills remaining height, scrolls internally if long) -->
            <div class="erp-card" style="padding: 0.75rem 0.95rem; margin: 0; display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0;">
              <div class="erp-card-header" style="margin-bottom: 0.55rem;">
                <div class="card-title-group">
                  <div style="width: 24px; height: 24px; border-radius: 6px; background: var(--ds-accent-soft, rgba(37,99,235,0.1)); color: var(--ds-text, #1d68f0); display: flex; align-items: center; justify-content: center;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
                  </div>
                  <h3 style="margin: 0; font-size: 0.92rem;">Purchase Items (Restock)</h3>
                </div>
                <button id="add-item-modal-btn" class="erp-btn erp-btn-primary erp-btn-sm" style="gap: 0.3rem; height: 28px; font-size: 0.75rem;">
                  + Add Item
                </button>
              </div>

              <!-- Table -->
              <div class="table-responsive" style="flex: 1 1 auto; overflow-y: auto; max-height: calc(100vh - 360px);">
                <table class="erp-table">
                  <thead>
                    <tr>
                      <th style="width: 40px;">#</th>
                      <th>Item Name & Code</th>
                      <th>Category</th>
                      <th style="width: 95px; text-align: center;">Quantity</th>
                      <th style="width: 130px; text-align: right;">Unit Cost (${curr})</th>
                      <th style="width: 130px; text-align: right;">Total (${curr})</th>
                      <th style="width: 50px; text-align: center;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${purchaseItems.length === 0 ? `
                      <tr>
                        <td colspan="7" style="text-align: center; padding: 2.25rem 1rem; color: var(--text-muted, #64748b);">
                          <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(37, 99, 235, 0.1); color: #3b82f6; display: flex; align-items: center; justify-content: center; margin: 0 auto 0.75rem auto;">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
                          </div>
                          <div style="font-weight: 700; color: var(--text, #1e293b); font-size: 0.92rem;">No Items Added to This Purchase</div>
                          <div style="font-size: 0.78rem; color: var(--text-muted, #94a3b8); margin: 4px 0 12px 0;">Select existing inventory products to restock, or enter newly received items.</div>
                          <button type="button" id="table-empty-add-btn" class="erp-btn erp-btn-primary erp-btn-sm" style="display: inline-flex; gap: 0.4rem;">
                            + Add First Item
                          </button>
                        </td>
                      </tr>
                    ` : purchaseItems.map((item, idx) => `
                      <tr>
                        <td style="font-weight: 600; color: var(--text-muted, #64748b);">${idx + 1}</td>
                        <td>
                          <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 36px; height: 36px; border-radius: 8px; background: var(--bg-secondary, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); display: flex; align-items: center; justify-content: center; color: #2563eb; flex-shrink: 0;">
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                                <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                                <line x1="12" y1="22.08" x2="12" y2="12"></line>
                              </svg>
                            </div>
                            <div>
                              <div style="font-weight: 700; color: var(--text, #0f172a); font-size: 0.88rem;">${item.name}</div>
                              <div style="font-size: 0.72rem; color: var(--text-muted, #64748b); font-family: monospace;">SKU: ${item.itemCode || item.sku || 'N/A'} ${item.isExisting ? '<span style="color: #059669; font-weight: 700;">• In Stock</span>' : '<span style="color: #2563eb; font-weight: 700;">• New Product</span>'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span style="display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 0.72rem; font-weight: 600; background: rgba(37, 99, 235, 0.1); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.2);">
                            ${item.category || 'General'}
                          </span>
                        </td>
                        <td style="text-align: center;">
                          <input type="number" min="1" class="erp-input item-qty-input" data-index="${idx}" value="${item.quantity}" style="width: 75px; text-align: center; padding: 0.35rem 0.4rem; font-weight: 700;" />
                        </td>
                        <td style="text-align: right;">
                          <input type="number" min="0" step="any" class="erp-input item-price-input" data-index="${idx}" value="${item.unitPrice}" style="width: 110px; text-align: right; padding: 0.35rem 0.5rem; font-family: monospace; font-weight: 700;" />
                        </td>
                        <td style="text-align: right;">
                          <span id="purchase-row-total-${idx}" style="font-weight: 800; font-family: monospace; font-size: 0.95rem; color: var(--text, #0f172a);">
                            ${(item.quantity * item.unitPrice).toLocaleString('en-US')}
                          </span>
                        </td>
                        <td style="text-align: center;">
                          <button class="remove-line-item-btn" data-index="${idx}" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 5px; border-radius: 6px; transition: background 0.15s ease;" title="Delete item">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                          </button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <!-- Bottom of Table -->
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--border-color, #f1f5fa); flex-wrap: wrap; gap: 0.5rem;">
                <button id="add-another-item-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="height: 28px; font-size: 0.74rem; gap: 0.3rem;">
                  + Add Another Item
                </button>

                <div style="display: flex; gap: 1.15rem; align-items: center; font-size: 0.8rem;">
                  <span style="color: var(--text-muted, #64748b);">Items: <b id="purchase-bottom-total-items" style="color: var(--text, #0f172a);">${purchaseItems.length}</b></span>
                  <span style="color: var(--text-muted, #64748b);">Units: <b id="purchase-bottom-total-qty" style="color: var(--text, #0f172a);">${totalQty}</b></span>
                  <span style="color: var(--text, #0f172a); font-weight: 800; font-size: 0.92rem;">Total: <span id="purchase-bottom-total-amount" style="font-family: monospace;">Rs. ${totalAmount.toLocaleString('en-US')}</span></span>
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT COLUMN: Purchase Summary & Recent Purchases -->
          <div style="display: flex; flex-direction: column; gap: 0.65rem; min-height: 0;">
            
            <!-- Card 1: Purchase Summary -->
            <div class="erp-card" style="padding: 0.8rem 0.95rem; margin: 0;">
              <div class="card-title-group" style="margin-bottom: 0.5rem;">
                <h3 style="margin: 0; font-size: 0.92rem;">Purchase Summary</h3>
              </div>

              <div style="margin-bottom: 0.65rem;">
                <div style="font-size: 0.7rem; color: var(--text-muted, #64748b); font-weight: 600;">Total Purchase Value</div>
                <div id="purchase-card-total-amount" style="font-size: 1.55rem; font-weight: 800; color: var(--text, #0f172a); margin: 0.1rem 0; font-family: monospace;">
                  Rs. ${totalAmount.toLocaleString('en-US')}
                </div>
                <div style="font-size: 0.7rem; color: #10b981; font-weight: 600;">Inbound stock receipt</div>
              </div>

              <!-- 3 Metric Boxes -->
              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.45rem; text-align: center;">
                <div style="background: var(--bg-secondary, rgba(255,255,255,0.06)); border: 1px solid var(--border-color, #e2e8f0); border-radius: var(--radius-sm); padding: 0.45rem 0.25rem;">
                  <div style="font-size: 0.68rem; color: var(--text-muted, #64748b);">Items</div>
                  <div id="purchase-card-items-count" style="font-size: 1.05rem; font-weight: 800; color: var(--text, #0f172a); margin-top: 1px;">${purchaseItems.length}</div>
                </div>
                <div style="background: var(--bg-secondary, rgba(255,255,255,0.06)); border: 1px solid var(--border-color, #e2e8f0); border-radius: var(--radius-sm); padding: 0.45rem 0.25rem;">
                  <div style="font-size: 0.68rem; color: var(--text-muted, #64748b);">Quantity</div>
                  <div id="purchase-card-qty-count" style="font-size: 1.05rem; font-weight: 800; color: var(--text, #0f172a); margin-top: 1px;">${totalQty}</div>
                </div>
                <div style="background: var(--bg-secondary, rgba(255,255,255,0.06)); border: 1px solid var(--border-color, #e2e8f0); border-radius: var(--radius-sm); padding: 0.45rem 0.25rem;">
                  <div style="font-size: 0.68rem; color: var(--text-muted, #64748b);">Suppliers</div>
                  <div style="font-size: 1.05rem; font-weight: 800; color: var(--text, #0f172a); margin-top: 1px;">${currentSupplier ? 1 : 0}</div>
                </div>
              </div>
            </div>

            <!-- Card 2: Recent Purchases (Scrolls internally) -->
            <div class="erp-card" style="padding: 0.8rem 0.95rem; margin: 0; flex: 1 1 auto; display: flex; flex-direction: column; min-height: 0;">
              <div class="erp-card-header" style="margin-bottom: 0.5rem;">
                <div class="card-title-group">
                  <h3 style="font-size: 0.9rem; margin: 0;">Recent Purchases</h3>
                </div>
                <span style="font-size: 0.7rem; font-weight: 700; color: var(--text-muted, #64748b);">${(store.purchases || []).length} Recorded</span>
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.76rem; overflow-y: auto; max-height: calc(100vh - 370px);">
                ${(!store.purchases || store.purchases.length === 0) ? `
                  <div style="text-align: center; color: var(--text-muted, #94a3b8); padding: 1rem 0; font-style: italic;">
                    No procurement bills saved yet.
                  </div>
                ` : store.purchases.slice(0, 6).map(pur => `
                  <div class="recent-pur-row" data-id="${pur.id}" style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.45rem; border-bottom: 1px solid var(--border-color, #f1f5fa); cursor: pointer;">
                    <div>
                      <div style="font-weight: 700; color: var(--text, #0f172a);">${(pur.date || '').slice(0, 10)}</div>
                      <div style="font-size: 0.7rem; color: var(--text-muted, #64748b);"><b>${pur.invoiceNumber}</b> • ${pur.supplierName || 'Supplier'}</div>
                    </div>
                    <div style="text-align: right;">
                      <div style="font-weight: 800; font-family: monospace; color: var(--text, #0f172a);">Rs. ${(pur.totalAmount || 0).toLocaleString()}</div>
                      <span style="display: inline-block; font-size: 0.62rem; font-weight: 700; padding: 1px 5px; border-radius: 4px; background: rgba(16, 185, 129, 0.15); color: #10b981;">
                        +${pur.totalQty || 0} units
                      </span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

          </div>
        </div>

        <!-- Modals Container -->
        <div id="add-item-modal-box"></div>
        <div id="add-supplier-modal-box"></div>
        <div id="purchase-receipt-modal-box"></div>
      </div>
    `;

    attachEvents();
  }

  function updatePurchaseCalculations(targetIdx = null) {
    if (targetIdx !== null && purchaseItems[targetIdx]) {
      const item = purchaseItems[targetIdx];
      const rowTotalEl = container.querySelector(`#purchase-row-total-${targetIdx}`);
      if (rowTotalEl) {
        rowTotalEl.textContent = (item.quantity * item.unitPrice).toLocaleString('en-US');
      }
    }

    const totalAmount = purchaseItems.reduce((acc, it) => acc + (it.quantity * it.unitPrice), 0);
    const totalQty = purchaseItems.reduce((acc, it) => acc + it.quantity, 0);

    const bottomTotalEl = container.querySelector('#purchase-bottom-total-amount');
    if (bottomTotalEl) bottomTotalEl.textContent = `Rs. ${totalAmount.toLocaleString('en-US')}`;

    const bottomItemsEl = container.querySelector('#purchase-bottom-total-items');
    if (bottomItemsEl) bottomItemsEl.textContent = purchaseItems.length;

    const bottomQtyEl = container.querySelector('#purchase-bottom-total-qty');
    if (bottomQtyEl) bottomQtyEl.textContent = totalQty;

    const cardTotalEl = container.querySelector('#purchase-card-total-amount');
    if (cardTotalEl) cardTotalEl.textContent = `Rs. ${totalAmount.toLocaleString('en-US')}`;

    const cardQtyEl = container.querySelector('#purchase-card-qty-count');
    if (cardQtyEl) cardQtyEl.textContent = totalQty;

    const cardItemsEl = container.querySelector('#purchase-card-items-count');
    if (cardItemsEl) cardItemsEl.textContent = purchaseItems.length;
  }

  function attachEvents() {
    // Dynamic Supplier Change Listener
    const suppSelect = container.querySelector('#form-supplier');
    if (suppSelect) {
      suppSelect.onchange = (e) => {
        selectedSupplierId = e.target.value;
        const s = getSelectedSupplier();
        const infoBox = container.querySelector('#supplier-info-box');
        if (infoBox) {
          if (s) {
            infoBox.innerHTML = `
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px;">
                <span style="display: flex; align-items: center; gap: 6px;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color: #2563eb;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                  <b>${s.contactPerson || 'Vendor Rep'}</b>
                  <span style="opacity: 0.5;">•</span>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color: #2563eb;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                  ${s.phone || 'No phone'}
                </span>
                <span style="background: rgba(37, 99, 235, 0.1); color: #2563eb; padding: 1px 6px; border-radius: 4px; font-weight: 600;">${s.creditTerms || 'Cash on Delivery'}</span>
              </div>
            `;
          } else {
            infoBox.innerHTML = `
              <span style="color: var(--text-muted, #94a3b8); font-style: italic;">Select or register a supplier to link this purchase.</span>
            `;
          }
        }
      };
    }

    // Quick Add Supplier Button / Link
    const quickAddSuppBtn = container.querySelector('#quick-add-supplier-btn');
    if (quickAddSuppBtn) {
      quickAddSuppBtn.onclick = openQuickSupplierModal;
    }

    // Quantity and Price inputs inside table
    container.querySelectorAll('.item-qty-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (purchaseItems[idx]) {
          const val = parseInt(e.target.value, 10);
          purchaseItems[idx].quantity = isNaN(val) ? 0 : Math.max(1, val);
          updatePurchaseCalculations(idx);
        }
      };
    });

    container.querySelectorAll('.item-price-input').forEach(input => {
      input.oninput = (e) => {
        const idx = parseInt(input.getAttribute('data-index'), 10);
        if (purchaseItems[idx]) {
          const val = parseFloat(e.target.value);
          purchaseItems[idx].unitPrice = isNaN(val) ? 0 : Math.max(0, val);
          updatePurchaseCalculations(idx);
        }
      };
    });

    // Delete item row
    container.querySelectorAll('.remove-line-item-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        purchaseItems.splice(idx, 1);
        render();
      };
    });

    // Add item buttons
    const addBtn = container.querySelector('#add-item-modal-btn');
    const addAnotherBtn = container.querySelector('#add-another-item-btn');
    const emptyAddBtn = container.querySelector('#table-empty-add-btn');
    if (addBtn) addBtn.onclick = openItemSelectorModal;
    if (addAnotherBtn) addAnotherBtn.onclick = openItemSelectorModal;
    if (emptyAddBtn) emptyAddBtn.onclick = openItemSelectorModal;

    // Reset Form button
    const resetBtn = container.querySelector('#reset-form-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (confirm('Are you sure you want to reset this purchase form?')) {
          purchaseItems = [];
          invoiceNo = store.getNextPurchaseNumber ? store.getNextPurchaseNumber() : `PUR-${String((store.purchases?.length || 0) + 1).padStart(3, '0')}`;
          notes = '';
          render();
          showToast('Purchase form reset', 'info');
        }
      };
    }

    // Save Purchase / Restock Inventory Button
    const saveBtn = container.querySelector('#save-purchase-btn');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const activeSuppliers = getActiveSuppliers();
        if (activeSuppliers.length === 0 || !selectedSupplierId) {
          showToast('Please select or register a supplier first.', 'error');
          openQuickSupplierModal();
          return;
        }

        if (purchaseItems.length === 0) {
          showToast('Please add at least one item to restock into inventory.', 'warning');
          openItemSelectorModal();
          return;
        }

        const dateVal = container.querySelector('#form-purchase-date').value || purchaseDate;
        const payMethod = container.querySelector('#form-payment-method').value;
        const invNumber = container.querySelector('#form-invoice-no').value.trim() || invoiceNo;
        const noteVal = container.querySelector('#form-notes').value.trim();

        const currentSupp = getSelectedSupplier();

        // Call store.recordPurchase to RESTOCK inventory and save procurement record
        const purchaseRecord = store.recordPurchase({
          invoiceNumber: invNumber,
          date: dateVal,
          paymentMethod: payMethod,
          notes: noteVal,
          supplier: currentSupp,
          items: purchaseItems
        });

        showToast(`Purchase ${purchaseRecord.invoiceNumber} recorded! ${purchaseRecord.totalQty} items added to stock.`, 'success', 3500);

        // Open official receipt modal
        openPurchaseReceiptModal(purchaseRecord);

        // Reset form for next purchase
        purchaseItems = [];
        invoiceNo = store.getNextPurchaseNumber ? store.getNextPurchaseNumber() : `PUR-${String((store.purchases?.length || 0) + 1).padStart(3, '0')}`;
        notes = '';
        render();
      };
    }

    // Recent purchase row clicks
    container.querySelectorAll('.recent-pur-row').forEach(row => {
      row.onclick = () => {
        const id = row.getAttribute('data-id');
        const pur = (store.purchases || []).find(p => p.id === id);
        if (pur) openPurchaseReceiptModal(pur);
      };
    });
  }

  // ==========================================================================
  // QUICK ADD SUPPLIER MODAL (INLINE REGISTRATION - THEME ADAPTIVE)
  // ==========================================================================
  function openQuickSupplierModal() {
    const modalBox = container.querySelector('#add-supplier-modal-box');
    modalBox.innerHTML = `
      <div class="modal-backdrop" style="position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 9999;">
        <div class="modal-content" style="max-width: 500px; width: 92%; border-radius: 16px; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25); overflow: hidden; animation: popIn 0.2s ease;">
          <div class="modal-header" style="padding: 1.15rem 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <div style="width: 34px; height: 34px; border-radius: 8px; background: rgba(37, 99, 235, 0.12); color: #1d68f0; display: flex; align-items: center; justify-content: center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg>
              </div>
              <h3 style="margin: 0; font-size: 1.12rem; font-weight: 800;">Register New Supplier</h3>
            </div>
            <button id="close-quick-supp-btn" class="icon-btn" style="width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--border-color, #e2e8f0); background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--text-muted, #64748b);">Close</button>
          </div>

          <div class="modal-body" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; max-height: 75vh; overflow-y: auto;">
            <!-- Supplier / Company Name -->
            <div class="erp-form-group">
              <label class="erp-label">Company / Supplier Name <span class="required-star">*</span></label>
              <input type="text" id="quick-supp-name" class="erp-input" placeholder="e.g. Hikvision Sri Lanka (Pvt) Ltd" autofocus />
            </div>

            <!-- Contact Person & Phone Numbers -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div class="erp-form-group">
                <label class="erp-label">Contact Person</label>
                <input type="text" id="quick-supp-person" class="erp-input" placeholder="e.g. Mr. Nimal Perera" />
              </div>
              <div class="erp-form-group">
                <label class="erp-label">Primary Phone <span class="required-star">*</span></label>
                <input type="tel" id="quick-supp-phone" class="erp-input" placeholder="e.g. 0112345678" />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div class="erp-form-group">
                <label class="erp-label">Secondary Phone (Optional)</label>
                <input type="tel" id="quick-supp-phone2" class="erp-input" placeholder="e.g. 0771234567" />
              </div>
              <div class="erp-form-group">
                <label class="erp-label">Email (Optional)</label>
                <input type="email" id="quick-supp-email" class="erp-input" placeholder="sales@supplier.lk" />
              </div>
            </div>

            <!-- Category (LINKED TO store.categories) & Credit Terms -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div class="erp-form-group">
                <label class="erp-label">Supply Category</label>
                <select id="quick-supp-cat" class="erp-select">
                  ${(store.categories || []).map(cat => `
                    <option value="${cat.name}">${cat.name}</option>
                  `).join('')}
                  <option value="DGT Clocks, Boards & Books">DGT Clocks, Boards &amp; Books</option>
                  <option value="Networking & Cables">Networking & Cables</option>
                  <option value="General Hardware">General Hardware</option>
                </select>
              </div>

              <div class="erp-form-group">
                <label class="erp-label">Payment / Credit Terms</label>
                <select id="quick-supp-terms" class="erp-select">
                  <option value="30 Days Credit">30 Days Credit</option>
                  <option value="14 Days Credit">14 Days Credit</option>
                  <option value="7 Days Credit">7 Days Credit</option>
                  <option value="Cash on Delivery">Cash on Delivery</option>
                  <option value="Advance Payment">Advance Payment</option>
                  <option value="60 Days Credit">60 Days Credit</option>
                </select>
              </div>
            </div>

            <!-- Address -->
            <div class="erp-form-group">
              <label class="erp-label">Location / Address</label>
              <input type="text" id="quick-supp-address" class="erp-input" placeholder="e.g. No. 124, Galle Road, Colombo 03" />
            </div>
          </div>

          <div class="modal-footer" style="padding: 1rem 1.5rem; display: flex; justify-content: flex-end; gap: 0.75rem;">
            <button id="cancel-quick-supp-btn" class="erp-btn erp-btn-outline">Cancel</button>
            <button id="save-quick-supp-btn" class="erp-btn erp-btn-primary" style="padding: 0.55rem 1.4rem;">
              Save & Select Supplier
            </button>
          </div>
        </div>
      </div>
    `;

    const close = () => { modalBox.innerHTML = ''; };
    modalBox.querySelector('#close-quick-supp-btn').onclick = close;
    modalBox.querySelector('#cancel-quick-supp-btn').onclick = close;

    modalBox.querySelector('#save-quick-supp-btn').onclick = () => {
      const name = modalBox.querySelector('#quick-supp-name').value.trim();
      const contactPerson = modalBox.querySelector('#quick-supp-person').value.trim();
      const phone = modalBox.querySelector('#quick-supp-phone').value.trim();
      const secondaryPhone = modalBox.querySelector('#quick-supp-phone2')?.value.trim() || '';
      const category = modalBox.querySelector('#quick-supp-cat').value;
      const creditTerms = modalBox.querySelector('#quick-supp-terms').value;
      const address = modalBox.querySelector('#quick-supp-address').value.trim();
      const email = modalBox.querySelector('#quick-supp-email').value.trim();

      if (!name || !phone) {
        showToast('Please enter both Company Name and Phone number', 'error');
        return;
      }

      // Save into store.suppliers (automatically synced to Firestore & RTDB)
      const saved = store.saveSupplier({
        name,
        contactPerson: contactPerson || 'Vendor Rep',
        phone,
        secondaryPhone,
        category: category || 'DGT Clocks, Boards & Books',
        creditTerms: creditTerms || 'Cash on Delivery',
        address: address || 'Colombo, Sri Lanka',
        email: email || '',
        status: 'Active'
      });

      selectedSupplierId = saved.id;
      close();
      showToast(`Supplier "${saved.name}" registered and selected!`, 'success');
      render();
    };
  }

  // ==========================================================================
  // ITEM SELECTOR MODAL (EXACT INVENTORY INTEGRATION & THEME ADAPTIVE)
  // ==========================================================================
  function openItemSelectorModal() {
    const modalBox = container.querySelector('#add-item-modal-box');
    const existingProducts = (store.products || []).filter(p => p && p.name);

    // Extract dynamic category counts for the filter dropdown
    const catCountMap = {};
    existingProducts.forEach(p => {
      const cat = (p.category || 'General').trim();
      catCountMap[cat] = (catCountMap[cat] || 0) + 1;
    });
    (store.categories || []).forEach(c => {
      if (c && c.name && !catCountMap[c.name]) {
        catCountMap[c.name] = 0;
      }
    });
    const availableCategories = Object.keys(catCountMap).sort().map(name => ({
      name,
      count: catCountMap[name]
    }));

    modalBox.innerHTML = `
      <div class="modal-backdrop" style="position: fixed; inset: 0; background: rgba(15, 23, 42, 0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 1rem;">
        <div class="modal-content" style="max-width: 590px; width: 100%; border-radius: 16px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.35); overflow: hidden; animation: popIn 0.2s ease;">
          
          <!-- Modal Header with Blue Icon Square & Title -->
          <div class="modal-header" style="padding: 1.15rem 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <div style="width: 36px; height: 36px; border-radius: 10px; background: rgba(37, 99, 235, 0.12); color: #2563eb; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </div>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">
                Add Item to Restock List
              </h3>
            </div>
            <button id="close-item-modal-btn" class="icon-btn" style="width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--border-color, #e2e8f0); background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--text-muted, #64748b);">Close</button>
          </div>

          <!-- Selector Tabs (Seamless Background in Both Light & Dark Mode) -->
          <div style="display: flex; border-bottom: 1px solid var(--border-color, #e2e8f0); background: transparent;">
            <button type="button" id="tab-existing-prod" style="flex: 1; padding: 0.85rem 1rem; background: transparent; border: none; border-bottom: 2.5px solid #2563eb; font-weight: 700; color: #2563eb; font-size: 0.86rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 7px; transition: all 0.2s ease;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                <line x1="12" y1="22.08" x2="12" y2="12"></line>
              </svg>
              <span>Existing Inventory (${existingProducts.length})</span>
            </button>
            <button type="button" id="tab-new-prod" style="flex: 1; padding: 0.85rem 1rem; background: transparent; border: none; border-bottom: 2.5px solid transparent; font-weight: 600; color: var(--text-muted, #64748b); font-size: 0.86rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 7px; transition: all 0.2s ease;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="16"></line>
                <line x1="8" y1="12" x2="16" y2="12"></line>
              </svg>
              <span>New Product Entry</span>
            </button>
          </div>

          <div class="modal-body" style="padding: 1.25rem 1.5rem; display: flex; flex-direction: column; gap: 1rem; max-height: 72vh; overflow-y: auto;">
            
            <!-- SECTION A: EXISTING PRODUCT PICKER -->
            <div id="section-existing-prod" style="display: flex; flex-direction: column; gap: 0.85rem;">
              
              <!-- Fast Filter Input & Category Filter with SVG Icons -->
              <div class="erp-form-group" style="margin-bottom: 0;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                  <label class="erp-label" style="margin-bottom: 0;">Filter Catalog by Category & Keywords</label>
                  <span id="modal-search-count-badge" style="font-size: 0.72rem; font-weight: 700; color: #2563eb; background: rgba(37, 99, 235, 0.1); padding: 2px 7px; border-radius: 6px;">
                    ${existingProducts.length} items
                  </span>
                </div>

                <div style="display: grid; grid-template-columns: 155px 1fr; gap: 0.5rem;">
                  <!-- Category Dropdown Filter -->
                  <div style="position: relative;">
                    <select id="modal-category-filter" class="erp-select" style="font-size: 0.8rem; padding: 0.5rem 0.55rem; text-overflow: ellipsis;" title="Filter by Category">
                      <option value="ALL">All Categories (${existingProducts.length})</option>
                      ${availableCategories.map(c => `
                        <option value="${c.name.replace(/"/g, '&quot;')}">${c.name} (${c.count})</option>
                      `).join('')}
                    </select>
                  </div>

                  <!-- Keyword Search Input with Clear Button -->
                  <div style="position: relative;">
                    <div style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted, #64748b); pointer-events: none; display: flex; align-items: center;">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    </div>
                    <input type="text" id="modal-product-search" class="erp-input" placeholder="Search name, category, brand, SKU..." style="padding-left: 32px; padding-right: 28px; font-size: 0.82rem;" />
                    <button type="button" id="modal-search-clear-btn" title="Clear search" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--text-muted, #94a3b8); cursor: pointer; display: none; padding: 2px; align-items: center; justify-content: center;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Interactive Quick-Pick Results (When Searching) -->
              <div id="modal-quick-results-box" style="display: none; max-height: 160px; overflow-y: auto; border: 1px solid var(--border-color, #e2e8f0); border-radius: 10px; background: var(--card-bg, #ffffff); box-shadow: 0 4px 12px rgba(0,0,0,0.06); padding: 5px;">
                <!-- Populated dynamically via JS -->
              </div>

              <!-- Product Select Dropdown (Dynamically rebuilt so it works 100% in all browsers) -->
              <div class="erp-form-group">
                <label class="erp-label">Select Warehouse Product <span class="required-star">*</span></label>
                <select id="modal-select-product" class="erp-select">
                  <!-- Populated by renderProductSelectOptions -->
                </select>
              </div>

              <!-- Live Product Preview Cardlet -->
              <div id="modal-product-preview" style="display: none; padding: 10px 12px; background: rgba(37, 99, 235, 0.08); border: 1px solid rgba(37, 99, 235, 0.25); border-radius: 10px; font-size: 0.78rem;">
                <!-- Populated dynamically via JS -->
              </div>
            </div>

            <!-- SECTION B: NEW PRODUCT FIELDS (MATCHING EXISTING INVENTORY PAGE) -->
            <div id="section-new-prod" style="display: none; flex-direction: column; gap: 0.9rem;">
              
              <div class="erp-form-group">
                <label class="erp-label">Product Full Name <span class="required-star">*</span></label>
                <input type="text" id="new-item-name" class="erp-input" placeholder="e.g. Hikvision DS-2CD2043G2-I 4MP Bullet Camera" />
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
                <div class="erp-form-group">
                  <label class="erp-label">Category <span class="required-star">*</span></label>
                  <select id="new-item-category" class="erp-select">
                    ${(store.categories || []).map(cat => `
                      <option value="${cat.name}" data-id="${cat.id}">${cat.name}${cat.codePrefix ? ' (' + cat.codePrefix + ')' : ''}</option>
                    `).join('')}
                  </select>
                </div>

                <div class="erp-form-group">
                  <label class="erp-label" style="display: flex; justify-content: space-between; align-items: center;">
                    <span>Item SKU / Code <span class="required-star">*</span></span>
                    <button type="button" id="auto-sku-btn" style="background:none; border:none; color:#1d68f0; font-weight:700; font-size:0.7rem; cursor:pointer; padding:0; display: flex; align-items: center; gap: 3px;">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                      <span>Auto</span>
                    </button>
                  </label>
                  <input type="text" id="new-item-code" class="erp-input" value="${store.generateItemCode ? store.generateItemCode(store.categories[0]?.id || 'cat-cctv') : 'SKU-1001'}" style="font-family: monospace; font-weight: 700; color: #1d68f0;" />
                </div>
              </div>

              <!-- Brand & Warranty Fields Matching Inventory -->
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
                <div class="erp-form-group">
                  <label class="erp-label">Brand / Manufacturer</label>
                  <input type="text" id="new-item-brand" class="erp-input" placeholder="e.g. Hikvision, Dahua, TP-Link" value="Hikvision" />
                </div>

                <div class="erp-form-group">
                  <label class="erp-label">Warranty Statement</label>
                  <input type="text" id="new-item-warranty" class="erp-input" placeholder="e.g. 2 Years Company Warranty" value="2 Years Company Warranty" />
                </div>
              </div>
            </div>

            <!-- COMMON QUANTITY & UNIT COST FIELDS -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; padding-top: 0.6rem; border-top: 1px dashed var(--border-color, #e2e8f0);">
              <div class="erp-form-group">
                <label class="erp-label">Restock Quantity <span class="required-star">*</span></label>
                <input type="number" min="1" id="modal-item-qty" class="erp-input" value="1" style="font-weight: 700; text-align: center;" />
              </div>
              <div class="erp-form-group">
                <label class="erp-label">Unit Cost Price (LKR) <span class="required-star">*</span></label>
                <input type="number" min="0" step="any" id="modal-item-cost" class="erp-input" placeholder="e.g. 15000" style="font-weight: 700; text-align: right; font-family: monospace;" />
              </div>
            </div>

            <!-- OPTIONAL SELLING PRICE (FOR NEW PRODUCT ENTRY) -->
            <div id="new-prod-selling-row" style="display: none; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div class="erp-form-group">
                <label class="erp-label">Suggested Selling Price (LKR)</label>
                <input type="number" min="0" step="any" id="modal-item-selling" class="erp-input" placeholder="e.g. 19500" style="font-weight: 700; text-align: right; font-family: monospace; color: #10b981;" />
              </div>
              <div style="display: flex; flex-direction: column; justify-content: center; font-size: 0.72rem; color: var(--text-muted, #64748b);">
                <span>Auto-suggested at +25% markup</span>
                <span>Editable anytime in Inventory.</span>
              </div>
            </div>

            <!-- TOTAL CALCULATOR PREVIEW -->
            <div style="background: var(--bg-secondary, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); border-radius: 10px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem;">
              <span style="color: var(--text-muted, #64748b); font-weight: 600;">Line Total:</span>
              <span id="modal-line-total-preview" style="font-weight: 800; font-family: monospace; color: var(--text, #0f172a); font-size: 1.05rem;">Rs. 0</span>
            </div>
          </div>

          <div class="modal-footer" style="padding: 1rem 1.5rem; display: flex; justify-content: flex-end; gap: 0.75rem;">
            <button id="cancel-item-modal-btn" class="erp-btn erp-btn-outline">Cancel</button>
            <button id="confirm-add-item-btn" class="erp-btn erp-btn-primary" style="padding: 0.55rem 1.4rem;">
              + Add to Purchase
            </button>
          </div>
        </div>
      </div>
    `;

    let activeTab = 'existing';
    const tabExisting = modalBox.querySelector('#tab-existing-prod');
    const tabNew = modalBox.querySelector('#tab-new-prod');
    const secExisting = modalBox.querySelector('#section-existing-prod');
    const secNew = modalBox.querySelector('#section-new-prod');
    const sellingRow = modalBox.querySelector('#new-prod-selling-row');

    const categoryFilter = modalBox.querySelector('#modal-category-filter');
    const searchInput = modalBox.querySelector('#modal-product-search');
    const clearBtn = modalBox.querySelector('#modal-search-clear-btn');
    const countBadge = modalBox.querySelector('#modal-search-count-badge');
    const quickResultsBox = modalBox.querySelector('#modal-quick-results-box');
    const prodSelect = modalBox.querySelector('#modal-select-product');
    const prodPreview = modalBox.querySelector('#modal-product-preview');
    const qtyInput = modalBox.querySelector('#modal-item-qty');
    const costInput = modalBox.querySelector('#modal-item-cost');
    const sellingInput = modalBox.querySelector('#modal-item-selling');
    const totalPreview = modalBox.querySelector('#modal-line-total-preview');

    function updateLinePreview() {
      const q = Math.max(1, parseInt(qtyInput.value, 10) || 1);
      const c = Math.max(0, parseFloat(costInput.value) || 0);
      totalPreview.textContent = `Rs. ${(q * c).toLocaleString('en-US')}`;

      // Update selling price recommendation if empty or untouched
      if (activeTab === 'new' && c > 0 && (!sellingInput.value || sellingInput.dataset.autoFilled === 'true')) {
        sellingInput.value = Math.round(c * 1.25);
        sellingInput.dataset.autoFilled = 'true';
      }
    }

    qtyInput.oninput = updateLinePreview;
    costInput.oninput = updateLinePreview;

    tabExisting.onclick = () => {
      activeTab = 'existing';
      tabExisting.style.borderBottomColor = '#2563eb';
      tabExisting.style.color = '#2563eb';
      tabNew.style.borderBottomColor = 'transparent';
      tabNew.style.color = 'var(--text-muted, #64748b)';
      secExisting.style.display = 'flex';
      secNew.style.display = 'none';
      sellingRow.style.display = 'none';
      updateLinePreview();
    };

    tabNew.onclick = () => {
      activeTab = 'new';
      tabNew.style.borderBottomColor = '#2563eb';
      tabNew.style.color = '#2563eb';
      tabExisting.style.borderBottomColor = 'transparent';
      tabExisting.style.color = 'var(--text-muted, #64748b)';
      secExisting.style.display = 'none';
      secNew.style.display = 'flex';
      sellingRow.style.display = 'grid';
      updateLinePreview();
    };

    // =========================================================================
    // MULTI-FIELD SEARCH & CATEGORY FILTER ENGINE FOR EXISTING INVENTORY
    // Searches across: name, category, subcategory, brand, sku, itemCode, desc
    // =========================================================================
    function filterProducts() {
      const selectedCat = categoryFilter ? categoryFilter.value : 'ALL';
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const queryTerms = query ? query.split(/\s+/).filter(Boolean) : [];

      return existingProducts.filter(p => {
        // 1. Category Dropdown Filter check
        if (selectedCat !== 'ALL') {
          const pCat = (p.category || '').toLowerCase();
          if (pCat !== selectedCat.toLowerCase()) return false;
        }

        // 2. Search Query Terms check
        if (queryTerms.length === 0) return true;

        // Search across ALL fields: name, category, subcategory, brand, sku, itemCode, description
        const searchableText = [
          p.name || '',
          p.category || '',
          p.subcategory || '',
          p.brand || '',
          p.sku || '',
          p.itemCode || '',
          p.description || ''
        ].join(' ').toLowerCase();

        // Every term must match
        return queryTerms.every(term => searchableText.includes(term));
      });
    }

    function renderProductSelectOptions(list, selectedId = '') {
      if (!list || list.length === 0) {
        prodSelect.innerHTML = `<option value="">-- No products match this filter --</option>`;
        prodSelect.disabled = true;
        return;
      }

      prodSelect.disabled = false;

      // Group products cleanly by category
      const groups = {};
      list.forEach(p => {
        const c = p.category || 'General';
        if (!groups[c]) groups[c] = [];
        groups[c].push(p);
      });

      let html = `<option value="">-- Choose product to restock (${list.length} available) --</option>`;
      Object.keys(groups).sort().forEach(c => {
        html += `<optgroup label="${c} (${groups[c].length})">`;
        groups[c].forEach(p => {
          const isSel = (p.id === selectedId) ? 'selected' : '';
          const stock = p.stock || 0;
          const cost = p.costPrice || 0;
          const safeName = (p.name || '').replace(/"/g, '&quot;');
          const safeSku = (p.sku || p.itemCode || 'NO-SKU').replace(/"/g, '&quot;');
          const safeCat = (p.category || 'General').replace(/"/g, '&quot;');
          html += `<option value="${p.id}" data-name="${safeName}" data-sku="${safeSku}" data-cat="${safeCat}" data-stock="${stock}" data-cost="${cost}" ${isSel}>
            ${p.name} [${safeSku}] (Stock: ${stock})
          </option>`;
        });
        html += `</optgroup>`;
      });

      prodSelect.innerHTML = html;
    }

    function renderQuickSearchResults(list) {
      if (!quickResultsBox) return;
      const query = (searchInput?.value || '').trim();
      if (!query) {
        quickResultsBox.style.display = 'none';
        quickResultsBox.innerHTML = '';
        return;
      }

      quickResultsBox.style.display = 'block';
      if (list.length === 0) {
        quickResultsBox.innerHTML = `
          <div style="padding: 10px; text-align: center; color: var(--text-muted, #64748b); font-size: 0.78rem;">
            No products found matching "<b>${query}</b>"
          </div>
        `;
        return;
      }

      const itemsToShow = list.slice(0, 8);
      quickResultsBox.innerHTML = `
        <div style="padding: 4px 6px; font-size: 0.7rem; font-weight: 700; color: var(--text-muted, #64748b); border-bottom: 1px solid var(--border-color, #e2e8f0); margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center;">
          <span>MATCHING PRODUCTS (${list.length})</span>
          <span style="font-size: 0.65rem; color: #2563eb; font-weight: 600;">Click to quick-select</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 3px;">
          ${itemsToShow.map(p => {
            const isSelected = prodSelect.value === p.id;
            return `
              <div class="quick-prod-item" data-id="${p.id}" style="padding: 6px 8px; border-radius: 6px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: all 0.15s ease; background: ${isSelected ? 'rgba(37, 99, 235, 0.12)' : 'transparent'};">
                <div style="display: flex; flex-direction: column; gap: 2px; max-width: 70%;">
                  <span style="font-weight: 600; font-size: 0.78rem; color: var(--text, #0f172a); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.name}</span>
                  <div style="display: flex; align-items: center; gap: 6px; font-size: 0.68rem; color: var(--text-muted, #64748b);">
                    <span style="background: rgba(37, 99, 235, 0.08); color: #2563eb; padding: 1px 5px; border-radius: 4px; font-weight: 600;">${p.category || 'General'}</span>
                    <span style="font-family: monospace;">${p.sku || p.itemCode || ''}</span>
                  </div>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
                  <span style="font-weight: 700; font-family: monospace; font-size: 0.78rem; color: #059669;">Rs. ${(p.costPrice || 0).toLocaleString('en-US')}</span>
                  <span style="font-size: 0.68rem; color: var(--text-muted, #64748b);">Stock: <b>${p.stock || 0}</b></span>
                </div>
              </div>
            `;
          }).join('')}
          ${list.length > 8 ? `
            <div style="padding: 4px; text-align: center; font-size: 0.68rem; color: var(--text-muted, #64748b);">
              + ${list.length - 8} more matches in dropdown list below
            </div>
          ` : ''}
        </div>
      `;

      // Attach click handlers to quick result items
      quickResultsBox.querySelectorAll('.quick-prod-item').forEach(el => {
        el.onmouseenter = () => { if (el.dataset.id !== prodSelect.value) el.style.background = 'rgba(37, 99, 235, 0.08)'; };
        el.onmouseleave = () => { if (el.dataset.id !== prodSelect.value) el.style.background = 'transparent'; };
        el.onclick = () => {
          const pid = el.getAttribute('data-id');
          prodSelect.value = pid;
          onProductSelectionChange();
          quickResultsBox.querySelectorAll('.quick-prod-item').forEach(i => {
            i.style.background = (i.dataset.id === pid) ? 'rgba(37, 99, 235, 0.12)' : 'transparent';
          });
        };
      });
    }

    // Handles preview card and cost autofill when a product is chosen
    function onProductSelectionChange() {
      const opt = prodSelect.options[prodSelect.selectedIndex];
      if (opt && opt.value) {
        const cost = parseFloat(opt.getAttribute('data-cost')) || 0;
        const stock = opt.getAttribute('data-stock') || '0';
        const cat = opt.getAttribute('data-cat') || 'General';
        const sku = opt.getAttribute('data-sku') || '';
        
        costInput.value = cost > 0 ? cost : '';
        prodPreview.style.display = 'block';
        prodPreview.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
            <span>Category: <b>${cat}</b> • SKU: <b style="font-family: monospace;">${sku}</b></span>
            <span style="font-weight: 700; background: rgba(37, 99, 235, 0.15); color: #2563eb; padding: 2px 8px; border-radius: 6px;">Current Stock: ${stock} units</span>
          </div>
        `;
        updateLinePreview();
      } else {
        prodPreview.style.display = 'none';
      }
    }

    prodSelect.onchange = onProductSelectionChange;

    function applyFilters() {
      const filtered = filterProducts();
      const query = (searchInput?.value || '').trim();

      if (clearBtn) {
        clearBtn.style.display = query ? 'flex' : 'none';
      }

      if (countBadge) {
        countBadge.textContent = `${filtered.length} of ${existingProducts.length} items`;
      }

      const currentSelId = prodSelect.value;
      const stillMatches = filtered.some(p => p.id === currentSelId);
      const nextSelId = stillMatches ? currentSelId : (filtered.length === 1 ? filtered[0].id : '');

      renderProductSelectOptions(filtered, nextSelId);
      renderQuickSearchResults(filtered);

      if (nextSelId) {
        prodSelect.value = nextSelId;
        onProductSelectionChange();
      } else if (!stillMatches) {
        prodPreview.style.display = 'none';
      }
    }

    if (categoryFilter) categoryFilter.onchange = applyFilters;
    if (searchInput) searchInput.oninput = applyFilters;
    if (clearBtn) {
      clearBtn.onclick = () => {
        searchInput.value = '';
        searchInput.focus();
        applyFilters();
      };
    }

    // Initial population of the dropdown
    renderProductSelectOptions(existingProducts);

    // Auto SKU button for new products
    const autoSkuBtn = modalBox.querySelector('#auto-sku-btn');
    const catSelect = modalBox.querySelector('#new-item-category');
    const codeInp = modalBox.querySelector('#new-item-code');

    if (autoSkuBtn) {
      autoSkuBtn.onclick = () => {
        const opt = catSelect.options[catSelect.selectedIndex];
        const catId = opt?.getAttribute('data-id') || 'cat-cctv';
        if (store.generateItemCode) codeInp.value = store.generateItemCode(catId);
      };
    }

    if (catSelect) {
      catSelect.onchange = () => {
        const opt = catSelect.options[catSelect.selectedIndex];
        const catId = opt?.getAttribute('data-id') || 'cat-cctv';
        if (store.generateItemCode && (!codeInp.value || codeInp.value.startsWith('TTS-'))) {
          codeInp.value = store.generateItemCode(catId);
        }
      };
    }

    const close = () => { modalBox.innerHTML = ''; };
    modalBox.querySelector('#close-item-modal-btn').onclick = close;
    modalBox.querySelector('#cancel-item-modal-btn').onclick = close;

    modalBox.querySelector('#confirm-add-item-btn').onclick = () => {
      const qty = parseInt(qtyInput.value, 10) || 1;
      const cost = parseFloat(costInput.value) || 0;

      if (cost <= 0) {
        showToast('Please enter a valid unit cost price', 'error');
        return;
      }

      if (activeTab === 'existing') {
        const opt = prodSelect.options[prodSelect.selectedIndex];
        if (!opt || !opt.value) {
          showToast('Please select a product from warehouse inventory', 'warning');
          return;
        }

        const prodId = opt.value;
        const name = opt.getAttribute('data-name');
        const sku = opt.getAttribute('data-sku');
        const cat = opt.getAttribute('data-cat');

        purchaseItems.push({
          id: 'it-' + Date.now(),
          productId: prodId,
          name: name,
          itemCode: sku,
          sku: sku,
          category: cat,
          quantity: qty,
          unitPrice: cost,
          isExisting: true
        });

        showToast(`Added ${name} (${qty} units) to restock bill`, 'success');
      } else {
        const name = modalBox.querySelector('#new-item-name').value.trim();
        const cat = modalBox.querySelector('#new-item-category').value;
        const sku = modalBox.querySelector('#new-item-code').value.trim() || 'SKU-AUTO';
        const brand = modalBox.querySelector('#new-item-brand').value.trim() || 'Nintavur Chess Union';
        const warranty = modalBox.querySelector('#new-item-warranty').value.trim() || '2 Years Company Warranty';
        const sellPrice = parseFloat(sellingInput.value) || Math.round(cost * 1.25);

        if (!name) {
          showToast('Please enter an item name for the new product', 'warning');
          return;
        }

        purchaseItems.push({
          id: 'it-' + Date.now(),
          productId: null,
          name: name,
          itemCode: sku,
          sku: sku,
          category: cat,
          brand: brand,
          warranty: warranty,
          quantity: qty,
          unitPrice: cost,
          sellingPrice: sellPrice,
          isExisting: false
        });

        showToast(`Added new product ${name} to purchase list`, 'success');
      }

      close();
      render();
    };
  }

  // ==========================================================================
  // OFFICIAL INBOUND PURCHASE RECEIPT MODAL (GOODS RECEIVED NOTE - THEME ADAPTIVE)
  // ==========================================================================
  function openPurchaseReceiptModal(purchase) {
    const modalBox = container.querySelector('#purchase-receipt-modal-box');
    modalBox.innerHTML = `
      <div class="modal-backdrop" style="position: fixed; inset: 0; background: rgba(15, 23, 42, 0.7); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 1rem;">
        <div class="modal-content" style="max-width: 620px; width: 100%; border-radius: 16px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.35); overflow: hidden; animation: popIn 0.2s ease;">
          <div class="modal-header" style="padding: 1.15rem 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <div style="width: 34px; height: 34px; border-radius: 8px; background: rgba(16, 185, 129, 0.15); color: #059669; display: flex; align-items: center; justify-content: center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.12rem; font-weight: 800;">Goods Received Note (GRN)</h3>
                <div style="font-size: 0.72rem; color: var(--text-muted, #64748b);">Inventory Restock Successfully Completed</div>
              </div>
            </div>
            <button id="close-receipt-modal-btn" class="icon-btn" style="width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--border-color, #e2e8f0); background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--text-muted, #64748b);">Close</button>
          </div>

          <div class="modal-body" style="padding: 1.5rem; max-height: 70vh; overflow-y: auto;">
            <!-- GRN Header Info -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; padding: 1rem; background: var(--bg-secondary, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); border-radius: 10px; margin-bottom: 1.25rem; font-size: 0.8rem;">
              <div>
                <div style="color: var(--text-muted, #64748b); font-size: 0.72rem; text-transform: uppercase; font-weight: 700;">Purchase Bill No.</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #1d68f0; font-family: monospace;">${purchase.invoiceNumber}</div>
                <div style="color: var(--text-muted, #64748b); margin-top: 4px;">Date: ${(purchase.date || '').slice(0, 10)}</div>
                <div style="color: var(--text-muted, #64748b);">Payment: <b>${purchase.paymentMethod}</b></div>
              </div>

              <div>
                <div style="color: var(--text-muted, #64748b); font-size: 0.72rem; text-transform: uppercase; font-weight: 700;">Supplier</div>
                <div style="font-size: 0.95rem; font-weight: 800; color: var(--text, #0f172a);">${purchase.supplierName}</div>
                <div style="color: var(--text-muted, #64748b); margin-top: 4px;">Phone: ${purchase.supplierPhone || 'N/A'}</div>
                <div style="color: var(--text-muted, #64748b);">Terms: <span style="background: rgba(37, 99, 235, 0.1); color: #2563eb; padding: 1px 6px; border-radius: 4px; font-weight: 600;">${purchase.supplierCreditTerms || 'Cash'}</span></div>
              </div>
            </div>

            <!-- Items Restocked Table -->
            <table class="erp-table" style="font-size: 0.8rem; margin-bottom: 1rem;">
              <thead>
                <tr>
                  <th style="width: 30px;">#</th>
                  <th>Product & SKU</th>
                  <th style="text-align: center; width: 90px;">Stock Change</th>
                  <th style="text-align: right; width: 100px;">Unit Cost</th>
                  <th style="text-align: right; width: 110px;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${(purchase.items || []).map((it, idx) => `
                  <tr>
                    <td>${idx + 1}</td>
                    <td>
                      <div style="font-weight: 700; color: var(--text, #0f172a);">${it.name}</div>
                      <div style="font-size: 0.7rem; color: var(--text-muted, #64748b); font-family: monospace;">SKU: ${it.sku || it.itemCode || 'N/A'}</div>
                    </td>
                    <td style="text-align: center;">
                      <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; background: rgba(16, 185, 129, 0.15); color: #059669; font-weight: 700; font-family: monospace;">
                        +${it.quantity} units
                      </span>
                    </td>
                    <td style="text-align: right; font-family: monospace;">Rs. ${(it.unitPrice || 0).toLocaleString()}</td>
                    <td style="text-align: right; font-family: monospace; font-weight: 800; color: var(--text, #0f172a);">Rs. ${((it.quantity || 1) * (it.unitPrice || 0)).toLocaleString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <!-- Grand Total Pill -->
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; background: rgba(37, 99, 235, 0.08); border: 1.5px solid rgba(37, 99, 235, 0.25); border-radius: 10px;">
              <div>
                <span style="font-weight: 700; color: #2563eb; font-size: 0.85rem;">Total Restocked:</span>
                <span style="margin-left: 6px; background: var(--card-bg, #ffffff); padding: 2px 8px; border-radius: 6px; font-weight: 800; color: #1d4ed8; font-size: 0.82rem;">${purchase.totalQty} Units</span>
              </div>
              <div style="font-size: 1.15rem; font-weight: 800; font-family: monospace; color: #1d4ed8;">
                Rs. ${(purchase.totalAmount || 0).toLocaleString()}
              </div>
            </div>
          </div>

          <div class="modal-footer" style="padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <button id="view-inventory-btn" class="erp-btn erp-btn-outline" style="gap: 0.4rem;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
              View in Inventory
            </button>
            <button id="done-receipt-btn" class="erp-btn erp-btn-primary" style="padding: 0.55rem 1.5rem;">
              Done & Record Next
            </button>
          </div>
        </div>
      </div>
    `;

    const close = () => { modalBox.innerHTML = ''; };
    modalBox.querySelector('#close-receipt-modal-btn').onclick = close;
    modalBox.querySelector('#done-receipt-btn').onclick = close;

    const viewInvBtn = modalBox.querySelector('#view-inventory-btn');
    if (viewInvBtn) {
      viewInvBtn.onclick = () => {
        close();
        if (window.switchTab) window.switchTab('inventory');
      };
    }
  }

  render();
}
