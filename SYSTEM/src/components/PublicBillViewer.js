// ==========================================================================
// TECH DRIVE SOLUTION - PUBLIC DIGITAL BILL & PDF VIEWER PORTAL
// ==========================================================================

import { renderExactExcelInvoice, executePrint, executeExportPdf } from './InvoiceModal.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import { resolveWhatsAppTargetPhone } from '../utils/creatorsEngine.js';
import { cleanPhoneNumber } from '../utils/whatsappHelper.js';

export function isPublicBillViewRequested() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.has('bill') || params.has('inv') || params.has('quote') || 
         params.get('view') === 'bill' || params.get('view') === 'quote' || 
         params.get('view') === 'invoice';
}

export function renderPublicBillViewer(container, store) {
  const params = new URLSearchParams(window.location.search);
  const isQuotation = params.get('view') === 'quote' || params.has('quote');
  const docId = params.get('id') || params.get('inv') || params.get('quote') || params.get('bill');
  const rawData = params.get('d');

  let resolvedDoc = null;

  // 1. Try resolving from base64 URL payload (allows viewing anywhere without DB sync)
  if (rawData) {
    try {
      const jsonStr = decodeURIComponent(escape(atob(rawData)));
      resolvedDoc = JSON.parse(jsonStr);
    } catch (e) {
      console.warn('[PublicBillViewer] Error decoding URL document payload:', e);
    }
  }

  // 2. Try resolving from store records
  if (!resolvedDoc && docId) {
    const cleanId = decodeURIComponent(docId).trim().toLowerCase();
    if (isQuotation) {
      resolvedDoc = (store.quotations || []).find(q => 
        (q.id && q.id.toLowerCase() === cleanId) || 
        (q.quotationNumber && q.quotationNumber.toLowerCase() === cleanId)
      );
    } else {
      resolvedDoc = (store.orders || []).find(o => 
        (o.id && o.id.toLowerCase() === cleanId) || 
        (o.invoiceNumber && o.invoiceNumber.toLowerCase() === cleanId)
      );
    }
  }

  // Fallback: If not found, check both orders and quotations
  if (!resolvedDoc && docId) {
    const cleanId = decodeURIComponent(docId).trim().toLowerCase();
    resolvedDoc = (store.orders || []).find(o => (o.id && o.id.toLowerCase() === cleanId) || (o.invoiceNumber && o.invoiceNumber.toLowerCase() === cleanId)) ||
                  (store.quotations || []).find(q => (q.id && q.id.toLowerCase() === cleanId) || (q.quotationNumber && q.quotationNumber.toLowerCase() === cleanId));
  }

  if (!resolvedDoc) {
    container.innerHTML = `
      <div style="min-height: 100vh; background: #0b1428; color: #ffffff; display: flex; align-items: center; justify-content: center; font-family: Inter, system-ui, sans-serif; padding: 2rem;">
        <div style="background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 2.5rem; max-width: 480px; text-align: center; box-shadow: 0 25px 50px rgba(0,0,0,0.5);">
          <div style="font-size: 3rem; margin-bottom: 1rem;"></div>
          <h2 style="font-size: 1.4rem; font-weight: 800; margin-bottom: 0.5rem; color: #f87171;">Document Not Found</h2>
          <p style="color: #94a3b8; font-size: 0.9rem; line-height: 1.5; margin-bottom: 1.5rem;">
            We could not find the requested bill or quotation. Please check your link or contact Tech Drive Solution helpline.
          </p>
          <a href="/" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 0.75rem 1.5rem; border-radius: 8px; font-weight: 700; font-size: 0.9rem;">
            Go to Home Page
          </a>
        </div>
      </div>
    `;
    return;
  }

  const s = store.settings || {};
  const docTitle = isQuotation ? 'Formal Quotation' : 'Sales Invoice';
  const docNo = isQuotation ? (resolvedDoc.quotationNumber || 'QT-DOC') : (resolvedDoc.invoiceNumber || 'INV-DOC');
  const custName = resolvedDoc.customer?.name || 'Valued Customer';

  container.innerHTML = `
    <div style="min-height: 100vh; background: #334155; display: flex; flex-direction: column; font-family: Inter, system-ui, sans-serif;">
      
      <!-- Top Action Bar for Customer -->
      <header style="background: #0b1428; color: #ffffff; padding: 0.85rem 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; border-bottom: 2px solid #1d68f0; position: sticky; top: 0; z-index: 100; box-shadow: 0 4px 16px rgba(0,0,0,0.3);">
        <div style="display: flex; align-items: center; gap: 0.85rem;">
          <div style="width: 38px; height: 38px; border-radius: 8px; background: #1d68f0; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; font-weight: 800;">
            
          </div>
          <div>
            <div style="font-size: 1.05rem; font-weight: 800; color: #ffffff; display: flex; align-items: center; gap: 0.5rem;">
              <span>${docTitle}</span>
              <span style="font-family: monospace; color: #60a5fa; font-size: 0.95rem;">${docNo}</span>
            </div>
            <div style="font-size: 0.75rem; color: #94a3b8;">
              Issued to: <b style="color: #e2e8f0;">${custName}</b> • ${s.companyName || 'NINTAVUR CHESS UNION'}
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
          <button id="public-print-btn" style="background: #2563eb; color: #ffffff; border: none; padding: 0.6rem 1.25rem; border-radius: 8px; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; box-shadow: 0 2px 8px rgba(37,99,235,0.35);">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            <span>Print / Save PDF</span>
          </button>

          <a href="https://api.whatsapp.com/send?phone=${cleanPhoneNumber(resolveWhatsAppTargetPhone(s.phone || '', store))}&text=${encodeURIComponent('Hello ' + (s.companyName || 'NINTAVUR CHESS UNION') + ', I am inquiring regarding ' + docNo)}" target="_blank" rel="noopener noreferrer" style="background: #25D366; color: #ffffff; text-decoration: none; padding: 0.6rem 1.1rem; border-radius: 8px; font-weight: 700; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 8px rgba(37,211,102,0.35);">
            <span>WhatsApp Support</span>
          </a>
        </div>
      </header>

      <!-- Main Paper Viewport -->
      <main style="flex: 1; padding: 1.5rem 1rem; display: flex; justify-content: center; align-items: flex-start; overflow-x: auto;">
        <div id="public-bill-sheet-wrapper" style="box-shadow: 0 15px 35px rgba(0,0,0,0.45); border-radius: 4px; overflow: hidden; background: #ffffff;">
          ${renderExactExcelInvoice(resolvedDoc, store, { isQuotation })}
        </div>
      </main>

      <footer style="background: #0b1428; color: #64748b; text-align: center; padding: 1rem; font-size: 0.78rem; border-top: 1px solid #1e293b;">
        Officially verified commercial document generated by <b>${s.companyName || 'NINTAVUR CHESS UNION'}</b>. All rights reserved.
      </footer>

    </div>
  `;

  const printBtn = container.querySelector('#public-print-btn');
  if (printBtn) {
    printBtn.onclick = () => {
      executePrint(resolvedDoc, store, { isQuotation });
    };
  }

  // Auto-scale for mobile screens
  const applyMobileFit = () => {
    const sheet = container.querySelector('#public-bill-sheet-wrapper');
    if (!sheet) return;
    const availWidth = window.innerWidth - 24;
    const targetWidth = 794; // A4 standard width
    if (availWidth < targetWidth) {
      const scale = Math.max(0.35, availWidth / targetWidth);
      sheet.style.transform = `scale(${scale})`;
      sheet.style.transformOrigin = 'top center';
      const approxHeight = targetWidth * 1.414;
      sheet.style.marginBottom = `-${Math.round((1 - scale) * approxHeight)}px`;
    } else {
      sheet.style.transform = 'none';
      sheet.style.marginBottom = '0';
    }
  };

  const handleMobileResize = () => {
    if (!sheet.isConnected) {
      window.removeEventListener('resize', handleMobileResize);
      return;
    }
    applyMobileFit();
  };
  applyMobileFit();
  window.addEventListener('resize', handleMobileResize);
}
