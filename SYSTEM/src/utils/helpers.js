// ==========================================================================
// TECH DRIVE SOLUTION - UTILITIES & NUMBER TO WORDS CONVERTER
// ==========================================================================

export function formatCurrency(amount, symbol = 'Rs.') {
  const num = parseFloat(amount) || 0;
  return `${symbol} ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(dateString) {
  if (!dateString) return '';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const day = d.getDate();
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${day} ${month} ${year}, ${hours}:${minutes} ${ampm}`;
  } catch {
    return dateString;
  }
}

export function formatSimpleDate(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });
}

// Convert numerical currency amounts to formal English words for tax invoices
export function numberToWords(num) {
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const n = ('000000000' + num.toFixed(2)).substr(-12);
  const match = n.match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})\.(\d{2})$/);
  if (!match) return '';

  let str = '';
  str += match[1] != 0 ? (a[Number(match[1])] || b[match[1][0]] + ' ' + a[match[1][1]]) + 'Crore ' : '';
  str += match[2] != 0 ? (a[Number(match[2])] || b[match[2][0]] + ' ' + a[match[2][1]]) + 'Lakh ' : '';
  str += match[3] != 0 ? (a[Number(match[3])] || b[match[3][0]] + ' ' + a[match[3][1]]) + 'Thousand ' : '';
  str += match[4] != 0 ? (a[Number(match[4])] || b[match[4][0]] + ' ' + a[match[4][1]]) + 'Hundred ' : '';
  str += match[5] != 0 ? ((str != '') ? 'and ' : '') + (a[Number(match[5])] || b[match[5][0]] + ' ' + a[match[5][1]]) : '';
  
  if (!str.trim()) {
    str = 'Zero ';
  }
  
  const cents = Number(match[6]);
  if (cents > 0) {
    str += 'and ' + (a[cents] || b[match[6][0]] + ' ' + a[match[6][1]]) + 'Cents ';
  }

  return str.trim() + ' Only';
}

// Global Toast System
export function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast-message ${type}`;

  const toastSvg = type === 'success'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>'
    : type === 'error'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></svg>'
    : type === 'warning'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
  toast.innerHTML = `
    <span style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${toastSvg}</span>
    <span style="flex: 1; font-size: 0.88rem;">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Format payment receipt numbers to official standard: REC-TT-000000 (configurable padding, min 4)
export function formatReceiptNumber(rawReceiptNo, fallbackSeq = 0, digits = null) {
  const defaultDigits = (typeof window !== 'undefined' && window.store?.settings?.receiptDigits)
    ? Math.max(4, parseInt(window.store.settings.receiptDigits, 10) || 6)
    : 6;
  const dCount = Math.max(4, parseInt(digits !== null && digits !== undefined ? digits : defaultDigits, 10) || 6);

  if (rawReceiptNo !== undefined && rawReceiptNo !== null) {
    const str = String(rawReceiptNo).trim();
    if (str) {
      // Historical immunity: if already formatted with REC-TT- and 4+ digits, preserve it untouched!
      if (/^REC-TT-\d{4,}$/i.test(str)) {
        return str.toUpperCase();
      }
      const match = str.match(/^(?:REC(?:-TT)?-|RCP-)?(\d+)$/i) || str.match(/(\d+)$/);
      if (match) {
        const seq = parseInt(match[1], 10);
        if (!isNaN(seq)) {
          return 'REC-TT-' + String(seq).padStart(dCount, '0');
        }
      }
    }
  }
  const fallback = Math.max(0, parseInt(fallbackSeq, 10) || 0);
  return 'REC-TT-' + String(fallback).padStart(dCount, '0');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
