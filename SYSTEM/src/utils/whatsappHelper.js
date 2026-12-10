// ==========================================================================
// TECH TRIBE SOLUTIONS - WHATSAPP DIRECT DISPATCHER HELPER (METHOD 1: AUTO 2-IN-1)
// ==========================================================================

import { showToast } from './helpers.js';
import { resolveWhatsAppTargetPhone } from './creatorsEngine.js';

// Unicode escape constants (100% immune to Windows/Vite encoding distortions)
const EMOJI_RECEIPT = '[Receipt]';      // 
const EMOJI_QUOTE     = '\u{1F4D1}';      // 
const EMOJI_CALENDAR = '[Date]';      // 
const EMOJI_HOURGLASS = '\u{23F3}';       // 
const EMOJI_CUSTOMER = '[Customer]';      // 
const EMOJI_PHONE     = '\u{1F4DE}';      // 
const EMOJI_PIN = '[Location]';      // 
const EMOJI_CART      = '\u{1F6D2}';      // 
const EMOJI_MONEY = '[Total]';      // 
const EMOJI_TAG = '[Item]'; // 
const EMOJI_TRUCK     = '\u{1F69A}';      // 
const EMOJI_STAR = '*';       // 
const EMOJI_CARD = '[Paid]';      // 
const EMOJI_WARN = '[Balance]'; // 
const EMOJI_BANK      = '\u{1F3E6}';      // 
const EMOJI_SHIELD = '[Verified]'; // 
const EMOJI_SPARKLE   = '\u{2728}';       // 
const LINE_DIVIDER    = '\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501'; // ━━━━━━━━━━━━━━━━━━━━━

/**
 * Normalizes Sri Lanka or international phone numbers into standard wa.me format
 * e.g. "077 123 4567" -> "94771234567"
 * e.g. "+94 71 111 6828" -> "94711116828"
 */
export function cleanPhoneNumber(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    cleaned = '94' + cleaned.substring(1);
  } else if (cleaned.length === 9 && (cleaned.startsWith('7') || cleaned.startsWith('1') || cleaned.startsWith('2') || cleaned.startsWith('3') || cleaned.startsWith('4') || cleaned.startsWith('5') || cleaned.startsWith('6') || cleaned.startsWith('8') || cleaned.startsWith('9'))) {
    cleaned = '94' + cleaned;
  }
  return cleaned;
}

/**
 * Returns a compact WhatsApp logo SVG icon
 */
export function getWhatsAppIconSvg(size = 14, color = 'currentColor') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" style="flex-shrink:0; vertical-align: middle;"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766 0-3.18-2.587-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.632.062-1.923-.483-1.63-.69-2.67-2.355-2.75-2.463-.082-.108-.66-.879-.66-1.678 0-.889.467-1.327.633-1.503.167-.176.365-.22.486-.22.122 0 .243.001.35.006.112.005.263.042.411.314.156.372.534 1.302.58 1.397.046.095.077.206.015.328-.061.123-.092.2-.182.308-.091.107-.191.24-.273.322-.091.091-.186.19-.08.373.106.183.472.779 1.014 1.261.698.621 1.286.814 1.469.905.182.091.289.076.396-.046.106-.122.456-.532.577-.714.122-.183.243-.152.41-.091.167.061 1.063.501 1.245.592.182.091.304.137.35.213.045.076.045.441-.099.846z"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.98-1.396C8.423 21.493 10.153 22 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.2c-1.614 0-3.13-.487-4.402-1.324l-.316-.208-2.973.834.846-2.903-.228-.328C4.032 14.945 3.5 13.518 3.5 12c0-4.687 3.813-8.5 8.5-8.5s8.5 3.813 8.5 8.5-3.813 8.5-8.5 8.5z"/></svg>`;
}

/**
 * Format timestamp nicely like "Sep 30, 2026, 7:57 PM"
 */
function formatMessageDateTime(isoStr) {
  if (!isoStr) return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const timePart = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${datePart}, ${timePart}`;
  } catch {
    return isoStr;
  }
}

/**
 * Builds formatted message for Invoice / POS Bill
 */
export function buildInvoiceWhatsAppMessage(order, store) {
  const settings = store?.settings || {};
  const companyName = settings.companyName || 'TECH TRIBE SOLUTIONS';
  const customerName = order?.customer?.name || 'Valued Customer';
  const invNo = order?.invoiceNumber || 'INV-DRAFT';
  const dateStr = formatMessageDateTime(order?.date || order?.createdAt || new Date().toISOString());

  const itemsList = (order?.items || []).map((it, idx) => {
    const unit = Number(it.unitPrice || 0);
    const disc = Number(it.discountPrice || 0);
    const effPrice = Math.max(0, unit - disc);
    const total = effPrice * Number(it.quantity || 1);
    const warranty = it.warranty ? ` [${it.warranty}]` : '';
    return `${idx + 1}. *${it.name}*${warranty}\n   ${it.quantity}x @ Rs. ${effPrice.toLocaleString()} = *Rs. ${total.toLocaleString()}*`;
  }).join('\n\n');

  const grandTotal = Number(order?.grandTotal || 0).toLocaleString();
  const subtotal = Number(order?.subtotal || 0).toLocaleString();
  const discTotal = Number(order?.totalDiscount || 0);
  const service = Number(order?.serviceCharges || 0);
  const balance = Number(order?.balancePayment || 0);
  const paymentMethod = order?.paymentMethod || 'Cash';
  const paymentStatus = order?.paymentStatus || (balance === 0 ? 'Paid' : 'Partial / Balance Due');
  const warrantyNotice = (settings.termsList && settings.termsList[0]) 
    ? settings.termsList[0] 
    : "Warranty covers only for manufacturer's defects.";

  let text = `-*${companyName}*-

${EMOJI_RECEIPT} *SALES INVOICE: ${invNo}*

${EMOJI_CALENDAR} Date: ${dateStr}
${EMOJI_CUSTOMER} Customer: *${customerName}*
${order?.customer?.phone ? `${EMOJI_PHONE} Contact: ${order.customer.phone}\n` : ''}${order?.customer?.address ? `${EMOJI_PIN} Address: ${order.customer.address}\n` : ''}

${EMOJI_CART} *PURCHASED ITEMS:*

${itemsList || `1. *Standard Hardware / Service Item*\n   1x @ Rs. ${grandTotal} = *Rs. ${grandTotal}*`}

${LINE_DIVIDER}
${EMOJI_MONEY} Gross Subtotal: Rs. ${subtotal}
${discTotal > 0 ? `${EMOJI_TAG} Total Discount: -Rs. ${discTotal.toLocaleString()}\n` : ''}${service > 0 ? `${EMOJI_TRUCK} Service / Charges: +Rs. ${service.toLocaleString()}\n` : ''}${EMOJI_STAR} *GRAND TOTAL: Rs. ${grandTotal}*

${EMOJI_CARD} Payment: *${paymentStatus}* (${paymentMethod})
${balance > 0 ? `${EMOJI_WARN} *Balance Due: Rs. ${balance.toLocaleString()}*\n` : ''}
${LINE_DIVIDER}
${EMOJI_BANK} * BANK TRANSFERS DETAILS *

Bank: ${settings.bankName || '-'}
Acc Name: ${settings.bankAccountName || '-'}
Acc No: ${settings.bankAccountNumber || '-'}

${EMOJI_SHIELD} *Warranty Notice:* ${warrantyNotice}

${EMOJI_SPARKLE} _Thank you for doing business with ${companyName}..! 

(Attached Official PDF Bill herewith..)_

${EMOJI_PHONE} Hotline: ${settings.phone || '-'}`;

  return text;
}

/**
 * Builds formatted message for Quotation
 */
export function buildQuotationWhatsAppMessage(quote, store) {
  const settings = store?.settings || {};
  const companyName = settings.companyName || 'NINTAVUR CHESS UNION';
  const customerName = quote?.customer?.name || 'Valued Customer';
  const quoteNo = quote?.quotationNumber || 'QT-DRAFT';
  const dateStr = formatMessageDateTime(quote?.date || quote?.createdAt || new Date().toISOString());
  
  let validUntilStr = '30 Days from date of issue';
  if (quote?.expiryDate) {
    try {
      const d = new Date(quote.expiryDate);
      if (!isNaN(d.getTime())) {
        validUntilStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }
    } catch {}
  }

  const itemsList = (quote?.items || []).map((it, idx) => {
    const unit = Number(it.unitPrice || 0);
    const disc = Number(it.discountPrice || 0);
    const effPrice = Math.max(0, unit - disc);
    const total = effPrice * Number(it.quantity || 1);
    const warranty = it.warranty ? ` [${it.warranty}]` : '';
    return `${idx + 1}. *${it.name}*${warranty}\n   ${it.quantity}x @ Rs. ${effPrice.toLocaleString()} = *Rs. ${total.toLocaleString()}*`;
  }).join('\n\n');

  const grandTotal = Number(quote?.grandTotal || 0).toLocaleString();
  const subtotal = Number(quote?.subtotal || 0).toLocaleString();
  const discTotal = Number(quote?.totalDiscount || 0);
  const service = Number(quote?.serviceCharges || 0);

  let text = `-*${companyName}*-

${EMOJI_QUOTE} *FORMAL QUOTATION: ${quoteNo}*

${EMOJI_CALENDAR} Date: ${dateStr}
${EMOJI_HOURGLASS} Valid Until: ${validUntilStr}
${EMOJI_CUSTOMER} Attention: *${customerName}*
${quote?.customer?.phone ? `${EMOJI_PHONE} Contact: ${quote.customer.phone}\n` : ''}${quote?.customer?.address ? `${EMOJI_PIN} Address: ${quote.customer.address}\n` : ''}

${EMOJI_CART} *QUOTED LINE ITEMS:*

${itemsList || `1. *Standard Quoted Item*\n   1x @ Rs. ${grandTotal} = *Rs. ${grandTotal}*`}

${LINE_DIVIDER}
${EMOJI_MONEY} Gross Subtotal: Rs. ${subtotal}
${discTotal > 0 ? `${EMOJI_TAG} Quoted Discount: -Rs. ${discTotal.toLocaleString()}\n` : ''}${service > 0 ? `${EMOJI_TRUCK} Service / Installation: +Rs. ${service.toLocaleString()}\n` : ''}${EMOJI_STAR} *TOTAL QUOTATION: Rs. ${grandTotal}*

${LINE_DIVIDER}
${EMOJI_BANK} * BANK TRANSFERS DETAILS *

Bank: ${settings.bankName || '-'}
Acc Name: ${settings.bankAccountName || '-'}
Acc No: ${settings.bankAccountNumber || '-'}

${EMOJI_SPARKLE} _Thank you for contacting ${companyName}..! 

(Attached Official PDF Quotation herewith..)_

${EMOJI_PHONE} Hotline: ${settings.phone || '-'}`;

  return text;
}

/**
 * METHOD 1: 2-IN-1 AUTO ATTACH & DISPATCH
 * 1. Automatically downloads the exact official PDF file (e.g. Invoice-IN-2026-0042.pdf)
 * 2. Opens WhatsApp chat with customer with the pre-filled summary text
 * 3. User simply drags the downloaded PDF into WhatsApp chat!
 */
export async function dispatchWhatsApp({ phone, text, doc, store, isQuotation = false }) {
  // 1. Auto-export PDF if document data is provided
  if (doc && store) {
    try {
      const docName = isQuotation 
        ? `Quotation-${doc.quotationNumber || doc.id || 'QT'}` 
        : `Invoice-${doc.invoiceNumber || doc.id || 'INV'}`;

      const { renderExactExcelInvoice } = await import('../components/InvoiceModal.js');
      const { exportAsPdf } = await import('./printHelper.js');

      const htmlContent = renderExactExcelInvoice(doc, store, { isQuotation });
      const paperSize = doc.paperSize || store.settings?.invoiceCustomizer?.paperSize || 'a4_portrait';

      // Start automatic PDF background download
      exportAsPdf(docName, htmlContent, '', paperSize);
      showToast(`PDF downloaded (${docName}.pdf)! Drag it into WhatsApp to send.`, 'success', 6000);
    } catch (e) {
      console.warn('[whatsappHelper] PDF auto-download notice:', e);
    }
  }

  // 2. Open WhatsApp Web / App with customer chat & message (use direct api.whatsapp.com to prevent 302 redirect emoji mangling)
  const resolvedPhone = resolveWhatsAppTargetPhone(phone, store);
  const cleaned = cleanPhoneNumber(resolvedPhone);
  const encodedText = encodeURIComponent(text);
  let url = cleaned 
    ? `https://api.whatsapp.com/send?phone=${cleaned}&text=${encodedText}` 
    : `https://api.whatsapp.com/send?text=${encodedText}`;

  window.open(url, '_blank', 'noopener,noreferrer');
}
