/**
 * InvoiceCustomizerModal (Legacy)
 * 
 * Fully retired in favor of InvoiceCustomizerBetaView (Main Canva Studio).
 * All entry points now navigate directly to the Main Canva Studio (#/invoice_customizer_beta).
 */

export function openInvoiceCustomizerModal(store, onSavedCallback = null, previewOrderData = null, initialTemplateId = null) {
  const existing = document.getElementById('invoice-customizer-modal');
  if (existing) existing.remove();

  // Redirect cleanly to the Main Canva Studio (Beta View)
  window.location.hash = '#/invoice_customizer_beta';
}

export default openInvoiceCustomizerModal;
