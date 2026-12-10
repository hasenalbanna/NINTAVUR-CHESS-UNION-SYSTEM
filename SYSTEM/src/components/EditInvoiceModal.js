// ==========================================================================
// TECH TRIBE SOLUTIONS - EDIT INVOICE MODAL
// Full Invoice Modification Engine (Items, Warranty, Customer, Financials & Stock)
// ==========================================================================

import { formatCurrency, showToast } from '../utils/helpers.js';

export function openEditInvoiceModal(order, store, onSaved = null) {
  const existing = document.getElementById('edit-invoice-modal-wrapper');
  if (existing) existing.remove();

  // Deep clone items so we can freely mutate during editing
  const initialItems = (order.items && order.items.length > 0)
    ? order.items.map(it => ({
        productId: it.productId || null,
        name: it.name || '',
        sku: it.sku || it.itemCode || '',
        warranty: (it.warranty !== undefined && it.warranty !== null && String(it.warranty).trim() !== '')
          ? String(it.warranty).trim()
          : '1 Year Warranty',
        unitPrice: Number(it.unitPrice) || 0,
        discountPrice: Number(it.discountPrice) || 0,
        quantity: Math.max(1, parseInt(it.quantity || 1, 10)),
        costPrice: Number(it.costPrice) || 0
      }))
    : [{
        productId: null,
        name: 'Standard Hardware / Service Item',
        sku: 'GEN-01',
        warranty: '1 Year Warranty',
        unitPrice: Number(order.grandTotal) || 0,
        discountPrice: 0,
        quantity: 1,
        costPrice: 0
      }];

  // Initial customer data
  const cust = order.customer || {};
  const standardTitles = ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.', 'Rev.', 'Company', 'M/s'];
  let customerTitle = cust.title !== undefined && cust.title !== null ? cust.title : '';
  let customerName = cust.name || 'Walk-in Customer';
  if (!customerTitle && customerTitle !== '') {
    for (const t of standardTitles) {
      if (customerName.startsWith(t + ' ')) {
        customerTitle = t;
        break;
      }
    }
  }
  const isCustomTitle = customerTitle && !standardTitles.includes(customerTitle);
  let customerPhone = cust.phone || '';
  let customerAddress = cust.address || '';

  // Initial financials
  const existingLineDiscounts = initialItems.reduce((s, it) => s + (it.discountPrice * it.quantity), 0);
  let specialDiscount = order.discount !== undefined
    ? Number(order.discount)
    : Math.max(0, Number(order.totalDiscount || 0) - existingLineDiscounts);
  let serviceCharges = Number(order.serviceCharges) || 0;
  let advancePayment = Number(order.advancePayment !== undefined ? order.advancePayment : (order.paymentStatus === 'Paid' ? order.grandTotal : 0));
  let paymentMethod = order.paymentMethod || 'Bank Transfer';
  let paymentStatus = order.paymentStatus || (advancePayment >= order.grandTotal ? 'Paid' : 'Partial / Balance Due');
  let cashier = order.cashier || 'Admin';
  let invoiceDate = (order.date ? order.date.slice(0, 10) : new Date().toISOString().slice(0, 10));
  let invoiceNumber = order.invoiceNumber || '';
  let notes = order.notes || '';

  let items = [...initialItems];

  const wrapper = document.createElement('div');
  wrapper.id = 'edit-invoice-modal-wrapper';
  wrapper.className = 'modal-backdrop';
  wrapper.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(11, 20, 40, 0.85);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    padding: 1rem;
  `;

  // Render modal structure
  wrapper.innerHTML = `
    <div class="edit-invoice-card" style="
      width: 96vw;
      max-width: 1100px;
      max-height: 94vh;
      background: #ffffff;
      color: #0f172a;
      border-radius: 16px;
      box-shadow: 0 25px 60px rgba(0,0,0,0.45);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      animation: editModalIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    ">
      <style>
        @keyframes editModalIn {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .edit-inv-input {
          width: 100%;
          padding: 8px 11px;
          border: 1.5px solid #cbd5e1;
          border-radius: 8px;
          font-size: 0.86rem;
          color: #0f172a;
          background: #ffffff;
          outline: none;
          box-sizing: border-box;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .edit-inv-input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37,99,235,0.12);
        }
        .edit-inv-label {
          display: block;
          font-size: 0.75rem;
          font-weight: 700;
          color: #475569;
          margin-bottom: 4px;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .edit-inv-table th {
          background: #f1f5f9;
          color: #334155;
          font-size: 0.74rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 9px 10px;
          border-bottom: 2px solid #e2e8f0;
          text-align: left;
        }
        .edit-inv-table td {
          padding: 8px 10px;
          border-bottom: 1px solid #f1f5f9;
          vertical-align: middle;
        }
        .edit-inv-table tr:hover td {
          background: #f8fafc;
        }
        .edit-inv-btn-primary {
          background: linear-gradient(135deg, #1d68f0 0%, #0b3cb8 100%);
          color: #ffffff;
          border: none;
          border-radius: 8px;
          padding: 9px 18px;
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 2px 8px rgba(29, 104, 240, 0.28);
          transition: all 0.15s ease;
        }
        .edit-inv-btn-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(29, 104, 240, 0.38);
        }
        .edit-inv-btn-secondary {
          background: #f1f5f9;
          color: #475569;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 8px 14px;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          transition: all 0.15s ease;
        }
        .edit-inv-btn-secondary:hover {
          background: #e2e8f0;
          color: #0f172a;
        }
      </style>

      <!-- Modal Header -->
      <div style="background: #0b1428; color: #ffffff; padding: 0.85rem 1.4rem; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; border-bottom: 1px solid rgba(255,255,255,0.12);">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <div style="width: 34px; height: 34px; border-radius: 8px; background: rgba(59, 130, 246, 0.2); border: 1px solid rgba(147, 197, 253, 0.3); display: flex; align-items: center; justify-content: center; color: #60a5fa;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
          </div>
          <div>
            <div style="font-size: 1.05rem; font-weight: 800; color: #ffffff; display: flex; align-items: center; gap: 8px;">
              Edit Invoice <span style="font-family: monospace; color: #60a5fa; font-weight: 800;">#${order.invoiceNumber}</span>
              <span id="edit-inv-status-pill" style="font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 6px; background: ${order.paymentStatus === 'Paid' ? '#10b981' : (order.paymentStatus === 'Refunded' ? '#ef4444' : '#f59e0b')}; color: #ffffff;">
                ${order.paymentStatus || 'Active'}
              </span>
            </div>
            <div style="font-size: 0.73rem; color: #94a3b8; margin-top: 1px;">
              Modify line items, custom warranty terms, customer details, discounts and payment allocations.
            </div>
          </div>
        </div>

        <button id="close-edit-invoice-modal-btn" style="background: rgba(255,255,255,0.1); border: none; color: #cbd5e1; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.25rem; line-height: 1; transition: all 0.15s ease;" title="Close modal">
          &times;
        </button>
      </div>

      <!-- Modal Body (Scrollable) -->
      <div style="padding: 1.25rem 1.4rem; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 1.25rem; background: #f8fafc;">
        
        <!-- SECTION 1: INVOICE META & CUSTOMER DETAILS -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1rem;">
          
          <!-- Box A: Invoice Meta -->
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
            <div style="font-size: 0.84rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 6px;">
              <span style="color: #2563eb;"></span> Invoice Information
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div>
                <label class="edit-inv-label">Invoice Number</label>
                <input type="text" id="edit-inv-number-input" class="edit-inv-input" value="${invoiceNumber}" style="font-family: monospace; font-weight: 700; color: #1e3a8a;" />
              </div>
              <div>
                <label class="edit-inv-label">Invoice Date</label>
                <input type="date" id="edit-inv-date-input" class="edit-inv-input" value="${invoiceDate}" />
              </div>
              <div>
                <label class="edit-inv-label">Cashier / Billed By</label>
                <input type="text" id="edit-inv-cashier-input" class="edit-inv-input" value="${cashier}" placeholder="Admin" />
              </div>
              <div>
                <label class="edit-inv-label">Category</label>
                <input type="text" id="edit-inv-category-input" class="edit-inv-input" value="${order.category || 'General'}" placeholder="General" />
              </div>
            </div>
          </div>

          <!-- Box B: Customer Profile -->
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
            <div style="font-size: 0.84rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 6px;">
              <span style="color: #059669;"></span> Customer Profile
            </div>
            <div style="display: flex; gap: 0.75rem; align-items: flex-end; margin-bottom: 0.75rem; flex-wrap: wrap;">
              <div style="min-width: 110px;">
                <label class="edit-inv-label">Title</label>
                <select id="edit-inv-cust-title" class="edit-inv-input" style="font-weight: 700; cursor: pointer;">
                  <option value="" ${customerTitle === '' ? 'selected' : ''}>None (Blank)</option>
                  <option value="Mr." ${customerTitle === 'Mr.' ? 'selected' : ''}>Mr.</option>
                  <option value="Mrs." ${customerTitle === 'Mrs.' ? 'selected' : ''}>Mrs.</option>
                  <option value="Ms." ${customerTitle === 'Ms.' ? 'selected' : ''}>Ms.</option>
                  <option value="Miss" ${customerTitle === 'Miss' ? 'selected' : ''}>Miss</option>
                  <option value="Dr." ${customerTitle === 'Dr.' ? 'selected' : ''}>Dr.</option>
                  <option value="Rev." ${customerTitle === 'Rev.' ? 'selected' : ''}>Rev.</option>
                  <option value="Company" ${customerTitle === 'Company' ? 'selected' : ''}>Company</option>
                  <option value="M/s" ${customerTitle === 'M/s' ? 'selected' : ''}>M/s</option>
                  <option value="__custom__" ${isCustomTitle ? 'selected' : ''}>Custom / Other...</option>
                </select>
              </div>
              <div id="edit-inv-cust-custom-title-col" style="${isCustomTitle ? 'display: block;' : 'display: none;'} min-width: 110px;">
                <label class="edit-inv-label">Custom Prefix</label>
                <input type="text" id="edit-inv-cust-custom-title" class="edit-inv-input" value="${isCustomTitle ? customerTitle : ''}" placeholder="Prefix..." style="font-weight: 700;" />
              </div>
              <div style="flex: 1; min-width: 170px;">
                <label class="edit-inv-label">Customer Name</label>
                <input type="text" id="edit-inv-cust-name" class="edit-inv-input" value="${customerName}" placeholder="Walk-in Customer" />
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div>
                <label class="edit-inv-label">Phone Number</label>
                <input type="text" id="edit-inv-cust-phone" class="edit-inv-input" value="${customerPhone}" placeholder="07XXXXXXXX" />
              </div>
              <div>
                <label class="edit-inv-label">Billing Address</label>
                <input type="text" id="edit-inv-cust-address" class="edit-inv-input" value="${customerAddress}" placeholder="Customer Address / City" />
              </div>
            </div>
          </div>

        </div>

        <!-- SECTION 2: LINE ITEMS EDITOR -->
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; flex-wrap: wrap; gap: 0.75rem;">
            <div>
              <div style="font-size: 0.88rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 6px;">
                <span style="color: #d97706;"></span> Invoice Line Items & Warranty terms
              </div>
              <div style="font-size: 0.73rem; color: #64748b; margin-top: 2px;">
                Add catalog products, set customized warranty text per line item, and adjust quantities/rates.
              </div>
            </div>

            <!-- Quick Add Controls -->
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <select id="edit-inv-product-catalog-picker" class="edit-inv-input" style="width: auto; min-width: 260px; max-width: 360px; font-size: 0.82rem; cursor: pointer;">
                <option value="">-- Add product from inventory catalog --</option>
                ${(store.products || []).map(p => `
                  <option value="${p.id}">
                    ${p.name} (${p.sku || 'No SKU'}) - Rs. ${(Number(p.sellingPrice) || 0).toLocaleString()} [Stock: ${p.stock ?? 0}]
                  </option>
                `).join('')}
              </select>
              <button id="edit-inv-add-catalog-item-btn" class="edit-inv-btn-secondary" type="button" style="background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; font-weight: 700;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                Add Catalog Product
              </button>
              <button id="edit-inv-add-custom-item-btn" class="edit-inv-btn-secondary" type="button" style="font-weight: 700;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                + Custom Line Item
              </button>
            </div>
          </div>

          <!-- Items Table -->
          <div style="overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 8px;">
            <table class="edit-inv-table" style="width: 100%; border-collapse: collapse; min-width: 860px;">
              <thead>
                <tr>
                  <th style="width: 32px; text-align: center;">#</th>
                  <th style="min-width: 220px;">Item Description</th>
                  <th style="width: 110px;">Code / SKU</th>
                  <th style="width: 145px;">Warranty Term</th>
                  <th style="width: 110px; text-align: right;">Unit Price (Rs.)</th>
                  <th style="width: 95px; text-align: right;">Disc. (Rs.)</th>
                  <th style="width: 75px; text-align: center;">Qty</th>
                  <th style="width: 110px; text-align: right;">Line Total (Rs.)</th>
                  <th style="width: 45px; text-align: center;"></th>
                </tr>
              </thead>
              <tbody id="edit-inv-items-tbody">
                <!-- Rendered dynamically -->
              </tbody>
            </table>
          </div>
        </div>

        <!-- SECTION 3: FINANCIAL RECONCILIATION & PAYMENT -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1rem;">
          
          <!-- Box A: Payment & Notes -->
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
            <div style="font-size: 0.84rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 6px;">
              <span style="color: #10b981;"></span> Payment & Status
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">
              <div>
                <label class="edit-inv-label">Payment Method</label>
                <select id="edit-inv-payment-method" class="edit-inv-input" style="cursor: pointer; font-weight: 600;">
                  <option value="Cash" ${paymentMethod === 'Cash' ? 'selected' : ''}>Cash</option>
                  <option value="Bank Transfer" ${paymentMethod === 'Bank Transfer' ? 'selected' : ''}>Bank Transfer</option>
                  <option value="Card" ${paymentMethod === 'Card' ? 'selected' : ''}>Card</option>
                  <option value="Cheque" ${paymentMethod === 'Cheque' ? 'selected' : ''}>Cheque</option>
                  <option value="Online" ${paymentMethod === 'Online' ? 'selected' : ''}>Online</option>
                </select>
              </div>

              <div>
                <label class="edit-inv-label">Payment Status</label>
                <select id="edit-inv-payment-status" class="edit-inv-input" style="cursor: pointer; font-weight: 700;">
                  <option value="Paid" ${paymentStatus === 'Paid' ? 'selected' : ''}>Paid in Full</option>
                  <option value="Partial / Balance Due" ${paymentStatus === 'Partial / Balance Due' || paymentStatus === 'Balance Due' ? 'selected' : ''}>Partial / Balance Due</option>
                  <option value="Refunded" ${paymentStatus === 'Refunded' ? 'selected' : ''}>Refunded</option>
                </select>
              </div>
            </div>

            <div style="margin-bottom: 0.75rem;">
              <label class="edit-inv-label">Advance / Paid Amount (Rs.)</label>
              <input type="number" step="0.01" min="0" id="edit-inv-advance-input" class="edit-inv-input" value="${advancePayment}" style="font-family: monospace; font-weight: 700; color: #047857;" />
            </div>

            <div>
              <label class="edit-inv-label">Invoice Notes / Terms / Serial Numbers</label>
              <textarea id="edit-inv-notes-input" class="edit-inv-input" rows="3" style="resize: vertical;" placeholder="Optional notes printed on invoice or customer memo...">${notes}</textarea>
            </div>
          </div>

          <!-- Box B: Live Financial Summary Breakdown -->
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04); display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="font-size: 0.84rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 6px;">
                <span style="color: #6366f1;"></span> Financial Breakdown
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.55rem; font-size: 0.84rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; color: #475569;">
                  <span>Items Gross Subtotal:</span>
                  <span id="edit-inv-calc-subtotal" style="font-family: monospace; font-weight: 700; color: #0f172a;">Rs. 0.00</span>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; color: #475569;">
                  <span>Line Items Discounts:</span>
                  <span id="edit-inv-calc-linedisc" style="font-family: monospace; font-weight: 700; color: #e11d48;">-Rs. 0.00</span>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem;">
                  <span style="color: #475569;">Special / Bill Discount (Rs.):</span>
                  <input type="number" step="0.01" min="0" id="edit-inv-special-discount-input" class="edit-inv-input" value="${specialDiscount}" style="width: 130px; text-align: right; font-family: monospace; font-weight: 700; color: #e11d48;" />
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem;">
                  <span style="color: #475569;">Service / Installation Charges (Rs.):</span>
                  <input type="number" step="0.01" min="0" id="edit-inv-service-charges-input" class="edit-inv-input" value="${serviceCharges}" style="width: 130px; text-align: right; font-family: monospace; font-weight: 700; color: #2563eb;" />
                </div>
              </div>
            </div>

            <!-- Totals highlight box -->
            <div style="margin-top: 1rem; padding: 0.85rem; background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.4rem;">
                <span style="font-size: 0.95rem; font-weight: 800; color: #0f172a;">Grand Total:</span>
                <span id="edit-inv-calc-grandtotal" style="font-size: 1.25rem; font-weight: 900; font-family: monospace; color: #1e3a8a;">Rs. 0.00</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: baseline; padding-top: 0.4rem; border-top: 1px solid #e2e8f0;">
                <span style="font-size: 0.86rem; font-weight: 700; color: #64748b;">Balance Due:</span>
                <span id="edit-inv-calc-balancedue" style="font-size: 1.05rem; font-weight: 800; font-family: monospace; color: #b45309;">Rs. 0.00</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      <!-- Modal Footer -->
      <div style="background: #ffffff; padding: 0.85rem 1.4rem; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; flex-shrink: 0;">
        <div style="font-size: 0.76rem; color: #64748b; display: flex; align-items: center; gap: 5px;">
          <span style="color: #059669; font-weight: 800;">Done</span>
          <span><b>Stock Delta Sync:</b> Returned old quantities and deducted new quantities will be automatically reconciled.</span>
        </div>

        <div style="display: flex; gap: 0.6rem; align-items: center;">
          <button id="edit-inv-cancel-btn" class="edit-inv-btn-secondary" type="button">
            Cancel
          </button>
          <button id="edit-inv-save-btn" class="edit-inv-btn-primary" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
            Save & Update Invoice
          </button>
        </div>
      </div>

    </div>
  `;

  document.body.appendChild(wrapper);

  // --- Dynamic Item Rendering & Calculation Logic ---
  const tbody = wrapper.querySelector('#edit-inv-items-tbody');
  const catalogSelect = wrapper.querySelector('#edit-inv-product-catalog-picker');
  const addCatalogBtn = wrapper.querySelector('#edit-inv-add-catalog-item-btn');
  const addCustomBtn = wrapper.querySelector('#edit-inv-add-custom-item-btn');

  const specialDiscountInp = wrapper.querySelector('#edit-inv-special-discount-input');
  const serviceChargesInp = wrapper.querySelector('#edit-inv-service-charges-input');
  const advancePaymentInp = wrapper.querySelector('#edit-inv-advance-input');
  const paymentStatusSelect = wrapper.querySelector('#edit-inv-payment-status');
  const paymentMethodSelect = wrapper.querySelector('#edit-inv-payment-method');

  const subtotalEl = wrapper.querySelector('#edit-inv-calc-subtotal');
  const lineDiscEl = wrapper.querySelector('#edit-inv-calc-linedisc');
  const grandTotalEl = wrapper.querySelector('#edit-inv-calc-grandtotal');
  const balanceDueEl = wrapper.querySelector('#edit-inv-calc-balancedue');
  const statusPillEl = wrapper.querySelector('#edit-inv-status-pill');

  function recalculateFinancials() {
    let subtotal = 0;
    let totalLineDiscounts = 0;

    items.forEach((it, idx) => {
      const uPrice = Math.max(0, Number(it.unitPrice) || 0);
      const dPrice = Math.max(0, Number(it.discountPrice) || 0);
      const qty = Math.max(1, parseInt(it.quantity || 1, 10));
      const lineTotal = Math.max(0, (uPrice - dPrice) * qty);

      subtotal += (uPrice * qty);
      totalLineDiscounts += (dPrice * qty);

      const rowLineTotalEl = wrapper.querySelector(`.edit-inv-row-total[data-idx="${idx}"]`);
      if (rowLineTotalEl) {
        rowLineTotalEl.textContent = `Rs. ${lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
    });

    const specDisc = Math.max(0, Number(specialDiscountInp.value) || 0);
    const servCharges = Math.max(0, Number(serviceChargesInp.value) || 0);
    const totalDiscount = totalLineDiscounts + specDisc;
    const grandTotal = Math.max(0, (subtotal - totalDiscount) + servCharges);

    let advance = Math.max(0, Number(advancePaymentInp.value) || 0);
    const curStatus = paymentStatusSelect.value;

    if (curStatus === 'Paid' && advance < grandTotal) {
      advance = grandTotal;
      advancePaymentInp.value = grandTotal;
    }

    const balanceDue = Math.max(0, grandTotal - advance);

    // Update summary labels
    subtotalEl.textContent = `Rs. ${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    lineDiscEl.textContent = `-Rs. ${totalLineDiscounts.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    grandTotalEl.textContent = `Rs. ${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    balanceDueEl.textContent = `Rs. ${balanceDue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Update status badge pill
    if (curStatus === 'Refunded') {
      statusPillEl.textContent = 'Refunded';
      statusPillEl.style.background = '#ef4444';
    } else if (balanceDue === 0) {
      statusPillEl.textContent = 'Paid';
      statusPillEl.style.background = '#10b981';
      if (curStatus !== 'Paid') paymentStatusSelect.value = 'Paid';
    } else {
      statusPillEl.textContent = 'Partial / Balance Due';
      statusPillEl.style.background = '#f59e0b';
      if (curStatus === 'Paid') paymentStatusSelect.value = 'Partial / Balance Due';
    }
  }

  function renderItemsTable() {
    if (items.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 2rem; color: #94a3b8; font-style: italic;">
            No items in invoice. Click "Add Catalog Product" or "+ Custom Line Item" above.
          </td>
        </tr>
      `;
      recalculateFinancials();
      return;
    }

    tbody.innerHTML = items.map((it, idx) => {
      const uPrice = Math.max(0, Number(it.unitPrice) || 0);
      const dPrice = Math.max(0, Number(it.discountPrice) || 0);
      const qty = Math.max(1, parseInt(it.quantity || 1, 10));
      const lineTotal = Math.max(0, (uPrice - dPrice) * qty);

      return `
        <tr data-idx="${idx}">
          <td style="text-align: center; color: #94a3b8; font-weight: 700; font-size: 0.8rem;">
            ${idx + 1}
          </td>
          <td>
            <input type="text" class="edit-inv-input item-input-name" data-idx="${idx}" value="${(it.name || '').replace(/"/g, '&quot;')}" placeholder="Item description" style="font-weight: 600;" />
          </td>
          <td>
            <input type="text" class="edit-inv-input item-input-sku" data-idx="${idx}" value="${(it.sku || '').replace(/"/g, '&quot;')}" placeholder="Code / SKU" style="font-family: monospace;" />
          </td>
          <td>
            <input type="text" class="edit-inv-input item-input-warranty" data-idx="${idx}" value="${(it.warranty || '1 Year Warranty').replace(/"/g, '&quot;')}" placeholder="e.g. 1 Year Warranty" style="font-weight: 500; color: #0284c7;" />
          </td>
          <td style="text-align: right;">
            <input type="number" step="0.01" min="0" class="edit-inv-input item-input-uprice" data-idx="${idx}" value="${uPrice}" style="text-align: right; font-family: monospace; font-weight: 600;" />
          </td>
          <td style="text-align: right;">
            <input type="number" step="0.01" min="0" class="edit-inv-input item-input-dprice" data-idx="${idx}" value="${dPrice}" style="text-align: right; font-family: monospace; color: #e11d48;" />
          </td>
          <td style="text-align: center;">
            <input type="number" step="1" min="1" class="edit-inv-input item-input-qty" data-idx="${idx}" value="${qty}" style="text-align: center; font-weight: 700;" />
          </td>
          <td style="text-align: right; font-family: monospace; font-weight: 800; font-size: 0.9rem; color: #0f172a;" class="edit-inv-row-total" data-idx="${idx}">
            Rs. ${lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td style="text-align: center;">
            <button class="edit-inv-remove-item-btn" data-idx="${idx}" type="button" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 4px; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; transition: all 0.15s ease;" title="Delete this line item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    attachItemRowEvents();
    recalculateFinancials();
  }

  function attachItemRowEvents() {
    tbody.querySelectorAll('.item-input-name').forEach(inp => {
      inp.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        if (items[idx]) items[idx].name = e.target.value;
      };
    });

    tbody.querySelectorAll('.item-input-sku').forEach(inp => {
      inp.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        if (items[idx]) items[idx].sku = e.target.value;
      };
    });

    tbody.querySelectorAll('.item-input-warranty').forEach(inp => {
      inp.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        if (items[idx]) items[idx].warranty = e.target.value;
      };
    });

    tbody.querySelectorAll('.item-input-uprice').forEach(inp => {
      inp.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        if (items[idx]) {
          items[idx].unitPrice = Number(e.target.value) || 0;
          recalculateFinancials();
        }
      };
    });

    tbody.querySelectorAll('.item-input-dprice').forEach(inp => {
      inp.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        if (items[idx]) {
          items[idx].discountPrice = Number(e.target.value) || 0;
          recalculateFinancials();
        }
      };
    });

    tbody.querySelectorAll('.item-input-qty').forEach(inp => {
      inp.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        if (items[idx]) {
          items[idx].quantity = Math.max(1, parseInt(e.target.value || 1, 10));
          recalculateFinancials();
        }
      };
    });

    tbody.querySelectorAll('.edit-inv-remove-item-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.idx);
        if (items.length <= 1) {
          if (!confirm('This is the only item in the invoice. Are you sure you want to remove it?')) return;
        }
        items.splice(idx, 1);
        renderItemsTable();
      };
    });
  }

  // --- Add Catalog Item Action ---
  addCatalogBtn.onclick = () => {
    const prodId = catalogSelect.value;
    if (!prodId) {
      showToast('Please select a product from the catalog dropdown first.', 'info');
      catalogSelect.focus();
      return;
    }
    const prod = (store.products || []).find(p => p.id === prodId);
    if (!prod) return;

    items.push({
      productId: prod.id,
      name: prod.name || 'Catalog Item',
      sku: prod.sku || prod.itemCode || '',
      warranty: (prod.warranty && String(prod.warranty).trim() !== '') ? prod.warranty.trim() : '1 Year Warranty',
      unitPrice: Number(prod.sellingPrice) || 0,
      discountPrice: 0,
      quantity: 1,
      costPrice: Number(prod.costPrice) || 0
    });

    renderItemsTable();
    catalogSelect.value = '';
    showToast(`Added "${prod.name}" to invoice.`, 'success');
  };

  // --- Add Custom Line Item Action ---
  addCustomBtn.onclick = () => {
    items.push({
      productId: null,
      name: '',
      sku: '',
      warranty: '1 Year Warranty',
      unitPrice: 0,
      discountPrice: 0,
      quantity: 1,
      costPrice: 0
    });
    renderItemsTable();

    // Auto-focus the new line item name
    setTimeout(() => {
      const inputs = tbody.querySelectorAll('.item-input-name');
      if (inputs.length > 0) inputs[inputs.length - 1].focus();
    }, 50);
  };

  // Financial inputs event listeners
  specialDiscountInp.oninput = recalculateFinancials;
  serviceChargesInp.oninput = recalculateFinancials;
  advancePaymentInp.oninput = recalculateFinancials;

  paymentStatusSelect.onchange = () => {
    if (paymentStatusSelect.value === 'Paid') {
      const specDisc = Math.max(0, Number(specialDiscountInp.value) || 0);
      const servCharges = Math.max(0, Number(serviceChargesInp.value) || 0);
      const subtotal = items.reduce((s, it) => s + ((Number(it.unitPrice) || 0) * (Number(it.quantity) || 1)), 0);
      const totalLineDiscounts = items.reduce((s, it) => s + ((Number(it.discountPrice) || 0) * (Number(it.quantity) || 1)), 0);
      const gTotal = Math.max(0, (subtotal - (totalLineDiscounts + specDisc)) + servCharges);
      advancePaymentInp.value = gTotal;
    }
    recalculateFinancials();
  };

  // Initial table render
  renderItemsTable();

  // --- Customer title custom toggle ---
  const invCustTitleSelect = wrapper.querySelector('#edit-inv-cust-title');
  const invCustCustomCol = wrapper.querySelector('#edit-inv-cust-custom-title-col');
  const invCustCustomInput = wrapper.querySelector('#edit-inv-cust-custom-title');
  if (invCustTitleSelect && invCustCustomCol) {
    invCustTitleSelect.onchange = () => {
      if (invCustTitleSelect.value === '__custom__') {
        invCustCustomCol.style.display = 'block';
        if (invCustCustomInput) invCustCustomInput.focus();
      } else {
        invCustCustomCol.style.display = 'none';
      }
    };
  }

  // --- Close modal handlers ---
  const closeModal = () => wrapper.remove();
  wrapper.querySelector('#close-edit-invoice-modal-btn').onclick = closeModal;
  wrapper.querySelector('#edit-inv-cancel-btn').onclick = closeModal;
  wrapper.onclick = (e) => {
    if (e.target === wrapper) closeModal();
  };

  // --- Save / Update Invoice Handler ---
  wrapper.querySelector('#edit-inv-save-btn').onclick = () => {
    const newInvNo = wrapper.querySelector('#edit-inv-number-input').value.trim();
    if (!newInvNo) {
      showToast('Please specify a valid Invoice Number.', 'error');
      wrapper.querySelector('#edit-inv-number-input').focus();
      return;
    }

    if (items.length === 0) {
      showToast('Invoice must have at least one line item.', 'error');
      return;
    }

    // Check if any items are missing a name
    const emptyNameIndex = items.findIndex(it => !it.name || !it.name.trim());
    if (emptyNameIndex !== -1) {
      showToast(`Item #${emptyNameIndex + 1} is missing a description/name.`, 'error');
      const inp = tbody.querySelectorAll('.item-input-name')[emptyNameIndex];
      if (inp) inp.focus();
      return;
    }

    let newCustTitle = invCustTitleSelect ? invCustTitleSelect.value.trim() : '';
    if (newCustTitle === '__custom__') {
      newCustTitle = invCustCustomInput ? invCustCustomInput.value.trim() : '';
    }
    const newCustName = wrapper.querySelector('#edit-inv-cust-name').value.trim() || 'Walk-in Customer';
    const newCustPhone = wrapper.querySelector('#edit-inv-cust-phone').value.trim();
    const newCustAddress = wrapper.querySelector('#edit-inv-cust-address').value.trim();
    const newCashier = wrapper.querySelector('#edit-inv-cashier-input').value.trim() || 'Admin';
    const newCategory = wrapper.querySelector('#edit-inv-category-input').value.trim() || order.category || 'General';
    const newDate = wrapper.querySelector('#edit-inv-date-input').value;
    const newNotes = wrapper.querySelector('#edit-inv-notes-input').value.trim();
    const newPaymentMethod = paymentMethodSelect.value;
    const newPaymentStatus = paymentStatusSelect.value;

    const specDisc = Math.max(0, Number(specialDiscountInp.value) || 0);
    const servCharges = Math.max(0, Number(serviceChargesInp.value) || 0);

    const subtotal = items.reduce((s, it) => s + ((Number(it.unitPrice) || 0) * (Number(it.quantity) || 1)), 0);
    const totalLineDiscounts = items.reduce((s, it) => s + ((Number(it.discountPrice) || 0) * (Number(it.quantity) || 1)), 0);
    const totalDiscount = totalLineDiscounts + specDisc;
    const grandTotal = Math.max(0, (subtotal - totalDiscount) + servCharges);

    const advanceInputVal = Math.max(0, Number(advancePaymentInp.value) || 0);
    let resolvedStatus = newPaymentStatus;
    let finalAdvance = advanceInputVal;
    let balanceDue = Math.max(0, grandTotal - advanceInputVal);

    if (newPaymentStatus === 'Paid') {
      resolvedStatus = 'Paid';
      finalAdvance = grandTotal;
      balanceDue = 0;
    } else if (resolvedStatus !== 'Refunded') {
      resolvedStatus = balanceDue === 0 ? 'Paid' : 'Partial / Balance Due';
    }

    // Format final items array
    const formattedItems = items.map(it => {
      const uPrice = Number(it.unitPrice) || 0;
      const dPrice = Number(it.discountPrice) || 0;
      const qty = Math.max(1, parseInt(it.quantity || 1, 10));
      const lineTotal = Math.max(0, (uPrice - dPrice) * qty);

      return {
        productId: it.productId || null,
        name: it.name.trim(),
        sku: (it.sku || '').trim(),
        itemCode: (it.sku || '').trim(),
        warranty: (it.warranty && String(it.warranty).trim() !== '') ? String(it.warranty).trim() : '1 Year Warranty',
        unitPrice: parseFloat(uPrice.toFixed(2)),
        discountPrice: parseFloat(dPrice.toFixed(2)),
        costPrice: parseFloat((Number(it.costPrice) || 0).toFixed(2)),
        quantity: qty,
        subtotal: parseFloat(lineTotal.toFixed(2))
      };
    });

    // Prepare complete updates payload
    const updates = {
      invoiceNumber: newInvNo,
      date: newDate ? `${newDate}T${(order.date && order.date.includes('T')) ? order.date.split('T')[1] : '12:00:00.000Z'}` : order.date,
      cashier: newCashier,
      category: newCategory,
      customer: {
        id: order.customer?.id || null,
        title: newCustTitle,
        name: newCustName,
        phone: newCustPhone,
        address: newCustAddress
      },
      items: formattedItems,
      subtotal: parseFloat(subtotal.toFixed(2)),
      discount: parseFloat(specDisc.toFixed(2)),
      totalDiscount: parseFloat(totalDiscount.toFixed(2)),
      serviceCharges: parseFloat(servCharges.toFixed(2)),
      grandTotal: parseFloat(grandTotal.toFixed(2)),
      advancePayment: parseFloat(finalAdvance.toFixed(2)),
      balancePayment: parseFloat(balanceDue.toFixed(2)),
      paymentMethod: newPaymentMethod,
      paymentStatus: resolvedStatus,
      notes: newNotes
    };

    // Execute state update with inventory and customer reconciliation
    const updatedOrder = store.updateOrder(order.id, updates);

    closeModal();

    if (onSaved) {
      onSaved(updatedOrder || order);
    } else {
      showToast(`Invoice #${newInvNo} updated successfully!`, 'success');
    }
  };
}
