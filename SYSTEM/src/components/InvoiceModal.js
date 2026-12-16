// ==========================================================================
// CCTV STOCK SYSTEM - EXACT EXCEL INVOICE GENERATOR & PRINT ENGINE (Sample.xlsx)
// ==========================================================================

import { formatCurrency, formatDate, showToast } from '../utils/helpers.js';
import { printHtmlDocument, exportAsPdf } from '../utils/printHelper.js';
import { getElemPos, renderCanvaSelectionOverlay, elemWrapperCss, DEFAULT_ELEMENT_REGISTRY, adjustElementLayer } from '../utils/canvasEngine.js';
import { openEditInvoiceModal } from './EditInvoiceModal.js';
import { getWhatsAppIconSvg, buildInvoiceWhatsAppMessage, buildQuotationWhatsAppMessage, dispatchWhatsApp } from '../utils/whatsappHelper.js';
import { sendSmsToStudent, buildStudentFeeWhatsAppAndSmsText } from '../utils/chessAcademyEngine.js';
import { getBetaTemplateElements, getLiveSettings, formatShortWarranty } from '../utils/betaTemplatesData.js';

export function openInvoiceModal(order, store, options = {}) {
  const existing = document.getElementById('invoice-modal-wrapper');
  if (existing) existing.remove();

  const allTemplates = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
  const allowedTemplates = store.getAllowedInvoiceTemplates ? store.getAllowedInvoiceTemplates() : allTemplates;
  const resolvedTpl = store.resolveOrderTemplate ? store.resolveOrderTemplate(order) : null;
  const officialTpl = allTemplates.find(t => 
    t && (
      t.name === 'TECH TRIBE OFFICIAL (Final)' ||
      t.id === 'tpl-tech-tribe-official-final' ||
      t.id === 'tpl-official-authentic-a4' ||
      t.name === 'Official Authentic A4 Print' ||
      (t.name && t.name.toLowerCase().includes('tech tribe official')) ||
      t.isOfficial
    )
  ) || allTemplates.find(t => t && (t.isBeta || t.id?.startsWith('beta_')));
  let activeTplId = options.templateId || (order.invoiceTemplate && order.invoiceTemplate !== 'default' && order.invoiceTemplate !== 'inherit' ? order.invoiceTemplate : null) || resolvedTpl?.id || officialTpl?.id || allTemplates[0]?.id;
  let activePaperSize = options.customizerOverrides?.paperSize || store.settings.invoiceCustomizer?.paperSize || 'a4_portrait';

  // Use strictly allowed templates chosen by admin
  const displayTemplates = [...allowedTemplates];
  if (!options.templateId && displayTemplates.length > 0 && !displayTemplates.some(t => t.id === activeTplId)) {
    activeTplId = displayTemplates[0].id;
  } else if (options.templateId && activeTplId && !displayTemplates.some(t => t.id === activeTplId)) {
    const actObj = allTemplates.find(t => t.id === activeTplId);
    if (actObj) displayTemplates.unshift(actObj);
  }

  const templateOptionsHtml = `
    <optgroup label="Available Invoice Templates">
      ${displayTemplates.map(t => `<option value="${t.id}" ${t.id === activeTplId ? 'selected' : ''}>${(t.isOfficial || t.id === 'tpl-official-authentic-a4' || (t.name || '').includes('Official')) ? '' : ''}${t.name}</option>`).join('')}
    </optgroup>
  `;

  const modalWrapper = document.createElement('div');
  modalWrapper.id = 'invoice-modal-wrapper';
  modalWrapper.className = 'modal-backdrop';
  modalWrapper.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(11, 20, 40, 0.85);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: ${options.zIndex || 100000};
    padding: 1rem;
  `;

  modalWrapper.innerHTML = `
    <div class="modal-content" style="width: 96vw; max-width: 1080px; max-height: 94vh; background: #ffffff; color: #000000; border-radius: 12px; box-shadow: 0 25px 50px rgba(0,0,0,0.45); display: flex; flex-direction: column; overflow: hidden;">
      
      <!-- Modal Header -->
      <div style="background: #0b1428; color: #ffffff; padding: 0.75rem 1.15rem; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; border-bottom: 1px solid rgba(255,255,255,0.12); flex-wrap: wrap; gap: 0.5rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <h3 style="font-size: 1.05rem; font-weight: 800; margin: 0; color: #ffffff; white-space: nowrap; display: flex; align-items: center; gap: 0.45rem;">
            ${options.isCustomizerPreview ? `Template View: ${allTemplates.find(t => t.id === activeTplId)?.name || 'Custom Invoice Layout'}` : `Invoice <span id="modal-header-inv-no" style="font-family: monospace; color: #60a5fa;">${order.invoiceNumber || 'Document'}</span>`}
            ${!options.isCustomizerPreview ? `
              <button id="modal-full-edit-inv-btn" class="erp-btn erp-btn-sm" style="padding: 2px 8px; font-size: 0.7rem; background: rgba(37,99,235,0.25); color: #93c5fd; border: 1px solid rgba(147,197,253,0.4); font-weight: 700; display: inline-flex; align-items: center; gap: 3px; border-radius: 4px; cursor: pointer;" title="Completely edit items, customer, warranty, and financials for this invoice">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                <span>Edit Invoice</span>
              </button>
              <button id="modal-edit-inv-no-btn" class="erp-btn erp-btn-sm" style="padding: 2px 7px; font-size: 0.7rem; background: rgba(255,255,255,0.15); color: #ffffff; border: 1px solid rgba(255,255,255,0.3); font-weight: 700; display: inline-flex; align-items: center; gap: 3px; border-radius: 4px; cursor: pointer;" title="Edit Invoice Number">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                <span>Edit #</span>
              </button>
            ` : ''}
          </h3>
          ${options.isCustomizerPreview ? `
            <span style="font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 4px; background: #2563eb; color: #ffffff; white-space: nowrap;">
              Print & Template Preview
            </span>
          ` : `
            <span style="font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 4px; background: ${order.balancePayment === 0 ? '#10b981' : '#f59e0b'}; color: #ffffff; white-space: nowrap;">
              ${order.paymentStatus || (order.balancePayment === 0 ? 'Paid' : 'Partial / Balance Due')}
            </span>
          `}
          <!-- Dynamic Invoice Template Picker -->
          <div style="display: flex; align-items: center; gap: 0.35rem; margin-left: 0.25rem;">
            <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 600;">Template:</span>
            <select id="modal-invoice-category-select" style="background: #1e293b; color: #ffffff; border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 3px 6px; font-size: 0.72rem; font-weight: 700; cursor: pointer; max-width: 160px;">
              ${templateOptionsHtml}
            </select>
          </div>

          <!-- Paper Size & Print Orientation Picker (A4, A5, Letter, POS) -->
          <div style="display: flex; align-items: center; gap: 0.35rem;">
            <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 600;">Paper:</span>
            <select id="modal-invoice-paper-select" style="background: #1e293b; color: #ffffff; border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 3px 6px; font-size: 0.72rem; font-weight: 700; cursor: pointer;">
              <option value="a4_portrait">A4 Portrait (210×297mm)</option>
              <option value="a4_landscape">A4 Landscape (297×210mm)</option>
              <option value="a5_portrait">A5 Portrait (148×210mm)</option>
              <option value="a5_landscape">A5 Landscape (210×148mm)</option>
              <option value="letter_portrait">Letter Portrait (8.5×11")</option>
              <option value="letter_landscape">Letter Landscape (11×8.5")</option>
              <option value="pos_80mm">POS 80mm Slip</option>
            </select>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0; margin-left: auto;">
          ${options.isCustomizerPreview ? `
            <button id="modal-back-to-editor-btn" class="erp-btn" style="gap: 0.35rem; padding: 0.4rem 0.85rem; font-size: 0.78rem; font-weight: 700; background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); cursor: pointer; border-radius: 6px; white-space: nowrap; display: flex; align-items: center;">
              âœï¸ Back to Editor
            </button>
          ` : `
            <button id="modal-customize-layout-btn" class="erp-btn" style="gap: 0.35rem; padding: 0.4rem 0.8rem; font-size: 0.78rem; font-weight: 700; background: #2563eb; color: #ffffff; border: none; cursor: pointer; border-radius: 6px; white-space: nowrap; display: flex; align-items: center;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              Customize Layout
            </button>
          `}
          <button id="modal-zoom-fit-btn" class="erp-btn" style="gap: 0.3rem; padding: 0.38rem 0.75rem; font-size: 0.78rem; font-weight: 700; background: rgba(255,255,255,0.15); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); border-radius: 6px; cursor: pointer; white-space: nowrap; display: flex; align-items: center;" title="Toggle Fit to Screen / 100% Size">
            <span>Fit Screen</span>
          </button>
          <button id="modal-whatsapp-share-btn" class="erp-btn" style="gap: 0.35rem; padding: 0.4rem 0.65rem; font-size: 0.8rem; font-weight: 700; background: #25D366; color: #ffffff; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(37,211,102,0.35); transition: transform 0.15s ease;" title="Send Bill to Customer via WhatsApp">
            ${getWhatsAppIconSvg(15, '#ffffff')}
          </button>
          <button id="modal-sms-share-btn" class="erp-btn" style="gap: 0.3rem; padding: 0.4rem 0.65rem; font-size: 0.78rem; font-weight: 700; background: #0284c7; color: #ffffff; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(2,132,199,0.35); transition: transform 0.15s ease;" title="Send SMS Receipt to Student/Parent">
            SMS
          </button>
          <button id="modal-direct-print-btn" class="erp-btn erp-btn-primary" style="gap: 0.4rem; padding: 0.4rem 0.95rem; font-size: 0.8rem; font-weight: 700; white-space: nowrap;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            Print / Export
          </button>
          <button id="close-invoice-modal-btn" style="background: #ef4444; color: #ffffff; border: none; width: 28px; height: 28px; border-radius: 6px; font-size: 1rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.15s ease;" title="Close Modal (Esc)">Close</button>
        </div>
      </div>


      <!-- Modal Body (Preview of the exact bill) -->
      <div class="invoice-modal-body" style="background: #475569; padding: 1.5rem; overflow: auto; flex: 1; display: flex; justify-content: center; -webkit-overflow-scrolling: touch;">
        <div id="modal-invoice-document" style="box-shadow: 0 10px 30px rgba(0,0,0,0.35); transition: transform 0.2s ease;">
          ${renderExactExcelInvoice(order, store, { templateId: activeTplId, customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize } })}
        </div>
      </div>

    </div>
  `;

  document.body.appendChild(modalWrapper);

  const catSelect = modalWrapper.querySelector('#modal-invoice-category-select');
  const paperSelect = modalWrapper.querySelector('#modal-invoice-paper-select');
  const docContainer = modalWrapper.querySelector('#modal-invoice-document');
  const customizeBtn = modalWrapper.querySelector('#modal-customize-layout-btn');
  const backBtn = modalWrapper.querySelector('#modal-back-to-editor-btn');
  const zoomFitBtn = modalWrapper.querySelector('#modal-zoom-fit-btn');

  let isFitMode = window.innerWidth <= 768;

  function applyDocumentZoom() {
    if (!docContainer) return;
    if (isFitMode && window.innerWidth <= 768) {
      const availWidth = window.innerWidth - 20;
      const targetWidth = activePaperSize.includes('landscape') ? 1123 : 794;
      const scale = Math.min(1, Math.max(0.35, availWidth / targetWidth));
      docContainer.style.transform = `scale(${scale})`;
      docContainer.style.transformOrigin = 'top center';
      const approxHeight = targetWidth * 1.414;
      docContainer.style.marginBottom = `-${Math.round((1 - scale) * approxHeight)}px`;
      if (zoomFitBtn) zoomFitBtn.innerHTML = '<span>100%</span>';
    } else {
      docContainer.style.transform = 'none';
      docContainer.style.marginBottom = '0';
      if (zoomFitBtn) zoomFitBtn.innerHTML = '<span>Fit Screen</span>';
    }
  }

  applyDocumentZoom();

  if (zoomFitBtn) {
    zoomFitBtn.onclick = () => {
      isFitMode = !isFitMode;
      applyDocumentZoom();
    };
  }

  const handleResize = () => {
    applyDocumentZoom();
  };
  window.addEventListener('resize', handleResize);

  if (customizeBtn) {
    customizeBtn.onclick = () => {
      window.removeEventListener('resize', handleResize);
      modalWrapper.remove();
      window.location.hash = '#/invoice_customizer_beta';
    };
  }

  if (backBtn) {
    backBtn.onclick = () => {
      window.removeEventListener('resize', handleResize);
      closeModal();
    };
  }

  if (paperSelect) {
    paperSelect.value = activePaperSize;
    paperSelect.onchange = (e) => {
      activePaperSize = e.target.value;
      if (order && store.updateOrder && !options.isCustomizerPreview) {
        store.updateOrder(order.id, { paperSize: activePaperSize });
      }
      docContainer.innerHTML = renderExactExcelInvoice(order, store, {
        templateId: activeTplId,
        customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize }
      });
    };
  }


  if (catSelect && docContainer) {
    catSelect.onchange = (e) => {
      activeTplId = e.target.value;
      if (order) order.invoiceTemplate = activeTplId;
      if (order && store.updateOrder && !options.isCustomizerPreview) {
        store.updateOrder(order.id, { invoiceTemplate: activeTplId });
      }
      docContainer.innerHTML = renderExactExcelInvoice(order, store, {
        templateId: activeTplId,
        customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize }
      });
    };
  }

  const closeModal = () => {
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', handleEsc);
    modalWrapper.remove();
  };

  const handleEsc = (e) => {
    if (e.key === 'Escape') closeModal();
  };

  window.addEventListener('keydown', handleEsc);
  modalWrapper.querySelector('#close-invoice-modal-btn').onclick = closeModal;
  modalWrapper.addEventListener('click', (e) => {
    if (e.target === modalWrapper) closeModal();
  });

  function openEditInvoiceNumberModal(ord) {
    const editBackdrop = document.createElement('div');
    editBackdrop.id = 'edit-inv-number-modal';
    editBackdrop.style.cssText = 'position: fixed; inset: 0; background: rgba(11,20,40,0.78); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 2100; padding: 1rem;';

    const currentNo = ord.invoiceNumber || '';
    const autoNumber = store.getNextInvoiceNumber ? store.getNextInvoiceNumber() : `IN-TS-${new Date().getFullYear()}-00001`;

    editBackdrop.innerHTML = `
      <div class="erp-card" style="width: 100%; max-width: 480px; background: #ffffff; padding: 1.5rem; border-radius: 12px; box-shadow: 0 25px 50px rgba(0,0,0,0.35); border: 1px solid #cbd5e1; animation: modalPop 0.15s ease-out;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid #e2e8f0;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="font-size: 1.25rem;"></span>
            <h3 style="font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0;">Edit Invoice Number</h3>
          </div>
          <button id="close-edit-inv-no-modal" style="background: none; border: none; font-size: 1.35rem; color: #94a3b8; cursor: pointer; padding: 2px 6px;">Close</button>
        </div>

        <div style="margin-bottom: 1.25rem;">
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem; margin-bottom: 1rem; font-size: 0.82rem; line-height: 1.5;">
            <div style="color: #64748b;">Customer: <strong style="color: #0f172a;">${ord.customer?.name || 'Customer'}</strong></div>
            <div style="color: #64748b;">Current Invoice #: <span style="font-family: monospace; font-weight: 800; color: #1d68f0;">${currentNo}</span></div>
          </div>

          <label style="font-size: 0.8rem; font-weight: 800; color: #1e293b; display: block; margin-bottom: 5px;">
            Official Invoice Number *
          </label>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <input type="text" id="custom-inv-no-input" class="erp-input" value="${currentNo}" 
              style="flex: 1; font-family: monospace; font-size: 1.05rem; font-weight: 800; color: #1d68f0; letter-spacing: 0.5px; padding: 0.55rem 0.75rem; border: 1.5px solid #93c5fd;" 
              placeholder="e.g. IN-TS-${new Date().getFullYear()}-00001" autocomplete="off" />
            <button type="button" id="btn-suggest-auto-inv-no" class="erp-btn erp-btn-sm" style="font-size: 0.72rem; padding: 0.55rem 0.75rem; background: #e0f2fe; color: #0284c7; border: 1px solid #bae6fd; font-weight: 700; white-space: nowrap;" title="Suggest next auto sequence">
              ↺ Next Auto
            </button>
          </div>
          <div style="font-size: 0.74rem; color: #64748b; margin-top: 6px; line-height: 1.4;">
            <b>Note:</b> This exact number will appear on all printed invoice sheets, customer ledger records, and reports.
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.6rem; border-top: 1px solid #e2e8f0; padding-top: 0.85rem;">
          <button type="button" id="cancel-edit-inv-no-modal" class="erp-btn erp-btn-outline" style="font-weight: 700;">Cancel</button>
          <button type="button" id="save-edit-inv-no-btn" class="erp-btn erp-btn-primary" style="font-weight: 800; padding: 0.5rem 1.4rem;">
            Save & Update
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(editBackdrop);

    const closeDialog = () => { editBackdrop.remove(); };
    editBackdrop.querySelector('#close-edit-inv-no-modal').onclick = closeDialog;
    editBackdrop.querySelector('#cancel-edit-inv-no-modal').onclick = closeDialog;

    const input = editBackdrop.querySelector('#custom-inv-no-input');
    const autoBtn = editBackdrop.querySelector('#btn-suggest-auto-inv-no');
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

    const saveBtn = editBackdrop.querySelector('#save-edit-inv-no-btn');
    if (saveBtn && input) {
      saveBtn.onclick = () => {
        const newNo = input.value.trim();
        if (!newNo) {
          showToast('Invoice number cannot be empty', 'warning');
          return;
        }
        if (newNo !== currentNo) {
          const duplicate = (store.orders || []).find(o => o.id !== ord.id && (o.invoiceNumber || '').toLowerCase() === newNo.toLowerCase());
          if (duplicate) {
            if (!confirm(`Warning: Invoice number "${newNo}" already exists for ${duplicate.customer?.name || 'another order'}. Proceed anyway?`)) {
              return;
            }
          }
          store.updateOrder(ord.id, { invoiceNumber: newNo });
          ord.invoiceNumber = newNo;
          order.invoiceNumber = newNo;

          const hdrNo = modalWrapper.querySelector('#modal-header-inv-no');
          if (hdrNo) hdrNo.textContent = newNo;

          const docEl = modalWrapper.querySelector('#modal-invoice-document');
          if (docEl) {
            docEl.innerHTML = renderExactExcelInvoice(ord, store, {
              templateId: activeTplId,
              customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize }
            });
          }

          showToast(`Invoice number successfully updated to ${newNo}!`, 'success');
        }
        closeDialog();
      };
    }
  }

  const editInvNoBtn = modalWrapper.querySelector('#modal-edit-inv-no-btn');
  if (editInvNoBtn) {
    editInvNoBtn.onclick = () => openEditInvoiceNumberModal(order);
  }

  const fullEditInvBtn = modalWrapper.querySelector('#modal-full-edit-inv-btn');
  if (fullEditInvBtn) {
    fullEditInvBtn.onclick = () => {
      openEditInvoiceModal(order, store, (updatedOrder) => {
        showToast(`Invoice #${updatedOrder.invoiceNumber} updated!`, 'success');
        openInvoiceModal(updatedOrder, store, options);
      });
    };
  }

  const waShareBtn = modalWrapper.querySelector('#modal-whatsapp-share-btn');
  if (waShareBtn) {
    waShareBtn.onclick = () => {
      const freshOrder = (store.orders || []).find(o => o.id === order.id) || order;
      const stu = (store.customers || []).find(c =>
        c.id === freshOrder.customerId ||
        (freshOrder.customer?.phone && (c.phone === freshOrder.customer.phone || c.whatsappPhone === freshOrder.customer.phone))
      );
      const targetPhone = stu?.whatsappPhone || stu?.parentPhone || stu?.phone || freshOrder.customer?.phone || '';
      executeExportPdf(freshOrder, store, {
        templateId: activeTplId,
        customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize }
      });
      dispatchWhatsApp({
        phone: targetPhone,
        text: buildInvoiceWhatsAppMessage(freshOrder, store),
        doc: freshOrder,
        store,
        isQuotation: false
      });
      showToast('PDF downloaded with student name & invoice # — attach it in the WhatsApp chat!', 'info', 4500);
    };
  }

  const smsShareBtn = modalWrapper.querySelector('#modal-sms-share-btn');
  if (smsShareBtn) {
    smsShareBtn.onclick = () => {
      const freshOrder = (store.orders || []).find(o => o.id === order.id) || order;
      const stu = (store.customers || []).find(c =>
        c.id === freshOrder.customerId ||
        (freshOrder.customer?.phone && (c.phone === freshOrder.customer.phone || c.whatsappNumber === freshOrder.customer.phone))
      ) || freshOrder.customer || {};
      const msg = buildStudentFeeWhatsAppAndSmsText(stu, freshOrder, store);
      const res = sendSmsToStudent(stu, msg);
      if (res?.ok) {
        showToast('SMS Receipt composer opened!', 'success');
      } else {
        showToast(res?.error || 'No phone number found for SMS receipt.', 'warning');
      }
    };
  }

  const invPrintBtn = modalWrapper.querySelector('#modal-direct-print-btn');
  if (invPrintBtn) {
    invPrintBtn.onclick = () => {
      if (invPrintBtn.getAttribute('data-printing') === 'true') return;
      invPrintBtn.setAttribute('data-printing', 'true');
      invPrintBtn.style.opacity = '0.65';
      setTimeout(() => {
        invPrintBtn.removeAttribute('data-printing');
        invPrintBtn.style.opacity = '1';
      }, 1200);

      const freshOrder = (store.orders || []).find(o => o.id === order.id) || order;
      executePrint(freshOrder, store, {
        templateId: activeTplId,
        customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize }
      });
    };
  }
}

export function openQuotationModal(quote, store, options = {}) {
  const existing = document.getElementById('quotation-modal-wrapper') || document.getElementById('invoice-modal-wrapper');
  if (existing) existing.remove();

  const allTemplates = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
  const resolvedTpl = store.resolveQuotationTemplate ? store.resolveQuotationTemplate(quote) : (store.resolveOrderTemplate ? store.resolveOrderTemplate(quote) : null);
  const officialTpl = allTemplates.find(t => 
    t && (
      t.name === 'TECH TRIBE OFFICIAL (Final)' ||
      t.id === 'tpl-tech-tribe-official-final' ||
      t.id === 'tpl-official-authentic-a4' ||
      t.name === 'Official Authentic A4 Print' ||
      (t.name && t.name.toLowerCase().includes('tech tribe official')) ||
      t.isOfficial
    )
  ) || allTemplates.find(t => t && (t.isBeta || t.id?.startsWith('beta_')));
  const configuredQuoteTplId = store.settings?.quotationTemplate || store.settings?.defaultQuotationTemplate;
  let activeTplId = options.templateId || quote.quotationTemplate || configuredQuoteTplId || quote.invoiceTemplate || (resolvedTpl && resolvedTpl.id !== 'tpl-sys-classic-navy' ? resolvedTpl.id : (officialTpl?.id || allTemplates[0]?.id));
  let activePaperSize = options.customizerOverrides?.paperSize || store.settings.invoiceCustomizer?.paperSize || 'a4_portrait';

  const modalWrapper = document.createElement('div');
  modalWrapper.id = 'quotation-modal-wrapper';
  modalWrapper.className = 'modal-backdrop';
  modalWrapper.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(11, 20, 40, 0.85);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: ${options.zIndex || 100000};
    padding: 1rem;
  `;

  let isFitMode = window.innerWidth <= 768;

  function renderContent() {
    const allowedTemplates = store.getAllowedQuotationTemplates ? store.getAllowedQuotationTemplates() : allTemplates;
    const displayTemplates = [...allowedTemplates];
    if (!options.templateId && displayTemplates.length > 0 && !displayTemplates.some(t => t.id === activeTplId)) {
      activeTplId = displayTemplates[0].id;
    } else if (options.templateId && activeTplId && !displayTemplates.some(t => t.id === activeTplId)) {
      const actObj = allTemplates.find(t => t.id === activeTplId);
      if (actObj) displayTemplates.unshift(actObj);
    }

    const standardTemplates = displayTemplates.filter(t => !t.isBeta && !t.id?.startsWith('beta_'));
    const betaTemplates = displayTemplates.filter(t => t.isBeta || t.id?.startsWith('beta_'));

    const templateOptionsHtml = `
      ${standardTemplates.length > 0 ? `
      <optgroup label="Standard Templates">
        ${standardTemplates.map(t => `<option value="${t.id}" ${t.id === activeTplId ? 'selected' : ''}>${t.name}</option>`).join('')}
      </optgroup>
      ` : ''}
      ${betaTemplates.length > 0 ? `
      <optgroup label="Canva Pro (Beta) Templates">
        ${betaTemplates.map(t => `<option value="${t.id}" ${t.id === activeTplId ? 'selected' : ''}>${t.name}</option>`).join('')}
      </optgroup>
      ` : ''}
    `;

    modalWrapper.innerHTML = `
      <div class="modal-content" style="width: 96vw; max-width: 1080px; max-height: 94vh; background: #ffffff; color: #000000; border-radius: 12px; box-shadow: 0 25px 50px rgba(0,0,0,0.45); display: flex; flex-direction: column; overflow: hidden;">
        
        <!-- Modal Header -->
        <div style="background: #0b1428; color: #ffffff; padding: 0.75rem 1.15rem; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; border-bottom: 1px solid rgba(255,255,255,0.12); flex-wrap: wrap; gap: 0.5rem;" class="no-print">
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <h3 style="font-size: 1.05rem; font-weight: 800; margin: 0; color: #ffffff; white-space: nowrap; display: flex; align-items: center; gap: 0.45rem;">
              <span>Quotation:</span>
            </h3>

            <!-- Quotation Number Input & Save Button -->
            <div style="display: flex; align-items: center; gap: 0.35rem; background: rgba(255,255,255,0.08); padding: 3px 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.2);">
              <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Quote #:</span>
              <input type="text" id="modal-quote-no-input" value="${quote.quotationNumber || ''}" style="background: #0f172a; color: #60a5fa; border: 1.5px solid #3b82f6; border-radius: 4px; padding: 3px 8px; font-family: monospace; font-size: 0.85rem; font-weight: 800; width: 145px;" placeholder="e.g. QT-TS-2026-00001" title="Type to change quotation number" />
              <button id="modal-save-quote-no-btn" class="erp-btn erp-btn-sm" style="padding: 3px 8px; font-size: 0.72rem; background: #2563eb; color: #ffffff; border: none; font-weight: 700; border-radius: 4px; cursor: pointer;" title="Save new quotation number everywhere in database">
                Save #
              </button>
            </div>

            <!-- Edit Terms & Validity button -->
            <button id="modal-edit-quote-terms-btn" class="erp-btn erp-btn-sm" style="padding: 3px 8px; font-size: 0.72rem; background: rgba(239,68,68,0.25); color: #fca5a5; border: 1px solid rgba(248,113,113,0.45); font-weight: 700; display: inline-flex; align-items: center; gap: 3px; border-radius: 4px; cursor: pointer;" title="Edit Terms & Validity text">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              <span>Edit Terms</span>
            </button>

            <!-- Dynamic Category/Template Selector -->
            <div style="display: flex; align-items: center; gap: 0.35rem; margin-left: 0.25rem;">
              <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 600;">Template:</span>
              <select id="modal-quote-template-select" style="background: #1e293b; color: #ffffff; border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 3px 6px; font-size: 0.72rem; font-weight: 700; cursor: pointer; max-width: 155px;">
                ${templateOptionsHtml}
              </select>
            </div>

            <!-- Paper Size Selector -->
            <div style="display: flex; align-items: center; gap: 0.35rem;">
              <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 600;">Paper:</span>
              <select id="modal-quote-paper-select" style="background: #1e293b; color: #ffffff; border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 3px 6px; font-size: 0.72rem; font-weight: 700; cursor: pointer;">
                <option value="a4_portrait" ${activePaperSize === 'a4_portrait' ? 'selected' : ''}>A4 Portrait (210×297mm)</option>
                <option value="a4_landscape" ${activePaperSize === 'a4_landscape' ? 'selected' : ''}>A4 Landscape (297×210mm)</option>
                <option value="a5_portrait" ${activePaperSize === 'a5_portrait' ? 'selected' : ''}>A5 Portrait (148×210mm)</option>
                <option value="a5_landscape" ${activePaperSize === 'a5_landscape' ? 'selected' : ''}>A5 Landscape (210×148mm)</option>
                <option value="letter_portrait" ${activePaperSize === 'letter_portrait' ? 'selected' : ''}>Letter Portrait (8.5×11")</option>
                <option value="letter_landscape" ${activePaperSize === 'letter_landscape' ? 'selected' : ''}>Letter Landscape (11×8.5")</option>
                <option value="pos_80mm" ${activePaperSize === 'pos_80mm' ? 'selected' : ''}>POS 80mm Slip</option>
              </select>
            </div>
          </div>

          <!-- Actions -->
          <div style="display: flex; align-items: center; gap: 0.45rem;">
            <button id="modal-quote-customize-btn" class="erp-btn" style="gap: 0.35rem; padding: 0.4rem 0.8rem; font-size: 0.78rem; font-weight: 700; background: #2563eb; color: #ffffff; border: none; cursor: pointer; border-radius: 6px; white-space: nowrap; display: flex; align-items: center;" title="Open Canva Studio Designer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              Customize Layout
            </button>
            <button id="modal-quote-zoom-fit-btn" class="erp-btn" style="gap: 0.3rem; padding: 0.38rem 0.75rem; font-size: 0.78rem; font-weight: 700; background: rgba(255,255,255,0.15); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); border-radius: 6px; cursor: pointer; white-space: nowrap; display: flex; align-items: center;" title="Toggle Fit to Screen / 100% Size">
              <span>Fit Screen</span>
            </button>
            <button id="modal-quote-whatsapp-share-btn" class="erp-btn" style="gap: 0.35rem; padding: 0.4rem 0.65rem; font-size: 0.8rem; font-weight: 700; background: #25D366; color: #ffffff; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(37,211,102,0.35); transition: transform 0.15s ease;" title="Send Quotation to Customer via WhatsApp">
              ${getWhatsAppIconSvg(15, '#ffffff')}
            </button>
            <button id="modal-quote-direct-print-btn" class="erp-btn erp-btn-primary" style="gap: 0.4rem; padding: 0.4rem 1.15rem; font-size: 0.8rem; font-weight: 700; white-space: nowrap;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              Print / Export
            </button>
            <button id="close-quotation-modal-btn" style="background: #ef4444; color: #ffffff; border: none; width: 28px; height: 28px; border-radius: 6px; font-size: 1rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.15s ease;" title="Close Modal (Esc)">Close</button>
          </div>
        </div>

        <!-- Inline Validity & Terms Quick Editor (hidden unless Edit Terms is clicked) -->
        <div id="modal-quote-validity-bar" class="no-print" style="display: none; background: #1e293b; border-bottom: 1px solid rgba(255,255,255,0.15); padding: 0.55rem 1.15rem; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
          <span style="font-size: 0.74rem; font-weight: 700; color: #cbd5e1; white-space: nowrap;">Valid For / Validity Text:</span>
          <input type="text" id="modal-quote-validity-input" value="${(quote.terms || 'Price valid for 30 days. 50% advance on confirmation.').replace(/"/g, '&quot;')}" style="flex: 1; min-width: 240px; background: #0f172a; color: #ffffff; border: 1px solid #475569; border-radius: 5px; padding: 4px 8px; font-size: 0.8rem;" placeholder="e.g. Valid for 30 days..." />
          <button type="button" id="modal-quote-validity-bold" class="erp-btn erp-btn-sm" data-bold="${(quote.termsBold !== undefined ? !!quote.termsBold : (store?.settings?.quoteValidityBold !== undefined ? !!store.settings.quoteValidityBold : true)) ? '1' : '0'}" style="padding: 4px 10px; font-size: 0.78rem; font-weight: 900; border-radius: 5px; cursor: pointer; background: ${(quote.termsBold !== undefined ? !!quote.termsBold : (store?.settings?.quoteValidityBold !== undefined ? !!store.settings.quoteValidityBold : true)) ? '#2563eb' : '#334155'}; color: #ffffff; border: 1px solid rgba(255,255,255,0.2);" title="Toggle Bold">B</button>
          <label style="display: inline-flex; align-items: center; gap: 4px; font-size: 0.72rem; color: #cbd5e1; cursor: pointer;" title="Text Color">
            <span>Color</span>
            <input type="color" id="modal-quote-validity-color" value="${quote.termsColor || store?.settings?.quoteValidityColor || '#c8161d'}" style="width: 28px; height: 26px; padding: 0; border: 1px solid #475569; border-radius: 4px; background: transparent; cursor: pointer;" />
          </label>
          <button type="button" id="modal-quote-validity-save" class="erp-btn erp-btn-sm" style="padding: 4px 12px; font-size: 0.75rem; font-weight: 700; background: #10b981; color: #ffffff; border: none; border-radius: 5px; cursor: pointer;">Save</button>
          <button type="button" id="modal-quote-validity-cancel" class="erp-btn erp-btn-sm" style="padding: 4px 10px; font-size: 0.75rem; font-weight: 600; background: transparent; color: #94a3b8; border: 1px solid #475569; border-radius: 5px; cursor: pointer;">Cancel</button>
        </div>

        <!-- Modal Body (Preview of exact quotation sheet) -->
        <div class="quotation-modal-body" style="background: #475569; padding: 1.5rem; overflow: auto; flex: 1; display: flex; justify-content: center; -webkit-overflow-scrolling: touch;">
          <div id="modal-quotation-document" style="box-shadow: 0 10px 30px rgba(0,0,0,0.35); transition: transform 0.2s ease;">
            ${renderExactExcelInvoice(quote, store, { isQuotation: true, templateId: activeTplId, customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize } })}
          </div>
        </div>
      </div>
    `;

    attachListeners();
  }

  function attachListeners() {
    const noInput = modalWrapper.querySelector('#modal-quote-no-input');
    const saveNoBtn = modalWrapper.querySelector('#modal-save-quote-no-btn');
    const handleSaveQuoteNo = () => {
      const newNo = (noInput?.value || '').trim();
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
        showToast(`Quotation number updated to ${newNo} and saved everywhere!`, 'success');
        const doc = modalWrapper.querySelector('#modal-quotation-document');
        if (doc) {
          doc.innerHTML = renderExactExcelInvoice(quote, store, { isQuotation: true, templateId: activeTplId, customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize } });
        }
        if (options.onUpdate) options.onUpdate(quote);
      } else {
        showToast(`Quotation number is already ${newNo}`, 'info');
      }
    };
    if (saveNoBtn) saveNoBtn.onclick = handleSaveQuoteNo;
    if (noInput) {
      noInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSaveQuoteNo();
        }
      };
    }

    const editTermsBtn = modalWrapper.querySelector('#modal-edit-quote-terms-btn');
    const validityBar = modalWrapper.querySelector('#modal-quote-validity-bar');
    const validityInput = modalWrapper.querySelector('#modal-quote-validity-input');
    const validityBoldBtn = modalWrapper.querySelector('#modal-quote-validity-bold');
    const validityColorInput = modalWrapper.querySelector('#modal-quote-validity-color');
    const validitySaveBtn = modalWrapper.querySelector('#modal-quote-validity-save');
    const validityCancelBtn = modalWrapper.querySelector('#modal-quote-validity-cancel');

    if (editTermsBtn && validityBar) {
      editTermsBtn.onclick = () => {
        const isHidden = validityBar.style.display === 'none' || !validityBar.style.display;
        validityBar.style.display = isHidden ? 'flex' : 'none';
        if (isHidden && validityInput) {
          validityInput.value = quote.terms || 'Price valid for 30 days. 50% advance on confirmation.';
          validityInput.focus();
        }
      };
    }
    if (validityBoldBtn) {
      validityBoldBtn.onclick = () => {
        const nextBold = validityBoldBtn.dataset.bold !== '1';
        validityBoldBtn.dataset.bold = nextBold ? '1' : '0';
        validityBoldBtn.style.background = nextBold ? '#2563eb' : '#334155';
      };
    }
    if (validityCancelBtn && validityBar) {
      validityCancelBtn.onclick = () => {
        validityBar.style.display = 'none';
      };
    }
    if (validitySaveBtn && validityBar) {
      validitySaveBtn.onclick = () => {
        const trimmed = (validityInput?.value || '').trim();
        if (!trimmed) {
          showToast('Validity text cannot be empty', 'warning');
          return;
        }
        const isBold = validityBoldBtn ? validityBoldBtn.dataset.bold === '1' : true;
        const chosenColor = validityColorInput?.value || '#c8161d';
        store.updateQuotation(quote.id, { terms: trimmed, termsBold: isBold, termsColor: chosenColor });
        if (store.updateSettings) {
          store.updateSettings({ quoteValidityBold: isBold, quoteValidityColor: chosenColor });
        }
        quote.terms = trimmed;
        quote.termsBold = isBold;
        quote.termsColor = chosenColor;
        validityBar.style.display = 'none';
        showToast('Validity & style updated!', 'success');
        const doc = modalWrapper.querySelector('#modal-quotation-document');
        if (doc) {
          doc.innerHTML = renderExactExcelInvoice(quote, store, { isQuotation: true, templateId: activeTplId, customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize } });
        }
        if (options.onUpdate) options.onUpdate(quote);
      };
    }

    const tplSelect = modalWrapper.querySelector('#modal-quote-template-select');
    const quoteCustBtn = modalWrapper.querySelector('#modal-quote-customize-btn');
    if (quoteCustBtn) {
      quoteCustBtn.onclick = () => {
        modalWrapper.remove();
        window.location.hash = '#/invoice_customizer_beta';
      };
    }

    if (tplSelect) {
      tplSelect.onchange = (e) => {
        activeTplId = e.target.value;
        if (quote) quote.invoiceTemplate = activeTplId;
        if (quote && store.updateQuotation && !options.isCustomizerPreview) {
          store.updateQuotation(quote.id, { invoiceTemplate: activeTplId });
        }
        const doc = modalWrapper.querySelector('#modal-quotation-document');
        if (doc) doc.innerHTML = renderExactExcelInvoice(quote, store, { isQuotation: true, templateId: activeTplId, customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize } });
      };
    }

    const paperSelect = modalWrapper.querySelector('#modal-quote-paper-select');
    if (paperSelect) {
      paperSelect.onchange = (e) => {
        activePaperSize = e.target.value;
        const doc = modalWrapper.querySelector('#modal-quotation-document');
        if (doc) doc.innerHTML = renderExactExcelInvoice(quote, store, { isQuotation: true, templateId: activeTplId, customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize } });
      };
    }

    const zoomFitBtn = modalWrapper.querySelector('#modal-quote-zoom-fit-btn');
    const applyFit = () => {
      const doc = modalWrapper.querySelector('#modal-quotation-document');
      if (!doc) return;
      if (isFitMode) {
        const bodyW = modalWrapper.querySelector('.quotation-modal-body').clientWidth - 48;
        const docW = doc.scrollWidth || 794;
        const scale = Math.min(1, Math.max(0.35, bodyW / docW));
        doc.style.transform = `scale(${scale})`;
        doc.style.transformOrigin = 'top center';
        if (zoomFitBtn) zoomFitBtn.innerHTML = '<span>100% Size</span>';
      } else {
        doc.style.transform = 'none';
        if (zoomFitBtn) zoomFitBtn.innerHTML = '<span>Fit Screen</span>';
      }
    };
    if (zoomFitBtn) {
      zoomFitBtn.onclick = () => {
        isFitMode = !isFitMode;
        applyFit();
      };
    }
    applyFit();

    const quoteWaBtn = modalWrapper.querySelector('#modal-quote-whatsapp-share-btn');
    if (quoteWaBtn) {
      quoteWaBtn.onclick = () => {
        const freshQuote = (store.quotations || []).find(q => q.id === quote.id) || quote;
        dispatchWhatsApp({
          phone: freshQuote.customer?.phone,
          text: buildQuotationWhatsAppMessage(freshQuote, store),
          doc: freshQuote,
          store,
          isQuotation: true
        });
      };
    }

    const printBtn = modalWrapper.querySelector('#modal-quote-direct-print-btn');
    if (printBtn) {
      printBtn.onclick = () => {
        if (printBtn.getAttribute('data-printing') === 'true') return;
        printBtn.setAttribute('data-printing', 'true');
        printBtn.style.opacity = '0.65';
        setTimeout(() => {
          printBtn.removeAttribute('data-printing');
          printBtn.style.opacity = '1';
        }, 1200);

        const freshQuote = (store.quotations || []).find(q => q.id === quote.id) || quote;
        executePrint(freshQuote, store, {
          isQuotation: true,
          templateId: activeTplId,
          customizerOverrides: { ...(options.customizerOverrides || {}), paperSize: activePaperSize }
        });
      };
    }

    const closeBtn = modalWrapper.querySelector('#close-quotation-modal-btn');
    const close = () => {
      modalWrapper.remove();
      document.removeEventListener('keydown', handleEsc);
      if (options.onClose) options.onClose();
    };
    if (closeBtn) closeBtn.onclick = close;
    modalWrapper.onclick = (e) => {
      if (e.target === modalWrapper) close();
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handleEsc);
  }

  document.body.appendChild(modalWrapper);
  renderContent();
}

// Render Canva Pro (Beta) Invoices with dynamic order data, real items table, and live settings
export function renderBetaInvoiceHtml(order, store, activeTemplate, options = {}) {
  const isQuotation = !!options.isQuotation || (!order.invoiceNumber && !!order.quotationNumber);
  const templateName = activeTemplate?.betaTemplateName || activeTemplate?.name || 'sample';

  // 1. Resolve exact canvas elements (Prioritize active custom design from Canva Studio, then custom templates, then fallback)
  let rawElements = null;

  // Customizer overrides take precedence if provided
  if (Array.isArray(options.canvasElements) && options.canvasElements.length > 0) {
    rawElements = JSON.parse(JSON.stringify(options.canvasElements));
  } else if (Array.isArray(options.customizerOverrides?.canvasElements) && options.customizerOverrides.canvasElements.length > 0) {
    rawElements = JSON.parse(JSON.stringify(options.customizerOverrides.canvasElements));
  }

  const isNoSealVariant = /no\s*seal|no\s*stamp|without\s*seal|without\s*stamp|no\s*sig|clean/i.test(templateName || '') || 
                          /no\s*seal|no\s*stamp|without\s*seal|without\s*stamp|no\s*sig|clean/i.test(options.templateId || '');

  const activeBetaName = store?.settings?.activeBetaTemplate || localStorage.getItem('inv-design-tpl') || 'sample';
  const isPrimaryOfficial = !isNoSealVariant && !templateName.toLowerCase().includes('copy') && (
    templateName === 'sample' ||
    templateName === 'Sample' ||
    templateName === 'TECH TRIBE OFFICIAL (Final)' ||
    templateName === 'TECH TRIBE OFFICIAL' ||
    templateName === 'Official Authentic A4 Print' ||
    templateName === 'Official A4 Print' ||
    templateName === 'Official A4 Print (Authentic)' ||
    templateName.replace(/[^a-z0-9]/gi, '').toLowerCase() === 'techtribeofficial' ||
    activeTemplate?.id === 'tpl-tech-tribe-official-final' ||
    activeTemplate?.id === 'tpl-official-authentic-a4'
  );

  const isActiveBetaOfficial = !activeBetaName.toLowerCase().includes('copy') && (
    activeBetaName === 'sample' ||
    activeBetaName === 'Sample' ||
    activeBetaName === 'TECH TRIBE OFFICIAL (Final)' ||
    activeBetaName === 'TECH TRIBE OFFICIAL' ||
    activeBetaName === 'Official Authentic A4 Print' ||
    activeBetaName === 'Official A4 Print' ||
    activeBetaName === 'Official A4 Print (Authentic)' ||
    activeBetaName.replace(/[^a-z0-9]/gi, '').toLowerCase() === 'techtribeofficial'
  );

  const isMatchingTemplate = templateName && activeBetaName && (
    templateName.toLowerCase() === activeBetaName.toLowerCase() ||
    (isPrimaryOfficial && isActiveBetaOfficial)
  );

  // 1. If currently being edited or active in Canva Studio, prioritize the live edited design!
  if (!rawElements && (isMatchingTemplate || options.isCustomizerPreview)) {
    const rawLocalTime = Number(localStorage.getItem('inv-design-time') || 0);
    const storeDesignTime = Number(store?.settings?.activeBetaDesignUpdatedAt || 0);
    const localTplName = localStorage.getItem('inv-design-tpl');
    const storeTplName = store?.settings?.activeBetaTemplate;
    const isOfficialAlias = (name) => isPrimaryOfficial && (
      name === 'Official Authentic A4 Print' ||
      name === 'Official A4 Print' ||
      name === 'Official A4 Print (Authentic)' ||
      name === 'TECH TRIBE OFFICIAL (Final)' ||
      name === 'TECH TRIBE OFFICIAL' ||
      name === 'sample' ||
      name === 'Sample'
    );
    const isLocalTplMatching = options.isCustomizerPreview || localTplName === templateName || isOfficialAlias(localTplName);
    const isStoreTplMatching = options.isCustomizerPreview || storeTplName === templateName || isOfficialAlias(storeTplName);

    let localCandidate = null;
    try {
      const s = localStorage.getItem('inv-design');
      if (s && isLocalTplMatching) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localCandidate = parsed;
        }
      }
    } catch (_) {}

    const storeCandidate = (isStoreTplMatching && store?.settings?.activeBetaDesign && Array.isArray(store.settings.activeBetaDesign) && store.settings.activeBetaDesign.length > 0)
      ? store.settings.activeBetaDesign
      : null;

    let activeDesignCandidate = null;
    if (localCandidate && rawLocalTime >= storeDesignTime) {
      activeDesignCandidate = localCandidate;
    } else if (storeCandidate) {
      activeDesignCandidate = storeCandidate;
    } else if (localCandidate) {
      activeDesignCandidate = localCandidate;
    }

    if (activeDesignCandidate) {
      rawElements = JSON.parse(JSON.stringify(activeDesignCandidate));
    }
  }

  // 2. Look up this specific template's own saved canvas elements from store or local custom templates
  if (!rawElements) {
    const cleanKey = (templateName || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
    const isOfficialEntry = (n) => isPrimaryOfficial && (
      n === 'Official Authentic A4 Print' ||
      n === 'Official A4 Print' ||
      n === 'Official A4 Print (Authentic)' ||
      n === 'TECH TRIBE OFFICIAL (Final)' ||
      n === 'TECH TRIBE OFFICIAL' ||
      n === 'sample' ||
      n === 'Sample'
    );
    if (store?.settings?.betaInvoiceTemplates) {
      const bStore = store.settings.betaInvoiceTemplates;
      const k = Object.keys(bStore).find(n => n === templateName || n.replace(/[^a-z0-9]/gi, '').toLowerCase() === cleanKey || isOfficialEntry(n));
      if (k && Array.isArray(bStore[k]) && bStore[k].length > 0) {
        rawElements = JSON.parse(JSON.stringify(bStore[k]));
      }
    }
    if (!rawElements) {
      try {
        const localCustom = JSON.parse(localStorage.getItem('inv-custom-templates') || '{}');
        const k = Object.keys(localCustom).find(n => n === templateName || n.replace(/[^a-z0-9]/gi, '').toLowerCase() === cleanKey || isOfficialEntry(n));
        if (k && Array.isArray(localCustom[k]) && localCustom[k].length > 0) {
          rawElements = JSON.parse(JSON.stringify(localCustom[k]));
        }
      } catch (_) {}
    }
    if (!rawElements && Array.isArray(activeTemplate?.config?.canvasElements) && activeTemplate.config.canvasElements.length > 0) {
      rawElements = JSON.parse(JSON.stringify(activeTemplate.config.canvasElements));
    }
  }

  // 3. Fallback for primary official template: only use activeBetaDesign if the active template IS the official template!
  if (!rawElements && isPrimaryOfficial) {
    if (isActiveBetaOfficial && store?.settings?.activeBetaDesign && Array.isArray(store.settings.activeBetaDesign) && store.settings.activeBetaDesign.length > 0) {
      rawElements = JSON.parse(JSON.stringify(store.settings.activeBetaDesign));
    }
  }

  if (!rawElements) {
    rawElements = getBetaTemplateElements(templateName, store);
  }

  const ls = getLiveSettings(store);

  const docTypeUpper = isQuotation ? 'QUOTATION' : 'INVOICE';
  const docNumber = isQuotation ? (order.quotationNumber || 'QT-DRAFT') : (order.invoiceNumber || 'INV-DRAFT');
  const rawDate = order.createdAt || order.date || new Date();
  let cleanDocDate = '';
  try {
    const d = (rawDate instanceof Date) ? rawDate : (rawDate?.toDate ? rawDate.toDate() : new Date(rawDate));
    if (!isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      cleanDocDate = `${dd}/${mm}/${yyyy}`;
    }
  } catch (_) {}
  const docDate = cleanDocDate || formatDate(rawDate);

  const cx = order.customer || {};
  const cxName = cx.name || 'Walk-in Customer';
  const cxPhone = cx.phone || cx.tel || cx.telephone || cx.mobile || '';
  const cxAddr = cx.address || '';
  const customerLines = [
    cxName,
    cxAddr,
    cxPhone
  ].filter(Boolean).join('\n');

  const items = Array.isArray(order.items) && order.items.length > 0 ? order.items : [];
  const lineDiscountsSum = items.reduce((sum, it) => {
    const itDisc = Number(it.discountPrice !== undefined ? it.discountPrice : (it.discount !== undefined ? it.discount : 0));
    const itQty = Number(it.quantity !== undefined ? it.quantity : (it.qty !== undefined ? it.qty : 1));
    return sum + (itDisc * itQty);
  }, 0);
  const grossSubtotal = items.reduce((sum, it) => {
    const u = Number(it.unitPrice !== undefined ? it.unitPrice : (it.price !== undefined ? it.price : 0));
    const q = Number(it.quantity !== undefined ? it.quantity : (it.qty !== undefined ? it.qty : 1));
    return sum + (u * q);
  }, 0);
  const subtotal = Number(order.subtotal !== undefined ? order.subtotal : (grossSubtotal > 0 ? grossSubtotal : items.reduce((sum, it) => sum + (Number(it.total || it.amount) || 0), 0)));
  const specialDisc = Number(order.discount !== undefined ? order.discount : (order.specialDiscount || 0));
  const discount = Number(
    order.totalDiscount !== undefined 
      ? order.totalDiscount 
      : (order.discountTotal !== undefined 
          ? order.discountTotal 
          : (lineDiscountsSum + specialDisc))
  );
  const serviceCharge = Number(order.serviceCharge !== undefined ? order.serviceCharge : (order.serviceCharges !== undefined ? order.serviceCharges : (order.transportCharge || 0)));
  const grandTotal = Number(order.grandTotal !== undefined ? order.grandTotal : (order.total !== undefined ? order.total : Math.max(0, subtotal - discount + serviceCharge)));
  const advance = Number(order.advancePayment !== undefined ? order.advancePayment : (order.advance !== undefined ? order.advance : (order.paidAmount || 0)));
  const balance = Number(order.balancePayment !== undefined ? order.balancePayment : (order.balance !== undefined ? order.balance : Math.max(0, grandTotal - advance)));

  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const CP = {
    tri: 'polygon(50% 0,100% 100%,0 100%)',
    star: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)'
  };

  function formatElementFontSize(el, defaultUnitVal) {
    if (!el) return defaultUnitVal || '12px';
    const s = (el.size !== undefined && el.size !== null && el.size !== '')
      ? el.size
      : ((el.fontSize !== undefined && el.fontSize !== null && el.fontSize !== '') ? el.fontSize : null);
    if (s !== null) {
      if (typeof s === 'string') {
        const trimmed = s.trim();
        if (trimmed.endsWith('px') || trimmed.endsWith('pt') || trimmed.endsWith('rem') || trimmed.endsWith('em')) return trimmed;
        const num = parseFloat(trimmed);
        if (!isNaN(num)) return `${num}px`;
        return trimmed;
      }
      if (typeof s === 'number') {
        return `${s}px`;
      }
    }
    return defaultUnitVal || '12px';
  }

  function resolveElementFontWeight(el, defaultWeight = 400) {
    if (!el) return defaultWeight;
    const b = el.bold !== undefined ? el.bold : (el.fontWeight !== undefined ? el.fontWeight : el.weight);
    if (b === 1 || b === '1' || b === true || b === 'true' || b === 'bold' || b === '700' || b === '800' || b === '900' || b >= 700) {
      return 700;
    }
    if (b === 0 || b === '0' || b === false || b === 'false' || b === 'normal' || b === '400') {
      return 400;
    }
    return defaultWeight;
  }

  function resolveElementFontFamily(el, defaultFont = 'inherit') {
    if (!el) return defaultFont;
    return el.font || el.fontFamily || defaultFont;
  }

  function buildDynamicItemsTable(originalHtml, items, tableEl, storeRef) {
    if (!originalHtml) return '';
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = originalHtml;
    const thead = tempDiv.querySelector('thead');

    const tblFontSize = formatElementFontSize(tableEl, '9pt');
    const tblFontFamily = tableEl?.font || 'Arial, Helvetica, sans-serif';
    const tblHeaderBg = storeRef?.settings?.invoiceCustomizer?.tableHeaderBg || '#dbeafe';

    // Auto-update or ensure War. heading, Discount Amount heading, and light blue styling in thead
    if (thead) {
      const ths = Array.from(thead.querySelectorAll('th'));
      ths.forEach(th => {
        const txt = th.textContent.trim();
        if (txt === 'Warr' || txt.includes('Warranty') || txt === 'War') {
          th.textContent = 'War.';
        }
        if (th.innerHTML.includes('Discount Price')) {
          th.innerHTML = th.innerHTML.replace(/Discount\s*Price/gi, 'Discount Amount');
        }
        if (/Sub\s*Total/i.test(th.textContent || '') || txt === 'Amount (LKR)' || txt === 'Amount') {
          th.innerHTML = th.innerHTML.includes('Sub')
            ? th.innerHTML.replace(/Sub\s*Total/gi, 'Line Total')
            : 'Line Total (LKR)';
        }
      });

      // If missing War. column but has Unit Price and Discount Amount / Price, insert it
      const hasWarCol = ths.some(th => th.textContent.includes('War'));
      const unitIdx = ths.findIndex(th => th.textContent.includes('Unit Price'));
      if (!hasWarCol && unitIdx !== -1) {
        const warTh = document.createElement('th');
        warTh.textContent = 'War.';
        ths[unitIdx].after(warTh);
      }

      // Apply light border & header background to the header row & cells
      const trHead = thead.querySelector('tr');
      if (trHead) {
        trHead.style.background = tblHeaderBg;
        if (tableEl?.headerHeight) {
          trHead.style.height = `${tableEl.headerHeight}px`;
        }
      }

      // Check for custom dragged column widths from tableEl or originalHtml thead / colgroup
      const colgroupCols = Array.from(tempDiv.querySelectorAll('colgroup col'));
      const capturedWidths = (Array.isArray(tableEl?.colWidths) && tableEl.colWidths.length > 0)
        ? tableEl.colWidths
        : (colgroupCols.length > 0
            ? colgroupCols.map(c => c.style.width || '')
            : ths.map(th => th.style.width || ''));
      const hasCustomColWidths = !!tableEl?.customTableWidths || capturedWidths.some(w => w && w.trim() !== '');

      const isDarkHdr = tableEl?.styleVariant === 'academy_bill' || tblHeaderBg === '#0f172a' || tblHeaderBg === '#111827' || tblHeaderBg === '#000000';
      const allThs = Array.from(thead.querySelectorAll('th'));
      allThs.forEach((th, idx) => {
        th.style.border = isDarkHdr ? '1px solid #0f172a' : '1px solid #93c5fd';
        th.style.background = isDarkHdr ? '#0f172a' : tblHeaderBg;
        th.style.color = isDarkHdr ? '#ffffff' : '#000000';
        th.style.fontWeight = '900';
        th.style.fontFamily = tblFontFamily;
        th.style.fontSize = tblFontSize;
        th.style.verticalAlign = 'middle';
        th.style.lineHeight = '1.2';
        th.style.textAlign = 'center';

        const customW = capturedWidths[idx];
        if (hasCustomColWidths && customW) {
          th.style.width = customW;
        } else {
          const txt = th.textContent.trim();
          if (txt === 'No' || txt === '#' || txt === 'SL.') th.style.width = '7%';
          else if (txt.includes('Description') || txt.includes('DESCRIPTION') || txt.includes('FEE / COACHING')) th.style.width = '45%';
          else if (txt.includes('FEE PERIOD') || txt.includes('Period')) th.style.width = '18%';
          else if (txt.includes('Unit Price') || txt.includes('UNIT PRICE')) th.style.width = '14%';
          else if (txt === 'War.' || txt === 'Warr') { th.textContent = 'War.'; th.style.width = '8%'; }
          else if (txt.includes('Discount') || txt.includes('DISCOUNT') || txt.includes('WAIVER')) th.style.width = '13%';
          else if (txt.includes('Qty') || txt.includes('QTY')) th.style.width = '8%';
          else if (txt.includes('Line Total') || txt.includes('Sub Total') || txt.includes('Amount') || txt.includes('AMOUNT') || txt.includes('TOTAL')) { th.style.width = '17%'; }
        }
      });

      // Synchronize colgroup for 100% strict column width enforcement across browsers & print iframe
      let colgroup = tempDiv.querySelector('colgroup');
      if (!colgroup) {
        colgroup = document.createElement('colgroup');
        const tbl = tempDiv.querySelector('table');
        if (tbl) tbl.insertBefore(colgroup, tbl.firstChild);
      }
      if (colgroup) {
        colgroup.innerHTML = allThs.map(th => `<col style="width:${th.style.width || 'auto'};">`).join('');
      }
    }

    const isAcademyBill = tableEl?.styleVariant === 'academy_bill' || tblHeaderBg === '#0f172a' || tblHeaderBg === '#111827';
    const isFeeReceipt5Col = isAcademyBill || (thead ? thead.textContent.includes('FEE PERIOD') : originalHtml.includes('FEE PERIOD'));
    const hasWar = !isFeeReceipt5Col && !isAcademyBill && (thead ? thead.textContent.includes('War') : (originalHtml.includes('War.') || originalHtml.includes('Warr')));
    const is6Col = !isFeeReceipt5Col && (isAcademyBill || (!hasWar && (originalHtml.includes('Discount Amount') || originalHtml.includes('Discount Price') || originalHtml.includes('Unit Price') || originalHtml.includes('LKR') || originalHtml.includes('DISCOUNT'))));

    // Preserve dragged row height if set, defaulting to 23px (or 28px for Academy Bill)
    let customRowHeight = tableEl?.rowHeight;
    if (!customRowHeight) {
      const existingTr = tempDiv.querySelector('tbody tr');
      if (existingTr && existingTr.style.height) {
        customRowHeight = existingTr.style.height;
      }
    }
    const finalRowHeight = customRowHeight || (isAcademyBill ? '28px' : '23px');

    const baseRowPx = parseFloat(finalRowHeight) || (isAcademyBill ? 28 : 23);
    const parseFontPx = (fs) => {
      const n = parseFloat(fs) || 10;
      const s = String(fs || '');
      if (s.includes('pt')) return n * 1.333;
      if (s.includes('em') || s.includes('rem')) return n * 15;
      return n;
    };
    const estimateItemRowSlots = (text, colWidthPx = 310, fontSizeCss = tblFontSize) => {
      const raw = String(text || '').trim();
      if (!raw) return 1;
      const fPx = parseFontPx(fontSizeCss);
      const charsPerLine = Math.max(22, Math.floor((colWidthPx - 12) / (fPx * 0.56)));
      const lines = raw.split(/\r?\n/).reduce((sum, part) => {
        const len = part.trim().length;
        return sum + Math.max(1, Math.ceil(len / charsPerLine));
      }, 0);
      return Math.max(1, Math.min(5, lines));
    };

    const descTh = allThs.find(th => {
      const t = th.textContent.trim();
      return t.includes('Description') || t.includes('DESCRIPTION') || t.includes('FEE / COACHING');
    });
    const descWidthStr = descTh?.style?.width || '45%';
    const descColWidthPx = descWidthStr.includes('%')
      ? (parseFloat(descWidthStr) / 100) * 710
      : (parseFloat(descWidthStr) || 310);

    const cellStyle = isAcademyBill
      ? `border-bottom:1px solid #4ade80;padding:0 6px;height:${finalRowHeight};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:${tblFontSize};font-family:${tblFontFamily};color:#0f172a;line-height:1.25;vertical-align:middle;`
      : `border:1px solid #c9d3e6;padding:0 4px;height:${finalRowHeight};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:${tblFontSize};font-family:${tblFontFamily};color:#000000;line-height:1.2;background:#ffffff;vertical-align:middle;`;

    const descWrapStyle = isAcademyBill
      ? `border-bottom:1px solid #4ade80;padding:3px 6px;white-space:normal;word-break:break-word;overflow-wrap:anywhere;font-size:${tblFontSize};font-family:${tblFontFamily};color:#0f172a;line-height:1.22;vertical-align:middle;`
      : `border:1px solid #c9d3e6;padding:2px 5px;white-space:normal;word-break:break-word;overflow-wrap:anywhere;font-size:${tblFontSize};font-family:${tblFontFamily};color:#000000;line-height:1.2;background:#ffffff;vertical-align:middle;`;

    let tbodyHtml = '';
    const minRows = Number(storeRef?.settings?.invoiceCustomizer?.rowsPerPage || (isAcademyBill ? 8 : 15));
    let usedSlots = 0;

    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      const rowBg = isAcademyBill ? (idx % 2 === 1 ? 'background:#f8f2f4;' : 'background:#ffffff;') : '';
      const name = it.name || it.description || it.title || 'Item';
      const serial = it.serialNo ? ` [S/N: ${it.serialNo}]` : '';
      const fullDesc = `${name}${serial}`;
      const slots = estimateItemRowSlots(fullDesc, descColWidthPx, tblFontSize);
      const mergedHeight = `${Math.round(baseRowPx * slots)}px`;
      const rowCellStyle = slots > 1 ? cellStyle.replace(`height:${finalRowHeight};`, `height:${mergedHeight};`) : cellStyle;
      const descCellStyle = slots > 1 ? `${descWrapStyle}height:${mergedHeight};` : cellStyle;
      usedSlots += slots;

      const unitPrice = Number(it.unitPrice !== undefined ? it.unitPrice : (it.price !== undefined ? it.price : 0));
      const itDiscount = Number(it.discountPrice !== undefined ? it.discountPrice : (it.discount !== undefined ? it.discount : 0));
      const qty = Number(it.quantity !== undefined ? it.quantity : (it.qty !== undefined ? it.qty : 1));
      const effectiveUnit = Math.max(0, unitPrice - itDiscount);
      const lineTotal = Number(it.subtotal !== undefined ? it.subtotal : (it.total !== undefined ? it.total : (it.amount !== undefined ? it.amount : (effectiveUnit * qty))));
      const warStr = formatShortWarranty ? formatShortWarranty(it.warranty, name) : (it.warranty || '-');

      if (isFeeReceipt5Col) {
        const feePeriod = it.month || it.feePeriod || order?.customer?.equipment || (order?.date ? String(order.date).slice(0, 7) : 'Monthly');
        tbodyHtml += `<tr style="height:${mergedHeight};${rowBg}">
          <td style="${rowCellStyle}text-align:center;">${idx + 1}</td>
          <td style="${descCellStyle}text-align:left;font-weight:600;">${name}</td>
          <td style="${rowCellStyle}text-align:center;">${feePeriod}</td>
          <td style="${rowCellStyle}text-align:right;${itDiscount > 0 ? 'color:#dc2626;font-weight:700;' : ''}">${itDiscount > 0 ? fmtNum(itDiscount) : '-'}</td>
          <td style="${rowCellStyle}text-align:right;font-weight:700;">${fmtNum(lineTotal)}</td>
        </tr>`;
      } else if (hasWar) {
        tbodyHtml += `<tr style="height:${mergedHeight};${rowBg}">
          <td style="${rowCellStyle}text-align:center;">${idx + 1}</td>
          <td style="${descCellStyle}text-align:left;">${fullDesc}</td>
          <td style="${rowCellStyle}text-align:right;">${fmtNum(unitPrice)}</td>
          <td style="${rowCellStyle}text-align:center;font-weight:600;">${warStr}</td>
          <td style="${rowCellStyle}text-align:right;${itDiscount > 0 ? 'color:#dc2626;font-weight:700;' : ''}">${itDiscount > 0 ? fmtNum(itDiscount) : '-'}</td>
          <td style="${rowCellStyle}text-align:center;">${qty}</td>
          <td style="${rowCellStyle}text-align:right;">${fmtNum(lineTotal)}</td>
        </tr>`;
      } else if (is6Col) {
        tbodyHtml += `<tr style="height:${mergedHeight};${rowBg}">
          <td style="${rowCellStyle}text-align:center;">${idx + 1}</td>
          <td style="${descCellStyle}text-align:left;">${fullDesc}</td>
          <td style="${rowCellStyle}text-align:right;">${fmtNum(unitPrice)}</td>
          <td style="${rowCellStyle}text-align:right;${itDiscount > 0 ? 'color:#dc2626;font-weight:700;' : ''}">${itDiscount > 0 ? fmtNum(itDiscount) : '-'}</td>
          <td style="${rowCellStyle}text-align:center;">${qty}</td>
          <td style="${rowCellStyle}text-align:right;font-weight:700;">${fmtNum(lineTotal)}</td>
        </tr>`;
      } else {
        tbodyHtml += `<tr style="height:${mergedHeight};${rowBg}">
          <td style="${rowCellStyle}text-align:center;">${idx + 1}</td>
          <td style="${descCellStyle}text-align:left;">${fullDesc}</td>
          <td style="${rowCellStyle}text-align:right;">${fmtNum(unitPrice)}</td>
          <td style="${rowCellStyle}text-align:center;">${qty}</td>
          <td style="${rowCellStyle}text-align:right;">${fmtNum(lineTotal)}</td>
        </tr>`;
      }
    }

    const remainingEmptyRows = Math.max(0, minRows - usedSlots);
    for (let eIdx = 0; eIdx < remainingEmptyRows; eIdx++) {
      if (isFeeReceipt5Col) {
        tbodyHtml += `<tr style="height:${finalRowHeight};">
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:left;">&nbsp;</td>
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
        </tr>`;
      } else if (hasWar) {
        tbodyHtml += `<tr style="height:${finalRowHeight};">
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:left;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
        </tr>`;
      } else if (is6Col) {
        tbodyHtml += `<tr style="height:${finalRowHeight};">
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:left;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
        </tr>`;
      } else {
        tbodyHtml += `<tr style="height:${finalRowHeight};">
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:left;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
          <td style="${cellStyle}text-align:center;">&nbsp;</td>
          <td style="${cellStyle}text-align:right;">&nbsp;</td>
        </tr>`;
      }
    }

    const tableTag = tempDiv.querySelector('table');
    if (tableTag) {
      tableTag.style.fontSize = tblFontSize;
      tableTag.style.fontFamily = tblFontFamily;
      tableTag.style.color = '#000000';
      tableTag.style.tableLayout = 'fixed';
      tableTag.style.width = '100%';
      tableTag.style.borderCollapse = 'collapse';
    }

    const tbody = tempDiv.querySelector('tbody');
    const finalColgroup = tempDiv.querySelector('colgroup');
    if (tbody) {
      tbody.innerHTML = tbodyHtml;
      return tempDiv.innerHTML;
    } else if (thead) {
      return `<table style="font-size:${tblFontSize};border-collapse:collapse;table-layout:fixed;width:100%;color:#000000;font-family:${tblFontFamily};">
        ${finalColgroup ? finalColgroup.outerHTML : ''}
        ${thead.outerHTML}
        <tbody>${tbodyHtml}</tbody>
      </table>`;
    }

    return tempDiv.innerHTML;
  }

  // 1. Safety filter: remove any stray bank text element mistakenly placed in top half (y < 700)
  rawElements = rawElements.filter(e => {
    if (e.type === 'text' && e.y < 700) {
      const t = (e.text || '').toLowerCase();
      if ((t.includes('bank details') || t.includes('bank account') || (t.includes('bank') && (t.includes('account') || t.includes('payee') || t.includes('ceylon')))) && !t.includes('branch')) {
        return false;
      }
    }
    return true;
  });

  // 2. Customer container deduplication: if a combined BILLED TO element exists, remove any stray overlapping separate elements
  const isCustomerTextElement = (e) => {
    if (e.type !== 'text') return false;
    const t = (e.text || '').trim();
    if (t.includes('ARTIFICIAL INTELLIGENCE') || t.includes('DIGITAL SOLUTIONS') || t.includes('POWERED WITH') || t.includes('ENHANCED POWER')) return false;
    if (t.includes('INVOICE NUMBER') || t.includes('QUOTATION NUMBER') || t.includes('REG NO') || t.includes('IN-TS-') || t.includes('QT-TS-')) return false;
    if (t.startsWith('BILLED TO') || t.includes('BILLED TO')) return true;
    if (t.includes('Oshada') || t.includes('Kasun') || t.includes('Walk-in')) return true;
    if (e.y >= 140 && e.y <= 330 && e.x >= 300 && e.x <= 780) return true;
    return false;
  };

  const cxTextElements = rawElements.filter(isCustomerTextElement);
  const hasCombinedCx = cxTextElements.some(e => (e.text || '').startsWith('BILLED TO:\n'));

  if (hasCombinedCx) {
    rawElements = rawElements.filter(e => {
      if (isCustomerTextElement(e)) {
        return (e.text || '').startsWith('BILLED TO:\n');
      }
      return true;
    });
  } else if (cxTextElements.length > 2) {
    let keptLabel = false;
    let keptBody = false;
    rawElements = rawElements.filter(e => {
      if (isCustomerTextElement(e)) {
        const t = (e.text || '').trim();
        if (t === 'BILLED TO:' || t === 'BILLED TO') {
          if (keptLabel) return false;
          keptLabel = true;
          return true;
        } else {
          if (keptBody) return false;
          keptBody = true;
          return true;
        }
      }
      return true;
    });
  }

  // 3. Meta Number Box deduplication: Remove any separate background rect in the meta number area (x: 20..100, y: 200..275) to prevent double overlapping boxes
  rawElements = rawElements.filter(e => {
    if (e.type === 'rect' && e.x >= 20 && e.x <= 100 && e.y >= 200 && e.y <= 275 && e.w >= 200 && e.w <= 480) {
      return false;
    }
    return true;
  });

  // Deduplicate meta number text element if more than one exists
  let keptMetaNumber = false;
  rawElements = rawElements.filter(e => {
    if (e.type === 'text') {
      const t = e.text || '';
      if (t.includes('NUMBER') || t.includes('IN-TS-') || t.includes('QT-TS-')) {
        if (keptMetaNumber) return false;
        keptMetaNumber = true;
      }
    }
    return true;
  });

  const elementsHtml = rawElements.map(e => {
    let text = e.text || '';
    let html = e.html || '';
    const trimmed = (text || '').trim();

    // Auto-migrate legacy gray colors to solid black
    let elColor = e.color || '#000000';
    if (elColor === '#9aa0a6' || elColor === '#999999' || elColor === '#888888' || elColor === '#222222' || elColor === '#333333' || elColor === '#222' || elColor === '#333') {
      elColor = '#000000';
    }

    const isTagline = e.type === 'text' && (
      text.includes('ARTIFICIAL INTELLIGENCE') ||
      text.includes('DIGITAL SOLUTIONS') ||
      text.includes('ENHANCED POWER') ||
      text.includes('POWERED WITH') ||
      Boolean(store?.settings?.tagline && text.includes(store.settings.tagline.slice(0, 20)))
    );

    if (e.type === 'text') {
      const isCustomerSection = isCustomerTextElement(e);
      const isBankSection = (e.y >= 750 && e.x <= 450);

      if (isTagline) {
        // Tagline below CCTV logo: if single-line without newline, split into 2 lines cleanly
        if (!text.includes('\n')) {
          if (text.includes(' WITH ARTIFICIAL')) {
            text = text.replace(' WITH ARTIFICIAL', ' WITH\nARTIFICIAL');
          } else if (text.includes(' ENHANCED POWER')) {
            text = text.replace(' ENHANCED POWER', '\nENHANCED POWER');
          } else if (text.includes(' POWERED WITH')) {
            text = text.replace(' POWERED WITH', '\nPOWERED WITH');
          } else if (text.includes('& DIGITAL SOLUTIONS ')) {
            text = text.replace('& DIGITAL SOLUTIONS ', '& DIGITAL SOLUTIONS\n');
          }
        }
        // Preserve exact user position (e.x, e.y), dimensions (e.w, e.h), and alignment (e.al) from edited beta page
      } else if (isCustomerSection) {
        if (trimmed === 'BILLED TO:' || trimmed === 'BILLED TO') {
          text = 'BILLED TO:';
          elColor = '#1d2fb5';
        } else if (text.startsWith('BILLED TO:') || text.includes('BILLED TO:\n')) {
          text = `BILLED TO:\n${customerLines}`;
        } else {
          text = customerLines;
          elColor = '#000000';
          // Preserve the user's dragged position (e.x, e.y), dimensions (e.w, e.h), and alignment (e.al) from Customization Beta
        }
      } else if (isBankSection) {
        if (text.includes('BANK DETAILS')) {
          if (!text) text = 'BANK DETAILS';
          elColor = e.color || '#c8161d';
          e.al = e.al || 'center';
          // Preserve exact user position (e.x, e.y), dimensions (e.w, e.h), and alignment from Customization Beta
        } else if (text.includes('80154613') || text.includes('LIYANAGE') || text.includes('BANK OF CEYLON') || (text.toLowerCase().includes('bank') && (text.toLowerCase().includes('account') || text.toLowerCase().includes('payee') || text.toLowerCase().includes('ceylon') || text.toLowerCase().includes('matara')))) {
          // If the element still has default bank placeholders, inject live store bank values while preserving custom user text
          if (!e.text || text.includes('BANK OF CEYLON') || text.includes('80154613') || text.includes('LIYANAGE')) {
            text = `Bank    : ${ls.bankNameFull || '-'}\nAccount : ${ls.bankAcc || '-'}\nPayee   : ${ls.bankHolder || '-'}`;
          }
          elColor = e.color || '#1d2fb5';
          // Preserve exact user position (e.x, e.y) and dimensions from Customization Beta
        }
      } else if (text.includes('Net Payable') && text.includes('Balance Due')) {
        text = `Total Discount (Rs.) - ${fmtNum(discount)}\nNet Payable - Rs. ${fmtNum(grandTotal)}\nPaid - Rs. ${fmtNum(advance)}\nBalance Due - Rs. ${fmtNum(balance)}`;
      } else if (trimmed === '20/10/2026' && e.y >= 195 && e.y <= 245) {
        text = docDate;
      } else if (text.includes('INVOICE NUMBER') || text.includes('QUOTATION NUMBER') || text.includes('IN-TS-') || text.includes('QT-TS-')) {
        text = text.includes('\n') ? `${docTypeUpper} NUMBER : ${docNumber}\n${docTypeUpper} DATE   : ${docDate}` : `${docTypeUpper} NUMBER : ${docNumber}`;
      } else if (trimmed === 'INVOICE' && isQuotation) {
        text = 'QUOTATION';
      } else if (text.includes('REG NO :') || text.includes('REG NO:')) {
        text = ls.regNo;
      } else if (text.includes('Tel / Whatsapp') || text.includes('Tel/Whatsapp') || text.includes('Branches:') || text.includes('Ariyajothi') || text.includes('Hittetiya')) {
        if (text.includes('@') && (text.includes('.com') || text.includes('gmail'))) {
          text = `${ls.compAddress}\nTel / Whatsapp : ${ls.compPhone}\n${ls.compBranches}\n${ls.compEmail}`;
        } else {
          text = `${ls.compAddress}\nTel / Whatsapp : ${ls.compPhone}\n${ls.compBranches}`;
        }
      } else if ((text.includes('techtribesolutions') || text.includes('gmail.com') || (e.y < 200 && text.includes('@'))) && !text.includes('\n')) {
        text = ls.compEmail;
      } else if (text.trim() === 'TECH TRIBE SOLUTIONS' || (e.y < 90 && text.toUpperCase().includes('TECH TRIBE SOLUTIONS'))) {
        text = text.replace(/TECH TRIBE SOLUTIONS/gi, ls.compName);
      } else if (text.includes('FOR ALL KIND OF IT') || (isTagline && ls.compTagline)) {
        if (ls.compTagline) {
          text = ls.compTagline;
          if (!text.includes('\n')) {
            if (text.includes(' WITH ARTIFICIAL')) {
              text = text.replace(' WITH ARTIFICIAL', ' WITH\nARTIFICIAL');
            } else if (text.includes(' ENHANCED POWER')) {
              text = text.replace(' ENHANCED POWER', '\nENHANCED POWER');
            } else if (text.includes(' POWERED WITH')) {
              text = text.replace(' POWERED WITH', '\nPOWERED WITH');
            } else if (text.includes('& DIGITAL SOLUTIONS ')) {
              text = text.replace('& DIGITAL SOLUTIONS ', '& DIGITAL SOLUTIONS\n');
            }
          }
        }
      } else if (text.includes('Warranty covers only') || text.includes('Damages, or defects due to')) {
        // Always reflect live Warranty Terms & Conditions configured in Settings
        text = ls.terms || e.text;
      } else {
        const isTotalsLabel = (e.x <= 100 && e.y >= 680 && e.y <= 850 && (text.includes('Advance Payment') || text.includes('Balance Payment') || text.includes('INVOICE TOTAL') || text.includes('QUOTATION TOTAL')));
        const isTotalsAmount = (e.x >= 120 && e.x <= 300 && e.y >= 680 && e.y <= 850 && /^[0-9,.\s\n]+$/.test(trimmed));
        const isGrandTotalLabel = (e.x >= 320 && e.y >= 710 && e.y <= 760 && (trimmed === 'TOTAL (LKR):' || text.includes('TOTAL (LKR)') || text.includes('INVOICE TOTAL') || text.includes('QUOTATION TOTAL')));
        const isGrandTotalAmount = (e.x >= 550 && e.y >= 710 && e.y <= 760 && /^[0-9,.]+$/.test(trimmed));

        if (isTotalsLabel) {
          text = `Advance Payment (LKR) :\nBalance Payment (LKR) :`;
        } else if (isTotalsAmount) {
          text = `${fmtNum(advance)}\n${fmtNum(balance)}`;
          e.al = e.al || 'right';
        } else if (text.includes('Total Discount') || text.includes('Service & Transport Charges')) {
          // Keep customizer text structure
        } else if (trimmed === '0.00\n0.00' || (text.split('\n').length === 2 && (text.includes('0.00') || (e.y >= 670 && e.y <= 730 && e.x >= 580)))) {
          text = `${fmtNum(discount)}\n${fmtNum(serviceCharge)}`;
        } else if (isGrandTotalLabel) {
          const docTotLabel = isQuotation ? 'QUOTATION TOTAL' : 'INVOICE TOTAL';
          text = `${docTotLabel} (LKR):`;
        } else if (isGrandTotalAmount || trimmed === '184,630.00') {
          text = fmtNum(grandTotal);
        }
      }
    } else if (e.type === 'table') {
      html = buildDynamicItemsTable(html, items, e, store);
    } else if (e.type === 'img') {
      if (e.isWatermark || e.src?.includes('watermark')) {
        if (!e.src?.startsWith('data:')) {
          e.src = store?.settings?.watermarkUrl || e.src || '/assets/nintavur_chess_union_logo.png';
        }
      } else if (e.isFooter || e.src?.includes('footer') || e.src?.includes('brands')) {
        if (!e.src?.startsWith('data:')) {
          e.src = store?.settings?.footerUrl || store?.settings?.invoiceFooterUrl || e.src || '/assets/invoice_footer.png';
        }
      } else if (e.x < 100 && e.y < 100) {
        if (!e.src?.startsWith('data:')) {
          e.src = store?.settings?.companyLogoLeftUrl || store?.settings?.logoUrl || '/assets/nintavur_chess_union_logo.png';
          if (e.src.includes('group_of_company_logo') || e.src.includes('pro_knights_logo')) e.src = '/assets/nintavur_chess_union_logo.png';
        }
      } else if (e.x > 500 && e.y < 100) {
        if (!e.src?.startsWith('data:')) {
          e.src = store?.settings?.companyLogoRightUrl || store?.settings?.logoRightUrl || e.src || '/assets/tech_tribe_cybersecurity_logo.webp';
        }
      } else if (e.src?.includes('stamp')) {
        if (!e.src?.startsWith('data:')) {
          e.src = store?.settings?.stampUrl || e.src || '/assets/stamp.png';
        }
      } else if (e.src?.includes('signature')) {
        if (!e.src?.startsWith('data:')) {
          e.src = store?.settings?.signatureUrl || e.src || '/assets/signature.png';
        }
      }
    }

    const rot = e.rot || 0;
    const rotStyle = rot ? `transform: rotate(${rot}deg); transform-origin: center center;` : '';
    const clipPathStyle = CP[e.type] ? `clip-path:${CP[e.type]};-webkit-clip-path:${CP[e.type]};` : '';
    let radiusStyle = e.type === 'circle' ? '50%' : (e.r ? `${e.r}px` : '0px');
    let borderStyle = e.bw ? `${e.bw}px solid ${e.bc || '#111'}` : 'none';
    let bgStyle = e.type === 'wave' ? 'transparent' : (e.fill || 'transparent');

    const isMetaNumberBox = e.type === 'text' && (text.includes('NUMBER :') || text.includes('IN-TS-') || text.includes('QT-TS-'));
    if (isMetaNumberBox) {
      if (!e.fill) bgStyle = '#a4bdfc';
      if (!e.bc) borderStyle = '1.2px solid #799df2';
      if (!e.r) radiusStyle = '2px';
    }

    // Customer Box border & background styling
    const isCustomerBoxRect = e.type === 'rect' && e.x >= 300 && e.x <= 600 && e.y >= 150 && e.y <= 240 && e.w >= 180;
    if (isCustomerBoxRect) {
      if (!e.fill) bgStyle = '#ffffff';
      if (!e.bc) borderStyle = '1.2px solid #4a7fd6';
      if (!e.r) radiusStyle = '15px';
    }

    // Totals Box coral styling (compact, no extra empty space)
    const isTotalsBoxRect = e.type === 'rect' && e.y >= 675 && e.y <= 780 && e.x <= 50 && e.w >= 280 && e.w <= 320;
    if (isTotalsBoxRect) {
      if (!e.fill) bgStyle = '#fca5a5';
      if (!e.bc) borderStyle = '1.4px solid #ef4444';
      if (!e.r) radiusStyle = '14px';
    }

    // Grand Total Blue Pill Rect styling
    const isGrandTotalPillRect = e.type === 'rect' && e.y >= 715 && e.y <= 770 && e.x >= 350 && e.w >= 300;
    if (isGrandTotalPillRect) {
      const accentBg = store?.settings?.invoiceCustomizer?.accentColor || '#93c5fd';
      bgStyle = e.fill || accentBg;
      borderStyle = 'none';
      if (!e.r) radiusStyle = '22px';
    }

    // Bank Details Box styling
    const isBankDetailsBoxRect = e.type === 'rect' && (e.g === 'bank_box' || (e.y >= 750 && e.x <= 80 && e.w >= 200 && e.w <= 300));
    if (isBankDetailsBoxRect) {
      if (e.w < 260) e.w = 260;
    }
    const isTotalsBoxText = e.type === 'text' && e.y >= 680 && e.y <= 780 && e.x <= 340;
    if (isTotalsBoxText) {
      elColor = e.color || '#7f1d1d';
    }
    const isBankDetailsText = e.type === 'text' && (e.y >= 750 && e.x <= 450) && (text.includes('BANK DETAILS') || text.startsWith('Bank    :'));
    if (isBankDetailsText) {
      if (text === 'BANK DETAILS') {
        elColor = e.color || '#c8161d';
      } else {
        elColor = e.color || '#1d2fb5';
      }
    }

    let innerContent = '';
    if (e.type === 'text') {
      const isBilledToCombined = text.startsWith('BILLED TO:\n');
      const isTotalsLabel = (e.x <= 100 && e.y >= 680 && e.y <= 850 && (text.includes('Advance Payment') || text.includes('Balance Payment')));
      const isTotalsAmount = (e.x >= 120 && e.x <= 300 && e.y >= 680 && e.y <= 850 && /^[0-9,.\s\n]+$/.test(trimmed));
      const isDiscChargesLabel = (text.includes('Total Discount') || text.includes('Service & Transport Charges'));
      const isDiscChargesAmount = (text.split('\n').length === 2 && (e.y >= 670 && e.y <= 730 && e.x >= 580));
      const isGrandTotalLabel = (e.x >= 320 && e.y >= 710 && e.y <= 760 && (trimmed === 'TOTAL (LKR):' || text.includes('TOTAL (LKR)') || text.includes('INVOICE TOTAL') || text.includes('QUOTATION TOTAL')));
      const isGrandTotalAmount = (e.x >= 550 && e.y >= 710 && e.y <= 760 && /^[0-9,.]+$/.test(trimmed));
      const isBankLines = (e.y >= 750 && e.x <= 450) && (text.includes('Bank') || text.includes('Account') || text.includes('Payee') || text.includes('80154613') || text.includes('LIYANAGE') || text.includes('BANK OF CEYLON'));

      const elemFsz = formatElementFontSize(e, '12px');

      if (isBilledToCombined) {
        const isBilledBold = Boolean(e.bold === 1 || e.bold === '1' || e.bold === true || e.bold === 'bold' || e.bold >= 600);
        const bodyWeight = isBilledBold ? 700 : 400;
        const bodyLines = customerLines.split('\n').filter(Boolean).map(l => `<div style="color:#000000;font-weight:${bodyWeight};padding-left:14px;line-height:1.35;white-space:normal;word-break:break-word;font-size:${elemFsz};">${l}</div>`).join('');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;line-height:${e.lh || 1.25};padding:${isMetaNumberBox ? '2px 6px' : '0'};font-family:${e.font || 'inherit'};font-size:${elemFsz};"><div style="color:#1d2fb5;font-weight:700;font-size:12px;margin-bottom:2px;line-height:1.2;">BILLED TO:</div>${bodyLines}</div>`;
      } else if (isTotalsLabel) {
        const fsz = formatElementFontSize(e, '9.5pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:6px;line-height:1.35;font-weight:${e.bold ? 900 : 700};color:${e.color || '#7f1d1d'};font-family:${e.font || 'inherit'};font-size:${fsz};">
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="flex:1;">Advance Payment (LKR)</span><span style="width:14px;text-align:right;font-weight:900;">:</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="flex:1;">Balance Payment (LKR)</span><span style="width:14px;text-align:right;font-weight:900;">:</span></div>
        </div>`;
      } else if (isTotalsAmount) {
        const fsz = formatElementFontSize(e, '10.5pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:6px;line-height:1.35;font-weight:${e.bold ? 900 : 700};color:${e.color || '#7f1d1d'};text-align:right;font-family:${e.font || 'inherit'};font-size:${fsz};">
          <div>${fmtNum(advance)}</div>
          <div>${fmtNum(balance)}</div>
        </div>`;
      } else if (isGrandTotalLabel) {
        const docTotLabel = isQuotation ? 'QUOTATION TOTAL' : 'INVOICE TOTAL';
        const fsz = formatElementFontSize(e, '11pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;align-items:center;justify-content:flex-start;padding-left:18px;white-space:nowrap;font-weight:${e.bold ? 900 : 700};font-family:${e.font || 'inherit'};font-size:${fsz};color:${e.color || '#000000'};letter-spacing:0.01em;">${docTotLabel} (LKR):</div>`;
      } else if (isGrandTotalAmount) {
        const fsz = formatElementFontSize(e, '12.5pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;align-items:center;justify-content:flex-end;padding-right:20px;white-space:nowrap;font-weight:${e.bold ? 900 : 700};font-family:${e.font || 'inherit'};font-size:${fsz};color:${e.color || '#000000'};">${fmtNum(grandTotal)}</div>`;
      } else if (isMetaNumberBox) {
        const metaLabelWidth = isQuotation ? '168px' : '142px';
        const fsz = formatElementFontSize(e, '10.5pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:center;line-height:1.35;padding:2px 8px;font-family:${e.font || "'Courier New', Courier, monospace"};font-size:${fsz};font-weight:${e.bold ? 800 : 400};color:${e.color || '#1d2fb5'};">
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:${metaLabelWidth};flex-shrink:0;">${docTypeUpper} NUMBER</span><span style="width:14px;text-align:center;flex-shrink:0;">:</span><span style="padding-left:6px;">${docNumber}</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:${metaLabelWidth};flex-shrink:0;">${docTypeUpper} DATE</span><span style="width:14px;text-align:center;flex-shrink:0;">:</span><span style="padding-left:6px;">${docDate}</span></div>
        </div>`;
      } else if (isDiscChargesLabel) {
        const fsz = formatElementFontSize(e, '10pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;line-height:1.45;font-weight:${e.bold ? 900 : 700};color:${e.color || '#c8161d'};font-family:${e.font || 'Cambria, Georgia, serif'};font-size:${fsz};">
          <div style="display:flex;justify-content:flex-end;align-items:center;white-space:nowrap;"><span style="text-align:right;">Total Discount (LKR)</span><span style="width:18px;text-align:center;font-weight:700;margin-left:4px;">:</span></div>
          <div style="display:flex;justify-content:flex-end;align-items:center;white-space:nowrap;"><span style="text-align:right;">Service &amp; Transport Charges (LKR)</span><span style="width:18px;text-align:center;font-weight:700;margin-left:4px;">:</span></div>
        </div>`;
      } else if (isDiscChargesAmount) {
        const fsz = formatElementFontSize(e, '10.5pt');
        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;line-height:1.45;font-weight:${e.bold ? 900 : 700};color:${e.color || '#c8161d'};text-align:right;font-family:${e.font || 'Cambria, Georgia, serif'};font-size:${fsz};">
          <div>${fmtNum(discount)}</div>
          <div>${fmtNum(serviceCharge)}</div>
        </div>`;
      } else if (isBankLines) {
        const fsz = formatElementFontSize(e, '8.5pt');
        const weight = resolveElementFontWeight(e, 400);
        const lblWeight = weight;
        const colWeight = weight;
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        const bankFont = resolveElementFontFamily(e, 'Arial, Helvetica, sans-serif');

        let bankLabel = 'Bank';
        let bankVal = ls.bankNameFull || '-';
        let accLabel = 'Account';
        let accVal = ls.bankAcc || '-';
        let payeeLabel = 'Payee';
        let payeeVal = ls.bankHolder || '-';

        const lines = (text || '').split('\n').filter(Boolean);
        if (lines.length >= 3) {
          const parseLine = (l, fallbackLabel, fallbackVal) => {
            const parts = l.split(':');
            if (parts.length >= 2) {
              return { label: parts[0].trim() || fallbackLabel, val: parts.slice(1).join(':').trim() || fallbackVal };
            }
            return { label: fallbackLabel, val: l.trim() || fallbackVal };
          };
          const p0 = parseLine(lines[0], bankLabel, bankVal);
          const p1 = parseLine(lines[1], accLabel, accVal);
          const p2 = parseLine(lines[2], payeeLabel, payeeVal);
          bankLabel = p0.label; bankVal = p0.val;
          accLabel = p1.label; accVal = p1.val;
          payeeLabel = p2.label; payeeVal = p2.val;
        }

        innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;line-height:1.35;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-size:${fsz};color:${e.color || '#1d2fb5'};font-family:${bankFont};text-align:${e.al || 'left'};">
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:52px;flex-shrink:0;font-weight:${lblWeight};">${bankLabel}</span><span style="width:12px;text-align:center;flex-shrink:0;font-weight:${colWeight};">:</span><span style="padding-left:4px;white-space:nowrap;font-weight:${weight};">${bankVal}</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:52px;flex-shrink:0;font-weight:${lblWeight};">${accLabel}</span><span style="width:12px;text-align:center;flex-shrink:0;font-weight:${colWeight};">:</span><span style="padding-left:4px;white-space:nowrap;font-weight:${weight};">${accVal}</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:52px;flex-shrink:0;font-weight:${lblWeight};">${payeeLabel}</span><span style="width:12px;text-align:center;flex-shrink:0;font-weight:${colWeight};">:</span><span style="padding-left:4px;white-space:nowrap;font-weight:${weight};">${payeeVal}</span></div>
        </div>`;
      } else {
        const isTerms = text.includes('Warranty covers only') || text.includes('Damages, or defects');
        const isTermsHeader = text.includes('TERMS AND CONDITION') || text.includes('TERMS & CONDITION');
        const isCustomerSection = isCustomerTextElement(e);
        const isCustomerBody = isCustomerSection && !trimmed.startsWith('BILLED TO:') && !isTagline;
        const isSignatory = text.includes('Founder Solution') || text.includes('Issued By') || text.includes('Authorized Signature');
        const isBankHeader = text.includes('BANK DETAILS');

        const ws = isSignatory ? 'nowrap' : 'pre-wrap';
        const wb = isSignatory ? 'normal' : 'break-word';
        const overflowStyle = (isTagline || isSignatory) ? 'visible' : 'hidden';

        const defaultFsz = isTagline ? '6pt' : (isCustomerBody ? '11pt' : (isTerms ? '9pt' : (isTermsHeader || isBankHeader ? '12px' : (isSignatory ? '11px' : '12px'))));
        let fsz = formatElementFontSize(e, defaultFsz);
        if (isTagline) {
          const numSize = parseFloat(fsz);
          if (isNaN(numSize) || numSize > 8) fsz = '6pt';
        }

        const defaultWeight = (isTagline || isTermsHeader || isBankHeader || text.includes('Issued By') || text.includes('Founder Solution')) ? 700 : 400;
        const weight = resolveElementFontWeight(e, defaultWeight);

        const fontFam = resolveElementFontFamily(e, 'inherit');
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        const txtCase = e.tt || 'none';
        const letSpace = e.ls !== undefined ? `${e.ls}px` : 'normal';

        if (isCustomerBody) {
          const lines = (text || '').split('\n').filter(Boolean);
          const cFsz = formatElementFontSize(e, '11pt');
          const cAlign = e.al || 'center';
          const isElemBold = Boolean(e.bold === 1 || e.bold === '1' || e.bold === true || e.bold === 'bold' || e.bold >= 600);
          const formattedCxLines = lines.map((line) => {
            return `<div style="line-height:1.35;font-weight:${isElemBold ? 700 : 400};font-style:${fStyle};text-decoration:${textDec};">${line}</div>`;
          }).join('');
          innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;display:flex;flex-direction:column;justify-content:center;text-align:${cAlign};font-family:${fontFam};font-size:${cFsz};color:${e.color || elColor};text-transform:${txtCase};letter-spacing:${letSpace};">${formattedCxLines}</div>`;
        } else if (isTagline) {
          const lines = (text || '').split('\n').filter(Boolean);
          const tAlign = e.al || 'center';
          const formattedLines = lines.map(l => `<div style="line-height:1.25;white-space:nowrap;font-size:${fsz};text-align:${tAlign};">${l}</div>`).join('');
          innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:visible;text-align:${tAlign};font-family:${fontFam};font-size:${fsz};color:${e.color || '#c8161d'};font-weight:${weight || 700};font-style:${fStyle};text-decoration:${textDec};text-transform:${txtCase};letter-spacing:${letSpace};">${formattedLines}</div>`;
        } else {
          innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:${overflowStyle};white-space:${ws};word-break:${wb};line-height:${e.lh || 1.35};padding:${isMetaNumberBox ? '2px 6px' : '0'};text-align:${e.al || 'left'};font-family:${fontFam};font-size:${fsz};color:${e.color || elColor};font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};text-transform:${txtCase};letter-spacing:${letSpace};">${text}</div>`;
        }
      }
    } else if (e.type === 'table') {
      innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;">${html}</div>`;
    } else if (e.type === 'img') {
      innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;"><img src="${e.src}" style="width:100%;height:100%;object-fit:contain;display:block;${e.grayscale ? 'filter:grayscale(100%);' : ''}" /></div>`;
    } else if (e.type === 'wave') {
      innerContent = `<div class="c" style="width:100%;height:100%;outline:none;overflow:hidden;">
        <svg viewBox="0 0 800 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block;">
          <path fill="${e.fill || '#1e3a8a'}" d="${e.html === '2' ? 'M0 30C120 90 300 90 450 40S700 0 800 40L800 100 0 100Z' : 'M0 40C150 0 300 0 450 40S700 90 800 30L800 100 0 100Z'}" />
        </svg>
      </div>`;
    } else {
      innerContent = `<div class="c" style="width:100%;height:100%;"></div>`;
    }

    const isSignatory = Boolean(text && (text.includes('Founder Solution') || text.includes('Issued By') || text.includes('Authorized Signature')));
    const elWidth = `${e.w}px`;
    const elOverflow = (isSignatory || isTagline) ? 'visible' : 'hidden';
    const elFont = resolveElementFontFamily(e, isMetaNumberBox ? "'Courier New', Courier, monospace" : 'Arial, Helvetica, sans-serif');
    const elWeight = resolveElementFontWeight(e, 400);

    return `
      <div class="el" style="
        position: absolute;
        left: ${e.x}px;
        top: ${e.y}px;
        width: ${elWidth};
        height: ${e.h}px;
        background: ${bgStyle};
        color: ${elColor};
        font-size: ${formatElementFontSize(e, '14px')};
        font-weight: ${elWeight};
        font-style: ${e.it ? 'italic' : 'normal'};
        text-decoration: ${e.ul ? 'underline' : 'none'};
        text-align: ${e.al || 'left'};
        text-transform: ${e.tt || 'none'};
        letter-spacing: ${e.ls !== undefined ? e.ls + 'px' : 'normal'};
        font-family: ${elFont};
        opacity: ${e.op !== undefined ? e.op : 1};
        border-radius: ${radiusStyle};
        border: ${borderStyle};
        box-sizing: border-box;
        line-height: ${e.lh || 1.25};
        overflow: ${elOverflow};
        ${rotStyle}
        ${clipPathStyle}
      ">
        ${innerContent}
      </div>
    `;
  }).join('');

  // Quotation-only Validity / Expiry text (under Advance/Balance box, above Terms & Conditions)
  let quotationValidityHtml = '';
  if (isQuotation) {
    const rawValidityText = (order.terms !== undefined && order.terms !== null && String(order.terms).trim() !== '')
      ? String(order.terms).trim()
      : (order.expiryDate ? `Valid until ${formatDate(order.expiryDate)}` : 'Price valid for 30 days. 50% advance on confirmation.');

    if (rawValidityText) {
      const advBoxEl = rawElements.find(el => el.type === 'rect' && el.x <= 100 && el.y >= 640 && el.h <= 80 && el.w >= 200)
        || rawElements.find(el => el.type === 'text' && (el.text || '').includes('Advance Payment'));
      const termsHdrEl = rawElements.find(el => el.type === 'text' && ((el.text || '').includes('TERMS AND CONDITION') || (el.text || '').includes('TERMS & CONDITION')));

      const advBottom = advBoxEl ? (advBoxEl.y + advBoxEl.h) : 740;
      const termsTop = termsHdrEl ? termsHdrEl.y : 803;
      const validityY = Math.min(termsTop - 22, Math.round(advBottom + Math.max(8, (termsTop - advBottom - 20) / 2)));
      const validityX = termsHdrEl ? termsHdrEl.x : 34;

      const isValidityBold = order.termsBold !== undefined
        ? !!order.termsBold
        : (store?.settings?.quoteValidityBold !== undefined ? !!store.settings.quoteValidityBold : true);
      const validityColor = order.termsColor || store?.settings?.quoteValidityColor || '#c8161d';
      const safeValidityText = rawValidityText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      quotationValidityHtml = `
        <div class="el quote-validity-el" style="
          position: absolute;
          left: ${validityX}px;
          top: ${validityY}px;
          width: 340px;
          min-height: 20px;
          color: ${validityColor};
          font-size: 11px;
          font-weight: ${isValidityBold ? '700' : '400'};
          font-family: 'Trebuchet MS', Arial, Helvetica, sans-serif;
          line-height: 1.3;
          box-sizing: border-box;
          overflow: visible;
          z-index: 15;
        ">
          <div class="c" style="width:100%;height:auto;outline:none;overflow:visible;white-space:pre-wrap;word-break:break-word;font-weight:${isValidityBold ? '700' : '400'};color:${validityColor};">${safeValidityText}</div>
        </div>
      `;
    }
  }

  return `
    <style>
      .beta-invoice-sheet {
        position: relative !important;
        width: 794px !important;
        min-height: 1123px !important;
        height: 1123px !important;
        max-width: 100% !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        margin: 0 auto;
        -webkit-font-smoothing: subpixel-antialiased;
        box-sizing: border-box;
      }
      .beta-invoice-sheet, .beta-invoice-sheet * {
        -webkit-text-stroke: 0 !important;
        text-shadow: none !important;
        box-sizing: border-box !important;
      }
      .beta-invoice-sheet thead tr {
        background: #dbeafe !important;
      }
      .beta-invoice-sheet thead th {
        background: #dbeafe !important;
        border: 1px solid #93c5fd !important;
        color: #000000 !important;
        font-weight: 900 !important;
        text-align: center !important;
      }
      .beta-invoice-sheet b, .beta-invoice-sheet strong, .beta-invoice-sheet th,
      .beta-invoice-sheet [style*="font-weight: 700"], .beta-invoice-sheet [style*="font-weight:700"] {
        font-weight: 700 !important;
      }
      .beta-invoice-sheet .el { position: absolute; box-sizing: border-box; }
      .beta-invoice-sheet .el .c { width: 100%; height: 100%; outline: none; overflow: hidden; white-space: pre-wrap; word-break: break-word; }
      .beta-invoice-sheet .el img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
      @media print {
        @page { size: A4 portrait !important; margin: 0 !important; }
        html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
        .beta-invoice-sheet, #print-sheet-actual.beta-invoice-sheet {
          width: 794px !important;
          min-width: 794px !important;
          max-width: 794px !important;
          height: 1123px !important;
          min-height: 1123px !important;
          max-height: 1123px !important;
          position: relative !important;
          display: block !important;
          margin: 0 auto !important;
          box-shadow: none !important;
          border: none !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .beta-invoice-sheet thead tr {
          background: #dbeafe !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .beta-invoice-sheet thead th {
          background: #dbeafe !important;
          border: 1px solid #93c5fd !important;
          color: #000000 !important;
          font-weight: 900 !important;
          text-align: center !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .beta-invoice-sheet *, #print-sheet-actual.beta-invoice-sheet * {
          -webkit-text-stroke: 0 !important;
          text-shadow: none !important;
        }
      }
    </style>
    <div id="print-sheet-actual" class="invoice-page-sheet beta-invoice-sheet">
      ${elementsHtml}
      ${quotationValidityHtml}
    </div>
  `;
}

// Render the EXACT authentic Excel design matching Sample.xlsx, Quotation & Category Customizer Settings
export function renderExactExcelInvoice(order, store, options = {}) {
  const isQuotation = !!options.isQuotation || (!order.invoiceNumber && !!order.quotationNumber);
  const isInteractiveDrag = !!options.isInteractiveDrag;
  const s = store.settings;

  // Resolve active template from options.templateId or dynamic order/category mapping
  let activeTemplate = null;
  const allTemplatesList = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
  const official = allTemplatesList.find(t => t && (t.name === 'TECH TRIBE OFFICIAL (Final)' || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4' || t.name === 'Official Authentic A4 Print' || t.isOfficial));
  if (options.templateId && store.getAllInvoiceTemplates) {
    activeTemplate = allTemplatesList.find(t => t.id === options.templateId || t.name === options.templateId);
  }
  if (!activeTemplate && isQuotation) {
    const qTplId = order.quotationTemplate || s.quotationTemplate || s.defaultQuotationTemplate;
    if (qTplId) {
      activeTemplate = allTemplatesList.find(t => t.id === qTplId || t.name === qTplId);
    }
  }
  if (!activeTemplate && order.invoiceTemplate) {
    activeTemplate = allTemplatesList.find(t => t.id === order.invoiceTemplate);
  }
  if (!activeTemplate) {
    activeTemplate = (isQuotation && store.resolveQuotationTemplate)
      ? store.resolveQuotationTemplate(order)
      : (official || (store.resolveOrderTemplate ? store.resolveOrderTemplate(order) : allTemplatesList[0]));
  }

  // Canva Pro Beta template delegation — Beta is the MAIN and ONLY template engine!
  return renderBetaInvoiceHtml(order, store, activeTemplate, options);

  // Look up custom template config directly if present in store customTemplates
  const storedCustom = (s.customTemplates || []).find(t => t.id === activeTemplate?.id || t.name === activeTemplate?.name);
  const templateSpecificConfig = storedCustom?.config || activeTemplate?.config || {};
  const tplConfig = templateSpecificConfig;

  const ic = {
    fontFamily: 'Arial, sans-serif',
    baseFontSize: '11px',
    titleFontSize: '19px',
    titleWeight: '900',
    headerColor: '#0b1428',
    tableHeaderBg: '#0b1428',
    tableHeaderColor: '#ffffff',
    accentColor: '#1d68f0',
    logoWidth: 58,
    stampWidth: 85,
    stampOpacity: 0.85,
    signatureWidth: 95,
    tableDensity: 'compact',
    paperPadding: 24,
    paperBorder: 'solid',
    paperSize: 'a4_portrait',
    showLogo: true,
    showStamp: true,
    showSignature: true,
    showSerialNo: true,
    showTerms: true,
    showBankDetails: true,
    showWatermark: false,
    watermarkUrl: '/assets/watermark.jpeg',
    watermarkOpacity: 0.08,
    watermarkSize: 420,
    watermarkRotation: -20,
    watermarkOffsetX: 0,
    watermarkOffsetY: 0,
    canvasElements: [],
    showBrandLogos: true,
    footerImageUrl: '/assets/invoice_footer.png',
    zebraStripes: false,
    logoOffsetX: 0,
    logoOffsetY: 0,
    titleOffsetX: 0,
    titleOffsetY: 0,
    titleWidth: 0,
    companyInfoOffsetX: 0,
    companyInfoOffsetY: 0,
    companyHeaderOffsetX: 0,
    companyHeaderOffsetY: 0,
    companyHeaderWidth: 0,
    companyHeaderHeight: 0,
    companyInfoWidth: 0,
    companyInfoHeight: 0,
    docMetaOffsetX: 0,
    docMetaOffsetY: 0,
    docMetaWidth: 0,
    regNoOffsetX: 0,
    regNoOffsetY: 0,
    customerBoxOffsetX: 0,
    customerBoxOffsetY: 0,
    customerBoxWidth: 0,
    tableOffsetX: 0,
    tableOffsetY: 0,
    totalsOffsetX: 0,
    totalsOffsetY: 0,
    balanceDisplayOffsetX: 0,
    balanceDisplayOffsetY: 0,
    termsTitleOffsetX: 0,
    termsTitleOffsetY: 0,
    termsBodyOffsetX: 0,
    termsBodyOffsetY: 0,
    signatoryTitleOffsetX: 0,
    signatoryTitleOffsetY: 0,
    signatoryTitleWidth: 0,
    issuedByOffsetX: 0,
    issuedByOffsetY: 0,
    issuedByWidth: 0,
    stampOffsetX: 0,
    stampOffsetY: 0,
    signatureOffsetX: 0,
    signatureOffsetY: 0,
    bankOffsetX: 0,
    bankOffsetY: 0,
    termsOffsetX: 0,
    termsOffsetY: 0,
    footerOffsetX: 0,
    footerOffsetY: 0,
    footerMsgOffsetX: 0,
    footerMsgOffsetY: 0,
    extraImageOffsetX: 0,
    extraImageOffsetY: 0,
    extraImageWidth: 75,
    extraImageOpacity: 1,
    extraImageUrl: '',
    logoUrl: '',
    stampUrl: '',
    signatureUrl: '',
    
    bankFontFamily: '',
    bankFontSize: '0.64em',
    bankColor: '#0b1428',
    bankAccountColor: '#1d68f0',
    bankBold: false,
    bankItalic: false,
    bankUnderline: false,
    bankAlign: 'left',
    bankTitle: 'BANK DETAILS:',
    bankHolder: '',
    bankNumber: '',
    bankName: '',
    bankFooterMsg: 'Thank you for your business !',
    bankCustomHtml: '',

    termsFontFamily: '',
    termsFontSize: '0.62em',
    termsColor: '#334155',
    termsTitleColor: '#dc2626',
    termsTitle: 'TERMS AND CONDITION :',
    termsBold: false,
    termsItalic: false,
    termsUnderline: true,
    termsAlign: 'left',
    termsLineHeight: '1.3',
    customTermsList: null,
    termsCustomHtml: '',

    freeDragMode: true,
    sectionsOrder: [
      'company_header',
      'items_table',
      'totals_section',
      'terms_section',
      'bank_signature_section',
      'brand_logos_footer'
    ],
    // Priority order: 
    // 1. Defaults
    // 2. Global invoiceCustomizer settings
    // 3. Specific chosen template configuration (templateSpecificConfig)
    // 4. Temporary options.customizerOverrides (during live drag)
    ...(s.invoiceCustomizer || {}),
    ...(templateSpecificConfig || {}),
    ...(options.customizerOverrides || {})
  };

  // Deep-merge dictionary configs to prevent child key loss
  ic.textStyles = {
    ...(s.invoiceCustomizer?.textStyles || {}),
    ...(templateSpecificConfig.textStyles || {}),
    ...(options.customizerOverrides?.textStyles || {})
  };
  ic.customTextValues = {
    ...(s.invoiceCustomizer?.customTextValues || {}),
    ...(templateSpecificConfig.customTextValues || {}),
    ...(options.customizerOverrides?.customTextValues || {})
  };
  ic.elementRegistry = {
    ...(s.invoiceCustomizer?.elementRegistry || {}),
    ...(templateSpecificConfig.elementRegistry || {}),
    ...(options.customizerOverrides?.elementRegistry || {})
  };

  // Ensure canvasElements (placed graphics, company logo, stamps) are never clobbered by empty template configs
  if (Array.isArray(options.customizerOverrides?.canvasElements)) {
    ic.canvasElements = options.customizerOverrides.canvasElements;
  } else if (Array.isArray(templateSpecificConfig?.canvasElements) && templateSpecificConfig.canvasElements.length > 0) {
    ic.canvasElements = templateSpecificConfig.canvasElements;
  } else if (Array.isArray(s.invoiceCustomizer?.canvasElements) && s.invoiceCustomizer.canvasElements.length > 0) {
    ic.canvasElements = s.invoiceCustomizer.canvasElements;
  } else if (!Array.isArray(ic.canvasElements)) {
    ic.canvasElements = [];
  }

  // Check for category template overrides (supports custom template config and legacy keys)
  const categoryKey = options.categoryKey || activeTemplate?.categoryKey || (order.category ? (order.category.toLowerCase().includes('laptop') ? 'cat-laptops' : order.category.toLowerCase().includes('machine') ? 'cat-machines' : order.category.toLowerCase().includes('access') ? 'cat-accessories' : 'cat-cctv') : null);
  const legacyCatTpl = (categoryKey && ic.categoryTemplates && ic.categoryTemplates[categoryKey]) ? ic.categoryTemplates[categoryKey] : null;

  const effectiveTableHeaderBg = options.customizerOverrides?.tableHeaderBg || ic.tableHeaderBg || tplConfig.tableHeaderBg || legacyCatTpl?.tableHeaderBg || '#2f5597';
  const effectiveBadgeColor = options.customizerOverrides?.badgeColor || ic.accentColor || ic.badgeColor || tplConfig.badgeColor || legacyCatTpl?.badgeColor || '#1d68f0';
  const docTitlePill = isQuotation 
    ? 'QUOTATION' 
    : (ic.docTitle || (tplConfig.title && tplConfig.title !== 'CCTV SECURITY SYSTEM INVOICE' && tplConfig.title !== 'LAPTOP & COMPUTER INVOICE' && tplConfig.title !== 'OFFICE MACHINE & AUTOMATION INVOICE' && tplConfig.title !== 'ACCESSORIES & HARDWARE BILL' ? tplConfig.title : null) || 'INVOICE');
  const docNumberLabel = isQuotation ? 'QUOTATION NUMBER :' : 'INVOICE NUMBER :';
  const currentYear = new Date().getFullYear();
  const docNumberVal = isQuotation ? (order.quotationNumber || `QT-TS-${currentYear}-00001`) : (order.invoiceNumber || `IN-TS-${currentYear}-00001`);
  const docDateLabel = isQuotation ? 'QUOTATION DATE :' : 'INVOICE DATE :';

  const d = new Date(order.date || order.createdAt || Date.now());
  const formattedDate = !isNaN(d) ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : new Date().toISOString().slice(0, 10);

  let formattedExpiry = '';
  if (isQuotation && order.expiryDate) {
    const expD = new Date(order.expiryDate);
    formattedExpiry = !isNaN(expD) ? `${String(expD.getDate()).padStart(2, '0')}/${String(expD.getMonth() + 1).padStart(2, '0')}/${expD.getFullYear()}` : '';
  }

  const quoteTermsText = (order.terms !== undefined && order.terms !== null && String(order.terms).trim() !== '')
    ? String(order.terms).trim()
    : (isQuotation ? 'Price valid for 30 days. 50% advance on confirmation.' : '');

  const items = order.items || [];
  const ITEMS_PER_PAGE = parseInt(ic.rowsPerPage || 15, 10);
  const isMultiPage = !isInteractiveDrag && items.length > ITEMS_PER_PAGE;
  const totalPages = isMultiPage ? Math.ceil(items.length / ITEMS_PER_PAGE) : 1;

  // Rigid fixed row height tied to table font size:
  // Base 10px -> 21px row height. Scales proportionally when user selects font size in customizer.
  const rawTableFontSize = ic.tableFontSize || ic.textStyles?.tableItems?.fontSize || '10px';
  const parsedTableFontSize = parseFloat(rawTableFontSize) || 10;
  const effectiveFontPx = (typeof rawTableFontSize === 'string' && rawTableFontSize.includes('em'))
    ? Math.round(parseFloat(rawTableFontSize) * 16)
    : parsedTableFontSize;
  const autoRowHeight = Math.max(16, Math.min(38, Math.round(effectiveFontPx * 2.1))) + 'px';
  const rowHeight = ic.rowHeight ? (typeof ic.rowHeight === 'number' ? ic.rowHeight + 'px' : ic.rowHeight) : autoRowHeight;

  const isCrowdedTable = (ITEMS_PER_PAGE >= 9 || items.length >= 9);
  const isHighItemCount = isCrowdedTable;

  const tablePad = '1px 5px;';
  const dynamicTableFontSize = ic.tableFontSize || '0.66em';
  const dynamicItemFontSize = ic.itemFontSize || ic.tableFontSize || '0.62em';
  const dynamicWarrantyFontSize = ic.warrantyFontSize || '0.50em';

  let borderCss = '1px solid #1e293b;';
  if (ic.paperBorder === 'subtle') borderCss = '1px solid #cbd5e1;';
  else if (ic.paperBorder === 'double') borderCss = '3px double #1e293b;';
  else if (ic.paperBorder === 'none') borderCss = 'none;';
  const rawCustomer = order.customer;
  const customerNameInput = (typeof rawCustomer === 'string' ? rawCustomer : rawCustomer?.name) || order.customerName || order.clientName || '';
  const isCustomizerSample = !!options.isCustomizerPreview;
  const cx = {
    name: customerNameInput || (typeof rawCustomer === 'object' && rawCustomer?.name) || 'Walk-in Customer',
    phone: (typeof rawCustomer === 'object' && rawCustomer?.phone) || order.customerPhone || order.phone || '',
    address: (typeof rawCustomer === 'object' && rawCustomer?.address) || order.customerAddress || order.address || '',
    item: (typeof rawCustomer === 'object' && rawCustomer?.item !== undefined) ? rawCustomer.item : (order.item !== undefined ? order.item : (isCustomizerSample ? 'CCTV Security System (4MP IP)' : '')),
    model: (typeof rawCustomer === 'object' && rawCustomer?.model !== undefined) ? rawCustomer.model : (order.model !== undefined ? order.model : (isCustomizerSample ? 'Hikvision AcuSense + Dahua NVR' : '')),
    serialNo: (typeof rawCustomer === 'object' && rawCustomer?.serialNo !== undefined) ? rawCustomer.serialNo : (order.serialNo !== undefined ? order.serialNo : (isCustomizerSample ? 'SN-CCTV-2026-9841' : ''))
  };

  const getTextValue = (key, defaultVal) => {
    // When rendering or printing actual invoices/quotations (not customizer template previews),
    // ensure the real document number, date, and customer item/model/serial are never overridden by customizer dummy text
    if (!options.isCustomizerPreview) {
      if (key === 'docNumberVal' || key === 'docDateVal' || key === 'custVal_name' || key === 'custVal_item' || key === 'custVal_model' || key === 'custVal_serial') {
        return defaultVal;
      }
    }
    if (key === 'docNumberVal') {
      if (ic.customTextValues && ic.customTextValues[key] !== undefined) {
        const val = String(ic.customTextValues[key]);
        if (val.startsWith('IN-') || val.startsWith('QT-')) {
          return val;
        }
      }
      return defaultVal;
    }
    if (ic.customTextValues && ic.customTextValues[key] !== undefined) {
      let val = ic.customTextValues[key];
      const factoryDefaults = [
        'No.79/41 C, Ariyajothi Mawatha, Hittetiya west, Matara.',
        'No. 794/1 C, Ariyajothi Mawatha, Hittetiya west, Matara.',
        '0740116828 / 0711116828',
        'techtribesolutionssrilanka@gmail.com',
        'Branches: Malabe, Minuwangoda',
        'Branches: Matara, Minuwangoda, Anuradhapura',
        'TECH TRIBE SOLUTIONS'
      ];
      if (factoryDefaults.includes(String(val).trim()) && defaultVal && defaultVal !== val) {
        return defaultVal;
      }
      if (key === 'regNo' && typeof val === 'string') {
        const cleanNo = val.replace(/^(\s*|&nbsp;|\u00a0)*(REG\s*NO[\s\u00a0:&nbsp;]*)+/gi, '').trim();
        const resolvedNo = cleanNo || s.regNo || s.companyRegNumber || '';
        return resolvedNo ? `REG NO: &nbsp; ${resolvedNo}` : '';
      }
      return val;
    }
    if (key === 'regNo' && typeof defaultVal === 'string') {
      const cleanNo = defaultVal.replace(/^(\s*|&nbsp;|\u00a0)*(REG\s*NO[\s\u00a0:&nbsp;]*)+/gi, '').trim();
      const resolvedNo = cleanNo || s.regNo || '';
      return resolvedNo ? `REG NO: &nbsp; ${resolvedNo}` : '';
    }
    return defaultVal;
  };

  const getStyleForElem = (key) => {
    const ts = ic.textStyles || {};

    const isDocTitle = ['docTitle', 'title', 'invoice-draggable-title'].includes(key);
    const isDocMeta = ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'].includes(key);
    const isCompany = ['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyName', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'].includes(key);
    const isBank = ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'].includes(key);
    const isTerms = ['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'].includes(key);

    if (isDocTitle) {
      const groupKeys = ['docTitle', 'title', 'invoice-draggable-title'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean) || (ic.titleFontSize ? (typeof ic.titleFontSize === 'number' ? `${ic.titleFontSize}px` : ic.titleFontSize) : null);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const sharedLetterSpacing = groupKeys.map(k => ts[k]?.letterSpacing).find(Boolean);
      const direct = ts[key] || ts['docTitle'] || ts['title'] || ts['invoice-draggable-title'] || {};
      return {
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
        ...(sharedLetterSpacing ? { letterSpacing: sharedLetterSpacing } : {}),
      };
    }

    if (isDocMeta) {
      const groupKeys = ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const sharedLetterSpacing = groupKeys.map(k => ts[k]?.letterSpacing).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['docMeta'] || ts['invoice-draggable-doc-meta'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
        ...(sharedLetterSpacing ? { letterSpacing: sharedLetterSpacing } : {}),
      };
    }

    if (isBank) {
      const groupKeys = ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const sharedLetterSpacing = groupKeys.map(k => ts[k]?.letterSpacing).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['bank'] || ts['bankDetails'] || ts['invoice-draggable-bank'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
        ...(sharedLetterSpacing ? { letterSpacing: sharedLetterSpacing } : {}),
      };
    }

    if (isCompany && key !== 'companyName') {
      const groupKeys = ['companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['companyAddress'] || ts['companyInfo'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
      };
    }

    if (isTerms) {
      const groupKeys = ['terms', 'termsTitle', 'termsBody'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['terms'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
      };
    }

    if (key === 'totalsSummary' || key === 'totals') {
      return ts['totalsSummary'] || ts['totals'] || {};
    }

    return ts[key] || {};
  };

  const getTextStyle = (key, defaultCss = '') => {
    const st = getStyleForElem(key);
    const rules = [];
    if (st.fontFamily) rules.push(`font-family: ${st.fontFamily} !important`);
    if (st.fontSize) rules.push(`font-size: ${typeof st.fontSize === 'number' ? st.fontSize + 'px' : st.fontSize} !important`);
    if (st.color) rules.push(`color: ${st.color} !important`);
    if (st.bold !== undefined) rules.push(`font-weight: ${st.bold ? '900' : 'normal'} !important`);
    if (st.italic !== undefined) rules.push(`font-style: ${st.italic ? 'italic' : 'normal'} !important`);
    if (st.underline || st.strike) {
      const decs = [st.underline ? 'underline' : '', st.strike ? 'line-through' : ''].filter(Boolean).join(' ');
      rules.push(`text-decoration: ${decs} !important`);
    }
    if (st.textTransform) rules.push(`text-transform: ${st.textTransform} !important`);
    if (st.align) rules.push(`text-align: ${st.align} !important`);
    if (st.letterSpacing !== undefined) rules.push(`letter-spacing: ${st.letterSpacing}px !important`);
    if (st.lineHeight) rules.push(`line-height: ${st.lineHeight}`);

    if (key === 'signatoryTitle' || key === 'issuedBy') {
      rules.push(`white-space: nowrap !important`);
    }

    const isSelected = isInteractiveDrag && (
      options.selectedTextKey === key ||
      (options.selectedTextKey === 'docMeta' && (key === 'docNumberVal' || key === 'docNumberLabel' || key === 'docDateVal' || key === 'docDateLabel')) ||
      ((options.selectedTextKey === 'companyInfo' || options.selectedTextKey === 'companyHeader') && (key === 'companyName' || key === 'companyAddress' || key === 'addressLine1')) ||
      ((options.selectedTextKey === 'bank' || options.selectedTextKey === 'bankDetails') && (key === 'bankTitle' || key === 'bankHolder' || key === 'bankNumber' || key === 'bankName'))
    );
    if (isSelected) {
      rules.push(`outline: 2px dashed #1d68f0; outline-offset: 3px; position: relative; z-index: 25; background: rgba(29, 104, 240, 0.05);`);
    } else if (isInteractiveDrag) {
      rules.push(`cursor: pointer;`);
    }
    return `${defaultCss} ${rules.join('; ')};`;
  };

  // Section 1: Exact Header matching uploaded photo (each element is independently selectable & draggable)
  const renderCompanyHeader = (pageIdx = 0, totalPages = 1) => `
    <div style="margin-bottom: ${isHighItemCount ? '0.35rem' : '0.55rem'}; position: relative;">
      <!-- Centered Bold Underlined Title -->
      <div id="invoice-draggable-title${pageIdx > 0 ? '-' + pageIdx : ''}" style="text-align: center; margin-bottom: 0.35rem; position: relative; transform: translate(${ic.titleOffsetX || 0}px, ${ic.titleOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none;">
        ${isInteractiveDrag && pageIdx === 0 ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #1d4ed8; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG TITLE</div>` : ''}
        <span class="canva-selectable-text" data-text-key="docTitle" style="${getTextStyle('docTitle', `font-size: 24px; font-weight: 900; color: #1d68f0; letter-spacing: 1.5px; text-decoration: underline; text-decoration-color: #1d68f0; text-underline-offset: 3px; font-family: 'Arial Black', Impact, sans-serif; display: inline-block; user-select: none;`)}">
          ${getTextValue('docTitle', docTitlePill)}
        </span>
      </div>

      <!-- Top Two-Column Grid: Left Company Details, Right Logo & Customer Info -->
      <div style="display: grid; grid-template-columns: 1.1fr 1fr; gap: 0.8rem; align-items: flex-start;">
        <!-- Left Column -->
        <div>
          <!-- Draggable Invoice Number & Date Meta Block -->
          <div id="invoice-draggable-doc-meta${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: relative; transform: translate(${ic.docMetaOffsetX || 0}px, ${ic.docMetaOffsetY || 0}px); ${(ic.docMetaWidth || ic.elementRegistry?.docMeta?.width) ? `width: ${ic.docMetaWidth || ic.elementRegistry?.docMeta?.width}px;` : ''} cursor: ${isInteractiveDrag ? 'grab' : 'default'}; margin-bottom: 6px; touch-action: none; user-select: none; font-size: 0.74em; font-weight: 700; color: #0f172a; ${getTextStyle('docMeta')}">
            ${isInteractiveDrag && pageIdx === 0 ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #0284c7; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG NO / DATE</div>` : ''}
            <div style="margin-bottom: 2px; display: flex; align-items: center; gap: 6px;">
              <span class="canva-selectable-text" data-text-key="docNumberLabel" style="${getTextStyle('docNumberLabel')}">${docNumberLabel}</span>
              <span class="canva-selectable-text" data-text-key="docNumberVal" style="${getTextStyle('docNumberVal', 'color: #1d68f0; font-family: monospace; font-weight: 700; user-select: none;')}">${getTextValue('docNumberVal', docNumberVal)}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="canva-selectable-text" data-text-key="docDateLabel" style="${getTextStyle('docDateLabel')}">${docDateLabel}</span>
              <span class="canva-selectable-text" data-text-key="docDateVal" style="${getTextStyle('docDateVal', 'user-select: none;')}">${getTextValue('docDateVal', formattedDate)}</span>
            </div>
            ${!isQuotation && order.linkedQuotationNumber && order.linkedQuotationNumber !== docNumberVal ? `
              <div style="display: flex; align-items: center; gap: 6px; margin-top: 2px;">
                <span style="font-size: 0.88em; font-weight: 700; color: #475569;">QUOTATION REF :</span>
                <span style="font-family: monospace; font-weight: 800; color: #1d68f0; font-size: 0.92em;">${order.linkedQuotationNumber}</span>
              </div>
            ` : ''}
          </div>

          <!-- Draggable Company Name & Address Block -->
          <div id="invoice-draggable-company-header${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: relative; transform: translate(${ic.companyInfoOffsetX ?? ic.companyHeaderOffsetX ?? ic.elementRegistry?.companyHeader?.x ?? ic.elementRegistry?.companyInfo?.x ?? 0}px, ${ic.companyInfoOffsetY ?? ic.companyHeaderOffsetY ?? ic.elementRegistry?.companyHeader?.y ?? ic.elementRegistry?.companyInfo?.y ?? 0}px); ${(ic.companyHeaderWidth || ic.companyInfoWidth || ic.elementRegistry?.companyHeader?.width || ic.elementRegistry?.companyInfo?.width) ? `width: ${ic.companyHeaderWidth || ic.companyInfoWidth || ic.elementRegistry?.companyHeader?.width || ic.elementRegistry?.companyInfo?.width}px; max-width: none;` : ''} ${(ic.companyHeaderHeight || ic.companyInfoHeight || ic.elementRegistry?.companyHeader?.height || ic.elementRegistry?.companyInfo?.height) ? `min-height: ${ic.companyHeaderHeight || ic.companyInfoHeight || ic.elementRegistry?.companyHeader?.height || ic.elementRegistry?.companyInfo?.height}px;` : ''} cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none; ${getTextStyle('companyInfo')}">
            ${isInteractiveDrag && pageIdx === 0 ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #0891b2; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG COMPANY DETAILS</div>` : ''}
            <div class="canva-selectable-text" data-text-key="companyName" style="${getTextStyle('companyName', `font-size: 1.15em; font-weight: 900; color: #1d68f0; letter-spacing: -0.01em; margin-bottom: 2px; user-select: none;`)}">
              ${getTextValue('companyName', s.companyName || s.compName || 'NINTAVUR CHESS UNION')}
            </div>
            <div class="canva-selectable-text" data-text-key="companyAddress" style="${getTextStyle('companyAddress', `font-size: 0.65em; color: #334155; line-height: 1.3; user-select: none;`)}">
              <b>${getTextValue('addressLine1', s.address || s.companyAddress || '')}</b><br/>
              ${s.addressLine2 ? `${getTextValue('addressLine2', s.addressLine2)}<br/>` : ''}
              <b>Tel / Whatsapp :</b> ${getTextValue('phone', s.phone || s.companyPhone || '')}<br/>
              <b>${getTextValue('branches', s.branches || s.companyBranches || '')}</b><br/>
              <span style="color: #0284c7;">${getTextValue('email', s.email || s.companyEmail || '')}</span>
            </div>
          </div>
        </div>

        <!-- Right Column -->
        <div style="display: flex; flex-direction: column; align-items: flex-end;">
          <!-- Top Right Brain Logo -->
          <div style="display: flex; justify-content: flex-end; width: 100%; margin-bottom: 3px;">
            ${ic.showLogo ? `
              <div id="invoice-draggable-logo${pageIdx > 0 ? '-' + pageIdx : ''}" class="canva-draggable-asset" data-asset="logo" style="transform: translate(${ic.logoOffsetX || 0}px, ${ic.logoOffsetY || 0}px) rotate(${ic.logoRotation || 0}deg); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; position: relative; z-index: 10; display: inline-block; touch-action: none; user-select: none; ${isInteractiveDrag && options.selectedAssetKey === 'logo' ? 'outline: 2px solid #2563eb; outline-offset: 3px; box-shadow: 0 0 0 4px rgba(37,99,235,0.2);' : (isInteractiveDrag ? 'outline: 1.5px dashed rgba(37,99,235,0.45); outline-offset: 2px;' : '')}">
                <img src="${ic.logoUrl || s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png'}" alt="Logo" style="width: ${ic.logoWidth || 64}px; height: auto; object-fit: contain; pointer-events: none; user-select: none; display: block;" />
                ${isInteractiveDrag && pageIdx === 0 ? `
                  <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: -6px; background: #1d68f0; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">
                    LOGO
                  </div>
                  <div class="canva-asset-resize-handle" data-asset="logo" style="display: ${options.selectedAssetKey === 'logo' ? 'block' : 'none'}; position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #2563eb; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize"></div>
                  <div class="canva-asset-rotate-stem" style="display: ${options.selectedAssetKey === 'logo' ? 'block' : 'none'}; position: absolute; left: 50%; top: -20px; width: 2px; height: 20px; background: #2563eb; transform: translateX(-50%); pointer-events: none;"></div>
                  <div class="canva-asset-rotate-knob" data-asset="logo" style="display: ${options.selectedAssetKey === 'logo' ? 'flex' : 'none'}; position: absolute; left: 50%; top: -32px; transform: translateX(-50%); width: 20px; height: 20px; background: #ffffff; border: 2px solid #2563eb; border-radius: 50%; cursor: grab; align-items: center; justify-content: center; font-size: 11px; color: #2563eb; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 35;" title="Drag in circle for 360° Free Rotation">↻</div>
                ` : ''}
              </div>
            ` : ''}
          </div>

          <!-- Red Reg No (Draggable) -->
          <div id="invoice-draggable-reg-no${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: relative; text-align: right; transform: translate(${ic.regNoOffsetX || 0}px, ${ic.regNoOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; margin-bottom: 5px; touch-action: none; user-select: none;">
            ${isInteractiveDrag && pageIdx === 0 ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #dc2626; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG REG NO</div>` : ''}
            <div class="canva-selectable-text" data-text-key="regNo" style="${getTextStyle('regNo', `font-size: 0.70em; font-weight: 800; color: #dc2626; user-select: none;`)}">
              ${getTextValue('regNo', s.regNo ? `REG NO: &nbsp; ${s.regNo}` : '')}
            </div>
          </div>

          <!-- Customer Box Table with Blue Cells — draggable -->
          <div id="invoice-draggable-customer-box${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: relative; width: ${ic.customerBoxWidth || ic.elementRegistry?.customerBox?.width || 255}px; transform: translate(${ic.customerBoxOffsetX || 0}px, ${ic.customerBoxOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none;">
            ${isInteractiveDrag && pageIdx === 0 ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #7c3aed; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG CUSTOMER BOX</div>` : ''}
            <table class="canva-selectable-text" data-text-key="customerBox" style="${getTextStyle('customerBox', `width: 255px; border-collapse: collapse; font-size: 0.65em; border: 1.5px solid #2f5597; user-select: none; table-layout: fixed;`)}">
              <tr>
                <td style="width: 95px; padding: 2.5px 5px; background: #2f5597; color: #ffffff; font-weight: 800; border: 1px solid #70a1d7; white-space: nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_details" style="${getTextStyle('custHdr_details', 'color: #ffffff; font-weight: 800;')}">${getTextValue('custHdr_details', 'Customer Details')}</span></td>
                <td style="width: 160px; padding: 2.5px 5px; border: 1px solid #70a1d7; font-weight: 700; color: #0f172a; word-break: break-word;"><span class="canva-selectable-text" data-text-key="custVal_name">${getTextValue('custVal_name', (cx.name || 'Walk-in Customer') + (cx.phone ? ' • ' + cx.phone : '') + (cx.address ? '<br/>' + cx.address : ''))}</span></td>
              </tr>
              <tr>
                <td style="width: 95px; padding: 2.5px 5px; background: #2f5597; color: #ffffff; font-weight: 800; border: 1px solid #70a1d7; white-space: nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_item" style="${getTextStyle('custHdr_item', 'color: #ffffff; font-weight: 800;')}">${getTextValue('custHdr_item', 'Item')}</span></td>
                <td style="width: 160px; padding: 2.5px 5px; border: 1px solid #70a1d7; color: #1e293b; word-break: break-word;"><span class="canva-selectable-text" data-text-key="custVal_item">${getTextValue('custVal_item', cx.item || '-')}</span></td>
              </tr>
              <tr>
                <td style="width: 95px; padding: 2.5px 5px; background: #2f5597; color: #ffffff; font-weight: 800; border: 1px solid #70a1d7; white-space: nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_model" style="${getTextStyle('custHdr_model', 'color: #ffffff; font-weight: 800;')}">${getTextValue('custHdr_model', 'Model /Model No')}</span></td>
                <td style="width: 160px; padding: 2.5px 5px; border: 1px solid #70a1d7; color: #1e293b; word-break: break-word;"><span class="canva-selectable-text" data-text-key="custVal_model">${getTextValue('custVal_model', cx.model || '-')}</span></td>
              </tr>
              <tr>
                <td style="width: 95px; padding: 2.5px 5px; background: #2f5597; color: #ffffff; font-weight: 800; border: 1px solid #70a1d7; white-space: nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_serial" style="${getTextStyle('custHdr_serial', 'color: #ffffff; font-weight: 800;')}">${getTextValue('custHdr_serial', 'Serial No')}</span></td>
                <td style="width: 160px; padding: 2.5px 5px; border: 1px solid #70a1d7; font-family: monospace; font-weight: 700; color: #0f172a; word-break: break-word;"><span class="canva-selectable-text" data-text-key="custVal_serial">${getTextValue('custVal_serial', cx.serialNo || '-')}</span></td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  const renderCustomerBox = () => ''; // Rendered inside renderCompany  // Section 2: Exact Items Table with Excel Blue Headers and Summary Rows
  const renderItemsTable = (pageItems = items, startIdx = 0, isLastPage = true, pageIdx = 0, totalPages = 1) => {
    const itemFontSizeVal = ic.itemFontSize 
      ? (typeof ic.itemFontSize === 'number' ? ic.itemFontSize + 'px' : ic.itemFontSize) 
      : (ic.textStyles?.tableItems?.fontSize 
          ? (typeof ic.textStyles.tableItems.fontSize === 'number' ? ic.textStyles.tableItems.fontSize + 'px' : ic.textStyles.tableItems.fontSize)
          : (ic.textStyles?.tableItemName?.fontSize 
              ? (typeof ic.textStyles.tableItemName.fontSize === 'number' ? ic.textStyles.tableItemName.fontSize + 'px' : ic.textStyles.tableItemName.fontSize) 
              : (ic.tableFontSize || dynamicItemFontSize)));

    const warrantyFontSizeVal = ic.warrantyFontSize 
      ? (typeof ic.warrantyFontSize === 'number' ? ic.warrantyFontSize + 'px' : ic.warrantyFontSize) 
      : (ic.textStyles?.tableItemWarranty?.fontSize 
          ? (typeof ic.textStyles.tableItemWarranty.fontSize === 'number' ? ic.textStyles.tableItemWarranty.fontSize + 'px' : ic.textStyles.tableItemWarranty.fontSize) 
          : dynamicWarrantyFontSize);

    const tableNumbersFontSize = ic.tableNumbersFontSize 
      ? (typeof ic.tableNumbersFontSize === 'number' ? ic.tableNumbersFontSize + 'px' : ic.tableNumbersFontSize)
      : (ic.tableFontSize ? `calc(${ic.tableFontSize} * 0.95)` : '0.66em');

    const pageSubtotal = pageItems.reduce((acc, item) => {
      const disc = item.discountPrice || item.discount || 0;
      const unit = item.unitPrice || item.price || 0;
      return acc + Math.max(0, (unit - disc) * (item.quantity || 1));
    }, 0);

    const baseSheetRowPx = parseFloat(rowHeight) || 21;
    const sheetFontPx = (String(itemFontSizeVal).includes('em') ? (parseFloat(itemFontSizeVal) || 0.62) * 16 : (parseFloat(itemFontSizeVal) || 10));
    const estimateSheetRowSlots = (text) => {
      const raw = String(text || '').trim();
      if (!raw) return 1;
      const charsPerLine = Math.max(22, Math.floor(310 / (sheetFontPx * 0.56)));
      const lines = raw.split(/\r?\n/).reduce((sum, part) => sum + Math.max(1, Math.ceil(part.trim().length / charsPerLine)), 0);
      return Math.max(1, Math.min(5, lines));
    };
    const pageItemSlots = pageItems.map(item => {
      const idxLocal = pageItems.indexOf(item);
      const itemKey = `itemDesc_${startIdx + idxLocal}`;
      const currentItemName = getTextValue(itemKey, item.name);
      return estimateSheetRowSlots(currentItemName);
    });
    const usedSheetSlots = pageItemSlots.reduce((a, b) => a + b, 0);
    const emptyRows = Math.max(0, ITEMS_PER_PAGE - usedSheetSlots);

    return `
    <div id="invoice-draggable-items-table${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: relative; transform: translate(${ic.tableOffsetX || 0}px, ${ic.tableOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none; margin-bottom: 0.25rem; box-sizing: border-box;">
    ${isInteractiveDrag && pageIdx === 0 ? `
      <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #0f766e; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG ITEMS TABLE</div>
      
      <!-- Table Rows Quick Controller Dock at Top-Right Edge of Table -->
      <div id="cust-table-rows-edge-control" style="position: absolute; top: -26px; right: 0; display: inline-flex; align-items: center; gap: 4px; background: #0f172a; border: 1.5px solid #2563eb; border-radius: 6px; padding: 2px 7px; font-size: 10px; font-weight: 800; color: #ffffff; box-shadow: 0 3px 10px rgba(0,0,0,0.35); z-index: 40; pointer-events: auto; user-select: none;">
        <span style="color: #60a5fa; font-size: 8.5px; letter-spacing: 0.05em; text-transform: uppercase;">ROWS:</span>
        <button id="cust-edge-dec-rows" type="button" style="background: #1e293b; color: #f8fafc; border: 1px solid #475569; border-radius: 3px; width: 18px; height: 18px; line-height: 16px; font-weight: 900; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center;" title="Decrease static rows count">-</button>
        <span id="cust-edge-rows-count" style="font-family: monospace; font-size: 11px; font-weight: 900; color: #38bdf8; min-width: 18px; text-align: center;">${ITEMS_PER_PAGE}</span>
        <button id="cust-edge-inc-rows" type="button" style="background: #1e293b; color: #f8fafc; border: 1px solid #475569; border-radius: 3px; width: 18px; height: 18px; line-height: 16px; font-weight: 900; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center;" title="Increase static rows count">+</button>
        <div style="width: 1px; height: 12px; background: #475569; margin: 0 2px;"></div>
        <button type="button" class="cust-edge-preset-row-btn" data-preset="10" style="background: ${ITEMS_PER_PAGE === 10 ? '#2563eb' : '#1e293b'}; color: #ffffff; border: 1px solid ${ITEMS_PER_PAGE === 10 ? '#60a5fa' : '#475569'}; border-radius: 3px; padding: 1px 5px; font-size: 9px; font-weight: 800; cursor: pointer;" title="Set 10 rows">10</button>
        <button type="button" class="cust-edge-preset-row-btn" data-preset="15" style="background: ${ITEMS_PER_PAGE === 15 ? '#2563eb' : '#1e293b'}; color: #ffffff; border: 1px solid ${ITEMS_PER_PAGE === 15 ? '#60a5fa' : '#475569'}; border-radius: 3px; padding: 1px 5px; font-size: 9px; font-weight: 800; cursor: pointer;" title="Set 15 rows">15</button>
        <button type="button" class="cust-edge-preset-row-btn" data-preset="20" style="background: ${ITEMS_PER_PAGE === 20 ? '#2563eb' : '#1e293b'}; color: #ffffff; border: 1px solid ${ITEMS_PER_PAGE === 20 ? '#60a5fa' : '#475569'}; border-radius: 3px; padding: 1px 5px; font-size: 9px; font-weight: 800; cursor: pointer;" title="Set 20 rows">20</button>
      </div>

      <!-- Quick + Button attached directly to right edge of table rows -->
      <button id="cust-edge-add-row-btn" type="button" style="position: absolute; right: -28px; top: 40%; transform: translateY(-50%); background: #2563eb; color: #ffffff; border: 2px solid #ffffff; border-radius: 50%; width: 24px; height: 24px; font-size: 15px; font-weight: 900; line-height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.35); z-index: 40; pointer-events: auto;" title="Click + to add another row (Current static count: ${ITEMS_PER_PAGE})">+</button>
    ` : ''}
    <table class="canva-selectable-text" data-text-key="tableItems" style="width: 100%; border-collapse: collapse; margin-bottom: 0; border: 1.5px solid #2f5597; user-select: none; table-layout: fixed;">
      <thead class="canva-selectable-text" data-text-key="tableHeader" style="${getTextStyle('tableHeader', `background: ${effectiveTableHeaderBg}; color: ${ic.tableHeaderColor}; text-align: center;`)}">
        <tr style="height: 20px; max-height: 20px; box-sizing: border-box;">
          <th style="padding: 1px 4px; border: 1px solid #70a1d7; width: 34px; font-size: 0.65em;">NO</th>
          <th style="padding: 1px 5px; border: 1px solid #70a1d7; text-align: center; font-size: 0.65em;">ITEM DESCRIPTION</th>
          <th style="padding: 1px 4px; border: 1px solid #70a1d7; width: 85px; font-size: 0.60em; line-height: 1.1;">UNIT PRICE<br/>(LKR)</th>
          <th style="padding: 1px 4px; border: 1px solid #70a1d7; width: 85px; font-size: 0.60em; line-height: 1.1;">DISCOUNT<br/>PRICE (LKR)</th>
          <th style="padding: 1px 4px; border: 1px solid #70a1d7; width: 38px; font-size: 0.65em;">QTY</th>
          <th style="padding: 1px 4px; border: 1px solid #70a1d7; width: 95px; font-size: 0.62em;">AMOUNT (LKR)</th>
        </tr>
      </thead>
      <tbody>
        ${pageItems.map((item, idx) => {
          const disc = item.discountPrice || item.discount || 0;
          const unit = item.unitPrice || item.price || 0;
          const amt = Math.max(0, (unit - disc) * (item.quantity || 1));
          const rowNumber = startIdx + idx + 1;
          const itemKey = `itemDesc_${startIdx + idx}`;
          const currentItemName = getTextValue(itemKey, item.name);
          const currentItemStyle = getTextStyle(itemKey, getTextStyle('tableItems', 'font-weight: 700; color: #0f172a;'));
          const cleanWarranty = item.warranty ? String(item.warranty).replace(/^\s*[-—:\s]*\(?|\)?\s*$/g, '').trim() : '';
          const slots = pageItemSlots[idx] || 1;
          const mergedSheetRowH = `${Math.round(baseSheetRowPx * slots)}px`;
          const isMerged = slots > 1;
          return `
            <tr style="height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; box-sizing: border-box;">
              <td style="padding: 1px 4px; border: 1px solid #70a1d7; text-align: center; font-weight: 700; color: #1e293b; height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; vertical-align: middle; font-size: ${tableNumbersFontSize}; box-sizing: border-box;">${rowNumber}</td>
              <td style="padding: ${isMerged ? '2px 5px' : '1px 5px'}; border: 1px solid #70a1d7; height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; vertical-align: middle; box-sizing: border-box;">
                <div style="height: calc(${mergedSheetRowH} - 4px); max-height: calc(${mergedSheetRowH} - 4px); overflow: hidden; display: flex; flex-direction: column; justify-content: center;">
                  <div class="canva-selectable-text" data-text-key="${itemKey}" style="${currentItemStyle} font-size: ${itemFontSizeVal}; font-weight: 700; color: #0f172a; ${isMerged ? 'white-space: normal; word-break: break-word; overflow-wrap: anywhere; line-height: 1.2;' : `white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.15; max-height: calc(${mergedSheetRowH} * 0.58);`} width: 100%;" title="${currentItemName}">
                    ${currentItemName}
                  </div>
                  ${cleanWarranty ? `<div style="font-size: ${warrantyFontSizeVal}; color: #16a34a; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%; line-height: 1.0; margin-top: 1px;" title="${cleanWarranty}">(${cleanWarranty})</div>` : ''}
                </div>
              </td>
              <td style="padding: 1px 4px; border: 1px solid #70a1d7; text-align: right; font-family: monospace; height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; vertical-align: middle; font-size: ${tableNumbersFontSize}; box-sizing: border-box;">${unit > 0 ? unit.toLocaleString('en-US', {minimumFractionDigits: 2}) : ''}</td>
              <td style="padding: 1px 4px; border: 1px solid #70a1d7; text-align: right; font-family: monospace; color: #dc2626; height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; vertical-align: middle; font-size: ${tableNumbersFontSize}; box-sizing: border-box;">${disc > 0 ? disc.toLocaleString('en-US', {minimumFractionDigits: 2}) : '-'}</td>
              <td style="padding: 1px 4px; border: 1px solid #70a1d7; text-align: center; font-weight: 700; height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; vertical-align: middle; font-size: ${tableNumbersFontSize}; box-sizing: border-box;">${item.quantity || 1}</td>
              <td style="padding: 1px 4px; border: 1px solid #70a1d7; text-align: right; font-family: monospace; font-weight: 700; height: ${mergedSheetRowH}; max-height: ${mergedSheetRowH}; overflow: hidden; vertical-align: middle; font-size: ${tableNumbersFontSize}; box-sizing: border-box;">${amt.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
            </tr>
          `;
        }).join('')}
        ${Array.from({ length: emptyRows }).map((_, i) => `
          <tr style="height: ${rowHeight}; max-height: ${rowHeight}; overflow: hidden; box-sizing: border-box;">
            <td style="border: 1px solid #70a1d7; text-align: center; color: #94a3b8; font-size: ${tableNumbersFontSize}; padding: 1px 4px; height: ${rowHeight}; max-height: ${rowHeight}; overflow: hidden; vertical-align: middle; box-sizing: border-box;">${startIdx + pageItems.length + i + 1}</td>
            <td style="border: 1px solid #70a1d7; height: ${rowHeight}; max-height: ${rowHeight}; box-sizing: border-box;"></td>
            <td style="border: 1px solid #70a1d7; height: ${rowHeight}; max-height: ${rowHeight}; box-sizing: border-box;"></td>
            <td style="border: 1px solid #70a1d7; height: ${rowHeight}; max-height: ${rowHeight}; box-sizing: border-box;"></td>
            <td style="border: 1px solid #70a1d7; height: ${rowHeight}; max-height: ${rowHeight}; box-sizing: border-box;"></td>
            <td style="border: 1px solid #70a1d7; height: ${rowHeight}; max-height: ${rowHeight}; box-sizing: border-box;"></td>
          </tr>
        `).join('')}
        <!-- Total Price Breakdown Rows -->
        ${isQuotation ? `
          <tr style="height: 17px; max-height: 17px; overflow: hidden; box-sizing: border-box;">
            <td class="quotation-terms-cell" colspan="2" rowspan="3" style="border: 1px solid #70a1d7; vertical-align: middle; padding: 2px 8px; text-align: left; background: #ffffff; box-sizing: border-box; cursor: pointer;" title="Terms & Validity (Click to edit or click 'Edit Terms' in top bar)">
              <div style="color: #dc2626; font-weight: 700; font-size: 0.74em; line-height: 1.35; font-family: inherit; word-break: break-word; white-space: pre-wrap;">${quoteTermsText}</div>
            </td>
            <td colspan="3" style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-weight: 700; color: #334155; font-size: 0.78em; vertical-align: middle; height: 17px; box-sizing: border-box;">Total Discount (LKR):</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-family: monospace; font-weight: 700; color: #dc2626; vertical-align: middle; font-size: 0.80em; height: 17px; box-sizing: border-box;">${Number(order.totalDiscount || order.discount || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
          <tr style="height: 17px; max-height: 17px; overflow: hidden; box-sizing: border-box;">
            <td colspan="3" style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-weight: 700; color: #334155; font-size: 0.78em; vertical-align: middle; height: 17px; box-sizing: border-box;">Service & Transport Charges (LKR):</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-family: monospace; font-weight: 700; vertical-align: middle; font-size: 0.80em; height: 17px; box-sizing: border-box;">${Number(order.serviceCharges || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
          <tr style="height: 20px; max-height: 20px; overflow: hidden; background: #2f5597; color: #ffffff; box-sizing: border-box;">
            <td colspan="3" style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-weight: 900; font-size: 0.88em; letter-spacing: 0.05em; vertical-align: middle; height: 20px; box-sizing: border-box;">${isQuotation ? 'QUOTATION TOTAL (LKR):' : 'INVOICE TOTAL (LKR):'}</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-family: monospace; font-weight: 900; font-size: 0.88em; vertical-align: middle; height: 20px; box-sizing: border-box;">${Number(order.grandTotal || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
        ` : `
          <tr style="height: 17px; max-height: 17px; overflow: hidden; box-sizing: border-box;">
            <td colspan="5" style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-weight: 700; color: #334155; font-size: 0.78em; vertical-align: middle; height: 17px; box-sizing: border-box;">Total Discount (LKR):</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-family: monospace; font-weight: 700; color: #dc2626; vertical-align: middle; font-size: 0.80em; height: 17px; box-sizing: border-box;">${Number(order.totalDiscount || order.discount || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
          <tr style="height: 17px; max-height: 17px; overflow: hidden; box-sizing: border-box;">
            <td colspan="5" style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-weight: 700; color: #334155; font-size: 0.78em; vertical-align: middle; height: 17px; box-sizing: border-box;">Service & Transport Charges (LKR):</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-family: monospace; font-weight: 700; vertical-align: middle; font-size: 0.80em; height: 17px; box-sizing: border-box;">${Number(order.serviceCharges || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
          <tr style="height: 20px; max-height: 20px; overflow: hidden; background: #2f5597; color: #ffffff; box-sizing: border-box;">
            <td colspan="5" style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-weight: 900; font-size: 0.88em; letter-spacing: 0.05em; vertical-align: middle; height: 20px; box-sizing: border-box;">${isQuotation ? 'QUOTATION TOTAL (LKR):' : 'INVOICE TOTAL (LKR):'}</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 1px 5px; font-family: monospace; font-weight: 900; font-size: 0.88em; vertical-align: middle; height: 20px; box-sizing: border-box;">${Number(order.grandTotal || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
        `}
      </tbody>
    </table>
    ${isInteractiveDrag && pageIdx === 0 ? `
      <!-- Row Count & Add Row Status Strip at Bottom Edge of Table -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 3px; margin-bottom: 2px; pointer-events: auto;">
        <span style="font-size: 9px; color: #64748b; font-weight: 700;">Static Sheet Rows: <b style="color: #2563eb;">${ITEMS_PER_PAGE}</b> &nbsp;|&nbsp; Static Row Size: <b style="color: #0284c7;">${rowHeight}</b></span>
        <button id="cust-edge-add-row-bottom" type="button" style="background: #eff6ff; color: #1d4ed8; border: 1px dashed #3b82f6; border-radius: 4px; padding: 1px 8px; font-size: 9.5px; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 4px;" title="Add another row to static count">
          <span>+ Add Row</span>
          <span style="background: #2563eb; color: #fff; border-radius: 3px; padding: 0 4px; font-size: 8.5px; font-weight: 900;">${ITEMS_PER_PAGE}</span>
        </button>
      </div>
    ` : ''}
    </div>
  `;
  };

  // Section 3: Summary with Large Bold Balance Display
  const renderTotalsSection = () => `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: ${isHighItemCount ? '1px 0' : '0.2rem 0'}; margin-bottom: ${isHighItemCount ? '2px' : '0.4rem'}; position: relative;">
      <!-- Left: Totals Breakdown Block (Draggable) -->
      <div id="invoice-draggable-totals" style="position: relative; transform: translate(${ic.totalsOffsetX || 0}px, ${ic.totalsOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none;">
        ${isInteractiveDrag ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #b45309; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; z-index: 30; box-shadow: 0 1px 4px rgba(0,0,0,0.35); cursor: grab; user-select: none; pointer-events: auto;">DRAG TOTALS BREAKDOWN</div>` : ''}
        <div class="canva-selectable-text" data-text-key="totalsSummary" style="${getTextStyle('totalsSummary', `font-size: ${isHighItemCount ? '0.64em' : '0.74em'}; line-height: ${isHighItemCount ? '1.25' : '1.5'}; user-select: none;`)}">
          <table style="border-collapse: collapse; border: none; font-size: inherit; line-height: inherit; user-select: none;">
            <tbody>
              <tr>
                <td style="padding: 1px 0; padding-right: 14px; font-weight: 700; color: #1e293b; white-space: nowrap;">${isQuotation ? 'QUOTATION TOTAL (LKR):' : 'INVOICE TOTAL (LKR):'}</td>
                <td style="padding: 1px 0; font-family: monospace; font-weight: 700; white-space: nowrap; text-align: right;">${Number(order.grandTotal || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
              <tr>
                <td style="padding: 1px 0; padding-right: 14px; color: #475569; white-space: nowrap;">Advance Payment (LKR):</td>
                <td style="padding: 1px 0; font-family: monospace; white-space: nowrap; text-align: right;">${Number(order.advancePayment || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
              <tr>
                <td style="padding: 1px 0; padding-right: 14px; font-weight: 800; color: #dc2626; white-space: nowrap;">Balance Payment (LKR):</td>
                <td style="padding: 1px 0; font-family: monospace; font-weight: 800; color: #dc2626; white-space: nowrap; text-align: right;">${Number(order.balancePayment || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Right: Large Bold Balance Display (Draggable & Resizable) -->
      <div id="invoice-draggable-balance-display" style="position: relative; transform: translate(${ic.balanceDisplayOffsetX || 0}px, ${ic.balanceDisplayOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; text-align: right; padding-right: 1rem; touch-action: none; user-select: none;">
        ${isInteractiveDrag ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #0f766e; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; z-index: 30; box-shadow: 0 1px 4px rgba(0,0,0,0.35); cursor: grab; user-select: none; pointer-events: auto;">DRAG BALANCE DISPLAY</div>` : ''}
        <span class="canva-selectable-text" data-text-key="balanceDisplay" style="${getTextStyle('balanceDisplay', `font-size: ${isHighItemCount ? '1.5em' : '2.1em'}; font-weight: 900; font-family: monospace; color: #0f172a; letter-spacing: -0.02em; display: inline-block; user-select: none;`)}">
          ${Number(order.balancePayment ?? order.grandTotal ?? 0).toLocaleString('en-US', {minimumFractionDigits: 2})}
        </span>
      </div>
    </div>
  `;

  // Section 4: Terms and Conditions
  const renderTermsSection = () => {
    if (!ic.showTerms) return '';
    const activeTerms = (Array.isArray(s.termsList) && s.termsList.length > 0)
      ? s.termsList
      : ((tplConfig.termsList && tplConfig.termsList.length > 0)
        ? tplConfig.termsList
        : (ic.customTermsList || []));
    const termsTitleStr = ic.termsTitle || 'TERMS AND CONDITIONS :';

    return `
      <div style="margin-top: ${isHighItemCount ? '0.2rem' : '0.4rem'}; margin-bottom: ${isHighItemCount ? '0.2rem' : '0.4rem'}; position: relative;">
        <!-- 1. Terms Heading -->
        <div id="invoice-draggable-terms-title" style="position: relative; transform: translate(${ic.termsTitleOffsetX || 0}px, ${ic.termsTitleOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; margin-bottom: 2px; touch-action: none; user-select: none;">
          ${isInteractiveDrag ? `
            <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #dc2626; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">
              DRAG TERMS TITLE
            </div>
          ` : ''}
          <div class="canva-selectable-text" data-text-key="termsTitle" style="${getTextStyle('termsTitle', `font-weight: 800; color: #dc2626; text-decoration: underline; font-size: ${isHighItemCount ? '0.80em' : '0.90em'}; display: inline-block; user-select: none;`)}">
            ${getTextValue('termsTitle', termsTitleStr)}
          </div>
        </div>

        <!-- 2. Terms Content List (Full standard single list) -->
        <div id="invoice-draggable-terms-body" style="position: relative; transform: translate(${ic.termsBodyOffsetX || 0}px, ${ic.termsBodyOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none;">
          ${isInteractiveDrag ? `
            <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #ea580c; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">
              DRAG TERMS CONTENT
            </div>
          ` : ''}
          ${ic.termsCustomHtml ? `
            <div class="canva-selectable-text" data-text-key="termsBody" style="${getTextStyle('termsBody', `font-size: ${isHighItemCount ? '0.56em' : '0.62em'}; line-height: 1.3; user-select: none;`)}">${ic.termsCustomHtml}</div>
          ` : `
            <ul class="canva-selectable-text" data-text-key="termsBody" style="${getTextStyle('termsBody', `padding-left: 1.1rem; margin: 0; display: flex; flex-direction: column; gap: 2px; list-style-type: disc; font-size: ${isHighItemCount ? '0.56em' : '0.62em'}; line-height: 1.3; color: #1e293b; user-select: none;`)}">
              ${activeTerms.map(t => `<li>${t}</li>`).join('')}
            </ul>
          `}
        </div>
      </div>
    `;
  };

  // Section 5: Bank Details, Stamp, Signature, and "Thank you for your business !"
  const renderBankAndSignature = () => {
    const bankFamily = ic.bankFontFamily || 'inherit';
    const bankSize = ic.bankFontSize || (isHighItemCount ? '0.58em' : '0.64em');
    const bankColor = ic.bankColor || '#0b1428';
    const bankAccColor = ic.bankAccountColor || '#dc2626';
    const bankBold = ic.bankBold ? 'font-weight: 800;' : '';
    const bankItalic = ic.bankItalic ? 'font-style: italic;' : '';
    const bankUnderline = ic.bankUnderline ? 'text-decoration: underline;' : '';
    const bankAlign = ic.bankAlign || 'left';

    return `
    <div style="margin-top: ${isHighItemCount ? '0.15rem' : '0.35rem'}; position: relative;">
      <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 6px; margin-bottom: 4px; position: relative;">
        <!-- Left: Bank Details -->
        ${ic.showBankDetails ? `
          <div id="invoice-draggable-bank" class="canva-selectable-text" data-text-key="bankDetails" style="transform: translate(${ic.bankOffsetX || 0}px, ${ic.bankOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; position: relative; font-family: ${bankFamily}; font-size: ${bankSize}; color: ${bankColor}; text-align: ${bankAlign}; ${bankBold} ${bankItalic} ${bankUnderline} z-index: 10; touch-action: none; user-select: none; ${getTextStyle('bankDetails')}">
            ${isInteractiveDrag ? `
              <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #0284c7; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">
                DRAG BANK
              </div>
            ` : ''}
            <div style="${getTextStyle('bankTitle', 'font-weight: 900; color: #0b1428; font-size: 1.05em;')}"><span class="canva-selectable-text" data-text-key="bankTitle">${getTextValue('bankTitle', ic.bankTitle || 'BANK DETAILS')}</span></div>
            <div style="${getTextStyle('bankHolder', 'font-weight: 700; color: #dc2626;')}"><span class="canva-selectable-text" data-text-key="bankHolder">${getTextValue('bankHolder', ic.bankHolder || s.bankAccountName || 'G V LIYANAGE')}</span></div>
            <div style="${getTextStyle('bankNumber', `font-family: monospace; font-weight: 900; font-size: 1.15em; color: ${bankAccColor};`)}"><span class="canva-selectable-text" data-text-key="bankNumber">${getTextValue('bankNumber', ic.bankNumber || s.bankAccountNumber || '80194613')}</span></div>
            <div style="${getTextStyle('bankName', 'font-weight: 700; color: #0b1428;')}"><span class="canva-selectable-text" data-text-key="bankName">${getTextValue('bankName', ic.bankName || s.bankName || 'BANK OF CEYLON - MATARA')}</span></div>
          </div>
        ` : '<div></div>'}

        <!-- Center: Slanted Round Seal Stamp -->
        <div style="position: relative; text-align: center; min-width: ${isHighItemCount ? '120px' : '140px'}; min-height: ${isHighItemCount ? '65px' : '75px'}; display: flex; align-items: center; justify-content: center;">
          ${ic.showStamp ? `
            <div id="invoice-draggable-stamp" class="canva-draggable-asset" data-asset="stamp" style="position: absolute; left: 50%; top: 50%; transform: translate(calc(-50% + ${ic.stampOffsetX || 0}px), calc(-50% + ${ic.stampOffsetY || -12}px)) rotate(${ic.stampRotation ?? -12}deg); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; z-index: 12; display: inline-block; touch-action: none; user-select: none; ${isInteractiveDrag && options.selectedAssetKey === 'stamp' ? 'outline: 2px solid #059669; outline-offset: 3px; box-shadow: 0 0 0 4px rgba(5,150,105,0.2);' : (isInteractiveDrag ? 'outline: 1.5px dashed rgba(5,150,105,0.45); outline-offset: 2px;' : '')}">
              <img src="${ic.stampUrl || s.stampUrl || '/assets/excel_invoice_img_2.png'}" alt="Company Stamp" style="width: ${ic.stampWidth || (isHighItemCount ? 84 : 96)}px; opacity: ${ic.stampOpacity ?? 0.85}; pointer-events: none; user-select: none; display: block;" />
              ${isInteractiveDrag ? `
                <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: -6px; background: #059669; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">
                  STAMP
                </div>
                <div class="canva-asset-resize-handle" data-asset="stamp" style="display: ${options.selectedAssetKey === 'stamp' ? 'block' : 'none'}; position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #059669; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize stamp"></div>
                <div class="canva-asset-rotate-stem" style="display: ${options.selectedAssetKey === 'stamp' ? 'block' : 'none'}; position: absolute; left: 50%; top: -20px; width: 2px; height: 20px; background: #059669; transform: translateX(-50%); pointer-events: none;"></div>
                <div class="canva-asset-rotate-knob" data-asset="stamp" style="display: ${options.selectedAssetKey === 'stamp' ? 'flex' : 'none'}; position: absolute; left: 50%; top: -32px; transform: translateX(-50%); width: 20px; height: 20px; background: #ffffff; border: 2px solid #059669; border-radius: 50%; cursor: grab; align-items: center; justify-content: center; font-size: 11px; color: #059669; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 35;" title="Drag in circle for 360° Free Rotation">↻</div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <!-- Right: Signature & Signatory -->
        <div style="text-align: center; position: relative; min-width: ${isHighItemCount ? '140px' : '170px'}; width: auto; max-width: 320px; min-height: ${isHighItemCount ? '50px' : '75px'}; display: flex; flex-direction: column; align-items: center; justify-content: flex-end;">
          ${ic.showSignature ? `
            <div id="invoice-draggable-signature" class="canva-draggable-asset" data-asset="signature" style="transform: translate(${ic.signatureOffsetX || 0}px, ${ic.signatureOffsetY || 0}px) rotate(${ic.signatureRotation || 0}deg); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; display: inline-block; position: relative; z-index: 11; touch-action: none; user-select: none; ${isInteractiveDrag && options.selectedAssetKey === 'signature' ? 'outline: 2px solid #9333ea; outline-offset: 3px; box-shadow: 0 0 0 4px rgba(147,51,234,0.2);' : (isInteractiveDrag ? 'outline: 1.5px dashed rgba(147,51,234,0.45); outline-offset: 2px;' : '')}">
              <img src="${ic.signatureUrl || s.signatureUrl || '/assets/excel_invoice_img_3.png'}" alt="Signature" style="width: ${ic.signatureWidth || (isHighItemCount ? 76 : 100)}px; height: auto; margin-bottom: -2px; pointer-events: none; user-select: none; display: block;" />
              ${isInteractiveDrag ? `
                <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #9333ea; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">
                  SIGNATURE
                </div>
                <div class="canva-asset-resize-handle" data-asset="signature" style="display: ${options.selectedAssetKey === 'signature' ? 'block' : 'none'}; position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #9333ea; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize signature"></div>
                <div class="canva-asset-rotate-stem" style="display: ${options.selectedAssetKey === 'signature' ? 'block' : 'none'}; position: absolute; left: 50%; top: -20px; width: 2px; height: 20px; background: #9333ea; transform: translateX(-50%); pointer-events: none;"></div>
                <div class="canva-asset-rotate-knob" data-asset="signature" style="display: ${options.selectedAssetKey === 'signature' ? 'flex' : 'none'}; position: absolute; left: 50%; top: -32px; transform: translateX(-50%); width: 20px; height: 20px; background: #ffffff; border: 2px solid #9333ea; border-radius: 50%; cursor: grab; align-items: center; justify-content: center; font-size: 11px; color: #9333ea; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 35;" title="Drag in circle for 360° Free Rotation">↻</div>
              ` : ''}
            </div>
          ` : `
            <div style="height: 38px; width: 140px; display: flex; align-items: flex-end; justify-content: center; margin-bottom: 4px;">
              <div style="border-bottom: 1px dashed #64748b; width: 100%;"></div>
            </div>
          `}
          <!-- Draggable Signatory Title -->
          <div id="invoice-draggable-signatory-title" style="position: relative; transform: translate(${ic.signatoryTitleOffsetX || 0}px, ${ic.signatoryTitleOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; margin-top: 1px; touch-action: none; user-select: none; width: ${ic.signatoryTitleWidth ? `${ic.signatoryTitleWidth}px` : 'auto'}; white-space: nowrap !important; display: inline-block;">
            ${isInteractiveDrag ? `
              <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #dc2626; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG TITLE</div>
              <div class="canva-asset-resize-handle" data-handle="w" data-asset="signatoryTitle" style="display: ${options.selectedAssetKey === 'signatoryTitle' ? 'block' : 'none'}; position: absolute; left: -7px; top: 50%; transform: translateY(-50%); width: 8px; height: 16px; background: #ffffff; border: 2px solid #dc2626; border-radius: 3px; cursor: ew-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag left border to expand width"></div>
              <div class="canva-asset-resize-handle" data-handle="e" data-asset="signatoryTitle" style="display: ${options.selectedAssetKey === 'signatoryTitle' ? 'block' : 'none'}; position: absolute; right: -7px; top: 50%; transform: translateY(-50%); width: 8px; height: 16px; background: #ffffff; border: 2px solid #dc2626; border-radius: 3px; cursor: ew-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag right border to expand width"></div>
            ` : ''}
            <div class="canva-selectable-text" data-text-key="signatoryTitle" style="${getTextStyle('signatoryTitle', `font-size: ${isHighItemCount ? '0.55em' : '0.64em'}; color: #dc2626; font-weight: 700; margin-top: 1px; user-select: none; white-space: nowrap !important; display: inline-block;`)}">
              ${getTextValue('signatoryTitle', s.signatoryTitle || '[Founder/ Solution Architect]')}
            </div>
          </div>

          <!-- Draggable Issued By Label -->
          <div id="invoice-draggable-issued-by" style="position: relative; transform: translate(${ic.issuedByOffsetX || 0}px, ${ic.issuedByOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; margin-top: 1px; touch-action: none; user-select: none; width: ${ic.issuedByWidth ? `${ic.issuedByWidth}px` : 'auto'}; white-space: nowrap !important; display: inline-block;">
            ${isInteractiveDrag ? `
              <div class="canva-drag-handle-pill" style="position: absolute; top: -14px; left: 0; background: #475569; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG ISSUED BY</div>
              <div class="canva-asset-resize-handle" data-handle="w" data-asset="issuedBy" style="display: ${options.selectedAssetKey === 'issuedBy' ? 'block' : 'none'}; position: absolute; left: -7px; top: 50%; transform: translateY(-50%); width: 8px; height: 16px; background: #ffffff; border: 2px solid #475569; border-radius: 3px; cursor: ew-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag left border to expand width"></div>
              <div class="canva-asset-resize-handle" data-handle="e" data-asset="issuedBy" style="display: ${options.selectedAssetKey === 'issuedBy' ? 'block' : 'none'}; position: absolute; right: -7px; top: 50%; transform: translateY(-50%); width: 8px; height: 16px; background: #ffffff; border: 2px solid #475569; border-radius: 3px; cursor: ew-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag right border to expand width"></div>
            ` : ''}
            <div class="canva-selectable-text" data-text-key="issuedBy" style="${getTextStyle('issuedBy', `font-size: ${isHighItemCount ? '0.54em' : '0.62em'}; color: #334155; font-weight: 600; user-select: none; white-space: nowrap !important; display: inline-block;`)}">
              <b>${isQuotation ? 'Prepared & Issued By' : 'Issued By'}</b>
            </div>
          </div>
        </div>
      </div>

      <!-- Blue Bar: Thank you for your business ! -->
      <div id="invoice-draggable-footer-msg" style="position: relative; transform: translate(${ic.footerMsgOffsetX || 0}px, ${ic.footerMsgOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; margin-top: 6px; touch-action: none; user-select: none;">
        ${isInteractiveDrag ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #0369a1; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG FOOTER MSG</div>` : ''}
        <div class="canva-selectable-text" data-text-key="footerMsg" style="${getTextStyle('footerMsg', `background: #e0f2fe; border: 1px solid #bae6fd; text-align: center; padding: ${isHighItemCount ? '2px 4px' : '3px 6px'}; font-size: ${isHighItemCount ? '0.60em' : '0.68em'}; font-weight: 700; color: #0369a1; font-style: italic; border-radius: 2px; user-select: none;`)}">
          ${getTextValue('footerMsg', ic.bankFooterMsg || 'Thank you for your business !')}
        </div>
      </div>
    </div>
    `;
  };

  // Section 6: Official Brand Partner Logos Footer Strip (invoice footer.png)
  const renderBrandLogosFooter = (pageIdx = 0, totalPages = 1) => {
    if (ic.showBrandLogos === false) return '';
    const footerSrc = ic.footerImageUrl || '/assets/invoice_footer.png';
    const footerH = ic.elementRegistry?.footerStrip?.height || ic.elementRegistry?.['invoice-draggable-footer']?.height || ic.footerHeight || (isHighItemCount ? 32 : 42);
    return `
      <div id="invoice-draggable-footer${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: relative; transform: translate(${ic.footerOffsetX || 0}px, ${ic.footerOffsetY || 0}px); cursor: ${isInteractiveDrag ? 'grab' : 'default'}; touch-action: none; user-select: none;">
        ${isInteractiveDrag && pageIdx === 0 ? `<div class="canva-drag-handle-pill" style="position: absolute; top: -14px; right: 0; background: #be185d; color: #ffffff; border-radius: 4px; padding: 2px 6px; font-size: 9px; font-weight: 800; white-space: nowrap; box-shadow: 0 1px 4px rgba(0,0,0,0.35); z-index: 30; cursor: grab; user-select: none; pointer-events: auto;">DRAG FOOTER</div>` : ''}
        <div id="invoice-brands-footer${pageIdx > 0 ? '-' + pageIdx : ''}" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding-top: ${isHighItemCount ? '2px' : '6px'}; margin-top: ${isHighItemCount ? '2px' : '6px'}; border-top: 1px solid #cbd5e1; width: 100%; box-sizing: border-box; position: relative;">
          ${totalPages > 1 ? `<div style="width: 100%; text-align: right; font-size: 8px; font-weight: 700; color: #94a3b8; margin-bottom: 2px;">Page ${pageIdx + 1} of ${totalPages}</div>` : ''}
          <img src="${footerSrc}" alt="Authorized Brand Partners" style="width: 100%; height: ${footerH}px; max-height: ${footerH}px; object-fit: contain; display: block; pointer-events: none; user-select: none;" />
          ${isInteractiveDrag && pageIdx === 0 ? `
            <div class="canva-asset-resize-handle" data-asset="footer" style="display: ${options.selectedAssetKey === 'footer' ? 'block' : 'none'}; position: absolute; right: 0px; bottom: 0px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #be185d; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize footer"></div>
          ` : ''}
        </div>
      </div>
    `;
  };

  const sectionMap = {
    'company_header': renderCompanyHeader,
    'customer_box': renderCustomerBox,
    'items_table': renderItemsTable,
    'totals_section': renderTotalsSection,
    'terms_section': renderTermsSection,
    'bank_signature_section': renderBankAndSignature,
    'brand_logos_footer': renderBrandLogosFooter
  };

  const paperWidthMap = {
    'a4_portrait': 794,
    'a4_landscape': 1040,
    'a5_portrait': 540,
    'a5_landscape': 780,
    'letter_portrait': 790,
    'letter_landscape': 1020,
    'pos_80mm': 340
  };
  const currentPaperWidth = paperWidthMap[ic.paperSize] || 794;
  const isPortraitA4 = (ic.paperSize || 'a4_portrait') === 'a4_portrait';
  const paperHeightStyle = isPortraitA4 ? 'height: 1045px; min-height: 1045px; max-height: 1045px;' : '';

  const authenticSectionsOrder = [
    'company_header',
    'items_table',
    'totals_section',
    'terms_section',
    'bank_signature_section',
    'brand_logos_footer'
  ];

  let effectiveSections = Array.isArray(ic.sectionsOrder) && ic.sectionsOrder.length > 0 ? [...ic.sectionsOrder] : [...authenticSectionsOrder];
  effectiveSections = effectiveSections.filter(s => s !== 'customer_box');

  const itemsIdx = effectiveSections.indexOf('items_table');
  const totalsIdx = effectiveSections.indexOf('totals_section');
  if (itemsIdx !== -1 && totalsIdx !== -1 && totalsIdx < itemsIdx) {
    effectiveSections.splice(totalsIdx, 1);
    const newItemsIdx = effectiveSections.indexOf('items_table');
    effectiveSections.splice(newItemsIdx + 1, 0, 'totals_section');
  }

  if (ic.showBrandLogos !== false && !effectiveSections.includes('brand_logos_footer')) {
    effectiveSections.push('brand_logos_footer');
  }

  const effectivePaperPadding = options.customizerOverrides?.paperPadding !== undefined
    ? options.customizerOverrides.paperPadding
    : (isHighItemCount ? 14 : (ic.paperPadding || 20));

  const renderCanvaElements = () => (ic.canvasElements || []).map((elem) => {
    const isSelected = isInteractiveDrag && options.selectedElementId === elem.id;
    const rot = elem.rotation || 0;
    if (elem.type === 'shape') {
      return `
        <div class="canva-canvas-elem" data-elem-id="${elem.id}" style="position: absolute; left: ${elem.x || 40}px; top: ${elem.y || 40}px; width: ${elem.width || 120}px; height: ${elem.height || 60}px; transform: rotate(${rot}deg); background: ${elem.fill || 'rgba(37,99,235,0.1)'}; border: ${elem.strokeWidth || 1}px ${elem.strokeStyle || 'solid'} ${elem.stroke || '#2563eb'}; border-radius: ${elem.borderRadius || 0}px; opacity: ${elem.opacity ?? 1}; z-index: ${elem.zIndex || 5}; cursor: ${isInteractiveDrag ? 'grab' : 'default'}; box-sizing: border-box; ${isSelected ? 'outline: 2px solid #1d68f0; outline-offset: 2px; box-shadow: 0 0 0 4px rgba(29,104,240,0.2);' : ''}">
          ${isInteractiveDrag ? `
            <div style="position: absolute; top: -18px; left: 0; background: #1d68f0; color: #fff; font-size: 9px; font-weight: 800; padding: 1px 5px; border-radius: 3px; pointer-events: none; white-space: nowrap;">
              ${elem.name || 'Rectangle'}
            </div>
            <div class="canva-resize-handle" data-handle="se" style="display: ${isSelected ? 'block' : 'none'}; position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #1d68f0; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize"></div>
            <div class="canva-rotate-stem" style="display: ${isSelected ? 'block' : 'none'}; position: absolute; left: 50%; top: -20px; width: 2px; height: 20px; background: #1d68f0; transform: translateX(-50%); pointer-events: none;"></div>
            <div class="canva-rotate-knob" data-elem-id="${elem.id}" style="display: ${isSelected ? 'flex' : 'none'}; position: absolute; left: 50%; top: -32px; transform: translateX(-50%); width: 20px; height: 20px; background: #ffffff; border: 2px solid #1d68f0; border-radius: 50%; cursor: grab; align-items: center; justify-content: center; font-size: 11px; color: #1d68f0; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 35;" title="Drag in circle for 360° Free Rotation">↻</div>
          ` : ''}
        </div>
      `;
    } else if (elem.type === 'image') {
      return `
        <div class="canva-canvas-elem" data-elem-id="${elem.id}" style="position: absolute; left: ${elem.x || 40}px; top: ${elem.y || 40}px; width: ${elem.width || 100}px; height: auto; transform: rotate(${rot}deg); opacity: ${elem.opacity ?? 1}; z-index: ${elem.zIndex || 8}; cursor: ${isInteractiveDrag ? 'grab' : 'default'}; ${isSelected ? 'outline: 2px solid #d97706; outline-offset: 2px; box-shadow: 0 0 0 4px rgba(217,119,6,0.2);' : (isInteractiveDrag ? 'outline: 1.5px dashed rgba(217,119,6,0.45); outline-offset: 2px;' : '')}">
          <img src="${elem.src}" alt="${elem.name || 'Uploaded'}" style="width: 100%; height: auto; display: block; pointer-events: none; user-select: none;" />
          ${isInteractiveDrag ? `
            <div style="position: absolute; top: -18px; left: 0; background: #d97706; color: #fff; font-size: 9px; font-weight: 800; padding: 1px 5px; border-radius: 3px; pointer-events: none; white-space: nowrap;">
              ${elem.name || 'Image'}
            </div>
            <div class="canva-resize-handle" data-handle="se" style="display: ${isSelected ? 'block' : 'none'}; position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #d97706; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize"></div>
            <div class="canva-rotate-stem" style="display: ${isSelected ? 'block' : 'none'}; position: absolute; left: 50%; top: -20px; width: 2px; height: 20px; background: #d97706; transform: translateX(-50%); pointer-events: none;"></div>
            <div class="canva-rotate-knob" data-elem-id="${elem.id}" style="display: ${isSelected ? 'flex' : 'none'}; position: absolute; left: 50%; top: -32px; transform: translateX(-50%); width: 20px; height: 20px; background: #ffffff; border: 2px solid #d97706; border-radius: 50%; cursor: grab; align-items: center; justify-content: center; font-size: 11px; color: #d97706; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 35;" title="Drag in circle for 360° Free Rotation">↻</div>
          ` : ''}
        </div>
      `;
    } else if (elem.type === 'text') {
      const textKey = `custom_${elem.id}`;
      const isTextSel = isInteractiveDrag && (options.selectedTextKey === textKey || options.selectedElementId === elem.id);
      const customStyle = getTextStyle(textKey, `font-family: ${elem.fontFamily || 'Arial, sans-serif'}; font-size: ${elem.fontSize || '22px'}; color: ${elem.color || '#0b1428'}; font-weight: ${elem.bold ? '900' : 'normal'}; font-style: ${elem.italic ? 'italic' : 'normal'}; text-decoration: ${elem.underline ? 'underline' : 'none'}; text-align: ${elem.align || 'left'}; letter-spacing: ${elem.letterSpacing || 0}px; line-height: ${elem.lineHeight || 1.3}; text-transform: ${elem.textTransform || 'none'};`);
      return `
        <div class="canva-canvas-elem canva-text-elem" data-elem-id="${elem.id}" style="position: absolute; left: ${elem.x || 40}px; top: ${elem.y || 40}px; width: ${elem.width || 240}px; transform: rotate(${rot}deg); opacity: ${elem.opacity ?? 1}; z-index: ${elem.zIndex || 15}; cursor: ${isInteractiveDrag ? 'grab' : 'default'}; ${isTextSel ? 'outline: 2px solid #1d68f0; outline-offset: 2px; box-shadow: 0 0 0 4px rgba(29,104,240,0.2);' : ''}">
          ${isInteractiveDrag ? `
            <div style="position: absolute; top: -18px; left: 0; background: #1d68f0; color: #fff; font-size: 9px; font-weight: 800; padding: 1px 5px; border-radius: 3px; pointer-events: none; white-space: nowrap;">
              ${elem.name || 'Text Box'}
            </div>
            <div class="canva-resize-handle" data-handle="se" style="display: ${isTextSel ? 'block' : 'none'}; position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #ffffff; border: 2.5px solid #1d68f0; border-radius: 50%; cursor: nwse-resize; z-index: 35; box-shadow: 0 1px 4px rgba(0,0,0,0.3);" title="Drag corner to resize text box"></div>
            <div class="canva-rotate-stem" style="display: ${isTextSel ? 'block' : 'none'}; position: absolute; left: 50%; top: -20px; width: 2px; height: 20px; background: #1d68f0; transform: translateX(-50%); pointer-events: none;"></div>
            <div class="canva-rotate-knob" data-elem-id="${elem.id}" style="display: ${isTextSel ? 'flex' : 'none'}; position: absolute; left: 50%; top: -32px; transform: translateX(-50%); width: 20px; height: 20px; background: #ffffff; border: 2px solid #1d68f0; border-radius: 50%; cursor: grab; align-items: center; justify-content: center; font-size: 11px; color: #1d68f0; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 35;" title="Drag in circle for 360° Free Rotation">↻</div>
          ` : ''}
          <div class="canva-selectable-text" data-text-key="${textKey}" style="${customStyle}; word-break: break-word; user-select: none;">
            ${getTextValue(textKey, elem.text || 'Add your text here')}
          </div>
        </div>
      `;
    }
    return '';
  }).join('');

  // Renders one self-contained page with a FIXED bottom footer
  const renderSheetContent = (pageIdx = 0, pageItems = items, isLast = true) => {
    const isFirst = (pageIdx === 0);
    const startIdx = pageIdx * ITEMS_PER_PAGE;

    return `
      <!-- Watermark Background Graphic (Centered - Top Layer Overlay) -->
      ${ic.showWatermark ? `
        <div id="invoice-draggable-watermark${pageIdx > 0 ? '-' + pageIdx : ''}" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 9999; overflow: hidden;">
          <img src="${ic.watermarkUrl || '/assets/watermark.jpeg'}" alt="Watermark" style="width: ${ic.watermarkSize || 420}px; max-width: 85%; opacity: ${ic.watermarkOpacity ?? 0.08}; transform: translate(${ic.watermarkOffsetX || 0}px, ${ic.watermarkOffsetY || 0}px) rotate(${ic.watermarkRotation ?? -20}deg); ${ic.watermarkGrayscale !== false ? 'filter: grayscale(100%);' : ''} pointer-events: none; user-select: none; display: block;" />
        </div>
      ` : ''}

      <!-- Canva Custom Shapes, Banners, Rectangles, Lines, and Placed Images (First Sheet Only) -->
      ${isFirst ? renderCanvaElements() : ''}

      <!-- Top Header Block (Fixed & Frozen at the top) -->
      <div class="invoice-sheet-header-block" style="flex-shrink: 0; position: relative; z-index: 2; margin-bottom: 4px;">
        ${renderCompanyHeader(pageIdx, totalPages)}
      </div>

      <!-- Middle Content Block (Table + Totals + Terms) -->
      <div class="invoice-sheet-middle-block" style="flex: 1 1 auto; display: flex; flex-direction: column; justify-content: flex-start; min-height: 0; margin-bottom: 4px; position: relative; z-index: 2;">
        ${renderItemsTable(pageItems, startIdx, isLast, pageIdx, totalPages)}

        ${renderTotalsSection()}
        ${renderTermsSection()}
      </div>

      <!-- FIXED BOTTOM FOOTER BLOCK (Anchored permanently at the bottom of EVERY sheet) -->
      <div class="invoice-sheet-fixed-footer-block" style="margin-top: auto; flex-shrink: 0; position: relative; z-index: 2;">
        ${renderBankAndSignature()}
        ${renderBrandLogosFooter(pageIdx, totalPages)}
      </div>
    `;
  };

  if (!isMultiPage) {
    return `
      <div id="print-sheet-actual" class="invoice-page-sheet" style="width: ${currentPaperWidth}px; max-width: 100%; ${paperHeightStyle} background: #ffffff; color: #000000; padding: ${effectivePaperPadding}px; font-family: ${ic.fontFamily}; font-size: ${ic.baseFontSize}; line-height: 1.3; border: ${borderCss}; position: relative; overflow: hidden; box-sizing: border-box; box-shadow: 0 4px 20px rgba(0,0,0,0.15); display: flex; flex-direction: column; justify-content: space-between; -webkit-font-smoothing: subpixel-antialiased; -moz-osx-font-smoothing: auto; text-rendering: optimizeLegibility;">
        ${renderSheetContent(0, items, true)}
      </div>
    `;
  }

  // Multi-page template rendering (split cleanly into A4 sheets with max 15 items per sheet):
  return `
    <div class="invoice-multi-page-container" style="display: flex; flex-direction: column; gap: 24px; align-items: center; width: 100%; box-sizing: border-box;">
      ${Array.from({ length: totalPages }).map((_, p) => {
        const isLastPage = (p === totalPages - 1);
        const startIdx = p * ITEMS_PER_PAGE;
        const pageItems = items.slice(startIdx, startIdx + ITEMS_PER_PAGE);

        return `
          <div id="${p === 0 ? 'print-sheet-actual' : `print-sheet-page-${p + 1}`}" class="invoice-page-sheet" style="width: ${currentPaperWidth}px; max-width: 100%; ${paperHeightStyle} background: #ffffff; color: #000000; padding: ${effectivePaperPadding}px; font-family: ${ic.fontFamily}; font-size: ${ic.baseFontSize}; line-height: 1.3; border: ${borderCss}; position: relative; overflow: hidden; box-sizing: border-box; box-shadow: 0 4px 20px rgba(0,0,0,0.15); display: flex; flex-direction: column; justify-content: space-between; -webkit-font-smoothing: subpixel-antialiased; -moz-osx-font-smoothing: auto; text-rendering: optimizeLegibility;">
            ${renderSheetContent(p, pageItems, isLastPage)}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ==========================================================================
// CANVA-STYLE CANVAS RENDERER — True element-level independent positioning
// Used only in InvoiceCustomizerModal interactive mode (never in print)
// ==========================================================================
export function renderLiveInvoiceCanvas(cfg, sampleData, storeSettings, selectedIds = []) {
  const order = sampleData || {};
  const s = storeSettings || {};
  const ic = cfg || {};
  const reg = ic.elementRegistry || {};
  const selectedSet = new Set(Array.isArray(selectedIds) ? selectedIds : [selectedIds].filter(Boolean));

  const getEP = (id) => getElemPos(id, reg);

  const getTextValue = (key, defaultVal) => {
    if (ic.customTextValues && ic.customTextValues[key] !== undefined) {
      let val = ic.customTextValues[key];
      if (key === 'regNo' && typeof val === 'string') {
        const cleanNo = val.replace(/^(\s*|&nbsp;|\u00a0)*(REG\s*NO[\s\u00a0:&nbsp;]*)+/gi, '').trim();
        const resolvedNo = cleanNo || s.regNo || '';
        return resolvedNo ? `REG NO: &nbsp; ${resolvedNo}` : '';
      }
      return val;
    }
    if (key === 'regNo' && typeof defaultVal === 'string') {
      const cleanNo = defaultVal.replace(/^(\s*|&nbsp;|\u00a0)*(REG\s*NO[\s\u00a0:&nbsp;]*)+/gi, '').trim();
      const resolvedNo = cleanNo || s.regNo || '';
      return resolvedNo ? `REG NO: &nbsp; ${resolvedNo}` : '';
    }
    return defaultVal;
  };

  const getStyleForElemInline = (key) => {
    const ts = ic.textStyles || {};

    const isDocTitle = ['docTitle', 'title', 'invoice-draggable-title'].includes(key);
    const isDocMeta = ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'].includes(key);
    const isCompany = ['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyName', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'].includes(key);
    const isBank = ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'].includes(key);
    const isTerms = ['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'].includes(key);

    if (isDocTitle) {
      const groupKeys = ['docTitle', 'title', 'invoice-draggable-title'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean) || (ic.titleFontSize ? (typeof ic.titleFontSize === 'number' ? `${ic.titleFontSize}px` : ic.titleFontSize) : null);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const sharedLetterSpacing = groupKeys.map(k => ts[k]?.letterSpacing).find(Boolean);
      const direct = ts[key] || ts['docTitle'] || ts['title'] || ts['invoice-draggable-title'] || {};
      return {
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
        ...(sharedLetterSpacing ? { letterSpacing: sharedLetterSpacing } : {}),
      };
    }

    if (isDocMeta) {
      const groupKeys = ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const sharedLetterSpacing = groupKeys.map(k => ts[k]?.letterSpacing).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['docMeta'] || ts['invoice-draggable-doc-meta'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
        ...(sharedLetterSpacing ? { letterSpacing: sharedLetterSpacing } : {}),
      };
    }

    if (isBank) {
      const groupKeys = ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const sharedLetterSpacing = groupKeys.map(k => ts[k]?.letterSpacing).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['bank'] || ts['bankDetails'] || ts['invoice-draggable-bank'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
        ...(sharedLetterSpacing ? { letterSpacing: sharedLetterSpacing } : {}),
      };
    }

    if (isCompany && key !== 'companyName') {
      const groupKeys = ['companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['companyAddress'] || ts['companyInfo'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
      };
    }

    if (isTerms) {
      const groupKeys = ['terms', 'termsTitle', 'termsBody'];
      const sharedFontSize = groupKeys.map(k => ts[k]?.fontSize).find(Boolean);
      const sharedFontFamily = groupKeys.map(k => ts[k]?.fontFamily).find(Boolean);
      const direct = ts[key] || {};
      const groupMaster = ts['terms'] || {};
      return {
        ...groupMaster,
        ...direct,
        ...(sharedFontSize ? { fontSize: sharedFontSize } : {}),
        ...(sharedFontFamily ? { fontFamily: sharedFontFamily } : {}),
      };
    }

    if (key === 'totalsSummary' || key === 'totals') {
      return ts['totalsSummary'] || ts['totals'] || {};
    }

    return ts[key] || {};
  };

  const getTextStyleInline = (key, defaults = '') => {
    const st = getStyleForElemInline(key);
    const parts = [defaults];
    if (st.fontFamily) parts.push(`font-family:${st.fontFamily} !important`);
    if (st.fontSize) parts.push(`font-size:${typeof st.fontSize === 'number' ? st.fontSize + 'px' : st.fontSize} !important`);
    if (st.color) parts.push(`color:${st.color} !important`);
    if (st.bold !== undefined) parts.push(`font-weight:${st.bold ? '900' : 'normal'} !important`);
    if (st.italic !== undefined) parts.push(`font-style:${st.italic ? 'italic' : 'normal'} !important`);
    if (st.underline || st.strike) parts.push(`text-decoration:${[st.underline ? 'underline' : '', st.strike ? 'line-through' : ''].filter(Boolean).join(' ')} !important`);
    if (st.textTransform) parts.push(`text-transform:${st.textTransform} !important`);
    if (st.align) parts.push(`text-align:${st.align} !important`);
    if (st.letterSpacing !== undefined) parts.push(`letter-spacing:${st.letterSpacing}px !important`);
    if (key === 'signatoryTitle' || key === 'issuedBy') parts.push('white-space:nowrap !important');
    return parts.filter(Boolean).join(';');
  };

  // Wrapper for each element: absolute positioned, with Canva selection overlay
  const wrapElem = (id, innerHtml, extraWrapperStyle = '') => {
    const pos = getEP(id);
    if (pos.hidden) return '';
    const isSelected = selectedSet.has(id);
    const wrapCss = elemWrapperCss(pos, isSelected, true);
    const overlay = (isSelected && selectedSet.size === 1)
      ? renderCanvaSelectionOverlay({ id, allSelectedIds: [...selectedSet], accentColor: '#2563eb' })
      : '';
    const hoverBadge = !isSelected ? `
      <div class="canva-hover-badge" style="position: absolute; top: -18px; left: 0; background: #2563eb; color: #ffffff; font-size: 9px; font-weight: 800; padding: 1px 5px; border-radius: 3px; pointer-events: none; white-space: nowrap; opacity: 0; transition: opacity 0.1s ease; z-index: 105; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
        Move / Click to Format
      </div>
    ` : '';

    return `
      <div class="canva-invoice-elem canva-elem-hoverable ${isSelected ? 'canva-elem-selected' : ''}" data-elem-id="${id}"
        style="${wrapCss};${extraWrapperStyle}">
        ${hoverBadge}
        ${innerHtml}
        ${overlay}
      </div>
    `;
  };

  // Formatted values
  const items = order.items || [];
  const rawCustomer = order.customer;
  const customerNameInput = (typeof rawCustomer === 'string' ? rawCustomer : rawCustomer?.name) || order.customerName || order.clientName || '';
  const cx = {
    name: customerNameInput || (typeof rawCustomer === 'object' && rawCustomer?.name) || 'Walk-in Customer',
    phone: (typeof rawCustomer === 'object' && rawCustomer?.phone) || order.customerPhone || order.phone || '',
    address: (typeof rawCustomer === 'object' && rawCustomer?.address) || order.customerAddress || order.address || '',
    item: (typeof rawCustomer === 'object' && rawCustomer?.item) || order.item || order.category || 'CCTV Security System (4MP IP)',
    model: (typeof rawCustomer === 'object' && rawCustomer?.model) || order.model || 'Hikvision AcuSense + Dahua NVR',
    serialNo: (typeof rawCustomer === 'object' && rawCustomer?.serialNo) || order.serialNo || 'SN-CCTV-2026-9841'
  };
  const d = new Date(order.date || order.createdAt || Date.now());
  const formattedDate = !isNaN(d) ? `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}` : '01/01/2026';
  const currentYear = new Date().getFullYear();
  const docTitlePill = ic.docTitle || (order.isQuotation ? 'QUOTATION' : 'INVOICE');
  const docNumberVal = order.invoiceNumber || (order.isQuotation ? `QT-TS-${currentYear}-00001` : `IN-TS-${currentYear}-00001`);
  const invoiceTotal = Number(order.grandTotal || 0);
  const advance = Number(order.advancePayment || 0);
  const balance = Number(order.balancePayment || invoiceTotal);

  const activeTerms = (Array.isArray(s.termsList) && s.termsList.length > 0)
    ? s.termsList
    : (ic.customTermsList || ic.termsList || [
        'Warranty covers only for manufacturer\'s defects.',
        'Damages, or defects due to other causes such as Negligence, misuse, improper operation, power fluctuation, lightning or other natural disaster, sabotage or accident, etc. are NOT included under this warranty.',
        'Repairs or replacements necessitated by such causes not covered by the warranty are subject to charges for labor time and materials.',
        '03 Months warranty for the repaired parts.',
        'If the warranty sticker damaged or removed; The warranty is Voided.',
        'For repairs, it will take 5 to 7 days minimum according to the repair.'
      ]);

  const canvasWidth = 750;
  const canvasHeight = 1060;

  // ── Build all elements ──────────────────────────────────────────────────────

  const elems = [];

  // Watermark (if enabled - Top Layer Overlay)
  if (ic.showWatermark) {
    const wPos = getEP('watermark');
    elems.push(`
      <div style="${elemWrapperCss(wPos, false, false)};pointer-events:none;z-index:9999;">
        <img src="${ic.watermarkUrl || '/assets/watermark.jpeg'}" style="width:100%;opacity:${ic.watermarkOpacity ?? 0.08};${ic.watermarkGrayscale !== false ? 'filter:grayscale(100%)' : ''};display:block;user-select:none;" />
      </div>
    `);
  }

  // Document Title
  elems.push(wrapElem('docTitle', `
    <span class="canva-selectable-text" data-text-key="docTitle" style="${getTextStyleInline('docTitle','font-size:26px;font-weight:900;color:#1d68f0;letter-spacing:2px;text-decoration:underline;text-underline-offset:4px;font-family:Arial Black,Impact,sans-serif;display:block;text-align:center;width:100%;user-select:none;')}">
      ${getTextValue('docTitle', docTitlePill)}
    </span>
  `));

  // Invoice Number Label & Value
  elems.push(wrapElem('docNumberLabel', `
    <span class="canva-selectable-text" data-text-key="docNumberLabel" style="${getTextStyleInline('docNumberLabel','font-size:0.76em;font-weight:700;color:#0f172a;user-select:none;')}">
      ${getTextValue('docNumberLabel', 'INVOICE NUMBER :')}
    </span>
  `));
  elems.push(wrapElem('docNumberVal', `
    <span class="canva-selectable-text" data-text-key="docNumberVal" style="${getTextStyleInline('docNumberVal','font-size:0.76em;font-weight:700;color:#1d68f0;font-family:monospace;user-select:none;')}">
      ${getTextValue('docNumberVal', docNumberVal)}
    </span>
  `));

  // Date Label & Value
  elems.push(wrapElem('docDateLabel', `
    <span class="canva-selectable-text" data-text-key="docDateLabel" style="${getTextStyleInline('docDateLabel','font-size:0.76em;font-weight:700;color:#0f172a;user-select:none;')}">
      ${getTextValue('docDateLabel', 'INVOICE DATE :')}
    </span>
  `));
  elems.push(wrapElem('docDateVal', `
    <span class="canva-selectable-text" data-text-key="docDateVal" style="${getTextStyleInline('docDateVal','font-size:0.76em;color:#0f172a;user-select:none;')}">
      ${getTextValue('docDateVal', formattedDate)}
    </span>
  `));

  // Company Name
  elems.push(wrapElem('companyName', `
    <div class="canva-selectable-text" data-text-key="companyName" style="${getTextStyleInline('companyName','font-size:1.18em;font-weight:900;color:#1d68f0;user-select:none;')}">
      ${getTextValue('companyName', s.companyName || 'NINTAVUR CHESS UNION')}
    </div>
  `));

  // Company Address
  elems.push(wrapElem('companyAddress', `
    <div class="canva-selectable-text" data-text-key="companyAddress" style="${getTextStyleInline('companyAddress','font-size:0.68em;color:#334155;line-height:1.4;user-select:none;')}">
      <b>${getTextValue('addressLine1', s.address || s.companyAddress || '')}</b><br/>
      ${s.addressLine2 ? `${getTextValue('addressLine2', s.addressLine2)}<br/>` : ''}
      <b>Tel / Whatsapp :</b> ${getTextValue('phone', s.phone || s.companyPhone || '')}<br/>
      <b>${getTextValue('branches', s.branches || s.companyBranches || '')}</b><br/>
      <span style="color:#0284c7;">${getTextValue('email', s.email || s.companyEmail || '')}</span>
    </div>
  `));

  // Logo
  if (ic.showLogo !== false) {
    const lPos = getEP('logo');
    if (lPos.hidden) {
      // Skipped hidden logo
    } else {
      const isLogoSel = selectedSet.has('logo');
    elems.push(`
      <div class="canva-invoice-elem canva-elem-hoverable" data-elem-id="logo" style="${elemWrapperCss(lPos, isLogoSel, true)}">
        <img src="${ic.logoUrl || s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png'}" style="width:${lPos.width || 72}px;height:auto;display:block;pointer-events:none;user-select:none;" />
        ${isLogoSel ? renderCanvaSelectionOverlay({ id: 'logo', allSelectedIds: [...selectedSet], accentColor: '#6366f1' }) : ''}
      </div>
    `);
    }
  }

  // Reg No
  elems.push(wrapElem('regNo', `
    <span class="canva-selectable-text" data-text-key="regNo" style="${getTextStyleInline('regNo','font-size:0.74em;font-weight:800;color:#dc2626;user-select:none;')}">
      ${getTextValue('regNo', s.regNo ? `REG NO: &nbsp;${s.regNo}` : '')}
    </span>
  `));

  // Customer Box Table (as a unified block)
  const cPos = getEP('customerBox');
  if (!cPos.hidden) {
    const isCustBoxSel = selectedSet.has('customerBox');
    elems.push(`
      <div class="canva-invoice-elem canva-elem-hoverable" data-elem-id="customerBox" style="${elemWrapperCss(cPos, isCustBoxSel, true)};overflow:visible;">
      <table class="canva-selectable-text" data-text-key="customerBox" style="width:100%;border-collapse:collapse;font-size:0.68em;border:1.5px solid #2f5597;table-layout:fixed;">
        <tr>
          <td style="width:100px;padding:3px 6px;background:#2f5597;color:#ffffff;font-weight:800;border:1px solid #70a1d7;white-space:nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_details" style="${getTextStyleInline('custHdr_details', 'color:#ffffff;font-weight:800;')}">${getTextValue('custHdr_details', 'Customer Details')}</span></td>
          <td style="padding:3px 6px;border:1px solid #70a1d7;font-weight:700;color:#0f172a;"><span class="canva-selectable-text" data-text-key="custVal_name" style="${getTextStyleInline('custVal_name', '')}">${getTextValue('custVal_name', cx.name || 'Walk-in Customer')}</span></td>
        </tr>
        <tr>
          <td style="padding:3px 6px;background:#2f5597;color:#ffffff;font-weight:800;border:1px solid #70a1d7;white-space:nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_item" style="${getTextStyleInline('custHdr_item', 'color:#ffffff;font-weight:800;')}">${getTextValue('custHdr_item', 'Item')}</span></td>
          <td style="padding:3px 6px;border:1px solid #70a1d7;color:#1e293b;"><span class="canva-selectable-text" data-text-key="custVal_item" style="${getTextStyleInline('custVal_item', '')}">${getTextValue('custVal_item', cx.item || order.category || 'CCTV Security System (4MP IP)')}</span></td>
        </tr>
        <tr>
          <td style="padding:3px 6px;background:#2f5597;color:#ffffff;font-weight:800;border:1px solid #70a1d7;white-space:nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_model" style="${getTextStyleInline('custHdr_model', 'color:#ffffff;font-weight:800;')}">${getTextValue('custHdr_model', 'Model /Model No')}</span></td>
          <td style="padding:3px 6px;border:1px solid #70a1d7;color:#1e293b;"><span class="canva-selectable-text" data-text-key="custVal_model" style="${getTextStyleInline('custVal_model', '')}">${getTextValue('custVal_model', cx.model || 'Hikvision AcuSense + Dahua NVR')}</span></td>
        </tr>
        <tr>
          <td style="padding:3px 6px;background:#2f5597;color:#ffffff;font-weight:800;border:1px solid #70a1d7;white-space:nowrap;"><span class="canva-selectable-text" data-text-key="custHdr_serial" style="${getTextStyleInline('custHdr_serial', 'color:#ffffff;font-weight:800;')}">${getTextValue('custHdr_serial', 'Serial No')}</span></td>
          <td style="padding:3px 6px;border:1px solid #70a1d7;font-family:monospace;font-weight:700;color:#0f172a;"><span class="canva-selectable-text" data-text-key="custVal_serial" style="${getTextStyleInline('custVal_serial', '')}">${getTextValue('custVal_serial', cx.serialNo || 'SN-CCTV-2026-9841')}</span></td>
        </tr>
      </table>
      ${isCustBoxSel ? renderCanvaSelectionOverlay({ id: 'customerBox', allSelectedIds: [...selectedSet], accentColor: '#7c3aed' }) : ''}
    </div>
  `);
  }

  // Items Table (as a block — whole table selectable)
  const itemsWithWarranty = items.filter(it => it && it.warranty).length;
  const totalItemLines = items.length + itemsWithWarranty;
  const isCrowdedCanvas = totalItemLines >= 14 || items.length >= 8;
  const isVeryCrowdedCanvas = totalItemLines >= 18 || items.length >= 13;
  const canvasFontSize = isVeryCrowdedCanvas ? '0.62em' : (isCrowdedCanvas ? '0.66em' : '0.72em');
  const canvasPad = isVeryCrowdedCanvas ? '1px 5px' : (isCrowdedCanvas ? '1.5px 5px' : '2.5px 6px');

  const tablePad = canvasPad;
  const tableHeaderBg = ic.tableHeaderBg || '#2f5597';
  const tableHeaderColor = ic.tableHeaderColor || '#ffffff';
  const tableFontSize = ic.tableFontSize ? (typeof ic.tableFontSize === 'number' ? ic.tableFontSize + 'px' : ic.tableFontSize) : (ic.textStyles?.tableItems?.fontSize ? (typeof ic.textStyles.tableItems.fontSize === 'number' ? ic.textStyles.tableItems.fontSize + 'px' : ic.textStyles.tableItems.fontSize) : canvasFontSize);

  const itemRows = [...items];
  while (itemRows.length < 10) itemRows.push(null);

  const itemRowsHtml = itemRows.map((item, i) => {
    const itemKey = `itemDesc_${i}`;
    const zebra = ic.zebraStripes && i % 2 === 1 ? 'background:#f0f4ff;' : '';
    const cleanWarranty = item?.warranty ? String(item.warranty).replace(/^\s*[-—:\s]*\(?|\)?\s*$/g, '').trim() : '';
    return `
      <tr style="${zebra}">
        <td style="padding:${tablePad};border:1px solid #70a1d7;text-align:center;">${item ? i + 1 : ''}</td>
        <td style="padding:${tablePad};border:1px solid #70a1d7;">
          <div class="canva-selectable-text" data-text-key="${itemKey}" style="${getTextStyleInline(itemKey, 'font-weight:700;user-select:none;line-height:1.2;')}">
            ${getTextValue(itemKey, item ? (item.name || item.description || '') : '')}
          </div>
          ${cleanWarranty ? `<div style="font-size:0.80em;color:#16a34a;font-weight:600;line-height:1.1;margin-top:1px;">(${cleanWarranty})</div>` : ''}
        </td>
        <td style="padding:${tablePad};border:1px solid #70a1d7;text-align:right;">${item ? Number(item.unitPrice || item.price || 0).toLocaleString('en-US', {minimumFractionDigits:2}) : ''}</td>
        <td style="padding:${tablePad};border:1px solid #70a1d7;text-align:right;">${item ? Number(item.discountPrice || item.unitPrice || item.price || 0).toLocaleString('en-US', {minimumFractionDigits:2}) : ''}</td>
        <td style="padding:${tablePad};border:1px solid #70a1d7;text-align:center;">${item ? (item.quantity || item.qty || 1) : ''}</td>
        <td style="padding:${tablePad};border:1px solid #70a1d7;text-align:right;">${item ? Number(item.total || item.amount || (item.quantity || 1) * (item.discountPrice || item.unitPrice || item.price || 0)).toLocaleString('en-US', {minimumFractionDigits:2}) : ''}</td>
      </tr>
    `;
  }).join('');

  const tPos = getEP('tableItems');
  if (!tPos.hidden) {
    const isTableSel = selectedSet.has('tableItems');
    elems.push(`
      <div class="canva-invoice-elem canva-elem-hoverable" data-elem-id="tableItems" style="${elemWrapperCss(tPos, isTableSel, true)};overflow:visible;">
      <table class="canva-selectable-text" data-text-key="tableItems" style="width:100%;border-collapse:collapse;font-size:${tableFontSize};border:1.5px solid #2f5597;table-layout:fixed;">
        <thead>
          <tr style="background:${tableHeaderBg};color:${tableHeaderColor};text-align:center;">
            <th style="padding:${tablePad};border:1px solid #70a1d7;width:32px;"><span class="canva-selectable-text" data-text-key="th_no" style="${getTextStyleInline('th_no', '')}">${getTextValue('th_no', 'NO')}</span></th>
            <th style="padding:${tablePad};border:1px solid #70a1d7;text-align:center;"><span class="canva-selectable-text" data-text-key="th_desc" style="${getTextStyleInline('th_desc', '')}">${getTextValue('th_desc', 'ITEM DESCRIPTION')}</span></th>
            <th style="padding:${tablePad};border:1px solid #70a1d7;width:85px;"><span class="canva-selectable-text" data-text-key="th_price" style="${getTextStyleInline('th_price', '')}">${getTextValue('th_price', 'UNIT PRICE<br/>(LKR)')}</span></th>
            <th style="padding:${tablePad};border:1px solid #70a1d7;width:85px;"><span class="canva-selectable-text" data-text-key="th_disc" style="${getTextStyleInline('th_disc', '')}">${getTextValue('th_disc', 'DISCOUNT<br/>PRICE (LKR)')}</span></th>
            <th style="padding:${tablePad};border:1px solid #70a1d7;width:38px;"><span class="canva-selectable-text" data-text-key="th_qty" style="${getTextStyleInline('th_qty', '')}">${getTextValue('th_qty', 'QTY')}</span></th>
            <th style="padding:${tablePad};border:1px solid #70a1d7;width:95px;"><span class="canva-selectable-text" data-text-key="th_amt" style="${getTextStyleInline('th_amt', '')}">${getTextValue('th_amt', 'AMOUNT (LKR)')}</span></th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
          <tr>
            <td colspan="5" style="border: 1px solid #70a1d7; text-align: right; padding: 4px 8px; font-weight: 700; color: #334155; font-size: 0.95em;">Total Discount (LKR):</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 4px 8px; font-family: monospace; font-weight: 700; color: #dc2626;">${Number(order.totalDiscount || order.discount || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
          <tr>
            <td colspan="5" style="border: 1px solid #70a1d7; text-align: right; padding: 4px 8px; font-weight: 700; color: #334155; font-size: 0.95em;">Service & Transport Charges (LKR):</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 4px 8px; font-family: monospace; font-weight: 700;">${Number(order.serviceCharges || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
          <tr style="background: ${tableHeaderBg}; color: ${tableHeaderColor};">
            <td colspan="5" style="border: 1px solid #70a1d7; text-align: right; padding: 5px 8px; font-weight: 900; font-size: 1.05em; letter-spacing: 0.05em;">${isQuotation ? 'QUOTATION TOTAL (LKR):' : 'INVOICE TOTAL (LKR):'}</td>
            <td style="border: 1px solid #70a1d7; text-align: right; padding: 5px 8px; font-family: monospace; font-weight: 900; font-size: 1.05em;">${invoiceTotal.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
        </tbody>
      </table>
      ${isTableSel ? renderCanvaSelectionOverlay({ id: 'tableItems', allSelectedIds: [...selectedSet], accentColor: '#6366f1' }) : ''}
    </div>
  `);
  }

  // Totals Summary
  elems.push(wrapElem('totalsSummary', `
    <div class="canva-selectable-text" data-text-key="totalsSummary" style="${getTextStyleInline('totalsSummary','font-size:0.74em;line-height:1.7;user-select:none;')}">
      <table style="border-collapse: collapse; border: none; font-size: inherit; line-height: inherit; user-select: none;">
        <tbody>
          <tr>
            <td style="padding: 1px 0; padding-right: 14px; font-weight: 700; color: #1e293b; white-space: nowrap;">${isQuotation ? 'QUOTATION TOTAL (LKR):' : 'INVOICE TOTAL (LKR):'}</td>
            <td style="padding: 1px 0; font-family: monospace; font-weight: 700; white-space: nowrap; text-align: right;">${invoiceTotal.toLocaleString('en-US',{minimumFractionDigits:2})}</td>
          </tr>
          <tr>
            <td style="padding: 1px 0; padding-right: 14px; color: #475569; white-space: nowrap;">Advance Payment (LKR):</td>
            <td style="padding: 1px 0; font-family: monospace; white-space: nowrap; text-align: right;">${advance.toLocaleString('en-US',{minimumFractionDigits:2})}</td>
          </tr>
          <tr>
            <td style="padding: 1px 0; padding-right: 14px; font-weight: 800; color: #dc2626; white-space: nowrap;">Balance Payment (LKR):</td>
            <td style="padding: 1px 0; font-family: monospace; font-weight: 800; color: #dc2626; white-space: nowrap; text-align: right;">${balance.toLocaleString('en-US',{minimumFractionDigits:2})}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `));

  // Balance Display (large number)
  elems.push(wrapElem('balanceDisplay', `
    <div class="canva-selectable-text" data-text-key="balanceDisplay" style="${getTextStyleInline('balanceDisplay','font-size:2.2em;font-weight:900;font-family:monospace;color:#0f172a;letter-spacing:-0.02em;text-align:right;user-select:none;')}">
      ${balance.toLocaleString('en-US',{minimumFractionDigits:2})}
    </div>
  `));

  // Terms Title & Body
  if (ic.showTerms !== false) {
    elems.push(wrapElem('termsTitle', `
      <div class="canva-selectable-text" data-text-key="termsTitle" style="${getTextStyleInline('termsTitle','font-weight:800;color:#dc2626;text-decoration:underline;font-size:0.78em;user-select:none;')}">
        ${getTextValue('termsTitle', ic.termsTitle || 'TERMS AND CONDITION :')}
      </div>
    `));
    elems.push(wrapElem('termsBody', `
      <ul class="canva-selectable-text" data-text-key="termsBody" style="${getTextStyleInline('termsBody','font-size:0.62em;color:#334155;line-height:1.4;padding-left:1.1rem;margin:0;list-style-type:disc;user-select:none;')}">
        ${activeTerms.map(t => `<li>${t}</li>`).join('')}
      </ul>
    `));
  }

  // Bank Details
  if (ic.showBankDetails !== false) {
    elems.push(wrapElem('bankTitle', `
      <div class="canva-selectable-text" data-text-key="bankTitle" style="${getTextStyleInline('bankTitle','font-weight:900;color:#0b1428;font-size:0.78em;user-select:none;')}">
        ${getTextValue('bankTitle', ic.bankTitle || 'BANK DETAILS :')}
      </div>
    `));
    elems.push(wrapElem('bankHolder', `
      <div class="canva-selectable-text" data-text-key="bankHolder" style="${getTextStyleInline('bankHolder','font-weight:700;color:#dc2626;font-size:0.72em;user-select:none;')}">
        ${getTextValue('bankHolder', ic.bankHolder || s.bankAccountName || 'G V LIYANAGE')}
      </div>
    `));
    elems.push(wrapElem('bankNumber', `
      <div class="canva-selectable-text" data-text-key="bankNumber" style="${getTextStyleInline('bankNumber','font-family:monospace;font-weight:900;font-size:0.88em;color:#dc2626;user-select:none;')}">
        ${getTextValue('bankNumber', ic.bankNumber || s.bankAccountNumber || '80194613')}
      </div>
    `));
    elems.push(wrapElem('bankName', `
      <div class="canva-selectable-text" data-text-key="bankName" style="${getTextStyleInline('bankName','font-weight:700;color:#0b1428;font-size:0.72em;user-select:none;')}">
        ${getTextValue('bankName', ic.bankName || s.bankName || 'BANK OF CEYLON - MATARA')}
      </div>
    `));
  }

  // Stamp
  if (ic.showStamp !== false) {
    const sPos = getEP('stamp');
    const isStampSel = selectedSet.has('stamp');
    elems.push(`
      <div class="canva-invoice-elem canva-elem-hoverable" data-elem-id="stamp" style="${elemWrapperCss(sPos, isStampSel, true)}">
        <img src="${ic.stampUrl || s.stampUrl || '/assets/stamp.png'}" style="width:100%;opacity:${ic.stampOpacity ?? 0.85};display:block;pointer-events:none;user-select:none;" />
        ${isStampSel ? renderCanvaSelectionOverlay({ id: 'stamp', allSelectedIds: [...selectedSet], accentColor: '#6366f1' }) : ''}
      </div>
    `);
  }

  // Signature
  if (ic.showSignature !== false) {
    const sigPos = getEP('signature');
    const isSigSel = selectedSet.has('signature');
    elems.push(`
      <div class="canva-invoice-elem canva-elem-hoverable" data-elem-id="signature" style="${elemWrapperCss(sigPos, isSigSel, true)}">
        <img src="${ic.signatureUrl || s.signatureUrl || '/assets/excel_invoice_img_3.png'}" style="width:100%;display:block;pointer-events:none;user-select:none;" />
        ${isSigSel ? renderCanvaSelectionOverlay({ id: 'signature', allSelectedIds: [...selectedSet], accentColor: '#6366f1' }) : ''}
      </div>
    `);
  }

  // Signatory Title & Issued By
  elems.push(wrapElem('signatoryTitle', `
    <div class="canva-selectable-text" data-text-key="signatoryTitle" style="${getTextStyleInline('signatoryTitle','font-size:0.64em;color:#dc2626;font-weight:700;user-select:none;white-space:nowrap !important;display:inline-block;text-align:center;')}">
      ${getTextValue('signatoryTitle', s.signatoryTitle || '[Founder/ Solution Architect]')}
    </div>
  `));
  elems.push(wrapElem('issuedBy', `
    <div class="canva-selectable-text" data-text-key="issuedBy" style="${getTextStyleInline('issuedBy','font-size:0.62em;color:#334155;font-weight:600;user-select:none;white-space:nowrap !important;display:inline-block;text-align:center;')}">
      <b>${isQuotation ? 'Prepared & Issued By' : 'Issued By'}</b>
    </div>
  `));

  // Footer message
  elems.push(wrapElem('footerMsg', `
    <div class="canva-selectable-text" data-text-key="footerMsg" style="${getTextStyleInline('footerMsg','background:#e0f2fe;border:1px solid #bae6fd;text-align:center;padding:3px 6px;font-size:0.68em;font-weight:700;color:#0369a1;font-style:italic;border-radius:2px;user-select:none;')}">
      ${getTextValue('footerMsg', ic.bankFooterMsg || 'Thank you for your business !')}
    </div>
  `));

  // Footer Strip (brand logos)
  if (ic.showBrandLogos !== false) {
    const fPos = getEP('footerStrip');
    if (!fPos.hidden) {
      const isFooterSel = selectedSet.has('footerStrip');
      elems.push(`
        <div class="canva-invoice-elem canva-elem-hoverable" data-elem-id="footerStrip" style="${elemWrapperCss(fPos, isFooterSel, true)}">
          <img src="${ic.footerImageUrl || '/assets/invoice_footer.png'}" style="width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;user-select:none;" />
          ${isFooterSel ? renderCanvaSelectionOverlay({ id: 'footerStrip', allSelectedIds: [...selectedSet], accentColor: '#6366f1' }) : ''}
        </div>
      `);
    }
  }

  // Custom canvas elements from shape/image/text library
  (ic.canvasElements || []).forEach(elem => {
    const rot = elem.rotation || 0;
    const isCanvasSel = selectedSet.has(`custom_${elem.id}`);
    if (elem.type === 'shape') {
      elems.push(`
        <div class="canva-invoice-elem canva-elem-hoverable canva-canvas-elem" data-elem-id="custom_${elem.id}" style="
          position:absolute;left:${elem.x||40}px;top:${elem.y||40}px;width:${elem.width||120}px;height:${elem.height||60}px;
          transform:rotate(${rot}deg);background:${elem.fill||'rgba(37,99,235,0.1)'};
          border:${elem.strokeWidth||1}px ${elem.strokeStyle||'solid'} ${elem.stroke||'#2563eb'};
          border-radius:${elem.borderRadius||0}px;opacity:${elem.opacity??1};z-index:${elem.zIndex||5};cursor:grab;box-sizing:border-box;">
          ${isCanvasSel ? renderCanvaSelectionOverlay({ id: `custom_${elem.id}`, allSelectedIds:[...selectedSet], accentColor:'#6366f1' }) : ''}
        </div>
      `);
    } else if (elem.type === 'image') {
      elems.push(`
        <div class="canva-invoice-elem canva-elem-hoverable canva-canvas-elem" data-elem-id="custom_${elem.id}" style="
          position:absolute;left:${elem.x||40}px;top:${elem.y||40}px;width:${elem.width||100}px;
          transform:rotate(${rot}deg);opacity:${elem.opacity??1};z-index:${elem.zIndex||8};cursor:grab;">
          <img src="${elem.src}" style="width:100%;height:auto;display:block;pointer-events:none;user-select:none;" />
          ${isCanvasSel ? renderCanvaSelectionOverlay({ id: `custom_${elem.id}`, allSelectedIds:[...selectedSet], accentColor:'#6366f1' }) : ''}
        </div>
      `);
    } else if (elem.type === 'text') {
      const textKey = `custom_${elem.id}`;
      const textStyleInline = getTextStyleInline(textKey, `font-family:${elem.fontFamily||'Arial,sans-serif'};font-size:${elem.fontSize||'22px'};color:${elem.color||'#0b1428'};font-weight:${elem.bold?'900':'normal'};font-style:${elem.italic?'italic':'normal'};text-decoration:${elem.underline?'underline':'none'};text-align:${elem.align||'left'};`);
      elems.push(`
        <div class="canva-invoice-elem canva-elem-hoverable canva-canvas-elem" data-elem-id="custom_${elem.id}" style="
          position:absolute;left:${elem.x||40}px;top:${elem.y||40}px;width:${elem.width||240}px;
          transform:rotate(${rot}deg);opacity:${elem.opacity??1};z-index:${elem.zIndex||15};cursor:grab;">
          <div class="canva-selectable-text" data-text-key="${textKey}" style="${textStyleInline};word-break:break-word;user-select:none;">
            ${ic.customTextValues?.[textKey] || elem.text || 'Text'}
          </div>
          ${isCanvasSel ? renderCanvaSelectionOverlay({ id: `custom_${elem.id}`, allSelectedIds:[...selectedSet], accentColor:'#6366f1' }) : ''}
        </div>
      `);
    }
  });
  // Group selection overlay
  let groupOverlay = '';
  if (selectedSet.size > 1) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    selectedSet.forEach(id => {
      let pos = null;
      if (id.startsWith('custom_')) {
        const rawId = id.replace(/^custom_/, '');
        const elem = (ic.canvasElements || []).find(it => it.id === rawId || it.id === id);
        if (elem) pos = { x: elem.x || 0, y: elem.y || 0, width: elem.width || 120, height: elem.height || 60 };
      } else {
        pos = getEP(id);
      }
      if (pos && pos.x !== undefined && pos.y !== undefined) {
        minX = Math.min(minX, pos.x);
        minY = Math.min(minY, pos.y);
        maxX = Math.max(maxX, pos.x + (pos.width || 0));
        maxY = Math.max(maxY, pos.y + (pos.height || 0));
      }
    });
    if (minX !== Infinity) {
      groupOverlay = `
        <div id="canva-group-selection-box" style="position: absolute; left: ${minX - 4}px; top: ${minY - 4}px; width: ${maxX - minX + 8}px; height: ${maxY - minY + 8}px; border: 2px dashed #6366f1; pointer-events: all; cursor: grab; z-index: 9999; box-sizing: border-box;">
          <div id="canva-group-drag-handle" style="position: absolute; top: -24px; left: -2px; background: #6366f1; color: #ffffff; border-radius: 4px; padding: 2px 8px; font-size: 10px; font-weight: 800; cursor: grab; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.3); display: flex; align-items: center; gap: 4px; pointer-events: all;">
            <span>MOVE GROUP (${selectedSet.size})</span>
          </div>
        </div>
      `;
    }
  }

  // Hover CSS for unselected elements
  const hoverCss = `
    <style>
      .canva-elem-hoverable { transition: outline 0.05s ease, box-shadow 0.05s ease; position: absolute; user-select: none; overflow: visible !important; }
      .canva-elem-hoverable:hover { outline: 2px dashed #7c3aed !important; outline-offset: 2px !important; cursor: grab !important; z-index: 999 !important; }
      .canva-elem-hoverable:hover .canva-hover-badge { opacity: 1 !important; }
      .canva-elem-selected { outline: none !important; box-shadow: none !important; z-index: 1000 !important; overflow: visible !important; }
      .canva-elem-selected .canva-hover-badge { display: none !important; opacity: 0 !important; }
      .canva-invoice-elem { pointer-events: all !important; overflow: visible !important; }
      .canva-mini-toolbar button:hover { background: #27272a !important; color: #ffffff !important; }
    </style>
  `;

  return `
    ${hoverCss}
    <div id="print-sheet-actual" style="
      width:${canvasWidth + (ic.paperPadding || 22) * 2}px;
      min-height:${canvasHeight}px;
      background:#ffffff;color:#000000;
      padding:${ic.paperPadding || 22}px;
      font-family:${ic.fontFamily || 'Arial, sans-serif'};
      font-size:${ic.baseFontSize || '11px'};
      line-height:1.3;
      border:1px solid #1e293b;
      position:relative;
      overflow:visible;
      box-sizing:border-box;
      box-shadow:0 4px 20px rgba(0,0,0,0.15);
    ">
      ${groupOverlay}
      ${elems.join('')}
    </div>
  `;
}

function attachOverlayListenersForElem(container, el, elemId, cfg, onChangeCallback) {
  // 1. Mini Toolbar Action Buttons
  el.querySelectorAll('.canva-act-btn').forEach(btn => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      if (btn.classList.contains('canva-rotate-act-btn')) {
        const curRot = (cfg.elementRegistry?.[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}).rotation || 0;
        const newRot = (curRot + 90) % 360;
        if (!cfg.elementRegistry) cfg.elementRegistry = {};
        cfg.elementRegistry[elemId] = { ...(cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}), rotation: newRot };
        el.style.transform = `rotate(${newRot}deg)`;
        if (typeof onChangeCallback === 'function') onChangeCallback('elemRotated', elemId, { rotation: newRot });
      } else if (btn.classList.contains('canva-lock-btn')) {
        if (!cfg.elementRegistry) cfg.elementRegistry = {};
        const isLocked = !cfg.elementRegistry[elemId]?.locked;
        cfg.elementRegistry[elemId] = { ...(cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}), locked: isLocked };
        if (typeof onChangeCallback === 'function') onChangeCallback('lockElem', elemId);
      } else if (btn.classList.contains('canva-duplicate-btn')) {
        if (typeof onChangeCallback === 'function') onChangeCallback('duplicateElem', elemId);
      } else if (btn.classList.contains('canva-delete-btn')) {
        if (typeof onChangeCallback === 'function') onChangeCallback('deleteElem', elemId);
      } else if (btn.classList.contains('canva-layer-up-btn')) {
        adjustElementLayer(elemId, 'bring_forward', cfg);
        if (typeof onChangeCallback === 'function') onChangeCallback('updateLayer', elemId, 'bring_forward');
      } else if (btn.classList.contains('canva-layer-down-btn')) {
        adjustElementLayer(elemId, 'send_backward', cfg);
        if (typeof onChangeCallback === 'function') onChangeCallback('updateLayer', elemId, 'send_backward');
      } else if (btn.classList.contains('canva-layer-front-btn')) {
        adjustElementLayer(elemId, 'bring_to_front', cfg);
        if (typeof onChangeCallback === 'function') onChangeCallback('updateLayer', elemId, 'bring_to_front');
      } else if (btn.classList.contains('canva-layer-back-btn')) {
        adjustElementLayer(elemId, 'send_to_back', cfg);
        if (typeof onChangeCallback === 'function') onChangeCallback('updateLayer', elemId, 'send_to_back');
      } else if (btn.classList.contains('canva-edit-text-btn')) {
        const textNode = el.querySelector('.canva-selectable-text') || el;
        if (textNode) {
          textNode.contentEditable = 'true';
          textNode.style.outline = '2px dashed #2563eb';
          textNode.style.caretColor = '#2563eb';
          textNode.focus();
          try {
            const range = document.createRange();
            range.selectNodeContents(textNode);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          } catch (_) {}
        }
      } else if (btn.classList.contains('canva-comment-btn')) {
        const currentNote = cfg.elementNotes?.[elemId] || '';
        const note = prompt('Add Comment / Note for this element:', currentNote);
        if (note !== null) {
          if (!cfg.elementNotes) cfg.elementNotes = {};
          cfg.elementNotes[elemId] = note;
          if (typeof onChangeCallback === 'function') onChangeCallback('updateNote', elemId, note);
        }
      } else if (btn.classList.contains('canva-font-inc-btn') || btn.classList.contains('canva-font-dec-btn')) {
        const isInc = btn.classList.contains('canva-font-inc-btn');
        const targetKey = elemId.replace(/^custom_/, '');
        if (!cfg.textStyles) cfg.textStyles = {};

        const curStyle = cfg.textStyles[targetKey]?.fontSize || cfg.textStyles[elemId]?.fontSize || '14px';
        const curSize = parseInt(curStyle, 10) || 14;
        const newSize = Math.max(8, Math.min(120, curSize + (isInc ? 2 : -2)));
        const newSizeStr = `${newSize}px`;

        const groupKeys = (function(k) {
          if (['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'].includes(k)) {
            return ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'];
          }
          if (['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyName', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'].includes(k)) {
            return ['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyName', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'];
          }
          if (['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'].includes(k)) {
            return ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'];
          }
          if (['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'].includes(k)) {
            return ['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'];
          }
          return [k];
        })(targetKey || elemId);

        groupKeys.forEach(k => {
          if (!cfg.textStyles[k]) cfg.textStyles[k] = {};
          cfg.textStyles[k].fontSize = newSizeStr;
        });

        if (targetKey === 'totalsSummary' || targetKey === 'totals') {
          cfg.textStyles['totalsSummary'] = { ...(cfg.textStyles['totalsSummary'] || {}), fontSize: newSizeStr };
        }
        if (targetKey === 'balanceDisplay') {
          cfg.textStyles['balanceDisplay'] = { ...(cfg.textStyles['balanceDisplay'] || {}), fontSize: newSizeStr };
        }

        const domTargets = el.querySelectorAll('.canva-selectable-text');
        if (domTargets.length > 0) {
          domTargets.forEach(tNode => tNode.style.setProperty('font-size', newSizeStr, 'important'));
        } else {
          el.style.setProperty('font-size', newSizeStr, 'important');
        }

        if (typeof onChangeCallback === 'function') onChangeCallback('elemResized', elemId, { fontSize: newSizeStr });
      } else if (btn.classList.contains('canva-case-btn')) {
        const targetKey = elemId.replace(/^custom_/, '');
        if (!cfg.textStyles) cfg.textStyles = {};
        if (!cfg.textStyles[targetKey]) cfg.textStyles[targetKey] = {};
        if (!cfg.textStyles[elemId]) cfg.textStyles[elemId] = {};

        const curTransform = cfg.textStyles[targetKey]?.textTransform || cfg.textStyles[elemId]?.textTransform || 'none';
        let nextTransform = 'uppercase';
        if (curTransform === 'none') nextTransform = 'uppercase';
        else if (curTransform === 'uppercase') nextTransform = 'capitalize';
        else if (curTransform === 'capitalize') nextTransform = 'lowercase';
        else nextTransform = 'none';

        const groupKeys = (function(k) {
          if (['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'].includes(k)) {
            return ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'];
          }
          if (['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'].includes(k)) {
            return ['companyInfo', 'companyHeader', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'];
          }
          if (['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'].includes(k)) {
            return ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'];
          }
          if (['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'].includes(k)) {
            return ['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'];
          }
          return [k];
        })(targetKey || elemId);

        groupKeys.forEach(k => {
          if (!cfg.textStyles[k]) cfg.textStyles[k] = {};
          cfg.textStyles[k].textTransform = nextTransform;
        });

        const rawId = elemId.replace(/^custom_/, '');
        const activeElem = (cfg.canvasElements || []).find(e => e.id === rawId || e.id === elemId || `custom_${e.id}` === elemId);
        if (activeElem && activeElem.type === 'text') {
          activeElem.textTransform = nextTransform;
        }

        const domTargets = el.querySelectorAll('.canva-selectable-text');
        if (domTargets.length > 0) {
          domTargets.forEach(tNode => tNode.style.setProperty('text-transform', nextTransform, 'important'));
        } else {
          el.style.setProperty('text-transform', nextTransform, 'important');
        }

        if (typeof onChangeCallback === 'function') onChangeCallback('elemResized', elemId, { textTransform: nextTransform });
      } else if (btn.classList.contains('canva-font-family-btn')) {
        const targetKey = elemId.replace(/^custom_/, '');
        if (!cfg.textStyles) cfg.textStyles = {};
        if (!cfg.textStyles[targetKey]) cfg.textStyles[targetKey] = {};
        if (!cfg.textStyles[elemId]) cfg.textStyles[elemId] = {};

        const fonts = [
          'Arial, sans-serif',
          "'Inter', sans-serif",
          "'Roboto', sans-serif",
          "'Poppins', sans-serif",
          "'Montserrat', sans-serif",
          "'Playfair Display', serif",
          "'Times New Roman', serif",
          "'Impact', sans-serif",
          "'Courier New', monospace"
        ];

        const curFont = cfg.textStyles[targetKey]?.fontFamily || cfg.textStyles[elemId]?.fontFamily || 'Arial, sans-serif';
        const nextIdx = (fonts.indexOf(curFont) + 1) % fonts.length;
        const newFont = fonts[nextIdx];

        const groupKeys = (function(k) {
          if (['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'].includes(k)) {
            return ['docMeta', 'invoice-draggable-doc-meta', 'docNumberLabel', 'docNumberVal', 'docDateLabel', 'docDateVal'];
          }
          if (['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyName', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'].includes(k)) {
            return ['companyInfo', 'companyHeader', 'invoice-draggable-company-header', 'companyName', 'companyAddress', 'addressLine1', 'addressLine2', 'phone', 'branches', 'email'];
          }
          if (['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'].includes(k)) {
            return ['bank', 'bankDetails', 'invoice-draggable-bank', 'bankTitle', 'bankHolder', 'bankNumber', 'bankName'];
          }
          if (['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'].includes(k)) {
            return ['terms', 'termsTitle', 'termsBody', 'invoice-draggable-terms'];
          }
          return [k];
        })(targetKey || elemId);

        groupKeys.forEach(k => {
          if (!cfg.textStyles[k]) cfg.textStyles[k] = {};
          cfg.textStyles[k].fontFamily = newFont;
        });

        const rawId = elemId.replace(/^custom_/, '');
        const activeElem = (cfg.canvasElements || []).find(e => e.id === rawId || e.id === elemId || `custom_${e.id}` === elemId);
        if (activeElem && activeElem.type === 'text') {
          activeElem.fontFamily = newFont;
        }

        const domTargets = el.querySelectorAll('.canva-selectable-text');
        if (domTargets.length > 0) {
          domTargets.forEach(tNode => tNode.style.setProperty('font-family', newFont, 'important'));
        } else {
          el.style.setProperty('font-family', newFont, 'important');
        }

        if (typeof onChangeCallback === 'function') onChangeCallback('elemResized', elemId, { fontFamily: newFont });
      } else if (btn.classList.contains('canva-color-btn')) {
        const targetKey = elemId.replace(/^custom_/, '');
        if (!cfg.textStyles) cfg.textStyles = {};
        if (!cfg.textStyles[targetKey]) cfg.textStyles[targetKey] = {};
        if (!cfg.textStyles[elemId]) cfg.textStyles[elemId] = {};

        const curColor = cfg.textStyles[targetKey]?.color || cfg.textStyles[elemId]?.color || '#0b1428';
        const colorPalette = ['#000000', '#dc2626', '#1d68f0', '#15803d', '#7c3aed', '#d97706', '#be185d', '#0369a1'];
        const nextIdx = (colorPalette.indexOf(curColor) + 1) % colorPalette.length;
        const newColor = colorPalette[nextIdx];

        cfg.textStyles[targetKey].color = newColor;
        cfg.textStyles[elemId].color = newColor;

        const rawId = elemId.replace(/^custom_/, '');
        const activeElem = (cfg.canvasElements || []).find(e => e.id === rawId || e.id === elemId || `custom_${e.id}` === elemId);
        if (activeElem && activeElem.type === 'text') {
          activeElem.color = newColor;
        }

        const domTargets = el.querySelectorAll('.canva-selectable-text');
        if (domTargets.length > 0) {
          domTargets.forEach(tNode => tNode.style.setProperty('color', newColor, 'important'));
        } else {
          el.style.setProperty('color', newColor, 'important');
        }

        if (typeof onChangeCallback === 'function') onChangeCallback('elemResized', elemId, { color: newColor });
      } else if (btn.classList.contains('canva-more-btn')) {
        const pos = cfg.elementRegistry?.[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {};
        alert(`Element Info & Layer Options:\n• Element ID: ${elemId}\n• Layer Z-Index: ${pos.zIndex || 10}\n• Position: X: ${pos.x ?? 0}px, Y: ${pos.y ?? 0}px\n• Dimensions: ${pos.width || 'Auto'}px x ${pos.height || 'Auto'}px\n• Rotation: ${pos.rotation || 0}°\n• Keyboard Shortcuts:\n  - Ctrl + ]: Bring Forward\n  - Ctrl + [: Send Backward\n  - Ctrl + Shift + ]: Bring to Front\n  - Ctrl + Shift + [: Send to Back`);
      }
    };
  });

  // 2. 8-Point Canva Resize Handles
  el.querySelectorAll('.canva-handle-8').forEach(handle => {
    const handleType = handle.getAttribute('data-handle');
    let resizing = false;
    let startMX = 0, startMY = 0;
    let initW = 0, initH = 0, initX = 0, initY = 0;
    let latW = 0, latH = 0, latX = 0, latY = 0;
    let rafPending = null;

    handle.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      try { handle.setPointerCapture(ev.pointerId); } catch(_) {}
      const ovResizePointerId = ev.pointerId;
      resizing = true;
      startMX = ev.clientX;
      startMY = ev.clientY;

      const isCustom = elemId.startsWith('custom_');
      const rawId = isCustom ? elemId.replace(/^custom_/, '') : elemId;
      const customElem = isCustom ? (cfg.canvasElements || []).find(it => it.id === rawId || it.id === elemId) : null;
      const isRelative = !isCustom && (window.getComputedStyle(el).position !== 'absolute' || el.id.startsWith('invoice-draggable-'));
      const pos = customElem || cfg.elementRegistry?.[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {};

      let propX = elemId + 'OffsetX';
      let propY = elemId + 'OffsetY';
      let propW = elemId + 'Width';
      let propH = elemId + 'Height';
      if (['companyHeader', 'companyInfo', 'invoice-draggable-company-header'].includes(elemId)) {
        propX = 'companyInfoOffsetX';
        propY = 'companyInfoOffsetY';
        propW = 'companyHeaderWidth';
        propH = 'companyHeaderHeight';
      } else if (['itemsTable', 'table', 'invoice-draggable-items-table'].includes(elemId)) {
        propX = 'tableOffsetX';
        propY = 'tableOffsetY';
      } else if (['docMeta', 'invoice-draggable-doc-meta'].includes(elemId)) {
        propX = 'docMetaOffsetX';
        propY = 'docMetaOffsetY';
      } else if (['title', 'invoice-draggable-title'].includes(elemId)) {
        propX = 'titleOffsetX';
        propY = 'titleOffsetY';
      } else if (['extra', 'extraImage', 'invoice-draggable-extra-image'].includes(elemId)) {
        propX = 'extraImageOffsetX';
        propY = 'extraImageOffsetY';
        propW = 'extraImageWidth';
      } else if (['footer', 'footerStrip', 'invoice-draggable-footer'].includes(elemId)) {
        propX = 'footerOffsetX';
        propY = 'footerOffsetY';
        propH = 'footerHeight';
      }

      initW = (isRelative && (cfg[propW] || cfg[elemId + 'Width'])) ? (cfg[propW] || cfg[elemId + 'Width']) : (pos.width || el.offsetWidth || 100);
      initH = (isRelative && (cfg[propH] || cfg[elemId + 'Height'])) ? (cfg[propH] || cfg[elemId + 'Height']) : (pos.height || el.offsetHeight || 50);
      let rawX, rawY;
      if (isRelative) {
        rawX = cfg[propX] ?? cfg[elemId + 'OffsetX'] ?? 0;
        rawY = cfg[propY] ?? cfg[elemId + 'OffsetY'] ?? 0;
      } else {
        rawX = pos.x ?? (el.style.left ? parseFloat(el.style.left) : 0);
        rawY = pos.y ?? (el.style.top ? parseFloat(el.style.top) : 0);
      }
      initX = Number.isNaN(rawX) ? 0 : rawX;
      initY = Number.isNaN(rawY) ? 0 : rawY;
      latW = initW; latH = initH; latX = initX; latY = initY;

      const isMultiLineBlock = ['companyHeader', 'companyInfo', 'invoice-draggable-company-header', 'customerBox', 'invoice-draggable-customer-box', 'bank', 'terms'].some(s => elemId.includes(s));
      const isText = (el.querySelector('.canva-selectable-text') || el.classList.contains('canva-text-elem') || elemId.includes('Text') || customElem?.type === 'text' || elemId === 'signatoryTitle' || elemId === 'issuedBy') && !isMultiLineBlock;
      const isCorner = handleType && handleType.length === 2;
      const textNode = el.querySelector('.canva-selectable-text') || el;
      const initialFontSize = isText ? parseFloat(window.getComputedStyle(textNode).fontSize) || 14 : 14;

      const onResizeMove = (mv) => {
        if (!resizing || mv.pointerId !== ovResizePointerId) return;
        const dx = mv.clientX - startMX;
        const dy = mv.clientY - startMY;

        if (handleType.includes('e')) latW = Math.max(20, initW + dx);
        if (handleType.includes('s')) latH = Math.max(10, initH + dy);
        if (handleType.includes('w')) { const newW = Math.max(20, initW - dx); latX = initX + (initW - newW); latW = newW; }
        if (handleType.includes('n')) { const newH = Math.max(10, initH - dy); latY = initY + (initH - newH); latH = newH; }

        if (rafPending) return;
        rafPending = requestAnimationFrame(() => {
          rafPending = null;
          el.style.width = `${latW}px`;
          el.style.height = `${latH}px`;
          el.style.minHeight = `${latH}px`;
          if (isRelative) {
            el.style.transform = `translate(${latX}px, ${latY}px)`;
          } else {
            el.style.left = `${latX}px`;
            el.style.top = `${latY}px`;
          }
          const imgNode = el.querySelector('img');
          if (imgNode) {
            imgNode.style.width = '100%';
            imgNode.style.height = `${latH}px`;
            imgNode.style.maxHeight = `${latH}px`;
          }
          if (isText) {
            el.style.setProperty('white-space', 'nowrap', 'important');
            const textNodes = el.querySelectorAll('.canva-selectable-text');
            if (textNodes.length > 0) {
              textNodes.forEach(tNode => tNode.style.setProperty('white-space', 'nowrap', 'important'));
            }
          }
          if (isText && isCorner) {
            const scaleY = latH / initH;
            const newFontSizePx = `${Math.max(8, Math.min(120, Math.round(initialFontSize * scaleY)))}px`;
            el.style.fontSize = newFontSizePx;
            const textNodes = el.querySelectorAll('.canva-selectable-text');
            if (textNodes.length > 0) {
              textNodes.forEach(tNode => tNode.style.setProperty('font-size', newFontSizePx, 'important'));
            }
          }
        });
      };

      const onResizeUp = (upEv) => {
        if (upEv.pointerId !== ovResizePointerId) return;
        resizing = false;
        if (rafPending) { cancelAnimationFrame(rafPending); rafPending = null; }

        if (isCustom && customElem) {
          customElem.x = Math.round(latX);
          customElem.y = Math.round(latY);
          customElem.width = Math.round(latW);
          customElem.height = Math.round(latH);
        } else {
          if (isRelative) {
            cfg[propW] = Math.round(latW);
            cfg[propH] = Math.round(latH);
            cfg[propX] = Math.round(latX);
            cfg[propY] = Math.round(latY);
            cfg[elemId + 'Width'] = Math.round(latW);
            cfg[elemId + 'Height'] = Math.round(latH);
            cfg[elemId + 'OffsetX'] = Math.round(latX);
            cfg[elemId + 'OffsetY'] = Math.round(latY);
            if (['companyHeader', 'companyInfo', 'invoice-draggable-company-header'].includes(elemId)) {
              cfg.companyInfoOffsetX = Math.round(latX);
              cfg.companyHeaderOffsetX = Math.round(latX);
              cfg.companyInfoOffsetY = Math.round(latY);
              cfg.companyHeaderOffsetY = Math.round(latY);
              cfg.companyHeaderWidth = Math.round(latW);
              cfg.companyInfoWidth = Math.round(latW);
              cfg.companyHeaderHeight = Math.round(latH);
              cfg.companyInfoHeight = Math.round(latH);
            }
          }
          if (!cfg.elementRegistry) cfg.elementRegistry = {};
          cfg.elementRegistry[elemId] = {
            ...(cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}),
            x: Math.round(latX), y: Math.round(latY),
            width: Math.round(latW), height: Math.round(latH),
          };
          if (['companyHeader', 'companyInfo', 'invoice-draggable-company-header'].includes(elemId)) {
            cfg.elementRegistry['companyHeader'] = { ...(cfg.elementRegistry['companyHeader'] || {}), x: Math.round(latX), y: Math.round(latY), width: Math.round(latW), height: Math.round(latH) };
            cfg.elementRegistry['companyInfo'] = { ...(cfg.elementRegistry['companyInfo'] || {}), x: Math.round(latX), y: Math.round(latY), width: Math.round(latW), height: Math.round(latH) };
          }
          if (elemId === 'footerStrip' || elemId === 'footer' || elemId === 'invoice-draggable-footer') {
            cfg.footerHeight = Math.round(latH);
          }
          if (elemId === 'logo') cfg.logoWidth = Math.round(latW);
          if (elemId === 'stamp') cfg.stampWidth = Math.round(latW);
          if (elemId === 'signature') cfg.signatureWidth = Math.round(latW);
          if (elemId === 'signatoryTitle') cfg.signatoryTitleWidth = Math.round(latW);
          if (elemId === 'issuedBy') cfg.issuedByWidth = Math.round(latW);
        }

        window.removeEventListener('pointermove', onResizeMove);
        window.removeEventListener('pointerup', onResizeUp);

        if (typeof onChangeCallback === 'function') {
          const updates = { width: Math.round(latW), height: Math.round(latH), x: Math.round(latX), y: Math.round(latY) };
          if (isRelative) {
            onChangeCallback(propX, Math.round(latX), propY, Math.round(latY));
            onChangeCallback(elemId + 'OffsetX', Math.round(latX), elemId + 'OffsetY', Math.round(latY));
            onChangeCallback(propW, Math.round(latW));
            onChangeCallback(elemId + 'Width', Math.round(latW));
            if (['companyHeader', 'companyInfo', 'invoice-draggable-company-header'].includes(elemId)) {
              onChangeCallback('companyHeaderWidth', Math.round(latW));
              onChangeCallback('companyInfoWidth', Math.round(latW));
              onChangeCallback('companyHeaderOffsetX', Math.round(latX), 'companyHeaderOffsetY', Math.round(latY));
              onChangeCallback('companyInfoOffsetX', Math.round(latX), 'companyInfoOffsetY', Math.round(latY));
            }
          }
          if (isText && isCorner) {
            const scaleY = latH / initH;
            updates.fontSize = `${Math.max(8, Math.min(120, Math.round(initialFontSize * scaleY)))}px`;
          }
          onChangeCallback('elemResized', elemId, updates);
        }
      };

      window.addEventListener('pointermove', onResizeMove);
      window.addEventListener('pointerup', onResizeUp);
    });
  });

  // 3. Rotation Knob
  el.querySelectorAll('.canva-rotate-knob-8').forEach(knob => {
    knob.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      try { knob.setPointerCapture(ev.pointerId); } catch(_) {}
      const ovRotPointerId = ev.pointerId;

      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      let latRot = 0;
      let rafRotPending = null;

      const onRotateMove = (mv) => {
        if (mv.pointerId !== ovRotPointerId) return;
        const angle = Math.atan2(mv.clientY - centerY, mv.clientX - centerX) * (180 / Math.PI) + 90;
        latRot = Math.round(angle);

        if (rafRotPending) return;
        rafRotPending = requestAnimationFrame(() => {
          rafRotPending = null;
          el.style.transform = `rotate(${latRot}deg)`;
        });
      };

      const onRotateUp = (upEv) => {
        if (upEv.pointerId !== ovRotPointerId) return;
        if (rafRotPending) { cancelAnimationFrame(rafRotPending); rafRotPending = null; }
        el.style.transform = `rotate(${latRot}deg)`;

        const isCustom = elemId.startsWith('custom_');
        const rawId = isCustom ? elemId.replace(/^custom_/, '') : elemId;
        const customElem = isCustom ? (cfg.canvasElements || []).find(it => it.id === rawId || it.id === elemId) : null;

        if (isCustom && customElem) {
          customElem.rotation = latRot;
        } else {
          if (!cfg.elementRegistry) cfg.elementRegistry = {};
          cfg.elementRegistry[elemId] = {
            ...(cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}),
            rotation: latRot,
          };
        }

        window.removeEventListener('pointermove', onRotateMove);
        window.removeEventListener('pointerup', onRotateUp);

        if (typeof onChangeCallback === 'function') {
          onChangeCallback('elemRotated', elemId, { rotation: latRot });
        }
      };

      window.addEventListener('pointermove', onRotateMove);
      window.addEventListener('pointerup', onRotateUp);
    });
  });
}

// Attach canvas element drag + resize + rotate listeners (Canva-style, rAF-driven, Pointer Events for cross-device)
export function attachCanvasElemListeners(container, cfg, onChangeCallback) {
  const reg = cfg.elementRegistry || {};

  // All draggable elements (invoice built-ins + custom canvas elements)
  const allElems = container.querySelectorAll('.canva-invoice-elem');

  allElems.forEach(el => {
    const elemId = el.getAttribute('data-elem-id');
    if (!elemId) return;

    // ── DRAG (Pointer Events — works for mouse, touch, and stylus) ─────────────
    let isDragging = false;
    let startMouseX = 0, startMouseY = 0;
    let pendingRaf = null;
    let activeDragPointerId = null;

    el.addEventListener('pointerdown', (e) => {
      // Don't intercept resize handle, rotate knob, or mini toolbar clicks
      if (e.target.classList.contains('canva-handle-8') ||
          e.target.classList.contains('canva-rotate-knob-8') ||
          e.target.closest('.canva-mini-toolbar') ||
          e.target.closest('.canva-act-btn')) {
        return;
      }
      e.stopPropagation();

      // Capture pointer on the element wrapper so pointermove/pointerup fire even outside element bounds
      try {
        if (typeof el.setPointerCapture === 'function') {
          el.setPointerCapture(e.pointerId);
        }
      } catch(_) {}
      activeDragPointerId = e.pointerId;

      // Handle Ctrl+click multi-select (no DOM destruction)
      if (typeof onChangeCallback === 'function') {
        onChangeCallback('selectElemNoRender', elemId, { ctrlKey: e.ctrlKey || e.metaKey });
      }

      // Visually select in DOM instantly without destroying active drag node
      if (!el.querySelector('.canva-selection-overlay')) {
        container.querySelectorAll('.canva-selection-overlay-container').forEach(ov => ov.remove());
        container.querySelectorAll('.canva-selection-overlay').forEach(ov => ov.remove());
        container.querySelectorAll('.canva-elem-selected').forEach(s => s.classList.remove('canva-elem-selected'));

        el.classList.add('canva-elem-selected');
        const overlayHtml = `<div class="canva-selection-overlay-container">${renderCanvaSelectionOverlay({ id: elemId, accentColor: '#2563eb' })}</div>`;
        el.insertAdjacentHTML('beforeend', overlayHtml);
        attachOverlayListenersForElem(container, el, elemId, cfg, onChangeCallback);
      }

      // Determine elements to drag (dragGroup)
      const isAlreadyInSelection = cfg.selectedIds && (cfg.selectedIds.has(elemId) || cfg.selectedIds.has(elemId.replace(/^custom_/, '')));
      let dragGroup = [];
      if (!isAlreadyInSelection && !e.ctrlKey && !e.metaKey) {
        dragGroup = [el];
      } else {
        dragGroup = Array.from(container.querySelectorAll('.canva-invoice-elem')).filter(domEl => {
          const dId = domEl.getAttribute('data-elem-id');
          if (domEl === el) return true;
          if (cfg.selectedIds && (cfg.selectedIds.has(dId) || cfg.selectedIds.has(dId.replace(/^custom_/, '')))) return true;
          const curGroupId = cfg.elementRegistry?.[elemId]?.groupId;
          if (curGroupId && cfg.elementRegistry?.[dId]?.groupId === curGroupId) return true;
          return false;
        });
      }

      // Store initial positions
      dragGroup.forEach(dEl => {
        const dId = dEl.getAttribute('data-elem-id');
        let posX = 0, posY = 0;
        if (dId.startsWith('custom_')) {
          const rawId = dId.replace(/^custom_/, '');
          const elem = (cfg.canvasElements || []).find(it => it.id === rawId || it.id === dId);
          posX = elem?.x ?? parseFloat(dEl.style.left) ?? 40;
          posY = elem?.y ?? parseFloat(dEl.style.top) ?? 40;
        } else {
          const pos = cfg.elementRegistry?.[dId] || DEFAULT_ELEMENT_REGISTRY[dId] || {};
          posX = pos.x ?? parseFloat(dEl.style.left) ?? 0;
          posY = pos.y ?? parseFloat(dEl.style.top) ?? 0;
        }
        dEl._initX = posX;
        dEl._initY = posY;
        dEl.style.willChange = 'left, top';
      });

      startMouseX = e.clientX;
      startMouseY = e.clientY;
      isDragging = true;

      const onMove = (mv) => {
        if (!isDragging || mv.pointerId !== activeDragPointerId) return;
        const zoom = cfg.zoomLevel || 1.0;
        const dx = (mv.clientX - startMouseX) / zoom;
        const dy = (mv.clientY - startMouseY) / zoom;
        
        if (pendingRaf) return;
        pendingRaf = requestAnimationFrame(() => {
          pendingRaf = null;
          dragGroup.forEach(dEl => {
            const dId = dEl.getAttribute('data-elem-id');
            let currentRotation = 0;
            if (dId.startsWith('custom_')) {
              const rawId = dId.replace(/^custom_/, '');
              const elem = (cfg.canvasElements || []).find(it => it.id === rawId || it.id === dId);
              currentRotation = elem?.rotation || 0;
            } else {
              currentRotation = (cfg.elementRegistry?.[dId] || DEFAULT_ELEMENT_REGISTRY[dId] || {}).rotation || 0;
            }
            dEl.style.left = `${dEl._initX + dx}px`;
            dEl.style.top = `${dEl._initY + dy}px`;
            dEl.style.transform = `rotate(${currentRotation}deg)`;
          });
        });
      };

      const onUp = (upEvent) => {
        if (upEvent.pointerId !== activeDragPointerId) return;
        isDragging = false;
        activeDragPointerId = null;
        if (pendingRaf) { cancelAnimationFrame(pendingRaf); pendingRaf = null; }
        
        const zoom = cfg.zoomLevel || 1.0;
        const dx = (upEvent.clientX - startMouseX) / zoom;
        const dy = (upEvent.clientY - startMouseY) / zoom;

        if (!cfg.elementRegistry) cfg.elementRegistry = {};
        
        dragGroup.forEach(dEl => {
          dEl.style.willChange = 'auto';
          const dId = dEl.getAttribute('data-elem-id');
          const newX = Math.round(dEl._initX + dx);
          const newY = Math.round(dEl._initY + dy);
          if (dId.startsWith('custom_')) {
            const rawId = dId.replace(/^custom_/, '');
            const elem = (cfg.canvasElements || []).find(it => it.id === rawId || it.id === dId);
            if (elem) {
              elem.x = newX;
              elem.y = newY;
            }
          } else {
            cfg.elementRegistry[dId] = {
              ...(cfg.elementRegistry[dId] || DEFAULT_ELEMENT_REGISTRY[dId] || {}),
              x: newX,
              y: newY,
            };
            if (['companyHeader', 'companyInfo', 'invoice-draggable-company-header'].includes(dId)) {
              cfg.companyInfoOffsetX = newX;
              cfg.companyHeaderOffsetX = newX;
              cfg.companyInfoOffsetY = newY;
              cfg.companyHeaderOffsetY = newY;
            } else if (['itemsTable', 'table', 'invoice-draggable-items-table'].includes(dId)) {
              cfg.tableOffsetX = newX;
              cfg.tableOffsetY = newY;
            } else if (['docMeta', 'invoice-draggable-doc-meta'].includes(dId)) {
              cfg.docMetaOffsetX = newX;
              cfg.docMetaOffsetY = newY;
            } else if (['title', 'invoice-draggable-title'].includes(dId)) {
              cfg.titleOffsetX = newX;
              cfg.titleOffsetY = newY;
            } else if (['customerBox', 'invoice-draggable-customer-box'].includes(dId)) {
              cfg.customerBoxOffsetX = newX;
              cfg.customerBoxOffsetY = newY;
            } else if (['totals', 'invoice-draggable-totals'].includes(dId)) {
              cfg.totalsOffsetX = newX;
              cfg.totalsOffsetY = newY;
            } else if (['balanceDisplay', 'invoice-draggable-balance-display'].includes(dId)) {
              cfg.balanceDisplayOffsetX = newX;
              cfg.balanceDisplayOffsetY = newY;
            } else if (['bank', 'invoice-draggable-bank'].includes(dId)) {
              cfg.bankOffsetX = newX;
              cfg.bankOffsetY = newY;
            } else if (['footer', 'footerStrip', 'invoice-draggable-footer'].includes(dId)) {
              cfg.footerOffsetX = newX;
              cfg.footerOffsetY = newY;
            } else if (['extra', 'extraImage', 'invoice-draggable-extra-image'].includes(dId)) {
              cfg.extraImageOffsetX = newX;
              cfg.extraImageOffsetY = newY;
            }
          }
        });

        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);

        if (typeof onChangeCallback === 'function') {
          onChangeCallback('multiElemMoved', null, { dx: Math.round(dx), dy: Math.round(dy) });
        }
      };


      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });

  // ── Group Box Dragging (Unified drag badge — Pointer Events) ─────────────────
  const groupBox = container.querySelector('#canva-group-selection-box');
  if (groupBox) {
    let isGrpDragging = false;
    let startGX = 0, startGY = 0;
    let grpElems = [];
    let pendingGrpRaf = null;
    let grpPointerId = null;

    groupBox.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { groupBox.setPointerCapture(e.pointerId); } catch(_) {}
      grpPointerId = e.pointerId;
      isGrpDragging = true;
      startGX = e.clientX;
      startGY = e.clientY;

      grpElems = Array.from(container.querySelectorAll('.canva-invoice-elem')).filter(domEl => {
        const dId = domEl.getAttribute('data-elem-id');
        return cfg.selectedIds && (cfg.selectedIds.has(dId) || cfg.selectedIds.has(dId.replace(/^custom_/, '')));
      });

      grpElems.forEach(dEl => {
        const dId = dEl.getAttribute('data-elem-id');
        let posX = 0, posY = 0;
        if (dId.startsWith('custom_')) {
          const rawId = dId.replace(/^custom_/, '');
          const elem = (cfg.canvasElements || []).find(it => it.id === rawId || it.id === dId);
          posX = elem?.x ?? parseFloat(dEl.style.left) ?? 40;
          posY = elem?.y ?? parseFloat(dEl.style.top) ?? 40;
        } else {
          const pos = cfg.elementRegistry?.[dId] || DEFAULT_ELEMENT_REGISTRY[dId] || {};
          posX = pos.x ?? parseFloat(dEl.style.left) ?? 0;
          posY = pos.y ?? parseFloat(dEl.style.top) ?? 0;
        }
        dEl._initX = posX;
        dEl._initY = posY;
      });

      const initGrpLeft = parseFloat(groupBox.style.left) || 0;
      const initGrpTop = parseFloat(groupBox.style.top) || 0;

      const onGrpMove = (mv) => {
        if (!isGrpDragging || mv.pointerId !== grpPointerId) return;
        const dx = mv.clientX - startGX;
        const dy = mv.clientY - startGY;

        if (pendingGrpRaf) return;
        pendingGrpRaf = requestAnimationFrame(() => {
          pendingGrpRaf = null;
          groupBox.style.left = `${initGrpLeft + dx}px`;
          groupBox.style.top = `${initGrpTop + dy}px`;
          grpElems.forEach(dEl => {
            const dId = dEl.getAttribute('data-elem-id');
            let currentRotation = 0;
            if (dId.startsWith('custom_')) {
              const rawId = dId.replace(/^custom_/, '');
              const elem = (cfg.canvasElements || []).find(it => it.id === rawId || it.id === dId);
              currentRotation = elem?.rotation || 0;
            } else {
              currentRotation = (cfg.elementRegistry?.[dId] || DEFAULT_ELEMENT_REGISTRY[dId] || {}).rotation || 0;
            }
            dEl.style.left = `${dEl._initX + dx}px`;
            dEl.style.top = `${dEl._initY + dy}px`;
            dEl.style.transform = `rotate(${currentRotation}deg)`;
          });
        });
      };

      const onGrpUp = (upEv) => {
        if (upEv.pointerId !== grpPointerId) return;
        isGrpDragging = false;
        grpPointerId = null;
        if (pendingGrpRaf) { cancelAnimationFrame(pendingGrpRaf); pendingGrpRaf = null; }
        const dx = upEv.clientX - startGX;
        const dy = upEv.clientY - startGY;

        grpElems.forEach(dEl => {
          const dId = dEl.getAttribute('data-elem-id');
          const newX = Math.round(dEl._initX + dx);
          const newY = Math.round(dEl._initY + dy);
          if (dId.startsWith('custom_')) {
            const rawId = dId.replace(/^custom_/, '');
            const elem = (cfg.canvasElements || []).find(it => it.id === rawId || it.id === dId);
            if (elem) {
              elem.x = newX;
              elem.y = newY;
            }
          } else {
            if (!cfg.elementRegistry) cfg.elementRegistry = {};
            cfg.elementRegistry[dId] = {
              ...(cfg.elementRegistry[dId] || DEFAULT_ELEMENT_REGISTRY[dId] || {}),
              x: newX,
              y: newY,
            };
          }
        });

        window.removeEventListener('pointermove', onGrpMove);
        window.removeEventListener('pointerup', onGrpUp);

        if (typeof onChangeCallback === 'function') {
          onChangeCallback('multiElemMoved', null, { dx: Math.round(dx), dy: Math.round(dy) });
        }
      };

      window.addEventListener('pointermove', onGrpMove);
      window.addEventListener('pointerup', onGrpUp);
    });
  }

  // ── 8-Handle Resize (Pointer Events) ─────────────────────────────────────────
  container.querySelectorAll('.canva-handle-8').forEach(handle => {
    const handleType = handle.getAttribute('data-handle');
    const elemId = handle.getAttribute('data-elem-id');
    if (!elemId) return;

    let resizing = false;
    let startMX = 0, startMY = 0;
    let initW = 0, initH = 0, initX = 0, initY = 0;
    let latW = 0, latH = 0, latX = 0, latY = 0;
    let rafPending = null;
    let resizePointerId = null;

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { handle.setPointerCapture(e.pointerId); } catch(_) {}
      resizePointerId = e.pointerId;
      resizing = true;
      startMX = e.clientX;
      startMY = e.clientY;

      const isCustom = elemId.startsWith('custom_');
      const rawId = isCustom ? elemId.replace(/^custom_/, '') : elemId;
      const customElem = isCustom ? (cfg.canvasElements || []).find(it => it.id === rawId || it.id === elemId) : null;
      const pos = customElem || cfg.elementRegistry?.[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {};
      const elDom = container.querySelector(`[data-elem-id="${elemId}"]`);
      initW = pos.width || (elDom ? elDom.offsetWidth : 100);
      initH = pos.height || (elDom ? elDom.offsetHeight : 50);
      const rawX = pos.x ?? (elDom && elDom.style.left ? parseFloat(elDom.style.left) : 0);
      const rawY = pos.y ?? (elDom && elDom.style.top ? parseFloat(elDom.style.top) : 0);
      initX = Number.isNaN(rawX) ? 0 : rawX;
      initY = Number.isNaN(rawY) ? 0 : rawY;
      latW = initW; latH = initH; latX = initX; latY = initY;

      const isText = elDom && (elDom.querySelector('.canva-selectable-text') || elDom.classList.contains('canva-text-elem') || elemId.includes('Text') || customElem?.type === 'text');
      const isCorner = handleType && handleType.length === 2;
      const textNode = (elDom && elDom.querySelector('.canva-selectable-text')) || elDom;
      const initialFontSize = isText ? parseFloat(window.getComputedStyle(textNode).fontSize) || 14 : 14;

      const onResizeMove = (mv) => {
        if (!resizing || mv.pointerId !== resizePointerId) return;
        const dx = mv.clientX - startMX;
        const dy = mv.clientY - startMY;

        if (handleType.includes('e')) latW = Math.max(20, initW + dx);
        if (handleType.includes('s')) latH = Math.max(10, initH + dy);
        if (handleType.includes('w')) { const newW = Math.max(20, initW - dx); latX = initX + (initW - newW); latW = newW; }
        if (handleType.includes('n')) { const newH = Math.max(10, initH - dy); latY = initY + (initH - newH); latH = newH; }

        if (rafPending) return;
        rafPending = requestAnimationFrame(() => {
          rafPending = null;
          const elDom2 = container.querySelector(`[data-elem-id="${elemId}"]`);
          if (elDom2) {
            elDom2.style.width = `${latW}px`;
            elDom2.style.height = `${latH}px`;
            elDom2.style.minHeight = `${latH}px`;
            elDom2.style.left = `${latX}px`;
            elDom2.style.top = `${latY}px`;
            const imgNode = elDom2.querySelector('img');
            if (imgNode) {
              imgNode.style.width = '100%';
              imgNode.style.height = `${latH}px`;
              imgNode.style.maxHeight = `${latH}px`;
            }
            if (isText && isCorner) {
              const scaleY = latH / initH;
              const newFontSizePx = `${Math.max(8, Math.min(120, Math.round(initialFontSize * scaleY)))}px`;
              elDom2.style.fontSize = newFontSizePx;
              const textNodes = elDom2.querySelectorAll('.canva-selectable-text');
              if (textNodes.length > 0) {
                textNodes.forEach(tNode => tNode.style.setProperty('font-size', newFontSizePx, 'important'));
              }
            }
          }
        });
      };

      const onResizeUp = (upEv) => {
        if (upEv.pointerId !== resizePointerId) return;
        resizing = false;
        resizePointerId = null;
        if (rafPending) { cancelAnimationFrame(rafPending); rafPending = null; }

        if (isCustom && customElem) {
          customElem.x = Math.round(latX);
          customElem.y = Math.round(latY);
          customElem.width = Math.round(latW);
          customElem.height = Math.round(latH);
        } else {
          if (!cfg.elementRegistry) cfg.elementRegistry = {};
          cfg.elementRegistry[elemId] = {
            ...(cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}),
            x: Math.round(latX), y: Math.round(latY),
            width: Math.round(latW), height: Math.round(latH),
          };
          if (elemId === 'footerStrip' || elemId === 'footer' || elemId === 'invoice-draggable-footer') {
            cfg.footerHeight = Math.round(latH);
          }
          if (elemId === 'logo') cfg.logoWidth = Math.round(latW);
          if (elemId === 'stamp') cfg.stampWidth = Math.round(latW);
          if (elemId === 'signature') cfg.signatureWidth = Math.round(latW);
        }

        window.removeEventListener('pointermove', onResizeMove);
        window.removeEventListener('pointerup', onResizeUp);

        if (typeof onChangeCallback === 'function') {
          const updates = { width: Math.round(latW), height: Math.round(latH) };
          if (isText && isCorner) {
            const scaleY = latH / initH;
            updates.fontSize = `${Math.max(8, Math.min(120, Math.round(initialFontSize * scaleY)))}px`;
          }
          onChangeCallback('elemResized', elemId, updates);
        }
      };

      window.addEventListener('pointermove', onResizeMove);
      window.addEventListener('pointerup', onResizeUp);
    });
  });

  // ── Rotation Knob (Pointer Events) ───────────────────────────────────────────
  container.querySelectorAll('.canva-rotate-knob-8').forEach(knob => {
    const elemId = knob.getAttribute('data-elem-id');
    if (!elemId) return;

    knob.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { knob.setPointerCapture(e.pointerId); } catch(_) {}
      const rotPointerId = e.pointerId;

      const isCustom = elemId.startsWith('custom_');
      const rawId = isCustom ? elemId.replace(/^custom_/, '') : elemId;
      const customElem = isCustom ? (cfg.canvasElements || []).find(it => it.id === rawId || it.id === elemId) : null;
      const elDom = container.querySelector(`[data-elem-id="${elemId}"]`);
      if (!elDom) return;
      const rect = elDom.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      let currentRot = customElem?.rotation || (cfg.elementRegistry?.[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}).rotation || 0;
      let rafRotPending = null;
      let latRot = currentRot;

      const onRotateMove = (mv) => {
        if (mv.pointerId !== rotPointerId) return;
        const angle = Math.atan2(mv.clientY - centerY, mv.clientX - centerX) * (180 / Math.PI) + 90;
        latRot = Math.round(angle);

        if (rafRotPending) return;
        rafRotPending = requestAnimationFrame(() => {
          rafRotPending = null;
          elDom.style.transform = `rotate(${latRot}deg)`;
        });
      };

      const onRotateUp = (upEv) => {
        if (upEv.pointerId !== rotPointerId) return;
        if (rafRotPending) { cancelAnimationFrame(rafRotPending); rafRotPending = null; }
        elDom.style.transform = `rotate(${latRot}deg)`;

        if (isCustom && customElem) {
          customElem.rotation = latRot;
        } else {
          if (!cfg.elementRegistry) cfg.elementRegistry = {};
          cfg.elementRegistry[elemId] = {
            ...(cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {}),
            rotation: latRot,
          };
        }

        window.removeEventListener('pointermove', onRotateMove);
        window.removeEventListener('pointerup', onRotateUp);

        if (typeof onChangeCallback === 'function') {
          onChangeCallback('elemRotated', elemId, { rotation: latRot });
        }
      };

      window.addEventListener('pointermove', onRotateMove);
      window.addEventListener('pointerup', onRotateUp);
    });
  });

  // ── Mini Toolbar Buttons ─────────────────────────────────────────────────────
  container.querySelectorAll('.canva-act-btn').forEach(btn => {
    btn.addEventListener('mousedown', (e) => { e.stopPropagation(); });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const elemId = btn.getAttribute('data-elem-id');
      if (btn.classList.contains('canva-delete-btn')) {
        if (typeof onChangeCallback === 'function') onChangeCallback('deleteElem', elemId);
      } else if (btn.classList.contains('canva-edit-text-btn')) {
        const elDom = container.querySelector(`[data-elem-id="${elemId}"]`);
        const textNode = (elDom && elDom.querySelector('.canva-selectable-text')) || elDom;
        if (textNode) {
          textNode.contentEditable = 'true';
          textNode.style.outline = '2px dashed #2563eb';
          textNode.style.caretColor = '#2563eb';
          textNode.focus();
          try {
            const range = document.createRange();
            range.selectNodeContents(textNode);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          } catch (_) {}
        }
      } else if (btn.classList.contains('canva-duplicate-btn')) {
        if (typeof onChangeCallback === 'function') onChangeCallback('duplicateElem', elemId);
      } else if (btn.classList.contains('canva-lock-btn')) {
        if (!cfg.elementRegistry) cfg.elementRegistry = {};
        const cur = cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {};
        cfg.elementRegistry[elemId] = { ...cur, locked: !cur.locked };
        if (typeof onChangeCallback === 'function') onChangeCallback('lockElem', elemId);
      } else if (btn.classList.contains('canva-rotate-act-btn')) {
        const isCustom = elemId.startsWith('custom_');
        const rawId = isCustom ? elemId.replace(/^custom_/, '') : elemId;
        const customElem = isCustom ? (cfg.canvasElements || []).find(it => it.id === rawId || it.id === elemId) : null;
        if (isCustom && customElem) {
          const newRot = ((customElem.rotation || 0) + 90) % 360;
          customElem.rotation = newRot;
          if (typeof onChangeCallback === 'function') onChangeCallback('elemRotated', elemId, { rotation: newRot });
        } else {
          if (!cfg.elementRegistry) cfg.elementRegistry = {};
          const cur = cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {};
          const newRot = ((cur.rotation || 0) + 90) % 360;
          cfg.elementRegistry[elemId] = { ...cur, rotation: newRot };
          if (typeof onChangeCallback === 'function') onChangeCallback('elemRotated', elemId, { rotation: newRot });
        }
      } else if (btn.classList.contains('canva-group-btn')) {
        const ids = btn.getAttribute('data-ids').split(',');
        if (typeof onChangeCallback === 'function') onChangeCallback('groupElems', ids[0], { ids });
      }
    });
  });

  // ── Text inline editing (double-click or rapid double-press) ────────────────
  container.querySelectorAll('.canva-selectable-text').forEach(span => {
    const textKey = span.getAttribute('data-text-key');
    if (!textKey) return;

    let lastClickTime = 0;

    const startEditing = () => {
      span.contentEditable = 'true';
      span.style.outline = '2px dashed #2563eb';
      span.style.caretColor = '#2563eb';
      span.style.userSelect = 'text';
      span.style.cursor = 'text';
      span.focus();

      try {
        const range = document.createRange();
        range.selectNodeContents(span);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (_) {}
    };

    span.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      e.preventDefault();
      startEditing();
    });

    span.addEventListener('blur', () => {
      span.contentEditable = 'false';
      span.style.outline = '';
      span.style.userSelect = 'none';
      span.style.cursor = 'pointer';
      let newVal = span.innerText || span.textContent || '';
      if (textKey === 'regNo') {
        const cleanNo = newVal.replace(/^(\s*|&nbsp;|\u00a0)*(REG\s*NO[\s\u00a0:&nbsp;]*)+/gi, '').trim();
        newVal = cleanNo ? `REG NO: &nbsp; ${cleanNo}` : '';
      }
      if (!cfg.customTextValues) cfg.customTextValues = {};
      cfg.customTextValues[textKey] = newVal;
      const rawId = textKey.replace(/^custom_/, '');
      const activeElem = (cfg.canvasElements || []).find(el => el.id === rawId || el.id === textKey || `custom_${el.id}` === textKey);
      if (activeElem && activeElem.type === 'text') activeElem.text = newVal;
      if (typeof onChangeCallback === 'function') {
        onChangeCallback('updateTextValue', textKey, { value: newVal });
      }
    });

    span.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
        e.preventDefault();
        span.blur();
      }
      e.stopPropagation(); // Don't propagate to canvas keyboard shortcuts
    });

    let spanPressX = 0, spanPressY = 0;
    span.addEventListener('pointerdown', (e) => {
      spanPressX = e.clientX;
      spanPressY = e.clientY;
    });

    span.addEventListener('click', (e) => {
      e.stopPropagation();
      const dist = Math.hypot(e.clientX - spanPressX, e.clientY - spanPressY);
      if (dist > 4) return;

      const now = Date.now();
      if (now - lastClickTime < 400) {
        lastClickTime = 0;
        startEditing();
        return;
      }
      lastClickTime = now;

      const parent = e.target.closest('.canva-invoice-elem');
      const parentId = parent?.getAttribute('data-elem-id');
      if (typeof onChangeCallback === 'function') {
        onChangeCallback('selectText', textKey, { elemId: parentId, ctrlKey: e.ctrlKey });
      }
    });
  });
}


export function attachInvoiceDragListeners(container, customizerConfig, onChangeCallback) {
  const draggables = [
    // Assets with resize/rotate handles
    { id: 'invoice-draggable-logo', propX: 'logoOffsetX', propY: 'logoOffsetY', propWidth: 'logoWidth', propRot: 'logoRotation', assetKey: 'logo' },
    { id: 'invoice-draggable-stamp', propX: 'stampOffsetX', propY: 'stampOffsetY', propWidth: 'stampWidth', propRot: 'stampRotation', assetKey: 'stamp' },
    { id: 'invoice-draggable-signature', propX: 'signatureOffsetX', propY: 'signatureOffsetY', propWidth: 'signatureWidth', propRot: 'signatureRotation', assetKey: 'signature' },
    { id: 'invoice-draggable-signatory-title', propX: 'signatoryTitleOffsetX', propY: 'signatoryTitleOffsetY', propWidth: 'signatoryTitleWidth', assetKey: 'signatoryTitle' },
    { id: 'invoice-draggable-issued-by', propX: 'issuedByOffsetX', propY: 'issuedByOffsetY', propWidth: 'issuedByWidth', assetKey: 'issuedBy' },
    { id: 'invoice-draggable-extra-image', propX: 'extraImageOffsetX', propY: 'extraImageOffsetY', propWidth: 'extraImageWidth', assetKey: 'extra' },
    // Section blocks
    { id: 'invoice-draggable-company-header', propX: 'companyInfoOffsetX', propY: 'companyInfoOffsetY', assetKey: 'companyHeader' },
    { id: 'invoice-draggable-doc-meta', propX: 'docMetaOffsetX', propY: 'docMetaOffsetY', assetKey: 'docMeta' },
    { id: 'invoice-draggable-title', propX: 'titleOffsetX', propY: 'titleOffsetY', assetKey: 'title' },
    { id: 'invoice-draggable-reg-no', propX: 'regNoOffsetX', propY: 'regNoOffsetY', assetKey: 'regNo' },
    { id: 'invoice-draggable-customer-box', propX: 'customerBoxOffsetX', propY: 'customerBoxOffsetY', assetKey: 'customerBox' },
    { id: 'invoice-draggable-items-table', propX: 'tableOffsetX', propY: 'tableOffsetY', assetKey: 'itemsTable' },
    { id: 'invoice-draggable-totals', propX: 'totalsOffsetX', propY: 'totalsOffsetY', assetKey: 'totals' },
    { id: 'invoice-draggable-balance-display', propX: 'balanceDisplayOffsetX', propY: 'balanceDisplayOffsetY', assetKey: 'balanceDisplay' },
    { id: 'invoice-draggable-bank', propX: 'bankOffsetX', propY: 'bankOffsetY', assetKey: 'bank' },
    { id: 'invoice-draggable-terms-title', propX: 'termsTitleOffsetX', propY: 'termsTitleOffsetY', assetKey: 'termsTitle' },
    { id: 'invoice-draggable-terms-body', propX: 'termsBodyOffsetX', propY: 'termsBodyOffsetY', assetKey: 'termsBody' },
    { id: 'invoice-draggable-footer-msg', propX: 'footerMsgOffsetX', propY: 'footerMsgOffsetY', assetKey: 'footerMsg' },
    { id: 'invoice-draggable-footer', propX: 'footerOffsetX', propY: 'footerOffsetY', propHeight: 'footerHeight', assetKey: 'footer' }
  ];

  draggables.forEach(({ id, propX, propY, propWidth, propHeight, propRot, assetKey }) => {
    const el = container.querySelector(`#${id}`);
    if (!el) return;

    // Direct Corner / Side Resize Handles
    const resizeHandles = el.querySelectorAll('.canva-asset-resize-handle');
    resizeHandles.forEach(resizeHandle => {
      const handleSide = resizeHandle.getAttribute('data-handle') || 'e';
      if (propWidth || propHeight) {
        resizeHandle.onpointerdown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          try { resizeHandle.setPointerCapture(e.pointerId); } catch(_) {}
          const activePointerId = e.pointerId;
          const startX = e.clientX;
          const startY = e.clientY;
          const initW = propWidth ? (customizerConfig[propWidth] || el.offsetWidth || 150) : 0;
          const initH = propHeight ? (customizerConfig[propHeight] || 44) : 0;
          const initX = customizerConfig[propX] || 0;
          const img = el.querySelector('img');

          const onResizeMove = (moveEv) => {
            if (moveEv.pointerId !== activePointerId) return;
            if (propWidth) {
              const dw = moveEv.clientX - startX;
              let newW;
              let newX = initX;
              if (handleSide === 'w') {
                newW = Math.max(30, Math.min(650, initW - dw));
                newX = initX + (initW - newW);
                customizerConfig[propX] = Math.round(newX);
                el.style.transform = `translate(${newX}px, ${customizerConfig[propY] || 0}px)`;
              } else {
                newW = Math.max(30, Math.min(650, initW + dw));
              }
              customizerConfig[propWidth] = newW;
              el.style.width = `${newW}px`;
              if (img) img.style.width = `${newW}px`;
            }
            if (propHeight) {
              const dh = Math.round(moveEv.clientY - startY);
              const newH = Math.max(15, Math.min(300, initH + dh));
              customizerConfig[propHeight] = newH;
              if (propHeight === 'footerHeight') customizerConfig.footerHeight = newH;
              el.style.height = `${newH}px`;
              if (img) {
                img.style.height = `${newH}px`;
                img.style.maxHeight = `${newH}px`;
              }
            }
            if (typeof onChangeCallback === 'function') {
              if (handleSide === 'w') {
                onChangeCallback(propX, Math.round(customizerConfig[propX]));
              }
              onChangeCallback('assetResize', assetKey, propWidth ? customizerConfig[propWidth] : customizerConfig[propHeight]);
            }
          };

          const onResizeUp = (upEv) => {
            if (upEv.pointerId !== activePointerId) return;
            window.removeEventListener('pointermove', onResizeMove);
            window.removeEventListener('pointerup', onResizeUp);
          };
          window.addEventListener('pointermove', onResizeMove);
          window.addEventListener('pointerup', onResizeUp);
        };
      }
    });

    // Continuous 360° Free Rotation Knob
    const rotateKnob = el.querySelector('.canva-asset-rotate-knob');
    if (rotateKnob && propRot) {
      rotateKnob.onpointerdown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { rotateKnob.setPointerCapture(e.pointerId); } catch(_) {}
        const activePointerId = e.pointerId;
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const onRotateMove = (moveEv) => {
          if (moveEv.pointerId !== activePointerId) return;
          const radians = Math.atan2(moveEv.clientY - centerY, moveEv.clientX - centerX);
          let degrees = Math.round(radians * (180 / Math.PI)) + 90;
          if (degrees > 180) degrees -= 360;
          customizerConfig[propRot] = degrees;

          const curX = customizerConfig[propX] || 0;
          const curY = customizerConfig[propY] || (assetKey === 'stamp' ? -15 : 0);
          const centerPrefix = assetKey === 'stamp' ? `calc(-50% + ${curX}px)` : `${curX}px`;
          el.style.transform = `translate(${centerPrefix}, ${curY}px) rotate(${degrees}deg)`;

          if (typeof onChangeCallback === 'function') {
            onChangeCallback('assetRotate', assetKey, degrees);
          }
        };

        const onRotateUp = (upEv) => {
          if (upEv.pointerId !== activePointerId) return;
          window.removeEventListener('pointermove', onRotateMove);
          window.removeEventListener('pointerup', onRotateUp);
        };
        window.addEventListener('pointermove', onRotateMove);
        window.addEventListener('pointerup', onRotateUp);
      };
    }

    // Body Drag & Selection — zero-latency via rAF + deferred commit on pointerup
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialOffsetX = customizerConfig[propX] || 0;
    let initialOffsetY = customizerConfig[propY] || 0;
    let pendingRaf = null;
    let latestX = 0;
    let latestY = 0;

    el.onpointerdown = (e) => {
      if (e.target.classList.contains('canva-handle-8') ||
          e.target.classList.contains('canva-rotate-knob-8') ||
          e.target.closest('.canva-mini-toolbar') ||
          e.target.closest('.canva-act-btn') ||
          e.target.classList.contains('canva-asset-resize-handle') ||
          e.target.classList.contains('canva-asset-rotate-knob')) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();

      const activePointerId = e.pointerId;
      try { el.setPointerCapture(activePointerId); } catch(_) {}

      if (typeof onChangeCallback === 'function') {
        onChangeCallback('selectAsset', assetKey);
      }

      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      initialOffsetX = customizerConfig[propX] || 0;
      initialOffsetY = customizerConfig[propY] || 0;
      latestX = initialOffsetX;
      latestY = initialOffsetY;
      el.style.cursor = 'grabbing';
      el.style.willChange = 'transform';

      const onMouseMove = (moveEvent) => {
        if (!isDragging) return;
        latestX = initialOffsetX + (moveEvent.clientX - startX);
        latestY = initialOffsetY + (moveEvent.clientY - startY);

        if (pendingRaf) return;
        pendingRaf = requestAnimationFrame(() => {
          pendingRaf = null;
          const rot = customizerConfig[propRot] || (assetKey === 'stamp' ? -12 : 0);
          el.style.transform = `translate3d(${assetKey === 'stamp' ? `calc(-50% + ${latestX}px), ${latestY}px` : `${latestX}px, ${latestY}px`}, 0) rotate(${rot}deg)`;
        });
      };

      const onMouseUp = (upEv) => {
        isDragging = false;
        if (pendingRaf) { cancelAnimationFrame(pendingRaf); pendingRaf = null; }
        try { el.releasePointerCapture(activePointerId); } catch(_) {}
        el.style.cursor = 'grab';
        el.style.willChange = 'auto';

        customizerConfig[propX] = Math.round(latestX);
        customizerConfig[propY] = Math.round(latestY);
        if (assetKey === 'companyHeader') {
          customizerConfig.companyInfoOffsetX = Math.round(latestX);
          customizerConfig.companyHeaderOffsetX = Math.round(latestX);
          customizerConfig.companyInfoOffsetY = Math.round(latestY);
          customizerConfig.companyHeaderOffsetY = Math.round(latestY);
        }
        if (assetKey === 'itemsTable') {
          customizerConfig.tableOffsetX = Math.round(latestX);
          customizerConfig.tableOffsetY = Math.round(latestY);
        }
        if (!customizerConfig.elementRegistry) customizerConfig.elementRegistry = {};
        customizerConfig.elementRegistry[assetKey || id] = {
          ...(customizerConfig.elementRegistry[assetKey || id] || DEFAULT_ELEMENT_REGISTRY[assetKey || id] || {}),
          x: Math.round(latestX),
          y: Math.round(latestY)
        };
        const rot = customizerConfig[propRot] || (assetKey === 'stamp' ? -12 : 0);
        const centerPrefix = assetKey === 'stamp' ? `calc(-50% + ${Math.round(latestX)}px)` : `${Math.round(latestX)}px`;
        el.style.transform = `translate(${centerPrefix}, ${Math.round(latestY)}px) rotate(${rot}deg)`;

        window.removeEventListener('pointermove', onMouseMove, true);
        window.removeEventListener('pointerup', onMouseUp, true);

        // Render selection overlay on completion
        if (!el.querySelector('.canva-selection-overlay')) {
          container.querySelectorAll('.canva-selection-overlay-container').forEach(ov => ov.remove());
          container.querySelectorAll('.canva-selection-overlay').forEach(ov => ov.remove());
          container.querySelectorAll('.canva-elem-selected').forEach(s => s.classList.remove('canva-elem-selected'));

          el.classList.add('canva-elem-selected');
          const overlayHtml = `<div class="canva-selection-overlay-container">${renderCanvaSelectionOverlay({ id: assetKey || id, accentColor: '#7c3aed' })}</div>`;
          el.insertAdjacentHTML('beforeend', overlayHtml);
          attachOverlayListenersForElem(container, el, assetKey || id, customizerConfig, onChangeCallback);
        }

        if (typeof onChangeCallback === 'function') {
          onChangeCallback('assetMove', assetKey, { x: Math.round(latestX), y: Math.round(latestY), propX, propY });
          onChangeCallback(propX, Math.round(latestX), propY, Math.round(latestY));
        }
      };

      window.addEventListener('pointermove', onMouseMove, { capture: true, passive: false });
      window.addEventListener('pointerup', onMouseUp, { capture: true });
    };
  });

  // Canva Custom Shapes, Images & Text Elements Drag, Resize & 360° Rotate
  const canvaElems = container.querySelectorAll('.canva-canvas-elem');
  canvaElems.forEach(el => {
    const elemId = el.getAttribute('data-elem-id');
    const elemData = (customizerConfig.canvasElements || []).find(it => it.id === elemId);
    if (!elemData) return;

    // Corner Resize Handle
    const resizeHandle = el.querySelector('.canva-resize-handle');
    if (resizeHandle) {
      resizeHandle.onpointerdown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { resizeHandle.setPointerCapture(e.pointerId); } catch(_) {}
        const activePointerId = e.pointerId;
        const startX = e.clientX;
        const startY = e.clientY;
        const initW = elemData.width || 120;
        const initH = elemData.height || 60;

        const onResizeMove = (moveEv) => {
          if (moveEv.pointerId !== activePointerId) return;
          const dw = Math.round(moveEv.clientX - startX);
          const dh = Math.round(moveEv.clientY - startY);
          elemData.width = Math.max(20, initW + dw);
          if (elemData.type === 'shape') {
            elemData.height = Math.max(10, initH + dh);
            el.style.height = `${elemData.height}px`;
          }
          el.style.width = `${elemData.width}px`;
          if (typeof onChangeCallback === 'function') {
            onChangeCallback('canvasElementResize', elemId);
          }
        };

        const onResizeUp = (upEv) => {
          if (upEv.pointerId !== activePointerId) return;
          window.removeEventListener('pointermove', onResizeMove);
          window.removeEventListener('pointerup', onResizeUp);
        };

        window.addEventListener('pointermove', onResizeMove);
        window.addEventListener('pointerup', onResizeUp);
      };
    }

    // 360° Free Rotation Knob
    const rotateKnob = el.querySelector('.canva-rotate-knob');
    if (rotateKnob) {
      rotateKnob.onpointerdown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { rotateKnob.setPointerCapture(e.pointerId); } catch(_) {}
        const activePointerId = e.pointerId;
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const onRotateMove = (moveEv) => {
          if (moveEv.pointerId !== activePointerId) return;
          const radians = Math.atan2(moveEv.clientY - centerY, moveEv.clientX - centerX);
          let degrees = Math.round(radians * (180 / Math.PI)) + 90;
          if (degrees > 180) degrees -= 360;
          elemData.rotation = degrees;
          el.style.transform = `rotate(${degrees}deg)`;
          if (typeof onChangeCallback === 'function') {
            onChangeCallback('canvasElementRotate', elemId, degrees);
          }
        };

        const onRotateUp = (upEv) => {
          if (upEv.pointerId !== activePointerId) return;
          window.removeEventListener('pointermove', onRotateMove);
          window.removeEventListener('pointerup', onRotateUp);
        };

        window.addEventListener('pointermove', onRotateMove);
        window.addEventListener('pointerup', onRotateUp);
      };
    }

    // Element Move & Selection — zero-latency rAF drag
    el.onpointerdown = (e) => {
      if (e.target.classList.contains('canva-handle-8') ||
          e.target.classList.contains('canva-rotate-knob-8') ||
          e.target.closest('.canva-mini-toolbar') ||
          e.target.closest('.canva-act-btn') ||
          e.target.classList.contains('canva-resize-handle') ||
          e.target.classList.contains('canva-rotate-knob')) {
        return;
      }
      e.stopPropagation();

      try { el.setPointerCapture(e.pointerId); } catch(_) {}
      const activePointerId = e.pointerId;

      // Render Canva overlay on click for added custom canvas element
      if (!el.querySelector('.canva-selection-overlay')) {
        container.querySelectorAll('.canva-selection-overlay-container').forEach(ov => ov.remove());
        container.querySelectorAll('.canva-selection-overlay').forEach(ov => ov.remove());
        container.querySelectorAll('.canva-elem-selected').forEach(s => s.classList.remove('canva-elem-selected'));

        el.classList.add('canva-elem-selected');
        const overlayHtml = `<div class="canva-selection-overlay-container">${renderCanvaSelectionOverlay({ id: `custom_${elemId}`, accentColor: '#7c3aed' })}</div>`;
        el.insertAdjacentHTML('beforeend', overlayHtml);
        attachOverlayListenersForElem(container, el, `custom_${elemId}`, customizerConfig, onChangeCallback);
      }

      if (typeof onChangeCallback === 'function') {
        if (elemData.type === 'text') {
          onChangeCallback('selectText', `custom_${elemId}`);
        } else {
          onChangeCallback('selectElement', elemId);
        }
      }

      let isMoving = true;
      const startX = e.clientX;
      const startY = e.clientY;
      const initX = elemData.x || 40;
      const initY = elemData.y || 40;
      let latElemX = initX, latElemY = initY;
      let pendingElemRaf = null;
      el.style.cursor = 'grabbing';
      el.style.willChange = 'left, top';

      const onElemMove = (moveEv) => {
        if (!isMoving || moveEv.pointerId !== activePointerId) return;
        latElemX = initX + (moveEv.clientX - startX);
        latElemY = initY + (moveEv.clientY - startY);
        if (pendingElemRaf) return;
        pendingElemRaf = requestAnimationFrame(() => {
          pendingElemRaf = null;
          el.style.left = `${latElemX}px`;
          el.style.top = `${latElemY}px`;
        });
      };

      const onElemUp = (upEv) => {
        if (upEv.pointerId !== activePointerId) return;
        isMoving = false;
        if (pendingElemRaf) { cancelAnimationFrame(pendingElemRaf); pendingElemRaf = null; }
        el.style.cursor = 'grab';
        el.style.willChange = 'auto';
        // Commit final position
        elemData.x = Math.round(latElemX);
        elemData.y = Math.round(latElemY);
        el.style.left = `${elemData.x}px`;
        el.style.top = `${elemData.y}px`;
        window.removeEventListener('pointermove', onElemMove);
        window.removeEventListener('pointerup', onElemUp);
        if (typeof onChangeCallback === 'function') {
          onChangeCallback('canvasElementMove', elemId);
        }
      };

      window.addEventListener('pointermove', onElemMove);
      window.addEventListener('pointerup', onElemUp);
    };
  });

  // Text element selection and inline editing listeners for ALL text on the invoice
  const textElems = container.querySelectorAll('.canva-selectable-text');
  textElems.forEach(el => {
    const textKey = el.getAttribute('data-text-key');
    if (!textKey) return;

    el.onclick = (e) => {
      e.stopPropagation();
      if (typeof onChangeCallback === 'function') {
        onChangeCallback('selectText', textKey);
      }
    };

    // Double-click inline contentEditable
    el.ondblclick = (e) => {
      e.stopPropagation();
      el.contentEditable = 'true';
      el.focus();
      el.style.outline = '2px solid #2563eb';
      el.style.background = '#ffffff';

      const onBlur = () => {
        el.contentEditable = 'false';
        el.style.outline = '';
        el.style.background = '';
        let updatedVal = el.innerText.trim();
        if (textKey === 'regNo') {
          const cleanNo = updatedVal.replace(/^(\s*|&nbsp;|\u00a0)*(REG\s*NO[\s\u00a0:&nbsp;]*)+/gi, '').trim();
          updatedVal = cleanNo ? `REG NO: &nbsp; ${cleanNo}` : '';
        }
        if (!customizerConfig.customTextValues) customizerConfig.customTextValues = {};
        customizerConfig.customTextValues[textKey] = updatedVal;
        if (typeof onChangeCallback === 'function') {
          onChangeCallback('updateTextValue', textKey, updatedVal);
        }
        el.removeEventListener('blur', onBlur);
      };
      el.addEventListener('blur', onBlur);
    };
  });
}

export function executePrint(order, store, options = {}) {
  const invoiceHtml = renderExactExcelInvoice(order, store, options);
  const isQuote = !!options.isQuotation;
  const rawNo = isQuote ? (order.quotationNumber || 'Quotation') : (order.invoiceNumber || 'Invoice');
  const safeDocNo = rawNo.replace(/[\/\\]/g, '_');
  const rawCustomer = String(order.customer?.name || order.customerName || 'Student').trim();
  const safeCustomer = rawCustomer.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'Student';
  const title = isQuote ? `${safeCustomer}_Quotation_${safeDocNo}` : `${safeCustomer}_${safeDocNo}`;

  let activeTemplate = null;
  const allTemplatesList = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
  if (options.templateId && store.getAllInvoiceTemplates) {
    activeTemplate = allTemplatesList.find(t => t.id === options.templateId || t.name === options.templateId);
  }
  if (!activeTemplate && isQuote) {
    const qTplId = order.quotationTemplate || store.settings?.quotationTemplate || store.settings?.defaultQuotationTemplate;
    if (qTplId) {
      activeTemplate = allTemplatesList.find(t => t.id === qTplId || t.name === qTplId);
    }
  }
  if (!activeTemplate && isQuote && store.resolveQuotationTemplate) {
    activeTemplate = store.resolveQuotationTemplate(order);
  }
  if (!activeTemplate && store.resolveOrderTemplate) {
    activeTemplate = store.resolveOrderTemplate(order);
  }
  if (!activeTemplate && allTemplatesList.length > 0) {
    const official = allTemplatesList.find(t => t && (t.name === 'TECH TRIBE OFFICIAL (Final)' || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4' || t.name === 'Official Authentic A4 Print' || t.isOfficial));
    activeTemplate = official || allTemplatesList[0];
  }

  const storedCustom = (store.settings.customTemplates || []).find(t => t.id === activeTemplate?.id || t.name === activeTemplate?.name);
  const tplConfig = storedCustom?.config || activeTemplate?.config || {};

  const ic = {
    paperSize: 'a4_portrait',
    ...(store.settings.invoiceCustomizer || {}),
    ...(tplConfig || {}),
    ...(options.customizerOverrides || {})
  };

  const paperPrintSpecs = {
    'a4_portrait': { size: 'A4 portrait', margin: '4mm' },
    'a4_landscape': { size: 'A4 landscape', margin: '4mm' },
    'a5_portrait': { size: 'A5 portrait', margin: '4mm' },
    'a5_landscape': { size: 'A5 landscape', margin: '4mm' },
    'letter_portrait': { size: 'letter portrait', margin: '4mm' },
    'letter_landscape': { size: 'letter landscape', margin: '4mm' },
    'pos_80mm': { size: '80mm auto', margin: '1mm' }
  };
  const spec = (activeTemplate?.isBeta || options.templateId?.startsWith('beta_'))
    ? { size: 'A4 portrait', margin: '0mm' }
    : (paperPrintSpecs[ic.paperSize] || paperPrintSpecs['a4_portrait']);

  printHtmlDocument(title, invoiceHtml, `
    @page {
      size: ${spec.size} !important;
      margin: ${spec.margin} !important;
    }
    html, body {
      background: #ffffff !important;
      margin: 0 !important;
      padding: 0 !important;
      -webkit-font-smoothing: subpixel-antialiased !important;
      -moz-osx-font-smoothing: auto !important;
      text-rendering: optimizeLegibility !important;
      font-synthesis: weight style !important;
    }
    .invoice-page-sheet, #print-sheet-actual {
      -webkit-font-smoothing: subpixel-antialiased !important;
      -moz-osx-font-smoothing: auto !important;
      text-rendering: optimizeLegibility !important;
    }
    .is-mac-os b, .is-mac-os strong, .is-mac-os th, .is-mac-os .fw-bold,
    .is-mac-os [style*="font-weight: 700"], .is-mac-os [style*="font-weight:700"],
    .is-mac-os [style*="font-weight: 800"], .is-mac-os [style*="font-weight:800"],
    .is-mac-os [style*="font-weight: 900"], .is-mac-os [style*="font-weight:900"],
    .is-mac-os [style*="font-weight: bold"], .is-mac-os [style*="font-weight:bold"] {
      font-weight: 900 !important;
      -webkit-font-smoothing: subpixel-antialiased !important;
      -webkit-text-stroke: 0.35px currentColor !important;
      text-shadow: 0 0 0.25px currentColor;
    }
    .beta-invoice-sheet, .beta-invoice-sheet * {
      -webkit-text-stroke: 0 !important;
      text-shadow: none !important;
      box-sizing: border-box !important;
    }
    .beta-invoice-sheet b, .beta-invoice-sheet strong, .beta-invoice-sheet th,
    .beta-invoice-sheet [style*="font-weight: 700"], .beta-invoice-sheet [style*="font-weight:700"] {
      font-weight: 700 !important;
    }
    @media print {
      html, body {
        padding: 0 !important;
        margin: 0 !important;
        background: #ffffff !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        -webkit-font-smoothing: subpixel-antialiased !important;
        font-synthesis: weight style !important;
      }
      .is-mac-os b, .is-mac-os strong, .is-mac-os th, .is-mac-os .fw-bold,
      .is-mac-os [style*="font-weight: 700"], .is-mac-os [style*="font-weight:700"],
      .is-mac-os [style*="font-weight: 800"], .is-mac-os [style*="font-weight:800"],
      .is-mac-os [style*="font-weight: 900"], .is-mac-os [style*="font-weight:900"],
      .is-mac-os [style*="font-weight: bold"], .is-mac-os [style*="font-weight:bold"] {
        font-weight: 900 !important;
        -webkit-font-smoothing: subpixel-antialiased !important;
        -webkit-text-stroke: 0.35px currentColor !important;
      }
      .invoice-multi-page-container {
        display: block !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .invoice-page-sheet:not(.beta-invoice-sheet), #print-sheet-actual:not(.beta-invoice-sheet) {
        width: 100% !important;
        height: 1045px !important;
        max-height: 1045px !important;
        border: none !important;
        box-shadow: none !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        page-break-after: always !important;
        break-after: page !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        -webkit-font-smoothing: subpixel-antialiased !important;
      }
      .beta-invoice-sheet, #print-sheet-actual.beta-invoice-sheet {
        display: block !important;
        position: relative !important;
        width: 794px !important;
        min-width: 794px !important;
        max-width: 794px !important;
        height: 1123px !important;
        min-height: 1123px !important;
        max-height: 1123px !important;
        margin: 0 auto !important;
        padding: 0 !important;
        overflow: hidden !important;
        border: none !important;
        box-shadow: none !important;
        page-break-after: avoid !important;
        break-after: avoid !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        box-sizing: border-box !important;
      }
      .invoice-page-sheet:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `);
}

/**
 * Export an invoice or quotation as a named PDF file.
 * Mirrors executePrint but calls exportAsPdf so the browser names the file.
 */
export function executeExportPdf(order, store, options = {}) {
  const invoiceHtml = renderExactExcelInvoice(order, store, options);
  const isQuote = !!options.isQuotation;
  const rawNo = isQuote ? (order.quotationNumber || 'Quotation') : (order.invoiceNumber || 'Invoice');
  const safeDocNo = rawNo.replace(/[\/\\]/g, '_');
  const rawCustomer = String(order.customer?.name || order.customerName || 'Student').trim();
  const safeCustomer = rawCustomer.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'Student';
  const title = isQuote ? `${safeCustomer}_Quotation_${safeDocNo}` : `${safeCustomer}_${safeDocNo}`;

  let activeTemplate = null;
  const allTemplatesList = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
  if (options.templateId && store.getAllInvoiceTemplates) {
    activeTemplate = allTemplatesList.find(t => t.id === options.templateId || t.name === options.templateId);
  }
  if (!activeTemplate && isQuote) {
    const qTplId = order.quotationTemplate || store.settings?.quotationTemplate || store.settings?.defaultQuotationTemplate;
    if (qTplId) {
      activeTemplate = allTemplatesList.find(t => t.id === qTplId || t.name === qTplId);
    }
  }
  if (!activeTemplate && isQuote && store.resolveQuotationTemplate) {
    activeTemplate = store.resolveQuotationTemplate(order);
  }
  if (!activeTemplate && store.resolveOrderTemplate) activeTemplate = store.resolveOrderTemplate(order);
  if (!activeTemplate && allTemplatesList.length > 0) {
    const official = allTemplatesList.find(t => t && (t.name === 'TECH TRIBE OFFICIAL (Final)' || t.id === 'tpl-tech-tribe-official-final' || t.id === 'tpl-official-authentic-a4' || t.name === 'Official Authentic A4 Print' || t.isOfficial));
    activeTemplate = official || allTemplatesList[0];
  }

  const storedCustom = (store.settings.customTemplates || []).find(t => t.id === activeTemplate?.id || t.name === activeTemplate?.name);
  const tplConfig = storedCustom?.config || activeTemplate?.config || {};
  const ic = { paperSize: 'a4_portrait', ...(store.settings.invoiceCustomizer || {}), ...(tplConfig || {}), ...(options.customizerOverrides || {}) };

  const paperPrintSpecs = {
    'a4_portrait': { size: 'A4 portrait', margin: '4mm' },
    'a4_landscape': { size: 'A4 landscape', margin: '4mm' },
    'a5_portrait': { size: 'A5 portrait', margin: '4mm' },
    'a5_landscape': { size: 'A5 landscape', margin: '4mm' },
    'letter_portrait': { size: 'letter portrait', margin: '4mm' },
    'letter_landscape': { size: 'letter landscape', margin: '4mm' },
    'pos_80mm': { size: '80mm auto', margin: '1mm' }
  };
  const spec = (activeTemplate?.isBeta || options.templateId?.startsWith('beta_'))
    ? { size: 'A4 portrait', margin: '0mm' }
    : (paperPrintSpecs[ic.paperSize] || paperPrintSpecs['a4_portrait']);

  // Pass paperSize as 4th arg so exportAsPdf uses correct page dimensions and full styling
  exportAsPdf(title, invoiceHtml, `
    @page {
      size: ${spec.size} !important;
      margin: ${spec.margin} !important;
    }
    html, body {
      background: #ffffff !important;
      margin: 0 !important;
      padding: 0 !important;
      font-family: Arial, sans-serif !important;
    }
    .invoice-multi-page-container {
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    .invoice-page-sheet:not(.beta-invoice-sheet), #print-sheet-actual:not(.beta-invoice-sheet) {
      width: 100% !important;
      height: 1045px !important;
      max-height: 1045px !important;
      border: none !important;
      box-shadow: none !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      page-break-after: always !important;
      break-after: page !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .beta-invoice-sheet, #print-sheet-actual.beta-invoice-sheet {
      display: block !important;
      position: relative !important;
      width: 794px !important;
      min-width: 794px !important;
      max-width: 794px !important;
      height: 1123px !important;
      min-height: 1123px !important;
      max-height: 1123px !important;
      margin: 0 auto !important;
      padding: 0 !important;
      overflow: hidden !important;
      border: none !important;
      box-shadow: none !important;
      page-break-after: avoid !important;
      break-after: avoid !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      box-sizing: border-box !important;
    }
    .invoice-page-sheet:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
  `, ic.paperSize);
}

