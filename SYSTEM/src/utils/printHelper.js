// ==========================================================================
// CCTV STOCK SYSTEM - ROBUST PRINT ENGINE & REPORT GENERATOR
// ==========================================================================

import { formatCurrency, formatDate } from './helpers.js';

/**
 * Universally prints an HTML document using a hidden iframe.
 * Avoids popup blocker blocks, blank window hangs, and keeps full CSS fidelity.
 */
export function printHtmlDocument(title, htmlContent, extraStyles = '') {
  let frame = document.getElementById('app-print-iframe');
  if (frame) {
    try { frame.remove(); } catch (_) {}
  }
  frame = document.createElement('iframe');
  frame.id = 'app-print-iframe';
  frame.name = 'app-print-iframe';
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.style.visibility = 'hidden';
  document.body.appendChild(frame);

  const doc = frame.contentDocument || frame.contentWindow.document;

  const isMac = typeof navigator !== 'undefined' && (
    /Mac|iPod|iPhone|iPad/.test(navigator.platform || '') ||
    /Macintosh|Mac OS X/.test(navigator.userAgent || '')
  );

  const isFlowDocument = typeof htmlContent === 'string' && htmlContent.includes('invoice-flow-sheet');
  const isBetaDocument = typeof htmlContent === 'string' && htmlContent.includes('beta-invoice-sheet');
  const defaultPageMargin = (isFlowDocument || isBetaDocument) ? '0 !important' : '4mm';

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html class="${isMac ? 'is-mac-os' : ''}">
      <head>
        <meta charset="utf-8">
        <title>${title || 'Print Document'}</title>
        <!-- High-fidelity Google Fonts with explicit bold weights for macOS & Windows parity -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Outfit:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #000000;
            background: #ffffff;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            -webkit-font-smoothing: subpixel-antialiased !important;
            -moz-osx-font-smoothing: auto !important;
            text-rendering: optimizeLegibility !important;
            font-synthesis: weight style !important;
            padding: 0;
            margin: 0;
          }
          /* Cross-platform bold weight enhancement for Apple Quartz / macOS print spooler */
          b, strong, th, .fw-bold, [style*="font-weight: 700"], [style*="font-weight:700"], [style*="font-weight: 800"], [style*="font-weight:800"], [style*="font-weight: 900"], [style*="font-weight:900"], [style*="font-weight: bold"], [style*="font-weight:bold"] {
            font-weight: 900 !important;
            -webkit-font-smoothing: subpixel-antialiased !important;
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
          @page {
            size: A4 portrait;
            margin: ${defaultPageMargin};
          }
          @media print {
            body {
              padding: 0 !important;
              margin: 0 !important;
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
          }
          /* Strict font isolation for Canva Beta A4 canvas sheets */
          .beta-invoice-sheet,
          .beta-invoice-sheet * {
            -webkit-text-stroke: 0 !important;
            text-shadow: none !important;
            box-sizing: border-box !important;
          }
          .beta-invoice-sheet b,
          .beta-invoice-sheet strong,
          .beta-invoice-sheet th,
          .beta-invoice-sheet [style*="font-weight: 700"],
          .beta-invoice-sheet [style*="font-weight:700"] {
            font-weight: 700 !important;
          }

          ${extraStyles}
        </style>
      </head>
      <body>
        ${htmlContent}
      </body>
    </html>
  `);
  doc.close();

  const cleanupFrame = () => {
    try {
      const el = document.getElementById('app-print-iframe');
      if (el && el.parentNode) el.remove();
    } catch (_) {}
  };

  const doPrint = () => {
    try {
      const sheets = doc.querySelectorAll('.invoice-page-sheet');
      if (sheets && sheets.length > 0) {
        sheets.forEach(sh => {
          if (sh.classList.contains('beta-invoice-sheet') || sh.classList.contains('invoice-flow-sheet')) {
            sh.style.transform = 'none';
            sh.style.zoom = '1';
            sh.style.margin = '0 auto';
            return;
          }
          sh.style.transform = 'none';
          sh.style.transformOrigin = 'top center';
          const actualH = sh.scrollHeight;
          const targetMaxH = 1045;
          if (actualH > targetMaxH) {
            const scale = targetMaxH / actualH;
            sh.style.transform = `scale(${scale.toFixed(3)})`;
          }
        });
      } else {
        const sheet = doc.getElementById('print-sheet-actual');
        if (sheet) {
          if (sheet.classList.contains('beta-invoice-sheet') || sheet.classList.contains('invoice-flow-sheet')) {
            sheet.style.transform = 'none';
            sheet.style.zoom = '1';
            sheet.style.margin = '0 auto';
          } else {
            const targetMaxH = 1045;
            sheet.style.transform = 'none';
            sheet.style.transformOrigin = 'top center';
            const actualH = sheet.scrollHeight;
            if (actualH > targetMaxH) {
              const scale = targetMaxH / actualH;
              sheet.style.transform = `scale(${scale.toFixed(3)})`;
            }
          }
        }
      }

      // Automatically clean up iframe once print dialog finishes or closes
      try {
        if (frame.contentWindow) {
          frame.contentWindow.addEventListener('afterprint', cleanupFrame, { once: true });
        }
      } catch (_) {}

      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch (err) {
      console.warn('Iframe print error, falling back to window.print():', err);
      window.print();
    } finally {
      // Safety auto-cleanup after 60s
      setTimeout(cleanupFrame, 60000);
    }
  };

  const triggerSafePrint = async () => {
    try {
      if (doc.fonts && doc.fonts.ready) {
        // Race with 250ms limit so font loading does not expire the Chromium user-activation token
        await Promise.race([
          doc.fonts.ready,
          new Promise(r => setTimeout(r, 250))
        ]);
      }
    } catch (e) {}
    doPrint();
  };

  // Ensure all images and fonts are loaded before printing; fast path preserves 1-click user gesture
  const images = doc.images;
  if (!images || images.length === 0) {
    // Fast path: immediate dispatch retains active user gesture on 1st click
    setTimeout(triggerSafePrint, 10);
  } else {
    let loaded = 0;
    const total = images.length;
    let hasTriggered = false;
    const onImgDone = () => {
      loaded++;
      if (loaded >= total && !hasTriggered) {
        hasTriggered = true;
        setTimeout(triggerSafePrint, 10);
      }
    };
    for (let i = 0; i < total; i++) {
      if (images[i].complete) {
        loaded++;
      } else {
        images[i].onload = onImgDone;
        images[i].onerror = onImgDone;
      }
    }
    if (loaded >= total && !hasTriggered) {
      hasTriggered = true;
      setTimeout(triggerSafePrint, 10);
    } else {
      // Fast fallback timeout (max 400ms) to ensure user gesture does not expire
      setTimeout(() => {
        if (!hasTriggered) {
          hasTriggered = true;
          triggerSafePrint();
        }
      }, 400);
    }
  }
}

/**
 * Export a document as a PDF file — DIRECT DOWNLOAD, no print dialog.
 * Uses html2canvas + jsPDF to capture and save the invoice/quotation.
 *
 * @param {string} title       - Filename (without .pdf)
 * @param {string} htmlContent - Full invoice HTML markup
 * @param {string} extraStyles - Additional CSS
 * @param {string} paperSize   - a4_portrait | a4_landscape | a5_portrait | a5_landscape | letter_portrait | letter_landscape | pos_80mm
 */
export async function exportAsPdf(title, htmlContent, extraStyles = '', paperSize = 'a4_portrait') {
  // 1. Spinner overlay
  const overlay = document.createElement('div');
  overlay.id = 'pdf-loading-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(11,20,40,0.72);backdrop-filter:blur(4px);display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:99999999;gap:16px;';
  overlay.innerHTML = '<div style="width:52px;height:52px;border:4px solid rgba(255,255,255,0.15);border-top:4px solid #10b981;border-radius:50%;animation:spinPdf 0.75s linear infinite;"></div><div style="color:#fff;font-family:Inter,Arial,sans-serif;font-size:1rem;font-weight:700;">Generating High-Res PDF\u2026</div><div style="color:#94a3b8;font-family:Inter,Arial,sans-serif;font-size:0.8rem;">Rendering vector layout & styles</div><style>@keyframes spinPdf{to{transform:rotate(360deg);}}</style>';
  document.body.appendChild(overlay);

  try {
    const { default: jsPDF } = await import('jspdf');
    const { default: html2canvas } = await import('html2canvas');

    // 2. Paper config (mm dimensions + render px width)
    const paperConfig = {
      a4_portrait: { orientation: 'p', format: 'a4', w: 210, h: 297, pxW: 794, maxH: 1045 },
      a4_landscape: { orientation: 'l', format: 'a4', w: 297, h: 210, pxW: 1123, maxH: 740 },
      a5_portrait: { orientation: 'p', format: 'a5', w: 148, h: 210, pxW: 559, maxH: 740 },
      a5_landscape: { orientation: 'l', format: 'a5', w: 210, h: 148, pxW: 794, maxH: 520 },
      letter_portrait: { orientation: 'p', format: 'letter', w: 216, h: 279, pxW: 816, maxH: 980 },
      letter_landscape: { orientation: 'l', format: 'letter', w: 279, h: 216, pxW: 1056, maxH: 760 },
      pos_80mm: { orientation: 'p', format: [80, 200], w: 80, h: 200, pxW: 302, maxH: 1200 },
    };
    const cfg = paperConfig[paperSize] || paperConfig['a4_portrait'];

    // 3. Staging container in the active layout tree (avoids detached font & box model errors)
    const container = document.createElement('div');
    container.style.cssText = `position:fixed;left:0;top:0;width:${cfg.pxW}px;background:#ffffff;z-index:-9999;opacity:0.001;pointer-events:none;overflow:visible;`;
    container.innerHTML = `
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; background: #ffffff; color: #000000; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        .invoice-page-sheet, #print-sheet-actual {
          width: 100% !important;
          background: #ffffff !important;
          border: none !important;
          box-shadow: none !important;
          box-sizing: border-box !important;
        }
        ${extraStyles}
      </style>
      ${htmlContent}
    `;
    document.body.appendChild(container);

    // 4. Wait for images
    const imgs = Array.from(container.querySelectorAll('img'));
    if (imgs.length > 0) {
      await Promise.all(imgs.map(img =>
        img.complete ? Promise.resolve() :
          new Promise(res => { img.onload = res; img.onerror = res; })
      ));
    }
    await new Promise(res => setTimeout(res, 250));

    // 5. Find page sheets & apply auto-scaling
    let sheets = Array.from(container.querySelectorAll('.invoice-page-sheet'));
    if (sheets.length === 0) {
      sheets = [container.querySelector('#print-sheet-actual') || container];
    }

    sheets.forEach(sh => {
      sh.style.transform = 'none';
      sh.style.transformOrigin = 'top center';
      if (sh.classList.contains('beta-invoice-sheet')) {
        sh.style.margin = '0 auto';
        return;
      }
      const actualH = sh.scrollHeight;
      const targetMaxH = cfg.maxH || 1045;
      if (actualH > targetMaxH) {
        const scale = targetMaxH / actualH;
        sh.style.transform = `scale(${scale.toFixed(3)})`;
      }
    });

    // 6. Build PDF page by page with high-res scale
    const pdf = new jsPDF({ orientation: cfg.orientation, unit: 'mm', format: cfg.format });
    const renderScale = 2.5;

    for (let i = 0; i < sheets.length; i++) {
      if (i > 0) pdf.addPage(cfg.format, cfg.orientation);
      const canvas = await html2canvas(sheets[i], {
        scale: renderScale,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: cfg.pxW,
        windowWidth: cfg.pxW
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      const imgW = cfg.w;
      const imgH = (canvas.height / canvas.width) * cfg.w;
      pdf.addImage(imgData, 'JPEG', 0, 0, imgW, Math.min(imgH, cfg.h));

      // Explicitly free canvas memory immediately to prevent Chromium Out-Of-Memory
      try {
        canvas.width = 0;
        canvas.height = 0;
        if (canvas.remove) canvas.remove();
      } catch (_) {}
    }

    // 7. Save — triggers direct browser download
    const safeTitle = (title || 'Document').replace(/[^\w\s\-_.]/g, '_');
    pdf.save(safeTitle + '.pdf');

    container.remove();
    overlay.remove();

    // Success toast
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#065f46;color:#ecfdf5;padding:12px 22px;border-radius:10px;font-family:Inter,Arial,sans-serif;font-size:0.88rem;font-weight:700;box-shadow:0 8px 32px rgba(0,0,0,0.35);z-index:9999999;display:flex;align-items:center;gap:10px;border:1px solid #10b981;animation:slideUpFade 0.3s ease;';
    toast.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg><span>PDF saved \u2014 check your Downloads folder!</span>';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);

  } catch (err) {
    console.error('[PDF Export] Failed:', err);
    overlay.remove();
    const errToast = document.createElement('div');
    errToast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#7f1d1d;color:#fef2f2;padding:12px 22px;border-radius:10px;font-family:Inter,Arial,sans-serif;font-size:0.88rem;font-weight:700;box-shadow:0 8px 32px rgba(0,0,0,0.35);z-index:9999999;';
    errToast.textContent = 'PDF export failed: ' + (err.message || 'Unknown error');
    document.body.appendChild(errToast);
    setTimeout(() => errToast.remove(), 6000);
  }
}

/**
 * Exports a multi-page white-background A4 report directly to PDF using html2canvas + jsPDF,
 * slicing tall reports cleanly across multiple A4 pages without shrinking text.
 */
export async function exportReportAsPdf(title, htmlContent, { orientation = 'portrait', extraStyles = '' } = {}) {
  const overlay = document.createElement('div');
  overlay.id = 'pdf-loading-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(11,20,40,0.72);backdrop-filter:blur(4px);display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:99999999;gap:16px;';
  overlay.innerHTML = '<div style="width:48px;height:48px;border:4px solid rgba(255,255,255,0.18);border-top:4px solid #10b981;border-radius:50%;animation:spinPdf 0.75s linear infinite;"></div><div style="color:#fff;font-family:Inter,Arial,sans-serif;font-size:1rem;font-weight:700;">Exporting NCU PDF Report\u2026</div><div style="color:#94a3b8;font-family:Inter,Arial,sans-serif;font-size:0.8rem;">Formatting all sections on white A4 pages</div><style>@keyframes spinPdf{to{transform:rotate(360deg);}}</style>';
  document.body.appendChild(overlay);

  let container = null;
  try {
    const { default: jsPDF } = await import('jspdf');
    const { default: html2canvas } = await import('html2canvas');

    const isLand = orientation === 'landscape';
    const wMm = isLand ? 297 : 210;
    const hMm = isLand ? 210 : 297;
    const marginMm = 8;
    const contentWMm = wMm - marginMm * 2;
    const contentHMm = hMm - marginMm * 2;
    const pxW = isLand ? 1120 : 794;

    container = document.createElement('div');
    container.style.cssText = `position:fixed;left:0;top:0;width:${pxW}px;background:#ffffff;color:#0f172a;z-index:-9999;opacity:0.001;pointer-events:none;overflow:visible;`;
    container.innerHTML = `
      <style>
        * { box-sizing: border-box; }
        .ncu-pdf-root { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; background: #ffffff; color: #0f172a; padding: 18px 22px; width: ${pxW}px; }
        .ncu-pdf-root table { border-collapse: collapse; width: 100%; }
        .ncu-pdf-root th, .ncu-pdf-root td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-size: 11px; color: #0f172a; }
        .ncu-pdf-root th { background: #f1f5f9; font-weight: 700; color: #0f172a; }
        ${extraStyles}
      </style>
      <div class="ncu-pdf-root">${htmlContent}</div>
    `;
    document.body.appendChild(container);

    const imgs = Array.from(container.querySelectorAll('img'));
    if (imgs.length > 0) {
      await Promise.all(imgs.map(img =>
        img.complete ? Promise.resolve() : new Promise(res => { img.onload = res; img.onerror = res; })
      ));
    }
    await new Promise(res => setTimeout(res, 180));

    const rootEl = container.querySelector('.ncu-pdf-root') || container;
    const canvas = await html2canvas(rootEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: pxW,
      windowWidth: pxW
    });

    const pdf = new jsPDF({ orientation: isLand ? 'l' : 'p', unit: 'mm', format: 'a4' });
    const pxPerMm = canvas.width / contentWMm;
    const slicePxH = Math.max(100, Math.floor(contentHMm * pxPerMm));
    let yOffset = 0;
    let pageIdx = 0;

    while (yOffset < canvas.height) {
      if (pageIdx > 0) pdf.addPage('a4', isLand ? 'l' : 'p');
      const curSliceH = Math.min(slicePxH, canvas.height - yOffset);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = curSliceH;
      const pctx = pageCanvas.getContext('2d');
      pctx.fillStyle = '#ffffff';
      pctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
      pctx.drawImage(canvas, 0, yOffset, canvas.width, curSliceH, 0, 0, canvas.width, curSliceH);

      const pageImg = pageCanvas.toDataURL('image/jpeg', 0.94);
      const drawHMm = curSliceH / pxPerMm;
      pdf.addImage(pageImg, 'JPEG', marginMm, marginMm, contentWMm, drawHMm);
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`Nintavur Chess Union · Page ${pageIdx + 1}`, wMm - marginMm - 36, hMm - 3.5);

      try {
        pageCanvas.width = 0;
        pageCanvas.height = 0;
      } catch (_) {}
      yOffset += curSliceH;
      pageIdx++;
    }

    try {
      canvas.width = 0;
      canvas.height = 0;
    } catch (_) {}

    const safeTitle = String(title || 'NCU_Report').replace(/[^\w\s\-_.]/g, '_');
    pdf.save(`${safeTitle}.pdf`);

    container.remove();
    overlay.remove();

    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#065f46;color:#ecfdf5;padding:12px 22px;border-radius:10px;font-family:Inter,Arial,sans-serif;font-size:0.88rem;font-weight:700;box-shadow:0 8px 32px rgba(0,0,0,0.35);z-index:9999999;display:flex;align-items:center;gap:10px;border:1px solid #10b981;';
    toast.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg><span>PDF report downloaded — check your Downloads folder!</span>';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
    return true;
  } catch (err) {
    console.error('[Multi-page PDF Export] Failed:', err);
    try { container?.remove(); } catch (_) {}
    overlay.remove();
    const errToast = document.createElement('div');
    errToast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#7f1d1d;color:#fef2f2;padding:12px 22px;border-radius:10px;font-family:Inter,Arial,sans-serif;font-size:0.88rem;font-weight:700;box-shadow:0 8px 32px rgba(0,0,0,0.35);z-index:9999999;';
    errToast.textContent = 'PDF export failed: ' + (err.message || 'Unknown error');
    document.body.appendChild(errToast);
    setTimeout(() => errToast.remove(), 6000);
    return false;
  }
}


/**
 * Opens a clean Report Modal Preview with direct "Print / Save PDF" and "Close" controls.
 */

export function openReportModal(title, htmlContent, printTitle) {
  const existing = document.getElementById('report-modal-wrapper');
  if (existing) existing.remove();

  const modalWrapper = document.createElement('div');
  modalWrapper.id = 'report-modal-wrapper';
  modalWrapper.className = 'modal-backdrop';
  modalWrapper.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(11, 20, 40, 0.75);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100000;
    padding: 1rem;
  `;

  modalWrapper.innerHTML = `
    <div class="modal-content" style="width: 100%; max-width: 920px; max-height: 94vh; background: #ffffff; color: #000000; border-radius: 12px; box-shadow: 0 25px 50px rgba(0,0,0,0.35); display: flex; flex-direction: column; overflow: hidden;">
      
      <!-- Header -->
      <div style="background: #0b1428; color: #ffffff; padding: 0.85rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; border-bottom: 1px solid rgba(255,255,255,0.12);">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>
          <h3 style="font-size: 1.05rem; font-weight: 800; margin: 0; color: #ffffff;">${title}</h3>
        </div>
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <button id="modal-report-print-btn" class="erp-btn erp-btn-primary" style="gap: 0.4rem; padding: 0.45rem 1.15rem; font-size: 0.82rem; font-weight: 700;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            Print / Save PDF
          </button>
          <button id="close-report-modal-btn" style="background: none; border: none; color: #94a3b8; font-size: 1.35rem; cursor: pointer; padding: 2px 6px;" title="Close">Close</button>
        </div>
      </div>

      <!-- Document Sheet Preview Container -->
      <div style="background: #64748b; padding: 1.5rem; overflow-y: auto; flex: 1; display: flex; justify-content: center;">
        <div style="box-shadow: 0 10px 30px rgba(0,0,0,0.25);">
          ${htmlContent}
        </div>
      </div>

    </div>
  `;

  document.body.appendChild(modalWrapper);

  modalWrapper.querySelector('#close-report-modal-btn').onclick = () => modalWrapper.remove();
  modalWrapper.querySelector('#modal-report-print-btn').onclick = () => {
    printHtmlDocument(printTitle || title, htmlContent);
  };
}

/**
 * Generates an authentic Stock Valuation Audit Sheet HTML
 */
export function generateStockValuationReportHtml(store) {
  const s = store.settings;
  const products = store.products || [];
  const curr = s.currencySymbol || 'Rs.';

  const totalCostValuation = products.reduce((acc, p) => acc + ((p.costPrice || p.sellingPrice * 0.75) * p.stock), 0);
  const totalRetailValuation = products.reduce((acc, p) => acc + (p.sellingPrice * p.stock), 0);
  const totalUnits = products.reduce((acc, p) => acc + p.stock, 0);
  const lowStockCount = products.filter(p => p.stock <= p.minStockAlert).length;
  const projectedMargin = totalRetailValuation - totalCostValuation;

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  return `
    <div style="width: 780px; background: #ffffff; color: #000000; padding: 24px; font-family: Arial, sans-serif; font-size: 11px; line-height: 1.3; border: 1px solid #1e293b;">
      
      <!-- Top Header -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; border-bottom: 2px solid #0b1428; padding-bottom: 0.65rem;">
        <div style="display: flex; gap: 0.85rem; align-items: flex-start;">
          <img src="${s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png'}" alt="Logo" style="width: 58px; height: auto; object-fit: contain; flex-shrink: 0;" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: #0b1428; letter-spacing: -0.02em;">
              ${s.companyName || s.compName || 'NINTAVUR CHESS UNION'}
            </div>
            <div style="font-size: 8px; font-weight: 700; color: #1d68f0; text-transform: uppercase;">
              ${(s.regNo || s.companyRegNumber) ? `REG NO: &nbsp; ${s.regNo || s.companyRegNumber} &nbsp;|&nbsp; ` : ''}STOCK & INVENTORY AUDIT
            </div>
            <div style="font-size: 8px; color: #475569; margin-top: 1px;">
              ${s.address || s.companyAddress || ''}<br/>
              ${(s.phone || s.companyPhone) ? `Tel: ${s.phone || s.companyPhone}` : ''} ${(s.branches || s.companyBranches) ? `&nbsp;|&nbsp; ${s.branches || s.companyBranches}` : ''}
            </div>
          </div>
        </div>

        <div style="text-align: right;">
          <div style="display: inline-block; background: #0b1428; color: #ffffff; padding: 3px 10px; font-size: 10px; font-weight: 900; letter-spacing: 0.05em; border-radius: 3px; margin-bottom: 4px;">
            INVENTORY VALUATION SHEET
          </div>
          <div style="font-size: 9px; font-weight: 700;">AUDIT DATE: <span style="font-family: monospace;">${dateStr} ${timeStr}</span></div>
          <div style="font-size: 8.5px; color: #475569;">AUDITOR: <b>Admin (Stock Controller)</b></div>
        </div>
      </div>

      <!-- KPI Summary Boxes -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 1rem;">
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Total Catalog SKUs</div>
          <div style="font-size: 13px; font-weight: 900; color: #0b1428; font-family: monospace;">${products.length} SKUs</div>
          <div style="font-size: 7.5px; color: #10b981; font-weight: 600;">${totalUnits} units total</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Cost Valuation</div>
          <div style="font-size: 13px; font-weight: 900; color: #0b1428; font-family: monospace;">${curr} ${Math.round(totalCostValuation).toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #64748b;">Inventory investment basis</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Retail Valuation (MSRP)</div>
          <div style="font-size: 13px; font-weight: 900; color: #1d68f0; font-family: monospace;">${curr} ${totalRetailValuation.toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #10b981; font-weight: 600;">Est. Margin: ${curr} ${Math.round(projectedMargin).toLocaleString()}</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #fef2f2; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #b91c1c; font-weight: 700; text-transform: uppercase;">Low Stock Warnings</div>
          <div style="font-size: 13px; font-weight: 900; color: #ef4444; font-family: monospace;">${lowStockCount} Items</div>
          <div style="font-size: 7.5px; color: #b91c1c;">Requires supplier reorder</div>
        </div>
      </div>

      <!-- Inventory Table -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: 8.5px;">
        <thead>
          <tr style="background: #0b1428; color: #ffffff;">
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 25px; text-align: center;">NO</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 65px;">SKU</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428;">ITEM / HARDWARE DESCRIPTION</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 75px;">CATEGORY</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 75px;">SUPPLIER</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: center; width: 45px;">STOCK</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 70px;">COST (LKR)</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 75px;">SELLING (LKR)</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 85px;">TOTAL VALUE</th>
          </tr>
        </thead>
        <tbody>
          ${products.map((p, idx) => {
    const cost = p.costPrice || Math.round(p.sellingPrice * 0.75);
    const val = p.sellingPrice * p.stock;
    const isLow = p.stock <= p.minStockAlert;
    return `
              <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background: #f8fafc;' : ''}">
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center;">${idx + 1}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; font-family: monospace; font-weight: 700;">${p.sku || '-'}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; font-weight: 600;">
                  ${p.name}
                  ${isLow ? '<span style="color: #ef4444; font-weight: 800; font-size: 7.5px; margin-left: 4px;">[LOW STOCK]</span>' : ''}
                </td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; color: #475569;">${p.category || '-'}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; color: #475569;">${p.supplier || 'Hikvision Ltd.'}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 800; color: ${isLow ? '#ef4444' : '#0f172a'};">${p.stock}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace;">${cost.toLocaleString()}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace;">${p.sellingPrice.toLocaleString()}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; font-weight: 700;">${val.toLocaleString()}</td>
              </tr>
            `;
  }).join('')}
        </tbody>
        <tfoot>
          <tr style="background: #f1f5f9; font-weight: 800; border-top: 2px solid #0b1428;">
            <td colspan="5" style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right;">GRAND TOTALS:</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; font-family: monospace;">${totalUnits}</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace;">${curr} ${Math.round(totalCostValuation).toLocaleString()}</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace;">-</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: #1d68f0;">${curr} ${totalRetailValuation.toLocaleString()}</td>
          </tr>
        </tfoot>
      </table>

      <!-- Sign off & Stamp -->
      <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 0.75rem; border-top: 1px solid #cbd5e1;">
        <div style="font-size: 8px; color: #475569; max-width: 400px;">
          <b>AUDIT STATEMENT:</b> This inventory valuation is generated from real-time stock balances recorded in NINTAVUR CHESS UNION ERP. All active SKUs reflect verified on-premise hardware count.
        </div>
        <div style="text-align: center; position: relative; width: 150px;">
          <div style="height: 38px;"></div>
          <div style="border-top: 1px dashed #334155; font-size: 8px; color: #334155; margin-top: 2px;">
            <b>Authorized Inventory Auditor</b><br/>
            Nintavur Chess Union
          </div>
        </div>
      </div>

    </div>
  `;
}

/**
 * Generates an authentic Supplier Reorder Purchase Sheet HTML
 */
export function generateSupplierReorderReportHtml(store) {
  const s = store.settings;
  const products = store.products || [];
  const lowStockItems = products.filter(p => p.stock <= p.minStockAlert);
  const curr = s.currencySymbol || 'Rs.';

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

  // Calculate estimated reorder cost
  let totalReorderCost = 0;
  lowStockItems.forEach(p => {
    const cost = p.costPrice || Math.round(p.sellingPrice * 0.75);
    const needed = Math.max(10, (p.minStockAlert * 2) - p.stock);
    totalReorderCost += (cost * needed);
  });

  return `
    <div style="width: 780px; background: #ffffff; color: #000000; padding: 24px; font-family: Arial, sans-serif; font-size: 11px; line-height: 1.3; border: 1px solid #1e293b;">
      
      <!-- Top Header -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; border-bottom: 2px solid #b91c1c; padding-bottom: 0.65rem;">
        <div style="display: flex; gap: 0.85rem; align-items: flex-start;">
          <img src="${s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png'}" alt="Logo" style="width: 58px; height: auto; object-fit: contain; flex-shrink: 0;" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: #0b1428; letter-spacing: -0.02em;">
              ${s.companyName || s.compName || 'NINTAVUR CHESS UNION'}
            </div>
            <div style="font-size: 8px; font-weight: 700; color: #b91c1c; text-transform: uppercase;">
              SUPPLIER REORDER PURCHASE ORDER & DEFICIT SHEET
            </div>
            <div style="font-size: 8px; color: #475569; margin-top: 1px;">
              ${s.address || s.companyAddress || ''}<br/>
              ${(s.phone || s.companyPhone) ? `Tel: ${s.phone || s.companyPhone}` : ''} ${(s.branches || s.companyBranches) ? `&nbsp;|&nbsp; ${s.branches || s.companyBranches}` : ''}
            </div>
          </div>
        </div>

        <div style="text-align: right;">
          <div style="display: inline-block; background: #b91c1c; color: #ffffff; padding: 3px 10px; font-size: 10px; font-weight: 900; letter-spacing: 0.05em; border-radius: 3px; margin-bottom: 4px;">
            URGENT REORDER LIST
          </div>
          <div style="font-size: 9px; font-weight: 700;">REQUEST DATE: <span style="font-family: monospace;">${dateStr}</span></div>
          <div style="font-size: 8.5px; color: #b91c1c; font-weight: 700;">PRIORITY: HIGH / IMMEDIATE</div>
        </div>
      </div>

      <!-- Financial & Quantity Callout -->
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 1rem;">
        <div style="border: 1px solid #fecaca; background: #fef2f2; padding: 8px 10px; border-radius: 4px;">
          <div style="font-size: 8px; color: #b91c1c; font-weight: 700; text-transform: uppercase;">Items Under Threshold</div>
          <div style="font-size: 16px; font-weight: 900; color: #ef4444; font-family: monospace;">${lowStockItems.length} Products</div>
          <div style="font-size: 8px; color: #64748b;">Critical stock deficit alert</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 8px 10px; border-radius: 4px;">
          <div style="font-size: 8px; color: #64748b; font-weight: 700; text-transform: uppercase;">Est. Replenishment Capital</div>
          <div style="font-size: 16px; font-weight: 900; color: #0b1428; font-family: monospace;">${curr} ${Math.round(totalReorderCost).toLocaleString()}</div>
          <div style="font-size: 8px; color: #10b981; font-weight: 600;">Based on supplier cost rates</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 8px 10px; border-radius: 4px;">
          <div style="font-size: 8px; color: #64748b; font-weight: 700; text-transform: uppercase;">Primary Vendors</div>
          <div style="font-size: 13px; font-weight: 900; color: #1d68f0; font-family: monospace;">Hikvision / Dahua</div>
          <div style="font-size: 8px; color: #64748b;">Authorized CCTV Distribution</div>
        </div>
      </div>

      <!-- Reorder Table -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: 8.5px;">
        <thead>
          <tr style="background: #b91c1c; color: #ffffff;">
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; width: 25px; text-align: center;">NO</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; width: 70px;">SKU</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c;">ITEM DESCRIPTION</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; width: 80px;">PRIMARY SUPPLIER</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; text-align: center; width: 50px;">IN STOCK</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; text-align: center; width: 50px;">MIN ALERT</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; text-align: center; width: 65px; background: #991b1b;">ORDER QTY</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; text-align: right; width: 75px;">EST. COST</th>
            <th style="padding: 5px 6px; border: 1px solid #b91c1c; text-align: right; width: 85px;">EST. TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${lowStockItems.length === 0 ? `
            <tr>
              <td colspan="9" style="padding: 1.5rem; text-align: center; color: #10b981; font-weight: 700; border: 1px solid #cbd5e1;">
                All inventory levels are healthy! No items currently fall below minimum safety stock alerts.
              </td>
            </tr>
          ` : lowStockItems.map((p, idx) => {
    const cost = p.costPrice || Math.round(p.sellingPrice * 0.75);
    const needed = Math.max(10, (p.minStockAlert * 2) - p.stock);
    const total = cost * needed;
    return `
              <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background: #fef2f2;' : ''}">
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center;">${idx + 1}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; font-family: monospace; font-weight: 700;">${p.sku || '-'}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; font-weight: 700; color: #0f172a;">${p.name}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; color: #475569;">${p.supplier || 'Hikvision Ltd.'}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 900; color: #ef4444;">${p.stock}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; color: #64748b;">${p.minStockAlert}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 900; background: #fff1f2; color: #b91c1c;">+${needed}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace;">${cost.toLocaleString()}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; font-weight: 800; color: #b91c1c;">${total.toLocaleString()}</td>
              </tr>
            `;
  }).join('')}
        </tbody>
        ${lowStockItems.length > 0 ? `
          <tfoot>
            <tr style="background: #f1f5f9; font-weight: 800; border-top: 2px solid #b91c1c;">
              <td colspan="6" style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right;">TOTAL ESTIMATED REORDER BUDGET:</td>
              <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; font-family: monospace;">${lowStockItems.reduce((sum, p) => sum + Math.max(10, (p.minStockAlert * 2) - p.stock), 0)}</td>
              <td style="padding: 5px 6px; border: 1px solid #cbd5e1;"></td>
              <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: #b91c1c; font-size: 10px;">${curr} ${Math.round(totalReorderCost).toLocaleString()}</td>
            </tr>
          </tfoot>
        ` : ''}
      </table>

      <!-- Sign off & Stamp -->
      <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 0.75rem; border-top: 1px solid #cbd5e1;">
        <div style="font-size: 8px; color: #475569; max-width: 400px;">
          <b>PURCHASE ORDER INSTRUCTIONS:</b> Please issue Purchase Orders (PO) to corresponding authorized CCTV distributor reps. Deliveries must include verified serial number manifests.
        </div>
        <div style="text-align: center; position: relative; width: 150px;">
          <div style="height: 38px;"></div>
          <div style="border-top: 1px dashed #334155; font-size: 8px; color: #334155; margin-top: 2px;">
            <b>Procurement Officer</b><br/>
            Nintavur Chess Union
          </div>
        </div>
      </div>

    </div>
  `;
}

/**
 * Generates an authentic Sales & Revenue Audit Sheet HTML
 */
export function generateSalesAuditReportHtml(store) {
  const s = store.settings;
  const orders = store.orders || [];
  const curr = s.currencySymbol || 'Rs.';

  const totalSettled = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
  const totalAdvance = orders.reduce((sum, o) => sum + Number(o.advancePayment || 0), 0);
  const totalBalanceDue = orders.reduce((sum, o) => sum + (o.balancePayment || 0), 0);
  const totalDiscounts = orders.reduce((sum, o) => sum + (o.totalDiscount || 0), 0);

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return `
    <div style="width: 780px; background: #ffffff; color: #000000; padding: 24px; font-family: Arial, sans-serif; font-size: 11px; line-height: 1.3; border: 1px solid #1e293b;">
      
      <!-- Top Header -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; border-bottom: 2px solid #0b1428; padding-bottom: 0.65rem;">
        <div style="display: flex; gap: 0.85rem; align-items: flex-start;">
          <img src="${s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png'}" alt="Logo" style="width: 58px; height: auto; object-fit: contain; flex-shrink: 0;" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: #0b1428; letter-spacing: -0.02em;">
              ${s.companyName || s.compName || 'NINTAVUR CHESS UNION'}
            </div>
            <div style="font-size: 8px; font-weight: 700; color: #1d68f0; text-transform: uppercase;">
              ${(s.regNo || s.companyRegNumber) ? `REG NO: &nbsp; ${s.regNo || s.companyRegNumber} &nbsp;|&nbsp; ` : ''}OFFICIAL SALES & INVOICE AUDIT LEDGER
            </div>
            <div style="font-size: 8px; color: #475569; margin-top: 1px;">
              ${s.address || s.companyAddress || ''}<br/>
              ${(s.phone || s.companyPhone) ? `Tel: ${s.phone || s.companyPhone}` : ''} ${(s.branches || s.companyBranches) ? `&nbsp;|&nbsp; ${s.branches || s.companyBranches}` : ''}
            </div>
          </div>
        </div>

        <div style="text-align: right;">
          <div style="display: inline-block; background: #0b1428; color: #ffffff; padding: 3px 10px; font-size: 10px; font-weight: 900; letter-spacing: 0.05em; border-radius: 3px; margin-bottom: 4px;">
            SALES AUDIT SUMMARY
          </div>
          <div style="font-size: 9px; font-weight: 700;">AUDIT DATE: <span style="font-family: monospace;">${dateStr}</span></div>
          <div style="font-size: 8.5px; color: #475569;">CASHIER: <b>Admin (Master Ledger)</b></div>
        </div>
      </div>

      <!-- Financial Metrics -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 1rem;">
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Total Invoices Issued</div>
          <div style="font-size: 13px; font-weight: 900; color: #0b1428; font-family: monospace;">${orders.length} Invoices</div>
          <div style="font-size: 7.5px; color: #10b981; font-weight: 600;">System verified</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Gross Sales Revenue</div>
          <div style="font-size: 13px; font-weight: 900; color: #1d68f0; font-family: monospace;">${curr} ${totalSettled.toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #64748b;">Discounts given: ${curr} ${totalDiscounts.toLocaleString()}</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Advance Paid / Collected</div>
          <div style="font-size: 13px; font-weight: 900; color: #10b981; font-family: monospace;">${curr} ${totalAdvance.toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #10b981;">Banked & cash in hand</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #fef2f2; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #b91c1c; font-weight: 700; text-transform: uppercase;">Outstanding Balances</div>
          <div style="font-size: 13px; font-weight: 900; color: #ef4444; font-family: monospace;">${curr} ${totalBalanceDue.toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #b91c1c;">Receivables to recover</div>
        </div>
      </div>

      <!-- Transactions Table -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: 8.5px;">
        <thead>
          <tr style="background: #0b1428; color: #ffffff;">
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 25px; text-align: center;">NO</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 75px;">INVOICE #</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 65px;">DATE</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428;">CUSTOMER NAME & TEL</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 50px; text-align: center;">ITEMS</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 80px;">METHOD</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 75px;">ADVANCE</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 75px;">BALANCE</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 85px;">TOTAL (LKR)</th>
          </tr>
        </thead>
        <tbody>
          ${orders.map((o, idx) => {
    const d = new Date(o.date);
    const formattedDate = !isNaN(d) ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : o.date;
    const itemsCount = (o.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
    return `
              <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background: #f8fafc;' : ''}">
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center;">${idx + 1}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; font-family: monospace; font-weight: 700; color: #1d68f0;">${o.invoiceNumber}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; color: #475569;">${formattedDate}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; font-weight: 600;">
                  ${o.customer?.name || 'Walk-in Customer'}
                  <span style="font-weight: normal; color: #64748b; font-size: 7.5px;">(${o.customer?.phone || 'N/A'})</span>
                </td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700;">${itemsCount}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; color: #475569;">${o.paymentMethod || 'Cash'}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace;">${Number(o.advancePayment || 0).toLocaleString()}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: ${o.balancePayment > 0 ? '#ef4444' : '#10b981'}; font-weight: 700;">${(o.balancePayment || 0).toLocaleString()}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; font-weight: 800;">${(o.grandTotal || 0).toLocaleString()}</td>
              </tr>
            `;
  }).join('')}
        </tbody>
        <tfoot>
          <tr style="background: #f1f5f9; font-weight: 800; border-top: 2px solid #0b1428;">
            <td colspan="6" style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right;">GRAND TOTALS:</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: #10b981;">${curr} ${totalAdvance.toLocaleString()}</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: #ef4444;">${curr} ${totalBalanceDue.toLocaleString()}</td>
            <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: #1d68f0;">${curr} ${totalSettled.toLocaleString()}</td>
          </tr>
        </tfoot>
      </table>

      <!-- Sign off & Stamp -->
      <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 0.75rem; border-top: 1px solid #cbd5e1;">
        <div style="font-size: 8px; color: #475569; max-width: 400px;">
          <b>CERTIFIED TRUE AUDIT:</b> This summary reconciles all invoices, customer advances, and balance dues recorded in NINTAVUR CHESS UNION ERP.
        </div>
        <div style="text-align: center; position: relative; width: 150px;">
          <div style="height: 38px;"></div>
          <div style="border-top: 1px dashed #334155; font-size: 8px; color: #334155; margin-top: 2px;">
            <b>Accounts & Audit Officer</b><br/>
            Nintavur Chess Union
          </div>
        </div>
      </div>

    </div>
  `;
}

/**
 * Generates an authentic Executive Analytics & Sales Performance Sheet HTML
 */
export function generateExecutiveAnalyticsReportHtml(store) {
  const s = store.settings;
  const curr = s.currencySymbol || 'Rs.';
  const paidOrders = store.orders.filter(o => o.paymentStatus === 'Paid');
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.grandTotal, 0);

  let totalUnitsSold = 0;
  let totalProfit = 0;
  const productStats = {};
  store.products.forEach(p => {
    productStats[p.id] = {
      id: p.id,
      name: p.name,
      sku: p.sku,
      category: p.category,
      currentStock: p.stock,
      currentPrice: p.sellingPrice,
      unitsSold: 0,
      revenueGenerated: 0,
      profitGenerated: 0
    };
  });

  paidOrders.forEach(o => {
    (o.items || []).forEach(it => {
      if (productStats[it.productId]) {
        const costPrice = it.costPriceFrozen || (it.unitPrice * 0.7);
        const itemProfit = (it.unitPrice - it.discountPrice - costPrice) * it.quantity;
        productStats[it.productId].unitsSold += it.quantity;
        productStats[it.productId].revenueGenerated += (it.unitPrice - it.discountPrice) * it.quantity;
        productStats[it.productId].profitGenerated += itemProfit;
        totalProfit += itemProfit;
        totalUnitsSold += it.quantity;
      }
    });
  });

  const performanceList = Object.values(productStats).sort((a, b) => b.revenueGenerated - a.revenueGenerated);
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return `
    <div style="width: 780px; background: #ffffff; color: #000000; padding: 24px; font-family: Arial, sans-serif; font-size: 11px; line-height: 1.3; border: 1px solid #1e293b;">
      
      <!-- Top Header -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; border-bottom: 2px solid #0b1428; padding-bottom: 0.65rem;">
        <div style="display: flex; gap: 0.85rem; align-items: flex-start;">
          <img src="${s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png'}" alt="Logo" style="width: 58px; height: auto; object-fit: contain; flex-shrink: 0;" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: #0b1428; letter-spacing: -0.02em;">
              ${s.companyName || s.compName || 'NINTAVUR CHESS UNION'}
            </div>
            <div style="font-size: 8px; font-weight: 700; color: #1d68f0; text-transform: uppercase;">
              EXECUTIVE SALES & PROFITABILITY PERFORMANCE REPORT
            </div>
            <div style="font-size: 8px; color: #475569; margin-top: 1px;">
              ${s.address || s.companyAddress || ''}<br/>
              ${(s.phone || s.companyPhone) ? `Tel: ${s.phone || s.companyPhone}` : ''} ${(s.branches || s.companyBranches) ? `&nbsp;|&nbsp; ${s.branches || s.companyBranches}` : ''}
            </div>
          </div>
        </div>

        <div style="text-align: right;">
          <div style="display: inline-block; background: #0b1428; color: #ffffff; padding: 3px 10px; font-size: 10px; font-weight: 900; letter-spacing: 0.05em; border-radius: 3px; margin-bottom: 4px;">
            EXECUTIVE AUDIT
          </div>
          <div style="font-size: 9px; font-weight: 700;">DATE: <span style="font-family: monospace;">${dateStr}</span></div>
          <div style="font-size: 8.5px; color: #475569;">REPORT: <b>Sales Intelligence & Margin</b></div>
        </div>
      </div>

      <!-- KPI Summary -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 1rem;">
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Settled Revenue</div>
          <div style="font-size: 13px; font-weight: 900; color: #1d68f0; font-family: monospace;">${curr} ${totalRevenue.toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #10b981; font-weight: 600;">${paidOrders.length} Paid Invoices</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Realized Net Profit</div>
          <div style="font-size: 13px; font-weight: 900; color: #10b981; font-family: monospace;">${curr} ${Math.round(totalProfit).toLocaleString()}</div>
          <div style="font-size: 7.5px; color: #10b981; font-weight: 600;">Hardware Margin</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Hardware Sold</div>
          <div style="font-size: 13px; font-weight: 900; color: #0b1428; font-family: monospace;">${totalUnitsSold} Units</div>
          <div style="font-size: 7.5px; color: #64748b;">Dispatched from inventory</div>
        </div>
        <div style="border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 8px; border-radius: 4px;">
          <div style="font-size: 7.5px; color: #64748b; font-weight: 700; text-transform: uppercase;">Catalog SKUs</div>
          <div style="font-size: 13px; font-weight: 900; color: #0b1428; font-family: monospace;">${store.products.length} Active</div>
          <div style="font-size: 7.5px; color: #64748b;">Surveillance equipment</div>
        </div>
      </div>

      <!-- Performance Table -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: 8.5px;">
        <thead>
          <tr style="background: #0b1428; color: #ffffff;">
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 25px; text-align: center;">NO</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 65px;">SKU</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428;">PRODUCT / MODEL DESCRIPTION</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; width: 75px;">CATEGORY</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: center; width: 45px;">SOLD</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: center; width: 50px;">IN STOCK</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 80px;">REVENUE (LKR)</th>
            <th style="padding: 5px 6px; border: 1px solid #0b1428; text-align: right; width: 80px;">PROFIT (LKR)</th>
          </tr>
        </thead>
        <tbody>
          ${performanceList.map((p, idx) => `
            <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background: #f8fafc;' : ''}">
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center;">${idx + 1}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; font-family: monospace; font-weight: 700;">${p.sku || '-'}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; font-weight: 600;">${p.name}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; color: #475569;">${p.category || '-'}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 800; color: #1d68f0;">${p.unitsSold}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700; color: ${p.currentStock <= 5 ? '#ef4444' : '#0f172a'};">${p.currentStock}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; font-weight: 700;">${p.revenueGenerated.toLocaleString()}</td>
              <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-family: monospace; color: #10b981; font-weight: 700;">${Math.round(p.profitGenerated).toLocaleString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <!-- Sign off & Stamp -->
      <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 0.75rem; border-top: 1px solid #cbd5e1;">
        <div style="font-size: 8px; color: #475569; max-width: 400px;">
          <b>ANALYTICS VERIFICATION:</b> Calculated from settled point-of-sale transactions and historical procurement price freezing.
        </div>
        <div style="text-align: center; position: relative; width: 150px;">
          <div style="height: 38px;"></div>
          <div style="border-top: 1px dashed #334155; font-size: 8px; color: #334155; margin-top: 2px;">
            <b>Authorized Signatory</b><br/>
            ${store?.settings?.companyName || 'NINTAVUR CHESS UNION'}
          </div>
        </div>
      </div>

    </div>
  `;
}

